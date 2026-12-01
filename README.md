# Mokka House — Premium QR Digital Menu

A full-stack, production-ready digital menu for **Mokka House**, a *fictional* specialty café in Rabat, Morocco.
Customers scan one permanent QR code and browse a fast, mobile-first, trilingual menu (French · English · Arabic with full RTL).
The owner manages everything from a protected admin dashboard.

> **Demonstration content.** Mokka House does not exist. The business identity, address, phone numbers, menu items,
> descriptions and MAD prices are sample data for portfolio purposes. Everything is editable from the admin.

---

## Features

**Customer menu** (`/`)
- Editorial, art-directed layout with a live "open now / closes at" status computed in the café's timezone
- Sticky, auto-scrolling category navigation with scroll-spy, plus accent-insensitive search (also across languages) with empty state
- Featured rail ("House favourites"), seasonal specials block, full menu by category
- Product sheet (bottom sheet on mobile, dialog on desktop): sizes, single/multiple option groups, extras, live estimated price, ingredients, allergens; deep-linkable via `?p=<slug>`
- FR (default) / EN / AR with full RTL layout, Arabic typography and localized prices (`28 MAD` / `28 د.م.`); preference saved on the device (`?lang=ar` also works)
- Illustrated per-category fallbacks when a product has no photo; lazy-loaded, responsive WebP images
- Loading skeleton, error + retry state, cached last menu for flaky Wi-Fi, auto-refresh when the tab becomes visible again
- Accessible: semantic landmarks, focus-trapped modals, Escape to close, keyboard navigation, reduced-motion support

**Admin** (`/admin`)
- Secure sign-in (bcrypt + httpOnly JWT cookie, rate-limited), all admin routes protected server-side
- Dashboard: total / available / unavailable products, categories, recently updated
- Products: create, edit, archive/restore, permanently delete, inline price editing, availability and featured toggles, image upload, translations, sizes, option groups (with one-click presets for sizes, milks, extras, ice, sugar), allergens
- Categories: create, edit, delete (blocked while non-empty), reorder, activate/deactivate
- Business settings: name, logo, tagline, description, address, contact, Wi-Fi, social links, opening hours (incl. past midnight), languages, default language, currency, timezone
- **QR code & poster**: preview, PNG (512–4096 px), SVG, A4 printable poster (print, SVG, 300-dpi PNG)

## Tech stack

| Layer | Tools |
|---|---|
| Frontend | React 18, TypeScript, Vite, Tailwind CSS, React Router, React Hook Form, Zod |
| Backend | Node.js, Express 5, MongoDB, Mongoose, Zod, JWT (httpOnly cookie), bcrypt, Helmet, rate limiting |
| Media | Multer (memory) + Sharp (validation, EXIF stripping, WebP, thumbnails), stored in MongoDB |
| QR | `qrcode` (server-side, error-correction level Q) |
| Tests | Vitest + Supertest + mongodb-memory-server |
| Hosting | Netlify (static site + Express as a serverless function) + MongoDB Atlas |

## Project structure

```
.
├── client/                    React app (customer menu + admin, admin is lazy-loaded)
│   └── src/
│       ├── components/        Icon, Logo, ProductVisual, Sheet (accessible modal)
│       ├── features/menu/     Masthead, StickyNav, ProductRow, ProductSheet, InfoSheet, Highlights, useMenu
│       ├── features/admin/    Auth, layout, pages (dashboard, products, categories, settings, QR), presets
│       ├── hooks/             useAsync, useDebounced, useScrollSpy, useModal
│       ├── i18n/              UI dictionary (fr/en/ar) + I18nProvider (lang, dir, persistence)
│       └── lib/               api.ts (centralised API client), types.ts, format.ts
├── server/
│   ├── src/
│   │   ├── config/env.ts      Validated environment (fails fast in production)
│   │   ├── db/connect.ts      MongoDB connection (+ embedded dev database)
│   │   ├── models/            Category, Product, Settings, AdminUser, Media, localized (translation model)
│   │   ├── routes/            public, auth, admin (stats, settings, uploads, QR), products, categories
│   │   ├── services/          images (sharp → MongoDB), qr (codes + poster)
│   │   ├── validation/        Zod request schemas
│   │   └── seed/              Demo data + seed script
│   ├── tests/api.test.ts      Integration tests
│   └── .env.example
├── netlify/functions/api.mjs  Express API wrapped as a Netlify Function
├── netlify.toml               Build, function and redirect config
└── docs/                      API.md, DEPLOYMENT.md
```

