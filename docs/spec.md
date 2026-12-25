# KelolaKios spec

KelolaKios runs the business side of one photocopy and creative design shop: sales, design work, stock and simple finance.

Capitalised terms are defined in [GLOSSARY.md](../GLOSSARY.md). Reasons for the main decisions are in [adr/](adr/).

## Scope

- Several Tenants, each with one Outlet. All business data belongs to a Tenant, and no Tenant sees the data of another.
- Each Tenant has its own web address. One Tenant is a sandbox, for practice and demos.
- Users have the role Owner or Kasir, and sign in with a username and password.
- All screens, receipts and exports are in Indonesian.
- Money is Indonesian rupiah. Customers pay in cash only.
- The app is an installable web app (PWA) and needs an internet connection.
- Every function works on a PC or laptop and on a phone.
- The counter works by touch and by mouse and keyboard.

## Build order

Each step is usable before the next one starts. The shop can start using the app at the counter after step 2. Steps 1 to 5 are version 1.

### 1. Sign-in and price list

- The address decides the Tenant. A user can sign in only at an address of their own Tenant.
- A username is unique within its Tenant and is never used again. It has 3 to 30 characters: lower-case letters, digits, `.`, `-` and `_`.
- A password has at least 8 characters.
- 5 wrong passwords in a row lock the username for 15 minutes.
- A device stays signed in while it is used at least every 30 days. After 400 days, the longest that browsers keep a cookie, the user signs in again.
- The Owner adds users, changes their role, resets their password, and deactivates and reactivates them. A user is never deleted.
- A new or reset password is temporary. The user must change it at the next sign-in.
- Deactivating a user, resetting a password or changing a role signs that user out everywhere.
- The last active Owner cannot be deactivated or given another role.
- Scripts create a Tenant and reset an Owner's password.
- Each Sale, Void, Cash Session opening and closing, Cash Entry, Payment, Refund, Expense and Stock Movement shows the username of who made it.
- The Owner adds, changes and retires Services and Goods.
- Goods and Services that are retired stay in the list, marked, and can be sold again later.
- A Service price can depend on paper size, colour or black-and-white, one or two sides, and quantity tiers. A Service uses only the options that apply to it.
- A quantity tier price applies to every unit in the line.
- Goods have a selling price.
- The Owner enters the price list by hand.

### 2. Sales, Cash Session and receipts

- The Owner opens a Cash Session by entering the opening cash.
- Only one Cash Session is open at a time. Yesterday's session must be closed before a new one opens.
- A Sale needs an open Cash Session.
- Cash that is added or taken for another reason is a cash-in or cash-out entry in the Cash Session. It is left out of profit and loss.
- A day begins and ends in WIB (Asia/Jakarta).
- A Sale has one or more lines of Services or Goods, each with a quantity.
- Line prices come from the price list. The price cannot be typed by hand.
- The Owner can give a Discount as a rupiah amount, with an optional reason.
- A Sale is paid in full. The app shows the change to give back.
- A Sale keeps the prices used at the time, so later price list changes do not alter it.
- A wrong Sale is corrected by a Void with a reason, then entered again.
- The refund of a Void leaves the Cash Session that is open at that moment, and counts on the day of the Void. A closed session never changes.
- Sales are numbered with the date and a daily running number given by the server, such as `20261224-001`.
- Typing a quantity and a name, such as `150 fotokopi`, and pressing Enter adds a line.
- A receipt shows the shop name, address and phone number, which the Owner can edit.
- A receipt prints on a 58 mm thermal printer through the browser print dialog, from the PC. A Sale made on a phone can be printed later from the PC.
- The Owner closes the Cash Session by entering the counted cash. The app shows the difference from the expected amount.

### 3. Stock

- The app tracks quantities of Goods and of Material such as paper. Toner is recorded only as an Expense.
- Each Service option states the Material it uses, for example one A4 sheet.
- A Sale reduces stock of the Goods sold and the Material used. A Void puts it back.
- A Sale may take stock below zero. The app warns, but does not refuse the Sale.
- Receiving purchased stock raises the quantity and records the amount paid as an Expense on that day. Each line has its own amount, and the total is their sum. A Void reverses both.
- The Owner corrects stock with an adjustment and a reason, for example for spoiled sheets or for Material used by a Design Job.
- Each item has a low-stock level, and the app warns when stock reaches it.
- The Owner enters starting stock by hand, once for each item. Until then the app gives no stock warnings for it.

