# V4 - Cash Session

**Goal:** the app knows how much cash the drawer should hold. Spec: step 2.

**Decide before starting:** open questions 3, 4, 6 and 15.

## Step 4.1: Open and close

- Create the `cash-session` module: open with opening cash, close with counted cash.
- Show the expected amount and the difference at closing.
- The device creates each record's ID, and sending the same create request twice makes one record. Later modules copy this.

**Deliverable:** a Cash Session screen.

**Check:**
1. Open with Rp100.000. Close and enter Rp95.000. The app shows Rp5.000 missing.
2. Try to open a second session while one is open. It is refused.
3. Click the save button twice quickly. There is one session.

## Step 4.2: Other cash entries

- Record cash put in or taken out, as decided in question 4.

**Deliverable:** cash entries that change the expected amount.

**Check:**
1. Open with Rp100.000, add Rp50.000, take out Rp20.000. The expected amount is Rp130.000.

## Step 4.3: History

- List past sessions with opening, expected, counted and difference.
- Group by day in the shop's time zone.

**Deliverable:** a session history screen.

**Check:**
1. Close two sessions. Both appear with the right date and figures.
2. A closed session offers no way to change it.

## Done when

All three checks pass with amounts you choose yourself.
