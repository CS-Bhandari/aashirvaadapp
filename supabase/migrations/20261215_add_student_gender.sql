-- Add a student gender choice without changing or deleting existing family data.
alter table public.family_members
  add column if not exists gender text;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'family_members_gender_check'
      and conrelid = 'public.family_members'::regclass
  ) then
    alter table public.family_members
      add constraint family_members_gender_check
      check (gender is null or (role = 'student' and gender in ('Male', 'Female')));
  end if;
end;
$$;

-- Preserve the existing one-argument creator for older deployed app versions.
-- The new overload validates and saves gender in the same transaction as family creation.
create or replace function private.create_family_with_invite_core(
  p_display_name text,
  p_gender text
)
returns table (family_id uuid, invite_code text)
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_gender is null or p_gender not in ('Male', 'Female') then
    raise exception 'Choose Male or Female for the student profile.';
  end if;

  return query
    select created.family_id, created.invite_code
    from private.create_family_with_invite_core(p_display_name) as created;

  update public.family_members as member
  set gender = p_gender
  where member.user_id = (select auth.uid())
    and member.role = 'student';

  if not found then
    raise exception 'The student profile could not be saved.';
  end if;
end;
$$;

create or replace function private.set_student_gender_core(p_gender text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
begin
  if v_user_id is null then
    raise exception 'Please sign in before updating your student profile.';
  end if;
  if p_gender is null or p_gender not in ('Male', 'Female') then
    raise exception 'Choose Male or Female for the student profile.';
  end if;

  update public.family_members as member
  set gender = p_gender
  where member.user_id = v_user_id
    and member.role = 'student';

  if not found then
    raise exception 'Only a student account can save a student gender.';
  end if;
end;
$$;

create or replace function public.create_family_with_invite(
  p_display_name text,
  p_gender text
)
returns table (family_id uuid, invite_code text)
language sql
security invoker
set search_path = ''
as $$
  select * from private.create_family_with_invite_core(p_display_name, p_gender);
$$;

create or replace function public.set_student_gender(p_gender text)
returns void
language sql
security invoker
set search_path = ''
as $$
  select private.set_student_gender_core(p_gender);
$$;

revoke all on function private.create_family_with_invite_core(text, text) from public, anon;
revoke all on function private.set_student_gender_core(text) from public, anon;
grant execute on function private.create_family_with_invite_core(text, text) to authenticated;
grant execute on function private.set_student_gender_core(text) to authenticated;

revoke all on function public.create_family_with_invite(text, text) from public, anon;
revoke all on function public.set_student_gender(text) from public, anon;
grant execute on function public.create_family_with_invite(text, text) to authenticated;
grant execute on function public.set_student_gender(text) to authenticated;

notify pgrst, 'reload schema';
