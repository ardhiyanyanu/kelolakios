# UI design

What the screens look like and how they behave. What the app does is in the [spec](spec.md).

A throwaway mockup of the counter layouts is on the `prototype/counter-screen` branch (variant A was chosen). Use it for reference, not as code.

## Foundations

- Tailwind CSS with shadcn/ui.
- Light theme only, compact, with blue (`#2563eb`) as the one accent colour.
- All text is in Indonesian. Money looks like `Rp48.000`, and dates use the Indonesian format.
- Every screen works from phone width to PC width. Phone layout applies below 800 px.
- Buttons used at the counter are at least 44 px high.

## Navigation

The menu is on the left on a PC, and behind a menu button on a phone. The first screen after sign-in is **Kasir**.

Menu, in order: Kasir, Sesi Kas, Desain, Stok, Harga, Biaya, Laporan.

The top of the screen shows whether a Cash Session is open and the cash expected in the drawer.

## Counter screen (Kasir)

PC: three columns.

```
┌────────┬──────────────────────────┬──────────────────┐
│ Menu   │ Search and quick typing  │ Pesanan (order)  │
│        │ Item tiles               │ lines            │
│        │ Options of the picked    │ Diskon, TOTAL    │
│        │ item, quantity, Tambah   │ Tunai, Kembali   │
│        │                          │ Bayar & Cetak    │
└────────┴──────────────────────────┴──────────────────┘
```

Phone: one column with search, tiles (three across) and options. A bar fixed at the bottom shows the line count and total, and opens the order over the screen.

### Adding lines

- **Touch or mouse:** pick a tile, choose its options, enter the quantity, press Tambah.
- **Quick typing:** `150 fotokopi` then Enter adds 150 of the first match with its default options. Without a number the quantity is 1. Typing also filters the tiles.
- **Changing a line:** the order offers plus, minus and remove. Pressing a line opens its options and quantity.
- Adding the same item with the same options increases the existing line, and the tier price follows the new quantity.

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
