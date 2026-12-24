# Elvar E-Commerce Platform — Technical Specification (`spec.md`)

> Verified against repository `HEAD` (`c45fc3b`). This document describes the actual codebase in `medusa-server/` and `commerce/` — distinguishing active code, partial/stubbed features, and dead starter code.

---

## 1. Project Overview

### Project Purpose
**Elvar** (*Elvar Food Stuff Trading*, Dubai, UAE — `elvardubai.com`) is a dual-channel fresh produce platform (fruits, vegetables, and herbs) built for the UAE / MENA market (default region `ae`, default currency `AED`).

### Main Functionality
- **B2C Nutrition & Bundle E-Commerce (`/[countryCode]/...`):**
  - Goal-driven curated fresh produce bundles (`bulk`, `cut`, `performance`, `family essentials`, and featured `special` bundles) with per-100g nutrition metadata (`calories`, `protein`, `carbs`, `fat`) and configurable bundle discount percentages.
  - Interactive custom bundle builder (`/[countryCode]/bundles/create`, aliased at `/bundles/custom`) and bundle-only purchasing on Product Detail Pages (PDP), with gram-based quantity selection (`>= 500g`, `100g` step) and live macro/calorie totals.
  - Recurring membership subscription plans with automatic cart discounts and time-weighted stacked pricing when a customer extends or switches plans mid-term.
  - Mandatory customer email verification, password reset via Resend, and Stripe/manual checkout.
- **B2B Wholesale / HoReCa Landing Page (`/[countryCode]/business`):**
  - Standalone company profile and partnership page with a downloadable PDF (`commerce/public/company-profile/company profile.pdf`).
- **Admin Extensions (`medusa-server/src/admin/`):**
  - Custom Medusa Admin pages for managing curated bundles and subscription plans/subscribers, plus widgets for product per-100g nutrition metadata and total order shipping weight.

### Target Users
1. **B2C Consumers:** Health- and fitness-focused shoppers in the UAE purchasing fresh produce bundles and discount subscriptions.
2. **B2B Buyers:** UAE hotels, resorts, restaurants, catering companies, supermarkets, and food distributors (lead-generation/contact flow via email, phone, WhatsApp, Instagram).
3. **Store Administrators:** Elvar staff managing catalog items, nutrition data, curated bundles, subscription tiers, and orders in Medusa Admin.

### Current Implementation Status
- **Implemented and active:** Core Medusa v2 backend, custom `bundle`, `subscription`, `emailVerification`, and `resend` modules; S3 file storage with automated S3 asset cleanup on product update/delete; Next.js 15 storefront with home page, special bundles carousel, fitness-goal recommender, curated & custom bundle builders, redesigned PDP, cart, multi-step checkout, isolated subscription checkout + cart snapshot/restore, account dashboard, email verification, password reset, and B2B `/business` page.
- **Partially implemented / stubbed:** Account profile email editing (no-op stub), password change inside profile (commented out, toast stub), promo code UI (`DiscountCode` exists but is unmounted), region/language selectors (rendered inside a `hidden` container in mobile `SideMenu`), customer order/subscription cancellation flows (no self-serve cancel endpoint).
- **Removed routes with leftover templates:** `/store`, `/categories`, and `/collections` routes were removed in git history, though unused template files remain on disk.

---

## 2. Technology Stack

### Backend (`medusa-server/`)
- **Runtime & Language:** Node.js `>= 20`, TypeScript `5.6.2`, npm `10.9.2`.
- **Framework:** Medusa v2 (`@medusajs/medusa`, `@medusajs/framework`, `@medusajs/admin-sdk`, `@medusajs/cli` all pinned to `2.13.1`).
- **Active Dependencies (`medusa-server/package.json`):**
  - `@aws-sdk/client-s3` (`^3.983.0`): Direct S3 batch deletion (`src/utils/s3-product-images.ts`) and legacy image migration (`src/scripts/migrate-local-images-to-s3.ts`).
  - `helmet` (`^8.2.0`): Global HTTP security headers (`src/api/middlewares.ts`).
  - `resend` (`^4.8.0`): Transactional email delivery (`src/modules/resend/service.ts`).
  - `react` / `react-dom` (`^18.3.1`, devDependencies): Used by Medusa Admin extensions and React Email templates in `src/modules/resend/templates/`.
  - `jest`, `@swc/jest`, `@medusajs/test-utils`: Configured for unit/integration tests (no active tests currently enabled).

### Frontend (`commerce/`)
- **Framework & Language:** Next.js `15.3.9` (App Router, Turbopack in dev), React `19.0.4`, TypeScript `5.3.2`, Yarn `4.12.0` (`nodeLinker: node-modules` in `commerce/.yarnrc.yml`).
- **Styling:** Tailwind CSS `3.0.23`, `@medusajs/ui-preset`, `tailwindcss-radix` (`^2.8.0`, plugin in `commerce/tailwind.config.js`), CSS custom properties for brand palette (`commerce/src/styles/globals.css`).
- **Active Dependencies (`commerce/package.json`):**
  - `@medusajs/js-sdk`, `@medusajs/types`: Backend API communication (`commerce/src/lib/config.ts`).
  - `@medusajs/ui`, `@medusajs/icons`: UI primitives and icons across storefront modules.
  - `@stripe/react-stripe-js` (`^5.3.0`), `@stripe/stripe-js` (`^8.2.0`): Stripe `PaymentElement` checkout (`modules/checkout/`).
  - `embla-carousel-react` (`^8.6.0`, peer `embla-carousel`): Used in 3 carousels — home `SpecialBundlesCarousel`, PDP `ImageGallery`, and `RelatedProductsCarousel`.
  - `@headlessui/react` (`^2.2.0`): Modals, popovers, listboxes, disclosures (`account`, `layout`, `checkout`, `common`, `products`).
  - `lucide-react` (`^1.26.0`): Icons for B2B `/business` page (`modules/business/`).
  - `lodash` (`^4.17.21`): Used in 3 files (`isEqual` in `ProductActions`, `compare-addresses`, `isEmpty`).
  - `server-only`: Guards `commerce/src/lib/data/cookies.ts`.
  - `@playwright/test` (`^1.60.0`): E2E test suite (`commerce/e2e/`).
- **Installed but Unused or Only Used in Dead/Hidden Code:**
  - `pg` (`^8.11.3`), `qs` (`^6.12.1`), `webpack` (`^5`): 0 imports anywhere in `commerce/src/` or `commerce/e2e/`.
  - `@radix-ui/react-accordion`: Imported only in unused `modules/products/components/product-tabs/accordion.tsx`.
  - `react-country-flag`: Imported only in `country-select` and `language-select`, both currently hidden inside a `hidden` div in `SideMenu`.
  - **Note:** Framer Motion is **not** installed or used; animations use Tailwind keyframes, CSS transitions, `IntersectionObserver`, and `requestAnimationFrame`.

### Database, Infrastructure & External Integrations
- **PostgreSQL:** Primary datastore for Medusa core entities and custom module tables (`DATABASE_URL`).
- **Redis:** Configured in `medusa-server/medusa-config.ts` (`REDIS_URL`).
- **AWS S3 (`@medusajs/medusa/file-s3` + `@aws-sdk/client-s3`):** Product image storage (`elvar-s3-bucket.s3.ap-south-1.amazonaws.com` whitelisted in `commerce/next.config.js`).
- **Stripe (`@medusajs/medusa/payment-stripe`):** Payment provider (`pp_stripe_stripe`, `capture: true`).
- **Resend (`./src/modules/resend`):** Email notifications for order confirmation, admin order alerts, subscription activation, email verification, and password reset.
- **External Static Images (B2B page):** `modules/business/data/assets.ts` references 4 images hosted on `lh3.googleusercontent.com` (whitelisted in `commerce/next.config.js`).

---

## 3. Project Architecture

### High-Level Architecture
Two independent applications in one repository (no root `package.json`, no shared workspace package):

