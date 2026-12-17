# Connect Aashirvaad to Supabase

This app is still hosted as a static GitHub Pages site. Supabase supplies the shared database and account service that let two different devices exchange greetings.

## 1. Open the Aashirvaad Supabase project

This guide covers the existing Aashirvaad database and its rollout migrations. The base schema is maintained outside this source folder, so this folder alone is not enough to bootstrap a new Supabase project. Keep the existing project dashboard open.

## 2. Update the existing database

This source folder contains rollout migrations for the existing Aashirvaad database. The database must already have the original `family_members` and `greetings` tables and the protected functions used by the app. The base schema file is not included in this folder.

If they have not already been applied, run these migrations in the Supabase **SQL Editor**, in order:

1. `supabase/migrations/20261215_add_student_gender.sql`
2. `supabase/migrations/20261215_expand_family_relationships.sql`
3. `supabase/migrations/20261216_simplify_roles_and_emoji_ids.sql`
4. `supabase/migrations/20261216120000_remove_guardian_and_limit_text.sql`
5. `supabase/migrations/20261216130000_refresh_role_emojis_and_reset_history.sql`
6. `supabase/migrations/20261216140000_add_student_custom_emoji_uploads.sql`
7. `supabase/migrations/20261216150000_enable_relative_custom_images_and_optional_text.sql`
8. `supabase/migrations/20261217100000_allow_image_only_messages.sql`

If migrations 1–4 are already applied, run migration 5 once, then migrations 6, 7, and 8. If migrations 1–5 are already applied, run migrations 6, 7, and 8. If migration 6 is already applied, run migrations 7 and 8. If migrations 6 and 7 are already applied, run only migration 8. Do not rerun migration 5: it permanently clears greeting and blessing history. Do not rerun an older family-relations or gesture migration after migrations 3 or 4, because it restores removed roles and gesture-name allowlists.

Migration 3 combines saved Paternal/Maternal Uncle relations into Uncle and Paternal/Maternal Aunt relations into Aunt, updates matching greeting recipient labels, and preserves greeting/blessing text and history. It also removes the database's fixed gesture-name allowlists. New messages store an opaque visual asset ID in the existing gesture columns; they do not map an image to a specific phrase or gesture meaning.

Migration 4 removes Guardian from new relative sign-ups and student recipient choices. Existing Guardian accounts and old messages are preserved; those accounts can still respond to existing greetings and family-wide greetings. It also enforces a 100-character maximum for new greetings and blessings. The relative interface no longer includes preset blessing text suggestions.

Migration 5 intentionally deletes **every row** from `public.greetings`, including pending greetings and all prior history/blessings, so no message can display an old emoji. It preserves Supabase accounts, family connections, and invites. It also makes the two emoji ID columns nullable so students whose role folders are empty can still send text greetings and blessings. It accepts only the new `v2_...` image ID format, so a stale browser cannot save one of the removed legacy emoji IDs.

The delete is permanent. Run migration 5 only after confirming that you want all greeting and blessing history cleared. Do not run it on a different or empty project.

If migrations 1–5 have already been applied, run migration 6, followed by migration 7. Migration 6 does not clear or alter greeting history. It creates a private Storage bucket and family-scoped access policies for student-uploaded images.

Migration 7 extends the private upload flow to connected relatives, stores each upload under the relative’s role, and makes greeting/blessing text optional when an image is selected. An empty text and no image is still rejected. Migration 7 preserves existing messages and uploaded images.

Migration 8 updates the `greetings_greeting_check` and `greetings_blessing_check` table constraints so image-only messages accepted by the send functions are also accepted by PostgreSQL. It preserves existing messages and pending greetings; pending blessings remain `NULL`. It still rejects a greeting or sent blessing that has neither text nor an image. Apply this migration in the existing Supabase project after migration 7.

Do not run the migration against a different or empty database: it expects the existing Aashirvaad tables and protected function definitions.

Keep the `private` database schema out of the Data API's exposed schemas. The browser calls small functions in `public`; those functions call the protected routines in `private`.

Emoji/image choices are independent visual components; no image is mapped to greeting or blessing text. `app.js` loads active role entries from `role-emojis/manifest.json` (student gender or relative relationship), with no shared gallery or legacy emoji fallback. It stores the selected unique `id` in the existing `greeting_gesture` or `blessing_gesture` column while keeping message text separate. Static IDs use `v2_<role>_<12 lowercase hex characters>` derived from the exact relative file path, so adding another image does not change existing IDs. To add a static image later, put it in the correct role folder and add a unique manifest row with that role, exact relative path, ID in this format, and order. Set `active` to `false` to hide it from new pickers while preserving its file for any records that still reference it.

