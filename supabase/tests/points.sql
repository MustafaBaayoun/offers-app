\set owner '''00000000-0000-0000-0000-000000000001'''
\set player '''00000000-0000-0000-0000-000000000002'''

insert into auth.users values (:owner, '{}'), (:player, '{"birth_date": "1995-04-01"}');
insert into admins values (:owner);
update points_settings set ads_per_day = 3;

set role authenticated;
set request.jwt.claim.sub = :owner;
select create_business('Cedar Cafe', 'Cafe', 'Beirut', '') as biz \gset
select pg_temp.give_plan(:'biz', 'starter');
select set_business_status(:'biz', 'approved');
select pg_temp.expect_error(format(
  'insert into offers (business_id, title_en, percent_off, period, ends_at, points_price) values (%L, ''x'', 26, ''daily'', now() + interval ''1 day'', 20)',
  :'biz'), 'points_discount_cap');
insert into offers (business_id, title_en, percent_off, period, ends_at, status, points_price)
  values (:'biz', 'Tea', 25, 'daily', now() + interval '30 days', 'live', 20);
select id as tea from offers \gset

-- Players cannot give themselves points.
set request.jwt.claim.sub = :player;
select pg_temp.expect_error($$select grant_ad_reward('t1', auth.uid())$$, 'permission denied');
select pg_temp.expect_error($$insert into points_ledger (player_id, amount) values (auth.uid(), 100)$$, 'permission denied');
select pg_temp.expect_error('update points_settings set points_per_ad = 1000', 'permission denied');
select pg_temp.expect((select balance = 0 and points_per_ad = 10 and ads_left = 3 from my_points()), 'starts empty');
select pg_temp.expect_error(format('select claim_offer(%L, ''test-phone'')', :'tea'), 'not_enough_points');

-- A confirmation counts once, and only up to the daily limit.
set role service_role;
select pg_temp.expect(grant_ad_reward('t1', :player) = 'granted', 'first ad');
select pg_temp.expect(grant_ad_reward('t1', :player) = 'duplicate', 'same ad again');
select pg_temp.expect(grant_ad_reward('t2', :player) = 'granted', 'second ad');
select pg_temp.expect(grant_ad_reward('t3', :player) = 'granted', 'third ad');
select pg_temp.expect(grant_ad_reward('t4', :player) = 'daily_limit', 'over the limit');
select pg_temp.expect(grant_ad_reward('t5', gen_random_uuid()) = 'unknown_player', 'unknown player');
reset role;
update ad_rewards set created_at = now() - interval '1 day';
set role service_role;
select pg_temp.expect(grant_ad_reward('t6', :player) = 'granted', 'a new day');

-- Claiming pays the price once.
set role authenticated;
select pg_temp.expect((select balance = 40 and ads_left = 2 from my_points()), 'balance after ads');
select claim_offer(:'tea', 'test-phone');
select pg_temp.expect_error(format('select claim_offer(%L, ''test-phone'')', :'tea'), 'already_claimed');
select pg_temp.expect((select balance = 20 from my_points()), 'price is paid once');
select pg_temp.expect((select count(*) = 5 and sum(amount) = 20 from points_ledger), 'history adds up');
set request.jwt.claim.sub = :owner;
select pg_temp.expect((select count(*) = 0 from points_ledger), 'history is private');

set request.jwt.claim.sub = :player;
select delete_my_account();
reset role;
select pg_temp.expect((select count(*) = 0 from points_ledger) and (select count(*) = 1 from coupons), 'points go with the account');
