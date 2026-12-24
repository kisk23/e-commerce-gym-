# Build notes

## Custom bundle minimum: closed, by design

- **Storefront** enforces the 500g minimum per custom item (builder, bundle context, product page).
- **Backend** stores quantities in 100g units and accepts any whole number of units >= 1. It does not enforce 500g.
- Nutrition is calculated as units x 100g.
- `medusa-server/src/api/store/carts/[id]/line-item-bundles/route.ts` is intentionally unchanged. Not a bug.

## Phase 0: close consent gap (42e9f2a)

Note: Phase 1 was already committed before this session (a703c2a).

**Files**
- New: `medusa-server/src/api/utils/protected-customer-metadata.ts`, `medusa-server/src/api/store/customers/me/date-of-birth/route.ts`
- Changed: `middlewares.ts`, `jest.config.js` (TSX support), `integration-tests/setup.js`
- Changed: `subscription-plan/route.ts` and `order-placed-subscription.ts` now send only the metadata keys they change, so they cannot restore a withdrawn date of birth. Stored result is otherwise the same.
- Tests: `integration-tests/http/date-of-birth.spec.ts`, `helpers.ts`

**Commands**
- `TEST_TYPE=integration:http NODE_OPTIONS=--experimental-vm-modules npx jest --runInBand date-of-birth` (Git Bash): 5 passed
- `npx tsc --noEmit`: no errors

**Not tested**: the admin customer routes are deliberately not blocked (the rule covers signed-in customers).

**Decisions**
- The dedicated route is `POST` and `DELETE /store/customers/me/date-of-birth`.
- Integration tests create throwaway databases on the local Postgres and override Resend, S3 and Stripe settings with placeholders.

## Phase 2: subscription backend API (24dec9f)

**Files**
- `medusa-server/src/weekly-subscriptions/`: pricing a checkout, creating the subscription, delivery updates
- `medusa-server/src/modules/weekly-subscription/`: `weekly_checkout` table, new columns and statuses, `Migration20261224120000`, pricing, schedule and plan validation
- Routes: `/store/subscriptions`, `/store/weekly-plans`, `/admin/weekly-plans`, `/admin/weekly-subscriptions`, `/admin/weekly-deliveries`
- Subscriber `order-placed-weekly-subscription.ts`, email template `delivery-status.tsx`, `.env.template`
- Changed existing behaviour: Resend throws on failure; signup and monthly activation catch it; monthly purchases are behind `SUBSCRIPTIONS_LEGACY_ENABLED`; monthly discounts skip custom-priced lines with no variant; the monthly activation ignores weekly orders

**Commands**
- `npx tsc --noEmit`: no errors
- `TEST_TYPE=unit npx jest`: 40 passed
- `TEST_TYPE=integration:http npx jest weekly`: 10 passed (throwaway local database, `pp_system_default` payment)

**Not tested**: real Stripe payment, real Resend delivery, migrating a database that already has Phase 1 applied by hand (tests apply both migrations in order).

**Decisions (please approve or change)**
- Approved by you: subscription is created after payment; delivery fee from `WEEKLY_DELIVERY_FEE_AED`; added `out_for_delivery` and `missed`.
- `POST /store/subscriptions` returns `cart_id` and the price breakdown. It uses its own cart, so the shopping cart is untouched.
- The plan's `price` field is not part of the total: your formula does not include it.
- Each discount is taken from the original amount (all weeks), then rounded to whole AED.
- The final total is treated as tax-inclusive.
- First delivery: the chosen weekday, at least `WEEKLY_DELIVERY_LEAD_DAYS` (default 2) after payment, UAE time.
- Add-ons are recorded for packing and are not charged. Skipping a week does not refund it.
- A monthly plan already sitting in an unpaid cart can still be paid.
- If activation fails after payment, nothing retries it automatically (local event bus).

## Stripe test-card investigation (Step 2)

Command run against local e2e backend (`:9000`, `elvar_e2e_tmp`) and storefront (`:8000`):
- `E2E_STRIPE=true E2E_SEEDED=true npx playwright test weekly-subscription -g "Stripe test card" --repeat-each=5 --workers=1` -> **5/5 failed** (timeout waiting for `weekly-order-complete` after `pay.click()`).

