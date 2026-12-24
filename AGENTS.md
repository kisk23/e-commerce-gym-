# Elvar: rules for AI agents

Fresh produce e-commerce for the UAE (region `ae`, currency `AED`): a B2C fitness-goal storefront and a B2B landing page.

## Layout
- `medusa-server/`: Medusa v2.13.1, PostgreSQL, Redis, Stripe, Resend, S3. Use **npm**. Port 9000.
- `commerce/`: Next.js 15 App Router, React 19, Tailwind. Use **Yarn 4**. Port 8000.
- There is no root `package.json`.

## Commands
- Backend: `npm run dev`, `npm run build`, `npm run migrate`, `npm run test:unit`
- Storefront: `yarn dev`, `yarn build`, `yarn lint`, `yarn test:e2e`
- `yarn build` ignores TypeScript and ESLint errors, so a passing build proves little. Also run `yarn tsc --noEmit`.

## Domain rules (do not break)
- Prices are per 100g, in AED.
- The backend stores all quantities in 100g units and calculates nutrition as units × per-100g values. Accept any whole number of units ≥ 1. No server-side minimum weight.
- The storefront enforces the 500g minimum (5 units) per custom bundle item, in the builder, the bundle context and the product page.
- Cart `quantity` counts 100g units.
- Product pages add to a bundle, not directly to the cart.
- Bundles go in through `POST /store/carts/:id/line-item-bundles`. Do not change that route; it is correct by design.
- Bundle and subscription discounts add together; neither compounds. Each rounds to a whole AED.
- Keep existing line item metadata keys and the `BUNDLE_<id>` and `SUBSCRIPTION_PLAN_DISCOUNT` codes.
- Unverified customers must not stay signed in. Customers with no verification record count as verified.
- Subscription checkout saves and clears the cart, then restores it.
- Dates of birth and phone numbers are personal data. Never log them.

## Planned feature
Follow `docs/spec.md` (or `spec.md` at the root if `docs/` doesn't have it yet).

## How to work
- Read the relevant files before changing them. If the code disagrees with this file, say so.
- For anything beyond a small fix, propose a plan and wait for approval, unless the task is an approved phase in `docs/spec.md`.
- One task at a time, in small changes. No unrelated refactoring.
- Ask before adding dependencies or changing payment, auth or pricing logic.
- Write migrations but never run them against anything other than a local development database.
- Never print or commit secrets. Use Stripe test keys only.
- Commit once per finished phase. Do not push or delete branches.
- Finish by listing the files changed, what you ran and what you did not test.