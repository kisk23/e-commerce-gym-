# Build notes

## Custom bundle minimum: closed, by design

- **Storefront** enforces the 500g minimum per custom item (builder, bundle context, product page).
- **Backend** stores quantities in 100g units and accepts any whole number of units >= 1. It does not enforce 500g.
- Nutrition is calculated as units x 100g.
- `medusa-server/src/api/store/carts/[id]/line-item-bundles/route.ts` is intentionally unchanged. Not a bug.
