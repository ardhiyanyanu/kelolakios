# KelolaKios

Runs the business side (sales, design orders, stock, simple finance) of a photocopy and creative design shop.

## Language

**Tenant**:
One business whose data is kept apart from every other business. There is one Tenant today.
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
The person with full access to the Tenant's data, and the only user today.
_Avoid_: Super admin, admin

**Down Payment**:
The part of a Design Job's price paid before work starts. It is not returned if the customer cancels.
_Avoid_: Deposit, DP

**Payment**:
Cash received from a customer. It counts as income on the day it is received.

**Sale**:
A counter transaction for Services or Goods, paid in full in cash.
_Avoid_: Transaction, order

**Void**:
Cancelling a wrongly entered Sale, with a reason. A Sale is never edited or deleted.
_Avoid_: Delete, edit

**Discount**:
A rupiah amount the Owner takes off a Sale, separate from quantity tiers in the price list.

**Cash Session**:
One day's use of the cash drawer, from opening cash to the closing count.
_Avoid_: Shift

**Cash Entry**:
One change to the cash in a Cash Session: a Sale, a Void, or cash put in or taken out for another reason.
_Avoid_: Mutation

**Expense**:
Cash the shop pays out, including purchases of paper and Goods, counted on the day it is paid.
_Avoid_: Cost

**Design Job Status**:
The step a Design Job is in: Ordered, Designing, Waiting for Approval, Production, Ready for Pickup, Completed, or Cancelled.

**Material**:
Stocked items that Services use up and that are not sold on their own, such as paper.
_Avoid_: Supplies
