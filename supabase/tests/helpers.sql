\o /dev/null

create function pg_temp.expect(p_ok boolean, p_what text) returns void language plpgsql as $$
begin if p_ok is not true then raise exception 'FAILED: %', p_what; end if; end $$;

create function pg_temp.expect_error(p_sql text, p_error text) returns void language plpgsql as $$
begin
  begin
    execute p_sql;
  exception when others then
    if sqlerrm like '%' || p_error || '%' then return; end if;
    raise exception 'FAILED: % gave "%", expected "%"', p_sql, sqlerrm, p_error;
  end;
  raise exception 'FAILED: % succeeded, expected "%"', p_sql, p_error;
end $$;

-- A paid month, for tests that need live offers.
create function pg_temp.give_plan(p_business_id uuid, p_plan public.business_plan) returns void
language sql security definer as $$
  insert into public.business_subscriptions (business_id, plan, price_usd, starts_at, ends_at)
  values (p_business_id, p_plan, 0, now(), now() + interval '1 month');
$$;

-- Tests use one phone for all players. many_accounts.sql tests the real limit.
update public.points_settings set accounts_per_device = 100;
