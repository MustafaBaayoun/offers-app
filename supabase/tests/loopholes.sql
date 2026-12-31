\set owner '''00000000-0000-0000-0000-000000000001'''
\set player '''00000000-0000-0000-0000-000000000002'''
\set again '''00000000-0000-0000-0000-000000000003'''
\set other '''00000000-0000-0000-0000-000000000004'''

insert into auth.users (id, raw_user_meta_data, email) values
  (:owner, '{}', 'owner@example.com'), (:player, '{"birth_date": "1995-04-01"}', 'Some.One+a@gmail.com'),
  (:other, '{"birth_date": "1995-04-01"}', 'other+a@example.com');
update auth.users set phone = '96170123456' where id = :player;
insert into admins values (:owner);
update points_settings set rounds_per_day = 3, rounds_per_ad = 2, ads_per_day = 2;
create function pg_temp.play() returns text language plpgsql security definer as $$
declare v_id uuid := public.start_round();
begin
  update public.game_rounds set started_at = now() - interval '21 seconds' where id = v_id;
  return (select result from public.finish_round(v_id));
end $$;

-- Rounds give points only after an ad, and each ad opens a few.
set role authenticated;
set request.jwt.claim.sub = :player;
select pg_temp.expect((select rounds_left = 0 and rounds_locked = 3 and rounds_per_ad = 2 from my_points()), 'locked at first');
select pg_temp.expect(pg_temp.play() = 'ad_needed', 'no points without an ad');
reset role;
select grant_ad_reward('a1', :player);
set role authenticated;
select pg_temp.expect((select rounds_left = 2 and rounds_locked = 1 from my_points()), 'an ad opens rounds');
select pg_temp.expect(pg_temp.play() = 'granted' and pg_temp.play() = 'granted' and pg_temp.play() = 'ad_needed', 'two rounds per ad');
reset role;
select grant_ad_reward('a2', :player);
set role authenticated;
select pg_temp.expect((select rounds_left = 1 and rounds_locked = 0 from my_points()), 'the daily limit still counts');
select pg_temp.expect(pg_temp.play() = 'granted' and pg_temp.play() = 'daily_limit', 'over the daily limit');

-- Players see offers only while the plan has room. The oldest come first.
set request.jwt.claim.sub = :owner;
select create_business('Cedar Cafe', 'Cafe', 'Beirut', '') as biz \gset
select set_business_status(:'biz', 'approved');
reset role;
delete from admins;
select pg_temp.give_plan(:'biz', 'pro');
insert into offers (business_id, title_en, percent_off, period, ends_at, status, created_at, points_price)
select :'biz', 'Offer ' || n, 20, 'seasonal', '2099-01-01', 'live', now() + make_interval(secs => n), 5 from generate_series(1, 4) n;
select id as first from offers where title_en = 'Offer 1' \gset
select id as third from offers where title_en = 'Offer 3' \gset
set role authenticated;
set request.jwt.claim.sub = :player;
select pg_temp.expect((select count(*) = 4 from offers), 'Pro shows all');
reset role;
update business_subscriptions set plan = 'starter';
set role authenticated;
select pg_temp.expect((select string_agg(title_en, ',' order by title_en) = 'Offer 1,Offer 2' from offers), 'Starter shows the first two');
select pg_temp.expect_error(format('select claim_offer(%L, ''test-phone'')', :'third'), 'offer_unavailable');
select claim_offer(:'first', 'test-phone') as coupon \gset
reset role;
update business_subscriptions set starts_at = now() - interval '2 months', ends_at = now() - interval '1 day';
set role authenticated;
set request.jwt.claim.sub = :other;
select pg_temp.expect((select count(*) = 0 from offers), 'hidden after the plan ends');
select pg_temp.expect_error(format('select claim_offer(%L, ''test-phone'')', :'first'), 'offer_unavailable');
set request.jwt.claim.sub = :player;
select pg_temp.expect((select count(*) = 1 from show_coupon_code(:'coupon')), 'a coupon already taken still works');
set request.jwt.claim.sub = :owner;
select pg_temp.expect((select count(*) = 4 and not bool_or(o.in_plan) from offers o), 'the business sees its hidden offers');
reset role;
insert into admins values (:owner);
set role authenticated;
insert into offers (business_id, title_en, percent_off, period, ends_at, status, points_price)
  values (:'biz', 'Ours', 20, 'daily', now() + interval '1 day', 'live', 5);
reset role;
update offers set added_by_admin = true where title_en = 'Ours';
set role authenticated;
set request.jwt.claim.sub = :other;
select pg_temp.expect((select count(*) = 1 from offers), 'offers from an admin need no plan');
reset role;
select pg_temp.give_plan(:'biz', 'starter');
set role authenticated;
select pg_temp.expect((select count(*) = 3 from offers), 'a renewal shows them again');

-- Deleting an account does not give the same coupon or a new daily limit, even with another spelling of the address.
set request.jwt.claim.sub = :player;
select delete_my_account();
reset role;
insert into auth.users (id, raw_user_meta_data, email) values (:again, '{"birth_date": "1995-04-01"}', 'someone@googlemail.com');
select pg_temp.expect(grant_ad_reward('a3', :again) = 'daily_limit', 'ads of the deleted account count today');
set role authenticated;
set request.jwt.claim.sub = :again;
select pg_temp.expect((select balance = 0 and ads_left = 0 and rounds_left = 0 and rounds_locked = 0 from my_points()), 'limits stay used');
reset role;
update daily_use set day = day - 1;
select pg_temp.expect(grant_ad_reward('a4', :again) = 'granted', 'a new day starts fresh');
set role authenticated;
select pg_temp.expect((select ads_left = 1 and rounds_left = 2 from my_points()), 'a new day opens rounds');
select pg_temp.expect_error(format('select claim_offer(%L, ''test-phone'')', :'first'), 'already_claimed');

-- The phone number is recognised too, and other people are not affected.
reset role;
update auth.users set email = 'new@example.com', phone = '96170123456' where id = :again;
set role authenticated;
select pg_temp.expect_error(format('select claim_offer(%L, ''test-phone'')', :'first'), 'already_claimed');
reset role;
select grant_ad_reward('a5', :other);
set role authenticated;
set request.jwt.claim.sub = :other;
select pg_temp.expect(claim_offer(:'first', 'test-phone') is not null, 'someone else can claim');

-- The records are private, and old ones are cleared.
select pg_temp.expect_error('select * from claimed_before', 'permission denied');
select pg_temp.expect_error('select * from daily_use', 'permission denied');
select pg_temp.expect_error('select * from account_key_secret', 'permission denied');
select pg_temp.expect_error('select account_keys(auth.uid())', 'permission denied');
reset role;
select pg_temp.expect((select count(*) = 0 from claimed_before where account_key like '%@%'), 'addresses are scrambled');
update offers set starts_at = now() - interval '1 year', ends_at = now() - interval '91 days', status = 'paused';
set role authenticated;
select delete_my_account();
reset role;
select pg_temp.expect((select count(*) = 0 from claimed_before), 'old claims are cleared');
