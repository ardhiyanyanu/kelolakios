# V7 - Stock

**Goal:** stock follows what is sold, used and bought. Spec: step 3.

**Decide before starting:** open questions 7, 8 and 11.

**You need:** a count of your Goods and Material on the day this goes live.

## Step 7.1: Quantities and starting stock

- Add Material items and quantities to the `stock` module, keeping every movement.
- Add a screen to enter starting stock.

**Deliverable:** a stock screen.

**Check:**
1. Enter starting quantities for three Goods and one Material. They appear with their history.

## Step 7.2: Material used by Services

- Let each Service option state the Material it uses.

**Deliverable:** Material settings on the Service screen.

**Check:**
1. Set A4 one-sided and two-sided copies to use one sheet each. Set one Service to use none.

## Step 7.3: Sales reduce stock

- A Sale reduces Goods and Material in the same transaction. A Void puts them back.

**Deliverable:** stock that follows Sales.

**Check:**
1. Sell 100 two-sided A4 copies and two pens. A4 falls by 100 sheets and pens by two.
2. Void the Sale. Both return.
3. Sell more than is in stock. The result matches the answer to question 8.

## Step 7.4: Receive purchases

- Create the `expenses` module with what a purchase needs.
- Receiving stock raises the quantity and records an Expense, following questions 7 and 11.

**Deliverable:** a purchase screen.

**Check:**
1. Receive 500 sheets for Rp30.000. Stock rises by 500 and an Expense of Rp30.000 appears.
2. Record it as paid from the drawer. The result matches the answer to question 7.
3. Correct a wrong purchase. Stock and Expense are both reversed.

## Step 7.5: Adjustments

- Add an adjustment with a required reason.

**Deliverable:** stock corrections.

**Check:**
1. Remove 10 spoiled sheets with a reason. The history shows who, when and why.

## Step 7.6: Low stock

- Give each item a low-stock level and warn when stock reaches it.

**Deliverable:** low-stock warnings.

**Check:**
1. Sell an item down to its level. The warning appears. Receive more, and it goes away.

## Done when

After one real day, a hand count of three items matches the app.
