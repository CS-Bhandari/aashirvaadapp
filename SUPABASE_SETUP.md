# Connect Aashirvaad to Supabase

This app is still hosted as a static GitHub Pages site. Supabase supplies the shared database and account service that let two different devices exchange greetings.

## 1. Create a Supabase project

Create a project in Supabase and wait until its database is ready. Keep the project dashboard open.

## 2. Create or update the database

For a new project, open the Supabase **SQL Editor**, paste all of `supabase/schema.sql`, and run it.

For the existing Aashirvaad project where the first gesture preview already works, run `supabase/migrations/20261214_add_gesture_choices.sql` in a new SQL Editor query before publishing the updated frontend. It safely adds the expanded gesture options and two protected send functions. It does not reset or delete family members or greetings. Existing messages keep their current gestures.

After that initial gesture migration has been applied, run `supabase/migrations/20261214_expand_gesture_choices.sql` to enable the newer gesture choices below. This only updates the allowed gesture keys; it keeps all existing greeting and blessing records.

For the personalized relative connections view, run `supabase/migrations/20261214_limit_relative_family_visibility.sql`. Students retain visibility of all family members; each relative can see their own membership and the student's membership only.

Keep the `private` database schema out of the Data API's exposed schemas. The browser calls small functions in `public`; those functions call the protected routines in `private`.

Students can choose **Namaste**, **Standing namaste**, **Touching feet**, **Yes**, **No**, or **Need permission** for each greeting. Relatives can choose **Blessing hand**, **Warm hug**, **Pat on the back**, **All the best**, **Meal check-in**, or **Permission granted** for each blessing. The chosen animation and text are saved together and visible on the other family members' views. The original **Namaste** and **Blessing hand** choices remain the defaults.

Students can read all greetings in their family. A parent or guardian can read, accept, and bless greetings addressed to their selected relation: **Mummy, Papa, Uncle, Aunt, or Guardian**. A greeting addressed to **All family members** gives each connected relative their own response, so each can accept it and send an individual blessing. Sending, accepting, and blessing use database functions that enforce these rules.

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

First run `supabase/migrations/20261214_add_gesture_choices.sql` in the existing Supabase project's SQL Editor. Then commit and push the updated `index.html`, `styles.css`, `app.js`, migration file, and this setup guide to the repository's `main` branch. GitHub Pages serves the frontend; the SQL migration must be applied separately in Supabase. Keep the existing `supabase-config.js` project settings unchanged.

## 6. Try it with two accounts

1. Open the published app and enter the student's email address.
2. Open the email sign-in link on that same device.
3. Choose **I'm the student**, enter a name, and create the family invite.
4. Copy the 32-character code and send it to one relative using a channel you already use.
5. On that relative's device, sign in with their own email, choose **I'm a parent or guardian**, select their relation, enter their name and the invite code.
6. To connect another relative, the student creates a fresh code and repeats the join steps. Each code can be used once; creating a fresh code invalidates any older unused code.
7. Send a greeting to a connected relation from the student device. Only family members who joined with that relation can see and answer it. Choosing **All family members** creates an individual response for each connected relative. The student sees each relative's acceptance and blessing together under that broadcast greeting.

An invite code expires after seven days. A signed-in account can belong to one family in this first version. Greetings update on the other device while the app is open; there are no push notifications yet. A greeting to a relation with no connected member cannot be sent.
