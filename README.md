<div align="center">

# soulmdo PC — Open-Source Social & Dating App

**The desktop frontend behind pc.soulmdo.com. An open-source, interest-based social and dating app built with Vue 3.**

[Live PC app](https://pc.soulmdo.com/) · [Official website](https://soulmdo.com/) · [App source](https://github.com/wuzhiguoyy/dating-fourm-app) · [Website source](https://github.com/wuzhiguoyy/dating-fourm-official-website) · [中文 README](README.zh-CN.md)

![Vue](https://img.shields.io/badge/Vue-3.4.38-42b883?style=flat-square&logo=vue.js&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-%E2%89%A518-339933?style=flat-square&logo=nodedotjs&logoColor=white)
![License](https://img.shields.io/badge/license-MIT-4c6b60?style=flat-square)

</div>

![soulmdo PC — Find someone on your wavelength](og-cover.png)

## Open-source collaboration

> ### Want to build a social, dating or communication product? Contact WeChat: `wxgsdc`
>
> **Social & dating apps · IM instant messaging · Business communication · Global trade communication**
>
> App / H5 / PC / WeChat Mini Program development, deployment consulting and open-source collaboration. Mention **soulmdo** when adding me.

This is not a login-only template. **`https://pc.soulmdo.com` is a running production site**, and this repository is the PC frontend source behind it: discovery, a single-column moments feed, private chat, publishing, notifications, profiles, privacy and account security.

The source is public for learning, technical exchange, showcase and open-source outreach. The production domain, brand, backend, private credentials and user data are not distributed with this repository.

## Preview

| Welcome | Chat workspace |
| :---: | :---: |
| ![PC welcome screen](docs/screenshots/welcome.jpg) | ![PC chat workspace](docs/screenshots/chat.jpg) |

**Moments feed · a calm, centered single-column layout**

![PC moments feed](docs/screenshots/moments.jpg)

## Highlights

- **Interest-based discovery**: shared interests, age and region filters, recommendations and online-first results.
- **Moments**: recommended / latest / local feeds with text, images, video, likes and comments.
- **Private chat**: recent threads, presence, unread badges, images, recall and local conversation history.
- **Voice calls**: WebRTC signaling with incoming, outgoing and active-call states; no cloud call recording.
- **Publishing**: photo, article and video posts; up to 9 images and resumable multipart uploads.
- **Notifications, profiles, privacy, account security, blocklist, reports and appeals**.
- **A wide-screen design system**: slim dark-green rail, 1680px workspace, three-column chat and a centered 900px moments feed.
- **English-first documentation and share metadata**, plus a 1200×630 social cover and local icons.

## Built to be found

- English title, description, Open Graph and Twitter Card in the root HTML
- English browser titles and descriptions for 34 routes in `src/router/index.js`
- Canonical URL, `en` and `x-default` alternates, plus a self-describing Open Graph locale
- JSON-LD `WebSite`, `Organization` and `WebApplication`, including MIT license, `codeRepository` and feature list
- One canonical `sitemap.xml`, robots.txt, the web manifest, icons and crawlable static fallback text
- Local photos and compact WOFF2 font subsets, so the frontend does not depend on the original Windows build machine
- No external CDN for Vue; the browser runtime is vendored under `vendor/`

## Internationalization note

The repository documentation, page titles, descriptions and public search entry points are English-first. The existing PC form and in-app interface copy is Simplified Chinese. There is no separate interface locale switch in this repository yet; translating those product strings is a follow-up localization project.

## Stack

- **Vue 3.4.38**, browser-side `.vue` single-file-component loader, no bundler required
- Native ES modules, hash routing, reactive state
- Local chat storage (IndexedDB), upload and encrypted request clients, Google sign-in and WebRTC signaling
- The Vue browser runtime is vendored in `vendor/` (no external CDN)
- Local photos in `assets/photos/` and compact WOFF2 font subsets in `assets/fonts/`

```text
src/pages/          34 PC pages
src/components/     BottomNav / SelectField / GoogleSignIn
src/router/         hash routes, auth guard, English page titles and descriptions
src/api/            requests, encryption and uploads
src/store/          session state and local chat
src/realtime/       signaling and voice calls
src/styles/         shared UI primitives
docs/screenshots/   README preview images
vendor/             Vue 3.4.38 browser runtime (MIT)
assets/             local photos, fonts and font CSS
pc.css              PC wide-screen design system
index.html          English-first metadata and structured data
server.mjs          static server, API proxy and upload proxy
```

## Run locally

Requirements: **Node.js 18+**. This repository is frontend-only; the full product needs a backend API.

```powershell
git clone https://github.com/wuzhiguoyy/dating-fourm-vue-pc.git
cd dating-fourm-vue-pc
npm install
npm run dev
```

Open `http://127.0.0.1:5174`. The production entry is `https://pc.soulmdo.com/`.

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `5174` | local PC server port |
| `BACKEND_URL` | `http://127.0.0.1:8383` | Spring API base URL |
| `MINIO_ENDPOINT` | local setup | allowed host for presigned MinIO uploads |
| `UPLOAD_PROXY_TARGET` | `http://127.0.0.1:8787` | PC's same-origin `/upload-api` proxy target; the Python upload service |
| `UPLOAD_API_TOKEN` | empty | Python upload service bearer token injected by `server.mjs`; never sent to the browser |
| `PRODUCT_ASSET_ROOT` | repository root | directory containing `assets/photos` and `assets/fonts`; set this to your own asset root for custom deployments |
| `AUDIO_ROOT` | `D:/MP3` | optional audio assets root |

Production keys and backend configuration should never be committed.

## Python upload service switch

The upload base is selected at runtime from the page environment; no `index.html` edit or manual local token setup is required.

- Local hosts (`localhost` / `127.0.0.1`): use the same-origin `/upload-api`, which `server.mjs` forwards to `UPLOAD_PROXY_TARGET` (default local Python `http://127.0.0.1:8787`). When local Python has no `UPLOAD_API_TOKEN`, `server.mjs` injects no Authorization header. When local Java has no upload token, it returns `PYTHON_UPLOAD_UNAVAILABLE` and the frontend falls back to anonymous upload to the unauthenticated local Python service.
- Production hosts: upload directly to `https://oss.soulmdo.com`. Before uploading, the frontend fetches a Bearer token at runtime from authenticated Java `GET /api/v1/media/python-upload-token` (through the existing `/api` route). Production Java and Python share the same environment-level `UPLOAD_API_TOKEN` (Java also accepts `PYTHON_UPLOAD_TOKEN`).
- Explicit override: a non-undefined `window.__SOULMDO_UPLOAD_API_BASE__` wins; an empty string falls back to the legacy Java/MinIO upload path.

Local Node proxy options:

```powershell
$env:UPLOAD_PROXY_TARGET = 'http://127.0.0.1:8787'
$env:UPLOAD_API_TOKEN = '<same value as the Python service UPLOAD_API_TOKEN>'
node server.mjs
```

Flow: `POST /api/v1/uploads` → `PUT /api/v1/uploads/{uploadId}/parts/{n}` (3 concurrent, resumable video) → `POST .../complete` → Java `POST /api/v1/media/python-uploads/confirm` (idempotent bridge) → the normal numeric `MediaFileRes`. Java stores `python_upload_id` on `media_file` and resolves its status-aware URL through Python.

Deletion remains Java soft-delete only: the moment is marked DELETED, underlying Python/MinIO files are not physically removed (same as the legacy behavior). To temporarily fall back to the legacy Java upload, set `window.__SOULMDO_UPLOAD_API_BASE__ = ''` and refresh; removing the override restores environment-based selection.

## Cloudflare Workers staging

The repository includes an optional staging Worker for testing a Cloudflare edge deployment of the PC frontend without changing production. `worker/cloudflare.mjs` serves browser files through Workers Static Assets and keeps `/api/*`, `/ws`, `/upload` and `/upload-api/*` same-origin by forwarding them to configurable origins. `/upload-api/*` goes to `PYTHON_UPLOAD_ORIGIN` (set to `https://oss.soulmdo.com` in `wrangler.jsonc`) with the `UPLOAD_API_TOKEN` Cloudflare Secret injected server-side. Source modules and HTML are served with `Cache-Control: no-store` so frontend fixes are not stuck behind the old 4-hour CDN/browser cache. Set cloud-only variables in the Cloudflare Worker's Variables and Secrets settings. See [Cloudflare PC staging](docs/cloudflare-pc-staging.md) for the path table, test checklist and production-switch cautions.

```powershell
npm run test:worker
```

## Contributing

Fork the repository, create a `feat/xxx` or `fix/xxx` branch, check the affected pages at `1536×900` and `1905×960`, then open a pull request. Issues with reproduction steps or screenshots are welcome.

The GitHub description, website field, topics and launch checklist are in [GitHub publishing](docs/github-publishing.md).

## License

Released under the **MIT License** — see [LICENSE](LICENSE).

For social / dating software customization and business cooperation, contact WeChat **wxgsdc**.
