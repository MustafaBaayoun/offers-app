-- Points for finished game rounds, at a fixed rate. They join the points from video ads in one balance.
-- The score is never sent here: Google Play does not allow loyalty points in games to depend on performance,
-- and a phone could send any score it likes. The server only measures how long a round took.

alter table public.points_settings
  add column points_per_round int not null default 2 check (points_per_round > 0),
  add column rounds_per_day int not null default 10 check (rounds_per_day >= 0),
  add column round_seconds int not null default 20 check (round_seconds > 0);

create table public.game_rounds (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references auth.users (id) on delete cascade,
  started_at timestamptz not null default now(),
  rewarded_at timestamptz
);
create index on public.game_rounds (player_id, rewarded_at);
-- One open round per player, so rounds cannot run side by side.
create unique index game_rounds_one_open on public.game_rounds (player_id) where rewarded_at is null;

alter table public.points_ledger
  add column round_id uuid unique references public.game_rounds (id) on delete cascade,
  drop constraint points_ledger_check,
  add constraint points_ledger_source check (
    num_nonnulls(transaction_id, round_id, coupon_id) = 1 and (amount < 0) = (coupon_id is not null));

create function public.rounds_left_today(p_player_id uuid) returns int
language sql stable set search_path = '' as $$
  select greatest(0, s.rounds_per_day - (
    select count(*)::int from public.game_rounds r
    where r.player_id = p_player_id
      and r.rewarded_at >= date_trunc('day', now() at time zone 'Asia/Beirut') at time zone 'Asia/Beirut'
  )) from public.points_settings s;
$$;

drop function public.my_points();
create function public.my_points() returns table (
  balance bigint, points_per_ad int, ads_left int, points_per_round int, rounds_left int, round_seconds int
)
language sql stable security definer set search_path = '' as $$
  select public.points_balance((select auth.uid())), s.points_per_ad, public.ads_left_today((select auth.uid())),
    s.points_per_round, public.rounds_left_today((select auth.uid())), s.round_seconds
  from public.points_settings s where (select auth.uid()) is not null;
$$;

-- Starting a round drops the player's unfinished one.
create function public.start_round() returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_id uuid;
begin
  perform 1 from public.profiles where id = auth.uid() for update;
  if not found then raise exception 'not_signed_in'; end if;
  delete from public.game_rounds where player_id = auth.uid() and rewarded_at is null;
  insert into public.game_rounds (player_id) values (auth.uid()) returning id into v_id;
  return v_id;
end $$;

create function public.finish_round(p_round_id uuid) returns table (result text, points int)
language plpgsql security definer set search_path = '' as $$
declare
  v_settings public.points_settings;
  v_started timestamptz;
begin
  perform 1 from public.profiles where id = auth.uid() for update;
  if not found then raise exception 'not_signed_in'; end if;
  select * into v_settings from public.points_settings;
  select started_at into v_started from public.game_rounds
  where id = p_round_id and player_id = auth.uid() and rewarded_at is null;
  if not found then return query select 'unknown_round', 0; return; end if;
  if public.rounds_left_today(auth.uid()) = 0 then return query select 'daily_limit', 0; return; end if;
  if clock_timestamp() < v_started + make_interval(secs => v_settings.round_seconds) then
    return query select 'too_short', 0; return;
  end if;
  update public.game_rounds set rewarded_at = now() where id = p_round_id;
  insert into public.points_ledger (player_id, amount, round_id)
  values (auth.uid(), v_settings.points_per_round, p_round_id);
  return query select 'granted', v_settings.points_per_round;
end $$;

alter table public.game_rounds enable row level security;
revoke all on public.game_rounds from anon, authenticated;
revoke execute on function
  public.rounds_left_today(uuid), public.my_points(), public.start_round(), public.finish_round(uuid)
from public, anon, authenticated;
grant execute on function public.my_points(), public.start_round(), public.finish_round(uuid) to authenticated;
