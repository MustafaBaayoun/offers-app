\set owner '''00000000-0000-0000-0000-000000000001'''
\set a '''00000000-0000-0000-0000-00000000000a'''
\set b '''00000000-0000-0000-0000-00000000000b'''
\set c '''00000000-0000-0000-0000-00000000000c'''
\set again '''00000000-0000-0000-0000-00000000000d'''

insert into auth.users (id, raw_user_meta_data, email) values (:owner, '{}', 'owner@example.com'),
  (:a, '{"birth_date": "1995-04-01"}', 'a@example.com'), (:b, '{"birth_date": "1995-04-01"}', 'b@example.com'),
  (:c, '{"birth_date": "1995-04-01"}', 'c@example.com');
insert into admins values (:owner);
update points_settings set accounts_per_device = 2;
select pg_temp.expect((select not phone_required from points_settings), 'phone numbers are not asked for at first');

set role authenticated;
set request.jwt.claim.sub = :owner;
select create_business('Cedar Cafe', 'Cafe', 'Beirut', '') as biz \gset
select set_business_status(:'biz', 'approved');
select pg_temp.give_plan(:'biz', 'pro');
insert into offers (business_id, title_en, percent_off, period, ends_at, status)
  values (:'biz', 'Tea', 20, 'seasonal', now() + interval '30 days', 'live'), (:'biz', 'Cake', 20, 'seasonal', now() + interval '30 days', 'live');
select id as tea from offers where title_en = 'Tea' \gset
select id as cake from offers where title_en = 'Cake' \gset

-- Every offer has a total.
select pg_temp.expect((select bool_and(max_claims = 500) from offers), 'a limit by default');
select pg_temp.expect_error(format('update offers set max_claims = null where id = %L', :'tea'), 'null value');

-- Two accounts per phone can get coupons.
set request.jwt.claim.sub = :a;
select pg_temp.expect_error(format('select claim_offer(%L)', :'tea'), 'app_outdated');
select pg_temp.expect_error(format('select claim_offer(%L, '''')', :'tea'), 'app_outdated');
select claim_offer(:'tea', 'phone-one');
set request.jwt.claim.sub = :b;
select claim_offer(:'tea', 'phone-one');
set request.jwt.claim.sub = :c;
select pg_temp.expect_error(format('select claim_offer(%L, ''phone-one'')', :'tea'), 'device_full');
set request.jwt.claim.sub = :a;
select pg_temp.expect(claim_offer(:'cake', 'phone-one') is not null, 'a known account goes on');

-- Deleting an account does not free its place, but its owner can come back to it.
select delete_my_account();
set request.jwt.claim.sub = :c;
select pg_temp.expect_error(format('select claim_offer(%L, ''phone-one'')', :'tea'), 'device_full');
set request.jwt.claim.sub = :owner;
insert into offers (business_id, title_en, percent_off, period, ends_at, status)
  values (:'biz', 'Juice', 20, 'seasonal', now() + interval '30 days', 'live');
select id as juice from offers where title_en = 'Juice' \gset
reset role;
insert into auth.users (id, raw_user_meta_data, email) values (:again, '{"birth_date": "1995-04-01"}', 'a@example.com');
set role authenticated;
set request.jwt.claim.sub = :again;
select pg_temp.expect(claim_offer(:'juice', 'phone-one') is not null, 'the same person comes back');

-- With the rule on, only a confirmed number gets coupons.
reset role;
update points_settings set phone_required = true;
set role authenticated;
set request.jwt.claim.sub = :c;
select pg_temp.expect_error(format('select claim_offer(%L, ''phone-two'')', :'tea'), 'phone_needed');
reset role;
update auth.users set phone = '96170123456' where id = :c;
set role authenticated;
select pg_temp.expect_error(format('select claim_offer(%L, ''phone-two'')', :'tea'), 'phone_needed');
reset role;
update auth.users set phone_confirmed_at = now() where id = :c;
set role authenticated;
select pg_temp.expect(claim_offer(:'tea', 'phone-two') is not null, 'a confirmed number');

select pg_temp.expect_error('select * from device_accounts', 'permission denied');
select pg_temp.expect_error('update points_settings set phone_required = false', 'permission denied');
select pg_temp.expect_error($$select use_device(auth.uid(), 'phone-three')$$, 'permission denied');
reset role;
select pg_temp.expect((select count(*) = 0 from device_accounts where device_key like '%phone%'), 'phones are scrambled');
