# Backend brief — CR-583: do not allow mixed-menu orders through merge / transfer (2026-12-21)

**Status:** READY TO SEND. I (the agent) have no channel to the backend team, so the owner must forward the text below. Reply is **PENDING**; record it in `backend_replies/CR-583_BACKEND_REPLY_<date>.md`.

---
### Message to send (copy / paste)

> **Subject: POS: stop orders from mixing menus (merge / transfer of items)**
>
> On preprod (restaurant 69, The Goan Kitchen) order **#000340** (id 1579560) ended up with two items from two different menus: *korean gimchi* (menu `kop`, ₹100) and *nol* (menu `Normal`, ₹100). It happened after an item/order was moved between orders (the gimchi line carries the creation time of order #000339, which is now cancelled and empty). The report can only show one menu per order, so menu totals are wrong for such orders. We want to **stop mixed orders from being created**, in the backend and in the POS screen.
>
> Please confirm / implement:
> 1. **`POST /api/v2/vendoremployee/order/transfer-food-item`** (body: `source_order_id`, `target_order_id`, `food_item_id`): reject when the item's menu (`food_details.food_for`) differs from the menu of the items already in the target order. HTTP 4xx with a clear message and a stable code, e.g. `{"code":"MENU_MISMATCH","message":"This item is from the <A> menu; the target order is <B>"}`.
> 2. **`POST /api/v2/vendoremployee/order/transfer-order`** (merge; body: `source_order_id`, `target_order_id`; the app calls it once per selected source): reject unless both orders have the same single menu. Same error shape.
> 3. **`POST /api/v2/vendoremployee/order/order-table-room-switch`** (shift table; body: `order_id`, `old_table_id`, `new_table_id`, `order_edit_count`): our screen only offers FREE tables. Can this API ever place an order onto a table that already has an order? If yes, same rule.
> 4. **Adding an item to a running order** from another menu: does the backend already block it? (Not asked by the owner yet; we need to know.)
> 5. **Empty orders**: what menu is used when an order has no items (we saw `Normal` for a cancelled empty order)? Is an empty order allowed to merge into any menu?
> 6. **Aggregator orders**: they always report `Aggregator`; please confirm they can never be merged with POS orders.
> 7. **Existing mixed orders** (like #000340): we will leave them as they are. OK?
> 8. Which menu does the report use for a mixed order today (first item, last item, other)? Here it chose `Normal`, the later-added item.
> 9. When is this live on preprod, and can we get one failing example per endpoint to test against?
>
> The POS will also hide/disable the mismatched targets and show your message if the API still rejects.
---

## Facts for the backend (read-only, verified on preprod 2026-12-21)
- Item-level menu is in `get-single-order-new` → `orders.orderDetails[].food_details.food_for` (`kop`, `Normal`).
- The moved line keeps its original menu (`kop`), so the data needed for the check exists on both sides.
- Evidence: `evidence/CR-583/order_000340_mixed_menu_evidence.json`; investigation: `investigations/CR-576_ORDER_340_MIXED_MENU_INVESTIGATION_2026_12_21.md`.

## Frontend facts (for planning, not for backend)
| Flow | Where | What exists today |
|---|---|---|
| Transfer one item | `OrderEntry.jsx` `handleTransfer` (~L1503) → `TransferFoodModal.jsx` (254 lines) | lists dine-in tables and walk-ins, excludes prepaid and rooms; **no menu check**. Errors shown as toast "Transfer Failed" with `err.readableMessage` |
| Merge | `OrderEntry.jsx` `handleMerge` (~L1560) → `MergeTableModal.jsx` (285 lines) | lists occupied dine-in/walk-in orders, excludes prepaid; **no menu check**; one API call per selected source |
| Shift table | `OrderEntry.jsx` `handleShift` (~L1590) → `ShiftTableModal.jsx` (275 lines) | only FREE tables are offered → cannot merge by itself |
| Item menu on the frontend | `orderTransform.js` maps `food_details` for running-order items (tax, discount flag, unit) but **does not keep `food_for`**; the product list (`productTransform.js`) has `foodFor`, but is filtered by the employee's menus | A plan will need `food_for` carried on order items (R5 hotspot file `orderTransform.js`) or taken from the backend response |
