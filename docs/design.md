# UI design

What the screens look like and how they behave. What the app does is in the [spec](spec.md).

A throwaway mockup of the counter layouts is on the `prototype/counter-screen` branch (variant A was chosen). Use it for reference, not as code.

## Foundations

- Tailwind CSS with shadcn/ui.
- Light theme only, compact, with blue (`#2563eb`) as the one accent colour.
- All text is in Indonesian. Money looks like `Rp48.000`, and dates use the Indonesian format.
- Every screen works from phone width to PC width. Phone layout applies below 800 px.
- Tabs are text on a line, with a blue underline on the chosen one, so that they do not look like buttons or inputs.
- Buttons used at the counter are at least 44 px high.

## Navigation

The menu is on the left on a PC, and behind a menu button on a phone. The first screen after sign-in is **Kasir**.

Menu, in order: Kasir and Desain, then a line and the group Admin: Stok, Harga, Biaya, Laporan, Riwayat Kas (closed Cash Sessions), Data Toko (the shop details on receipts) and Pengguna (users).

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
│        │ Item tiles               │ lines            │
│        │ Options of the picked    │ Diskon, TOTAL    │
│        │ item, quantity, Tambah   │ Tunai, Kembali   │
│        │                          │ Bayar & Cetak    │
└────────┴──────────────────────────┴──────────────────┘
```

Dragging the divider between the items and the order changes their widths. The arrow keys move it too, and a double click restores the first size.

The device remembers the size of the menu and of the order.

Phone: one column with search, tiles (three across) and options. A bar fixed at the bottom shows the line count and total, and opens the order over the screen.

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

- Two tabs: Layanan and Barang.
- The prices of a Service are a table: a row for each combination of options, a column for each quantity tier. An empty row is not for sale.
- Below it, a second table says how much of each Material one unit uses.
- **Cek harga** shows the price for a Service, options and quantity without making a Sale.

## Stock (Stok)

- Two lists: Barang and Bahan. Goods are added in Harga, Material here.
- **Isi stok awal** is the main button of an item until its Starting Stock is entered. After that it is **Sesuaikan**.
- **Riwayat** shows every movement: when, how much, why and who.
- **Terima barang** takes several items with one total, and asks whether the money came from the drawer. Neither answer is chosen beforehand.

## Design Jobs (Desain)

- Three tabs: Belum selesai (by due date, late ones marked Terlambat), Selesai, and Pengaturan (the Down Payment percentage).
- Pressing a job opens it: its money, status, Payments and buttons to change or cancel it.
- A status that the payment rules do not allow yet is disabled, and a sentence says how much is missing.
- After a Payment, its receipt opens.

## Expenses (Biaya)

- Two tabs: Pengeluaran (by day, for a range of dates) and Kategori.
- Stock purchases are in the same list. They are made in Stok, and voided here.

## Reports (Laporan)

- Four tabs: Laba rugi, Penjualan harian, Pesanan desain and Stok.
- A range of dates starts as this month, with shortcuts: Hari ini, 7 hari, Bulan ini.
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
| Retired | Tidak dijual (Goods, Services), Tidak dipakai (Material, categories) |
| Starting Stock | Stok awal |
| Purchase | Terima barang |
| Adjustment | Sesuaikan |
| Payment | Pembayaran |
| Ordered | Dipesan |
| Designing | Didesain |
| Waiting for Approval | Menunggu persetujuan |
| Production | Diproduksi |
| Ready for Pickup | Siap diambil |
| Completed | Selesai |
| Cancelled | Dibatalkan |
