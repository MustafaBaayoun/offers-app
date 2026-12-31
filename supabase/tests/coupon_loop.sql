\set owner '''00000000-0000-0000-0000-000000000001'''
\set player '''00000000-0000-0000-0000-000000000002'''
\set rival '''00000000-0000-0000-0000-000000000003'''
\set admin '''00000000-0000-0000-0000-000000000004'''
\set minor '''00000000-0000-0000-0000-000000000005'''

insert into auth.users values
  (:owner, '{}'), (:rival, '{}'), (:admin, '{"birth_date": "not a date"}'),
  (:player, '{"display_name": "Maya", "birth_date": "1995-04-01"}'),
  (:minor, jsonb_build_object('birth_date', (now() - interval '17 years')::date));
insert into admins values (:admin);

set role authenticated;

-- A new business is pending, so its offers are hidden.
set request.jwt.claim.sub = :owner;
select create_business('Cedar Cafe', 'Cafe', 'Beirut', '') as biz \gset
select pg_temp.give_plan(:'biz', 'starter');
select pg_temp.expect_error($$select create_business('Two', 'Cafe', 'Beirut', '')$$, 'already_has_business');
select pg_temp.expect_error($$update businesses set status = 'approved'$$, 'permission denied');
insert into offers (business_id, title_en, percent_off, period, ends_at, status)
  values (:'biz', 'Coffee', 20, 'daily', now() + interval '30 days', 'live');
insert into offers (business_id, title_en, percent_off, period, ends_at, status, max_claims)
  values (:'biz', 'Last one', 10, 'seasonal', now() + interval '30 days', 'live', 1);
select id as daily from offers where title_en = 'Coffee' \gset
select id as single from offers where title_en = 'Last one' \gset

set request.jwt.claim.sub = :player;
select pg_temp.expect((select count(*) = 0 from offers), 'offers of a pending business are hidden');
select pg_temp.expect_error(format('select claim_offer(%L, ''test-phone'')', :'daily'), 'offer_unavailable');
select pg_temp.expect_error(format('select set_business_status(%L, ''approved'')', :'biz'), 'not_allowed');
select pg_temp.expect_error('select * from admins', 'permission denied');
select pg_temp.expect_error($$insert into coupons (offer_id) values (gen_random_uuid())$$, 'permission denied');

set request.jwt.claim.sub = :admin;
select set_business_status(:'biz', 'approved');

set request.jwt.claim.sub = :minor;
select pg_temp.expect_error(format('select claim_offer(%L, ''test-phone'')', :'daily'), 'must_be_18');
set request.jwt.claim.sub = :admin;
select pg_temp.expect_error(format('select claim_offer(%L, ''test-phone'')', :'daily'), 'must_be_18');

-- Claim once, and never past the limit.
set request.jwt.claim.sub = :player;
select claim_offer(:'daily', 'test-phone') as coupon \gset
select pg_temp.expect_error(format('select claim_offer(%L, ''test-phone'')', :'daily'), 'already_claimed');
select claim_offer(:'single', 'test-phone');
select pg_temp.expect(
  (select expires_at = (date_trunc('day', now() at time zone 'Asia/Beirut') + interval '1 day') at time zone 'Asia/Beirut'
   from coupons where id = :'coupon'), 'daily coupon ends at midnight in Beirut');
select code from show_coupon_code(:'coupon') \gset
select pg_temp.expect(:'code' ~ '^[A-HJ-NP-Z2-9]{8}$', 'code format');

reset role;
update profiles set birth_date = '1990-01-01' where id = :rival;
set role authenticated;

-- Another business cannot see or use the code.
set request.jwt.claim.sub = :rival;
select create_business('Rival', 'Cafe', 'Tripoli', '') as rivalbiz \gset
select pg_temp.expect_error(format('select claim_offer(%L, ''test-phone'')', :'single'), 'offer_sold_out');
select pg_temp.expect((select count(*) = 0 from coupons), 'coupons are private');
select pg_temp.expect_error(format('select check_coupon(%L)', :'code'), 'code_invalid');
select pg_temp.expect_error(format('select redeem_coupon(%L, 10, ''USD'')', :'code'), 'code_invalid');
select pg_temp.expect_error(format('select show_coupon_code(%L)', :'coupon'), 'coupon_unavailable');
select pg_temp.expect_error(format('select * from offer_stats(%L, now())', :'biz'), 'not_allowed');
select pg_temp.expect_error(format(
  'insert into offers (business_id, title_en, percent_off, period, ends_at) values (%L, ''x'', 5, ''daily'', now() + interval ''1 day'')',
  :'biz'), 'row-level security');

-- The owner changes the offer after the claim; the coupon keeps its 20%.
set request.jwt.claim.sub = :owner;
update offers set percent_off = 5 where id = :'daily';
select pg_temp.expect((select percent_off = 20 from check_coupon(lower(:'code'))), 'claimed discount is kept');
select pg_temp.expect_error(format('select redeem_coupon(%L, 0, ''USD'')', :'code'), 'bill_invalid');
select pg_temp.expect_error(format('select redeem_coupon(%L, ''NaN'', ''USD'')', :'code'), 'bill_invalid');
select pg_temp.expect(
  (select discount_amount = 2.51 and amount_due = 10.04 from redeem_coupon(:'code', 12.55, 'USD')), 'discount sum');
select pg_temp.expect_error(format('select redeem_coupon(%L, 10, ''USD'')', :'code'), 'code_invalid');
select pg_temp.expect(
  (select claimed = 1 and redeemed = 1 and sales_usd = 10.04 and discount_usd = 2.51 and sales_lbp = 0
   from offer_stats(:'biz', now() - interval '1 day') where offer_id = :'daily'), 'dashboard totals');
select pg_temp.expect_error('select delete_my_account()', 'owns_business');

-- A used coupon from an earlier day still counts, and other players can get theirs.
reset role;
update coupons set period_key = '2020-01-01', expires_at = now() - interval '1 day' where id = :'coupon';
set role authenticated;
set request.jwt.claim.sub = :player;
select pg_temp.expect_error(format('select claim_offer(%L, ''test-phone'')', :'daily'), 'already_claimed');
set request.jwt.claim.sub = :rival;
select pg_temp.expect(claim_offer(:'daily', 'test-phone') is not null, 'another player gets the coupon');

-- An expired code stops working.
set request.jwt.claim.sub = :player;
select pg_temp.expect_error(format('select show_coupon_code(%L)', :'coupon'), 'coupon_unavailable');
select code from show_coupon_code((select id from coupons where status = 'active')) \gset
reset role;
update coupons set code_expires_at = now() - interval '1 second' where code = :'code';
set role authenticated;
set request.jwt.claim.sub = :owner;
select pg_temp.expect_error(format('select redeem_coupon(%L, 10, ''USD'')', :'code'), 'code_invalid');

-- Deleting a player keeps the sale on the business dashboard.
set request.jwt.claim.sub = :player;
select delete_my_account();
set request.jwt.claim.sub = :owner;
select pg_temp.expect((select sum(redeemed) = 1 from offer_stats(:'biz', now() - interval '1 day')), 'sale is kept');

reset role;
set role anon;
select pg_temp.expect_error('select * from offers', 'permission denied');
select pg_temp.expect_error(format('select claim_offer(%L, ''test-phone'')', :'daily'), 'permission denied');