### Evidence across all 5 failing runs

All 5 runs hit the same idempotent open checkout cart `cart_01MAMBVZYGJ6A48KKPVDZCG5YQ` (and a separate fresh-cart probe on `cart_01MAMD7253Y3MD9DEG0BVBZS37` reproduced identically):

- **(a) Browser console errors/warnings (per run, 0 console errors in every run):**
  - Run 1 (`16:04:07.982Z`–`16:04:09.561Z`), Run 2 (`16:05:19.911Z`–`16:05:21.604Z`), Run 3 (`16:06:32.210Z`–`16:06:33.787Z`), Run 4 (`16:07:44.112Z`–`16:07:45.738Z`), Run 5 (`16:08:56.078Z`–`16:08:57.721Z`) all logged the exact same 17 warnings and 0 errors:
    - Next.js dev warnings (`searchParams.redirect` sync access on `/account`, `next/image` aspect/sizes/LCP warnings).
    - Stripe.js warnings: HTTP test mode, older Elements API notice, Apple/Google Pay HTTPS notice, `[Stripe.js] The following payment method types are not activated: - link (They will be displayed in test mode, but hidden in live mode)`, and unverified domain for `apple_pay`.
- **(b) Relevant payment/Stripe requests and status codes:**
  - Every run made:
    - `GET /ae/subscribe/payment?cart=cart_01MAMBVZYGJ6A48KKPVDZCG5YQ&step=payment&_rsc=m7gu3` -> `200`
    - `GET https://api.stripe.com/v1/elements/sessions?...&type=payment_intent` -> `200`
    - `GET https://merchant-ui-api.stripe.com/link/get-cookie?...` -> `200`
  - On a fresh cart (`cart_01MAMD7253Y3MD9DEG0BVBZS37`), clicking the card radio triggered one `POST /ae/subscribe/payment?... [Next-Action]` (`initiatePaymentSession`) -> `200`, creating a single session.
  - Across **all 5 failing runs**, after `pay.click()` there were **zero** requests to `api.stripe.com/v1/payment_intents/*/confirm`, **zero** calls to `/store/carts/*/complete`, and **zero** additional `/store/payment-collections` or `/payment-sessions` requests.
- **(c) Stripe PaymentIntent status (queried via Stripe test API):**
  - `pi_3UqEGU0ozaYMbUsJ1IjPTh7Z` (5-repeat cart): `status: "requires_payment_method"`, `amount: 21300`, `currency: "aed"`, `capture_method: "automatic"`, `last_payment_error: null`.
  - `pi_3UqEdG0ozaYMbUsJ0kKkQuGX` (fresh cart probe): `status: "requires_payment_method"`, `last_payment_error: null`.
- **(d) Was the cart's payment session replaced between clicks?**
  - **No.** In `elvar_e2e_tmp`, `cart_01MAMBVZYGJ6A48KKPVDZCG5YQ` had a single session `payses_01MAMBW0V89X2YAT12HEEQCZA7` (`created_at: 2026-12-24T15:49:14.729Z`, `deleted_at: null`) before the radio click, after the radio click, before `pay.click()`, and after `pay.click()`. On the fresh cart (`cart_01MAMD7253Y3MD9DEG0BVBZS37`), a single session `payses_01MAMD72XK2PAH0HEE43CEAYTZ` was created on radio click and never replaced.

### Root cause (proven with evidence)

Hypotheses 1–3 were all disproven by direct instrumentation:
1. Session replacement: disproven — only one `payment_session` existed and was never replaced.
2. `cardComplete === false`: disproven — before `pay.click()`, `[data-testid="submit-payment-button"]` had `disabled: false` and `StripeImmediateOrderButton.handlePayment` attached.
3. `router.refresh()` race: disproven — `router.refresh()` is only in `handleSubmit`, which is not rendered when `shouldUseStripeImmediateOrderButton` is true, and no RSC refresh occurred after card entry.

