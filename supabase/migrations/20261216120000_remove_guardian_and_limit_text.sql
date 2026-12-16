-- Stop offering Guardian as a new family relation or greeting target, preserve
-- existing Guardian rows/history, and enforce the shorter text limit server-side.

begin;

alter table public.family_members
  drop constraint if exists family_members_relationship_check;

alter table public.family_members
  add constraint family_members_relationship_check
  check (
    (role = 'student' and relationship is null)
    or (role = 'parent' and relationship is not null and relationship in (
      'Mummy', 'Papa', 'Uncle', 'Aunt', 'Elder Sister', 'Elder Brother',
      -- Legacy relation retained only so existing Guardian accounts continue working.
      'Guardian'
    ))
  );

comment on constraint family_members_relationship_check on public.family_members is
  'Guardian is retained for legacy rows; invite redemption rejects new Guardian relations.';

alter table public.greetings
  drop constraint if exists greetings_recipient_check;

alter table public.greetings
  add constraint greetings_recipient_check
  check (recipient in (
    'Mummy', 'Papa', 'Uncle', 'Aunt', 'Elder Sister', 'Elder Brother',
    'All family members',
    -- Historical aliases remain valid for previously stored records.
    'Guardian', 'Maa', 'Maa & Papa', 'My guardian'
  ));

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
    'Mummy', 'Papa', 'Uncle', 'Aunt', 'Elder Sister', 'Elder Brother'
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
    'Mummy', 'Papa', 'Uncle', 'Aunt', 'Elder Sister', 'Elder Brother',
    'All family members', 'Maa & Papa', 'Maa'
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
  if v_greeting is null or char_length(v_greeting) not between 1 and 100 then
    raise exception 'Greeting must be between 1 and 100 characters.';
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
  v_asset_id text := btrim(p_greeting_gesture);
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
    'Mummy', 'Papa', 'Uncle', 'Aunt', 'Elder Sister', 'Elder Brother',
    'All family members', 'Maa & Papa', 'Maa'
  ) then
    raise exception 'Choose a valid family recipient.';
  end if;
  if v_asset_id is null or char_length(v_asset_id) not between 2 and 64 or
     v_asset_id !~ '^[A-Za-z0-9][A-Za-z0-9_-]*$' then
    raise exception 'Choose a valid visual asset ID.';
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
  if v_greeting is null or char_length(v_greeting) not between 1 and 100 then
    raise exception 'Greeting must be between 1 and 100 characters.';
  end if;

  if p_recipient = 'All family members' then
    v_broadcast_id := gen_random_uuid();
    insert into public.greetings (
      family_id, sender_id, recipient, recipient_user_id, broadcast_id,
      greeting, greeting_gesture
    )
    select v_family_id, v_user_id, p_recipient, recipient_member.user_id,
      v_broadcast_id, v_greeting, v_asset_id
    from public.family_members as recipient_member
    where recipient_member.family_id = v_family_id
      and recipient_member.role = 'parent';
    return v_broadcast_id;
  end if;

  insert into public.greetings (family_id, sender_id, recipient, greeting, greeting_gesture)
  values (v_family_id, v_user_id, p_recipient, v_greeting, v_asset_id)
  returning id into v_greeting_id;

  return v_greeting_id;
end;
$$;

create or replace function private.send_blessing_with_gesture_core(
  p_greeting_id uuid,
  p_blessing text,
  p_blessing_gesture text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_blessing text := btrim(p_blessing);
  v_asset_id text := btrim(p_blessing_gesture);
begin
  if v_blessing is null or char_length(v_blessing) not between 1 and 100 then
    raise exception 'Blessing must be between 1 and 100 characters.';
  end if;
  if v_asset_id is null or char_length(v_asset_id) not between 2 and 64 or
     v_asset_id !~ '^[A-Za-z0-9][A-Za-z0-9_-]*$' then
    raise exception 'Choose a valid visual asset ID.';
  end if;

  update public.greetings as greeting
  set status = 'blessed',
      blessing = v_blessing,
      blessing_gesture = v_asset_id,
      blessed_at = now()
  where greeting.id = p_greeting_id
    and greeting.status = 'accepted'
    and (greeting.recipient <> 'All family members'
      or greeting.recipient_user_id is null
      or greeting.recipient_user_id = v_user_id)
    and private.member_can_receive_greeting(v_user_id, greeting.family_id, greeting.recipient);

  if not found then
    raise exception 'This greeting cannot receive a blessing from this account yet.';
  end if;
end;
$$;

revoke all on function private.redeem_family_invite_core(text, text, text) from public, anon;
revoke all on function private.send_greeting_core(text, text) from public, anon;
revoke all on function private.send_greeting_with_gesture_core(text, text, text) from public, anon;
revoke all on function private.send_blessing_with_gesture_core(uuid, text, text) from public, anon;
grant execute on function private.redeem_family_invite_core(text, text, text) to authenticated;
grant execute on function private.send_greeting_core(text, text) to authenticated;
grant execute on function private.send_greeting_with_gesture_core(text, text, text) to authenticated;
grant execute on function private.send_blessing_with_gesture_core(uuid, text, text) to authenticated;

notify pgrst, 'reload schema';

commit;
