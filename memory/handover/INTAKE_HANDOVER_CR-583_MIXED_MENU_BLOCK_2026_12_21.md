# Intake Handover — CR-583 (block mixed-menu merge / transfer) — 2026-12-21

**From:** CR-576 session (Planning / Implementation / QA / Investigation) **To:** the INTAKE agent (Role 1) who will formally register this change.
**Do not code.** Follow `control/INTAKE_WORKFLOW.md` and Role 1 of `control/AGENT_PROMPT_ALPHA.md` (Steps 0a, 0b, 1, 1b, 1c, 2, 3, 4).

## State
- A **stub** was already put in `registry.json` and `CR_REGISTRY.md` as **CR-583** (`GATE_1_INTAKE — frontend scope mapped, BACKEND-BLOCKED`). It has no intake doc, no client, no confirmed assignee/priority. **Adopt and complete it** (do not create a second ID). IDs CR-577..582 already belong to other items; CR-583 was the next free number when checked.
- Intake doc to write: `/app/memory/change_requests/CR-583_BLOCK_MIXED_MENU_MERGE_TRANSFER.md`.

## The change in one paragraph
Owner wants **merge and transfer of items between orders blocked when the items belong to different food menus**, enforced in the **frontend and in the backend**. Trigger: order **#000340** became a mixed order (a `kop` item + a `Normal` item) after a merge/transfer, so the new Orders (Beta) menu report (CR-576) counts the whole ₹200 as `Normal`. Owner chose to keep the report as is and prevent the cause instead. Existing mixed orders stay.

## Owner decisions already made (do not re-ask)
See `control/OWNER_DECISIONS_CR576_CR583_2026_12_21.md`: root cause confirmed; block in frontend + backend; report keeps as is; existing mixed orders untouched.

## Ask the owner (Step 1 questions still open)
1. Describe / classify: Feature (new rule) or bug? (suggest: CR, order-flow rule).
2. **Priority:** suggest P1 (stops wrong menu totals and wrong sales-by-menu data from being created; no money loss). Owner to confirm.
3. **Client:** ALL, or only restaurant 69 / which clients use multiple menus?
4. **Assignee (auto-route):** area Order Entry/Tables + backend-blocked → by the table in the prompt that is **Gyan**; frontend part later Abhishek. Owner to confirm.
5. **Risk:** suggest **HIGH** (touches `OrderEntry.jsx`, an R5 hotspot, and order flow; no tax/settlement logic). Process = full gates, no fast lane.
6. Scope questions: (a) include **adding an item from another menu to a running order**? (the third source of mixed orders; not asked yet); (b) exact wording of the frontend message; (c) if both orders are empty or aggregator.

## Step 0a/0b notes (already checked, re-verify)
- **Code reality: NONE.** Grep: no menu check exists in `MergeTableModal.jsx`, `TransferFoodModal.jsx`, `OrderEntry.jsx` `handleMerge` / `handleTransfer` / `handleShift`.
- **Duplicate check: DISTINCT, RELATED to CR-576** (report by food menu). Also check `registry.json`/`BUG_TRACKER.md` for existing merge/transfer items (BUG-271 prepaid exclusion in these modals, BUG-066 rooms) and CR-576 follow-ups before registering.
- **Blast radius (my estimate, intake to re-measure):** MEDIUM, 4-5 files: `components/order-entry/OrderEntry.jsx` (R5 hotspot), `MergeTableModal.jsx`, `TransferFoodModal.jsx`, `api/transforms/orderTransform.js` (R5 hotspot: must carry `food_for` per item; today it keeps `food_details` tax/unit/discount but not `food_for`), maybe `ShiftTableModal.jsx` (check only).
- **Backend-blocked: YES.** Brief ready at `backend_briefs/BACKEND_BRIEF_CR-583_MIXED_MENU_BLOCK_2026-12-21.md` (copy-ready message at the top). **It has NOT been sent**: I have no channel to backend; owner must forward it. Backend reply is **pending**; store it in `backend_replies/CR-583_BACKEND_REPLY_<date>.md`.

## Evidence (Step 2)
- `evidence/CR-583/order_000340_mixed_menu_evidence.json` (sanitised, item-level menus, timeline).
- `investigations/CR-576_ORDER_340_MIXED_MENU_INVESTIGATION_2026_12_21.md` (full explanation, options A-D).
- Source: AGENT-DISCOVERED from owner report; Confidence: **CONFIRMED** (item-level API data on preprod).
- Probe tool: `evidence/CR-576/probe_food_for.py` (credentials only from environment; owner shares test logins in chat, never store them).

## Key facts the next agents need
- Item menu per line is in `get-single-order-new` → `orders.orderDetails[].food_details.food_for`.
- Endpoints: transfer item `POST /api/v2/vendoremployee/order/transfer-food-item` (`source_order_id`, `target_order_id`, `food_item_id`); merge `POST .../order/transfer-order` (`source_order_id`, `target_order_id`, one call per selected source); shift table `POST .../order/order-table-room-switch` (`order_id`, `old_table_id`, `new_table_id`, `order_edit_count`).
- Shift table: frontend only offers FREE tables, so it should not make mixed orders; backend must confirm.
- Existing exclusion rules in the modals: prepaid orders excluded (BUG-271), rooms excluded for food transfer (BUG-066), merge limited to dine-in/walk-in.
- Backend end-date quirk (a `D..D` range can return nothing) matters for any report-based testing.
- Testing agent is mandatory later for this change (owner rule applies only to the CR-576 deployment session). The Gate 2 planning agent should also decide how the frontend learns each order's menu without another API call (needs `food_for` on order items).

## Not done / pending
- Backend brief not sent; reply pending.
- Intake doc, client, assignee, priority, risk confirmation, registry fields (`client`, `assignee`) not set by an owner.
- No code changed for CR-583.

## Related finished work (context only)
CR-576 Phase 1 is `GATE_5B_QA_PASS` (see `test_reports/QA_REPORT_CR-576_2026-12-21.md`). Open follow-ups outside CR-583: empty PDF export bug (not registered), backend end-date quirk question, one real sample each of lowercase `normal` and custom menu names, Gate 6 owner smoke.

---
## UPDATE — INTAKE COMPLETE (2026-12-21, intake agent)
Intake doc: `change_requests/CR-583_BLOCK_MIXED_MENU_MERGE_TRANSFER.md`. Registry + CR_REGISTRY updated (status `GATE_1_INTAKE_COMPLETE`).
- Priority **P1**, risk **HIGH** (full gates), client **ALL**, assignee **Abhishek for everything** (owner override), frontend gate **not blocked on backend** (backend brief parallel, still not sent).
- Scope IN: merge, item transfer, room moves (room to table, split room items; decide "whole order to room" in planning). OUT: adding items (one menu per user: verified), cleaning old mixed orders, report change.
- Blast radius LARGE (~24 refs / 10 files; hotspots `OrderEntry.jsx`, `orderTransform.js`). Duplicate check DISTINCT (related CR-576, BUG-372, BUG-066, BUG-271, CR-163).
- **Next agent = PLANNING (Role 2): Gate 2 Impact Analysis.** First checks: (1) does the running orders list that feeds the Merge/Transfer modals carry `food_details.food_for` per line, and does `orderTransform.js` need to keep it; (2) the "two employees with different menus edit one order" question; (3) room move code paths (`SplitRoomItemsModal`, room → table, `order-shifted-room`); (4) behaviour when the menu is unknown; (5) no existing tests for these modals.
- Evidence and the preprod probe tooling are in `evidence/CR-583/` and `evidence/CR-576/probe_food_for.py` (credentials only from environment; owner gives test logins in chat).