```text
Browser (B2C & B2B)
  │
  ├──▶ commerce (Next.js 15 App Router, port 8000)
  │      ├── Edge Middleware (region routing + _medusa_cache_id)
  │      ├── Server Components & Server Actions (src/lib/data/*)
  │      ├── Client Islands (BundleContext, FitnessGoalContext, Stripe Elements, CartRestorer)
  │      └── Medusa JS SDK (x-publishable-api-key, Bearer JWT, x-medusa-locale)
  │
  └──▶ medusa-server (Medusa v2.13.1, port 9000)
         ├── Core Commerce Modules (Product, Cart, Order, Customer, Region, Auth, Payment, File, Notification)
         ├── Custom Modules (bundle, subscription, emailVerification, resend)
         ├── Custom Routes (/admin/*, /store/*) & Middlewares (Helmet, auth, S3 cleanup)
         ├── Subscribers (order.placed, auth.password_reset) & Workflow Hooks (customersCreated)
         ├── Scheduled Job (expire-subscriptions, daily 00:00)
         └── Admin UI Extensions (/app/bundles, /app/subscriptions, product & order widgets)
               │
               ▼
         PostgreSQL · Redis · AWS S3 · Stripe · Resend
```

### Main Modules & Responsibilities
- **`medusa-server/src/modules/bundle` (`BUNDLE_MODULE = "bundle"`):** Stores curated bundles and items (`Bundle`, `BundleItem`); provides variant price selection helpers (`utils/pricing.ts`). Linked to Medusa `Product` via `src/links/bundle-product.ts`.
- **`medusa-server/src/modules/subscription` (`SUBSCRIPTION_MODULE = "subscription"`):** Manages subscription plans, customer memberships, time-weighted stacked pricing segments, lazy/scheduled expiration, and proportional cart discount adjustments (`utils/cart-discount.ts`).
- **`medusa-server/src/modules/email-verification` (`EMAIL_VERIFICATION_MODULE = "emailVerification"`):** Tracks customer verification status (`verified | not_yet`), issues SHA-256 hashed single-use tokens with TTL and resend cooldown, and triggers verification emails.
- **`medusa-server/src/modules/resend` (`notification-resend`):** Medusa Notification Module Provider rendering React templates via Resend.
- **`commerce/src/lib/data/*`:** Server Action / server-side data boundary between Next.js pages/components and Medusa Store APIs, managing httpOnly auth/cart cookies and Next.js `revalidateTag` invalidation.
- **`commerce/src/modules/*`:** Domain-grouped UI modules (`home`, `bundle`, `business`, `products`, `account`, `cart`, `checkout`, `order`, `layout`, `common`, `shipping`, `skeletons`, plus partially repurposed `store` and orphaned `categories`/`collections`).

### Communication & Key Architectural Patterns
- **Storefront ↔ Backend:** All API calls run server-side through Next.js Server Components and `"use server"` actions in `commerce/src/lib/data/*` using the singleton `sdk` (`commerce/src/lib/config.ts`), except `src/middleware.ts` which uses direct `fetch` (Edge runtime incompatible with Node SDK).
- **Locale Header Injection:** `commerce/src/lib/config.ts` monkey-patches `sdk.client.fetch` to read `_medusa_locale` cookie and inject `x-medusa-locale` on every Medusa request.
- **Event-Driven Side Effects (Backend):** Order confirmation emails, subscription activation, password reset emails, and post-signup email verification run asynchronously via Medusa subscribers (`src/subscribers/`) and workflow hooks (`src/workflows/hooks/`).
- **Metadata-Driven Commerce Extensions:** Nutrition values, bundle grouping/weights, and subscription purchase flags are carried through Medusa's native JSON `metadata` columns on `Product`, `Cart`, `CartLineItem`, `Order`, `OrderLineItem`, and `Customer`.
- **100g Pricing Unit Convention:** Variant prices in Medusa represent **price per 100g** in major currency units. Cart line-item `quantity` represents **number of 100g units** (e.g., `500g = quantity 5`, `1000g = quantity 10`).

---

## 4. Project Structure

### Repository Root (`c:\projects\gym`)
- `medusa-server/` — Medusa v2 backend and Admin UI.
- `commerce/` — Next.js 15 storefront and Playwright E2E suite.
- `.gitignore`, `.vscode/settings.json` — Workspace config.
- Stray/untracked root files currently present: `AGENTS.md` (0 bytes, untracked), `x.column_name).join('` (0-byte stray artifact).

### Backend (`medusa-server/`)
- **Entry points:** `medusa-config.ts` (app/module config), `src/api/middlewares.ts` (global middleware pipeline), `instrumentation.ts` (commented-out OpenTelemetry template).
- `src/modules/{bundle,subscription,email-verification,resend}/` — Self-contained Medusa modules (models, MikroORM migrations, services, utils/templates).
- `src/api/admin/` & `src/api/store/` — File-based Medusa HTTP route handlers (`route.ts`).
- `src/admin/routes/` & `src/admin/widgets/` — Vite-built React extensions injected into Medusa Admin (`/app`).
- `src/links/bundle-product.ts` — Remote link between `bundleItem` and Medusa `product`.
- `src/subscribers/` — Event listeners (`order.placed`, `auth.password_reset`).
- `src/workflows/hooks/customer-email-verification.ts` — Core workflow hook extension.
- `src/jobs/expire-subscriptions.ts` — Scheduled daily cron job.
- `src/utils/s3-product-images.ts` — S3 URL/key parser and batch `DeleteObjectsCommand` helper.
- `src/scripts/` — CLI scripts executed with `npx medusa exec`.
- `static/` — Legacy local image uploads directory (kept for migration fallback).
- `integration-tests/` — Jest setup (`setup.js`; `http/health.spec.ts` is completely commented out).

### Storefront (`commerce/`)
- **Entry points:** `src/middleware.ts` (countryCode routing + cache ID cookie), `src/app/layout.tsx` (root HTML/CSS), `src/app/[countryCode]/(main|checkout|business)/` (route groups).
- `src/lib/config.ts` — Medusa JS SDK initialization & locale header patch.
- `src/lib/data/` — Server Actions & data fetchers (`bundles`, `cart`, `categories`, `collections`, `cookies`, `customer`, `fulfillment`, `locale-actions`, `locales`, `onboarding`, `orders`, `payment`, `products`, `regions`, `subscriptions`, `variants`).
- `src/lib/cart-snapshot.ts` & `src/lib/cart-restore-client.ts` — `localStorage`-backed cart snapshot and idempotent mutex-locked restorer for subscription checkout isolation.
- `src/lib/types/` & `src/types/` — Storefront TypeScript definitions.
- `src/lib/util/` — Formatting, price helpers, bundle order history parser (`bundle-history.ts`), Medusa error normalizer.
- `src/modules/` — Feature UI boundaries:
  - `home/` — Hero, `SpecialBundlesCarousel`, `BundleRecommender` + `FitnessGoalOverlay`, `WhyComponent`, `SaveMore`, `MemberAchieved`.
  - `bundle/` — `BundleProvider` (`store/bundle-context.tsx`), `CustomBundleBuilder`, `BundleCard`, `BundleView`, `BundleGrid`, `BundleSummary`, `BundleProductControls`, `utils/bundle-calculations.ts`.
  - `business/` — Standalone B2B landing page components, static `data/content.ts`, `data/assets.ts`, and `ui/` primitives.
  - `products/` — Redesigned PDP template, synced Embla `ImageGallery`, bundle-only `ProductActions`/`MobileActions`, `ProductPreview`, `RelatedProductsCarousel`.
  - `account/`, `cart/`, `checkout/`, `order/`, `layout/`, `common/`, `shipping/`, `skeletons/`.
  - `store/` — Repurposed solely as the `/bundles` page shell (`StoreTemplate` → `PaginatedProducts` → `BundleGrid`).
  - `categories/`, `collections/` — Orphaned templates (0 active routes/imports).
- `e2e/` — Playwright E2E specs (`bundle-cart-consistency.spec.ts`, `bundle-pagination.spec.ts`) and API/Stripe helpers.

---

## 5. Core Features and Business Logic

