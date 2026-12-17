# Portfolio

Interactive designer & developer portfolio (Vite, GSAP, Locomotive Scroll, Barba.js) with a full admin
panel and a separate backend microservice.

| Part | Folder | What it does |
| --- | --- | --- |
| Site + admin SPA | `app/` | Vite frontend. `app/src` = public site, `app/admin` = admin panel |
| Backend microservice | `backend/` | Express: server-side renders the pages, content API, admin login, uploads |
| Reverse proxy | `nginx.conf` | Serves static assets, proxies pages / `/api` / `/uploads` to the backend |

## Run with Docker

```bash
docker compose up -d --build
```

- Site: <http://localhost:8080/>
- Admin: <http://localhost:8080/admin/>

All content (`db.json`) and uploaded images live in the `portfolio-data` Docker volume, so they survive rebuilds.

### Configuration (`.env` in the project root)

| Variable | Meaning |
| --- | --- |
| `ADMIN_PASSWORD` | **Admin login password** (min 8 chars). Change it, then `docker compose up -d` |
| `SESSION_SECRET` | Long random string used to sign session cookies |
| `COOKIE_SECURE` | `true` when served over HTTPS |
| `WEB_PORT` | Public port (default `8080`) |
| `BACKEND_PORT` | Backend port for local dev (default `4000`) |

`.env` is git-ignored. Copy `.env.example` to `.env` on a new machine.

## Build for the Windows VPS (IIS)

Run `npm run build -- --mode iis` from the project root and publish the resulting `dist/` to the IIS site. This build includes `web.config`, `robots.txt`, `sitemap.xml`, and the Google Search Console ownership file alongside the frontend assets. Keep the ownership file at the site root and keep the existing IIS HTTPS bindings for `themozwork.art` and `www.themozwork.art`.

Deploy the build output separately from the backend data directory and existing environment configuration. The build does not read or copy CMS content or uploads.

## Local development

```bash
npm run setup   # installs root + backend dependencies
npm run dev     # vite on :5173 (proxies to the backend on :4000) + backend with auto-restart
```

Open <http://localhost:5173/> and <http://localhost:5173/admin/>.

## Admin panel

- **Dashboard** – counts, recent projects and messages
- **Projects** – create / edit / delete / publish, drag to reorder. Three viewer types:
  - *Single image* – one enlarged image
  - *Image group* – carousel with arrows, keyboard, swipe, thumbnails
  - *Before / After* – draggable comparison slider
- **Categories** – define the filter buttons of the Work page
- **Appearance** – 8 palette colors (color picker or hex code), presets, live preview of the real site
- **Content** – every text, loader greeting, services and the site photos
- **Site settings** – name, location, timezone, email, phone, socials, business details
- **Media** – drag-and-drop uploads (JPG/PNG/WebP/GIF/AVIF, content-sniffed), reuse anywhere
- **Messages** – contact form inbox
- **Backup** – export / import JSON, reset to demo data

The footer credit "© Code by SepSep" is fixed in the templates and is not editable.

## Security notes

- Password is compared in constant time; login is rate limited (10 attempts / 15 min / IP).
- Session = HMAC-signed `httpOnly`, `SameSite=Strict` cookie; every write also needs an `X-Requested-With` header.
- Uploads are validated by magic bytes (no SVG), stored with random names and served `nosniff`.
- All admin-provided text is HTML-escaped on render; contact messages are escaped in the admin UI.
- The backend port is not published by `docker-compose.yml`; only nginx is reachable.

## Project layout

```
app/src/        public site (JS modules, CSS)
app/admin/      admin SPA (vanilla JS, no framework)
backend/src/    server.js, routes/, render/ (SSR templates), db.js, auth.js, uploads.js, seed.js
nginx.conf      proxy + static serving
Dockerfile      targets: build -> web (nginx), backend
```
