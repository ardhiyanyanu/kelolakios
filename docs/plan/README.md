# Implementation plan

The V numbers give the order of work. All of them together deliver version 1 of the [spec](../spec.md).

| Plan | Result | Open questions to settle first | Status |
|---|---|---|---|
| [V1 - Project scaffold](V1%20-%20Project%20scaffold.md) | Both apps run, layer rules are enforced | none | Not started |
| [V2 - Sign-in and first deploy](V2%20-%20Sign-in%20and%20first%20deploy.md) | The Owner signs in on Railway | none | Not started |
| [V3 - Price list](V3%20-%20Price%20list.md) | Services, Goods and prices | none | Not started |
| [V4 - Cash Session](V4%20-%20Cash%20Session.md) | Open and close the cash drawer | 3, 4, 6, 15 | Not started |
| [V5 - Sales and receipts](V5%20-%20Sales%20and%20receipts.md) | Sell, Void and print | 5, 13, 14 | Not started |
| [V6 - Go live at the counter](V6%20-%20Go%20live%20at%20the%20counter.md) | The shop uses the app | none | Not started |
| [V7 - Stock](V7%20-%20Stock.md) | Stock follows sales and purchases | 7, 8, 11 | Not started |
| [V8 - Design Jobs](V8%20-%20Design%20Jobs.md) | Design work tracked and paid | 9, 10, 11, 16, 17 | Not started |
| [V9 - Expenses and reports](V9%20-%20Expenses%20and%20reports.md) | Profit and loss and exports | 12 | Not started |

Question numbers refer to "Open questions" in the spec.

## Work rules

- Do one plan file at a time, and its steps in order.
- Before the first step of a plan, get answers to its open questions and move them into the spec.
- One branch and one pull request per step.
- A step is finished when its automated tests pass, `pnpm lint` and `pnpm typecheck` pass, and a person has done its **Check**. Stop and wait for that person before the next step.
- Do each Check that uses a screen twice: at PC width and at phone width.
- Run each Check on your own computer before merging, unless it needs the deployed app. A merge to `main` deploys, so after V6 it changes what the shop uses.
- Record the result by updating the Status column: Not started, In progress, or Done.
- If the work shows that the spec is wrong, change the spec in the same pull request.