### 5.1 Curated (Admin) Bundles
- **Admin authoring (`medusa-server/src/admin/routes/bundles/page.tsx`, `POST/PUT /admin/bundles`):**
  - Bundles have `title`, `description`, `bundle_type` (`bulk`, `cut`, `performance`, `family essentials`, `special`), `discount_percentage` (`0..100` in backend & admin UI), `is_active`, and 1+ items (`product_id`, `variant_id`, `quantity >= 1`, `weight` in grams; admin UI enforces `weight > 0`, backend allows `>= 0`).
  - Nutrition macros scale from `product.metadata.nutrition_per_100g * (weight / 100)` (or optional per-item input override, which also writes back to `product.metadata.nutrition_per_100g`).
  - Stored `bundle.total_price` is **pre-discount**: `Σ((price_per_100g * weight * quantity) / 100)`. Storefront computes discounted price via `Math.round(total_price * (1 - clamp(discount_percentage, 0, 100) / 100))`.
- **Storefront display & discovery:**
  - `GET /store/bundles` returns active bundles enriched with store `currency_code` (fallback `"aed"`) and each item's `product_handle`.
  - Home page displays `bundle_type === "special"` bundles in an infinite-looping, auto-playing (3.5s) Embla carousel (`SpecialBundlesCarousel`), and maps remaining types dynamically into the session-gated `FitnessGoalOverlay` (`sessionStorage["fitness_goal_selected"]`) and `BundleRecommender` (up to 3 cards; falls back to all bundles if no exact match).
  - `/bundles` renders all active bundles in `BundleGrid` with dynamic `bundle_type` filter pills and client-side pagination (9/page).
  - `BundleView` displays a collage of up to 4 unique item thumbnails (fallback `/Logo.svg`), macro breakdown, clickable product pills linking to `/products/[handle]`, strikethrough original price, and 1-click "Add".
- **Cart addition (`POST /store/carts/:id/line-item-bundles` with `{ bundle_id }`):**
  - Converts each bundle item's weight to 100g line-item units: `lineQuantity = Math.max(1, Math.round(weight / 100)) * bundleItemCount`.
  - Adds items via Medusa `addToCartWorkflowId` with a shared `bundle_operation_id` UUID and bundle/weight metadata keys (`bundle_id`, `bundle_title`, `bundle_type: "admin"`, `bundle_discount_percentage`, `bundle_item_units`, `bundle_item_count`, `bundle_item_weight`, `bundle_item_weight_g`, `bundle_price_per_100g`, `weight_g: 100`, `selected_weight_g`, `selected_weight_unit_g: 100`).
  - If `discount_percentage > 0`, computes `discountValue = Math.round((baseTotal * discountPercentage) / 100)` and allocates proportional `LineItemAdjustment` rows (`code: "BUNDLE_<bundleId>"`, remainder to last item).
  - Immediately invokes `applySubscriptionDiscountToCart`.

### 5.2 Custom Bundle Builder & Bundle-Only PDP
- **No standalone product checkout on PDP:** `ProductActions` and `MobileActions` (`commerce/src/modules/products/components/product-actions/`) only expose **"Add to Bundle"**, feeding into `BundleContext` (`localStorage["custom_bundle_items_v1"]`), shared across `/bundles/create`, `/bundles/custom`, and `/products/[handle]`.
- **Weight & pricing rules:**
  - Minimum weight per item: **`500g`** (`MIN_ITEM_WEIGHT_G = 500`, `MIN_ITEM_UNITS = 5`), stepping by **`100g`** (`WEIGHT_STEP_G = 100`). Re-adding an existing `productId:variantId` merges weights additively.
  - **Where the minimum applies:** the 500g minimum per custom item is a storefront rule (builder, `BundleContext`, product page). The backend stores quantities in 100g units and accepts any whole number of units `>= 1` (100g). This is by design. Nutrition is calculated as units × 100g.
  - No maximum item count or weight enforced. `BundleSummary` displays a non-blocking `2000 cal` progress bar and fixed title `"My Custom Bundle"` (no title input rendered).
  - No custom bundle discount is applied (`bundle_discount_percentage: 0`).
  - Submission sends `{ title, items: [{ variant_id, quantity }] }` (where `quantity = Math.max(5, Math.round(weightG / 100))`) to `POST /store/carts/:id/line-item-bundles`, creating line items tagged `bundle_id: "custom_<operationId>"` and `bundle_type: "custom"`, then clears `BundleContext`.
- **Order Bundle History (`commerce/src/lib/util/bundle-history.ts`):** Groups completed order line items carrying `metadata.bundle_id` by `bundle_operation_id`, rendered in `/account/orders` with a 1-click **"Order again"** button (`BundleHistory`).

### 5.3 Subscriptions, Stacked Pricing & Isolated Checkout
- **Default plans (`SubscriptionModuleService.ensureDefaultPlans()`, seeded idempotently by `duration_months`):**
  - `Monthly` (1 mo, `20`, `0%`, rank 1), `Quarterly` (3 mo, `60`, `5%`, rank 2), `Semi-Annual` (6 mo, `120`, `10%`, rank 3), `Annual` (12 mo, `240`, `18%`, rank 4).
- **Stacked time-weighted pricing (`medusa-server/src/modules/subscription/service.ts`):**
  - Buying another plan while active does **not** overwrite the current plan — `activatePlanForCustomer` appends a new `PricingSegment` starting at `active.ends_at` (`action: "extended"` if same plan, else `"switched"`).
  - `getEffectiveDiscountFromSegments(segments, nowIso)` computes the **time-weighted average** discount over remaining future time from `nowIso`, clamped to `[0, 99.99]` at 2-decimal precision. `getActiveSubscriptionForCustomer` lazily recalculates and persists this discount and expires overdue records.
- **Isolated subscription checkout + cart snapshot/restore:**
  1. On `/subscriptions` or `/account/orders`, clicking **"Subscribe Now"** (`modules/account/components/subscriptions/index.tsx`) saves current non-subscription cart items to `localStorage["medusa_cart_snapshot_v1"]` (24h TTL), empties the cart (`clearCartLineItems`), and calls `subscribeToPlan(planId, countryCode)`.
  2. `subscribeToPlan` (`commerce/src/lib/data/subscriptions.ts`) calls `clearCart`, posts `POST /store/carts/:id/subscription-plan` (adds custom-priced `Subscription: <title>` line item with `metadata.subscription_plan_purchase: true`, `is_discountable: false`, `requires_shipping: false`, and writes pending metadata onto Cart & Customer), syncs discounts, and redirects to `/${countryCode}/subscription-checkout?step=payment`.
  3. `/subscription-checkout` (`force-dynamic`) verifies a subscription plan item exists, scrubs any stray non-subscription items, requires verified login, and renders `CheckoutForm` in `mode="subscription"` (skips Addresses/Shipping/Review; completes payment and order immediately).
  4. Leaving `/subscription-checkout` (`SubscriptionExitRestorer` in `(checkout)/layout.tsx`) or landing on main/cart/order-confirmed pages (`CartRestorer`) runs `restoreCartFromSnapshot` under a 30s `localStorage` mutex (`medusa_cart_snapshot_restore_lock_v1`): removes subscription plan items and adds back missing snapshot quantities via `addToCart`.
- **Activation on order completion (`medusa-server/src/subscribers/order-placed-subscription.ts`):**
  - Listens to `order.placed`. Resolves `plan_id` in priority order: (1) first order item with `subscription_plan_purchase` metadata, (2) `order.metadata.subscription_plan_id`, (3) `customer.metadata.subscription_pending_plan_id`.
  - Checks `order.metadata.subscription_activation_status === "applied"`, activates/extends subscription, writes audit metadata to order, clears `customer.metadata.subscription_pending_*`, sends `"subscription-activated"` email, and recalculates subscription discounts on all open customer carts.
- **Cart subscription discount (`medusa-server/src/modules/subscription/utils/cart-discount.ts`):**
  - Always clears existing `SUBSCRIPTION_PLAN_DISCOUNT` / `provider_id: "subscription"` adjustments first.
  - Excludes subscription plan items and gift cards. Computes `discountValue = Math.round((baseTotal * discountBps) / 10_000)` against raw `unit_price * quantity` (additive with `BUNDLE_*` discounts, not compounded) and prorates across eligible items.
- **Scheduled expiration (`medusa-server/src/jobs/expire-subscriptions.ts`):** Runs daily at `0 0 * * *` calling `expireDueSubscriptions()`.

