# 2026 Appreciation

A private, personal appreciation experience from Ifechukwu Ogidi for the people who made 2026 mean something. The owner writes individual notes in an admin studio; each recipient opens theirs with a personal access code, can write back, and can optionally allow their reply to appear anonymously on the public wall.

Built with Nuxt 4, Vue 3, TypeScript, Tailwind CSS 4, Drizzle ORM on Turso/libSQL, Zod, Motion for Vue and Lucide icons.

## What is included

- **Public landing page** (`/`) with a black / aubergine / gold correspondence identity, self-hosted Cormorant Garamond, DM Sans and Inter typography, a fixed full-screen field of initials bubbles, featured bubble previews and an optional “A little love, returned.” letters page.
- **Recipient experience** (`/appreciation`) behind a server-validated access code: a private letter sheet with personalised name, a custom dedication line, optional photograph, full long-form message, reply invitation, multiple reply submission and reply history. Each recipient’s dedication defaults to “Because you made this year mean something.” and can be changed or cleared in the admin form.
- **Admin studio** (`/admin`): dashboard metrics from the database, recipient CRUD, access-code generation and one-time reveal, access history, reply inbox, moderation and public wall settings.
- **Security**: Argon2id admin passwords, hashed opaque sessions, HMAC-hashed access codes, database-backed rate limits, origin checks, consent enforcement in both the service and a database trigger, HTTPS-only image URLs and generic error messages.

## Requirements

- Node.js 22 or newer (22 LTS recommended; `.nvmrc` is included).
- pnpm 12 (`packageManager` pins `pnpm@12.16.1`; `corepack enable` will pick it up).
- A Turso database for production. Local development uses a libSQL file and needs no cloud account.

## Quick start (local)

```bash
pnpm install
cp .env.example .env          # PowerShell: Copy-Item .env.example .env
```

Generate a pepper and fill in `.env`:

```bash
node -e "console.log(require('node:crypto').randomBytes(32).toString('base64url'))"
```

```dotenv
TURSO_DATABASE_URL="file:./.data/appreciation.db"
TURSO_AUTH_TOKEN=""
ACCESS_CODE_PEPPER="<the generated value>"
ADMIN_EMAIL="you@example.com"
ADMIN_PASSWORD="<at least 12 characters>"
```

Then create the local database, create the administrator and start the app:

```bash
pnpm db:migrate
pnpm admin:create
pnpm dev
```

- Public page: <http://localhost:3000>
- Admin sign in: <http://localhost:3000/admin/login>

`pnpm admin:create` reads `ADMIN_EMAIL` and `ADMIN_PASSWORD`, validates them, hashes the password with Argon2id and refuses to overwrite an existing email. There is no public admin registration and no default account.

`.env` and `.data/` are gitignored. Do not commit real secrets.

## Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `TURSO_DATABASE_URL` | Yes | `file:./.data/appreciation.db` in local development, or a `libsql://…` / `https://…` Turso URL in production. |
| `TURSO_AUTH_TOKEN` | Production | Turso database token. Leave empty for local files. |
| `ACCESS_CODE_PEPPER` | Yes | Server-side secret key for HMAC-SHA-256 access-code hashes and rate-limit fingerprints. Use at least 16 characters; 32 random bytes is recommended. Changing it invalidates every existing code. |
| `ADMIN_EMAIL` | Seed only | Email used by `pnpm admin:create`. The app does not need it at runtime. |
| `ADMIN_PASSWORD` | Seed only | Password (12–128 characters) used by `pnpm admin:create`. Remove it from hosting settings after the account exists. |
| `ENV_FILE` | Optional | Path the scripts (`db:migrate`, `db:generate`, `admin:create`, `db:studio`) should load instead of `.env`. Useful for `.env.production.local`. |

No secret uses a usable default. The server refuses to hash access codes if `ACCESS_CODE_PEPPER` is missing or shorter than 16 characters.

## Scripts

