-- Closes three ways to get coupons, or a place in the app, without anything in return:
-- points from games without an ad, a fresh start after deleting an account, and offers that outlive the plan.

-- 1. A person is recognised again after deleting an account, by a scrambled form of the email or phone number.

-- One row. Without this secret, the scrambled values cannot be matched to an address by guessing.
create table public.account_key_secret (
  only_row boolean primary key default true check (only_row),
  secret text not null default gen_random_uuid()::text || gen_random_uuid()::text
);
insert into public.account_key_secret default values;

-- Kept when an account is deleted, so there is no link to auth.users.
create table public.claimed_before (
  account_key text not null,
  offer_id uuid not null references public.offers (id) on delete cascade,
  primary key (account_key, offer_id)
);
create index on public.claimed_before (offer_id);

-- Only the latest day of each person.
create table public.daily_use (
  account_key text primary key,
  day date not null,
  ads int not null default 0,
  rounds int not null default 0
);

-- Mail to name+anything@ reaches name@, and Gmail ignores dots, so these count as the same address.
create function public.account_keys(p_player_id uuid) returns setof text
language sql stable set search_path = '' as $$
  with account as (
    select lower(u.email) as email, u.phone from auth.users u where u.id = p_player_id
  ), parts as (
    select coalesce(nullif(split_part(split_part(email, '@', 1), '+', 1), ''), split_part(email, '@', 1)) as name,
      split_part(email, '@', 2) as domain
    from account where email <> ''
  ), ids as (
    select 'email:' || case when domain in ('gmail.com', 'googlemail.com')
      then replace(name, '.', '') || '@gmail.com' else name || '@' || domain end as id from parts
    union all
    select 'phone:' || phone from account where phone <> ''
  )
  select encode(sha256(convert_to(s.secret || id, 'UTF8')), 'hex') from ids, public.account_key_secret s;
$$;

insert into public.claimed_before (account_key, offer_id)
select k, c.offer_id from public.coupons c, public.account_keys(c.player_id) k
where c.player_id is not null
on conflict do nothing;

-- What a player used up today, on this account or on a deleted one.
create function public.used_today(p_player_id uuid) returns table (ads int, rounds int)
language sql stable set search_path = '' as $$
  with today as (select (now() at time zone 'Asia/Beirut')::date as day),
  before as (
    select max(d.ads) as ads, max(d.rounds) as rounds from public.daily_use d, today
    where d.day = today.day and d.account_key in (select public.account_keys(p_player_id))
  )
  select
    greatest(before.ads, (select count(*)::int from public.ad_rewards r
      where r.player_id = p_player_id and r.created_at >= today.day::timestamp at time zone 'Asia/Beirut')),
    greatest(before.rounds, (select count(*)::int from public.game_rounds r
      where r.player_id = p_player_id and r.rewarded_at >= today.day::timestamp at time zone 'Asia/Beirut'))
  from before, today;
$$;

-- Adds to today's use. Adding nothing only takes the lock, so that two accounts of one person take turns.
create function public.add_use(p_player_id uuid, p_ads int, p_rounds int) returns void
language sql set search_path = '' as $$
  insert into public.daily_use as d (account_key, day, ads, rounds)
  select k, (now() at time zone 'Asia/Beirut')::date, p_ads, p_rounds from public.account_keys(p_player_id) k order by k
  on conflict (account_key) do update set
    day = greatest(d.day, excluded.day),
    ads = case when d.day < excluded.day then 0 else d.ads end + excluded.ads,
    rounds = case when d.day < excluded.day then 0 else d.rounds end + excluded.rounds;
$$;

create or replace function public.ads_left_today(p_player_id uuid) returns int
language sql stable set search_path = '' as $$
  select greatest(0, s.ads_per_day - u.ads) from public.points_settings s, public.used_today(p_player_id) u;
$$;

