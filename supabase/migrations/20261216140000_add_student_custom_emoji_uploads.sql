-- Store student-uploaded images privately and make them visible to members of
-- the same family. Greeting rows continue to store only the opaque asset ID.

begin;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'family-custom-emojis',
  'family-custom-emojis',
  false,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif']::text[]
)
on conflict (id) do update
set public = false,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

create table if not exists public.custom_emoji_assets (
  id text primary key
    check (id ~ '^v2_student_(boy|girl)_[0-9a-f]{32}$'),
  family_id uuid not null,
  owner_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('student_boy', 'student_girl')),
  storage_path text not null unique,
  mime_type text not null check (mime_type in ('image/jpeg', 'image/png', 'image/webp', 'image/gif')),
  file_extension text not null check (file_extension in ('jpg', 'png', 'webp', 'gif')),
  alt text not null default 'Student custom image',
  created_at timestamptz not null default now(),
  constraint custom_emoji_role_matches_id check (
    (role = 'student_boy' and substring(id from 1 for 15) = 'v2_student_boy_')
    or (role = 'student_girl' and substring(id from 1 for 16) = 'v2_student_girl_')
  ),
  constraint custom_emoji_path_matches_owner check (
    storage_path = family_id::text || '/' || owner_id::text || '/' || id || '.' || file_extension
  ),
  constraint custom_emoji_extension_matches_type check (
    (file_extension = 'jpg' and mime_type = 'image/jpeg')
    or (file_extension = 'png' and mime_type = 'image/png')
    or (file_extension = 'webp' and mime_type = 'image/webp')
    or (file_extension = 'gif' and mime_type = 'image/gif')
  )
);

alter table public.custom_emoji_assets enable row level security;
revoke all on table public.custom_emoji_assets from public, anon;
grant select, insert, delete on table public.custom_emoji_assets to authenticated;
grant all on table public.custom_emoji_assets to service_role;

drop policy if exists custom_emoji_assets_family_read on public.custom_emoji_assets;
create policy custom_emoji_assets_family_read
on public.custom_emoji_assets
for select
to authenticated
using (
  exists (
    select 1
    from public.family_members as member
    where member.user_id = (select auth.uid())
      and member.family_id = custom_emoji_assets.family_id
  )
);

drop policy if exists custom_emoji_assets_student_insert on public.custom_emoji_assets;
create policy custom_emoji_assets_student_insert
on public.custom_emoji_assets
for insert
to authenticated
with check (
  owner_id = (select auth.uid())
  and exists (
    select 1
    from public.family_members as member
    where member.user_id = (select auth.uid())
      and member.family_id = custom_emoji_assets.family_id
      and member.role = 'student'
      and (
        (member.gender = 'Male' and custom_emoji_assets.role = 'student_boy')
        or (member.gender = 'Female' and custom_emoji_assets.role = 'student_girl')
      )
  )
);

drop policy if exists custom_emoji_assets_student_delete on public.custom_emoji_assets;
create policy custom_emoji_assets_student_delete
on public.custom_emoji_assets
for delete
to authenticated
using (
  owner_id = (select auth.uid())
  and exists (
    select 1
    from public.family_members as member
    where member.user_id = (select auth.uid())
      and member.family_id = custom_emoji_assets.family_id
      and member.role = 'student'
  )
);

drop policy if exists family_custom_emoji_family_read on storage.objects;
create policy family_custom_emoji_family_read
on storage.objects
for select
to authenticated
using (
  bucket_id = 'family-custom-emojis'
  and exists (
    select 1
    from public.family_members as member
    where member.user_id = (select auth.uid())
      and member.family_id::text = (storage.foldername(name))[1]
  )
);

drop policy if exists family_custom_emoji_student_upload on storage.objects;
create policy family_custom_emoji_student_upload
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'family-custom-emojis'
  and (storage.foldername(name))[2] = (select auth.uid())::text
  and exists (
    select 1
    from public.family_members as member
    where member.user_id = (select auth.uid())
      and member.family_id::text = (storage.foldername(name))[1]
      and member.role = 'student'
  )
);

drop policy if exists family_custom_emoji_student_delete on storage.objects;
create policy family_custom_emoji_student_delete
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'family-custom-emojis'
  and (storage.foldername(name))[2] = (select auth.uid())::text
  and exists (
    select 1
    from public.family_members as member
    where member.user_id = (select auth.uid())
      and member.family_id::text = (storage.foldername(name))[1]
      and member.role = 'student'
  )
);

-- The previous migration accepts the 12-character static catalog hashes.
-- Custom uploads use a full UUID suffix to avoid collisions between accounts.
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
    or (
      v_asset_id !~ '^v2_[a-z][a-z0-9_]*_[a-f0-9]{12}$'
      and v_asset_id !~ '^v2_student_(boy|girl)_[a-f0-9]{32}$'
    )
  ) then
    raise exception 'Choose a valid visual asset ID.';
  end if;
  if v_asset_id ~ '^v2_student_(boy|girl)_[a-f0-9]{32}$'
    and not exists (
      select 1
      from public.custom_emoji_assets as asset
      where asset.id = v_asset_id
        and asset.family_id = v_family_id
        and asset.owner_id = v_user_id
    ) then
    raise exception 'Choose a custom image already added to this family.';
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
    or (
      v_asset_id !~ '^v2_[a-z][a-z0-9_]*_[a-f0-9]{12}$'
      and v_asset_id !~ '^v2_student_(boy|girl)_[a-f0-9]{32}$'
    )
  ) then
    raise exception 'Choose a valid visual asset ID.';
  end if;
  if v_asset_id ~ '^v2_student_(boy|girl)_[a-f0-9]{32}$' then
    raise exception 'Choose a blessing image from your relative role.';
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
