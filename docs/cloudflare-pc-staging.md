# Cloudflare PC staging Worker

This is a **test-only staging path** for `pc.soulmdo.com`. It does not change production Nginx, DNS, the TURN server, or the production domain. Use a separate test hostname such as `cf-pc.soulmdo.com`.

## Architecture

The Cloudflare Worker serves the browser static files from Workers Static Assets and keeps dynamic requests same-origin:

| Public path | Worker destination |
| --- | --- |
| `/api/*` | `UPSTREAM_ORIGIN/dating-api/*` |
| `/ws` | `UPSTREAM_ORIGIN/dating-ws` |
| `/upload?url=...` | `UPLOAD_ORIGIN/upload?url=...` (streamed PUT) |
| `/upload-api/*` | `PYTHON_UPLOAD_ORIGIN/*` with Worker-injected `UPLOAD_API_TOKEN` |
| everything else | Workers Static Assets |

`UPSTREAM_ORIGIN` is an HTTPS origin configured in the Cloudflare Worker's **Variables and Secrets** settings. It is intentionally not committed to this public repository.

`UPLOAD_ORIGIN` is the HTTPS origin that serves the streaming upload helper (`https://pc.soulmdo.com` in `wrangler.jsonc` for this staging Worker). It is separate from `UPSTREAM_ORIGIN` because the API origin (`nebu.nat100.top`) does not accept PUT requests on `/upload`.

`PYTHON_UPLOAD_ORIGIN` is in `wrangler.jsonc` (`https://oss.soulmdo.com`). `UPLOAD_API_TOKEN` must be set as a Cloudflare **Secret** with the same value as the Python service's `UPLOAD_API_TOKEN`. The Worker replaces the browser Authorization header with that token, so PC browsers never need the token. `/upload-api/*` strips the prefix and forwards to Python `/api/v1/uploads/...`.

`/src/*`, `/`, `/index.html` and `/pc.css` are handled by the Worker first with `Cache-Control: no-store`. This prevents old JS modules from being served for up to 4 hours after a deploy. A browser that already cached the old modules must do a hard refresh once; after that, deployments take effect on reload.

`keep_vars` is enabled in `wrangler.jsonc` so a Wrangler deployment from Git keeps this dashboard-managed plaintext variable instead of removing it.

The signaling server checks its own `Origin` allowlist during the WebSocket handshake. The staging hostname `https://cf-pc.soulmdo.com` is not on the production allowlist, so `WS_ORIGIN_OVERRIDE` in `wrangler.jsonc` makes the Worker present the already-allowed `https://pc.soulmdo.com` origin **for `/ws` only**. This is a staging-only workaround; it does not change the signaling server or its allowlist, and it does not alter API or upload Origin handling. A real `pc.soulmdo.com` Worker will send the same origin that production already allows.

## Files

- `wrangler.jsonc` — Worker name, entry point, static assets and `run_worker_first` routes
- `worker/cloudflare.mjs` — path routing and same-origin proxy
- `worker/cloudflare.test.mjs` — routing regression tests
- `.assetsignore` — keeps server code, docs and configuration out of public static assets

## Before switching a real domain

1. Confirm the Cloudflare Worker can reach `UPSTREAM_ORIGIN` over HTTPS for `/api/*` and `/ws`.
2. Confirm `UPLOAD_ORIGIN` is set and its upload helper accepts `PUT /upload?url=...` with the same path and query.
3. Set the Cloudflare Secret `UPLOAD_API_TOKEN` and confirm `/upload-api/healthz` reaches the Python service.
3. Bind only a test hostname first and add `X-Robots-Tag: noindex` for that hostname.
4. Test login, refresh, Google sign-in, moments, profiles, private chat, WebSocket reconnect, image upload, video chunk upload and resume.
5. Verify WebRTC call start/answer/hangup. The media path still depends on direct P2P or the Tencent Singapore TURN server; Workers do not proxy STUN/TURN.

Run the routing tests locally:

```powershell
npm run test:worker
```
