-- Accounts, businesses, offers, coupons and redemptions.
-- Clients never write coupons or redemptions directly: they call the functions below.

create type public.business_status as enum ('pending', 'approved', 'blocked');
create type public.member_role as enum ('owner', 'staff');
create type public.offer_period as enum ('daily', 'weekly', 'monthly', 'seasonal');
create type public.offer_status as enum ('draft', 'live', 'paused');
create type public.coupon_status as enum ('active', 'redeemed');
create type public.bill_currency as enum ('USD', 'LBP');

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default '' check (char_length(display_name) <= 80),
  birth_date date,
  created_at timestamptz not null default now()
);

-- Rows are added by hand in the SQL editor. No client can read or write this table.
create table public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade
);

create table public.businesses (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 80),
  category text not null check (char_length(category) between 2 and 40),
  city text not null check (char_length(city) between 2 and 60),
  phone text not null default '' check (char_length(phone) <= 30),
  status public.business_status not null default 'pending',
  created_at timestamptz not null default now()
);

create table public.business_members (
  business_id uuid not null references public.businesses (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role public.member_role not null,
  primary key (business_id, user_id)
);
create index on public.business_members (user_id);

create table public.offers (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  title_en text not null default '' check (char_length(title_en) <= 100),
  title_ar text not null default '' check (char_length(title_ar) <= 100),
  percent_off int not null check (percent_off between 1 and 100),
  period public.offer_period not null,
  starts_at timestamptz not null default now(),
  ends_at timestamptz not null,
  max_claims int check (max_claims > 0),
  status public.offer_status not null default 'draft',
  created_at timestamptz not null default now(),
  check (ends_at > starts_at),
  check (title_en <> '' or title_ar <> '')
);
create index on public.offers (business_id);

create table public.coupons (
  id uuid primary key default gen_random_uuid(),
  offer_id uuid not null references public.offers (id) on delete cascade,
  player_id uuid references auth.users (id) on delete set null,
  -- Copied from the offer, so later edits do not change a coupon already claimed.
  percent_off int not null check (percent_off between 1 and 100),
  period_key text not null,
  status public.coupon_status not null default 'active',
  claimed_at timestamptz not null default now(),
  expires_at timestamptz not null,
  code text unique,
  code_expires_at timestamptz,
  unique (offer_id, player_id, period_key)
);
create index on public.coupons (player_id);

create table public.redemptions (
  id uuid primary key default gen_random_uuid(),
  -- One redemption per coupon, enforced by the database.
  coupon_id uuid not null unique references public.coupons (id) on delete cascade,
  business_id uuid not null references public.businesses (id) on delete cascade,
  staff_id uuid references auth.users (id) on delete set null,
  currency public.bill_currency not null,
  bill_amount numeric(14, 2) not null check (bill_amount > 0),
  discount_amount numeric(14, 2) not null check (discount_amount >= 0),
  created_at timestamptz not null default now()
);
create index on public.redemptions (business_id, created_at);

-- Every new login gets a profile.
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, display_name, birth_date)
  values (
    new.id,
    left(coalesce(new.raw_user_meta_data ->> 'display_name', ''), 80),
    case when pg_input_is_valid(new.raw_user_meta_data ->> 'birth_date', 'date')
      then (new.raw_user_meta_data ->> 'birth_date')::date end
  );
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

create function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.admins where user_id = (select auth.uid()));
$$;

create function public.is_member(p_business_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.business_members
    where business_id = p_business_id and user_id = (select auth.uid())
  );
$$;

create function public.is_owner(p_business_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.business_members
    where business_id = p_business_id and user_id = (select auth.uid()) and role = 'owner'
  );
$$;