The student and relative pickers’ **Add custom emoji** tile opens the device’s normal image chooser (desktop file picker or mobile photo/file picker). It accepts JPEG, PNG, WebP, and GIF files up to 5 MB. The image is uploaded to the private `family-custom-emojis` bucket and gets a random stable ID containing the uploader’s role. The `custom_emoji_assets` table stores the ID, family, owner, role, and storage path. The greeting or blessing stores only that ID in its existing gesture column. Other members of the same family load the asset metadata and receive a short-lived signed image URL, so the selected image stays visible in greetings, blessings, and history. Bucket objects are private; storage and table RLS restrict access to the family and validate the uploader’s role. The account-deletion Edge Function removes a user’s uploaded files before deleting their Auth account.

Either message text or an image is required for a greeting or blessing. Text may be left empty when an image is selected; the existing 100-character limit still applies when text is entered.

Students can read all greetings in their family. A family member can read, accept, and bless greetings addressed to their selected relation. A greeting addressed to **All family members** gives each connected relative their own response, so each can accept it and send an individual blessing. Sending, accepting, and blessing use database functions that enforce these rules.

## 3. Add the public project settings

In the Supabase dashboard, find the **Project URL** and the **Publishable key** (in the project connection panel or API keys settings). Put those values in `supabase-config.js`:

```js
window.AASHIRVAAD_CONFIG = {
  supabaseUrl: "https://your-project-ref.supabase.co",
  supabasePublishableKey: "sb_publishable_your-key",
};
```

Older projects may show an `anon` key instead of a publishable key; that legacy public key also works. The browser key is public and relies on the database security policies. **Never use a secret or service-role key in `supabase-config.js`.**

## 4. Allow the GitHub Pages sign-in return address

In Supabase **Authentication → URL Configuration**, set the Site URL and add this exact redirect URL:

```text
https://cs-bhandari.github.io/aashirvaadapp/
```

If you will also test with a local web server, add that exact local address to the redirect allow list too. The app emails a magic sign-in link and returns the signed-in person to the page where they started.

## 5. Publish the updated frontend

Apply only the migrations missing from the existing project. In particular, if migrations 1–7 are already applied, run migration 8 only; do not rerun migration 5. Then publish `index.html`, `styles.css`, `app.js`, `assets/aashirvaad-logo.png`, `role-emojis/manifest.json`, every image file referenced by that manifest (including the `student boy` and `student girl` folders), the migrations, `supabase/config.toml`, `supabase/functions/delete-account/index.ts`, and this setup guide to the repository's `main` branch. GitHub Pages serves the frontend; the Edge Function must also be deployed separately in Supabase. Keep the existing `supabase-config.js` project settings unchanged. Do not publish the removed root-level legacy `.webp` images or `role-emojis-zipped.zip`.

## 6. Deploy account deletion

Account deletion uses a Supabase Edge Function because the Auth admin delete operation must run on a trusted server. The browser sends the current user's session token; the function validates that token and deletes only that signed-in account. Its database records are removed through the existing `ON DELETE CASCADE` relationships. Deleting a student account removes that family and disconnects relatives; it does not delete relatives' separate sign-in accounts.

After publishing the frontend files and applying the required migrations, deploy `supabase/functions/delete-account/index.ts` as an Edge Function named `delete-account` in the same Supabase project. This version also removes private custom emoji files owned by the account being deleted. In the Supabase Dashboard, open **Edge Functions**, update the existing function’s code, and deploy it. See the [Supabase Dashboard quickstart](https://supabase.com/docs/guides/functions/quickstart-dashboard) for the dashboard steps.

This function checks the bearer token itself with Supabase Auth, so turn off **Verify JWT** for this function in its Dashboard settings. The same setting is recorded in `supabase/config.toml` for CLI deployments. It uses Supabase's injected publishable and secret keys; never copy a secret or service-role key into `supabase-config.js` or the browser code.

Only after the function is deployed will **Settings → Delete my account** work in the app. Deletion is permanent. Student deletion also removes that family's greetings, blessings, invites, and connections. Relative deletion removes that relative's membership and associated greetings/blessings, while the student's and other relatives' accounts remain. The user can then sign in again with the same email and choose a role during setup.

## 7. Try it with two accounts

1. Open the published app and enter the student's email address.
2. Open the email sign-in link on that same device.
3. Choose **I'm the student**, enter a name, and create the family invite.
4. Copy the 32-character code and send it to one relative using a channel you already use.
5. On that relative's device, sign in with their own email, choose **I'm a family member**, select their relation, enter their name and the invite code.
6. To connect another relative, the student creates a fresh code and repeats the join steps. Each code can be used once; creating a fresh code invalidates any older unused code.
7. Send a greeting to a connected relation from the student device. Only family members who joined with that relation can see and answer it. Choosing **All family members** creates an individual response for each connected relative. The student sees each relative's acceptance and blessing together under that broadcast greeting.

An invite code expires after seven days. A signed-in account can belong to one family in this first version. Greetings update on the other device while the app is open; there are no push notifications yet. A greeting to a relation with no connected member cannot be sent.