| Command | What it does |
| --- | --- |
| `pnpm dev` | Start the Nuxt development server. |
| `pnpm build` | Build for production. |
| `pnpm preview` | Preview the production build locally. |
| `pnpm start` | Load `.env` (or `ENV_FILE`) and run the built Node server via `scripts/start.mjs`. |
| `pnpm lint` / `pnpm lint:fix` | Check / fix ESLint issues. |
| `pnpm typecheck` | Run `nuxt typecheck`. |
| `pnpm test` / `pnpm test:watch` | Run Vitest (unit tests plus a built-server API/SSR end-to-end suite). |
| `pnpm db:generate` | Generate a new Drizzle migration after changing `server/database/schema.ts`. |
| `pnpm db:migrate` | Apply pending migrations to the configured database. Safe to run repeatedly. |
| `pnpm db:studio` | Open Drizzle Studio against the configured database. |
| `pnpm admin:create` | Create the initial (or an additional) administrator from env vars. |

## How the experience works

### Public wall

- Bubbles show **only initials**, a rendering ID, a featured flag and — for featured bubbles — the public feature ID. They never receive recipient IDs, full names, messages or codes. The server never sends a layout: the client derives a scattered, non-repeating arrangement from a per-session seed so bubbles cover the whole viewport.
- Featured bubbles pause on hover, open a preview card positioned within the viewport (it flips above/below and clamps to edges), close on pointer leave, outside click or `Escape`, and toggle on tap or keyboard activation.
- If “Display initials” is off, **floating bubbles keep their initials**; featured cards and bubble previews omit initials and use a neutral marker and “From a friend” instead.
- Unlimited recipients are stored, but a visit renders at most `maxVisibleBubbles` (default 40, hard maximum 64). Up to `maxFeaturedBubbles` (default 6, hard maximum 12) featured bubbles are placed first and are always unique. Remaining placements are sampled with replacement from other currently active recipients, so the same ordinary initials may appear more than once on screen at a time. The public payload is shuffled before rendering.
- The response wall renders at most the six newest features (`PUBLIC_FEATURED_CARD_LIMIT`). Featured bubbles can use any of the newest active features returned by `/api/public/featured-replies`.
- When the master wall switch is off, public wall payloads are empty and neither the bubble field nor the cards section renders. The hero and closing note stay.
- Featured card and bubble-preview content requires **all** of: an active feature row, `replies.public_consent = 1`, a non-archived reply and an active recipient.

### Access codes

- Generated codes are 12 characters from a 32-character unambiguous alphabet (`A–Z` without `I`/`O`, plus `2–9`), formatted `XXXX-XXXX-XXXX`. That is 60 bits of entropy from `crypto.randomBytes`.
- Manual codes can be **any non-empty text up to 128 Unicode characters** — names, phrases, punctuation, emoji. Forgiving matching trims outer whitespace, applies Unicode NFC normalization and ignores letter case (`Thank You 2026` matches `thank you 2026`). Internal spaces and punctuation must match.
- Uniqueness and lookup both operate on the normalized form. Only an HMAC-SHA-256 digest is stored. Raw codes are never logged or placed in URLs or history.
- Generated codes are shown **once** after creation/regeneration with a copy button. They cannot be recovered later; generating a new code replaces the old one. The UI shows a non-blocking strength hint for weak custom codes and recommends generated codes for stronger protection.
- Invalid, inactive and unknown codes all produce the same generic message.

### Replies and consent

- Replies are plain text with preserved line breaks. Each reply is a separate row. Consent defaults to unchecked and is never carried to the next reply.
- Admin inbox statuses are derived, not stored: **New** (unread, not archived, not featured), **Read**, **Featured** (active public feature) and **Archived**. `is_read`, `is_archived` and the `public_features.is_active` flag are the source fields.
- Featuring an archived reply is blocked until it is restored. Archiving a featured reply removes it from the wall in the same transaction. Removing a feature keeps the feature row for idempotent re-featuring, sets it inactive and updates `featured_at` when re-featured.
- Consent is enforced in `server/services/replies.ts` and by `BEFORE INSERT` / `BEFORE UPDATE` triggers on `public_features` created in the initial migration. A reply without `public_consent = 1` cannot be featured even by direct SQL.
- Deleting a recipient cascades to their replies, public features and access history. The delete dialog states exactly what will be removed.