### 4. Design Jobs

- A Design Job has a customer name, phone number, agreed price, due date and an optional link to the design files. The files stay outside the app.
- The Owner sets the price for each job and moves its status by hand: Ordered, Designing, Waiting for Approval, Production, Ready for Pickup, Completed, or Cancelled.
- A Down Payment of at least 50% is required before a job leaves Ordered. The Owner can change the percentage for new jobs.
- A job can move back to an earlier status, for example for a revision, any time before Completed or Cancelled.
- The price can change after the Down Payment, but not below what is already paid. The payment rules then use the new price.
- A job must be paid in full before it is Completed.
- Cancelling a job keeps the Down Payment. What was paid above it is refunded from the open Cash Session. If less than the Down Payment was paid, all of it is kept.
- Each Payment is added to the open Cash Session and can have a receipt.
- A wrong Payment is corrected by a Void with a reason, through the open Cash Session. A Completed job then returns to Ready for Pickup.

### 5. Expenses and reports

- The Owner records an Expense with a category, an amount and a description.
- Each Expense, including a stock purchase, states whether it was paid from the cash drawer. Only those lower the expected cash, and they need an open Cash Session.
- A wrong Expense is corrected by a Void with a reason. Drawer money returns through the Cash Session that is open at that moment, and the Void counts on the day it is made.
- The Owner can add, rename and retire Expense categories. The category for stock purchases cannot be retired.
- Profit and loss for a date range: Payments received minus Expenses paid. A stock purchase counts in full on the day it is paid. Expenses are grouped by category.
- Daily sales and cash differences.
- Unfinished Design Jobs.
- Stock on hand with low-stock warnings.
- Reports are shown on screen and can be exported to Excel.

### 6. Machines

Machines and Counters:

- A Machine has a name, a usual Material, and either two Counters (black-and-white and colour) or one for the total. Its Counters cannot change after it is added. It is retired, never deleted.
- A Meter Reading is entered weekly and on the last day of the month.
- A reading lower than the one before is refused, unless it is marked as a Counter reset. No Waste is calculated up to a reset reading.
- A wrong reading is corrected by a Void with a reason. That also undoes a stock change confirmed from it or from the reading after it.

Which Machine did the work:

- Each Service option names at most one Machine, its Counter, and the Clicks that one unit takes. The cashier chooses nothing extra.
- A Sale keeps the Machine, Counter and Clicks used at the time. Sales from before this step have no Machine.
- The whole price of a line counts for its Machine, also for a bundle such as print and bind. A Discount is shared across the lines by price.
- Goods and manual work have no Machine.
- A Design Job can list the Clicks it used on each Machine, in any status. The entry is optional, does not change stock, counts at the time it is entered, and is corrected by a Void.

Waste:

- Misprints and test pages are not recorded one by one.
- Waste is the Clicks between two readings, minus the Clicks of Sales, minus the Clicks of Design Jobs. A voided Sale does not count as sold, so its Clicks are Waste.
- Waste can be negative, when more was recorded than the Machine counted. The app then says to check the readings and the Clicks of the Services.
- After a reading, the app suggests the wasted sheets of the usual Material, one sheet for each wasted Click. The Owner changes or confirms the number. Stock changes only on confirmation, and confirming again replaces the first number.

Machine report:

- For each Machine, for one month and for the 3 months that end with it: revenue, paper sold, paper wasted, Expenses of the Machine, and the result.
- The cost of a sheet comes from the latest purchase on or before the day it was used. Purchases from before lines had amounts give no cost.
- Paper with no known cost is shown as unknown, never as zero, and the result is then unknown too.
- An Expense can name one Machine, and counts in full in its month. Electricity, staff and shop rent are not split between Machines.
- Waste belongs to the month of the later reading. The report shows it in Clicks and as a share of all Clicks.
- Design Job money is not Machine revenue, because one price covers design and printing. The report shows the Clicks of Design Jobs beside the result.
- Voided records are left out.
- The profit and loss does not change: purchases still count when paid.

