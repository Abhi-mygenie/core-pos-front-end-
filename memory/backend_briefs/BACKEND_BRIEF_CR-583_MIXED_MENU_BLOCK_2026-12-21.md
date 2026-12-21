# Backend brief — CR-583: do not allow mixed-menu orders through merge / transfer (2026-12-21)

**Why:** order #000340 (id 1579560, outlet "The Goan Kitchen") now holds a `kop` item (korean gimchi) and a `Normal` item (nol) after a merge/transfer. The report can only show one menu per order, so menu totals are wrong for such orders. Owner decision: prevent these orders from being created.

## Ask
1. **`POST /api/v2/vendoremployee/order/transfer-food-item`** (move one item to another order): reject when the item's menu (`food_details.food_for`) differs from the menu of the items already in the target order. Return HTTP 4xx with a clear message, e.g. `"Cannot move this item: the target order is for the <Menu> menu"`.
2. **`POST /api/v2/vendoremployee/order/transfer-order`** (merge whole order into another): reject when the two orders do not have exactly one common menu (all items of both orders share one menu).
3. **`POST /api/v2/vendoremployee/order/order-table-room-switch`** (shift table): please confirm whether it can ever put an order onto a table that already has an order (merge by shift). If yes, same rule.
4. Same rule for **adding an item to a running order** from another menu? (Owner has not asked; please tell us if the POS already blocks it.)
5. Error shape: please return a stable machine field (e.g. `code: "MENU_MISMATCH"`, plus the two menu names) so the app can show a precise message.
6. Existing mixed orders (like #000340): leave as they are.

## Questions
- Is there an existing "menu" rule on orders (an order always has one menu) that these two endpoints bypass?
- How do aggregator orders behave (always `Aggregator`; must never merge with POS orders)?
- Which `food_for` value is used for an empty order? (We saw cancelled/empty orders come back as `Normal`.)

## Frontend side (for planning, not for backend)
`OrderEntry.jsx` (`handleTransfer` ~L1508, `handleMerge` ~L1570, shift ~L1593), `TransferFoodModal.jsx`, `MergeTableModal.jsx`: hide/disable target orders with a different menu and show the reason; also show the backend error if the API still rejects.
