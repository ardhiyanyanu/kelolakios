# UI design

What the screens look like and how they behave. What the app does is in the [spec](spec.md).

A throwaway mockup of the counter layouts is on the `prototype/counter-screen` branch (variant A was chosen). Use it for reference, not as code.

## Foundations

- Tailwind CSS with shadcn/ui.
- Light theme only, compact, with blue (`#2563eb`) as the accent colour.
- Other colours mark a Category or a status, and always come with text or an icon. They are the tones in `apps/web/src/lib/tone.ts`; text on them has a contrast of at least 4.5.
- All text is in Indonesian. Money looks like `Rp48.000`, and dates use the Indonesian format.
- Every screen works from phone width to PC width. Phone layout applies below 800 px.
- Tabs are text on a line, with a blue underline on the chosen one, so that they do not look like buttons or inputs.
- Buttons used at the counter are at least 44 px high.

## Lists

One pattern for every list, built from the shared parts in `components/`.

- White rows with an icon, a coloured status label, and the amount on the right.
- Pressing a row opens it: on a PC in a panel beside the list, on a phone over the screen. Nothing is chosen beforehand.
- Summary cards above a list show its main numbers. Each has a coloured top edge.

## Navigation

The menu is on the left on a PC, and behind a menu button on a phone. The first screen after sign-in is **Kasir**.

The menu is light grey, and the chosen entry is a white card. At its top is a card with the shop name and the user's role.

Menu, in order, each with an icon: Kasir, Desain and Pesanan Cetak (with the number of waiting orders), then the group Admin: Stok, Harga, Mesin, Biaya, Laporan, Riwayat Kas (closed Cash Sessions), Data Toko (the shop details on receipts) and Pengguna (users).

The menu shows only what the user may read. Buttons that change something are left out for a user who may only read, and the fields of a form are then disabled.

On a PC, a button at the top of the menu shrinks it to icons and expands it again. The small menu hides what is below the menu.

Below the menu: the username and Keluar.

The top of the screen shows whether a Cash Session is open and the cash expected in the drawer. When stock is low, a notice beside it opens Stok.

## Counter screen (Kasir)

Selling starts with opening a Cash Session: while none is open, Kasir shows only the form for the opening cash.

While a session is open, Kasir has four tabs, above all its columns. The order stays when the tab changes.

| Tab | Does |
|---|---|
| Kasir | sells |
| Daftar Transaksi | lists the Sales of a day, with Struk (print again) and Batalkan (Void) |
| Kas masuk/keluar | records a cash-in or cash-out, and lists those of the session |
| Tutup sesi | closes the session with the counted cash, and warns about an unpaid order |

PC: three columns.

```
┌────────┬─────────────────────────────────────────────┐
│ Menu   │ Tabs                                        │
│        ├──────────────────────────┬──────────────────┤
│        │ Search and quick typing  │ Pesanan (order)  │
│        │ Category blocks          │ lines            │
│        │ Item tiles               │ Diskon, TOTAL    │
│        │ Options of the picked    │ Tunai, Kembali   │
│        │ item, quantity, Tambah   │ Bayar & Cetak    │
└────────┴──────────────────────────┴──────────────────┘
```

Dragging the divider between the items and the order changes their widths. The arrow keys move it too, and a double click restores the first size.

The device remembers the size of the menu and of the order.

Phone: one column with search, Category blocks (two across), tiles (three across) and options. A bar fixed at the bottom shows the line count and total, and opens the order over the screen.

### Categories

- A coloured block for each Category that has items. Pressing it shows only its items, and pressing it again shows all.
- Each tile has the colour and icon of its Category.
- Items without a Category are in the block Lainnya, in grey. When no Category is in use, there are no blocks.
- Typing searches all items, whichever block is chosen.

### Adding lines

- **Touch or mouse:** pick a tile, choose its options, enter the quantity, press Tambah.
- **Quick typing:** `150 fotokopi` then Enter adds 150 of the first match with its default options. Without a number the quantity is 1. Typing also filters the tiles.
- **Changing a line:** each line is one row with minus, plus and the price. At quantity 1, minus becomes a bin that removes the line. Pressing the name opens the options and quantity, where the line can also be removed.
- Adding the same item with the same options increases the existing line, and the tier price follows the new quantity.

When the order takes more than there is in stock, a warning above Bayar & Cetak names the items. The Sale can still be made.

### Keyboard

| Key | Does |
|---|---|
| `/` | moves to the search box |
| Enter in search | adds the first match |
| Enter in quantity | adds the line |
| Enter in cash received | pays, when the cash is enough |

The whole Sale can be done with the keyboard.

### Payment

- Diskon, cash received, and shortcut buttons: Uang pas, Rp20.000, Rp50.000, Rp100.000.
- The app shows the amount still missing (Kurang) or the change (Kembali).
- **Bayar & Cetak** is disabled until there is a line and enough cash.
- After payment, a receipt preview offers Cetak and Transaksi baru.
- Printing works from the PC. Version 1 does not print from a phone.
- While no session is open, a link on the start screen opens Daftar Transaksi as its own page.

## Price list (Harga)

- Three tabs: Layanan, Barang and Kategori.
- A Category has a name, a colour and an icon, picked from a fixed set.
- The prices of a Service are a table: a row for each combination of options, a column for each quantity tier. An empty row is not for sale.
- Below it, a second table says how much of each Material one unit uses.
- When the shop has Machines, a third table names the Machine, the Counter and the Clicks of one unit.
- **Cek harga** shows the price for a Service, options and quantity without making a Sale.

