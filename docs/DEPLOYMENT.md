# Deployment guide

The recommended setup is **one Node service** that serves both the API and the built React app from the same
origin (simplest cookies, no CORS), plus a managed MongoDB (e.g. MongoDB Atlas) and a persistent disk for uploads.

## 1. Prepare MongoDB
Create a MongoDB Atlas cluster (the free tier is enough), a database user, and allow your host's outbound IPs.
Copy the connection string, e.g. `mongodb+srv://mokka:<password>@cluster0.xxxxx.mongodb.net/mokka-house`.

## 2. Environment variables (server)

| Variable | Required in prod | Example / notes |
|---|---|---|
| `NODE_ENV` | yes | `production` |
| `PORT` | usually set by host | `4000` (`API_PORT` overrides it if both are set) |
| `MONGODB_URI` | **yes** | Atlas connection string |
| `JWT_SECRET` | **yes** | ≥ 32 random chars: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |
| `PUBLIC_MENU_URL` | **yes** | `https://menu.mokkahouse.ma` — encoded in the QR code, must be public (localhost/private IPs rejected) |
| `TRUST_PROXY` | behind a proxy | `true` on Render/Railway/Fly/Nginx (correct client IPs for rate limiting, secure cookies) |
| `UPLOAD_DIR` | recommended | absolute path on a persistent disk, e.g. `/var/data/uploads` |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` / `ADMIN_NAME` | for the seed | strong password (≥ 12 chars, not the demo one) |
| `CORS_ORIGIN`, `COOKIE_SAMESITE` | split deploy only | see section 5 |

The server validates its configuration at boot and **refuses to start** in production when `MONGODB_URI`,
`JWT_SECRET` or `PUBLIC_MENU_URL` are missing or unsafe.

## 3. Build & start

```bash
npm ci
npm run build                 # builds server (dist/) and client (client/dist)
npm run seed:prod -w server   # once: loads the demo menu + creates the admin from ADMIN_* (omit if you start empty)
npm start                     # node server/dist/index.js — serves /api, /uploads and the React app
```

Use `npm run seed:admin -w server` later to create or reset the admin password
(or `node server/dist/seed/run.js --admin` on the production box).

The production server does **not** auto-seed; it serves whatever is in the database.

## 4. Example: Render (single web service)
- Build command: `npm ci && npm run build`
- Start command: `npm start`
- Environment: variables from section 2, `TRUST_PROXY=true`
- Add a **Disk** (e.g. 1 GB) mounted at `/var/data` and set `UPLOAD_DIR=/var/data/uploads`
- After the first deploy, open a shell and run `node server/dist/seed/run.js` (or `--admin` only)
- Add your custom domain, then set `PUBLIC_MENU_URL` to it **before printing any QR code**

The same recipe works on Railway, Fly.io, a VPS with PM2 + Nginx, or Docker (`node:20-alpine`, run the same commands).

### Nginx (VPS) snippet
```nginx
server {
  server_name menu.mokkahouse.ma;
  client_max_body_size 10m;
  location / {
    proxy_pass http://127.0.0.1:4000;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
  }
}
```
Enable HTTPS with Certbot, and set `TRUST_PROXY=true`.

## 5. Optional: split frontend / API
If you host the client on a static host (Netlify/Vercel) and the API elsewhere:
- Client build env: `VITE_API_URL=https://api.mokkahouse.ma`
- Add an SPA fallback rewrite (`/* → /index.html`) on the static host
- Server: `CORS_ORIGIN=https://menu.mokkahouse.ma`, `COOKIE_SAMESITE=none` (cookies become `Secure` automatically)
- `PUBLIC_MENU_URL` must be the **frontend** URL

Same-origin deployment remains simpler and avoids third-party cookie restrictions on iOS Safari.

## 6. Go-live checklist
- [ ] `PUBLIC_MENU_URL` is the final https domain; the admin QR page shows "Ready to print"
- [ ] Scan a printed proof with an iPhone and an Android phone
- [ ] Admin password changed from any development value; `.env` not committed
- [ ] Uploads directory is on persistent storage and backed up; Atlas backups enabled
- [ ] Replace the demo business details, menu and prices with real ones
- [ ] Remove or edit the "demonstration project" line in `client/src/i18n/dictionary.ts` (`footer.demo`) for a real café

## Notes
- **Uploads**: images are stored on local disk. For multi-instance or ephemeral hosts, use a persistent volume or
  swap `server/src/services/images.ts` for an object-storage adapter (S3/R2/Cloudinary).
- **Poster PNG**: rendered in the admin's browser (A4 @ 300 dpi) using system fonts; the SVG version is ideal for print shops.
- **Caching**: hashed assets are cached for 1 year; `index.html` and `/api/public/menu` revalidate, so menu edits appear immediately.
