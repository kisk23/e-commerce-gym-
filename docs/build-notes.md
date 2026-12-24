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
