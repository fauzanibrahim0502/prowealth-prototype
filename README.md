# Family Customer View, ProWealth prototype

This is a clickable prototype of one new ProWealth menu, Family Customer View. A Private Banker enters a KK number and a CIF. The page then shows the customer's CPS, the verified family in the same KK, and one consolidated family portfolio.

All data is synthetic. The prototype has no backend, no login, and no network calls at runtime.

## Run it

You need Node 22 or later and pnpm.

1. Run `pnpm install`.
2. Run `pnpm dev`.
3. Open the URL that Vite prints.

## Build the offline file

1. Run `pnpm build`.
2. Copy `dist/index.html` to the presentation laptop.
3. Open the file in Chrome. It needs no server and no internet.

The build is one self-contained HTML file. The fonts and the banner photo are inside it.

## Test the business rules

Run `pnpm test`. The tests cover the family totals, the joint account rule, UBO selection, lookup errors, and the empty states.

## Comment rule

A comment explains why, in one line of at most 100 characters. The code itself shows what it does. Run `pnpm lint` to check the comments. `pnpm test` runs the same check, so a long comment fails the deploy.

## Demo script

1. "Ini ProWealth yang sudah kita pakai, dan ini menu baru Family Customer View." Point to the BARU badge.
2. Click "Otiv" in the "Data simulasi" list, then click "Cari".
3. "Muncul nasabah Otiv, Private. Ini CPS Otiv, sama seperti sekarang."
4. Click "Family Linked". "Sekarang kelihatan keluarganya: pasangan, anak, orang tua. 3 anggota sudah jadi nasabah BRI."
5. Click a member. "CPS tiap anggota bisa dibuka satu per satu." Use the arrows to move between members.
6. Click "Family Portfolio". "Digabung jadi satu Family Portfolio: Rp45,3 M, dari 4 orang."
7. Close: "RM melihat satu keluarga, bukan satu nasabah saja, langsung di sistem."

Press `R` at any time to go back to the empty search form.

## Edge cases for questions

The "Data contoh" list on the search page fills the form for each case.

| Example | What it shows |
|---|---|
| Wati | The family opens from UBO Budi. The joint deposito of Rp4,0 M is counted once. |
| Hendra | Dormant, closed, and deceased members stay visible and count in the total. |
| Gunawan | 10 people, the design maximum, with a USD deposito and one stale CPS. |
| Anton | The Private customer is alone in the KK. |
| Lukas | The family link waits for verification. |
| Maya | The UBO gave no consent. |
| Rudi | The KK has no Private customer. |
| Yoga | The KK data is empty. |
| Rina (KK lama) | The customer moved to a new KK. |

## Developer mode

If you add `?dev=1` to a result URL, a button appears that simulates a Family Link refresh. In Family F, Wati becomes the largest Private customer and the new UBO. The family then shows the "no consent" state until the new UBO gives consent (AC-25). The button never shows without `?dev=1`.

## Assumptions

- The CPS fields are a mock. Replace them when a real CPS screenshot is available.
- The CPS products are Tabungan, Giro, Deposito, Reksadana (Pasar Uang, Pendapatan Tetap, Campuran, Saham), Obligasi, BRIDS - Stock, and Bancassurance. BRIDS - Stock is the stock that a customer buys through BRI Danareksa Sekuritas. The new balances were moved out of Deposito, so every PRD family and member total shows the same. Amounts that a customer chooses are round (fund purchases, deposits, bond face values). Market values, savings balances and fees are uneven, as on a real statement. `src/data/data.test.ts` checks these rules for every customer and holding.
- The KK and CIF formats are placeholders.
- The prototype makes no claim of compliance approval. UBO-only consent needs a Compliance review.

## Where things live

- `src/data/customers.ts` holds the synthetic families.
- `src/data/nav.ts` holds the sidebar items. Move an entry to change its place.
- `src/lib/family.ts` holds the business rules.
- `taste.md` holds the visual rules.
