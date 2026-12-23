# V8 - Design Jobs

**Goal:** every design order is tracked from first payment to pickup. Spec: step 4.

**Decide before starting:** open questions 9, 10, 11, 16 and 17.

## Step 8.1: Create and list jobs

- Create the `design-jobs` module: customer name, phone, price, due date and optional file link.
- List unfinished jobs by due date and mark overdue ones.

**Deliverable:** a Design Job list and form.

**Check:**
1. Create three jobs with different due dates, one in the past. The order is correct and the old one is marked overdue.

## Step 8.2: Payments

- Record Payments on a job, added to the open Cash Session.
- Show paid and remaining amounts.
- Print a receipt for each Payment.

**Deliverable:** job payments with receipts.

**Check:**
1. Price a job at Rp200.000 and pay Rp100.000. The receipt shows Rp100.000 remaining and expected cash rises by Rp100.000.
2. Try to pay more than the remaining amount. It is refused.
3. Correct a wrong Payment, following question 11.

## Step 8.3: Status rules

- Add the statuses, the Down Payment percentage setting, and the rules for starting and completing a job.

**Deliverable:** status changes that enforce payment.

**Check:**
1. With Rp50.000 paid on a Rp200.000 job, move it to Designing. It is refused.
2. Pay to Rp100.000 and move it. It works.
3. Move to Completed before full payment. It is refused.
4. Move from Waiting for Approval back to Designing. The result matches question 17.
5. Change the price of a job with a Down Payment. The result matches question 16.

## Step 8.4: Cancel

- Cancel a job, keeping the Down Payment, following question 9.

**Deliverable:** cancellation.

**Check:**
1. Cancel a job with only a Down Payment. No cash goes back and the job is marked Cancelled.
2. Cancel a fully paid job. The refund matches question 9.

## Done when

One real job has gone from Ordered to Completed in the app.
