# rizeStomach — Personal Digital Archive

A bilingual (English / Chinese) blue-toned portfolio archive with a private admin area. Public visitors can browse published works; only authenticated Supabase users can create, edit, publish and delete entries.

## Stack
- Static frontend: HTML, CSS and JavaScript
- Backend: Supabase (Auth, Postgres, Storage)
- Hosting: GitHub Pages (free static hosting)

## 1. Create the Supabase backend
1. Create a project at https://supabase.com/.
2. In **Project Settings → API**, copy the Project URL and `anon` / publishable key.
3. Copy `config.example.js` to `config.js` and fill in those two values. The browser key is public by design; never use a `service_role` secret in this project.
4. Open **SQL Editor** in Supabase and run all of `schema.sql`.
5. In **Authentication → Users**, create your administrator user. Keep public sign-ups disabled; create admin accounts yourself.
6. In Authentication URL settings, add your eventual GitHub Pages URL to the allowed redirect/site URLs if needed.

## 2. Test locally
Because the site uses browser modules and remote Supabase, serve the folder with a local web server (not by double-clicking the HTML file). For example:

```bash
python -m http.server 8000
```

Then open `http://localhost:8000`. Test the public archive and `http://localhost:8000/admin.html`.

## 3. Publish with GitHub Pages
1. Use your existing repository: `rizeStomach/rizestomach-archive`.
2. Upload the contents of this project folder to the root of your existing `rizestomach-archive` repository. Keep `index.html`, `admin.html`, `app.js`, `admin.js`, `styles.css`, `config.js`, `config.example.js` and `schema.sql` at the repository root.
3. In **Settings → Pages**, choose **Deploy from a branch**, branch `main`, folder `/ (root)`.
4. Your site will be available at `https://rizestomach.github.io/rizestomach-archive/` after GitHub Pages finishes publishing.
5. Open `/admin.html` to sign in and manage works.

## Content model
Each work has English and Chinese titles/descriptions, category, year, cover image, optional external URL, sort order and published/draft status. Upload cover images from the admin page; they are stored in the `archive-media` Supabase bucket.

## Security notes
- The Supabase anon key is intended for frontend use. Never expose the `service_role` key.
- Row Level Security is enabled. Visitors can read only published records. Authenticated users can manage records. Create administrator users manually and keep public sign-up disabled.
- This starter treats every authenticated Supabase user as an admin. Do not create accounts for other people unless you intend to grant them full content-management access.
- Before launch, replace the sample contact email in `index.html`, review your Supabase Auth settings, and test access in a logged-out browser.

## Current status
The project source and database schema are prepared. Live online editing requires connecting a Supabase project; public availability requires publishing the repository through GitHub Pages.
