# KelolaKios

Business app for one photocopy and creative design shop: sales, design jobs, stock, simple finance. Setup and commands are in `README.md`.

## Read first

- `docs/plan/README.md`: before implementing anything. Follow its work rules.
- `docs/spec.md`: before building or changing a feature. If the feature touches a row under "Open questions", get the user's answer first.
- `docs/architecture.md`: before adding, moving or importing code. Its layer and module rules are mandatory.
- `docs/design.md`: before building or changing a screen.
- `GLOSSARY.md`: before naming anything. Use its terms in code, database and docs.
- `docs/adr/`: before changing the stack, sign-in, hosting, offline behaviour or how money is counted.

## Rules for all code

- **Language:** identifiers, comments and docs in English; every user-facing string in Indonesian.
- **Tenant:** every business record carries a Tenant ID, and every query filters by the signed-in user's Tenant.
- **Money:** integer rupiah.
- **History:** Sales are append-only; correct one with a Void.
- **IDs:** the client generates record IDs, and create requests are idempotent.
- **Time:** store UTC; group by day in the shop's time zone.
