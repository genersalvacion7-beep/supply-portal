# Sup'Ply Portal

Same app as the single `Sup_ply.html`, split into separate files. No build step, no server needed.

## Run it
Open this folder in VS Code, install the **Live Server** extension, then right-click `index.html` -> *Open with Live Server*.

## Structure
```
index.html     page markup (all pages/modals)
css/           the original <style> blocks, numbered in their original order
js/            the original <script> blocks, numbered in their original order
assets/img/    logos (were embedded as base64)
```

**Order matters.** Later CSS files override earlier ones, and JS files must load in the order listed
in `index.html` (`02-app-core.js` first). Don't reorder them.

## Supabase later
- Data currently lives in plain JavaScript arrays at the top of `js/02-app-core.js`
  (`users`, `inventory`, `requests`, `returns`, `notifications`), so it resets on every refresh.
- Add supabase-js with a `<script>` tag in `index.html` before `02-app-core.js`, create the client in a new
  file (e.g. `js/supabase-client.js`), then replace the array reads/writes in `02-app-core.js` with Supabase calls.
- Only ever put the **anon** key in front-end code, and turn on Row Level Security for your tables.
- The login currently checks plain-text passwords from the `users` array. Switch that to Supabase Auth.
