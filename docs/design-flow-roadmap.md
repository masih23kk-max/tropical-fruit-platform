# Fruit Arrangement Design Flow

This document tracks the intended customer-facing design wizard. Each store must provide its own enabled stages and catalog data; hard-coded demo values are only for preview.

## Eight stages

1. **Container** — select container style and dimensions. Show the selected size in the preview.
2. **Base fruits** — select enabled fruits with quantity/weight and unit prices.
3. **Main fruits** — add the store-enabled premium or focal fruits.
4. **Decorative fruits** — select decorative fruit choices.
5. **Cutting style** — choose available cut/preparation styles; reflect service costs.
6. **Arrangement** — choose an arrangement pattern/style.
7. **Extras** — store-configured decorations, packaging, add-ons, and services.
8. **Review** — final preview, itemized price, pickup/delivery selection, schedule, and order confirmation.

## Pricing rules

- The fixed bottom/side summary updates immediately whenever a selection, quantity, unit, or option changes.
- Calculate each line from the catalog price returned by the store API; do not trust browser-submitted prices or totals.
- Itemize container, fruits, cutting/preparation, arrangement, decorations, extras, discounts, and delivery fees.
- Use the store's configured currency and locale. Current Persian demo prices are illustrative only.
- Persist the finalized selection as an order snapshot so catalog changes do not rewrite historical orders.

## Interaction and accessibility

- Customers can navigate backward without losing choices.
- Every stage validates required selections before advancing.
- Controls must have Persian labels and accessible names; quantity controls cannot go below zero.
- Preview should visually update as the container size and selected contents change.
- Store managers can enable/disable each stage and catalog option from their store settings.

## Current implementation note

The existing `app/design/page.tsx` demo currently activates the container and base-fruit steps only. The later stages and final order submission are not implemented yet. This file is a product specification, not a claim that those stages are live.
