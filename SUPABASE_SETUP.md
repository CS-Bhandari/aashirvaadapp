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

If migrations 1–3 are already applied, run only migration 4. Do not rerun an older family-relations or gesture migration after migrations 3 or 4, because it restores removed roles and gesture-name allowlists.

Migration 3 combines saved Paternal/Maternal Uncle relations into Uncle and Paternal/Maternal Aunt relations into Aunt, updates matching greeting recipient labels, and preserves greeting/blessing text and history. It also removes the database's fixed gesture-name allowlists. New messages store an opaque visual asset ID in the existing gesture columns; they do not map an image to a specific phrase or gesture meaning.

Migration 4 removes Guardian from new relative sign-ups and student recipient choices. Existing Guardian accounts and old messages are preserved; those accounts can still respond to existing greetings and family-wide greetings. It also enforces a 100-character maximum for new greetings and blessings. The relative interface no longer includes preset blessing text suggestions.

Do not run the migration against a different or empty database: it expects the existing Aashirvaad tables and protected function definitions.

Keep the `private` database schema out of the Data API's exposed schemas. The browser calls small functions in `public`; those functions call the protected routines in `private`.

Emoji/image choices are independent visual components: they are not limited to a greeting meaning or a blessing meaning. The picker reads `role-emojis/manifest.json` and shows all active assets for the signed-in role (student gender or relative relation), using the shared gallery for roles without a specific folder. Messages store only each asset's stable `id` in the existing gesture columns; text remains separate. To add an asset, add its image under `role-emojis/` and add a unique manifest entry with its role, relative path, and order. Set `active` to `false` to remove it from new pickers while keeping its image available to display in old messages. No SQL change is needed for asset additions or removals.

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

Run any missing database migrations first, ending with `supabase/migrations/20261216120000_remove_guardian_and_limit_text.sql`. Then publish `index.html`, `styles.css`, `app.js`, `role-emojis/manifest.json`, all image files referenced by the manifest, the migrations, `supabase/config.toml`, `supabase/functions/delete-account/index.ts`, and this setup guide to the repository's `main` branch. GitHub Pages serves the frontend; the Edge Function must also be deployed separately in Supabase. Keep the existing `supabase-config.js` project settings unchanged.

## 6. Deploy account deletion

Account deletion uses a Supabase Edge Function because the Auth admin delete operation must run on a trusted server. The browser sends the current user's session token; the function validates that token and deletes only that signed-in account. Its database records are removed through the existing `ON DELETE CASCADE` relationships. Deleting a student account removes that family and disconnects relatives; it does not delete relatives' separate sign-in accounts.

After publishing the frontend files, deploy `supabase/functions/delete-account/index.ts` as an Edge Function named `delete-account` in the same Supabase project. In the Supabase Dashboard, open **Edge Functions**, create the function, paste the file contents into its editor, and deploy it. See the [Supabase Dashboard quickstart](https://supabase.com/docs/guides/functions/quickstart-dashboard) for the dashboard steps.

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
