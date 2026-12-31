-- Makes many accounts for one person less useful: a confirmed phone number before the first coupon, few accounts per
-- phone, and a total number of uses on every offer.

alter table public.points_settings
  -- Off until phone codes work, or nobody could get a coupon. Switch it on in the SQL editor:
  -- update points_settings set phone_required = true;
  add column phone_required boolean not null default false,
  add column accounts_per_device int not null default 2 check (accounts_per_device > 0);

-- The accounts that got coupons on each phone, all in scrambled form. A row stays when its account is deleted.
create table public.device_accounts (
  device_key text not null,
  player_id uuid not null,
  account_keys text[] not null,
  last_used timestamptz not null default now(),
  primary key (device_key, player_id)
);

-- Notes that a player gets a coupon on this phone, or refuses when other accounts have used it up.
create function public.use_device(p_player_id uuid, p_device text) returns void
language plpgsql set search_path = '' as $$
declare
  v_device text;
  v_keys text[] := array(select public.account_keys(p_player_id));
begin
  -- App versions from before this rule send nothing.
  if p_device is null or char_length(p_device) not between 8 and 200 then raise exception 'app_outdated'; end if;
  select encode(sha256(convert_to(s.secret || 'device:' || p_device, 'UTF8')), 'hex') into v_device
  from public.account_key_secret s;
  -- Two accounts on one phone take turns, which keeps the limit exact.
  perform pg_advisory_xact_lock(hashtextextended(v_device, 0));
  -- Someone who deleted an account and came back with the same email or phone number keeps their place.
  update public.device_accounts d
  set last_used = now(), account_keys = array(select distinct unnest(d.account_keys || v_keys))
  where d.device_key = v_device and (d.player_id = p_player_id or d.account_keys && v_keys);
  if found then return; end if;
  if (select count(*) from public.device_accounts d where d.device_key = v_device)
    >= (select accounts_per_device from public.points_settings) then
    raise exception 'device_full';
  end if;
  insert into public.device_accounts (device_key, player_id, account_keys) values (v_device, p_player_id, v_keys);
end $$;

-- Same as before, plus the phone number and the limit per phone.
drop function public.claim_offer(uuid);
create function public.claim_offer(p_offer_id uuid, p_device text default null) returns uuid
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
  -- Last, so that nobody pays for or waits for a code for a coupon they could not get anyway.
  if (select phone_required from public.points_settings) and not exists (
    select 1 from auth.users where id = auth.uid() and phone <> '' and phone_confirmed_at is not null) then
    raise exception 'phone_needed';
  end if;
  perform public.use_device(auth.uid(), p_device);

  insert into public.coupons (offer_id, player_id, percent_off, period_key, expires_at)
  values (v_offer.id, auth.uid(), v_offer.percent_off, v_key, v_end)
  returning id into v_id;
  if v_offer.points_price > 0 then
    insert into public.points_ledger (player_id, amount, coupon_id) values (auth.uid(), -v_offer.points_price, v_id);
  end if;
  return v_id;
end $$;

-- Same as before, plus clearing phones not used for a year.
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
  delete from public.device_accounts where last_used < now() - interval '1 year';
end $$;

-- Every offer has a total number of uses. Offers without one get 500 more than are taken now.
update public.offers o set max_claims = 500 + (select count(*) from public.coupons c where c.offer_id = o.id)
where max_claims is null;
alter table public.offers alter column max_claims set default 500, alter column max_claims set not null;

alter table public.device_accounts enable row level security;
revoke all on public.device_accounts from anon, authenticated;
revoke execute on function public.use_device(uuid, text), public.claim_offer(uuid, text) from public, anon, authenticated;
grant execute on function public.claim_offer(uuid, text) to authenticated;