create function public.create_business(p_name text, p_category text, p_city text, p_phone text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid;
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;
  -- Serialise per user, so a double tap cannot create two businesses.
  perform 1 from public.profiles where id = auth.uid() for update;
  if exists (select 1 from public.business_members where user_id = auth.uid()) then
    raise exception 'already_has_business';
  end if;
  insert into public.businesses (name, category, city, phone)
  values (trim(p_name), trim(p_category), trim(p_city), trim(coalesce(p_phone, '')))
  returning id into v_id;
  insert into public.business_members (business_id, user_id, role) values (v_id, auth.uid(), 'owner');
  return v_id;
end $$;

create function public.set_business_status(p_business_id uuid, p_status public.business_status)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'not_allowed'; end if;
  update public.businesses set status = p_status where id = p_business_id;
end $$;

-- Periods follow the calendar in Beirut. Weeks start on Monday.
create function public.claim_offer(p_offer_id uuid) returns uuid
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

  select birth_date into v_birth from public.profiles where id = auth.uid();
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

  insert into public.coupons (offer_id, player_id, percent_off, period_key, expires_at)
  values (v_offer.id, auth.uid(), v_offer.percent_off, v_key, v_end)
  returning id into v_id;
  return v_id;
end $$;

-- The player opens a coupon at the till: a fresh code that works for five minutes.
create function public.show_coupon_code(p_coupon_id uuid)
returns table (code text, code_expires_at timestamptz)
language plpgsql security definer set search_path = '' as $$
declare
  c_alphabet constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; -- 32 letters, no I, O, 0 or 1
  v_bytes bytea := decode(replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''), 'hex');
  v_code text := '';
  v_i int;
begin
  -- Bytes 0-5 and 9-15 of a random uuid carry no fixed version bits.
  foreach v_i in array array[0, 1, 2, 3, 4, 5, 9, 10] loop
    v_code := v_code || substr(c_alphabet, (get_byte(v_bytes, v_i) % 32) + 1, 1);
  end loop;
  return query
    update public.coupons c
    set code = v_code, code_expires_at = least(now() + interval '5 minutes', c.expires_at)
    where c.id = p_coupon_id and c.player_id = auth.uid()
      and c.status = 'active' and c.expires_at > now()
    returning c.code, c.code_expires_at;
  if not found then raise exception 'coupon_unavailable'; end if;
end $$;

-- What staff see before they confirm. Codes of other businesses look like unknown codes.
create function public.check_coupon(p_code text)
returns table (title_en text, title_ar text, percent_off int)
language plpgsql stable security definer set search_path = '' as $$
begin
  return query
    select o.title_en, o.title_ar, c.percent_off
    from public.coupons c
    join public.offers o on o.id = c.offer_id
    join public.businesses b on b.id = o.business_id
    where c.code = upper(trim(p_code)) and c.status = 'active'
      and c.code_expires_at > now() and b.status = 'approved'
      and public.is_member(o.business_id);
  if not found then raise exception 'code_invalid'; end if;
end $$;

create function public.redeem_coupon(p_code text, p_bill numeric, p_currency public.bill_currency)
returns table (discount_amount numeric, amount_due numeric)
language plpgsql security definer set search_path = '' as $$
declare
  v_coupon public.coupons;
  v_business uuid;
  v_bill numeric := round(p_bill, case p_currency when 'LBP' then 0 else 2 end);
  v_discount numeric;
begin
  if v_bill is null or v_bill <= 0 or v_bill >= 1e12 then raise exception 'bill_invalid'; end if;

  -- The row lock makes a second scan of the same code wait, then fail.
  select c.* into v_coupon from public.coupons c
  where c.code = upper(trim(p_code)) and c.status = 'active' and c.code_expires_at > now()
  for update;
  if not found then raise exception 'code_invalid'; end if;

  select o.business_id into v_business from public.offers o
  join public.businesses b on b.id = o.business_id
  where o.id = v_coupon.offer_id and b.status = 'approved';
  if v_business is null or not public.is_member(v_business) then raise exception 'code_invalid'; end if;

  v_discount := round(v_bill * v_coupon.percent_off / 100, case p_currency when 'LBP' then 0 else 2 end);
  update public.coupons set status = 'redeemed', code = null, code_expires_at = null where id = v_coupon.id;
  insert into public.redemptions (coupon_id, business_id, staff_id, currency, bill_amount, discount_amount)
  values (v_coupon.id, v_business, auth.uid(), p_currency, v_bill, v_discount);
  return query select v_discount, v_bill - v_discount;
end $$;