### Translation model
Every translatable field is stored as `{ fr, en, ar }` (see `server/src/models/localized.ts`): product names,
descriptions, ingredients, labels, sizes, option names, categories and business information. French is required;
empty English/Arabic values fall back to French on the menu. Interface labels live in `client/src/i18n/dictionary.ts`.

## Getting started (local)

Requirements: **Node.js 20+**. MongoDB is optional locally.

```bash
npm install
cp server/.env.example server/.env      # Windows PowerShell: Copy-Item server/.env.example server/.env
npm run dev
```

- Menu: http://localhost:5173 · Admin: http://localhost:5173/admin · API: http://localhost:4000
- If `MONGODB_URI` is empty, the API starts an **embedded MongoDB** stored on disk in `server/.data/db`
  (the binary is downloaded once on first run, ~600 MB). To use your own MongoDB/Atlas, set `MONGODB_URI`.
- On first start with an empty database, the demo menu and the admin account are seeded automatically.

### Development admin credentials
Created by the seed from `ADMIN_EMAIL` / `ADMIN_PASSWORD` in `server/.env` (defaults in `.env.example`:
`admin@mokkahouse.test` / `MokkaDemo-2026!`). These are **development-only**; the seed refuses the demo
password or anything under 12 characters when `NODE_ENV=production`.

### Seed commands

```bash
npm run seed                     # reset categories/products/settings to the demo menu, create/update admin
npm run seed:keep                # only add missing demo records
npm run seed:admin               # only create/update the admin account (e.g. to reset a password)
npm run seed:remote              # load the demo menu into the database in server/.env.remote (e.g. Atlas)
npm run seed:remote:admin        # create that database's admin; prompts for email + hidden password
```

> With the embedded database, stop `npm run dev` before `npm run seed`, or the seed connects to the running instance automatically.

### Tests & checks

```bash
npm test             # 20 API integration tests (in-memory MongoDB)
npm run typecheck    # server + client
npm run build        # production build of both
```

Covered by the test suite: public menu payload, protected routes (anonymous + forged token), login/logout,
validation errors, product create / edit / price change / availability / archive / delete, image upload +
optimization + rejection of non-images, category create / reorder / delete protection, settings persistence,
QR URL, PNG/SVG/poster downloads, and that the QR content does not change when the menu changes.

## QR codes

The QR code encodes **only** `PUBLIC_MENU_URL` (e.g. `https://menu.mokkahouse.ma/`). It never contains menu data,
so printed codes keep working after any product, price or category update. In production the server refuses to
start without `PUBLIC_MENU_URL` or with a localhost/private-network address, and the admin shows a warning
whenever the URL isn't a public `https://` address.

## Documentation
- [API reference](docs/API.md)
- [Deployment guide](docs/DEPLOYMENT.md)

## Design notes
- Palette: cream `#F4EDE2`, paper `#FBF7F1`, espresso `#2B1D16`, crema `#B9875A`, clay `#A4502A`, mint-tea green `#2F5D4E`
- Type: Fraunces (display), Manrope (UI), Noto Naskh Arabic (Arabic)
- Ornaments: a coffee-bean monogram and the eight-pointed *khatam* star, used sparingly
- No 3D: usability and speed came first; illustrated SVG fallbacks keep the menu looking finished without photos
- The admin interface is in English; the customer menu is trilingual
