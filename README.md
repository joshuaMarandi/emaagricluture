# EMA Agriculture — website & online shop

A cinematic, 3D scroll-story website for **EMA Agriculture Ltd** (Morogoro, Tanzania)
with an online shop, mobile-money checkout, B2B/export inquiries and an admin dashboard.

- **Stack:** Next.js 16 (App Router) · TypeScript · Tailwind CSS v4 · three.js / React Three Fiber / drei ·
  GSAP ScrollTrigger + Lenis · Framer Motion · Supabase (Postgres, Auth, Storage) · Zod
- **Story:** Farm → Harvest → Process → Export → Partner, driven by scroll, with a 2D fallback.
- **Shop:** TZS pricing, variants and stock, cart, checkout with M-Pesa / Mixx by Yas (Tigo Pesa) /
  Airtel Money / Halopesa / card through a swappable payment-provider layer.

---

## 1. Quick start (no accounts needed)

```bash
npm install
cp .env.example .env.local     # optional — defaults work for local testing
npm run dev                    # http://localhost:3000
```

Without Supabase keys the app automatically uses a **local JSON data store** in `.data/`
(seeded with the starter catalogue) and the **mock payment provider**, so you can test the
whole flow immediately:

1. Shop → add products → Checkout → pick M-Pesa → **Pay**.
2. In the "Approve on your phone" dialog click **Open payment simulator** → *Enter PIN & approve*.
   The simulator sends a signed webhook exactly like a real gateway; the order becomes **paid**,
   stock is decremented and the confirmation page appears.
3. Admin: <http://localhost:3000/admin> — password is `ADMIN_DEV_PASSWORD` (default `ema-admin-dev`).

Delete `.data/` to reset the local store.

Useful URL flags for the home page: `?quality=low|medium|high` forces a 3D quality tier
(`low` = 2D illustrated story).

## 2. Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build / serve |
| `npm run lint` | ESLint |
| `npx tsc --noEmit` | Type-check |
| `node --experimental-strip-types scripts/generate-seed-sql.ts` | Regenerate `supabase/seed.sql` from `lib/data/seed.ts` |

## 3. Environment variables

See **`.env.example`** for the full, commented list. The important ones:

| Variable | Where | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | public | Canonical URL — used for webhooks, redirects, sitemap, OG |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | public | Supabase project |
| `SUPABASE_SERVICE_ROLE_KEY` | **server only** | Writes orders/payments, admin actions |
| `PAYMENT_PROVIDER` | server | `mock` \| `selcom` \| `snippe` \| `payme` |
| `SELCOM_*`, `SNIPPE_*`, `PAYME_*` | server | Gateway credentials |
| `MOCK_WEBHOOK_SECRET` | server | Signs mock webhooks |
| `ADMIN_DEV_PASSWORD`, `ADMIN_SESSION_SECRET` | server | Admin login when Supabase is not configured |
| `NEXT_PUBLIC_WHATSAPP_NUMBER` | public | Click-to-chat number |
| `ORDERS_EMAIL`, `NOTIFY_WEBHOOK_URL` | server | Notifications |

Secrets are never read in client components. Production builds refuse the local data store and
the mock provider unless `ALLOW_LOCAL_DATA` / `ALLOW_MOCK_PAYMENTS` are explicitly set.

## 4. Supabase setup

1. Create a project at <https://supabase.com> (choose a region close to East Africa, e.g. `eu-central` or `ap-south`).
2. In **SQL editor**, run `supabase/migrations/20261126000000_init.sql`, then `supabase/seed.sql`.
   (Or with the CLI: `supabase link` → `supabase db push` → `psql … -f supabase/seed.sql`.)
   This creates all tables, **Row Level Security** policies, the `product-images` storage bucket and
   the `commit_order_stock` / `admin_stats` functions.
3. Copy the URL, anon key and service-role key into `.env.local`.
4. **Create the first admin:** Authentication → Users → *Add user* (email + password), then in SQL:
   ```sql
   insert into public.user_roles (user_id, role)
   select id, 'admin' from auth.users where email = 'you@emaagriculture.co.tz';
   ```
   Further admins/staff can be granted from **Admin → Settings**.
