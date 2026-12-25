# KelolaKios

Runs the business side (sales, design orders, stock, simple finance) of a photocopy and creative design shop.

## Language

**Tenant**:
One business whose data is kept apart from every other business. It has its own web address and users.
_Avoid_: Account, company

**Outlet**:
A physical shop location. A Tenant has one Outlet today.
_Avoid_: Branch, store

**Service**:
Work done for a customer at the counter, such as photocopying, printing, binding or laminating.

**Goods**:
Physical items the shop holds in stock and sells, such as stationery.
_Avoid_: Product

**Design Job**:
Custom design work that runs over time and can be paid in parts before pickup.
_Avoid_: Project, custom order

**Print Order**:
Files with printing instructions that a customer sends from their own phone while in the shop. It holds no money: the Sale is entered separately.
_Avoid_: Order, upload, print job

**Owner**:
The Role with full access to the Tenant's data, including its users.
_Avoid_: Super admin, admin

**Kasir**:
The Role for staff who sell and take Design Jobs. Kasir cannot change prices or stock, and does not see Expenses or reports.
_Avoid_: Cashier, staff

**Role**:
What decides which parts of the app a user may read or change. A user has one Role.
_Avoid_: Permission, group

**Down Payment**:
The part of a Design Job's price paid before work starts. It is not returned if the customer cancels.
_Avoid_: Deposit, DP

**Payment**:
Cash received from a customer. It counts as income on the day it is received.

**Sale**:
A counter transaction for Services or Goods, paid in full in cash.
_Avoid_: Transaction, order

**Void**:
Cancelling a wrongly entered Sale, Expense, Design Job Payment, Meter Reading or Clicks of a Design Job, with a reason. None of these is ever edited or deleted.
_Avoid_: Delete, edit

**Discount**:
A rupiah amount taken off a Sale, separate from quantity tiers in the price list.

**Cash Session**:
One day's use of the cash drawer, from opening cash to the closing count.
_Avoid_: Shift

**Cash Entry**:
One change to the cash in a Cash Session: a Sale, a Design Job Payment or refund, an Expense paid from the drawer, a Void, or cash put in or taken out for another reason.
_Avoid_: Mutation

**Expense**:
Cash the shop pays out, including purchases of paper and Goods, counted on the day it is paid.
_Avoid_: Cost

**Design Job Status**:
The step a Design Job is in: Ordered, Designing, Waiting for Approval, Production, Ready for Pickup, Completed, or Cancelled.

**Material**:
Stocked items that Services use up and that are not sold on their own, such as paper.
_Avoid_: Supplies

**Starting Stock**:
The first count of an item, entered once. Stock is tracked from then on.

**Purchase**:
Stock that was bought and received. It raises the quantity and is also an Expense.
_Avoid_: Order, restock

**Adjustment**:
A correction of a stock quantity by the Owner, with a reason.

**Stock Movement**:
One change of a stock quantity: Starting Stock, a Purchase, a Sale, an Adjustment, Waste or a Void.
_Avoid_: Mutation

**Refund**:
Cash returned to the customer when a Design Job is cancelled: what was paid above the Down Payment.

**Category**:
A group of Services and Goods with a name, colour and icon, used to find them on the counter screen. The groups of Expenses are always called Expense categories.
_Avoid_: Group, tag

**Expense category**:
A group of Expenses, used in the profit and loss. It has nothing to do with a Category.

**Machine**:
A copier or printer that counts the pages it makes.
_Avoid_: Printer, device

**Counter**:
A number on a Machine that goes up with each page: black-and-white, colour, or the total. The place where customers are served is written "the counter", in lower case.
_Avoid_: Meter

**Click**:
One step of a Counter. A two-sided sheet usually takes two.
_Avoid_: Page, impression

**Meter Reading**:
The number of each Counter of a Machine, entered at one moment.

**Waste**:
Clicks that no Sale or Design Job explains, such as misprints and test pages, and the sheets they used.
_Avoid_: Loss, spoilage
