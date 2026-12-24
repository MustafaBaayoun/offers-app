-- Google and phone logins start without a birth date, which coupons need. A player can add it once;
-- after that it stays fixed, as it does for an email sign-up.
create function public.complete_profile(p_display_name text, p_birth_date date) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;
  if p_birth_date is null or p_birth_date < '1900-01-01' or p_birth_date > current_date then
    raise exception 'birth_date_invalid';
  end if;
  update public.profiles
  set birth_date = p_birth_date, display_name = left(coalesce(p_display_name, ''), 80)
  where id = auth.uid() and birth_date is null;
end $$;

revoke execute on function public.complete_profile(text, date) from public, anon, authenticated;
grant execute on function public.complete_profile(text, date) to authenticated;
