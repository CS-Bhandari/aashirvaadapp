# Aashirvaad

A small web app for sending a family greeting and receiving a blessing in return. The frontend is plain HTML, CSS, and JavaScript. Supabase provides sign-in, a shared database, access rules, and live updates while the app is open.

## Run it

Open `index.html` in a browser to view the page. To use accounts and family messages, first complete the steps in [SUPABASE_SETUP.md](SUPABASE_SETUP.md).

## Main files

- `index.html` contains the screens and form controls.
- `styles.css` contains the layout and accessible, larger controls.
- `app.js` handles sign-in, family invitations, and the greeting exchange.
- `supabase-config.js` contains the public project URL and publishable key.
- `role-emojis/manifest.json` lists the current role-specific image catalog by stable ID; students can also upload family-shared images after the custom-image migration is applied.
- `supabase/migrations/` contains rollout SQL for the existing database. Migration 5 intentionally clears greeting and blessing history; migrations 6 and 7 add family-shared custom images and optional message text without clearing history. Read `SUPABASE_SETUP.md` before applying migrations. The base schema is maintained outside this source folder.
- `SUPABASE_SETUP.md` explains how to connect a Supabase project and publish the updated page.

The project URL and publishable key are visible in the browser by design. Never place a Supabase secret or service-role key in this frontend.
