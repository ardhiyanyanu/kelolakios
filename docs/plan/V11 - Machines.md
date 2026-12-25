# V11 - Machines

**Goal:** the Owner sees, for each machine, what it earns, what it costs and how much it wastes.

**Order:** after V10 and after V6. The report starts from the day V11 goes live: earlier Sales have no machine.

**You need:**
- a list of your machines, and how each one counts pages (black-and-white and colour, one-sided and two-sided, A3);
- the usual paper of each machine.

From go-live in V6, write each machine's counter on paper once a week. These numbers check the design against your machines.

## Decisions

Step 11.1 moves these into the spec and the glossary.

### Machines and counters

- A machine has a name, one or two counters (black-and-white and colour, or one total) and a usual Material. It is retired, never deleted.
- A Meter Reading is the number shown on a machine's counter, entered weekly and on the last day of the month.
- A reading lower than the one before is refused, unless it is marked as a counter reset.
- A wrong reading is corrected by a Void with a reason.

### Which machine did the work

- Each Service option names at most one machine, its counter, and the clicks that one unit takes. The cashier chooses nothing extra.
- A Sale keeps the machine, counter and clicks used at the time, like it keeps prices.
- The whole price of a line counts for its machine, also for a bundle such as print and bind.
- Goods and manual work have no machine.
- A Sale's Discount is shared across its lines by price.

### Waste

- Misprints and test pages are not recorded one by one.
- Waste is the clicks between two readings, minus the clicks sold, minus the clicks entered on Design Jobs. A voided Sale does not count as sold.
- After a reading, the app suggests the wasted sheets of the machine's usual Material. The Owner changes or confirms the number. Stock changes only on confirmation.
- A Design Job can list the clicks it used on each machine. The entry is optional and does not change stock.

### Costs

- Each line of a stock purchase has its own amount. The total of the purchase is their sum.
- The cost of a sheet is taken from the latest purchase on or before the day it was used.
- An Expense can name one machine, for example ink, toner, repairs, rent or instalments. It counts in full in its month.
- Electricity, staff and shop rent are not split between machines.

### Machine report

- For each machine and month, and for the last 3 months: revenue, paper used (sold and confirmed waste), Expenses of the machine, and the result.
- Waste clicks, and waste as a share of all clicks.
- Design Job money is not machine revenue, because one price covers design and printing. A machine that does much Design Job work therefore looks less profitable than it is. The report shows the job clicks beside the result.
- Paper with no known cost is marked as missing, not counted as zero.
- The overall profit and loss does not change: purchases still count when paid.

### Access

These add to the table in [V10](V10%20-%20Tenants%20and%20users.md).

| Module | Covers | Owner | Kasir |
|---|---|---|---|
| `meter-readings` | enter and list readings | write | write |
| `machines` | machines, waste confirmation | write | read |

The machine report belongs to `reports`, so Kasir cannot open it.

## Step 11.1: Write the decisions down

- Update the spec and the glossary (Machine, Counter, Click, Meter Reading, Waste; Indonesian labels).
- Add the `machines` module to `docs/architecture.md` and `.dependency-cruiser.mjs`. It may use `stock`, `sales` and `design-jobs`, because Waste is the clicks left after both. No module that `machines` uses may use it, so `price-list`, `expenses` and `design-jobs` refer to a machine only by a foreign key that includes the Tenant ID.

**Deliverable:** documents that agree with this plan.

**Check:**
1. Read the changes.

## Step 11.2: Machines and readings

- Add **Mesin** to the Admin menu: add, change and retire machines.
- Add reading entry and the reading history, with who entered each.

**Deliverable:** counters recorded in the app.

**Check:**
1. Add your machines and enter today's readings.
2. Enter a lower reading. It is refused.
3. As Kasir, enter a reading. Adding a machine is refused.

## Step 11.3: Machine on each Service option

- Let each Service option name a machine, counter and clicks.
- A Sale keeps them on each line.

**Deliverable:** Sales that know their machine.

**Check:**
1. Set black-and-white A4 to one click one-sided and two clicks two-sided on the copier.
2. Sell both, then change the setting. The old Sale keeps its clicks.

## Step 11.4: Amount on each purchase line

- **Terima barang** asks for an amount on each line and shows the total.
- Purchases made before this step keep their total and give no sheet cost.

**Deliverable:** a known cost for each sheet.

**Check:**
1. Receive two papers in one purchase. The Expense equals the sum of the lines.
2. Void it. Stock and Expense are both reversed.

## Step 11.5: Waste

- Compare each pair of readings with the clicks sold.
- Add the optional clicks on a Design Job.
- Suggest wasted sheets and record the confirmed number as a stock movement.

**Deliverable:** waste for each machine.

**Check:**
1. Enter a reading, sell 100 clicks, make 5 test pages, then enter the next reading. Waste is 5.
2. Confirm the sheets. Stock falls once, also if you press twice.

## Step 11.6: Expenses of a machine

- Add an optional machine to an Expense.

**Deliverable:** costs that belong to a machine.

**Check:**
1. Record a toner purchase for the copier. The Expense list names it.

## Step 11.7: Machine report

- Add **Mesin** to the reports, with Excel export.

**Deliverable:** the result of each machine.

**Check:**
1. Choose one month. Add up one machine by hand. The report matches.
2. Open the Excel file. Totals match the screen.

## Done when

After one month, the clicks of each machine are explained by Sales, Design Jobs and waste, and you can say which machine earns money.
