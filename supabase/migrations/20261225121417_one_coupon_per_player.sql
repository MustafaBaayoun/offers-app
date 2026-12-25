-- A player gets each offer's coupon once, ever. Before, a daily, weekly or monthly offer could be taken again
-- in the next period. The period now only decides how long the coupon can be used.
alter table public.coupons
  drop constraint coupons_offer_id_player_id_period_key_key,
  add constraint coupons_one_per_player unique (offer_id, player_id);

-- Same as before, except that any earlier coupon for the offer counts, not only one from this period.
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
    where offer_id = v_offer.id and player_id = auth.uid()) then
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
