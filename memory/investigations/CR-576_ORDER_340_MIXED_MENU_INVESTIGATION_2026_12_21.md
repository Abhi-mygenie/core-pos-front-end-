# CR-576 investigation: order #000340 (mixed-menu order after merge/shift) — 2026-12-21

**Role:** Investigation (read-only; no code changed). **Trigger:** owner: "orders taken from different menus; if I merge or shift the table the orders get merged and the filter may not work properly. Example: order id 340. What exactly happened and how are you showing it?"

## What happened to order #000340 (preprod, outlet "The Goan Kitchen", API ids)

| Order | Time (21 Dec) | Items | Menu of each item | Amount | Status |
|---|---|---|---|---|---|
| #000334 (id 1579550) | 10:26 | nol | Normal | ₹100 | queue / unpaid |
| #000338 (id 1579558) | 11:42:08 | korean gimchi | **kop** | ₹100 | queue / unpaid |
| #000339 (id 1579559) | 11:42:19 | (none left) | - | ₹0 | **cancelled** (its item was moved) |
| **#000340 (id 1579560)** | 11:43:16 | **korean gimchi** (line created 11:42:19) **+ nol** (line created 11:43:16) | **kop** + **Normal** | **₹200** | queue / unpaid |

Source: `get-single-order-new` for ids 1579560/58/50/59 (item-level `food_details.food_for`) and the Beta report row for 000340.

Reading: the korean gimchi line in #340 carries the creation time of #339 (11:42:19), and #339 is now cancelled with zero items. So #339's item was moved into #340 (merge / table shift), and a second item (nol, Normal) was added at 11:43:16. **#340 is therefore a mixed-menu order: one Kop item (₹100) and one Normal item (₹100).**

## How the report shows it

| Place | What it shows | Is it right? |
|---|---|---|
| Report row (list API) | `food_for: "Normal"`, amount ₹200, food_name "korean gimchi (1.000), nol (1.000)" | Order-level label only; backend picks ONE of the items' menus (backend reply, "Mixed-menu orders: not handled", owner decision #1) |
| Menu column on screen | `Normal` pill | Misleading for the Kop item |
| Menu chips | Normal chip includes the full ₹200; Kop chip does not include the ₹100 Kop item | Kop under-reported by ₹100, Normal over-reported by ₹100 |
| Menu filter = kop | #340 is **hidden** | Kop item exists in this order but cannot be found by Kop filter |
| Menu filter = Normal | #340 shown with its full ₹200 | Over-counts Normal |
| Excel "Food Menu" | `Normal` (same as list) | Same limitation |
| #339 (cancelled, no items) | `Normal`, ₹0 | Harmless; backend default for orders without items |

The frontend is doing exactly what the contract allows: it only receives one value (`food_for`) per order and uses it as is. It cannot see the items' menus. Nothing is wrong in the new code; the gap is in the data we get (and in the owner's earlier decision to defer mixed orders).

## Why it will keep happening
Any order that ends up with items from two menus (merge orders, shift table, adding an item from another menu to a running order) becomes mixed. Backend returns only one menu for it, so menu totals are only exact for single-menu orders.

## Options

| Option | What changes | Effort | Result |
|---|---|---|---|
| **A. Backend adds per-menu breakdown per row (recommended)** | Each row gets, e.g., `food_for_items: [{food_for: "kop", amount: 100}, {food_for: "Normal", amount: 100}]` (or at least `food_for_list` + item amounts). Frontend: Menu column shows "Mixed" with a tooltip (Kop + Normal); Menu filter matches an order if any of its menus matches; chips split amounts by item so Kop = ₹100 and Normal = ₹100; chips still add up to the page total | Backend: small-medium. Frontend: ~half a day + QA | Exact totals, mixed orders visible under every menu they belong to |
| B. Backend adds only a "Mixed" marker (`food_for = "Mixed"` + `food_for_list`) | Frontend shows a "Mixed" pill, a separate "Mixed" chip with the whole order amount, filter matches any listed menu | Backend: small. Frontend: ~half a day | Honest labelling, but amounts of mixed orders are not split by menu |
| C. Frontend guesses from item names | Parse `food_name` and look names up in the product list | Fragile (names repeat, product list is filtered by employee menu); previously rejected | Not recommended |
| D. Keep as is, document | No change | None | Menu totals are off for every mixed order |

## Questions for the backend (for Option A/B)
1. Which item's menu is used today when an order is mixed (first, last, most expensive)? Here it chose Normal, the later-added item.
2. Can each report row also return the per-item breakdown (menu + item amount including tax rules) or at least the list of menus?
3. Does merge/shift keep each item's original menu on the moved line? (Probe says yes: the moved korean gimchi line still has `kop`.)
4. Excel: "Food Menu" for a mixed order, show "Mixed (kop, Normal)"?

## Status
Not a regression and not a code defect in CR-576 Phase 1. It is the known "mixed-menu orders not handled" limitation, now confirmed on real data. Needs an owner decision (A/B/C/D) and a backend change before any frontend work. No code changed.

## Owner decision (2026-12-21)
Report: **keep as is** (option D). Prevent the cause instead: block merge / transfer of items between orders with different menus in the **frontend and the backend**. Registered as **CR-583** (GATE_1_INTAKE, backend-blocked); backend brief at `backend_briefs/BACKEND_BRIEF_CR-583_MIXED_MENU_BLOCK_2026-12-21.md`.
