# V5 - Sales and receipts

**Goal:** the counter can sell, correct mistakes and print receipts. Spec: step 2.

**Decide before starting:** open questions 5, 13 and 14.

**You need:** the 58 mm thermal printer, installed on the shop computer.

## Step 5.1: Record a Sale

- Create the `sales` module: lines of Services and Goods, prices from the price list, cash received and change.
- Store the prices used on the Sale.
- Add the cash to the open Cash Session in the same transaction.
- Build the screen as in [design.md](../design.md), including quick typing, the keyboard keys and the phone layout.

**Deliverable:** a counter screen.

**Check:**
1. Sell one Service and one item of Goods in one Sale, paying with a larger note. The total and change are correct.
2. The Cash Session expected amount rises by the total.
3. Change a price in the price list. The old Sale still shows the old price.
4. Click the save button twice quickly. There is one Sale.
5. Type `150 fotokopi` and press Enter. A line for 150 appears at the tier price.
6. Complete one Sale with only the keyboard, and one by touch on a phone.
7. Time five typical sales. The counter screen is fast enough for you.

## Step 5.2: Discount

- Add a rupiah Discount on a Sale with an optional reason.

**Deliverable:** discounted Sales.

**Check:**
1. Give Rp2.000 off a Sale. Total, change and expected cash all reflect it.
2. Try a Discount larger than the total. It is refused.

## Step 5.3: Sales list and Void

- List the Sales of a day.
- Add Void with a required reason, following question 5.

**Deliverable:** a Sales list with Void.

**Check:**
1. Void a Sale. It stays in the list, marked, with its reason, and expected cash goes down.
2. Try to Void it again. It is refused.
3. A saved Sale offers no way to edit or delete it.
4. Void a Sale from a closed session. The result matches the answer to question 5.

## Step 5.4: Receipt

- Add a 58 mm receipt in Indonesian, printed through the browser print dialog.
- Allow reprinting from the Sales list.

**Deliverable:** a printed receipt.

**Check:**
1. Print a Sale with a long item name and a Discount. All text is readable and nothing is cut off.
2. Reprint it from the list. It is the same.
3. Make a Sale on a phone, then print its receipt from the PC.

## Done when

You can run a pretend day: open the drawer, make ten Sales, Void one, close, and the counted cash matches.