5. Run later migrations in date order, e.g. `supabase/migrations/20261215000000_manual_orders.sql`
   (adds the cash / bank-transfer payment methods and the order `channel` used by manual orders).

**Security model**

| Table | anon (public) | admin/staff |
| --- | --- | --- |
| categories, products (active), variants, images, partners (active), site_content | read | all |
| inquiries, education_signups | insert | all |
| customers, orders, order_items, payments, user_roles | — | all |

Orders are created by the server (service role) only after Zod validation and **server-side
re-pricing** from the database, so a customer can never set their own price. This is deliberately
stricter than letting anonymous users insert orders directly.

## 5. Payments — how to swap providers

All gateway code lives in `lib/payments/`:

```
lib/payments/
  types.ts                  ← PaymentProvider interface
  index.ts                  ← registry; PAYMENT_PROVIDER picks one
  providers/mock.ts         ← local simulator (signed webhooks)
  providers/selcom.ts       ← Selcom Checkout API (HMAC-signed requests + webhook verification)
  providers/payme.ts        ← Payme Africa (USSD push collection, hosted card checkout, signed callbacks, /query)
  providers/generic-hosted.ts ← configurable adapter used for Snippe
```

**Payme Africa (recommended, implemented against https://paymeafrica.com/docs)**

```
PAYMENT_PROVIDER=payme
PAYME_APP_ID=...            # X-App-ID
PAYME_APP_SECRET=...        # HMAC key for X-Signature (never sent)
PAYME_WEBHOOK_SECRET=...    # optional; verifies X-Middleware-Signature on callbacks (defaults to the app secret)
PAYME_SANDBOX=true          # X-Sandbox: 1 — simulated money. Set to false for live payments.
```

- Mobile money → `POST /transact` `action: "collection"` (USSD push; Payme detects the network from the number).
- Card → `POST /transact` `action: "checkout"` → customer is redirected to `payment_gateway_url`.
- Callback URL is sent with every request (`/api/payments/webhook/payme`), so nothing has to be
  registered in the Payme portal. Signature = base64 HMAC-SHA256(raw body + X-Timestamp).
- References are `<order number>-<6 hex>` so they stay globally unique across environments.
- Late callbacks: the order page polls, and the server calls `POST /query` (at most every 30 s per payment).

**Flow:** `POST /api/checkout` → validate + re-price + create order (`pending`) →
`provider.initiate()` → mobile money: USSD push + "approve on your phone" dialog that polls
`/api/orders/[number]`; card: redirect to the hosted page → gateway calls
`POST /api/payments/webhook/{provider}` → `provider.parseWebhook()` verifies the signature →
`applyPaymentEvent()` (idempotent, checks amount) → order `paid`, stock committed, SMS/email hook.
If a webhook is late, the status endpoint asks the gateway directly (`queryStatus`).

**Order statuses:** `pending → paid → processing → shipped → delivered` (plus `failed`, `cancelled`),
enforced in `lib/orders.ts` (`NEXT_STATUSES`).

**Switching to a real provider**

1. Get sandbox credentials and set `PAYMENT_PROVIDER=selcom` (or `snippe` / `payme`) plus its keys.
2. Register the webhook URL with the gateway: `https://YOUR-DOMAIN/api/payments/webhook/selcom`
   (Admin → Settings shows the exact URL).
3. Run a sandbox payment for each method (M-Pesa, Mixx by Yas, Airtel Money, Halopesa, card).
4. **Selcom:** field names follow Selcom's public Checkout API; confirm them against the docs
   provided with your merchant account.
   **Snippe:** its request/response/webhook field names *must* be confirmed with
   their docs — the adapter's endpoint path and signature header are env-configurable, and the
   three small `mapRequest` / `mapResponse` / `mapWebhook` sections in `generic-hosted.ts` are the
   only places to adjust.
5. Adding another gateway = one file implementing `PaymentProvider` + one line in `index.ts`.

### Several gateways at once (mobile money + cards)

```
PAYMENT_MOBILE_PROVIDER=payme      # M-Pesa, Mixx, Airtel Money, Halopesa via USSD push
PAYMENT_CARD_PROVIDERS=payme,dpo   # card gateways; with more than one, the customer picks at checkout
```
Each gateway has its own webhook: `/api/payments/webhook/<id>` (listed in Admin → Settings).

**DPO Pay** (`lib/payments/providers/dpo.ts`): `DPO_COMPANY_TOKEN`, `DPO_SERVICE_TYPE` (both from DPO),
`DPO_SANDBOX=true` for testing. The customer pays on DPO's hosted page and is sent back to the order page;
the status is always confirmed with DPO's `verifyToken` (also used for the push notification, so a forged
call can't mark an order paid). Give DPO the URL `/api/payments/webhook/dpo` for payment notifications.
If DPO's test host is not reachable, ask DPO for test credentials on the live host and leave `DPO_SANDBOX` unset.

## 6. The 3D story

```
components/3d/
  StoryCanvas.tsx     canvas, quality tiers, lazy scene chunks, shader pre-compile
  CameraRig.tsx       bezier camera glides between stage keyframes (edit KEYS to reframe)
  Atmosphere.tsx      sky dome, fog, sun + procedural HDR environment per stage
  Effects.tsx         bloom, depth of field, vignette (high tier only)
  scenes/             Farm, Harvest, Processing, Export, Partner, Landscape
  models/             Tractor, Combine, Wheel, Airliner, CargoShip, shared PBR materials
  fieldMaterial.ts    GPU "treadmill" for crops/wheat (scroll, sway, harvest cut)
components/sections/HeroStory.tsx    scroll driver (ScrollTrigger), copy panels, stepper, loader, skip
public/story/*.webp                          real 3D stills: instant poster + 2D fallback
```

- **Story:** tractor cultivating real ploughed soil → **avocado** harvest in an orchard (crates onto a
  trailer) → avocado pack-house with refrigerated EMA trucks collecting finished goods at the loading
  dock → export globe with a large EMA cargo jet → partnership network.
- **Realism:** models are built procedurally in EMA livery (bold green, gold wheels, mud grime) and dressed
  with **real photographed CC0 textures** from Poly Haven (soil, laterite, grass, bark, corrugated metal,
  concrete, asphalt, leaves) under a **real sky photo** that also lights the scene (`public/textures/`,
  ~2 MB desktop / ~1 MB phone, loaded scene by scene after the page has painted).
- **Poster / fallback:** `public/story/stage{0-4}-{d,m}.webp` are stills rendered from the 3D itself
  (re-render with Playwright after changing a scene: open `/?quality=high&snap=1`, scroll to a stage,
  screenshot the canvas). To use real glTF models, load them with drei's `useGLTF`
  inside the relevant scene (compress with `gltf-transform optimize --compress draco --texture-compress ktx2`)
  and add the credit to `CREDITS.md`.
- **Quality tiers** (`components/3d/quality.ts`): `high` (desktop: DPR ≤ 1.75, 2k shadows, post-processing),
  `medium` (phones/tablets: DPR ≤ 1.35, half detail, no post), `low` (no WebGL2, reduced motion,
  data-saver or ≤ 2 GB RAM → 2D illustrated story). `PerformanceMonitor` lowers DPR / tier at runtime.
- Rendering pauses when the story is off-screen or the tab is hidden.
- Brand colours for 3D come from `lib/brand.ts` (keep in sync with `app/globals.css`).

### 3D or video (Admin → Settings → Home page hero)

The hero can show either the 3D story or a filmed story video; admins switch it in
**Admin → Settings → Home page hero** (stored in `site_content` under `hero_display`, default `3d`).

- Video files live in `public/video/`: `hero-d.mp4` (16:9, wide screens), `hero-m.mp4` (9:16 centre
  crop, phones) and `hero-poster-d.webp` / `hero-poster-m.webp` (first frame, painted instantly).
- `components/sections/HeroVideo.tsx` downloads the right cut after page load and scrubs it with the
  scroll position. `STAGE_TIMES` there maps each story stage to a second in the film — **re-time it if
  you replace the video**.
- Encode replacements without audio and with short keyframe intervals so scrubbing stays smooth:
  `ffmpeg -i in.mp4 -an -c:v libx264 -preset slower -crf 30 -pix_fmt yuv420p -g 24 -keyint_min 24 -sc_threshold 0 -bf 0 -movflags +faststart public/video/hero-d.mp4`
  (add `-vf "crop=ih*9/16:ih"` for the phone cut). Aim for ≤ 8 MB wide, ≤ 3 MB phone.
- In video mode the 3D bundle and the loading cover are not loaded at all.

## 7. Design tokens

Defined once in `app/globals.css` (`:root` CSS variables, exposed to Tailwind via `@theme`).
v2 palette — bold and warm, anchored on the logo green:

| Token | Value | Use |
| --- | --- | --- |
| `--ema-leaf` | `#5DB52A` | Vivid sun-lit leaf green — primary accents |
| `--ema-logo-leaf` | `#9DB641` | Exact logo green (logo only) |
| `--ema-forest` / `-deep` | `#2E8B24` / `#173F0D` | Buttons / headings (AA contrast) |
| `--ema-gold` | `#FFB81C` | Sunflower gold accent |
| `--ema-orange` | `#FF7A1A` | Mango orange accent |
| `--ema-soil` | `#8A4B24` | Tanzanian red-earth brown |
| `--ema-cream` / `--ema-mist` | `#FFFCF3` / `#F3F9E8` | Warm, soft surfaces |

Typography: **Google Sans** (variable 400–700) for headings and body.
Utilities: `.glass`, `.shine`, `.card-soft`, `.btn-*`, `.field`, `.display`, `.eyebrow`.
Section and page headings are centred (`SectionHeading` defaults to `align="center"`).

## 7a. Languages & currencies

- **Languages:** English (`/`), Kiswahili (`/sw`), Français (`/fr`), العربية (`/ar`, right-to-left), Suomi (`/fi`), Deutsch (`/de`).
  All copy lives in `content/{en,sw,fr,ar,fi,de}.ts`; TypeScript refuses to build if a translation is missing a key.
  Public pages sit under `app/[lang]/`; `proxy.ts` serves English at `/` (internal rewrite to `/en`), redirects `/en/...`
  to the clean URL, and sends first-time visitors to their browser language (a `NEXT_LOCALE` cookie remembers a manual choice).
  Use `@/components/i18n/Link` instead of `next/link` in public UI so links keep the visitor's language.
- **Not translated:** product names/descriptions/categories (database), admin-edited home copy (applies to English only),
  and the back office (`/admin`, English).
- **Currencies:** TZS, USD, EUR, GBP, AUD, INR. Prices are stored and **charged in TZS**; other currencies are display-only,
  converted with daily rates from open.er-api.com (cached 12 h, built-in fallback in `lib/currency.ts`). Render prices with
  `<Price tzs={n} />`. Checkout shows the TZS amount that will be charged when another currency is selected.

## 7b. Shipping, manual orders, organic copy, intro screen

- **Shipping prices** are edited in **Admin → Settings → Shipping prices** (stored in `site_content` under the
  key `shipping`; defaults in `lib/shipping.ts`): one fee per Tanzanian region, a free-delivery threshold for
  Tanzania (0 = off), and international zones (East Africa, Africa, Middle East, Europe, Asia, Americas, Oceania)
  with a flat fee each. Zones start **switched off**; when at least one is on, checkout shows a country picker
  and asks for a city instead of a region. The server always recalculates the fee.
- **Manual orders** (sales by phone, WhatsApp, walk-in, email or export deals): **Admin → Orders → New order**.
  Pick catalogue items (priced from the database) or type custom lines, choose paid/pending, payment method
  (cash, bank transfer or mobile money / card) and whether to take catalogue items out of stock. The order gets
  a normal order number, so the customer can track it on `/track`.
- **Organic:** `organic` section in each `content/*.ts` (home section, "Organic" chip on product cards, product-page
  note, shop tagline). The wording avoids claiming a certification — add the certifier's name once you have one.
- **Loading cover:** `components/sections/StoryIntro.tsx` shows one organic message and "please wait" while the 3D loads;
  scrolling is locked until the scene has rendered, then it fades out (25 s safety limit; skipped on 2D-fallback devices).
  Copy: `hero.introTitle` / `hero.introBody`.

## 8. Project structure

```
app/
  page.tsx                 home (3D story + sections)
  (site)/                  about, services, community, partners, contact, wholesale
  (shop)/                  shop, shop/[slug], cart, checkout (+ success, mock-pay), orders/track
  admin/                   login + (panel)/ dashboard, orders, products, inquiries, signups, partners, content, settings
  api/                     checkout, payments/webhook/[provider], orders, forms/[kind]
  sitemap.ts robots.ts opengraph-image.tsx
components/ 3d · sections · shop · forms · admin · layout · ui
content/en.ts              all copy (i18n dictionary; add content/sw.ts for Swahili)
lib/ data (drivers) · payments · supabase · orders · validation · rate-limit · notifications · auth · seo
supabase/ migrations · seed.sql
proxy.ts                   admin gate (Next 16's "middleware")
```

## 9. Quality checklist

- **SEO:** per-page metadata, Open Graph image, `sitemap.xml`, `robots.txt`, JSON-LD (Organization, Product).
- **Performance:** hero text + SVG poster are server-rendered (fast LCP); three.js deferred until `load`;
  scenes in separate chunks; images via `next/image` (AVIF/WebP).
- **Accessibility:** skip link, "Skip 3D story" button, keyboard-operable stepper/forms, labelled inputs with
  inline errors, `prefers-reduced-motion` → 2D story and no smooth scroll, visible focus rings.
- **Security:** Zod validation on every API/action, server-side pricing, signed + idempotent webhooks with
  amount check, rate limiting (in-memory — use Redis/Upstash on multi-instance hosting), honeypots,
  RLS, service key server-only, CSV formula-injection guard, security headers.
- **Verified locally:** typecheck, lint, production build; checkout → webhook → paid → stock; replayed
  webhook (no double stock); forged signature (401); over-selling blocked; admin flows; desktop + 390px mobile.
  Tested in Chromium; please also check on real iPhone Safari and a mid-range Android before launch.

## 10. Deploying

Vercel is the simplest host for Next.js 16: import the repo, add the env vars, deploy, then set
`NEXT_PUBLIC_SITE_URL` to the final domain and register the webhook URL with your gateway.
Any Node 20+ host works (`npm run build && npm start`).

## 11. Still needed from EMA

Everything below is currently a **placeholder** in the code/content:

- [ ] **Vector logo** (SVG/AI/EPS). The site uses a PNG extracted from `logo.pdf` (which only contains a JPEG).
- [ ] **Product list** — names, sizes, prices (TZS), stock, descriptions, origins (`lib/data/seed.ts` or Admin → Products).
- [ ] **Product photos** — square, ≥ 1200 px (until then branded packaging artwork is shown).
- [ ] **Contact details** — confirm phone, email, P.O. Box, WhatsApp number, social links, map location (`lib/site.ts`).
- [ ] **Impact numbers** (Admin → Site content → Impact numbers).
- [ ] **Testimonials** — real quotes with permission; **partners** — names + logos; **team** — names, roles, photos (`app/(site)/about/page.tsx`).
- [ ] **Delivery fees** per region and abroad: set them in Admin → Settings → Shipping prices.
- [ ] **Payment gateway** account + sandbox/live keys (Selcom, Snippe or Payme Africa).
- [ ] **Supabase** project (or permission to create one) and the first admin email.
- [ ] **Domain** + hosting choice; email/SMS provider for notifications (e.g. Resend + Beem Africa).
- [ ] Final copy review (and Swahili translation if wanted).
