# Aashirvaad

A small web app for sending a family greeting and receiving a blessing in return. The frontend is plain HTML, CSS, and JavaScript. Supabase provides sign-in, a shared database, access rules, and live updates while the app is open.

## Run it

Open `index.html` in a browser to view the page. To use accounts and family messages, first complete the steps in [SUPABASE_SETUP.md](SUPABASE_SETUP.md).

## Main files

- `index.html` contains the screens and form controls.
- `styles.css` contains the layout and accessible, larger controls.
- `app.js` handles sign-in, family invitations, and the greeting exchange.
- `supabase-config.js` contains the public project URL and publishable key.
- `supabase/schema.sql` creates or updates the database tables, relationship-based access policies, and write functions.
- `SUPABASE_SETUP.md` explains how to connect a Supabase project and publish the updated page.

The project URL and publishable key are visible in the browser by design. Never place a Supabase secret or service-role key in this frontend.
