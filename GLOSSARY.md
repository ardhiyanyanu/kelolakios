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
Cancelling a wrongly entered Sale, Expense or Design Job Payment, with a reason. None of these is ever edited or deleted.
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
One change of a stock quantity: Starting Stock, a Purchase, a Sale, an Adjustment or a Void.
_Avoid_: Mutation

**Refund**:
Cash returned to the customer when a Design Job is cancelled: what was paid above the Down Payment.