### Wall settings

Stored in the singleton `application_settings` row and read from the database on each public request (no frontend hardcoding, no redeploy needed):

| Setting | Effect |
| --- | --- |
| `publicWallEnabled` | Master switch for bubbles and featured replies. |
| `bubblesEnabled` | Show/hide the initials field. |
| `featuredCardsEnabled` | Show/hide the “A little love, returned.” cards. Bubble previews still use featured replies while the wall is on. |
| `displayInitials` | Hides initials on featured cards and bubble previews only; bubbles always show initials. |
| `bubbleAnimationsEnabled` | Enables drift animation; when off, bubbles are static but still interactive. |
| `reducedEffects` | Calm mode: static bubbles plus no ornamental animation or transitions across the public landing page. CSS `prefers-reduced-motion` is always respected independently of this setting. |
| `maxVisibleBubbles` | 0–64 total bubbles; default 40. |
| `maxFeaturedBubbles` | 0–12 featured bubbles; default 6 and must not exceed `maxVisibleBubbles`. |

## Security model

- **Admin auth**: single `admin_users` table, Argon2id hashes (19 MiB, t=2, p=1), generic credential errors, dummy-hash verification for unknown emails, login rate limits per IP and email/IP pair.
- **Sessions**: random 256-bit opaque tokens in `HttpOnly`, `SameSite=Lax`, `Secure` (production), `Path=/` cookies, named separately for admin and recipient. Only SHA-256 token hashes are stored in `sessions`. Admin sessions last 12 hours; recipient sessions last 30 days. Each login/code validation rotates the browser’s previous session of that kind. Admin logout revokes the session; changing a recipient’s code or deactivating them revokes all their sessions. Every recipient API request rechecks that the recipient is active.
- **Authorization** is enforced inside every API handler (`requireAdmin` / `requireRecipient`) and, where relevant, inside services. Page middleware only handles redirects. Recipient identity always comes from the session, never from client input.
- **Rate limits** live in the database so they work across serverless instances. Keys are keyed-hash fingerprints; raw IPs, emails and codes are not stored in `rate_limits`.

  | Limit | Budget |
  | --- | --- |
  | Code validation per code fingerprint | 6 attempts / 10 minutes (cleared on a successful opening for that code) |
  | Code validation per IP | 25 attempts / 10 minutes |
  | Replies per recipient | 6 / 10 minutes |
  | Replies per IP | 15 / 10 minutes |
  | Admin login per email + IP | 6 / 15 minutes |
  | Admin login per IP | 20 / 15 minutes |

  Exceeded limits return `429` with `Retry-After` and a friendly message.