### 5.4 Product Asset Lifecycle & Deletion Guard
- **S3 upload URL normalization (`medusa-server/medusa-config.ts`):** Strips trailing slashes from `S3_FILE_URL` to prevent double-slash URLs (`https://bucket//key`) rejected by S3.
- **Detached image cleanup on product update (`medusa-server/src/api/middlewares.ts`):** `s3DetachedImageCleanupMiddleware` intercepts `POST/PUT/PATCH /admin/products/:id`, snapshots image URLs before the update, waits for `res.on("finish")` (`statusCode < 400`), checks 6 Postgres tables (`image`, `product`, `cart_line_item`, `order_line_item`, `bundle_item`, `order_claim_item_image`) for remaining exact-URL references, and deletes unreferenced keys from S3.
- **Product deletion override (`DELETE /admin/products/:id`, `medusa-server/src/api/admin/products/[id]/route.ts`):**
  1. Rejects with `400 INVALID_DATA` if any `BundleItem` references `product_id`.
  2. Deletes all S3 keys for `thumbnail` and `images.url` via `deleteS3ProductImages` (aborts with `500 UNEXPECTED_STATE` on failure).
  3. Runs Medusa's `deleteProductsWorkflow`.

### 5.5 Transactional Emails (`medusa-server/src/modules/resend/`)
- `order-placed` & `new-order` (`subscribers/order-placed-email.ts` on `order.placed`): Skipped if every order item has `subscription_plan_purchase` (so subscription-only orders send neither customer `order-placed` nor admin `new-order`).
- `subscription-activated` (`subscribers/order-placed-subscription.ts` on `order.placed`).
- `verify-email` (`workflows/hooks/customer-email-verification.ts` on customer creation & `POST /store/email-verification/resend`).
- `reset-password` (`subscribers/password-reset.ts` on `auth.password_reset` for `actor_type === "customer"` only).

---

## 6. Database Design

Medusa core tables (products, variants, price sets, carts, orders, customers, regions, promotions, fulfillment, payments) are managed by `@medusajs/medusa`. Custom module tables live in PostgreSQL via MikroORM DML models and migrations:

### Custom Tables & Columns

| Table (`Module`) | Key Columns & DB Types | Relations, Constraints & Indexes |
|---|---|---|
| `bundle` (`bundle`) | `id` (`text` PK), `title` (`text`), `description` (`text` null), `bundle_type` (`text` null), `discount_percentage` (`integer`), `is_active` (`boolean` default `true`), `total_weight`, `total_calories`, `total_protein`, `total_carbs`, `total_fat` (`integer` default `0`), `total_price` (`numeric` default `0`), `created_at`, `updated_at`, `deleted_at` | `hasMany BundleItem`. Partial index `IDX_bundle_deleted_at (deleted_at) WHERE deleted_at IS NULL`. |
| `bundle_item` (`bundle`) | `id` (`text` PK), `bundle_id` (`text` FK), `product_id`, `product_title`, `variant_id`, `variant_title` (`text`, denormalized), `thumbnail` (`text` null), `quantity` (`integer` default `1`), `weight`, `calories`, `protein`, `carbs`, `fat` (`integer` default `0`), timestamps | `belongsTo Bundle` (`bundle_item_bundle_id_foreign` → `bundle(id) ON UPDATE CASCADE`, no `ON DELETE CASCADE`). Remote link `src/links/bundle-product.ts` (`bundleItem[] ↔ product`). Partial indexes on `bundle_id` and `deleted_at`. |
| `subscription_plan` (`subscription`) | `id` (`text` PK), `title` (`text`), `description` (`text` null), `price_amount` (`integer` default `0`), `duration_months` (`integer`), `discount_percentage` (`integer`), `rank` (`integer` default `0`), `is_active` (`boolean` default `true`), timestamps | `hasMany CustomerSubscription`. Partial index on `deleted_at`. Legacy `variant_id` column (if present in older DBs) had `NOT NULL` dropped in `Migration20260425162000`. |
| `customer_subscription` (`subscription`) | `id` (`text` PK), `customer_id` (`text`), `plan_id` (`text` FK), `status` (`text`: `"active" \| "expired"`), `plan_title` (`text`), `duration_months` (`integer`), `discount_percentage` (`double precision`), `pricing_segments` (`text` JSON array default `'[]'`), `starts_at` (`text` ISO), `ends_at` (`text` ISO), `cancelled_at` (`text` null), timestamps | `belongsTo SubscriptionPlan` (`customer_subscription_plan_id_foreign` → `subscription_plan(id) ON UPDATE CASCADE`). Partial indexes (`WHERE deleted_at IS NULL`) on `customer_id`, `status`, `plan_id`, `deleted_at`. |
| `email_verification` (`emailVerification`) | `id` (`text` PK), `customer_id` (`text`), `email` (`text` lowercase), `status` (`text`: `"verified" \| "not_yet"`), `token_hash` (`text` null, SHA-256 hex), `token_expires_at` (`text` null), `last_sent_at` (`text` null), `verified_at` (`text` null), `redirect_url` (`text` null), timestamps | Partial indexes (`WHERE deleted_at IS NULL`) on `customer_id`, `token_hash`, `status`, `deleted_at`. |

### Migration Strategy
- Managed via `npm run migrate` (`npx medusa db:migrate`) inside `medusa-server/`.
- Custom migrations reside in `src/modules/<module>/migrations/`:
  - `bundle`: 5 migrations (`20260205053539` through `20260206093000`); includes `.snapshot-bundle.json` (out of sync with `total_price` — see Section 12).
  - `subscription`: 6 migrations (`20260425100000` through `20260508134500`), including idempotent repair migrations.
  - `email-verification`: 2 migrations (`20260522120000`, `20260604120000`).

---

## 7. API Documentation

Custom routes in `medusa-server/src/api/` supplement Medusa v2's standard `/store/*`, `/admin/*`, and `/auth/*` endpoints. **Validation note:** No Zod middleware is used in `middlewares.ts`; all request validation is manual inside route handlers/utils, throwing `MedusaError` (`INVALID_DATA` → 400, `UNAUTHORIZED` → 401, `NOT_FOUND` → 404, `UNEXPECTED_STATE` → 500).

### Custom Admin Endpoints (`/admin/*`)
*Auth:* `/admin/bundles/*` and `/admin/subscriptions/*` enforce `authenticate("user", ["session", "bearer"])` in `middlewares.ts`; other `/admin/*` routes rely on Medusa's default admin auth.

| Method & Path | Request Payload / Query | Response (`200`) & Behavior |
|---|---|---|
| `GET /admin/bundles` | None | `{ bundles }` (with `items` & store `currency_code`, fallback `"aed"`). |
| `POST /admin/bundles` | `{ title, description?, bundle_type?, discount_percentage (0..100), is_active?, items: [{ product_id, variant_id, quantity?, weight?, nutrition_per_100g? }] }` | `{ bundle }`. Calculates totals (`total_price` pre-discount); writes `nutrition_per_100g` back to `product.metadata` when provided. |
| `GET /admin/bundles/products` | None | `{ products, currency_code }`. Queries up to `take: 200` products, filtered in memory to `status === "published"` with `>= 1` variant. |
| `GET /admin/bundles/:id` | Param `id` | `{ bundle }` (with `items`). |
| `PUT /admin/bundles/:id` | Same body as `POST /admin/bundles` | `{ bundle }`. Deletes all existing `BundleItem`s and replaces with new items. |
| `DELETE /admin/bundles/:id` | Param `id` | `{ id, deleted: true, object: "bundle" }`. Deletes child `BundleItem`s first. |
| `GET /admin/product-nutrition/:id` | Param `id` | `{ product: { id, title, nutrition_per_100g: { calories, protein, carbs, fat } } }`. |
| `PUT /admin/product-nutrition/:id` | `{ nutrition_per_100g: { calories?, protein?, carbs?, fat? } }` | `{ product: { id, nutrition_per_100g } }`. Merges non-negative values into `product.metadata`. |
| `DELETE /admin/products/:id` | Param `id` | `{ id, object: "product", deleted: true }`. Core route override: blocks if in any `BundleItem`, deletes S3 images first, then runs `deleteProductsWorkflow`. |
| `GET /admin/subscriptions/plans` | None | `{ plans }`. Runs `ensureDefaultPlans()`, sorted by `rank`, `duration_months`. |
| `POST /admin/subscriptions/plans` | `{ title, description?, price_amount? (>=0 int), duration_months (>0 int), discount_percentage (0..99 int), rank?, is_active? }` | `{ plan }`. |
| `GET / PUT /admin/subscriptions/plans/:id` | Partial plan body on `PUT` | `{ plan }`. |
| `DELETE /admin/subscriptions/plans/:id` | Param `id` | `{ plan }`. **Soft-deactivates** (`is_active: false`). |
| `GET /admin/subscriptions/users` | Query `?status=` (`all` or specific status) | `{ subscribers }`. Calls `expireDueSubscriptions()`, joins customer info & remaining time; active first, `ends_at` desc. |
| `GET /admin/custom` | None | `200 OK` (unused starter stub). |