-- One row per offer; money is kept apart per currency.
create function public.offer_stats(p_business_id uuid, p_since timestamptz)
returns table (
  offer_id uuid, claimed bigint, redeemed bigint,
  sales_usd numeric, discount_usd numeric, sales_lbp numeric, discount_lbp numeric
)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_member(p_business_id) then raise exception 'not_allowed'; end if;
  return query
    select o.id,
      (select count(*) from public.coupons c where c.offer_id = o.id and c.claimed_at >= p_since),
      count(r.id),
      coalesce(sum(r.bill_amount - r.discount_amount) filter (where r.currency = 'USD'), 0),
      coalesce(sum(r.discount_amount) filter (where r.currency = 'USD'), 0),
      coalesce(sum(r.bill_amount - r.discount_amount) filter (where r.currency = 'LBP'), 0),
      coalesce(sum(r.discount_amount) filter (where r.currency = 'LBP'), 0)
    from public.offers o
    left join public.coupons c on c.offer_id = o.id
    left join public.redemptions r on r.coupon_id = c.id and r.created_at >= p_since
    where o.business_id = p_business_id
    group by o.id;
end $$;

create function public.delete_my_account() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;
  if exists (select 1 from public.business_members where user_id = auth.uid() and role = 'owner') then
    raise exception 'owns_business';
  end if;
  delete from auth.users where id = auth.uid();
end $$;

-- Access. Start from nothing, then open only what each app needs.
revoke all on all tables in schema public from anon, authenticated;
revoke execute on all functions in schema public from public, anon, authenticated;

alter table public.profiles enable row level security;
alter table public.admins enable row level security;
alter table public.businesses enable row level security;
alter table public.business_members enable row level security;
alter table public.offers enable row level security;
alter table public.coupons enable row level security;
alter table public.redemptions enable row level security;

grant select, update (display_name) on public.profiles to authenticated;
create policy "own profile" on public.profiles for select to authenticated using (id = (select auth.uid()));
create policy "edit own profile" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

grant select, update (name, category, city, phone) on public.businesses to authenticated;
create policy "read businesses" on public.businesses for select to authenticated
  using (status = 'approved' or public.is_member(id) or public.is_admin());
create policy "owner edits business" on public.businesses for update to authenticated
  using (public.is_owner(id)) with check (public.is_owner(id));

grant select on public.business_members to authenticated;
create policy "own memberships" on public.business_members for select to authenticated
  using (user_id = (select auth.uid()));

grant select on public.offers to authenticated;
grant insert (business_id, title_en, title_ar, percent_off, period, starts_at, ends_at, max_claims, status)
  on public.offers to authenticated;
grant update (title_en, title_ar, percent_off, ends_at, max_claims, status) on public.offers to authenticated;
create policy "read offers" on public.offers for select to authenticated using (
  public.is_member(business_id)
  or (status = 'live' and now() >= starts_at and now() < ends_at
    and exists (select 1 from public.businesses b where b.id = business_id and b.status = 'approved'))
  -- A player keeps seeing the offer behind a coupon after the offer ends.
  or exists (select 1 from public.coupons c where c.offer_id = offers.id and c.player_id = (select auth.uid()))
);
create policy "owner adds offers" on public.offers for insert to authenticated
  with check (public.is_owner(business_id));
create policy "owner edits offers" on public.offers for update to authenticated
  using (public.is_owner(business_id)) with check (public.is_owner(business_id));

grant select on public.coupons to authenticated;
create policy "own coupons" on public.coupons for select to authenticated
  using (player_id = (select auth.uid()));

grant select on public.redemptions to authenticated;
create policy "members read redemptions" on public.redemptions for select to authenticated
  using (public.is_member(business_id));

grant execute on function
  public.is_admin(), public.is_member(uuid), public.is_owner(uuid),
  public.create_business(text, text, text, text),
  public.set_business_status(uuid, public.business_status),
  public.claim_offer(uuid), public.show_coupon_code(uuid),
  public.check_coupon(text), public.redeem_coupon(text, numeric, public.bill_currency),
  public.offer_stats(uuid, timestamptz), public.delete_my_account()
to authenticated;
