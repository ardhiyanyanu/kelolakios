# KelolaKios version 1 spec

KelolaKios runs the business side of one photocopy and creative design shop: sales, design work, stock and simple finance.

Capitalised terms are defined in [GLOSSARY.md](../GLOSSARY.md). Reasons for the main decisions are in [adr/](adr/).

## Scope

- One Tenant with one Outlet. All business data belongs to a Tenant.
- One user, the Owner, with full access.
- Sign-in with Google through Clerk, by invitation only.
- All screens, receipts and exports are in Indonesian.
- Money is Indonesian rupiah. Customers pay in cash only.
- The app is an installable web app (PWA) and needs an internet connection.
- Every function works on a PC or laptop and on a phone.
- The counter works by touch and by mouse and keyboard.

## Build order

Each step is usable before the next one starts. The shop can start using the app at the counter after step 2.

### 1. Sign-in and price list

- Only an invited Google account can sign in.
- The Owner adds, changes and retires Services and Goods.
- A Service price can depend on paper size, colour or black-and-white, one or two sides, and quantity tiers. A Service uses only the options that apply to it.
- A quantity tier price applies to every unit in the line.
- Goods have a selling price.
- The Owner enters the price list by hand.

### 2. Sales, Cash Session and receipts

- The Owner opens a Cash Session by entering the opening cash.
- A Sale has one or more lines of Services or Goods, each with a quantity.
- Line prices come from the price list. The price cannot be typed by hand.
- The Owner can give a Discount as a rupiah amount, with an optional reason.
- A Sale is paid in full. The app shows the change to give back.
- A Sale keeps the prices used at the time, so later price list changes do not alter it.
- A wrong Sale is corrected by a Void with a reason, then entered again.
- Typing a quantity and a name, such as `150 fotokopi`, and pressing Enter adds a line.
- A receipt prints on a 58 mm thermal printer through the browser print dialog, from the PC. A Sale made on a phone can be printed later from the PC.
- The Owner closes the Cash Session by entering the counted cash. The app shows the difference from the expected amount.

### 3. Stock

- The app tracks quantities of Goods and of Material such as paper. Toner is recorded only as an Expense.
- Each Service option states the Material it uses, for example one A4 sheet.
- A Sale reduces stock of the Goods sold and the Material used. A Void puts it back.
- Receiving purchased stock raises the quantity and records the amount paid as an Expense on that day.
- The Owner corrects stock with an adjustment and a reason, for example for spoiled sheets.
- Each item has a low-stock level, and the app warns when stock reaches it.
- The Owner enters starting stock by hand.

### 4. Design Jobs

- A Design Job has a customer name, phone number, agreed price, due date and an optional link to the design files. The files stay outside the app.
- The Owner sets the price for each job and moves its status by hand: Ordered, Designing, Waiting for Approval, Production, Ready for Pickup, Completed, or Cancelled.
- A Down Payment of at least 50% is required before a job leaves Ordered. The Owner can change the percentage.
- A job must be paid in full before it is Completed.
- Cancelling a job keeps the Down Payment.
- Each Payment is added to the open Cash Session and can have a receipt.

### 5. Expenses and reports

- The Owner records an Expense with an amount and a description.
- Profit and loss for a date range: Payments received minus Expenses paid. A stock purchase counts in full on the day it is paid.
- Daily sales and cash differences.
- Unfinished Design Jobs.
- Stock on hand with low-stock warnings.
- Reports are shown on screen and can be exported to Excel.

## Prepared for offline sales

Version 1 does not record anything offline. It must allow offline cash Sales to be added later without a rewrite:

- The device creates each record's ID.
- Sending the same record twice creates it once.

## Hosting

The web app, API and PostgreSQL database run on Railway (Hobby plan), in the Singapore region.

- Database backups are scheduled during setup, because Hobby databases have no schedule by default.
- A restore is tested before the shop relies on the app.
- The database is a single server with no automatic failover.

## Not in version 1

Offline use, pay-later, non-cash payments, more than one Outlet, a cashier role, a screen to manage Tenants, subscriptions or public sign-up, file uploads, one-click printing, spreadsheet import, double-entry accounting and cost of goods sold.

## Open questions

These are not decided. Each has a proposed answer. Settle a question before building the step it affects, then move the answer into the sections above.

| # | Step | Question | Proposed answer |
|---|---|---|---|
| 3 | 2 | Can a Sale be recorded with no open Cash Session? | No |
| 4 | 2 | How is cash recorded when the Owner adds or takes money that is not a Sale or Expense? | A cash-in or cash-out entry in the Cash Session, left out of profit and loss |
| 5 | 2 | What happens on a Void after the Cash Session is closed? | The closed session stays as it is. The refund and its effect on profit and loss are recorded on the day of the Void |
| 6 | 2 | Which time zone defines a day? | WIB (Asia/Jakarta) |
| 7 | 3 | Are Expenses, including stock purchases, always paid from the cash drawer? | No. Each Expense states whether it came from the drawer |
| 8 | 3 | Can a Sale take stock below zero? | Yes, with a warning |
| 9 | 4 | What if a customer cancels after paying more than the Down Payment? | Refund the amount above the Down Payment |
| 10 | 4 | Do materials used by a Design Job reduce stock? | Yes, through a manual stock adjustment |
| 11 | 4, 5 | How is a wrongly entered Design Job Payment or Expense corrected? | By a Void, the same as a Sale |
| 12 | 5 | Are Expenses grouped by category in profit and loss? | Yes, with categories the Owner can edit |
| 13 | 2 | What shop details are printed on a receipt? | Shop name, address and phone number, which the Owner can edit |
| 14 | 2 | How are Sales numbered on receipts? | The date plus a daily running number, given by the server |
| 15 | 2 | What if the previous day's Cash Session was not closed? | It must be closed before a new one opens |
| 16 | 4 | Can a Design Job's price change after the Down Payment? | Yes. The payment rules use the new price |
| 17 | 4 | Can a Design Job move back to an earlier status, for example for a revision? | Yes, any time before Completed or Cancelled |