### Custom Store Endpoints (`/store/*`)
*Auth:* All store endpoints require Medusa's `x-publishable-api-key`. Customer-authenticated endpoints additionally require `authenticate("customer", ["session", "bearer"])`.

| Method & Path | Auth | Request Payload | Response (`200`) & Error Behavior |
|---|---|---|---|
| `GET /store/bundles` | Public | None | `{ bundles }` (`is_active: true`, with `items` including `product_handle`, plus store `currency_code`). |
| `POST /store/carts/:id/line-item-bundles` | Public | Admin: `{ bundle_id }` \| Custom: `{ title?, items: [{ variant_id, quantity }] }` | `{ cart, bundle: { id, title, discount_percentage }, subscription }`. Custom error envelope `{ type: "bundle_add_failed", message }` (400/404/500). |
| `POST /store/carts/:id/subscription-discount` | Customer | None | `{ cart, subscription }`. Binds unbound cart to customer (401 if owned by another customer); recalculates subscription adjustments. |
| `POST /store/carts/:id/subscription-plan` | Customer | `{ plan_id }` | `{ cart, plan, subscription }`. Replaces any existing subscription item, updates Cart & Customer metadata, syncs discounts. |
| `GET /store/subscriptions/plans` | Public | None | `{ plans }` (`is_active: true`, ensures defaults). |
| `GET /store/customers/me/subscriptions` | Customer | None | `{ subscriptions, active_subscription }`. Expires due subscriptions and decorates remaining time. |
| `POST /store/customers/me/subscriptions` | Customer | `{ plan_id }` | `{ subscription, action }`. **Disabled by default** unless `SUBSCRIPTIONS_ALLOW_DIRECT_ACTIVATION="true"` (optionally checks paid completed order if `SUBSCRIPTIONS_REQUIRE_PAID_ORDER="true"`). |
| `POST /store/email-verification/confirm` | Public | `{ token }` | `{ status: "verified", customer_id, redirect }`. Validates SHA-256 hash & expiry; nulls token on success. |
| `POST /store/email-verification/resend` | Customer | `{ redirect? }` | `{ status: "verified" \| "not_yet" }`. 60s cooldown (bypassed if `redirect` changed); sends `verify-email`. |
| `GET /store/email-verification/status` | Customer | None | `{ status: "verified" \| "not_yet" }`. Customers with no verification record return `"verified"`. |
| `GET /store/custom` | Public | None | `200 OK` (unused starter stub). |

---

## 8. Authentication and Authorization

### Authentication Mechanisms
- **Backend Auth:** Medusa v2 built-in `emailpass` auth provider for both `customer` and admin `user` actors, using session cookies (`sameSite: "strict"`, `secure: NODE_ENV === "production"`) and Bearer JWTs (`JWT_SECRET`).
- **Storefront Auth (`commerce/src/lib/data/customer.ts`, `cookies.ts`):**
  - Stores customer JWT in httpOnly cookie `_medusa_jwt` (`maxAge: 7 days`, `sameSite: "strict"`, `secure: prod`), sent as `Authorization: Bearer <token>`.
  - **Mandatory Email Verification Gate:**
    - `createCustomersWorkflow.hooks.customersCreated` issues a 32-byte `base64url` token (stored as SHA-256 hash, 24h default TTL) and emails it to every newly registered customer with `has_account = true`.
    - `signup()` registers the identity, creates the customer, optionally resends with `redirect`, and **immediately deletes `_medusa_jwt`** so unverified accounts cannot stay authenticated. (If identity already exists, attempts login with supplied password to resend verification and immediately clears token.)
    - `login()` authenticates, checks `GET /store/email-verification/status`, and if `!== "verified"`, resends verification email, deletes `_medusa_jwt`, and returns an error. On verified login, calls `transferCart()` (which also triggers `syncSubscriptionDiscount`).
    - `retrieveCustomer()` calls `/store/customers/me` **and** `/store/email-verification/status`, returning `null` unless `"verified"`.
  - **Password Reset:** `requestPasswordReset` calls `sdk.auth.resetPassword("customer", "emailpass", { identifier, metadata: { redirect } })` (neutral response); backend `subscribers/password-reset.ts` emails `/{countryCode}/reset-password?token=...&email=...[&redirect=...]`; `resetPassword` requires `password.length >= 8` and calls `sdk.auth.updateProvider`.

### Roles, Permissions & Protected Resources
- **Admin Users (`user` actor):** Authenticated via session/bearer on `/admin/*` (and Medusa Admin `/app`). Explicit `authenticate("user", ["session", "bearer"])` on `/admin/bundles/*` and `/admin/subscriptions/*` (excludes admin API keys on those routes).
- **Verified Customers (`customer` actor):** Required for:
  - Backend: `/store/customers/me/subscriptions*`, `/store/carts/:id/subscription-plan`, `/store/carts/:id/subscription-discount`, `/store/email-verification/status`, `/store/email-verification/resend`.
  - Storefront: `/[countryCode]/checkout` (redirects to `/account?redirect=...`), `/[countryCode]/subscription-checkout` (redirects to `/account?redirect=...`), `/[countryCode]/account/*` (`@dashboard` parallel slot vs `@login` slot), subscribing to plans on `/subscriptions`.
- **Guests (unauthenticated):** Can browse home, `/bundles`, `/bundles/create`, `/bundles/custom`, `/products/[handle]`, `/subscriptions` (read-only), `/business`, add bundles to cart, view `/cart`, confirm email (`/verify-email`), and reset password.
- **Security Headers:** Helmet enabled globally (`"*"`) with `contentSecurityPolicy: false`, `crossOriginEmbedderPolicy: false`, and HSTS (`maxAge: 31536000`, `includeSubDomains: true`) in production only.

---

## 9. Frontend Architecture (`commerce/`)

### Routing & Layouts
- **Middleware (`src/middleware.ts`):** Caches `/store/regions` (1h), resolves `countryCode` (`URL` → `x-vercel-ip-country` → `NEXT_PUBLIC_DEFAULT_REGION || "ae"` → first region), strips invalid 2-char prefixes, redirects (`307`) to `/${countryCode}/...`, and sets `_medusa_cache_id` (24h).
- **Route Groups under `src/app/[countryCode]/`:**
  - **`(main)/layout.tsx`:** Mounts `<CartRestorer />`, `<Nav />`, `<CartMismatchBanner />`, `<FreeShippingPriceNudge variant="popup" />`, `{children}`, `<Footer />`.
    - `/` — Home (`Hero` + `BuildCard`s → `FreshPopular` ["Special Bundles" Embla carousel] → `BundleRecommender` + `FitnessGoalOverlay` → `WhyComponent` → `SaveMore` → `MemberAchieved`).
    - `/bundles` — Curated bundles catalog (`StoreTemplate` → `PaginatedProducts` → `BundleGrid`, 9/page).
    - `/bundles/create` & `/bundles/custom` (identical re-export) — Server-paginated (`PRODUCT_LIMIT = 12`) Custom Bundle Builder with URL filters (`q`, `category_id`, `sortBy`, `page`; collection filter UI commented out).
    - `/products/[handle]` — Static params generated for all regions × up to 100 handles. Synced dual Embla `ImageGallery`, animated Nutrition Facts card, bundle-only `ProductActions` + `BundleSummary`, `RelatedProductsCarousel`.
    - `/subscriptions` — Plan list, stacking explainer, and `Subscribe Now` flow.
    - `/cart` — Grouped bundle cards + regular items (`CartTemplate`), `Summary`, `<CartRestorer />`.
    - `/order/[id]/confirmed` — Renders `SubscriptionCompletedTemplate` if `subscription_plan_purchase` item exists, else `OrderCompletedTemplate`; both mount `<CartRestorer />`.
    - `/order/[id]/transfer/[token]` (+ `/accept`, `/decline`) — Order transfer workflow.
    - `/account` (`account/layout.tsx` switches `@dashboard` vs `@login` parallel slots): Overview (`/account`), `/account/profile`, `/account/addresses`, `/account/orders` (Orders + `Subscriptions` + `BundleHistory` + `TransferRequestForm`), `/account/orders/details/[id]`.
    - `/forgot-password`, `/reset-password`, `/verify-email` — Auth utility pages.
  - **`(checkout)/layout.tsx`:** Minimal top bar + `<CheckoutHeader />` + `<SubscriptionExitRestorer />`.
    - `/checkout` — Verified login required; 4-step `?step=` flow (`address` → `delivery` → `payment` → `review`) wrapped in Stripe `<PaymentWrapper />`.
    - `/subscription-checkout` — `force-dynamic`, verified login + subscription line item required; renders `CheckoutForm` in `mode="subscription"` (`?step=payment` only, immediate order completion).
  - **`(business)/business/page.tsx`:** Standalone B2B landing page with no storefront `Nav`/`Footer` (`Header`, `Hero` w/ `CountUpBadge`, `About`, `VisionMission`, `Products`, `WhyChoose`, `Industries`, `FarmJourney` w/ SVG `GrowthConnector`, `Motto`, `CTA` + PDF download).

