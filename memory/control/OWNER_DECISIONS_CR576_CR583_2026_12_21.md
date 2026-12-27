# Owner decisions — CR-576 (report by food menu) and CR-583 (block mixed-menu merge/transfer) — 2026-12-20/21

## CR-576 Phase 1 (Order Report Beta) — all answered by the owner
| # | Decision | Answer |
|---|---|---|
| 1 | Each order has one menu; mixed-menu orders out of scope in the report | Confirmed; **re-confirmed 2026-12-21 after order #000340: "Keep as is"** (no Mixed label, no split) |
| 2 | Phase 1 scope | Order Report Beta only; Phase 2 (Insights) later, needs backend |
| 3 | Display | Menu filter + Menu column + per-menu totals strip; chip click sets/clears the Menu filter |
| 4 | "No menu value" chip | Keep, shown only when a row has a blank menu; not clickable |
| 5 | Totals basis | Same amount the page already shows (`getDisplayAmount`); lines follow tab + other filters, not the Menu filter; KPI strip and Grand Total unchanged |
| 6 | Menu column position | Right after "Type" |
| 7 | PDF | First "add", then after learning it is empty today: **leave PDF alone** |
| 8 | Excel | Whole date range, ignores on-screen filters (backend adds "Food Menu" last column) |
| 9 | Frontend owner | Abhishek |
| 10 | Strip hint wording | "KPIs and Grand Total cover the whole report and ignore the Menu filter. Click a menu to filter." |
| 11 | QA findings F1/F2 | Both "fix": custom menu names shown exactly as created; Menu filter resets when its menu is absent from the new range |

## CR-583 (new, 2026-12-21) — prevent mixed-menu orders
| # | Decision | Answer |
|---|---|---|
| 1 | Root cause of mixed orders like #000340 | Merge / transfer of items between orders of different menus (confirmed on real data, see `evidence/CR-583/`) |
| 2 | Direction | **Restrict transfer and merge when the items are from different menus, in the frontend AND the backend** |
| 3 | Report handling of existing mixed orders | Keep as is |
| 4 | Existing mixed orders | Leave as they are (no clean-up) |
| 5 | Adding an item from another menu to a running order | NOT asked by the owner; open question for intake |
| 6 | Shift table | Frontend lists only FREE tables (`ShiftTableModal`), so it should not create mixed orders; backend to confirm |
| 7 | Priority / client / assignee / risk | **P1 / ALL clients / Abhishek for everything / HIGH risk, full gates** (decided at intake 2026-12-21) |
| 8 | Backend dependency | **Frontend gate does not wait for backend**; backend rule still requested in parallel |
| 9 | Scope | Merge + item transfer + room moves (room to table, split room items). Adding items from another menu: OUT (owner: one assigned menu per user) |

## CR-583 Gate 2 decisions (2026-12-21)
| ID | Decision |
|---|---|
| OD-583-01 | Menu cannot be determined: allow (fail-open) |
| OD-583-02 | Adding items of another menu: separate follow-up |
| OD-583-03 | Transfer to room: separate CR |
| OD-583-04 | Blocked targets: hidden (existing list filters already hide non-eligible orders) |
| OD-583-05 | Already-mixed order: block new items into it |

## 2026-12-24 — reports intake and release set (owner)
| # | Decision | Answer |
|---|---|---|
| 1 | CR-583 | **PARKED.** Merge/transfer between menus is allowed; an order with several menus comes from the backend as `food_for: "Multiple"` and is shown as "Multiple" in Orders (Beta). Supersedes CR-576 decision 1 ("one menu per order") |
| 2 | Release set | CR-576, CR-582, BUG-767 **+ BUG-768 (Payments daily split) + CR-584 (Item Ledger Menu)** |
| 3 | Gaps registered | BUG-768, CR-584, BUG-769 (Orders (Beta) PDF empty), BUG-770 (KPI zero over 31 days). BUG-769/770 are not in the release |
| 4 | Two-menu row fix | Inside CR-584 (not a separate item) |
| 5 | CR-584 scope | Menu filter **and** Menu column (table and downloads) |
| 6 | Client / assignee | All clients, Abhishek |
| 7 | Order #000323 | Manual test order cancelled in the database; test-data exception, no action |
