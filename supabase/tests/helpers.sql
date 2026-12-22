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
