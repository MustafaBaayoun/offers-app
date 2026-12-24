\set player '''00000000-0000-0000-0000-000000000001'''
\set email_player '''00000000-0000-0000-0000-000000000002'''

-- A Google or phone login has no birth date yet.
insert into auth.users values (:player, '{}'), (:email_player, '{"display_name": "Rana", "birth_date": "1995-04-01"}');

set role authenticated;
set request.jwt.claim.sub = :player;
select pg_temp.expect_error($$select complete_profile('Sami', null)$$, 'birth_date_invalid');
select pg_temp.expect_error($$select complete_profile('Sami', current_date + 1)$$, 'birth_date_invalid');
select pg_temp.expect_error($$update profiles set birth_date = '1990-01-01'$$, 'permission denied');
select complete_profile('Sami', '2015-06-01');
select pg_temp.expect((select display_name = 'Sami' and birth_date = '2015-06-01' from profiles), 'profile saved');

-- The birth date cannot be changed later to pass the age check.
select complete_profile('Older', '1990-01-01');
select pg_temp.expect((select display_name = 'Sami' and birth_date = '2015-06-01' from profiles), 'birth date is fixed');

set request.jwt.claim.sub = :email_player;
select complete_profile('Other', '1990-01-01');
select pg_temp.expect((select display_name = 'Rana' and birth_date = '1995-04-01' from profiles), 'email sign-up unchanged');

set role anon;
select pg_temp.expect_error($$select complete_profile('x', '1990-01-01')$$, 'permission denied');
reset role;
