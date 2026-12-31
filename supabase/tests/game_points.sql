\set player '''00000000-0000-0000-0000-000000000002'''
\set other '''00000000-0000-0000-0000-000000000003'''

insert into auth.users values (:player, '{"birth_date": "1995-04-01"}'), (:other, '{}');
update points_settings set rounds_per_day = 2;
-- Games give points only on a day with a video ad. loopholes.sql tests that part.
select grant_ad_reward('t0', :player);

set role authenticated;
set request.jwt.claim.sub = :player;
select pg_temp.expect((select points_per_round = 2 and rounds_left = 2 and round_seconds = 20 from my_points()), 'settings');
select pg_temp.expect_error('select * from game_rounds', 'permission denied');
select pg_temp.expect_error($$insert into game_rounds (player_id, started_at) values (auth.uid(), now() - interval '1 hour')$$, 'permission denied');

-- A round that ends too soon earns nothing.
select start_round() as r1 \gset
select pg_temp.expect((select result = 'too_short' and points = 0 from finish_round(:'r1')), 'too short');

-- Starting again drops the unfinished round, so rounds cannot run side by side.
select start_round() as r2 \gset
select pg_temp.expect((select result = 'unknown_round' from finish_round(:'r1')), 'dropped round');
reset role;
update game_rounds set started_at = now() - interval '21 seconds';
set role authenticated;

set request.jwt.claim.sub = :other;
select pg_temp.expect((select result = 'unknown_round' from finish_round(:'r2')), 'round of someone else');
set request.jwt.claim.sub = :player;
select pg_temp.expect((select result = 'granted' and points = 2 from finish_round(:'r2')), 'a full round');
select pg_temp.expect((select result = 'unknown_round' from finish_round(:'r2')), 'a round counts once');

select start_round() as r3 \gset
reset role;
update game_rounds set started_at = now() - interval '21 seconds' where rewarded_at is null;
set role authenticated;
select pg_temp.expect((select result = 'granted' from finish_round(:'r3')), 'second round');
select start_round() as r4 \gset
reset role;
update game_rounds set started_at = now() - interval '21 seconds' where rewarded_at is null;
set role authenticated;
select pg_temp.expect((select result = 'daily_limit' from finish_round(:'r4')), 'over the daily limit');

-- Points from rounds and ads share one balance.
set role service_role;
select pg_temp.expect(grant_ad_reward('t1', :player) = 'granted', 'an ad on the same day');
set role authenticated;
select pg_temp.expect((select balance = 24 and rounds_left = 0 from my_points()), 'one balance');

select delete_my_account();
reset role;
select pg_temp.expect((select count(*) = 0 from game_rounds) and (select count(*) = 0 from points_ledger), 'rounds go with the account');
