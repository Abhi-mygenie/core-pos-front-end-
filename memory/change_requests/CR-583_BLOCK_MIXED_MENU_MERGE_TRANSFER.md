# CR-583 — Block merge / transfer of items between orders of different food menus (Intake)

**Status:** GATE_1_INTAKE_COMPLETE · **Date:** 2026-12-21 · **Intake agent:** ALPHA v0.7 Role 1 · **Type:** CR (new business rule)
**Sprint:** `dec_sprint` · **Related:** CR-576 (report by food menu), BUG-372 (merge/shift buttons from dashboard), BUG-066 (no item transfer to room), BUG-271 (prepaid excluded), CR-163 (room → table food move), **BUG-656** (edit lock also gates food transfer in `OrderEntry.jsx`: conflict-adjacent), **BUG-470** (permission checks `merge_table` / `food_transfer` in `OrderEntry.jsx`)

## Request (owner, 2026-12-21)
Order #000340 became a mixed-menu order (a `kop` item + a `Normal` item) after a merge/transfer. The owner wants **merge and item transfer restricted when the items belong to different food menus**, in the **frontend** (and the backend should also refuse). The report side stays as is (no "Mixed" label, no split). Existing mixed orders stay.

## Classification
| Field | Value |
|---|---|
| Type | CR |
| Area (exact list value) | `Menu / Order Entry` (primary user mental model: order-taking flow, merge/transfer) |
| Priority / severity | **P1 — HIGH** (owner agreed; no money loss, but menu totals/reports get wrong data; no workaround other than avoiding the merge) |
| Risk | **HIGH** — touches `OrderEntry.jsx` and `orderTransform.js` (R5 hotspots) and the order flow; no tax/settlement/print logic. Full gates, no fast lane |
| Client | **ALL** |
| Assignee | **Abhishek, for everything** (auto-routed: area `Menu / Order Entry`, not backend-blocked per owner, so the decision tree gives Abhishek; owner confirmed) |
| Routing reason | Area Menu / Order Entry; frontend work not blocked at backend (owner: frontend gate proceeds without waiting) → Abhishek |
| Process required | FAST LANE eligible? **NO** (HIGH risk, R5 hotspots) |
| Backend dependency | **PARALLEL, not blocking.** Owner: "we will not wait for backend, the frontend gate we can implement". The backend brief stays open (`backend_briefs/BACKEND_BRIEF_CR-583_MIXED_MENU_BLOCK_2026-12-21.md`, not yet sent) so the backend also rejects mismatched merge/transfer |
| Risk reason | R5 hotspot files (`OrderEntry.jsx`, `orderTransform.js`) + order flow; no tax/settlement logic (R6 not triggered) |
| Code reality | **NONE** (no menu check in `MergeTableModal.jsx`, `TransferFoodModal.jsx`, `OrderEntry.jsx` `handleMerge`/`handleTransfer`) |
| Duplicate check | **DISTINCT**, RELATED to CR-576 (source), BUG-372 (same merge/shift UI entry points), BUG-066/BUG-271 (existing exclusion rules in the same modals), CR-163 (room → table food move) |

## Expected behaviour (CR)
When an order or item would be moved or merged into an order that holds items of a different food menu, the POS must not allow it: the target is hidden or disabled with a short reason in the merge and transfer screens (and the room-move screens in scope), and nothing is sent to the backend. If the backend also refuses, its message is shown. Orders of the same menu (compared case-insensitively) behave exactly as today. Reference: order #000340 (real mixed order) and the investigation doc; no old-POS or competitor reference.