### 7. Categories

- The Owner adds, renames and retires Categories. Each has a name, a colour and an icon, both from a fixed set.
- A Service or Goods item has at most one Category. Without one, or with a retired one, it appears as Lainnya.
- A Tenant starts with Fotokopi, Cetak, Jilid & Laminating and Barang.
- A Category changes only how Kasir looks. Prices, Sales and reports do not use it.

### 8. Print Orders

A customer in the shop sends files and printing instructions from their own phone. A Print Order is not a Sale and not a Design Job.

Sending:

- Each Tenant has one fixed link, `<shop address>/pesan`, which needs no sign-in. The app prints it as a QR code on an A4 poster.
- The customer enters a name, and a phone number and one note if they want to.
- An order has 1 to 10 files of up to 50 MB each: PDF, Word, Excel, PowerPoint, JPG and PNG. The content of a file must fit its name.
- Each file has a colour (black-and-white, colour), a paper (plain, photo, sticker), a size (A4, F4, A3), one or two sides, and a number of copies. The first value of each is chosen beforehand.
- An order is accepted only while a Cash Session is open.
- At most 3 orders of one browser and 30 of one shop can wait at once. Orders that are still being uploaded count for the shop.
- The customer sees no price. The Sale is entered in Kasir as usual, and is not linked to the order.

Following it:

- A sent order gets a number such as `A-07`. Numbers restart each day, and none is used twice on one day.
- An order is Waiting, Taken or Done. The customer's page shows this and updates by itself, also when it is opened again in the same browser.
- The customer tells the operator the number, which proves that they are in the shop.
- The customer can cancel an order while it is Waiting, but not change it.

In the shop:

- Taking an order stops others from taking it. Its instructions and files can be seen only after that.
- Any user can put a Taken order back to Waiting or mark it Done. Done is final.
- Any order can be deleted, together with its files.
- After the end of each day (WIB), all orders of that day and their files are deleted, whatever their status. An upload that is not finished within an hour is deleted too.
- Print Orders hold no money, so they are really deleted and leave no record.

## Access

`write` includes `read`. The app hides what a user cannot use, and the API refuses it. The table is `packages/shared/src/access.ts`.

| Module | Covers | Owner | Kasir |
|---|---|---|---|
| `sales` | Sales, receipts, Void | write | write |
| `cash-session` | open, close, cash-in and cash-out, past sessions | write | write |
| `design-jobs` | jobs, Payments, statuses | write | write |
| `print-orders` | Print Orders, their files, the QR poster | write | write |
| `price-list` | Services, Goods, prices, Categories | write | read |
| `stock` | quantities, movements, low-stock warnings | write | read |
| `expenses` | Expenses and their categories | write | none |
| `machines` | Machines, confirming Waste | write | read |
| `meter-readings` | Meter Readings and their Voids | write | write |
| `reports` | all reports and exports | write | none |
| `shop` | shop details, Down Payment percentage | write | read |
| `users` | user management | write | none |

Where the build order says "the Owner", this table decides who may do it.

## Prepared for offline sales

Version 1 does not record anything offline. It must allow offline cash Sales to be added later without a rewrite:

- The device creates each record's ID.
- Sending the same record twice creates it once.

## Hosting

The web app, API, PostgreSQL database and storage bucket run on Railway (Hobby plan), in the Singapore region.

- Database backups are scheduled during setup, because Hobby databases have no schedule by default.
- A restore is tested before the shop relies on the app.
- The database is a single server with no automatic failover.

## Not included

Offline use, pay-later, non-cash payments, more than one Outlet, a screen to manage Tenants, a screen to edit roles, subscriptions or public sign-up, file uploads other than in Print Orders, prices or payment for Print Orders on the customer's phone, one-click printing, spreadsheet import, double-entry accounting and cost of goods sold.

## Open questions

None. When one comes up, write it here with a proposed answer, and settle it before building the step it affects.
