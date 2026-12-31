\set owner '''00000000-0000-0000-0000-000000000001'''
\set player '''00000000-0000-0000-0000-000000000002'''
\set rival '''00000000-0000-0000-0000-000000000003'''
\set admin '''00000000-0000-0000-0000-000000000004'''
\set second '''00000000-0000-0000-0000-000000000005'''

insert into auth.users values (:owner, '{}'), (:rival, '{}'), (:admin, '{}'),
  (:player, '{"birth_date": "1990-01-01"}'), (:second, '{"birth_date": "1990-01-01"}');
insert into admins values (:admin);
create function pg_temp.add_offer(p_biz uuid, p_status offer_status) returns uuid language sql as $$
  insert into offers (business_id, title_en, percent_off, period, ends_at, status)
  values (p_biz, 'Coffee', 20, 'seasonal', now() + interval '30 days', p_status) returning id;
$$;

set role authenticated;
set request.jwt.claim.sub = :owner;
select create_business('Cedar Cafe', 'Cafe', 'Beirut', '') as biz \gset
set request.jwt.claim.sub = :rival;
select create_business('Rival Cafe', 'Cafe', 'Beirut', '') as other \gset
select pg_temp.expect_error(format('select pg_temp.add_offer(%L, ''draft'')', :'biz'), 'row-level security');

-- An admin adds a live offer for a business that has no plan. The business sees it and can change it.
set request.jwt.claim.sub = :admin;
select set_business_status(:'biz', 'approved');
select pg_temp.add_offer(:'biz', 'live') as ours \gset
select pg_temp.expect((select added_by_admin from offers where id = :'ours'), 'marked as added by an admin');
select pg_temp.expect_error(format('update offers set added_by_admin = false where id = %L', :'ours'), 'permission denied');
set request.jwt.claim.sub = :owner;
update offers set max_claims = 1 where id = :'ours';
select pg_temp.expect((select max_claims = 1 from offers where id = :'ours'), 'the business edits an offer from an admin');
select pg_temp.expect_error(format('select pg_temp.add_offer(%L, ''live'')', :'biz'), 'plan_required');
select pg_temp.expect_error(format('update offers set ends_at = now() + interval ''90 days'' where id = %L', :'ours'), 'plan_required');

-- It does not use up the two live offers of Starter.
select pg_temp.give_plan(:'biz', 'starter');
select pg_temp.add_offer(:'biz', 'live') as own \gset
select pg_temp.add_offer(:'biz', 'live');
select pg_temp.expect_error(format('select pg_temp.add_offer(%L, ''live'')', :'biz'), 'plan_limit');
select pg_temp.expect((select not added_by_admin from offers where id = :'own'), 'own offers are not marked');
update offers set status = 'paused' where id = :'ours';
update offers set status = 'live' where id = :'ours';

-- Another business cannot change it or see its numbers.
set request.jwt.claim.sub = :rival;
update offers set percent_off = 99 where id = :'ours';
select pg_temp.expect((select percent_off = 20 from offers where id = :'ours'), 'a rival changes nothing');
select pg_temp.expect_error(format('select * from offer_stats(%L, ''-infinity'')', :'biz'), 'not_allowed');

-- The number of uses counts all players. Raising it opens the offer again.
set request.jwt.claim.sub = :player;
select claim_offer(:'ours', 'test-phone') as coupon \gset
set request.jwt.claim.sub = :second;
select pg_temp.expect_error(format('select claim_offer(%L, ''test-phone'')', :'ours'), 'offer_sold_out');
set request.jwt.claim.sub = :owner;
update offers set max_claims = 2, percent_off = 10, period = 'daily', ends_at = now() + interval '1 day' where id = :'ours';
set request.jwt.claim.sub = :second;
select pg_temp.expect(claim_offer(:'ours', 'test-phone') is not null, 'a higher number of uses opens the offer');
set request.jwt.claim.sub = :player;
select pg_temp.expect((select percent_off = 20 and expires_at > now() + interval '29 days' from coupons where id = :'coupon'),
  'a coupon already taken keeps its discount and last day');
set request.jwt.claim.sub = :admin;
select pg_temp.expect((select claimed = 2 from offer_stats(:'biz', '-infinity') where offer_id = :'ours'), 'admins see the uses');
