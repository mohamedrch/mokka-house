# Mokka House API

Base URL: same origin as the site (`/api`) in production, `http://localhost:4000/api` in development
(the Vite dev server proxies `/api`).

- Request/response bodies are JSON (except image upload and QR files).
- Translatable fields use the shape `{ "fr": string, "en": string, "ar": string }` — written `L` below. `fr` is required where noted.
- Errors: `{ "error": string, "details"?: [{ "path": string, "message": string }] }`.

| Status | Meaning |
|---|---|
| 400 | Validation failed / invalid id / not an image |
| 401 | Not signed in or session expired |
| 404 | Not found |
| 409 | Conflict (duplicate slug, non-empty category delete) |
| 429 | Too many login attempts (10 per 15 min per IP) |

## Authentication

Admin sessions use a signed JWT (HS256) in an **httpOnly** cookie `mokka_admin` (`Secure` in production,
`SameSite=Lax` by default, 7-day expiry). The admin account must still exist for each request.

| Method | Path | Body | Response |
|---|---|---|---|
| POST | `/api/auth/login` | `{ email, password }` | `200 { user }` + cookie |
| POST | `/api/auth/logout` | — | `204` (clears cookie) |
| GET | `/api/auth/me` | — | `200 { user: { id, email, name, role } }` or `401` |

## Public

### `GET /api/health`
`{ "status": "ok", "time": ISODate }`

### `GET /api/public/menu`
Everything the customer menu needs in one request (ETag + `must-revalidate`).

```jsonc
{
  "settings": { "name", "tagline": L, "description": L, "logoUrl", "address": L, "city", "phone", "email",
                "whatsapp", "mapUrl", "wifi", "social": { "instagram", "facebook", "tiktok" },
                "hours": [{ "day": 0-6, "open": "HH:MM", "close": "HH:MM", "closed": bool }],
                "languages": ["fr","en","ar"], "defaultLanguage": "fr", "currency": "MAD", "timezone": "Africa/Casablanca" },
  "categories": [{ "_id", "slug", "name": L, "description": L, "order", "active": true }],
  "products":   [Product]   // non-archived products of active categories; unavailable ones are flagged
}
```

**Product**
```jsonc
{
  "_id", "slug", "category": "<categoryId>",
  "name": L, "description": L, "ingredients": L, "badge": L,
  "allergens": ["gluten" | "dairy" | "eggs" | "nuts" | "peanuts" | "soy" | "sesame" | "caffeine"],
  "image": { "url": "/api/media/…webp", "thumbUrl": "/api/media/…-thumb.webp" },
  "price": 28,                                   // MAD; equals the cheapest size when sizes exist
  "sizes": [{ "label": L, "price": 28 }],        // absolute prices
  "optionGroups": [{ "name": L, "kind": "single" | "multiple", "required": bool,
                     "choices": [{ "label": L, "priceDelta": 5 }] }],
  "available": true, "featured": false, "seasonal": false, "sortOrder": 0, "updatedAt"
}
```

## Admin (requires session cookie)

All `/api/admin/*` responses are `Cache-Control: no-store`.

### Dashboard
`GET /api/admin/stats` → `{ totalProducts, available, unavailable, featured, archived, totalCategories, activeCategories, recent: Product[] }`

### Products

| Method | Path | Notes |
|---|---|---|
| GET | `/api/admin/products?search=&category=&status=` | `status`: `all` (default, non-archived), `available`, `unavailable`, `featured`, `archived`. Search matches names in all languages. Category is populated. |
| GET | `/api/admin/products/:id` | |
| POST | `/api/admin/products` | Full product body (below). `201 { product }`. Slug auto-generated if omitted. |
| PUT | `/api/admin/products/:id` | Full product body. Replacing the image deletes the old files. |
| PATCH | `/api/admin/products/:id` | Partial quick update: any of `available`, `featured`, `seasonal`, `archived`, `price`, `sortOrder`. |
| DELETE | `/api/admin/products/:id` | Permanent delete (also removes its images). Use `PATCH { archived: true }` to hide instead. `204`. |

Product body:
```jsonc
{
  "category": "<id>",            // required
  "slug": "spanish-latte",       // optional, [a-z0-9-]
  "name": L,                     // fr required, max 80
  "description": L, "ingredients": L, "badge": L,
  "price": 32,                   // required, ≥ 0
  "sizes": [{ "label": L, "price": 32 }],            // ≤ 6, label.fr required
  "optionGroups": [{ "name": L, "kind": "single", "required": false,
                     "choices": [{ "label": L, "priceDelta": 5 }] }], // ≤ 8 groups, ≥ 1 choice each
  "allergens": ["dairy"],
  "image": { "url": "", "thumbUrl": "" },            // from /uploads response
  "available": true, "featured": false, "seasonal": false, "archived": false, "sortOrder": 0
}
```

### Categories

| Method | Path | Notes |
|---|---|---|
| GET | `/api/admin/categories` | Ordered; includes `productCount` and `archivedCount`. |
| POST | `/api/admin/categories` | `{ name: L (fr required), description?: L, active?: bool, slug?: string }` — appended at the end. |
| PUT | `/api/admin/categories/:id` | Same body. |
| PUT | `/api/admin/categories/reorder` | `{ ids: [id, …] }` in the desired order. |
| DELETE | `/api/admin/categories/:id` | `409` while it still contains products (incl. archived). |

### Business settings

| Method | Path | Notes |
|---|---|---|
| GET | `/api/admin/settings` | |
| PUT | `/api/admin/settings` | Full settings body: `name`, `tagline`, `description`, `logoUrl`, `address`, `city`, `phone`, `email`, `whatsapp`, `mapUrl`, `wifi`, `social`, `hours` (exactly 7 days), `languages` (must include `fr`), `defaultLanguage` (must be enabled), `currency` (3 letters), `timezone`. |

### Image upload
`POST /api/admin/uploads` — `multipart/form-data` with `image` (JPEG/PNG/WebP/AVIF, ≤ 4 MB, ≥ 200 px) and
`kind` = `product` | `logo`. The file is re-encoded to WebP (metadata stripped), resized (1400 px max; logos 600 px)
and a thumbnail is created (480 px square crop; logos 240 px).

`201 { "image": { "url": "/api/media/product-<uuid>.webp", "thumbUrl": "/api/media/product-<uuid>-thumb.webp", "width", "height" } }`

Images are stored in MongoDB (`media` collection) and served publicly from `GET /api/media/:name` with a 1-year immutable cache.

### QR codes

| Method | Path | Response |
|---|---|---|
| GET | `/api/admin/qr` | `{ url, configured, isLocal, productionReady }` |
| GET | `/api/admin/qr/code.svg[?download=1]` | Vector QR (`image/svg+xml`) |
| GET | `/api/admin/qr/code.png?size=1024[&download=1]` | PNG, `size` 256–4096 |
| GET | `/api/admin/qr/poster.svg[?download=1]` | A4-ratio poster (1240×1754) with logo + trilingual instruction |

`download=1` adds `Content-Disposition: attachment`. The encoded URL is always `PUBLIC_MENU_URL`.
The A4 300-dpi PNG poster is rendered in the browser from `poster.svg`.
