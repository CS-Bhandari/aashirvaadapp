-- Clear every old greeting/blessing record so no account can see a stale
-- semantic emoji ID after the role-based image catalog is refreshed.
-- Family memberships, accounts, and unused invites are preserved.
-- This data reset is intentional and was requested for this rollout.

begin;

delete from public.greetings;

-- Student roles with no supplied image files can still send text-only messages.
alter table public.greetings
  alter column greeting_gesture drop not null,
  alter column blessing_gesture drop not null;

comment on column public.greetings.greeting_gesture is
  'Optional opaque visual asset ID from the sender role catalog; greeting text is stored separately.';
comment on column public.greetings.blessing_gesture is
  'Optional opaque visual asset ID from the sender role catalog; blessing text is stored separately.';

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
  v_asset_id text := nullif(btrim(p_greeting_gesture), '');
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
  if v_asset_id is not null and (
    char_length(v_asset_id) not between 2 and 64
    or v_asset_id !~ '^v2_[a-z][a-z0-9_]*_[a-f0-9]{12}$'
  ) then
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
  v_asset_id text := nullif(btrim(p_blessing_gesture), '');
begin
  if v_blessing is null or char_length(v_blessing) not between 1 and 100 then
    raise exception 'Blessing must be between 1 and 100 characters.';
  end if;
  if v_asset_id is not null and (
    char_length(v_asset_id) not between 2 and 64
    or v_asset_id !~ '^v2_[a-z][a-z0-9_]*_[a-f0-9]{12}$'
  ) then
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

revoke all on function private.send_greeting_with_gesture_core(text, text, text) from public, anon;
revoke all on function private.send_blessing_with_gesture_core(uuid, text, text) from public, anon;
grant execute on function private.send_greeting_with_gesture_core(text, text, text) to authenticated;
grant execute on function private.send_blessing_with_gesture_core(uuid, text, text) to authenticated;

notify pgrst, 'reload schema';

commit;