-- Same as before, plus the note of today's use.
create or replace function public.grant_ad_reward(p_transaction_id text, p_player_id uuid) returns text
language plpgsql security definer set search_path = '' as $$
begin
  -- The lock on the profile makes a player's rewards and purchases take turns.
  perform 1 from public.profiles where id = p_player_id for update;
  if not found then return 'unknown_player'; end if;
  if exists (select 1 from public.ad_rewards where transaction_id = p_transaction_id) then return 'duplicate'; end if;
  perform public.add_use(p_player_id, 0, 0);
  if public.ads_left_today(p_player_id) = 0 then return 'daily_limit'; end if;
  insert into public.ad_rewards (transaction_id, player_id) values (p_transaction_id, p_player_id);
  insert into public.points_ledger (player_id, amount, transaction_id)
  select p_player_id, points_per_ad, p_transaction_id from public.points_settings;
  perform public.add_use(p_player_id, 1, 0);
  return 'granted';
end $$;

-- Same as before, plus clearing records that no longer stop anything.
create or replace function public.delete_my_account() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;
  if exists (select 1 from public.business_members where user_id = auth.uid() and role = 'owner') then
    raise exception 'owns_business';
  end if;
  delete from auth.users where id = auth.uid();
  delete from public.daily_use where day < (now() at time zone 'Asia/Beirut')::date;
  delete from public.claimed_before b using public.offers o
  where o.id = b.offer_id and o.ends_at < now() - interval '90 days';
end $$;

-- 2. Game rounds give points only after a video ad. Each confirmed ad opens some rounds on the same day.
alter table public.points_settings
  add column rounds_per_ad int not null default 5 check (rounds_per_ad > 0);

-- Rounds that can earn points right now, without another ad.
create or replace function public.rounds_left_today(p_player_id uuid) returns int
language sql stable set search_path = '' as $$
  select greatest(0, least(s.rounds_per_day, u.ads * s.rounds_per_ad) - u.rounds)
  from public.points_settings s, public.used_today(p_player_id) u;
$$;

-- rounds_locked: how many more rounds today's ads can still open.
drop function public.my_points();
create function public.my_points() returns table (
  balance bigint, points_per_ad int, ads_left int, points_per_round int, rounds_left int, round_seconds int,
  rounds_per_ad int, rounds_locked int
)
language sql stable security definer set search_path = '' as $$
  select public.points_balance((select auth.uid())), s.points_per_ad, public.ads_left_today((select auth.uid())),
    s.points_per_round, l.rounds, s.round_seconds, s.rounds_per_ad, greatest(0, s.rounds_per_day - u.rounds - l.rounds)
  from public.points_settings s, public.used_today((select auth.uid())) u,
    public.rounds_left_today((select auth.uid())) l (rounds)
  where (select auth.uid()) is not null;
$$;

-- Same as before, except that a round without an ad gives 'ad_needed'.
create or replace function public.finish_round(p_round_id uuid) returns table (result text, points int)
language plpgsql security definer set search_path = '' as $$
declare
  v_settings public.points_settings;
  v_started timestamptz;
  v_used int;
begin
  perform 1 from public.profiles where id = auth.uid() for update;
  if not found then raise exception 'not_signed_in'; end if;
  select * into v_settings from public.points_settings;
  select started_at into v_started from public.game_rounds
  where id = p_round_id and player_id = auth.uid() and rewarded_at is null;
  if not found then return query select 'unknown_round', 0; return; end if;
  perform public.add_use(auth.uid(), 0, 0);
  if public.rounds_left_today(auth.uid()) = 0 then
    select rounds into v_used from public.used_today(auth.uid());
    return query select case when v_used >= v_settings.rounds_per_day then 'daily_limit' else 'ad_needed' end, 0;
    return;
  end if;
  if clock_timestamp() < v_started + make_interval(secs => v_settings.round_seconds) then
    return query select 'too_short', 0; return;
  end if;
  update public.game_rounds set rewarded_at = now() where id = p_round_id;
  insert into public.points_ledger (player_id, amount, round_id)
  values (auth.uid(), v_settings.points_per_round, p_round_id);
  perform public.add_use(auth.uid(), 0, 1);
  return query select 'granted', v_settings.points_per_round;
end $$;

