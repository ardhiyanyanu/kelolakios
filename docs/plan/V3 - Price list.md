# V3 - Price list

**Goal:** the Owner keeps all prices in the app. Spec: step 1.

**You need:**
- your current price list;
- five real price examples with their totals, such as "150 sheets, A4, black-and-white, two sides".

## Step 3.1: Price calculation

- Write the calculation in `packages/shared`: options and quantity in, unit price and total out, in whole rupiah.
- Turn your five examples into automated tests, plus tests at each tier boundary.

**Deliverable:** tested price calculation.

**Check:**
1. Read the test names and numbers. They match your examples, for quantities just below, at and above a tier.
2. Run `pnpm test`. They pass.

## Step 3.2: Goods

- Create the `stock` module with Goods items only. Quantities come in V7.
- Create the `price-list` module with the selling price of each item.
- Add screens to add, change and retire Goods.

**Deliverable:** a Goods screen.

**Check:**
1. Add three real items, change one price and retire one item.
2. Reload. The changes are still there, and the retired item is marked and not offered for sale.
3. Try to save an empty name and a negative price. Both are refused.

## Step 3.3: Services

- Add Services with the options that apply: paper size, colour, sides and quantity tiers.
- Add a price preview: choose a Service, options and quantity, and see the price.

**Deliverable:** a Service screen with a price preview.

**Check:**
1. Enter photocopying with its options and tiers, and one Service with no options, such as binding.
2. Enter your five examples in the preview. Each total matches.
3. Change a tier price. The preview follows.

## Done when

The whole price list is entered on your computer and the five examples are correct.
