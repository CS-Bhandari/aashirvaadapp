-- Expand parent/relative roles while preserving existing family data.
-- Existing Uncle/Aunt members choose a side in the app; existing greetings
-- keep their original recipient labels and remain visible after that choice.

begin;

alter table public.family_members
  drop constraint if exists family_members_relationship_check;

alter table public.family_members
  add constraint family_members_relationship_check
  check (
    (role = 'student' and relationship is null)
    or (role = 'parent' and relationship is not null and relationship in (
      'Mummy', 'Papa', 'Paternal Uncle', 'Maternal Uncle',
      'Paternal Aunt', 'Maternal Aunt', 'Elder Sister', 'Elder Brother',
      'Guardian', 'Uncle', 'Aunt'
    ))
  );

alter table public.greetings
  drop constraint if exists greetings_recipient_check;

alter table public.greetings
  add constraint greetings_recipient_check
  check (recipient in (
    'Mummy', 'Papa', 'Paternal Uncle', 'Maternal Uncle',
    'Paternal Aunt', 'Maternal Aunt', 'Elder Sister', 'Elder Brother',
    'Guardian', 'All family members',
    -- Keep old labels valid for already-stored rows and older deployed clients.
    'Uncle', 'Aunt', 'Maa', 'Maa & Papa', 'My guardian'
  ));

create or replace function private.member_can_receive_greeting(
  p_user_id uuid,
  p_family_id uuid,
  p_recipient text
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.family_members as member
    where member.user_id = p_user_id
      and member.family_id = p_family_id
      and member.role = 'parent'
      and (
        member.relationship = p_recipient
        or p_recipient = 'All family members'
        or (p_recipient = 'Maa' and member.relationship = 'Mummy')
        or (p_recipient = 'My guardian' and member.relationship = 'Guardian')
        or (p_recipient = 'Maa & Papa' and member.relationship in ('Mummy', 'Papa'))
        -- Older greetings keep reaching the relative who selected that side.
        or (p_recipient = 'Uncle' and member.relationship in ('Paternal Uncle', 'Maternal Uncle'))
        or (p_recipient = 'Aunt' and member.relationship in ('Paternal Aunt', 'Maternal Aunt'))
        -- An old account remains compatible with greetings sent by an older client.
        or (member.relationship = 'Uncle' and p_recipient in ('Paternal Uncle', 'Maternal Uncle'))
        or (member.relationship = 'Aunt' and p_recipient in ('Paternal Aunt', 'Maternal Aunt'))
      )
  );
$$;

revoke all on function private.member_can_receive_greeting(uuid, uuid, text) from public, anon;
grant execute on function private.member_can_receive_greeting(uuid, uuid, text) to authenticated;

