-- Monthly plans for businesses. A business asks for a plan, pays, and an admin confirms the payment.

create type public.business_plan as enum ('starter', 'growth', 'pro'); -- lowest to highest

-- Change prices and limits in the SQL editor. A new price applies to new requests only.
create table public.business_plans (
  plan public.business_plan primary key,
  price_usd numeric(6, 2) not null check (price_usd between 0 and 20),
  live_offers int check (live_offers > 0) -- null means no limit
);
insert into public.business_plans values ('starter', 7.99, 2), ('growth', 13.99, 10), ('pro', 19.99, null);

-- One row per month of a plan. Without dates, the row is a request that waits for payment.
create table public.business_subscriptions (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses (id) on delete cascade,
  plan public.business_plan not null,
  price_usd numeric(6, 2) not null,
  requested_at timestamptz not null default now(),
  starts_at timestamptz,
  ends_at timestamptz,
  confirmed_by uuid references auth.users (id) on delete set null,
  check ((starts_at is null) = (ends_at is null) and (ends_at is null or ends_at > starts_at))
);
create index on public.business_subscriptions (business_id, ends_at);
create unique index business_subscriptions_one_request on public.business_subscriptions (business_id)
  where starts_at is null;

-- Months of two plans can overlap after an upgrade. The higher plan counts.
create function public.active_plan(p_business_id uuid) returns public.business_plan
language sql stable security definer set search_path = '' as $$
  select max(plan) from public.business_subscriptions
  where business_id = p_business_id and starts_at <= now() and ends_at > now();
$$;

-- A new choice replaces the old request under a new id, so an admin cannot confirm a plan that changed meanwhile.
create function public.request_plan(p_business_id uuid, p_plan public.business_plan) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid;
begin
  if not public.is_owner(p_business_id) then raise exception 'not_allowed'; end if;
  perform 1 from public.businesses where id = p_business_id for update;
  delete from public.business_subscriptions where business_id = p_business_id and starts_at is null;
  insert into public.business_subscriptions (business_id, plan, price_usd)
  select p_business_id, plan, price_usd from public.business_plans where plan = p_plan
  returning id into v_id;
  return v_id;
end $$;

create function public.cancel_plan_request(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.business_subscriptions
  where id = p_id and starts_at is null and (public.is_owner(business_id) or public.is_admin());
end $$;

-- An upgrade starts now. A renewal or a lower plan starts when the months already paid for end.
create function public.confirm_plan(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_request public.business_subscriptions;
  v_start timestamptz;
begin
  if not public.is_admin() then raise exception 'not_allowed'; end if;
  -- The business is locked first, as in request_plan, so the two take turns.
  perform 1 from public.businesses b join public.business_subscriptions s on s.business_id = b.id
  where s.id = p_id for update of b;
  select * into v_request from public.business_subscriptions where id = p_id and starts_at is null;
  if not found then raise exception 'plan_request_gone'; end if;
  select greatest(now(), max(ends_at)) into v_start from public.business_subscriptions
  where business_id = v_request.business_id and plan >= v_request.plan;
  update public.business_subscriptions
  set starts_at = v_start, ends_at = v_start + interval '1 month', confirmed_by = auth.uid()
  where id = p_id;
end $$;

-- Putting an offer live, or making a live one run longer, needs a plan with room for it.
-- Offers that are already live run to their last day, even if the plan ends first.
create function public.check_offer_plan() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_plan public.business_plan;
  v_limit int;
begin
  if new.status <> 'live' or new.ends_at <= now() then return new; end if;
  if tg_op = 'UPDATE' and old.status = 'live' and new.ends_at <= old.ends_at then return new; end if;
  -- The lock keeps the limit exact when two offers are published at once.
  perform 1 from public.businesses where id = new.business_id for update;
  v_plan := public.active_plan(new.business_id);
  if v_plan is null then raise exception 'plan_required'; end if;
  select live_offers into v_limit from public.business_plans where plan = v_plan;
  if v_limit is not null and (
    select count(*) from public.offers
    where business_id = new.business_id and id <> new.id and status = 'live' and ends_at > now()
  ) >= v_limit then raise exception 'plan_limit'; end if;
  return new;
end $$;
create trigger check_offer_plan before insert or update on public.offers
  for each row execute function public.check_offer_plan();

-- Growth and Pro: the last eight weeks, Monday to Sunday in Beirut, including weeks without sales.
create function public.weekly_sales(p_business_id uuid)
returns table (week date, redeemed bigint, sales_usd numeric, sales_lbp numeric)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_member(p_business_id) then raise exception 'not_allowed'; end if;
  if public.active_plan(p_business_id) >= 'growth' is not true then raise exception 'plan_required'; end if;
  return query
    select w.monday::date, count(r.id),
      coalesce(sum(r.bill_amount - r.discount_amount) filter (where r.currency = 'USD'), 0),
      coalesce(sum(r.bill_amount - r.discount_amount) filter (where r.currency = 'LBP'), 0)
    from (
      select date_trunc('week', now() at time zone 'Asia/Beirut') - make_interval(weeks => n) as monday
      from generate_series(0, 7) n
    ) w
    left join public.redemptions r on r.business_id = p_business_id
      and r.created_at >= w.monday at time zone 'Asia/Beirut'
      and r.created_at < (w.monday + interval '1 week') at time zone 'Asia/Beirut'
    group by w.monday order by w.monday desc;
end $$;

-- Pro: every redeemed coupon, for a spreadsheet. Players stay anonymous.
create function public.export_redemptions(p_business_id uuid)
returns table (
  id uuid, redeemed_at timestamptz, title_en text, title_ar text, percent_off int,
  currency public.bill_currency, bill_amount numeric, discount_amount numeric
)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_member(p_business_id) then raise exception 'not_allowed'; end if;
  if public.active_plan(p_business_id) is distinct from 'pro' then raise exception 'plan_required'; end if;
  return query
    select r.id, r.created_at, o.title_en, o.title_ar, c.percent_off, r.currency, r.bill_amount, r.discount_amount
    from public.redemptions r
    join public.coupons c on c.id = r.coupon_id
    join public.offers o on o.id = c.offer_id
    where r.business_id = p_business_id;
end $$;

alter table public.business_plans enable row level security;
alter table public.business_subscriptions enable row level security;
revoke all on public.business_plans, public.business_subscriptions from anon, authenticated;
revoke execute on function
  public.active_plan(uuid), public.request_plan(uuid, public.business_plan), public.cancel_plan_request(uuid),
  public.confirm_plan(uuid), public.check_offer_plan(), public.weekly_sales(uuid), public.export_redemptions(uuid)
from public, anon, authenticated;

grant select on public.business_plans, public.business_subscriptions to authenticated;
create policy "read plans" on public.business_plans for select to authenticated using (true);
create policy "read own subscriptions" on public.business_subscriptions for select to authenticated
  using (public.is_member(business_id) or public.is_admin());
grant execute on function
  public.request_plan(uuid, public.business_plan), public.cancel_plan_request(uuid), public.confirm_plan(uuid),
  public.weekly_sales(uuid), public.export_redemptions(uuid)
to authenticated;
