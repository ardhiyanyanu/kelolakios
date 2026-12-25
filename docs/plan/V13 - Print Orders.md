# V13 - Print Orders

**Goal:** a customer at the shop sends files and printing instructions from their own phone, and the operator takes the order and prints it.

**Order:** after V12.

**You need:**
- the paper sizes that customers ask for, if there are more than A4, F4 and A3;
- the kinds of file that customers usually bring.

## Decisions

Step 13.1 moves these into the spec, the glossary and `docs/design.md`.

A **Print Order** (Indonesian label: Pesanan Cetak) is a set of files and instructions that a customer sends to be printed. It is not a Sale and not a Design Job.

### Sending an order

- Each Tenant has one fixed link, `<shop address>/pesan`. It needs no sign-in, and the address decides the Tenant.
- The app shows the link as a QR code that can be printed as a poster.
- The customer enters a name, and a phone number if they want to. There is no email.
- An order has up to 10 files of up to 50 MB each: PDF, Word, Excel, PowerPoint, JPG and PNG.
- Each file has its own choices. A new file starts with the first value of each:

| Choice | Values |
|---|---|
| Colour | black-and-white, full colour |
| Paper | plain, photo, sticker |
| Size | A4, F4, A3 |
| Sides | one, two |
| Copies | 1 or more |

- The order has one free-text note.
- An order is accepted only while a Cash Session is open. Otherwise the page says that the shop is closed.
- At most 3 orders can wait for each phone or browser, and 30 for each shop.
- The customer sees no price.

### Proving the customer is at the shop

- After sending, the customer gets a short number, such as `A-07`. Numbers restart each day, and a number is not used twice on one day.
- The customer tells the operator the number. The operator takes only an order that a customer in the shop asked for.

### The customer's page

The page updates by itself.

| State | Message |
|---|---|
| Waiting | "Sebutkan nomor **A-07** ke operator untuk mulai dikerjakan." |
| Taken | "Pesanan A-07 sedang dikerjakan." |
| Done | "Pesanan A-07 selesai. Silakan bayar di kasir." |
| Deleted | "Pesanan ini sudah dihapus. Silakan tanya operator." |

- Opening the link again in the same browser shows the order again, with a button to send another one.
- The customer can cancel an order while it is Waiting, which removes it and its files. They cannot edit it.

### The operator

- **Pesanan Cetak** in the menu lists the orders, with a count of the Waiting ones. The list and the count update by themselves, without sound.
- Taking an order moves it from Waiting to Taken, shows the username of who has it, and stops others from taking it.
- A Taken order can be put back to Waiting, or marked Done.
- Only a Taken or Done order opens its detail page, where the files are downloaded. The list shows the number, name, time, state and number of files.
- Any order can be deleted.
- Owner and Kasir can do all of this (`print-orders`: write for both).
- The Sale is entered in Kasir as usual. The order does not create or name a Sale.

### Files and deleting

- Files are kept in a private storage bucket. Only a signed-in user of the same Tenant can download them.
- At the end of each day (WIB), every order and its files are deleted, whatever its state. Customers may send ID cards and other private documents.
- A deleted order leaves no record. Print Orders hold no money, so the rule that history is never deleted does not cover them.

### Not included

Prices or payment on the customer's page, filling in the Sale from an order, messages to the customer, sound alerts, and checking the customer's location.

## Step 13.1: Write the decisions down

- Update the spec: add the section, the `print-orders` access row, and take file uploads out of **Not included**. Design Job files still stay outside the app.
- Add Print Order to the glossary.
- Update `docs/design.md` with both screens.
- Add an ADR for keeping files in a storage bucket.
- Add the `print-orders` module to `docs/architecture.md` and `.dependency-cruiser.mjs`. It may use `auth`, to find the Tenant of an address, and `cash-session`, to see whether the shop is open.

**Deliverable:** documents that agree with this plan.

**Check:**
1. Read the changes.

## Step 13.2: Send and take an order, with one file

- Add the storage bucket to `.railway/railway.ts` and `docs/deployment.md`, and an S3-compatible server to `docker-compose.yml` for local work and tests.
- Add the page at `/pesan`: name, phone number, one file, its choices and the note. It gives the number.
- Add the **Pesanan Cetak** list and detail page: take, and download.
- The API checks the size and kind of the file. The device creates the order's ID, and sending it twice creates one order.

**Deliverable:** a file goes from a phone to the shop PC.

**Check:**
1. This needs the deployed app. Scan or type the link on a phone, send a PDF, then take it on the PC and download it.
2. Open the download link in a browser that is not signed in. It is refused.
3. Sign in at another Tenant's address. The order is not there.

## Step 13.3: Several files and the customer's status

- Allow up to 10 files, each with its own choices, and show the upload progress.
- Add the status messages, showing the order again, and cancel.
- Add put back and Done.

**Deliverable:** the whole flow, seen from both sides.

**Check:**
1. Send three files with different choices. The detail page shows each correctly.
2. Take, put back, take and finish it. The phone's message follows each time.
3. Close the page on the phone and open the link again. The order is there.

## Step 13.4: Guards and deleting

- Refuse orders while no Cash Session is open.
- Limit the Waiting orders for each browser and each shop.
- Add delete, and the deletion at the end of the day. If the API was not running then, it deletes the old orders when it starts.

**Deliverable:** no old files, and a limit on unwanted orders.

**Check:**
1. Close the Cash Session. The page says the shop is closed.
2. Send a fourth order from one phone. It is refused.
3. Delete an order. The phone says so, and its files are gone from the bucket.

## Step 13.5: QR poster and waiting count

- Add the poster with the QR code and short instructions.
- Show the count of Waiting orders in the menu.

**Deliverable:** customers can start without help.

**Check:**
1. Print the poster and scan it with two different phones.
2. Send an order while the operator is on Kasir. The count rises without reloading.

## Done when

A customer has sent files from their own phone, and the operator has printed them without using a cable, USB stick or chat app.