### State Management
- **Client Contexts:**
  - `BundleProvider` (`modules/bundle/store/bundle-context.tsx`): Persists custom bundle items in `localStorage["custom_bundle_items_v1"]`, enforcing `500g` min / `100g` step.
  - `FitnessGoalProvider` (`modules/home/components/bundle-recommendation/FitnessGoalContext.tsx`): Persists selected goal in `sessionStorage["fitness_goal_selected"]`, auto-opening `FitnessGoalOverlay` on first visit per session.
  - `StripeContext` (`modules/checkout/components/payment-wrapper/stripe-wrapper.tsx`): Exposes Stripe Elements readiness when a pending Stripe payment session exists.
  - `ModalProvider` (`lib/context/modal-context.tsx`): Dialog close handler.
  - `CheckoutProvider` (`modules/checkout/components/checkout-context/index.tsx`): Defined and consumed by `CheckoutSummary`, **but never mounted**.
- **URL Search State:** Custom bundle builder filters/pagination (`?q=&category_id=&sortBy=&page=`), checkout wizard step (`?step=address|delivery|payment|review`), PDP selected variant (`?v_id=`), post-auth redirects (`?redirect=`).

### Data Fetching & Caching Strategy
- Server Actions in `commerce/src/lib/data/*` wrap `sdk` calls. Cache tags are scoped per visitor via `${tag}-${_medusa_cache_id}`.
- **`cache: "force-cache"` + `revalidateTag`:** `carts`, `fulfillment`, `orders`, `collections`, `regions`, `locales`, `variants`, `shippingOptions` (see Section 12 for tag mismatches).
- **`next: { revalidate: 3600 }`:** `listCategories` (`commerce/src/lib/data/categories.ts`) and middleware `/store/regions`.
- **`cache: "no-store"`:** `listBundles`, `listProducts`, `listCartPaymentMethods`, `retrieveCustomer`, email-verification endpoints, subscription endpoints, `syncSubscriptionDiscount`, and explicit `retrieveCartWithCache(..., "no-store")`.
- **Automatic discount sync:** `syncSubscriptionDiscount(cartId)` is called automatically after `getOrSetCart`, `updateCart`, `addToCart`, `clearCartLineItems`, `updateLineItem`, `deleteLineItem`, `setShippingMethod`, `applyPromotions`, `transferCart`, and `subscribeToPlan` (while `POST /store/carts/:id/line-item-bundles` runs it server-side).

### Form Handling & Validation
- Uses React 19 `useActionState` (with Next.js Server Actions) and `useFormStatus` (`SubmitButton`) for login, registration, forgot/reset password, profile edits, addresses, checkout addresses, and order transfer requests — **no third-party form library** (no React Hook Form / Zod).
- Validation relies on HTML5 attributes (`required`, `min`, `step`, `type="email"`), inline checks in Server Actions (`resetPassword` checks `length >= 8` & confirmation match), and Stripe's `PaymentElement` `onChange` (`event.complete`).

---

## 10. Configuration and Environment

### Configuration Files
- `medusa-server/medusa-config.ts` — Core Medusa config (PostgreSQL, Redis, CORS, strict cookies, Admin URL/disable flag, Notification `local`+`resend`, File `s3` with trailing-slash normalization, Payment `stripe`, custom modules).
- `medusa-server/tsconfig.json`, `medusa-server/src/admin/tsconfig.json`, `medusa-server/jest.config.js`.
- `commerce/next.config.js` — Calls `check-env-variables.js`, enables `images.dangerouslyAllowSVG: true`, whitelists S3/Google image hosts, and sets `eslint.ignoreDuringBuilds: true` + `typescript.ignoreBuildErrors: true`.
- `commerce/tailwind.config.js` & `commerce/src/styles/globals.css` — Brand palette (`--primary: 33 60 2` `#213C02`, `--secondary: 205 153 95` `#CD995F`, `--accent: 131 0 16` `#830010`, `--beige: 223 208 189` `#DFD0BD`), custom breakpoints (`small: 1024px`, `medium: 1280px`, `large: 1440px`), custom animations.
- `commerce/playwright.config.ts` — Loads `.env.local` & `.env.e2e`, configures Chromium Desktop, auto-starts `medusa-server` (`:9000/health`) and `commerce` (`:8000/favicon.ico`) with `reuseExistingServer: true`.
- `commerce/next-sitemap.js`, `commerce/.eslintrc.js`, `commerce/.prettierrc`, `commerce/.yarnrc.yml`.

### Environment Variables (Names Only — Never Commit Values)

#### `medusa-server/.env` (see `medusa-server/.env.template`)
- **Required Core:** `DATABASE_URL`, `REDIS_URL`, `STORE_CORS`, `ADMIN_CORS`, `AUTH_CORS`, `JWT_SECRET`, `COOKIE_SECRET` (secrets default to `"supersecret"` if unset — must be overridden in production).
- **Optional Core / Admin:** `NODE_ENV`, `DB_NAME`, `MEDUSA_BACKEND_URL`, `DISABLE_MEDUSA_ADMIN`, `MEDUSA_ADMIN_ONBOARDING_TYPE`.
- **Resend Email:** `RESEND_API_KEY` (required by provider), `RESEND_FROM_EMAIL` (required by provider), `RESEND_REPLY_TO_EMAIL`, `ORDER_ADMIN_EMAILS` / `ADMIN_ORDER_EMAILS`, `ORDER_EMAIL_TEST_RECIPIENT`, `STORE_NOTIFICATION_EMAIL` (present in `.env`, unreferenced in `src/`).
- **Storefront Link Generation:** `STOREFRONT_URL`, `NEXT_PUBLIC_STOREFRONT_URL`, `STOREFRONT_COUNTRY_CODE`, `NEXT_PUBLIC_DEFAULT_REGION`, `EMAIL_VERIFICATION_TOKEN_TTL_HOURS`.
- **AWS S3 Storage & Cleanup:** `S3_FILE_URL`, `S3_BUCKET`, `S3_REGION`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, `S3_ENDPOINT`, `S3_PREFIX`, `S3_CACHE_CONTROL`, `S3_DOWNLOAD_FILE_DURATION`, `S3_FORCE_PATH_STYLE`.
- **Stripe Payments:** `STRIPE_API_KEY`, `STRIPE_WEBHOOK_SECRET`.
- **Subscription Feature Flags:** `SUBSCRIPTIONS_ALLOW_DIRECT_ACTIVATION`, `SUBSCRIPTIONS_REQUIRE_PAID_ORDER`.
- **Seed / Setup Script Overrides:** `STOREFRONT_PRODUCT_CURRENCY`, `STOREFRONT_PRODUCT_PRICE`, `PRODUCT_SEED_COUNT`, `PRODUCT_SEED_CURRENCY`, `PRODUCT_SEED_IMAGE_URL`, `PRODUCT_SEED_BATCH`.