**Actual cause:** On `/subscribe/payment`, Stripe's `PaymentElement` renders the unactivated test-mode Stripe Link block ("Save my information for faster checkout"), expanding the cross-origin Stripe iframe (`iframe[title="Secure payment input frame"]`) to `654.5px` tall (`top: 513.4 .. bottom: 1167.9` at `scrollY: 113`) and pushing `"Pay and place order"` off-screen (`top: 1306.9` in a `720px` viewport). When `pay.click()` runs while the button is below the fold, Playwright scrolls the page (`scrollY: 113 -> 826`, placing the button at `(640, 615.9)` — coordinates occupied by the cross-origin Stripe OOPIF one frame earlier) and immediately dispatches the click. Chromium routes that click into the cross-origin Stripe OOPIF before its scrolled hit-test region updates: `document` receives **0** `pointerdown`/`mousedown`/`mouseup`/`click` events (`activeElement` remains `IFRAME[Secure payment input frame]`), so `handlePayment()` never executes. When the button is already scrolled into view before clicking (or clicked once already in view), the click hits the button, `stripe.confirmPayment()` succeeds, and the order completes immediately (`status: "authorized"`, `weekly_checkout.status: "completed"`).

## Step 1 & Phase 3 commit (13d44a9)

- **Clean up:** Restored `commerce/src/modules/checkout/components/payment/index.tsx` from git (`0` `DBG` matches) and removed temporary `DBG` / `ERRTEXT` / `BTN` debug lines from `commerce/e2e/weekly-subscription.spec.ts`.
- **Committed (`13d44a9`):** `phase 3: weekly subscription storefront and e2e setup` — 32 files (storefront `/subscribe`, `/subscribe/payment`, `/account/subscriptions`, date-of-birth consent UI, phone validation, 500g custom-bundle enforcement, `commerce/e2e/storefront-rules.spec.ts`, `medusa-server/src/scripts/seed-e2e.ts`).
- **Commands:** `yarn tsc --noEmit` in `commerce/` reported 0 errors in Phase 3 / checkout files (pre-existing errors remain in unrelated `business/`, `cart/item`, `common/`, `country-select`, `shipping/` files).

## Step 3: Fix weekly subscription Stripe payment (e51468c)

- **Commit:** `e51468c` (`fix: weekly subscription Stripe payment`)
- **Files changed:**
  - `commerce/src/modules/checkout/components/payment-container/index.tsx`: added optional `wallets` prop to `StripeCardContainer` (unused on one-time checkout).
  - `commerce/src/modules/checkout/components/payment/index.tsx`: passed `wallets={{ link: "never" }}` only when `mode === "subscription"`, and scrolled `StripeImmediateOrderButton` into view (`scrollIntoView({ block: "nearest" })`) once `disabled` flips false (`cardComplete === true`). One-time checkout (`mode === "default"`) is unchanged.
  - `commerce/e2e/weekly-subscription.spec.ts`: unskipped the Stripe test-card spec after 5/5 passes.
- **Commands & results:**
  - `E2E_STRIPE=true E2E_SEEDED=true npx playwright test weekly-subscription -g "Stripe test card" --repeat-each=5 --workers=1` -> **5 passed (1.1m)** (16.7s, 10.8s, 11.4s, 10.1s, 10.1s).
  - After resetting leftover test-mutated rows in throwaway `elvar_e2e_tmp` (`nophone@e2e.test` phone + prior weekly test records): `E2E_SEEDED=true npx playwright test weekly-subscription storefront-rules --workers=1` -> **13 passed (48.0s)** (including both `one-time checkout still completes` and unskipped `pays for a weekly subscription with a Stripe test card`).
- **Not tested:** Live Stripe keys / 3DS redirect challenges / real Resend email delivery.

## Step 4: Phase 4 Admin UI (eea9371)

- **Commit:** `eea9371` (`phase 4: admin weekly subscriptions`)
- **Files changed:**
  - `medusa-server/src/admin/routes/subscriptions/page.tsx`: replaced legacy monthly UI with weekly plans CRUD (`/admin/weekly-plans`, `/admin/weekly-plans/:id`), subscribers table (`/admin/weekly-subscriptions` — plan, bundle, delivery day, weeks left, customer phone; never date of birth), and this week's deliveries (`/admin/weekly-deliveries`, `/admin/weekly-deliveries/:id`) with status buttons (`preparing`, `out_for_delivery`, `delivered`, `missed`, `cancelled`), bundle/add-on view, skip toggle, and week navigation.
