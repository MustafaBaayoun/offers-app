\set owner '''00000000-0000-0000-0000-000000000001'''
\set rival '''00000000-0000-0000-0000-000000000003'''
\set admin '''00000000-0000-0000-0000-000000000004'''

insert into auth.users values (:owner, '{}'), (:rival, '{}'), (:admin, '{}');
insert into admins values (:admin);
create function pg_temp.add_offer(p_biz uuid, p_status offer_status) returns uuid language sql as $$
  insert into offers (business_id, title_en, percent_off, period, ends_at, status)
  values (p_biz, 'Coffee', 20, 'daily', now() + interval '30 days', p_status) returning id;
$$;
select pg_temp.expect((select count(*) = 3 and max(price_usd) <= 20 from business_plans), 'three plans of at most $20');

set role authenticated;
set request.jwt.claim.sub = :owner;
select create_business('Cedar Cafe', 'Cafe', 'Beirut', '') as biz \gset

-- Without a plan, an offer can only be prepared.
select pg_temp.expect_error(format('select pg_temp.add_offer(%L, ''live'')', :'biz'), 'plan_required');
select pg_temp.add_offer(:'biz', 'draft') as first \gset
select pg_temp.expect_error(format('update offers set status = ''live'' where id = %L', :'first'), 'plan_required');

-- Asking for a plan does not start it, and only an admin can confirm it.
select request_plan(:'biz', 'pro') as old_request \gset
select request_plan(:'biz', 'starter') as request \gset
select pg_temp.expect((select count(*) = 1 from business_subscriptions), 'one open request');
select pg_temp.expect_error(format('update offers set status = ''live'' where id = %L', :'first'), 'plan_required');
select pg_temp.expect_error(format('select confirm_plan(%L)', :'request'), 'not_allowed');
select pg_temp.expect_error('update business_subscriptions set starts_at = now()', 'permission denied');
select pg_temp.expect_error('update business_plans set price_usd = 0', 'permission denied');
select pg_temp.expect_error(format('select active_plan(%L)', :'biz'), 'permission denied');

set request.jwt.claim.sub = :rival;
select pg_temp.expect((select count(*) = 0 from business_subscriptions), 'subscriptions are private');
select pg_temp.expect_error(format('select request_plan(%L, ''pro'')', :'biz'), 'not_allowed');
select cancel_plan_request(:'request');

set request.jwt.claim.sub = :admin;
select pg_temp.expect_error(format('select confirm_plan(%L)', :'old_request'), 'plan_request_gone');
select confirm_plan(:'request');
select pg_temp.expect_error(format('select confirm_plan(%L)', :'request'), 'plan_request_gone');

-- Starter has room for two live offers.
set request.jwt.claim.sub = :owner;
update offers set status = 'live' where id = :'first';
select pg_temp.add_offer(:'biz', 'live') as second \gset
select pg_temp.expect_error(format('select pg_temp.add_offer(%L, ''live'')', :'biz'), 'plan_limit');
update offers set title_en = 'Tea' where id = :'second';
update offers set status = 'paused' where id = :'second';
select pg_temp.add_offer(:'biz', 'live');
select pg_temp.expect_error(format('update offers set status = ''live'' where id = %L', :'second'), 'plan_limit');
select pg_temp.expect_error(format('select * from weekly_sales(%L)', :'biz'), 'plan_required');
select pg_temp.expect_error(format('select * from export_redemptions(%L)', :'biz'), 'plan_required');

-- A renewal continues after the paid month. An upgrade starts at once.
select request_plan(:'biz', 'starter') as request \gset
set request.jwt.claim.sub = :admin;
select confirm_plan(:'request');
select pg_temp.expect((select starts_at = now() + interval '1 month' from business_subscriptions where id = :'request'), 'renewal waits');
set request.jwt.claim.sub = :owner;
select request_plan(:'biz', 'pro') as request \gset
set request.jwt.claim.sub = :admin;
select confirm_plan(:'request');
select pg_temp.expect((select starts_at = now() from business_subscriptions where id = :'request'), 'upgrade starts now');

set request.jwt.claim.sub = :owner;
update offers set status = 'live' where id = :'second';
select pg_temp.expect((select count(*) = 8 and sum(redeemed) = 0 from weekly_sales(:'biz')), 'eight weeks');
select pg_temp.expect((select count(*) = 0 from export_redemptions(:'biz')), 'export opens on Pro');
set request.jwt.claim.sub = :rival;
select pg_temp.expect_error(format('select * from weekly_sales(%L)', :'biz'), 'not_allowed');
select pg_temp.expect_error(format('select * from export_redemptions(%L)', :'biz'), 'not_allowed');

-- When every paid month is over, live offers keep their status, hidden from players, but cannot be extended or resumed.
reset role;
update business_subscriptions set starts_at = now() - interval '2 months', ends_at = now() - interval '1 day';
set role authenticated;
set request.jwt.claim.sub = :owner;
select pg_temp.expect((select count(*) = 3 from offers where status = 'live'), 'live offers keep their status');
select pg_temp.expect_error(format('update offers set ends_at = now() + interval ''90 days'' where id = %L', :'first'), 'plan_required');
update offers set status = 'paused' where id = :'first';
select pg_temp.expect_error(format('update offers set status = ''live'' where id = %L', :'first'), 'plan_required');
