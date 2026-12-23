# V9 - Expenses and reports

**Goal:** the Owner sees profit and loss and the state of the shop. Spec: step 5.

**Decide before starting:** open question 12.

**You need:** one past week for which you know the income and spending.

## Step 9.1: Expenses

- Add a screen for Expenses that are not stock purchases, with categories as decided in question 12.

**Deliverable:** an Expense screen.

**Check:**
1. Record electricity and a toner purchase. Both appear with date and amount.
2. Correct one. The list and expected cash are right afterwards.

## Step 9.2: Profit and loss

- Create the `reports` module, which reads through other modules' services.
- Show Payments received minus Expenses for a date range.

**Deliverable:** a profit and loss screen.

**Check:**
1. Choose a day with Sales, a Down Payment, a Void and an Expense. Add them by hand. The report matches.
2. Choose a week. It equals the sum of its days.

## Step 9.3: Other reports

- Add daily sales with cash differences, unfinished Design Jobs, and stock on hand with low-stock warnings.

**Deliverable:** three report screens.

**Check:**
1. Each figure matches the screen it comes from.

## Step 9.4: Excel export

- Export each report to Excel, in Indonesian.

**Deliverable:** downloadable files.

**Check:**
1. Open each file in your spreadsheet program. Totals match the screen and amounts can be summed as numbers.

## Step 9.5: Version 1 walkthrough

- Go through every requirement in the spec and record pass or fail in the pull request.

**Deliverable:** a completed walkthrough.

**Check:**
1. You try each requirement yourself. Any failure is fixed or written down as later work.
2. Compare the report for your chosen week with your own figures.

## Done when

Every requirement in the spec passes or is written down as later work.