- **CSRF / cross-origin writes**: cookies are `SameSite=Lax`; every non-GET API request also rejects a present `Sec-Fetch-Site` other than `same-origin`/`none` and rejects an `Origin` whose host differs from the request host.
- **Input validation**: every body, query string and route parameter is validated with Zod. Error responses use `{ error: { code, message, fieldErrors? } }`; success responses use `{ data }`. Unexpected database or server errors are logged server-side and returned as a generic `500`.
- **XSS**: all messages, replies, names and previews are rendered with Vue text interpolation and `white-space: pre-wrap`; no `v-html`, Markdown or raw HTML rendering exists. A production CSP restricts scripts, styles and connections to self (with inline allowances required by Nuxt hydration and Vue style bindings).
- **Images**: optional image URLs must use `https://`, must not include credentials and are limited to 1,000 characters. Images are lazy-loaded, decoded asynchronously, rendered in a fixed-ratio frame and fall back to an initials monogram on error. Images are never proxied or uploaded.
- **Headers**: `X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, `Cross-Origin-Opener-Policy`, production CSP and HSTS on HTTPS requests; `/admin/**` and `/api/**` are `no-store`, admin routes send `X-Robots-Tag: noindex, nofollow`, and `robots.txt` disallows `/admin` and `/api`.

## Database

Schema lives in `server/database/schema.ts`; generated SQL migrations and Drizzle metadata live in `server/database/migrations/`.

| Table | Notes |
| --- | --- |
| `admin_users` | `id`, unique `email`, `password_hash`, `created_at`. |
| `recipients` | `id`, `name`, nullable `dedication` (custom line beneath the recipient’s name), unique `code_hash`, nullable `image_url`, `message`, `is_active`, timestamps. Check constraint on `is_active`. |
| `replies` | `id`, `recipient_id` FK (cascade), `message`, `public_consent` default 0, `is_read` default 0, `is_archived` default 0, `created_at`; check constraints; inbox and recipient indexes. |
| `public_features` | `id`, unique `reply_id` FK (cascade), `is_active` default 1, `featured_at`; active/date index; consent triggers. |
| `access_logs` | `id`, `recipient_id` FK (cascade), `accessed_at`; written only for successful code validation. |
| `sessions` | Opaque session records: kind (`admin`/`recipient`), subject ID, unique token hash, expiry and revocation. |
| `rate_limits` | Fixed-window counters keyed by privacy-preserving fingerprints. |
| `application_settings` | Singleton row (`id = 1`) holding the wall settings; seeded by the initial migration. |

The initial migration (`server/database/migrations/0000_peaceful_doctor_strange.sql`) also seeds the default settings row and creates the `public_features_require_consent_insert` and `public_features_require_consent_update` triggers. **Keep those triggers when adding migrations**; generate new migrations for schema changes rather than editing or regenerating applied history.

`@libsql/*` platform binaries are listed as `optionalDependencies` at the same version as the `libsql` package (`0.5.29` for `@libsql/client` `0.18.0`). This lets pnpm link the correct native package at the project root. A local Nuxt module (`modules/libsql-native.ts`) hooks Nitro through `nitro:init` and copies the binding into the server output because libsql loads it with a dynamic `require` that Nitro's tracer cannot see. It deliberately does **not** override `nitro.hooks.compiled` in `nuxt.config.ts`, because doing so replaces the Nitro preset's own `compiled` hook — including the Vercel preset hook that writes `.vercel/output/config.json` and the function `.vc-config.json`. **If you upgrade `@libsql/client`, update the `@libsql/*` optional dependencies to the matching `libsql` version** and run `pnpm install`; keep the module so `pnpm start` and Vercel functions can open the database.

```bash
pnpm db:generate    # after editing schema.ts; review the generated SQL
pnpm db:migrate     # apply migrations to TURSO_DATABASE_URL
```

## Testing

```bash
pnpm test
```

- `tests/unit/*.spec.ts` covers access-code normalization/strength/generation/hashing, initials, reply status derivation, popover placement, schema validation, Argon2id hashing and session token hashing.
- `tests/e2e/app.spec.ts` builds the app, starts a real server on port `3210` against a disposable SQLite file (`.data/e2e-test.db`), and exercises: admin auth and logout, session cookies, custom and generated codes, code regeneration and old-session revocation, inactive recipients, private content isolation, multiple replies, consent handling, the database consent trigger, featuring/unfeaturing/archiving/restoring, public payload shape and privacy, wall settings and limits, rate limits, cross-origin rejection and security headers.
- No cloud credentials are needed for tests. Build output goes to `.nuxt/test/…`; `.data/e2e-test.db` is deleted and recreated on each run.
- Automated tests cover the HTTP/API and SSR boundaries. Responsive, hover, tap, keyboard and visual behaviour were also checked manually in a browser at tablet/mobile widths; no Playwright browser-test dependency is included.

## Deployment on Vercel (Node runtime)

The app targets Vercel/Node. It uses the native `@node-rs/argon2` package and Node’s `node:crypto`; it is not configured for Cloudflare Workers.

1. **Create a Turso database** (install the Turso CLI separately):

   ```bash
   turso db create appreciation-2026
   turso db show appreciation-2026 --url
   turso db tokens create appreciation-2026
   ```

2. **Create and push the repository** to GitHub/GitLab, then import it in Vercel. Nuxt is detected automatically; use Node 22.x and keep the default install/build commands (`pnpm install`, `pnpm build`). Do not override the Output Directory or framework preset: Nitro's Vercel preset writes the Build Output API files (`config.json`, functions and static assets) to `.vercel/output` during `pnpm build`.
3. **Set environment variables** for Production (and Preview if desired):
   - `TURSO_DATABASE_URL` = the `libsql://…` URL from Turso
   - `TURSO_AUTH_TOKEN` = the token
   - `ACCESS_CODE_PEPPER` = a long random secret (keep it stable; changing it invalidates all access codes)
   - optionally `ADMIN_EMAIL` / `ADMIN_PASSWORD` for the one-time admin seed, then remove `ADMIN_PASSWORD` after seeding.
4. **Apply migrations and create the admin against the cloud database.** Pull the production environment locally, then run the scripts against it. The scripts support `ENV_FILE` so you do not need to overwrite `.env`:

   ```bash
   vercel env pull .env.production.local --environment=production
   # add ADMIN_EMAIL and ADMIN_PASSWORD to .env.production.local if they are not in Vercel
   ENV_FILE=.env.production.local pnpm db:migrate
   ENV_FILE=.env.production.local pnpm admin:create
   ```

   PowerShell:

   ```powershell
   vercel env pull .env.production.local --environment=production
   $env:ENV_FILE = '.env.production.local'
   pnpm db:migrate
   pnpm admin:create
   Remove-Item Env:ENV_FILE
   ```

   Delete `.env.production.local` when finished; it contains production secrets and is gitignored. Alternatively set the variables in your shell using `$env:NAME` (PowerShell) or inline exports, without `ENV_FILE`.
5. **Deploy** and verify:
   - `/` shows the hero; add recipients and feature a consented reply to populate the wall.
   - `/admin/login` works over HTTPS and the session cookie has `Secure`, `HttpOnly`, `SameSite=Lax`.
   - Invalid codes return the generic error; rate limits survive across requests because they live in Turso.

Notes for production:

- A local `file:` database is not suitable for Vercel because serverless filesystems are ephemeral. Use Turso Cloud.
- Secure cookies require HTTPS; Vercel provides it.
- Changing `ACCESS_CODE_PEPPER` invalidates every existing access-code hash. Plan for secret stability and backups. If a pepper is exposed, generate new codes for recipients and update the pepper.
- To rotate the admin password, create a new administrator with `pnpm admin:create` using a new email (and optionally remove the old row in Drizzle Studio). There is no password-reset UI or email delivery by design.

### Other Node hosting

`pnpm build` produces a standard Nitro Node server in `.output/`. Run `pnpm db:migrate` during release, set the same environment variables and start with `pnpm start` (which loads `.env` or `ENV_FILE`, including files with a PowerShell UTF-8 BOM, without overriding real environment variables) behind an HTTPS reverse proxy that forwards `Host`/`X-Forwarded-Host` and `X-Forwarded-Proto` correctly. You can also run `node .output/server/index.mjs` directly when the variables are already in the environment. Docker/self-hosting is not preconfigured, but no platform-specific application code is used.

## Project structure

```text
app/                           Nuxt 4 srcDir (all Vue application code)
  app.vue                      Root component
  error.vue                    Error page
  assets/css/main.css          design tokens, base styles, buttons, fields, bubbles
  components/
    AppModal.vue               accessible native <dialog> wrapper
    landing/                   hero, access form, floating bubbles, featured bubble preview, response wall, closing
    appreciation/              appreciation header, message, reply form, reply history
    admin/                     sidebar, stats, recipient form/table, reply inbox/detail, wall settings, pagination, toggle, code reveal
  composables/useApi.ts        typed fetch wrapper: unwraps { data }, maps errors, handles admin 401s
  layouts/                     default public/letter layout; admin layout
  middleware/                  admin.ts (redirect guard), recipient.ts (loads letter, redirects without session)
  pages/
    index.vue                  public landing page
    appreciation.vue           private letter and reply experience
    admin/login.vue            admin sign in
    admin/index.vue            dashboard
    admin/recipients/          list, create, detail/edit/delete
    admin/replies.vue          reply inbox
    admin/settings.vue         public wall settings
    [...slug].vue              404 catch-all
  utils/                       API error mapping, formatting, clipboard, bubble slots
server/
  api/public/                  bubbles, featured-replies, validate-code
  api/appreciation/            message, replies (GET/POST), logout
  api/admin/                   auth, dashboard, recipients, replies, feature, settings
  database/                    Drizzle schema, connection, migration runner, migrations
  middleware/security-headers.ts
  repositories/                database queries grouped by entity
  services/                    auth, access, recipients, replies, public-wall, settings, dashboard, rate-limit
  utils/                       API wrapper/parsing, errors, crypto, password
shared/
  constants.ts                 limits, TTLs, rate-limit budgets, defaults
  schemas.ts                   Zod schemas used by API, forms and scripts
  types/index.ts               shared DTO and payload types
  utils/                       access-code, initials, reply-status, dates, popover placement
public/                        Static files served as-is (favicon, robots.txt, og-image.png)
modules/                       Local Nuxt modules (libsql-native output copy)
scripts/                       migrate, create-admin, production start, og-card.html
tests/                         unit + built-server e2e tests
nuxt.config.ts                 Nuxt/Nitro configuration (no Vercel output overrides)
```

## Design notes

- Palette tokens: background `#090909`, surface `#121015`, elevated `#1A1420`, primary purple `#7137A8`, deep purple `#35194F`, soft violet `#A879D4`, champagne gold `#D6B46A`, ivory `#F4EEE8`, muted `#96909B`. Black dominates; aubergine paper sheets and matte bubble seals carry the purple; gold is reserved for hairlines, stamps, dates, focus rings and featured marks. Surfaces are flat and squared — no glow gradients, glass blur, icon tiles or pill-shaped cards.
- Fonts are self-hosted through `@nuxt/fonts`: Cormorant Garamond for display and message copy, DM Sans for public UI and replies, Inter for the admin studio. Italic Cormorant is kept for the letter sign-off and the closing signature rather than sprinkled through headlines.
- Motion is restrained: gentle rises on first paint, CSS transform/opacity bubble crossings, one hover/tap preview and a grid-row disclosure for the reply form. `prefers-reduced-motion` neutralises animation and transition durations; the admin “Reduced effects” setting additionally disables ornamental motion on the public page.
- The landing bubble field is a fixed, full-viewport layer behind the scrolling page content. Passive text lets pointer events pass through so featured bubbles stay hoverable and clickable, while links, buttons and form fields re-enable pointer events above it. The opening hero is sized to one laptop viewport (`100svh` from 1024px) so the access-code card remains in view. Featured previews are teleported to `body` and positioned with viewport clamping.
- The recipient letter is a single flat aubergine sheet on ink with a fine gold top rule. Recipient messages and replies are never truncated; they use `pre-wrap` and wrap long words. Optional photographs sit in a rectangular 4:5 print that falls back to an initials monogram. The footer signs off with “With gratitude, always.”, **Ifechukwu Ogidi**, and 2026.
- The admin studio uses the same ledger-like restraint: hairline-separated tables and reply rows, flat bordered panels, a three-column statistics ledger and no dark-mode neon effects.
- WhatsApp and other social link previews use `public/og-image.png` (1200×630 PNG, under WhatsApp's 600 KB limit) rendered from `scripts/og-card.html`. The landing page emits absolute Open Graph, Twitter and image metadata from the current request origin; private letter and admin pages do not emit social preview tags. Regenerate `og-image.png` if the card copy in `scripts/og-card.html` changes.

## Deliberate scope and limitations

- One administrator role; no public registration, password reset flow, email sending or multi-tenant organisations.
- Access codes are shared manually; there is no email or WhatsApp integration.
- Photographs are URL-only; there are no file uploads or image transformations.
- Manual access codes can be weak. They are accepted with a non-blocking warning because custom codes are a product requirement; generated codes are the recommended option.
- The public wall shows at most six featured cards even if more replies are featured; all featured replies remain visible in the admin and count in stats.
- The automated browser-level test suite is intentionally not included; API/SSR behaviour is tested end-to-end and visual/interaction checks were performed manually. If you add Playwright later, the existing `@nuxt/test-utils` setup supports it.
