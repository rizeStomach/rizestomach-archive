# RizeStomach — Personal Digital Archive

A bilingual (English / Chinese) blue-led professional portfolio and archive with a private admin area. Public visitors can browse published works; only authenticated Supabase users can create, edit, publish and delete entries.

## Edit public profile and starter works

Open `content.json` to update:
- bilingual hero and about copy
- profile details and availability
- starter works, categories and publication status

Items marked `[PLACEHOLDER]` must be replaced before job applications. Social links are intentionally hidden until a real `https://` URL is provided.

The homepage sculpture image is a public-domain open-access image of Giovanni della Robbia's "Pietà" from The Metropolitan Museum of Art. A copy is stored locally at `assets/art/pieta-robbia.jpg`; no personal or third-party artwork is used as the homepage hero.

## Archive integration

The public archive is loaded from `content.json` and does not require Supabase. Original files are stored under `assets/archive/`; generated 900px-class JPEG previews are stored under `assets/archive-thumbnails/`.

To rebuild the archive after receiving a new `RizeStomach` folder:

```bash
python tools/build_archive.py "C:/path/to/RizeStomach" --project "C:/path/to/rizestomach-archive-main"
```

The builder preserves original files, extracts DOCX text summaries, generates image/PDF thumbnails, and writes `content.json` plus `archive-manifest.json`.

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
1. Use your existing GitHub repository.
2. Upload the contents of this project folder to the root of your existing GitHub repository. Keep `index.html`, `admin.html`, `app.js`, `admin.js`, `styles.css`, `content.json`, `config.js`, `config.example.js` and `schema.sql` at the repository root.
3. In **Settings → Pages**, choose **Deploy from a branch**, branch `main`, folder `/ (root)`.
4. Your site will be available at `https://<username>.github.io/<repository>/` after GitHub Pages finishes publishing.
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