#### `commerce/.env.local` & `.env.e2e` (see `.env.template`, `.env.e2e.example`)
- **Required:** `MEDUSA_BACKEND_URL` (required by `src/middleware.ts`), `NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY` (enforced at startup by `check-env-variables.js`).
- **Storefront:** `NEXT_PUBLIC_BASE_URL`, `NEXT_PUBLIC_DEFAULT_REGION` (`ae` in `.env.e2e.example`, `us` in `.env.template`), `NEXT_PUBLIC_STRIPE_KEY`, `NEXT_PUBLIC_MEDUSA_PAYMENTS_PUBLISHABLE_KEY`, `NEXT_PUBLIC_MEDUSA_PAYMENTS_ACCOUNT_ID`, `REVALIDATE_SECRET`, `MEDUSA_CLOUD_S3_HOSTNAME`, `MEDUSA_CLOUD_S3_PATHNAME`, `NEXT_PUBLIC_VERCEL_URL` (used in `next-sitemap.js`).
- **Playwright E2E (`commerce/e2e/utils/env.ts`):** `STRIPE_API_KEY` (enables PaymentIntent sync test), `E2E_COUNTRY_CODE`, `E2E_BUNDLE_ID`, `E2E_EXPECT_PAGINATION`.

---

## 11. Development Workflow

### Prerequisites
- Node.js `>= 20`, PostgreSQL, Redis, and valid `.env` / `.env.local` files (plus a Medusa Publishable API Key linked to a sales channel and at least one configured region such as `ae`).

### Backend (`medusa-server/`) — Start First
```bash
cd medusa-server
npm install
npm run migrate                    # npx medusa db:migrate
npm run dev                        # medusa develop (API :9000, Admin :9000/app)
```
**Build, production & utility scripts (`medusa-server/package.json`):**
```bash
npm run build                      # medusa build
npm run start                      # medusa start
npm run setup:subscription-plans   # Seed 4 default subscription tiers (idempotent)
npm run setup:storefront-products  # Backfill missing AED variant prices (default 20)
npm run seed:products              # Seed 100 test food products with nutrition_per_100g
npx medusa exec ./src/scripts/list-payment-providers.ts
npx medusa exec ./src/scripts/migrate-local-images-to-s3.ts  # Repair // URLs & migrate /static to S3
npm run test:unit                  # Jest unit tests (none currently exist)
npm run test:integration:modules   # Jest module tests (none currently exist)
npm run test:integration:http      # Jest HTTP tests (health.spec.ts is commented out)
```

### Storefront (`commerce/`) — Start Second
```bash
cd commerce
yarn install                       # Uses Yarn 4.12.0 via .yarnrc.yml
yarn dev                           # next dev --turbopack -p 8000
```
**Build, lint & E2E scripts (`commerce/package.json`):**
```bash
yarn build                         # next build (ignores TS & ESLint errors!)
yarn start                         # next start -p 8000
yarn lint                          # next lint
yarn lint:fix                      # next lint --fix
yarn format                        # prettier --write "**/*.{js,jsx,ts,tsx}"
yarn test:e2e                      # playwright test (reuses or launches both servers)
yarn test:e2e:ui                   # playwright test --ui
yarn test:e2e:debug                # playwright test --debug
```

---

## 12. Current Issues and Technical Debt

Every item below was verified directly in source code:

### Confirmed Bugs & High-Risk Defects
1. **Broken bundle quantity controls on `/cart` (`commerce/src/modules/cart/components/item/index.tsx`):** `incrementBundleByStep`, `decrementBundleByStep`, and `updateBundleCount` call `updateLineItem(...)`, but line 4 only imports `{ deleteLineItem } from "@lib/data/cart"`. Triggering `+`, `-`, or typing a bundle count throws `ReferenceError: updateLineItem is not defined`. Masked at build time by `typescript.ignoreBuildErrors: true` and `eslint.ignoreDuringBuilds: true` in `commerce/next.config.js`.
2. **Accidental subscription activation via stale customer metadata (`medusa-server/src/subscribers/order-placed-subscription.ts`):** Fallback #3 reads `customer.metadata.subscription_pending_plan_id`. If a customer abandons subscription checkout and later completes an unrelated regular order, that regular order activates the pending subscription. Also, idempotency check (`order.metadata.subscription_activation_status === "applied"`) is non-atomic, and only the first subscription item (`quantity` ignored) is processed.
3. **E2E pagination assertion vs. server limit mismatch:** `commerce/e2e/bundle-pagination.spec.ts` asserts `bundle-builder-product` count `<= 9`, while `commerce/src/app/[countryCode]/(main)/bundles/create/page.tsx` queries `PRODUCT_LIMIT = 12` and renders all 12 without slicing.
4. **Unawaited async calls & undefined redirect country in `commerce/src/lib/data/cart.ts`:**
   - `setAddresses` calls `const cartId = getCartId()` without `await` (Promise is always truthy).
   - `placeOrder` calls `removeCartId()` without `await` immediately before `redirect(...)`, and derives `countryCode` solely from `order.shipping_address?.country_code` (which can be `undefined` for subscription-only orders without a shipping address).
5. **Cart snapshot restore drops bundle adjustments (`commerce/src/lib/cart-restore-client.ts`):** `restoreCartFromSnapshot` re-adds snapshotted items via plain `addToCart` (`createLineItem`) instead of `POST /store/carts/:id/line-item-bundles`, so `BUNDLE_<id>` adjustments are lost if a user abandons or completes subscription checkout while holding a curated bundle.
6. **Whole-currency-unit discount rounding:** Both `POST /store/carts/:id/line-item-bundles` and `medusa-server/src/modules/subscription/utils/cart-discount.ts` round discounts with `Math.round(...)` to integer major units (e.g., `8 AED × 5% = 0.40 AED` rounds to `0 AED`).
7. **200-product silent cap in Admin Bundle Builder (`medusa-server/src/api/admin/bundles/products/route.ts`):** Hardcodes `pagination: { take: 200, skip: 0 }` before filtering published products, omitting catalog items past 200 and triggering false "Product no longer exists" warnings in `src/admin/routes/bundles/page.tsx`.
8. **Pre-existing backend TypeScript errors (`medusa-server/tsc-out.txt`):** 11 `TS2305` errors importing types (`DetailWidgetProps`, `AdminOrder`, `ExecArgs`, `Logger`, `ProviderSendNotificationDTO`, etc.) from `@medusajs/framework/types`.
9. **DML vs. DB schema & snapshot drift:** `bundle.total_price` (`Migration20260206093000`, `numeric`) is missing from `src/modules/bundle/migrations/.snapshot-bundle.json`; `customer_subscription.discount_percentage` is `double precision` in Postgres vs `model.number()` in DML.
10. **Broken multi-row sort & cooldown bypass in `medusa-server/src/modules/email-verification/service.ts`:** `getLatestVerification` sorts `Date` instances via `String(date).localeCompare(...)` (alphabetical by weekday name); passing alternating valid relative `redirectUrl` paths bypasses the 60s `RESEND_COOLDOWN_SECONDS` guard.
11. **Swallowed Resend delivery errors (`medusa-server/src/modules/resend/service.ts`):** `send()` logs API errors and returns `{}` rather than throwing, preventing workflow/event retries.
12. **Month-end rollover in `addMonths` (`medusa-server/src/modules/subscription/utils/date.ts`):** Uses `Date.prototype.setMonth()`, which overflows dates like Jan 31 + 1 month → Mar 2/3.