-- 3. Players see a business's offers only while its plan has room for them. The oldest live offers come first, so a
-- lower plan shows as many as it pays for. Offers added by an admin need no plan.
-- The API also returns this as a column of offers named in_plan.
create function public.in_plan(p_offer public.offers) returns boolean
language sql stable security definer set search_path = '' as $$
  select p_offer.added_by_admin or exists (
    select 1 from public.business_plans p
    where p.plan = public.active_plan(p_offer.business_id) and (p.live_offers is null or p.live_offers > (
      select count(*) from public.offers o
      where o.business_id = p_offer.business_id and not o.added_by_admin and o.status = 'live' and o.ends_at > now()
        and (o.created_at, o.id) < (p_offer.created_at, p_offer.id)
    ))
  );
$$;

alter policy "read offers" on public.offers using (
  public.is_member(business_id)
  or (status = 'live' and now() >= starts_at and now() < ends_at
    and exists (select 1 from public.businesses b where b.id = business_id and b.status = 'approved')
    and public.in_plan(offers))
  -- A player keeps seeing the offer behind a coupon after the offer ends.
  or exists (select 1 from public.coupons c where c.offer_id = offers.id and c.player_id = (select auth.uid()))
);

-- Same as before, plus the checks for the plan and for a coupon taken under a deleted account.
create or replace function public.claim_offer(p_offer_id uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_offer public.offers;
  v_local timestamp := now() at time zone 'Asia/Beirut';
  v_unit text;
  v_key text;
  v_end timestamptz;
  v_birth date;
  v_id uuid;
  v_keys int;
  v_new int;
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;

  select birth_date into v_birth from public.profiles where id = auth.uid() for update;
  if v_birth is null or v_birth > (v_local::date - interval '18 years') then
    raise exception 'must_be_18';
  end if;

  -- Locking the offer keeps max_claims exact when many players claim at once.
  select o.* into v_offer from public.offers o
  join public.businesses b on b.id = o.business_id
  where o.id = p_offer_id and o.status = 'live' and b.status = 'approved'
    and now() >= o.starts_at and now() < o.ends_at and public.in_plan(o)
  for update of o;
  if not found then raise exception 'offer_unavailable'; end if;

  v_unit := case v_offer.period
    when 'daily' then 'day' when 'weekly' then 'week' when 'monthly' then 'month' end;
  if v_unit is null then
    v_key := 'season';
    v_end := v_offer.ends_at;
  else
    v_key := to_char(date_trunc(v_unit, v_local), 'YYYY-MM-DD');
    v_end := least(
      (date_trunc(v_unit, v_local) + ('1 ' || v_unit)::interval) at time zone 'Asia/Beirut',
      v_offer.ends_at);
  end if;

  if exists (select 1 from public.coupons
    where offer_id = v_offer.id and player_id = auth.uid()) then
    raise exception 'already_claimed';
  end if;
  -- The same person may have had this coupon under a deleted account. Two claims at once wait here for each other.
  select count(*) into v_keys from public.account_keys(auth.uid());
  insert into public.claimed_before (account_key, offer_id)
  select k, v_offer.id from public.account_keys(auth.uid()) k order by k
  on conflict do nothing;
  get diagnostics v_new = row_count;
  if v_new < v_keys then raise exception 'already_claimed'; end if;
  if v_offer.max_claims is not null and
    (select count(*) from public.coupons where offer_id = v_offer.id) >= v_offer.max_claims then
    raise exception 'offer_sold_out';
  end if;
  if v_offer.points_price > public.points_balance(auth.uid()) then
    raise exception 'not_enough_points';
  end if;

  insert into public.coupons (offer_id, player_id, percent_off, period_key, expires_at)
  values (v_offer.id, auth.uid(), v_offer.percent_off, v_key, v_end)
  returning id into v_id;
  if v_offer.points_price > 0 then
    insert into public.points_ledger (player_id, amount, coupon_id) values (auth.uid(), -v_offer.points_price, v_id);
  end if;
  return v_id;
end $$;

alter table public.account_key_secret enable row level security;
alter table public.claimed_before enable row level security;
alter table public.daily_use enable row level security;
revoke all on public.account_key_secret, public.claimed_before, public.daily_use from anon, authenticated;
revoke execute on function
  public.account_keys(uuid), public.used_today(uuid), public.add_use(uuid, int, int), public.my_points(),
  public.in_plan(public.offers)
from public, anon, authenticated;
grant execute on function public.my_points(), public.in_plan(public.offers) to authenticated;
