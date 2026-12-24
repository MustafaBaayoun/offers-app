-- Points: earned by watching optional video ads, spent on points offers.

-- One row. Change the numbers in the SQL editor, and announce a new rate in the app before it applies.
create table public.points_settings (
  only_row boolean primary key default true check (only_row),
  points_per_ad int not null default 10 check (points_per_ad > 0),
  ads_per_day int not null default 10 check (ads_per_day >= 0)
);
insert into public.points_settings default values;

-- One row per ad that Google confirmed. The transaction id makes a repeated confirmation harmless.
create table public.ad_rewards (
  transaction_id text primary key check (char_length(transaction_id) between 1 and 200),
  player_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);
create index on public.ad_rewards (player_id, created_at);

-- Every change to a balance. The balance is the sum, so it can always be explained.
create table public.points_ledger (
  id bigint generated always as identity primary key,
  player_id uuid not null references auth.users (id) on delete cascade,
  amount int not null check (amount <> 0),
  transaction_id text unique references public.ad_rewards (transaction_id) on delete cascade,
  coupon_id uuid unique references public.coupons (id) on delete cascade,
  created_at timestamptz not null default now(),
  check ((amount > 0 and transaction_id is not null and coupon_id is null)
    or (amount < 0 and coupon_id is not null and transaction_id is null))
);
create index on public.points_ledger (player_id, created_at);

-- AdMob caps discounts bought with ad rewards at 25% of an item's value.
alter table public.offers
  add column points_price int not null default 0 check (points_price between 0 and 1000000),
  add constraint points_discount_cap check (points_price = 0 or percent_off <= 25);

create function public.points_balance(p_player_id uuid) returns bigint
language sql stable set search_path = '' as $$
  select coalesce(sum(amount), 0) from public.points_ledger where player_id = p_player_id;
$$;

create function public.ads_left_today(p_player_id uuid) returns int
language sql stable set search_path = '' as $$
  select greatest(0, s.ads_per_day - (
    select count(*)::int from public.ad_rewards r
    where r.player_id = p_player_id
      and r.created_at >= date_trunc('day', now() at time zone 'Asia/Beirut') at time zone 'Asia/Beirut'
  )) from public.points_settings s;
$$;

create function public.my_points() returns table (balance bigint, points_per_ad int, ads_left int)
language sql stable security definer set search_path = '' as $$
  select public.points_balance((select auth.uid())), s.points_per_ad, public.ads_left_today((select auth.uid()))
  from public.points_settings s where (select auth.uid()) is not null;
$$;

-- Called only by the ad-reward function on the server, after it checked Google's signature.
create function public.grant_ad_reward(p_transaction_id text, p_player_id uuid) returns text
language plpgsql security definer set search_path = '' as $$
begin
  -- The lock on the profile makes a player's rewards and purchases take turns.
  perform 1 from public.profiles where id = p_player_id for update;
  if not found then return 'unknown_player'; end if;
  if exists (select 1 from public.ad_rewards where transaction_id = p_transaction_id) then return 'duplicate'; end if;
  if public.ads_left_today(p_player_id) = 0 then return 'daily_limit'; end if;
  insert into public.ad_rewards (transaction_id, player_id) values (p_transaction_id, p_player_id);
  insert into public.points_ledger (player_id, amount, transaction_id)
  select p_player_id, points_per_ad, p_transaction_id from public.points_settings;
  return 'granted';
end $$;

-- Same as before, plus paying the points price in the same transaction.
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
    and now() >= o.starts_at and now() < o.ends_at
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
    where offer_id = v_offer.id and player_id = auth.uid() and period_key = v_key) then
    raise exception 'already_claimed';
  end if;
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

alter table public.points_settings enable row level security;
alter table public.ad_rewards enable row level security;
alter table public.points_ledger enable row level security;
revoke all on public.points_settings, public.ad_rewards, public.points_ledger from anon, authenticated;
revoke execute on function
  public.points_balance(uuid), public.ads_left_today(uuid), public.my_points(), public.grant_ad_reward(text, uuid)
from public, anon, authenticated;

grant select on public.points_ledger to authenticated;
create policy "own points" on public.points_ledger for select to authenticated
  using (player_id = (select auth.uid()));
grant insert (points_price), update (points_price) on public.offers to authenticated;
grant execute on function public.my_points() to authenticated;
grant execute on function public.grant_ad_reward(text, uuid) to service_role;
