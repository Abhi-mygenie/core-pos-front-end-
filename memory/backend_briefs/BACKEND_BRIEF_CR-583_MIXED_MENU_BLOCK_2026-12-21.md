# Backend brief — CR-583: do not allow mixed-menu orders through merge / transfer (2026-12-21)

**Status:** UPDATED 2026-12-21 (v2: room moves, error format, add-item question, P1, not blocking) — READY TO SEND. I (the agent) have no channel to the backend team, so the owner must forward the text below. Reply is **PENDING**; record it in `backend_replies/CR-583_BACKEND_REPLY_<date>.md`.

---
### Message to send (copy / paste)

> **Subject: POS: stop orders from mixing food menus (merge, item transfer, room moves)** — priority P1, not blocking the POS screen change
>
> On preprod (restaurant 69, The Goan Kitchen) order **#000340** (id 1579560) ended up with two items from two different menus: *korean gimchi* (menu `kop`, ₹100) and *nol* (menu `Normal`, ₹100). It happened after an item/order was moved between orders (the gimchi line carries the creation time of order #000339, which is now cancelled and empty). The report can only show one menu per order, so menu totals are wrong for such orders. Decision: **stop mixed orders from being created**. The POS app will block these actions on the screen (we are building that now and will NOT wait for you). Please add the same rule on the server so it also holds for other devices and older app versions.
>
> **Rule:** an order may only contain items of one menu (`food_details.food_for`, compare case-insensitively). A move that would put two menus in one order must be refused.
>
> Please confirm / implement, endpoint by endpoint:
> 1. **`POST /api/v2/vendoremployee/order/transfer-food-item`** (`source_order_id`, `target_order_id`, `food_item_id`): refuse when the item's menu differs from the menu of the items already in the target order.
> 2. **`POST /api/v2/vendoremployee/order/transfer-order`** (merge; `source_order_id`, `target_order_id`; the app calls it once per selected source): refuse unless both orders have the same single menu.
> 3. **Room moves (now in scope):**
>    a. **`POST /api/v2/vendoremployee/order/split-room-order`** (`order_id`, `order_detail_ids`, `customer_name`, `remark`, optional `target_table_id`): when it moves items from a room order to a walk-in or to a table order, refuse if the menus differ.
>    b. **`POST /api/v2/vendoremployee/order/order-shifted-room`** (whole order moved to a room: `order_id`, `room_id`, payment): same rule against the room's existing order.
>    c. Which endpoint does the **room → table food move** (CR-163) use? Same rule please.
> 4. **`POST /api/v2/vendoremployee/order/order-table-room-switch`** (shift table; `order_id`, `old_table_id`, `new_table_id`, `order_edit_count`): our screen only offers FREE tables. Can this API ever put an order onto a table that already has an order? If yes, same rule.
> 5. **Adding items to a running order.** The POS only shows each employee the products of their single `assign_food_menu`, so one employee cannot mix menus. But two employees with different assigned menus can open the same running order. Does the backend already stop employee B (menu kop) from adding an item to an order that employee A (menu Normal) started? If not, please add the same rule to the add/update-order endpoint. (Owner has not decided whether this is in scope for the POS screen; we need to know the current backend behaviour.)
> 6. **Error format:** HTTP 4xx with a stable machine field and the two menu names, e.g. `{"code":"MENU_MISMATCH","message":"…","order_menu":"Normal","item_menu":"kop"}`, so the app can show a precise message instead of a generic one.
> 7. **Empty orders:** which menu applies when an order has no items (we saw `Normal` for a cancelled empty order)? An empty target order should accept any menu.
> 8. **Aggregator orders** always report `Aggregator`: please confirm they can never be merged with POS orders.
> 9. **Existing mixed orders** (like #000340): we leave them as they are. OK? And which menu does the report use for a mixed order today (first item, last item, other)? Here it chose `Normal`, the later-added item.
> 10. When can this be on preprod, and can we get one failing example per endpoint to test against?
---

## Facts for the backend (read-only, verified on preprod 2026-12-21)
- Item-level menu is in `get-single-order-new` → `orders.orderDetails[].food_details.food_for` (`kop`, `Normal`).
- The moved line keeps its original menu (`kop`), so the data needed for the check exists on both sides.
- Evidence: `evidence/CR-583/order_000340_mixed_menu_evidence.json`; investigation: `investigations/CR-576_ORDER_340_MIXED_MENU_INVESTIGATION_2026_12_21.md`.

## Frontend facts (for planning, not for backend)
**Update 2026-12-21 (after intake):** scope now includes room moves (split room items, room → table; "whole order to room" to be decided in planning), priority P1, assignee Abhishek, frontend gate proceeds without waiting for this reply. Adding items from another menu is out of the POS-screen scope (owner: one assigned menu per user); question 5 only asks for current backend behaviour for two employees on one order.

| Flow | Where | What exists today |
|---|---|---|
| Transfer one item | `OrderEntry.jsx` `handleTransfer` (~L1503) → `TransferFoodModal.jsx` (254 lines) | lists dine-in tables and walk-ins, excludes prepaid and rooms; **no menu check**. Errors shown as toast "Transfer Failed" with `err.readableMessage` |
| Merge | `OrderEntry.jsx` `handleMerge` (~L1560) → `MergeTableModal.jsx` (285 lines) | lists occupied dine-in/walk-in orders, excludes prepaid; **no menu check**; one API call per selected source |
| Shift table | `OrderEntry.jsx` `handleShift` (~L1590) → `ShiftTableModal.jsx` (275 lines) | only FREE tables are offered → cannot merge by itself |
| Item menu on the frontend | `orderTransform.js` maps `food_details` for running-order items (tax, discount flag, unit) but **does not keep `food_for`**; the product list (`productTransform.js`) has `foodFor`, but is filtered by the employee's menus | A plan will need `food_for` carried on order items (R5 hotspot file `orderTransform.js`) or taken from the backend response |
