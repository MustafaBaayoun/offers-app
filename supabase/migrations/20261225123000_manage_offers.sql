-- Businesses edit their own offers at any time. Admins can add and edit offers for any business.

-- Lets the business see which offers it did not add itself.
alter table public.offers add column added_by_admin boolean not null default false;

-- Coupons keep their own copy of the discount and last day, so an edit never changes one a player already has.
grant update (period) on public.offers to authenticated;
create policy "admins manage offers" on public.offers for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- Same as before, except that admins need no plan, and what they add does not use up the business's plan.
create or replace function public.check_offer_plan() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_plan public.business_plan;
  v_limit int;
begin
  if tg_op = 'INSERT' then
    new.added_by_admin := public.is_admin() and not public.is_owner(new.business_id);
  end if;
  if public.is_admin() or new.status <> 'live' or new.ends_at <= now() then return new; end if;
  if tg_op = 'UPDATE' and old.status = 'live' and new.ends_at <= old.ends_at then return new; end if;
  -- The lock keeps the limit exact when two offers are published at once.
  perform 1 from public.businesses where id = new.business_id for update;
  v_plan := public.active_plan(new.business_id);
  if v_plan is null then raise exception 'plan_required'; end if;
  select live_offers into v_limit from public.business_plans where plan = v_plan;
  if not new.added_by_admin and v_limit is not null and (
    select count(*) from public.offers
    where business_id = new.business_id and id <> new.id and status = 'live' and ends_at > now() and not added_by_admin
  ) >= v_limit then raise exception 'plan_limit'; end if;
  return new;
end $$;

-- Same as before, but admins can read it too, to see how many coupons are taken.
create or replace function public.offer_stats(p_business_id uuid, p_since timestamptz)
returns table (
  offer_id uuid, claimed bigint, redeemed bigint,
  sales_usd numeric, discount_usd numeric, sales_lbp numeric, discount_lbp numeric
)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not (public.is_member(p_business_id) or public.is_admin()) then raise exception 'not_allowed'; end if;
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