- **Commands & results:**
  - `npx tsc --noEmit` (in `medusa-server/`): passed (exit 0).
  - `npx tsc -p src/admin/tsconfig.json --noEmit` (in `medusa-server/`): passed (exit 0).
- **Not tested:** Interactive browser test inside the Medusa Admin `/app/subscriptions` dashboard (no admin Playwright spec exists; backend admin API endpoints are covered by `integration-tests/http/weekly-subscription.spec.ts`).

## Step 5: Cross-platform test scripts (328e38e)

- **Commit:** `328e38e` (`fix: cross-platform test scripts`)
- **Files changed:**
  - `medusa-server/scripts/run-tests.js`: zero-dependency Node runner setting `TEST_TYPE` and `NODE_OPTIONS=--experimental-vm-modules` and spawning Jest directly.
  - `medusa-server/package.json`: updated `test:unit`, `test:integration:http`, and `test:integration:modules` to use `node scripts/run-tests.js`.
- **Commands & results:**
  - PowerShell `npm run test:unit`: **3 suites, 40 passed** (exit 0).
  - PowerShell `npm run test:integration:http -- --listTests`: listed all 3 HTTP specs (exit 0).
  - PowerShell `npm run test:integration:modules -- --listTests`: listed module test files (exit 0).
  - Git Bash (`C:\Program Files\Git\bin\bash.exe`) `npm run test:unit && npm run test:integration:http -- --listTests`: **3 suites, 40 passed** + listed all 3 HTTP specs (exit 0).
  - `npx tsc --noEmit` (in `medusa-server/`): passed (exit 0).
- **Not tested:** Running the full `npm run test:integration:http` suite again in Step 5 (verified `--listTests` wiring in both shells; full integration suite was verified in Phase 0/2).

## Open decisions (needs product / client confirmation)

- **Arabic text:** Confirm whether the storefront weekly subscription flow (`/subscribe`, `/subscribe/payment`, `/account/subscriptions`), delivery status emails (`delivery-status.tsx`), and consent copy require Arabic translations (`ar`) before launch.
- **Consent wording:** Confirm exact legal/privacy wording for the optional date-of-birth consent checkbox (UAE PDPL compliance) on signup and account profile.
- **Delivery fee:** Confirm the production value for `WEEKLY_DELIVERY_FEE_AED` (currently `15` in integration/e2e fixtures) and whether it varies by emirate or stays flat across the UAE.
- **Cut-off time:** Confirm `WEEKLY_DELIVERY_LEAD_DAYS` (default `2` days UAE time) and whether a specific daily cut-off hour (e.g. 6 PM GST) is needed for first delivery / skipping / add-ons.

## Closed decisions

- **Refunds and cancellations:** Handled via support email (`info@elvardubai.com`). Customers must email support to cancel or request a refund; no self-serve cancellation or automated prorated refund flow is required.
  - Added storefront support-email notice (`mailto:info@elvardubai.com` with subscription ID in subject) under active subscriptions in `commerce/src/app/[countryCode]/(main)/account/@dashboard/subscriptions/page.tsx`.
  - Added admin cancellation endpoint `POST /admin/weekly-subscriptions/:id` (`{ status: "cancelled" }`) backed by `cancelWeeklySubscription` (cancels remaining open deliveries while preserving past delivered/missed/skipped weeks) and an Admin UI "Cancel subscription" button in `medusa-server/src/admin/routes/subscriptions/page.tsx`.
  - Verified: `npx tsc --noEmit` (0 errors), `npx tsc -p src/admin/tsconfig.json --noEmit` (0 errors), `npm run test:unit` (40 passed), `npm run test:integration:http -- weekly-subscription` (11 passed), `E2E_SEEDED=true npx playwright test weekly-subscription storefront-rules --workers=1` (13 passed).
