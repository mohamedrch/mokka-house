# Deployment guide

The project ships ready for **Netlify + MongoDB Atlas** (both have free tiers):

- **Netlify** serves the built React app (`client/dist`) from its CDN and runs the Express API as one
  serverless function (`netlify/functions/api.mjs`). `netlify.toml` rewrites `/api/*` to the function,
  so the site and API share one origin (no CORS, first-party cookies).
- **MongoDB Atlas** stores everything, including uploaded images (WebP, `media` collection), so the app is
  fully stateless — nothing is written to disk.

## 1. MongoDB Atlas (free M0)
1. Create a project, then **Create → Free (M0)**. Do not choose Flex/Dedicated (those are paid).
2. **Database Access** → add a database user with a password.
3. **Network Access** → add `0.0.0.0/0` (Netlify functions have no fixed IPs; the database user's password protects access).
4. **Connect → Drivers** → copy the `mongodb+srv://…` string and add the database name, e.g. `…mongodb.net/mokka-house?retryWrites=true&w=majority`.

## 2. Netlify site
Import the GitHub repository (**Add new site → Import an existing project**), or with the CLI:
`npx netlify-cli sites:create` then link the repo. Build settings come from `netlify.toml`:

| Setting | Value |
|---|---|
| Build command | `npm run build` |
| Publish directory | `client/dist` |
| Functions directory | `netlify/functions` |
| Node | 22 (`NODE_VERSION`) |

Let Netlify build from Git (Linux) — `sharp` ships platform-specific binaries, so a build made on Windows/macOS
would not run in the function.

## 3. Environment variables (Netlify → Site configuration → Environment variables)

| Variable | Value |
|---|---|
| `MONGODB_URI` | Atlas connection string |
| `JWT_SECRET` | ≥ 32 random chars: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |
| `PUBLIC_MENU_URL` | `https://<your-site>.netlify.app` (or your custom domain) — encoded in the QR code |
| `TRUST_PROXY` | `true` |

Do **not** set `NODE_ENV` on Netlify: on the free plan variables also apply to the build, and
`NODE_ENV=production` would skip the dev dependencies needed to build. The function sets
`NODE_ENV=production` itself before loading the API.

The API refuses to start in production when `MONGODB_URI`, `JWT_SECRET` or `PUBLIC_MENU_URL` are missing or unsafe
(e.g. a localhost QR URL). Redeploy after changing variables.

## 4. Load the menu and create the admin
Seeding runs from your computer against Atlas. Create `server/.env.remote` (git-ignored):

```
DOTENV_CONFIG_PATH=.env.remote
NODE_ENV=production
MONGODB_URI=mongodb+srv://…
JWT_SECRET=<same value as on Netlify>
PUBLIC_MENU_URL=https://<your-site>.netlify.app
```

```bash
npm run seed:remote          # demo categories, products and business settings
npm run seed:remote:admin    # asks for admin email + password (hidden, min 12 chars)
```

Run `npm run seed:remote:admin` again any time to reset the admin password.

## 5. Check
- `https://<site>/api/health` → `{"status":"ok"}`
- The menu loads, `/admin` signs in, an uploaded photo appears on the menu
- Admin → **QR code & poster** shows **Ready to print** and the encoded URL is the live site
- Scan a printed proof with an iPhone and an Android phone before printing in bulk

## Notes & limits
- **Cold starts**: the first request after idle takes ~1–2 s (function + database connection); later requests reuse the connection.
- **Uploads** are limited to 4 MB per image (Netlify's request size limit); they are re-encoded to small WebP files.
- **Rate limiting** of the login route is per function instance (best-effort on serverless).
- **Custom domain**: add it in Netlify, then update `PUBLIC_MENU_URL` **before** printing QR codes.
- Every push to `main` redeploys automatically.

## Alternative: single Node server (Render, Railway, VPS)
`npm ci && npm run build`, then `npm start` (serves the API and `client/dist` from one process).
Set the same variables (`NODE_ENV=production`, `MONGODB_URI`, `JWT_SECRET`, `PUBLIC_MENU_URL`, `TRUST_PROXY=true`).
Install with `MONGOMS_DISABLE_POSTINSTALL=1` to skip the dev-only MongoDB download.

## Go-live checklist for a real café
- [ ] Replace demo business details, menu and prices
- [ ] Edit or remove `footer.demo` in `client/src/i18n/dictionary.ts`
- [ ] Strong admin password; `.env` files never committed
- [ ] Atlas backups enabled (paid tiers) or periodic `mongodump`