### UI, Routing & Caching Inconsistencies
- **PDP unit price label mismatch (`commerce/src/modules/products/templates/index.tsx`):** Prints `${unitPrice} / kg`, whereas `bundle-calculations.ts` and `BundleCard` calculate `unitPrice` per `100g`.
- **Cart discount mislabeling (`commerce/src/modules/cart/templates/summary.tsx`):** Labels any `cart.discount_subtotal > 0` as `"Subscription Discount"` even when caused by a bundle or promotion discount.
- **Checkout summary formatting (`commerce/src/modules/checkout/templates/checkout-summary/index.tsx`):** Appends `/100g` to every item title (including subscription plan items) and displays raw ungrouped bundle lines; does not gate subscription discount display on `activeSubscription`.
- **Unrendered subscription status/error messages (`commerce/src/modules/account/components/subscriptions/index.tsx`):** Populates `message` state on error/redirect, never renders it in JSX; `currentActive` is copied into `useState(activeSubscription)` without syncing prop updates.
- **Login redirect quirks (`commerce/src/lib/data/customer.ts`):** `login()` unconditionally appends `?step=address` / `&step=address` to `redirectTo` (even `/`) and checks `rawRedirect.startsWith("/")` without blocking protocol-relative `"//"`.
- **Next.js 15 `params`/`searchParams` inconsistency:** `checkout/page.tsx`, `subscription-checkout/page.tsx`, `account/@login/page.tsx`, `reset-password/page.tsx`, `verify-email/page.tsx`, and `order/[id]/transfer/[token]/*` read `params`/`searchParams` synchronously instead of awaiting them (unlike other pages).
- **Missing `default.tsx` in `@login`/`@dashboard`:** Unauthenticated direct visits to `/account/orders`, `/account/profile`, `/account/addresses`, or `/account/orders/details/[id]` have no matching `@login` route.
- **Cache/revalidation mismatches (`commerce/src/lib/data/`):** `shippingOptions` tag (`listCartOptions`) is never revalidated; `customers` and `products` tags are revalidated despite `retrieveCustomer` and `listProducts` using `cache: "no-store"`; `regions.ts` `regionMap` is a process-local `Map` unaffected by `revalidateTag`.
- **Subscription checkout scrub staleness (`commerce/src/app/[countryCode]/(checkout)/subscription-checkout/page.tsx`):** Deletes stray non-subscription items inline without re-fetching `cart.items` before rendering.
- **Default region split:** `middleware.ts`, `regions.ts`, `home/page.tsx`, and E2E default to `"ae"`, whereas `checkout/page.tsx` and `subscription-checkout/page.tsx` fall back missing `params.countryCode` to `"us"`.
- **Hardcoded/placeholder storefront UI details:** PDP `ImageGallery` has a hardcoded `"Best seller"` badge and non-functional zoom button; `ProductActions` shows hardcoded 4-star `"(128 reviews)"`; `RelatedProductsCarousel` has non-functional `"View all"` buttons; `Register` still displays *"Become a Medusa Store Member"* and links to non-existent `/content/privacy-policy` & `/content/terms-of-use`; `FreeShippingPriceNudge` popup links to removed `/store` route and has `<`/`>` vs `<=`/`>=` boundary bugs; `order/components/help` links to non-existent `/contact`; `Home` `Hero` `"Set your nutrition goal"` element is a non-interactive `<div>`; `OrderCard` omits the 4th item thumbnail on 4-item orders.

### Incomplete Features, Duplicated Logic & Dead Code
- **Stubbed profile editors:** `ProfileEmail` returns `{ success: true }` without updating Medusa; `ProfilePassword` is commented out on `/account/profile` and only shows an info toast.
- **Duplicated logic:** `firstCorsOrigin` and `normalizeRedirectUrl` are duplicated verbatim in `medusa-server/src/modules/email-verification/utils.ts` and `src/subscribers/password-reset.ts`; `pickVariantPrice` is duplicated across `src/modules/bundle/utils/pricing.ts`, `src/api/admin/bundles/utils.ts`, and `src/admin/routes/bundles/page.tsx`; `SideMenu` links "Build Bundle" to `/bundles/custom` while `NavLinks`/`Footer` link to `/bundles/create`.
- **Unused / orphaned code & files:**
  - Backend: `src/modules/bundle/cart-mapper.ts` (0 bytes), `src/scripts/seed-bulk-products.ts` (0 bytes), `src/scripts/seed.ts` (commented out), `src/scripts/setup-uae-region.ts` (commented out), `src/api/{admin,store}/custom/route.ts`, `computeSubscriptionWindow` in `src/api/subscriptions/utils.ts`, `src/admin/i18n/index.ts`.
  - Storefront: `CheckoutProvider`, `DiscountCode`, `checkout-form/components/{checkout-ui,personal-information,delivery-address,payment-method}`, `cart/templates/preview.tsx`, `cart/components/cart-item-select`, `modules/categories`, `modules/collections`, `modules/store/components/{pagination,refinement-list}`, `modules/products/components/{product-tabs,product-preview/price}`, `modules/products/templates/product-info`, `modules/home/components/{vegetable-commerce,featured-products}`, `modules/home/data/vegetable-commerce.ts`, `modules/bundle/components/{bundle-catalog-popup,create-bundle-card}`, `modules/layout/components/medusa-cta`.
  - Workspace hygiene: Unused `pg`/`qs`/`webpack` deps in `commerce/package.json`; deleted tracked file `medusa-server/.yarnrc.yml` in working tree; empty stray files `AGENTS.md` and `x.column_name).join('` at repo root.

### Missing Tests
- **Backend:** Zero active unit, module, or HTTP integration tests (`integration-tests/http/health.spec.ts` is commented out). No automated tests cover bundle pricing, subscription stacked-segment math, S3 cleanup middleware, or email verification.
- **Storefront:** Only 2 Playwright E2E specs exist (`bundle-cart-consistency.spec.ts`, `bundle-pagination.spec.ts`). No unit tests or E2E coverage exist for auth/email verification, password reset, custom bundle cart submission, subscription checkout + cart snapshot/restore, checkout completion, or `/business`.

---

## 13. Known Limitations and Missing Information

### Unimplemented Functionality
- **No self-service subscription cancellation, auto-renewal, or Stripe Billing recurring charges:** Subscriptions are one-time upfront purchases (via Medusa cart checkout) that expire automatically after `ends_at`; there is no recurring charge scheduler or customer cancel endpoint (`cancelled_at` exists on `CustomerSubscription` but is only ever set to `null`).
- **No product search/catalog page outside Custom Bundle Builder:** Dedicated `/store`, `/categories`, and `/collections` routes do not exist; products are discovered only via `/bundles/create` (`/bundles/custom`), bundle item links, and PDP related products.
- **No customer reviews backend or CMS/legal pages:** Product reviews on PDP are hardcoded; `/contact`, `/content/privacy-policy`, and `/content/terms-of-use` routes do not exist.
- **No automated CI/CD workflow files:** No `.github/workflows/` pipeline exists in the repository.

### Areas That Could Not Be Verified from Source Code
- **Production hosting & deployment topology:** Comments in `migrate-local-images-to-s3.ts` mention **Railway** and `middleware.ts`/`next-sitemap.js` reference Vercel headers/env vars, but no `Dockerfile`, `railway.json`, `vercel.json`, or infrastructure-as-code files exist in the repo.
- **Live PostgreSQL schema, seeded data, and Medusa Admin settings:** Active regions, sales channels, shipping options/price rules, publishable API keys, Stripe webhook endpoint configuration, and Resend domain verification (`elvardubai.com`) cannot be verified from source code alone.
- **Redis usage scope:** `redisUrl` is passed to `projectConfig` in `medusa-config.ts`, but no explicit Redis event-bus/workflow-engine/locking modules are configured in `modules[]`; whether Redis is used beyond default Medusa fallback behavior in production is unverified.
- **External B2B image durability:** Four B2B images in `commerce/src/modules/business/data/assets.ts` load from `lh3.googleusercontent.com/aida-public/...` URLs; their permanence/ownership cannot be verified from the repo.

### Assumptions Requiring Confirmation Before Major Changes
1. **Whole-unit vs. fractional AED discount rounding:** Confirm whether rounding bundle and subscription discounts to whole integer AED (`Math.round`) is an intentional business rule or an oversight.
2. **Additive vs. compounded discount stacking:** Confirm whether a customer with a 10% subscription buying a 15% curated bundle should receive `25%` off base price (current additive behavior) or compounded `23.5%`.
3. **Cart pricing units:** Confirm whether `cart/components/item/index.tsx` and `ProductTemplate` (`unitPrice / kg`) should be aligned to `100g` pricing units. (The custom bundle minimum is settled: see 5.2.)
4. **S3 bucket ACL vs. bucket policy:** `migrate-local-images-to-s3.ts` attempts `ACL: "public-read"` with a warning fallback for Object Ownership buckets; confirm production S3 bucket policy configuration before modifying upload/cleanup code.