## Scope (owner answer)
**IN:** (1) merge orders (`MergeTableModal` → `transfer-order`), (2) transfer one item to another order (`TransferFoodModal` → `transfer-food-item`), (3) **room moves**: room → table food move (CR-163) and **split room items** (`SplitRoomItemsModal` → `split-room-order`, `handleMove...` in `OrderEntry.jsx`); planning must also decide about "to room" whole-order transfer (`order-shifted-room`) as part of "room moves".
**CHECK ONLY (no change expected):** shift table (`ShiftTableModal` offers FREE tables only).
**OUT:** adding items from another menu to a running order. Owner reason: "user is assigned one menu only, he cannot add like this". **Verified in code:** each employee has a single `assign_food_menu` and the backend filters the product list to it (`MenuContext.jsx`, `AuthContext.jsx`, BUG-598), so one employee cannot pick items from two menus.
**Unverified assumption for Planning (R12):** the same running order can still be edited by two employees with different assigned menus (employee A opens the order, employee B adds an item). That would also produce a mixed order and is not covered by "one menu per user". Planning must ask the owner whether to include or accept that.
**OUT:** cleaning existing mixed orders; changing the report; Insights/Phase 2 of CR-576.

## Blast radius (measured)
- `grep` of the merge/transfer/shift symbols (`MergeTableModal`, `TransferFoodModal`, `ShiftTableModal`, `MERGE_ORDER`, `TRANSFER_FOOD`, `ORDER_TABLE_SWITCH`, handlers): **24 references in 10 non-test files** (`OrderEntry.jsx`, 3 modals, `SplitRoomItemsModal.jsx`, `index.js`, `constants.js`, `tableTransform.js`, `roomService.js`; `SettlementPanel.jsx` matched only on an unrelated waiter-money "transfer").
- Estimated files to change: `components/order-entry/OrderEntry.jsx` (R5), `MergeTableModal.jsx`, `TransferFoodModal.jsx`, `SplitRoomItemsModal.jsx`, `api/transforms/orderTransform.js` (R5; today it keeps `food_details` tax/unit/discount but **not `food_for`**), possibly `api/transforms/tableTransform.js`, `roomService.js`, a new small helper + unit tests.
- Hotspot files touched: **YES** (`OrderEntry.jsx`, `orderTransform.js`). Scope: **LARGE (6+ files)**.
- No existing tests for merge/transfer/shift modals were found under `__tests__`.

## Evidence
- Screenshot: not provided (owner described it in chat).
- Steps to reproduce: place items from two menus in two orders (employee with menu A and employee with menu B), then merge/transfer one into the other. Real example: order #000340 (id 1579560).
- Data: `evidence/CR-583/order_000340_mixed_menu_evidence.json` (item-level menus and timeline, sanitised) and `investigations/CR-576_ORDER_340_MIXED_MENU_INVESTIGATION_2026_12_21.md`.
- Source: OWNER-REPORTED (+ agent verified on preprod API). Confidence: **CONFIRMED**.

## Owner decisions (locked)
See `control/OWNER_DECISIONS_CR576_CR583_2026_12_21.md`. New today: P1; client ALL; assignee Abhishek for everything; risk HIGH, full gates; frontend gate not waiting for backend; scope = merge + item transfer + room moves; adding items out (one menu per user).

## Risks the planner must weigh
1. A frontend-only gate can be bypassed (other devices/old app, direct API); backend rule still wanted in parallel.
2. The frontend does not currently hold each order item's menu (`orderTransform.js` drops `food_for`); the running-order and single-order responses do carry `food_details.food_for` per line (verified on preprod). Planning must confirm the same field arrives on the running orders list used by the modals, or the check will have no data.
3. Order menu for an **empty** order, **aggregator** orders, and orders whose lines have different spellings of the same menu (case, e.g. `normal` vs `Normal`): compare case-insensitively.
4. Message wording (plain, per menu names), and what to do when a check cannot be made (data missing): block or allow? (owner decision at planning).
5. Multi-select merge: the app calls the API once per selected source; the rule must work when several sources of different menus are selected at once.

## Open questions for Planning (Gate 2)
1. Include the "two employees with different menus edit one order" path? (see scope note)
2. Room moves: exact list (room → table food move, split room items, whole order to room via `order-shifted-room`).
3. Behaviour when the item/order menu is unknown.
4. How the UI shows blocked targets (hide vs disable with reason), and the exact text.

## Next step
Planning agent (Role 2): Gate 2 Impact Analysis for CR-583, then Gate 3 plan, then owner Gate 4. Handover: `handover/INTAKE_HANDOVER_CR-583_MIXED_MENU_BLOCK_2026_12_21.md` (updated with the intake results below).