## Stock (Stok)

- Two lists: Barang and Bahan. Goods are added in Harga, Material here.
- **Isi stok awal** is the main button of an item until its Starting Stock is entered. After that it is **Sesuaikan**.
- An open item shows every movement: when, how much, why and who.
- **Terima barang** takes several items, each with the amount paid (Dibayar), and shows the total. It asks whether the money came from the drawer. Neither answer is chosen beforehand.

## Machines (Mesin)

- A list of Machines. An open one shows its Counters, its usual paper, the form for a new reading, and the reading history with who entered each.
- A reading lower than the one before is refused. **Penghitung mesin direset** accepts it.
- Each reading in the history shows Klik, Terjual, Desain and Terbuang since the one before. **Kertas belum dikonfirmasi** marks Waste that is not yet taken from stock.
- A user who may only read Machines can still enter readings.

## Design Jobs (Desain)

- Three tabs: Belum selesai (by due date, late ones marked Terlambat), Selesai, and Pengaturan (the Down Payment percentage).
- Pressing a job opens it: its money, status, Payments and buttons to change or cancel it. When the shop has Machines, it also has **Klik mesin**.
- A status that the payment rules do not allow yet is disabled, and a sentence says how much is missing.
- After a Payment, its receipt opens.

## Print Orders (Pesanan Cetak)

- Two tabs: Pesanan and Poster QR.
- Waiting orders come first and have **Ambil** and **Hapus**. They do not open. After Ambil, the order opens with its note, its files with their instructions, and **Unduh** for each file.
- An open order has **Selesai** and **Kembalikan ke antrean**. Deleting asks once more.
- The list and the count in the menu update by themselves. On a phone, the menu button shows the count too.

## Page for customers (/pesan)

- One narrow column, made for a phone. It has the shop name, and no menu or sign-in.
- Each chosen file is a card with its own choices. During sending, a bar shows the progress. After a failure, **Coba kirim lagi** goes on where it stopped.
- A sent order is a coloured card with its number in large type and what to do next: tell the operator the number, wait, or pay.
- **Kirim pesanan lain** opens the form again.

## Expenses (Biaya)

- Two tabs: Pengeluaran (by day, for a range of dates) and Kategori.
- Stock purchases are in the same list. They are made in Stok, and voided here.
- When the shop has Machines, an Expense can name one, and the list shows it.

## Reports (Laporan)

- Five tabs: Laba rugi, Penjualan harian, Pesanan desain, Stok and Mesin.
- A range of dates starts as this month, with shortcuts: Hari ini, 7 hari, Bulan ini. Mesin has one month instead, with buttons for the month before and after.
- Mesin shows the month, and below it the 3 months that end with it. A cost that is not known reads **Belum diketahui**, and a notice names the Material.
- **Unduh Excel** saves what is on the screen. Amounts are numbers and days are dates.
- Money that was given back is shown as a negative amount. On a phone, wide tables scroll sideways.

## Sign-in (Masuk)

- Shows the shop name, so that a wrong address is noticed. An address without a shop says so.
- After a temporary password, a screen asks for a new one before the app opens.
- When the session ends during use, the sign-in form appears at the next action.

## Users (Pengguna)

- A list with the role, and Nonaktif for those who are deactivated.
- The temporary password is readable while it is typed, because the Owner tells it to the user.

## Who made a record

The username follows the time, such as `14.05 · siti`. Records from before the app stored it show no name.

## Other screens

- A list, with a form to add or change an item.
- On a phone, table rows become stacked cards, forms use one column and dialogs fill the screen.
- Every screen has a message for an empty list, for loading, for an error and for no internet connection.

## Indonesian labels

Use these for [Glossary](../GLOSSARY.md) terms.

| Term | Label |
|---|---|
| Sale | Transaksi |
| Cash Session | Sesi Kas |
| Design Job | Pesanan Desain (menu: Desain) |
| Print Order | Pesanan Cetak |
| Waiting, Taken, Done (Print Order) | Menunggu, Diambil, Selesai |
| Price list | Daftar Harga (menu: Harga) |
| Service | Layanan |
| Goods | Barang |
| Material | Bahan |
| Stock | Stok |
| Discount | Diskon |
| Expense | Pengeluaran (menu: Biaya) |
| Down Payment | Uang Muka (DP) |
| Void | Batalkan |
| Role | Peran |
| User | Pengguna |
| Deactivate | Nonaktifkan |
| Cash-in, cash-out | Kas masuk, Kas keluar |
| Retired | Tidak dijual (Goods, Services), Tidak dipakai (Material, Categories, Expense categories, Machines) |
| Starting Stock | Stok awal |
| Purchase | Terima barang |
| Adjustment | Sesuaikan |
| Category | Kategori |
| No Category | Lainnya |
| Machine | Mesin |
| Counter | Penghitung |
| Click | Klik |
| Meter Reading | Angka penghitung (history: Riwayat angka) |
| Counter reset | Penghitung direset |
| Waste | Terbuang |
| Payment | Pembayaran |
| Ordered | Dipesan |
| Designing | Didesain |
| Waiting for Approval | Menunggu persetujuan |
| Production | Diproduksi |
| Ready for Pickup | Siap diambil |
| Completed | Selesai |
| Cancelled | Dibatalkan |
