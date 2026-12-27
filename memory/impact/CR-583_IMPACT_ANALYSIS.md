# Impact Analysis - CR-583
## Block merge / transfer of items between orders of different food menus (frontend gate; backend rule in parallel)

**Date:** 2026-12-21 · **Planning agent:** ALPHA v0.7 Role 2, Gate 2 only (no plan, no code) · **Sprint:** `dec_sprint`
**Risk:** HIGH (R5 hotspot `OrderEntry.jsx`, order flow; no tax/settlement/print logic, R6 not triggered) · **Priority:** P1 · **Client:** ALL · **Assignee:** Abhishek
**Inputs read:** `change_requests/CR-583_BLOCK_MIXED_MENU_MERGE_TRANSFER.md`, `CR-583_INTAKE_VALIDATION_2026_12_21.md`, `investigations/CR-576_ORDER_340_*`, `evidence/CR-583/*`, `OrderEntry.jsx`, `MergeTableModal.jsx`, `TransferFoodModal.jsx`, `SplitRoomItemsModal.jsx`, `orderTransform.js`, `MenuContext.jsx`, `orderService.js`; preprod probes (read-only, 2026-12-21).

---

## Answers to the three questions you asked

### 1. Where does the menu data live?

| Place | Has each item's menu? | How we know |
|---|---|---|
| Running orders list `GET /api/v1/vendoremployee/pos/employee-orders-list` (feeds `OrderContext.orders` → the Merge and Transfer modals) | **YES**, `orderDetails[].food_details.food_for` | Probe: 18 running orders, every line has `food_for` (`kop` / `Normal`) |
| Single order `get-single-order-new` (socket updates) | **YES** | Probe (CR-576 investigation) |
| `fromAPI.order` in `orderTransform.js` | The raw lines are **already kept** as `order.rawOrderDetails` (L478), so `food_for` is reachable on every order in context **without editing `orderTransform.js`** | Code read |
| `fromAPI.orderItem` (the mapped cart-style item) | **NO**: it keeps tax/unit/discount flags but not `food_for` | Code read (L110-165) |
| Product list (`productTransform` → `foodFor`, filtered in `MenuContext` by the employee's `assign_food_menu`) | Yes for catalog products, but not usable for placed order lines | Code read |

Consequence: the menu of any order = the set of menus in `order.rawOrderDetails` (ignoring cancelled lines and the room "Check In" marker). The menu of the item being transferred = its line in the current order's `rawOrderDetails`, found by line id. **No change to `orderTransform.js` is needed**, which keeps an R5 file out of scope. Today 17 of 18 running orders on preprod are single-menu; **#000340 is the only mixed one** (`Normal` + `kop`). Orders #341-#346 are all `kop`: a second menu is now in daily use, so the situation will repeat.

### 2. The "two employees with different menus" question (add-item path)

- Code: the product list is filtered by the **logged-in employee's** menu (`MenuContext.jsx` L101-110, BUG-598). Nothing compares an item with the **menu of the order being edited**, and the running orders list is shared by all staff. So employee B (menu kop) can open employee A's order (menu Normal) and add a kop item: **mixed order, no guard exists today.**
- Real-data hint that "one menu per user" is not permanent: employee 5865 owns both #000334 (`Normal`, 10:26) and #000338 (`kop`, 11:42), so an employee's assigned menu changes over time and an order started under the old menu can receive items from the new one.
- So the owner's reason for excluding "adding items" is **only partly true**: it blocks one person from mixing menus at one moment, it does not stop mixing across people or across a menu change. This is outside the owner's scope decision, so it is raised as decision **OD-583-02** (recommended: separate follow-up, not Phase 1).

### 3. BUG-656 conflict (CR-489 edit lock) — checked in today's code

| BUG-656 / CR-489 lines in `OrderEntry.jsx` | Effect on this CR |
|---|---|
| L368 `isEditLocked`; L2112 / L2124: **Shift** and **Merge** buttons are hidden when locked; L3030: `canFoodTransfer && !isEditLocked` | Entry gating already done and stays as is. CR-583 adds checks **inside** the two modals, after the user has opened them, so there is no overlap in lines or behaviour |
| L824, L966, L1260, L1687: guards on add / customise / update / place | Not touched |
| BUG-470 (open, permission gating of cart mutations; permissions `merge_table`, `food_transfer` already read) | Same file, different lines. Adjacent only |
Verdict: **CONFLICT-ADJACENT, not blocking.** Rules: do not alter the existing `isEditLocked` expressions; re-read the file at implementation entry (BUG-470 may land first).

---

## Code reality
**NONE.** No menu comparison exists in `MergeTableModal`, `TransferFoodModal`, `SplitRoomItemsModal`, `handleMerge`, `handleTransfer`, `handleShift`.

## The flows (what each does today, can it create a mixed order?)

| Flow | Code | Direction | Can it mix menus? | In this CR |
|---|---|---|---|---|
| **Merge** | `MergeTableModal` → `handleMerge` (L1562) → `transfer-order`, one call per selected source | **Current order = target**; selected orders (dine-in / walk-in, not prepaid) are absorbed into it | **YES** | **IN** |
| **Item transfer** | `TransferFoodModal` → `handleTransfer` (L1504) → `transfer-food-item` | One item from the current order to **an existing occupied order** (no free tables in this modal) | **YES** | **IN** |
| **Shift table** | `ShiftTableModal` → `handleShift` → `order-table-room-switch` | Whole order to a **free** table | **NO** (target is empty) | No change; backend to confirm it never targets an occupied table |
| **Split room items** (CR-163) | `SplitRoomItemsModal` → `handleSplitRoomItems` (L1529) → `split-room-order` | Selected lines go to a **free table or a new "Room rN" order** | **NO** (destination is new/empty) | **No change needed**: it can only split, never combine |
| **Transfer to room** (whole order into a room) | `CollectPaymentPanel.jsx` payment method `transferToRoom` → `order-shifted-room` (OrderEntry L2445) | Whole table order into the room's **existing** order | **YES, probably** (room order may hold other menu items) | Not in the owner's list. It sits in **`CollectPaymentPanel`, an R5 hotspot and a payment flow** → decision **OD-583-03** |
| **Add item** (see answer 2) | `addToCart` | Employee's menu vs order menu | **YES** | **OUT** unless owner decides (OD-583-02) |

So of the owner's "room moves", **"room to table" and "split room items" cannot mix menus** (the destination is always a new/free order). Only **transfer to room** can, and it lives in the payment panel.

## Data-flow trace for the Phase 1 gate
`OrderContext.orders` (each with `rawOrderDetails`) → `OrderEntry` passes `orders`, `currentTable` (and `transferItem`) to the modals → modal computes menu sets with a small helper → targets with a different menu are disabled with a reason → user can only confirm a compatible choice → the existing API call is unchanged. If the backend later refuses, the existing `err.readableMessage` toast shows its text (a friendlier `MENU_MISMATCH` message can be added once the code is confirmed by backend).

## What will change (proposed, Phase 1 = merge + item transfer)

| File | Change | R5? |
|---|---|:--:|
| NEW `src/utils/menuGuard.js` | pure helpers: order menu set (exclude cancelled lines and the "Check In" marker), item menu by line id, compatibility check (case-insensitive, reuse `menuKey` from `utils/foodMenu.js`) | no |
| NEW `src/__tests__/utils/menuGuard.cr583.test.js` | unit tests | no |
| `MergeTableModal.jsx` (285 lines) | in the existing `occupiedOrders` filter, drop orders whose menu differs from the current order (and drop everything if the current order is mixed) | no |
| `TransferFoodModal.jsx` (254 lines) | in the existing `occupiedOrders` filter, drop orders whose menu differs from the item's menu, and drop mixed orders | no |
| `OrderEntry.jsx` | at most 1-3 lines: pass the item's line data (or the current order) into `TransferFoodModal`, and map a `MENU_MISMATCH` error to a clear message | **YES** (small, additive) |
| `orderTransform.js` | **not touched** (`rawOrderDetails` is enough) | avoided |
| `CollectPaymentPanel.jsx` | **not touched** unless OD-583-03 = include | avoided |

**WILL NOT touch:** tax / bill / settlement code, `AppProviders.jsx`, `ShiftTableModal.jsx`, `SplitRoomItemsModal.jsx` (no change needed), reports, `OrderContext` structure, localStorage keys.

## Conflict pre-check
| File | Owners (FILE_OWNERSHIP) / open items | Verdict |
|---|---|---|
| `OrderEntry.jsx` | many (BUG-656, BUG-470, CR-523, ...) | CONFLICT-ADJACENT; edit budget kept to a few lines; re-verify anchors at entry |
| `MergeTableModal.jsx`, `TransferFoodModal.jsx` | BUG-271 (prepaid exclusion), BUG-066 (rooms) | Same list-building code. Keep their filters, add menu check after them |
| `utils/foodMenu.js` | CR-576 (QA PASS) | Import `menuKey` only; no edit |

## Risks
| # | Risk | Level | Mitigation |
|---|---|---|---|
| 1 | `orders` in context is stale (socket lag), so a frontend check can pass while the server state differs | MEDIUM | Backend rule is still the real guard (brief v2 pending); show server message if rejected |
| 2 | A menu of an order is unknown (line without `food_for`, empty order) | MEDIUM | Owner decision OD-583-01 |
| 3 | Frontend-only gate is bypassable (older app version, other device) | MEDIUM | Backend brief |
| 4 | Order already mixed (like #340) as target or source | LOW-MED | Rule: a mixed order cannot receive anything new; moving a single item out of it is allowed if the target matches that item |
| 5 | Multi-select merge: two selected sources of different menus | LOW (resolved by design) | Hiding mismatching orders means every listed source already matches the current order |
| 6 | R5 file edit (`OrderEntry.jsx`) | MEDIUM | 1-3 additive lines; regression checklist for merge/transfer/shift/edit-lock |
| 7 | No existing tests for these modals | MEDIUM | New unit tests for the helper; browser checks on preprod (orders #338 kop and #334 Normal exist for testing) |
| 8 | Employee menu changes over time (employee 5865) | LOW | Compare menus from the **order lines**, never from the employee |

R6 (financial logic): no tax/service/discount/round-off/billing/print semantics change.

## Owner decisions (R3) — ANSWERED 2026-12-21

| ID | Decision | Effect on the plan |
|---|---|---|
| OD-583-01 | Menu cannot be determined → **allow (fail-open)** | Helper returns "compatible" when either side has no known menu; backend rule is the strict guard |
| OD-583-02 | Adding an item of another menu to an existing order → **separate follow-up** | Not in CR-583; needs its own CR (R5 `addToCart`) |
| OD-583-03 | Transfer to room (payment panel) → **separate CR** | `CollectPaymentPanel.jsx` untouched; room to table and split room items need no change (cannot mix) |
| OD-583-04 | Blocked targets → **hidden, not shown** ("these checks already exist": the lists already hide prepaid orders, rooms, etc.) | Add the menu check to the same `occupiedOrders` filters in both modals; no disabled state or reason text. Trade-off accepted by owner: staff will not see why a table is missing |
| OD-583-05 | Already-mixed order → **block new items into it** | A mixed order is never a valid target; moving one item OUT of it to a matching order stays allowed |
| Assignee / priority / risk | Abhishek / P1 / HIGH (from intake) | unchanged |

**Merge selection rule (follows from the above):** the list shows only orders whose menu equals the current order's menu; if the current order is mixed, the list is empty. Because every listed source already matches the current order, any combination the user selects is single-menu, so no extra selection logic is needed. Item transfer: list only orders whose menu equals the item's menu (and are not mixed).

## Out of scope
Report changes, cleaning existing mixed orders, shift table, split room items, the add-item guard (follow-up CR), transfer to room (separate CR), backend implementation, `orderTransform.js`, `CollectPaymentPanel.jsx`.

**Follow-ups the owner asked for as separate items (to be registered by Intake when wanted):** (1) guard against adding an item of another menu to an existing order (two employees / employee menu change; R5 `addToCart`); (2) transfer to room across menus (payment panel).

## Handover
```
Planning complete: CR-583 (Gate 2 Impact Analysis)
Code reality: NONE · Risk: HIGH
Files WILL change: NEW utils/menuGuard.js (+test), MergeTableModal.jsx, TransferFoodModal.jsx, OrderEntry.jsx (1-3 lines)
Files WILL NOT touch: orderTransform.js, CollectPaymentPanel.jsx (unless OD-583-03), ShiftTableModal, SplitRoomItemsModal, tax/bill logic
Findings: menu data is already on every order (rawOrderDetails); add-item path is NOT closed by "one menu per user"; BUG-656 = adjacent, no overlap; room-to-table and split-room cannot mix, transfer-to-room can
Owner decisions: OD-583-01..05 ALL ANSWERED (allow if unknown; no add-item guard; no transfer-to-room; hide blocked targets; mixed order takes nothing new)
Next: Gate 3 Implementation Plan, then Gate 4 GO
```
