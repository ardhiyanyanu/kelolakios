# V12 - New look

**Goal:** the app is more colourful and still simple, and colour helps the cashier find things.

**Order:** after V11.

**You need:**
- the mockup [prototype/revamp.html](../../prototype/revamp.html) and the images in [design inspriration](../design%20inspriration/);
- your categories, and which Services and Goods belong to each.

## Decisions

Step 12.1 moves these into the spec, the glossary and `docs/design.md`.

### Style

The mockup's style C, with the coloured categories of style A on Kasir.

- **Menu:** light grey, with an icon on each entry, the Admin group, the shop name and role at the top, and the chosen entry as a white card.
- **Lists and tables:** white rows with an icon, a coloured status label and the amount on the right. On a PC, the chosen row opens in a panel beside the list. On a phone, it opens over the screen.
- **Summary cards** above a list, each with a coloured top edge.
- **Kasir:** a coloured block for each category, above the items. Each item takes its category's colour and icon.
- **Colours:** the accent stays blue (`#2563eb`). Other colours mark a category or a status, and always come with text or an icon.
- Light theme only. Receipts stay as they are.
- The behaviour in `docs/design.md` does not change: Kasir tabs, quick typing, keyboard keys, the movable divider, the shrinking menu and 44 px buttons at the counter.

### Categories

- A category has a name, one colour and one icon, both picked from a fixed set.
- Each Service and each Goods item has at most one category. Items without one appear as **Lainnya**, in grey.
- A Tenant starts with Fotokopi, Cetak, Jilid & Laminating and Barang. The Owner can add, rename and retire categories. Items of a retired category appear as Lainnya.
- Categories belong to the `price-list` module and use its access level.
- Pressing a block shows only its items. Pressing it again shows all. Quick typing searches all items.
- A category changes only how Kasir looks. Prices, Sales and reports do not use it.

## Step 12.1: Write the decisions down

- Update `docs/design.md`, the spec and the glossary (Category; Indonesian label Kategori). The glossary must keep it apart from the Expense category.

**Deliverable:** documents that agree with this plan.

**Check:**
1. Read the changes.

## Step 12.2: Colours, menu and shared parts

- Set the colours, corners and spacing in `apps/web/src/index.css`.
- Restyle the menu and the top of the screen.
- Build the shared list row, status label, summary card and side panel in `components/`.

**Deliverable:** the new menu and colours on every screen.

**Check:**
1. Open each screen. Nothing is cut off or unreadable.

## Step 12.3: Categories

- Add the categories, and a screen for them in Harga.
- Let each Service and Goods item choose one.

**Deliverable:** items that have a category.

**Check:**
1. Add your categories and assign your items.
2. Retire one. Its items appear as Lainnya.

## Step 12.4: Kasir

- Add the category blocks and the coloured item tiles.
- On a phone, the blocks are two across and low enough to show items below.

**Deliverable:** the new counter screen.

**Check:**
1. Sell by touch, by mouse and with the keyboard only.
2. On the shop PC, count how many items show without scrolling. It is enough.

## Step 12.5: Lists

- Apply the new parts to Daftar Transaksi, Desain, Stok, Harga, Biaya, Laporan, Riwayat Kas, Data Toko, Pengguna, Mesin and sign-in.
- Use one pull request for each group of screens, if one is too large to read.

**Deliverable:** one style everywhere.

**Check:**
1. Void a Sale, take a Design Job Payment, receive stock and export a report. Each works as before.

## Done when

Every screen uses the new style, and a person who works at the counter has sold with it for one day.