create or replace function private.redeem_family_invite_core(
  p_invite_code text,
  p_display_name text,
  p_relationship text
)
returns table (family_id uuid, role text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_family_id uuid;
  v_display_name text := btrim(p_display_name);
  v_code text := lower(btrim(p_invite_code));
begin
  if v_user_id is null then
    raise exception 'Please sign in before joining a family.';
  end if;
  if v_display_name is null or char_length(v_display_name) not between 1 and 60 then
    raise exception 'Name must be between 1 and 60 characters.';
  end if;
  if p_relationship is null or p_relationship not in (
    'Mummy', 'Papa', 'Paternal Uncle', 'Maternal Uncle',
    'Paternal Aunt', 'Maternal Aunt', 'Elder Sister', 'Elder Brother',
    'Guardian', 'Uncle', 'Aunt'
  ) then
    raise exception 'Choose a valid relation to the student.';
  end if;
  if char_length(v_code) <> 32 then
    raise exception 'Enter the 32-character invite code from your child.';
  end if;
  if exists (select 1 from public.family_members as member where member.user_id = v_user_id) then
    raise exception 'This account is already connected to a family.';
  end if;

  select invite.family_id into v_family_id
  from public.family_invites as invite
  where invite.code = v_code
    and invite.redeemed_at is null
    and invite.expires_at > now()
  for update;

  if v_family_id is null then
    raise exception 'This invite code is invalid, expired, or already used.';
  end if;

  update public.family_invites as invite
  set redeemed_at = now(), redeemed_by = v_user_id
  where invite.code = v_code;

  insert into public.family_members (family_id, user_id, role, display_name, relationship)
  values (v_family_id, v_user_id, 'parent', v_display_name, p_relationship);

  return query select v_family_id, 'parent'::text;
end;
$$;

create or replace function private.update_parent_relationship_core(p_relationship text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_current_relationship text;
begin
  if v_user_id is null then
    raise exception 'Please sign in before updating your relation.';
  end if;

  select member.relationship into v_current_relationship
  from public.family_members as member
  where member.user_id = v_user_id and member.role = 'parent';

  if v_current_relationship is null then
    raise exception 'Only a connected relative can update this relation.';
  end if;
  if not (
    (v_current_relationship = 'Uncle' and p_relationship in ('Paternal Uncle', 'Maternal Uncle'))
    or (v_current_relationship = 'Aunt' and p_relationship in ('Paternal Aunt', 'Maternal Aunt'))
  ) then
    raise exception 'This relation can only be updated from a legacy Uncle or Aunt account.';
  end if;

  update public.family_members as member
  set relationship = p_relationship
  where member.user_id = v_user_id and member.role = 'parent';
end;
$$;

create or replace function public.update_parent_relationship(p_relationship text)
returns void
language sql
security invoker
set search_path = ''
as $$
  select private.update_parent_relationship_core(p_relationship);
$$;

create or replace function private.send_greeting_core(p_recipient text, p_greeting text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_family_id uuid;
  v_greeting text := btrim(p_greeting);
  v_greeting_id uuid;
  v_broadcast_id uuid;
begin
  select member.family_id into v_family_id
  from public.family_members as member
  where member.user_id = v_user_id and member.role = 'student';

  if v_family_id is null then
    raise exception 'Only a connected student can send a greeting.';
  end if;
  if p_recipient not in (
    'Mummy', 'Papa', 'Paternal Uncle', 'Maternal Uncle',
    'Paternal Aunt', 'Maternal Aunt', 'Elder Sister', 'Elder Brother',
    'Guardian', 'All family members', 'Uncle', 'Aunt',
    'Maa & Papa', 'Maa', 'My guardian'
  ) then
    raise exception 'Choose a valid family recipient.';
  end if;
  if not exists (
    select 1
    from public.family_members as recipient_member
    where recipient_member.family_id = v_family_id
      and recipient_member.role = 'parent'
      and private.member_can_receive_greeting(recipient_member.user_id, recipient_member.family_id, p_recipient)
  ) then
    raise exception 'No connected family member has the selected relation yet. Invite that person first.';
  end if;
  if v_greeting is null or char_length(v_greeting) not between 1 and 240 then
    raise exception 'Greeting must be between 1 and 240 characters.';
  end if;

  if p_recipient = 'All family members' then
    v_broadcast_id := gen_random_uuid();
    insert into public.greetings (
      family_id, sender_id, recipient, recipient_user_id, broadcast_id, greeting
    )
    select v_family_id, v_user_id, p_recipient, recipient_member.user_id, v_broadcast_id, v_greeting
    from public.family_members as recipient_member
    where recipient_member.family_id = v_family_id
      and recipient_member.role = 'parent';
    return v_broadcast_id;
  end if;

  insert into public.greetings (family_id, sender_id, recipient, greeting)
  values (v_family_id, v_user_id, p_recipient, v_greeting)
  returning id into v_greeting_id;

  return v_greeting_id;
end;
$$;

create or replace function private.send_greeting_with_gesture_core(
  p_recipient text,
  p_greeting text,
  p_greeting_gesture text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_family_id uuid;
  v_greeting text := btrim(p_greeting);
  v_greeting_id uuid;
  v_broadcast_id uuid;
begin
  select member.family_id into v_family_id
  from public.family_members as member
  where member.user_id = v_user_id and member.role = 'student';

  if v_family_id is null then
    raise exception 'Only a connected student can send a greeting.';
  end if;
  if p_recipient not in (
    'Mummy', 'Papa', 'Paternal Uncle', 'Maternal Uncle',
    'Paternal Aunt', 'Maternal Aunt', 'Elder Sister', 'Elder Brother',
    'Guardian', 'All family members', 'Uncle', 'Aunt',
    'Maa & Papa', 'Maa', 'My guardian'
  ) then
    raise exception 'Choose a valid family recipient.';
  end if;
  if p_greeting_gesture is null or p_greeting_gesture not in (
    'namaste', 'standing_namaste', 'pranam', 'yes', 'no', 'need_permission'
  ) then
    raise exception 'Choose a valid greeting gesture.';
  end if;
  if not exists (
    select 1
    from public.family_members as recipient_member
    where recipient_member.family_id = v_family_id
      and recipient_member.role = 'parent'
      and private.member_can_receive_greeting(recipient_member.user_id, recipient_member.family_id, p_recipient)
  ) then
    raise exception 'No connected family member has the selected relation yet. Invite that person first.';
  end if;
  if v_greeting is null or char_length(v_greeting) not between 1 and 240 then
    raise exception 'Greeting must be between 1 and 240 characters.';
  end if;

  if p_recipient = 'All family members' then
    v_broadcast_id := gen_random_uuid();
    insert into public.greetings (
      family_id, sender_id, recipient, recipient_user_id, broadcast_id,
      greeting, greeting_gesture
    )
    select v_family_id, v_user_id, p_recipient, recipient_member.user_id,
      v_broadcast_id, v_greeting, p_greeting_gesture
    from public.family_members as recipient_member
    where recipient_member.family_id = v_family_id
      and recipient_member.role = 'parent';
    return v_broadcast_id;
  end if;

  insert into public.greetings (family_id, sender_id, recipient, greeting, greeting_gesture)
  values (v_family_id, v_user_id, p_recipient, v_greeting, p_greeting_gesture)
  returning id into v_greeting_id;

  return v_greeting_id;
end;
$$;

revoke all on function private.redeem_family_invite_core(text, text, text) from public, anon;
revoke all on function private.update_parent_relationship_core(text) from public, anon;
revoke all on function private.send_greeting_core(text, text) from public, anon;
revoke all on function private.send_greeting_with_gesture_core(text, text, text) from public, anon;
grant execute on function private.redeem_family_invite_core(text, text, text) to authenticated;
grant execute on function private.update_parent_relationship_core(text) to authenticated;
grant execute on function private.send_greeting_core(text, text) to authenticated;
grant execute on function private.send_greeting_with_gesture_core(text, text, text) to authenticated;

revoke all on function public.update_parent_relationship(text) from public, anon;
grant execute on function public.update_parent_relationship(text) to authenticated;

notify pgrst, 'reload schema';

commit;
