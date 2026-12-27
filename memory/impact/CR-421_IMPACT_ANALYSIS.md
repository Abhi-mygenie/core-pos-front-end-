# CR-421 — Inventory Purchase Orders: Impact Analysis (Gate 2)

**Role:** PLANNING, stage = Impact Analysis only (no implementation plan, no code).
**Date:** 2026-12-20 | **Repo HEAD:** `937549720ae2` (branch `20261218_054317`)
**STATUS: PARKED 2026-12-20 at the owner's request (Gate 2 draft kept open; the owner will resume later).** Resume at: section 6 (open decisions OD-421-02 to 13, starting with OD-421-09), section 5 (13 backend questions, none sent yet) and section 7 (working test login for the R11 probe). Nothing else is pending in this document.
**Item:** CR-421 | P0 (owner 2026-12-17) | Risk **CRITICAL** (receive records vendor payments and credits stock) | Client ALL | Assignee Abhishek | Sprint `dec_sprint`
**Intake:** `change_requests/DEC_SPRINT_BATCH_INTAKE_2026-12-17.md` | **Backend brief:** `evidence/CR-421/purchase-order-api-frontend.md` (11 endpoints; import / template routes out of scope)

## 0. Header results

| Check | Result |
|---|---|
| **Code Reality** | **NONE** for purchase orders: no `purchase-order` endpoint, service, page, route or tab exists in `frontend/src` (grep: 0 hits for `purchase-order`, `purchaseOrder`, `require_po_approval`, `po_variance`, `allow_over_receive`). **Adjacent code exists** and must not be confused with it (section 3). |
| **Conflict pre-check** | Shared files: `InventoryTabBar.jsx`, `App.js` (inventory routes L262-274), `api/constants.js` (`INVENTORY_ENDPOINTS` L190-232). Open items touching inventory or the same files: **CR-071** (frozen role-gating; gates the `/inventory-*` routes and the `inventory` sidebar key, BUG-720, parked note N-02), **CR-570** (SKU + FEFO; backend-blocked; PO receive already carries `batch` and `expiry_date`), **CR-154** (central-inventory settings flags, intake), **CR-519** (update stock without a purchase, intake), **BUG-243 / CR-091 / BUG-473 / BUG-552** (smoke-pending, `add-purchase` and stock behaviour), **CR-076** (invoice attachments, parked). Execution order proposed: CR-421 does not need to wait for them, but it must **follow CR-071's route-gating decision for `/inventory-*`** (section 6, OD-421-03) and must not edit `SmartPurchasePanel.jsx` or `addPurchase()`. |
| **R11 curl-probe (updated 2026-12-20)** | **PARTLY DONE** with a working preprod login (outlet 69, The Goan Kitchen, owner role): `GET purchase-order/list?limit=5` returns **200** `{status:true, data:[], meta:{total:0,limit:5,offset:0,applied_restaurant_ids:[69]}}`, so the PO API is **live on preprod** (no orders yet); `GET inventory/get-vendor` returns 200 with one vendor (`system`); `GET expense/payment-method` returns `[UPI, Cash, Card, Unpaid, Store, UPI Drawer, Cash Draw, Bank Transfer, Others]` against the PO receive modes `[Cash, Card, UPI, Cash Draw, Unpaid, UPI Drawer, Bank Transfer, Others, TAB]`: **8 of 9 match; the restaurant has "Store" where the PO API has "TAB"** (answers part of B-7: mapping needed). Create / receive probes (writes) not done. Earlier note (login 401 on the Cafe 103 account) is superseded; that account still fails. **Blocked (old text):** Login to preprod with the saved Cafe 103 owner account returned 401 on both `/login` and `/common-login` (2026-12-20); no endpoint could be probed. Everything below comes from the backend brief and code reading, **not from live responses**. Request in section 7 (R-1). |
| **Owner decisions** | Workflow decided 2026-12-20 (section 1b); 7 still open (section 6). Backend questions: 13 (section 5). |

## 1. What the owner gets

Raise purchase orders to a vendor inside the app, follow them through `draft → approved → sent → partially_received / received → closed | cancelled`, and receive goods against them (quantity, actual rate, batch, expiry, invoice number, payment). Today the app has no way to raise or track a purchase order.

## 1b. Workflow agreed with the owner (2026-12-20)

1. **A per-restaurant setting** decides the mode. ON: the **Purchase Orders** tab appears and Stock Update receives against orders. OFF: no Purchase Orders tab; Stock Update stays as today (direct purchase).
2. **Two ways to fill the lines, with a toggle** ("any one can use any screen"):
   - **Suggested**: the existing planner (horizon, suggested quantities, **+ Add**, vendor grouping).
   - **Manual grid**: a new keyboard-first grid **built for our own APIs** (the Central Store "Procurement - Add Stock" screen is a reference only; screenshot `evidence/CR-421/reference_manual_entry_grid_inventory_mygenie.png`). For restaurants that do not use recipes, where suggestions give nothing. Tab / Enter move through the cells; a new row follows the last cell.
3. **Purchase order creation (PO mode): vendor + items + quantity only.** No payment, no GST, no fare. Saved as a **draft** (stock does not change).
4. **Stock Update (receive or direct)** carries the money fields: invoice number, payment (with split), **GST and fare** (these exist only in Stock Update, not in the PO). Batch and expiry per line.
5. **Receiving against a PO:** the user expands the order in Stock Update; lines are **pre-filled with the ordered quantity**, editable to what actually arrived (partial receive allowed), then **Review & Confirm** before saving.
6. **New ingredient inline:** while buying or updating stock the user can add a missing ingredient on the spot (existing add-inventory API), then continue.
7. The Purchase Orders tab itself is the list and status view (approve, send, cancel, close, edit draft); orders are built in the shared entry screen above.

Reference grid fields seen in the screenshot (for design only): Vendor, Purchase Date, Invoice #, Fare, Total GST, Payment + Split; rows `Item, Qty, Unit, Unit Price, Amount, GST, Batch, Expiry`; Grand Total excluding fare; Reset; Review & Confirm. "Upload Invoice" is out of scope (CR-076, parked).

## 2. API surface (from the brief, not verified live)

| # | Endpoint (`/api/v2/vendoremployee/inventory/purchase-order/...`) | Used for | Notes that affect the UI |
|---|---|---|---|
| 1 | `POST create` | new PO (always `draft`) | min 1 line; `ordered_unit` is lower-cased by the server; `tot_amount` default = lines + `tot_tax` |
| 2 | `POST check-invoice-number` | duplicate invoice check | case-insensitive; returns the existing PO reference |
| 3 | `GET list` | list | filters `status`, `vendor_id`, `from_date` + `to_date` (both needed), `limit` 1-100 (default 20), `offset`, `restaurant_ids[]`; **headers only, no lines or line count** |
| 4 | `GET {id}` | detail | header + `lines[]` + `receipts[]` |
| 5 | `PUT {id}/update` | edit draft | **`lines` is a full replace: line IDs change** |
| 6 | `DELETE {id}` | delete draft | |
| 7 | `POST {id}/approve` | `draft → approved` | franchise actors cannot approve |
| 8 | `POST {id}/send` | `approved` (or `draft` when approval is off) `→ sent` | depends on `require_po_approval` |
| 9 | `POST {id}/receive` | receive goods | `sent` / `partially_received`; payments; batch, expiry |
| 10 | `POST {id}/cancel` | cancel with reason (max 500) | not from `closed` |
| 11 | `POST {id}/close` | close | from `received` / `partially_received` |

## 3. Code reality: what exists next to it (checked 2026-12-20)

| Existing | What it does | Relation to CR-421 |
|---|---|---|
| `SmartPurchasePage` / `SmartPurchasePanel.jsx` (329 lines), tab "Stock Update" | Direct purchase: pick vendor and items, **posts `add-purchase`** (`inventoryTransform.toAPI.addPurchase`, payload with `Ingredient`, `Unit`, `Amount` capital letters, `purchase_date` as `DD-MM-YYYY`, `payment_type` as `paid / partial / unpaid`, `invoice_number` always sent **empty**, `batch` + `expiry_date` in `DD-MM-YYYY`) | **Overlap.** PO receive also creates a purchase and credits stock. Two ways to record the same delivery. Decision OD-421-01. Different payload conventions (see 4.3). |
| `PurchaseEntryPage` / `PurchaseEntryPanel.jsx` | Older add-purchase form; `/inventory-purchase` redirects to Stock Update | Legacy. Not touched. |
| `InventoryReceivePage` / `ReceiveStockPanel.jsx` / `ReceiveDrawer.jsx`, tab "Receive" (franchise / master only) | **Inventory-transfer receive** between stores (`INVENTORY_TRANSFER_ENDPOINTS.RECEIVE`) | **Name clash.** PO "Receive" is a different thing from the "Receive" tab. Labels must not collide. |
| `PurchaseReportPage` (`getPurchaseReport` → `vendor-item-list`) | Purchase report | Purchases created by PO receive will probably appear here; not verified (BUG-355: legacy `paid` records show ₹0). |
| `inventoryService.js` (217 lines) | `getVendors`, `getIngredients`, `getPaymentMethods` (expense endpoint), `addPurchase` | Vendor and ingredient pickers can be reused. |
| `VendorFormDialog.jsx`, `IngredientNameCombobox.jsx`, payment-split UI in `GroupedVendorPreview.jsx` / `SmartPurchasePanel.jsx` | Reusable parts | Reuse where the contract matches (4.3). |
| Auth / permission | Inventory routes use `ProtectedRoute` only; `permissionCatalog.js` has one key `inventory`; `RestaurantContext` gives `restaurantTypeFlag` (`normal / franchise / master`) | See 4.4 and CR-071. |
| `RESTAURANT_FROZEN` (423, stock freeze) | No React handling found (grep) | New error state to handle. |

## 4. Impact by layer

### 4.1 Data flow (target)
`purchase-order API` → **new** `purchaseOrderTransform` (snake_case ↔ camelCase, money as numbers) → **new** `purchaseOrderService` → page state (list filters, selected PO) → list table / detail drawer / create-edit form / receive drawer → UI. **Break points to design for:** list returns headers only (a detail call per open PO); `update` replaces all lines (line IDs change, so receive must always use the latest detail); `receive` result returns the full detail plus `transaction_id` and saved payment legs.

### 4.2 Files (scope estimate for the later plan, not an approved plan)
- **WILL be new:** `api/services/purchaseOrderService.js`, `api/transforms/purchaseOrderTransform.js`, `pages/PurchaseOrdersPage.jsx` (list and status view), `components/inventory/po/*` (list, status badge, detail drawer, cancel dialog), a **shared keyboard-first entry grid** (`components/inventory/entry/*`: item search with inline new ingredient, quantity / unit / rate cells, keyboard navigation, totals) used by create-PO, receive-against-PO and direct stock entry, a receive section for expanded orders, and unit tests (transform, totals, partial-payment sum).
- **WILL be edited:** `api/constants.js` (+`PURCHASE_ORDER_ENDPOINTS`), `App.js` (+route), `InventoryTabBar.jsx` (+tab, shown only when the setting is ON), **`SmartPurchasePanel.jsx` / `SmartPurchasePage.jsx`** (the Suggested / Manual toggle, the "Create Purchase Order" button in PO mode and the receive-against-PO section; **this panel posts real purchases today, so the edit is risk HIGH**), possibly `GroupedVendorPreview.jsx` (payment section reuse) and `inventoryTransform.js` (additive only; `addPurchase` must keep its current payload). Shared with CR-071: `constants.js`, `App.js`, `InventoryTabBar.jsx`.
- **WILL NOT be touched:** `PurchaseEntryPanel.jsx`, `ReceiveStockPanel.jsx` / `ReceiveDrawer.jsx` (franchise transfer receive), `Sidebar.jsx`, order entry, billing, `PurchaseReportPage.jsx` (unless the owner asks, OD-421-08).
- **Size:** about 14 to 20 new files, 4 to 6 edited. Blast radius LARGE for the inventory module (a new entry grid used by three flows plus an edit to the existing purchase screen). Risk stays CRITICAL (money and stock).

### 4.3 Contract differences that can cause bugs (the existing `add-purchase` vs the PO API)
| Item | Existing `add-purchase` (code) | PO API (brief) | Risk |
|---|---|---|---|
| Date format | `DD-MM-YYYY` (R9) for `purchase_date`, `expiry_date` | `date` (format not stated); expiry `after:today` | Wrong format = validation error or a wrong date. **Needs a probe (B-1).** |
| `payment_type` | `paid / partial / unpaid` (comment BUG-350 says method name for single pay) | free string max 64; `partial` needs ≥ 2 legs; modes `Cash, Card, UPI, Cash Draw, Unpaid, UPI Drawer, Bank Transfer, Others, TAB` | The restaurant's configured payment methods (`getPaymentMethods`) may not equal this fixed list. **Mapping unknown (B-7).** |
| Invoice number | always empty | optional, duplicate-checked per vendor + store | New UX: check before save, handle `DUPLICATE_INVOICE_NUMBER` with the existing PO reference. |
| Units and quantity | display unit, rate per display unit (CR-387) | `ordered_qty` in `ordered_unit` (lower-cased) plus `ordered_cal_qty`, `converion_factor`, `display_qty`, `consumption_unit` | Which unit the user picks and which the rate applies to is unclear (B-4). Wrong unit = wrong stock and wrong cost. |
| Totals | `tot_amount`, `item_total` sent by the client | `tot_amount` optional (default sum + tax) | Client and server totals must match; variance and tax handling to define. |

### 4.4 Permissions and CR-071
- The brief names no permission key; the API rejects with a generic `UNAUTHORIZED`. React gates inventory only with the `inventory` key (and, after CR-071 C-10, the `/inventory-*` routes need it).
- CR-071 rule P-1 says each function has its own key, but **actions inside inventory screens are parked as N-02**. For CR-421 the owner must decide which keys gate create, approve, send, receive, cancel and close (OD-421-03). Until new keys exist, everything stays on `inventory` (the same transition rule as CR-071), which means anyone who can open Inventory could approve and receive and record vendor payments.
- Approve has an extra backend rule: franchise actors cannot approve. The UI should hide or disable Approve for them (flag from `restaurantTypeFlag`), and still handle `PO_UNAUTHORIZED`.

### 4.5 Multi-store (franchise / central)
`list` accepts `restaurant_ids[]` and returns `applied_restaurant_ids`; a central store may see child-store POs; `allow_child_direct_vendor_purchase` can block create (`VENDOR_PURCHASE_NOT_ALLOWED`). The header has `restaurant_id` but **no restaurant name** (B-6). Cancel: franchise only own POs; update, delete, send, receive and close: own store only.

### 4.6 Downstream and side effects
Receive creates a purchase (`purchase_id`, `stock_vendor_id`) and, we assume, credits stock; that is not stated in the brief and BUG-243 shows add-purchase has failed to credit stock before (B-8). Also affected downstream: Current Stock, Stock Intelligence dashboard, Purchase Report, expense / vendor payments (`TAB` and `Unpaid` legs may create vendor credit). The stock freeze (`RESTAURANT_FROZEN`) blocks create, update and receive during an audit.

## 5. Backend questions (add to a BACKEND_BRIEF if the owner agrees)

| # | Question |
|---|---|
| B-1 | Which date format do `expected_delivery_date`, `purchase_date` and `expiry_date` accept: `YYYY-MM-DD`, `DD-MM-YYYY`, or both? |
| B-2 | Is there an endpoint to **read** the five PO settings (`require_po_approval`, `allow_over_receive`, `po_auto_close_on_full_receive`, `po_variance_alert_pct`, `allow_child_direct_vendor_purchase`)? The brief lists no route for them. Without it the UI cannot know whether Send needs approval (it can only react to `PO_APPROVAL_REQUIRED`). |
| B-3 | Which permission keys does the backend check for each action (create, approve, send, receive, cancel, close)? Are new keys planned, and will existing roles be granted them (as in CR-071)? |
| B-4 | Which values are allowed in `ordered_unit` (purchase unit, small unit, consumption unit)? What does `expected_rate` mean when the item has a unit conversion? |
| B-5 | What does **Send** do besides changing the status (email, WhatsApp, PDF to the vendor)? If nothing, is the app expected to print or share the PO? |
| B-6 | Can the list return the restaurant name for child-store POs? |
| B-7 | How do the nine allowed payment modes map to the restaurant's payment methods? What do `Unpaid` and `TAB` create (vendor credit)? |
| B-8 | Does receive credit stock and create an entry in the purchase report? How do batch and expiry appear in stock (CR-570 FEFO)? |
| B-9 | Is `RESTAURANT_FROZEN` (423) tied to the stock-audit session, and is there a way to read the freeze state so the UI can warn up front? |
| B-10 | Is there a per-restaurant setting meaning "use purchase orders" (versus direct stock update)? The brief lists only `require_po_approval` and `allow_child_direct_vendor_purchase`, which are different. If not, can the backend add one (and a way to read it)? |
| B-11 | **GST and fare in receive:** the PO receive body has no `tot_tax` or fare (only `purchase_date`, `payment_type`, `invoice_number`, `partial_payments`, `receive_lines`). How are GST and fare recorded when receiving against a PO? (The old `add-purchase` has `tot_tax` and `tot_fair`.) |
| B-12 | **PO with quantity only:** `expected_rate` is required (min 0). Is `0` allowed, and how are `variance_pct` and `expected_line_total` computed when the expected rate is 0 (division by zero)? |
| B-13 | Receiving a PO line with an ingredient that is **created inline** in the same session: any rule on `inventory_master_id` (it must exist before the PO is created)? |

## 6. Owner decisions needed (do not guess: Rule R3). Recommendation first.

| # | Decision | Options | Recommendation |
|---|---|---|---|
| **OD-421-01** | How POs sit beside Stock Update | **DECIDED 2026-12-20:** a per-restaurant setting decides the mode (ON: Purchase Orders tab, Stock Update receives against orders; OFF: Stock Update as today). Entry has a Suggested / Manual toggle (section 1b). | |
| **OD-421-02** | First release scope | a) Full lifecycle in one go. b) Slice A: list, create, edit, delete draft, approve, send, cancel, close. Slice B (separate Gate 4): receive and payments. | **b.** Receive is the money and stock step; ship and smoke the safe part first. |
| **OD-421-03** | Permissions | a) Gate everything with `inventory` now; ask the backend for per-action keys; add React gates when they exist (same transition as CR-071). b) Wait for the backend keys before building. | **a**, with approve / receive / cancel hidden for roles that later get no key. Coordinate with CR-071 N-02. |
| **OD-421-04** | PO settings | a) React only reads them (needs B-2). b) React lets the owner edit them. c) Not in React; backend / admin only. | **c** for now, **a** if B-2 exists. |
| **OD-421-05** | Payment on receive | a) Reuse the Stock Update split-payment UI, limited to the nine API modes. b) Receive without payment (record Unpaid only) in slice B. | **a** after B-7 is answered. |
| **OD-421-06** | Franchise / central stores | a) v1: own store only. b) Show child-store POs too (`restaurant_ids[]`). | **a.** Add b later once B-6 is answered. |
| **OD-421-07** | Print / share the PO (PDF, WhatsApp) | a) Out of scope. b) Include. | **a** unless B-5 says Send does nothing, then ask again. |
| **OD-421-08** | PO column in the Purchase Report | a) Out of scope. b) Include. | **a.** |
| **OD-421-09** | Where does the "use purchase orders" setting live? | a) Backend setting (needs B-10). b) Stored in the app (per device or per restaurant in local settings). | **a.** A per-device switch can differ between tablets of the same restaurant. |
| **OD-421-10** | In PO mode, can the user still buy directly (no order) in Stock Update? | a) No, an order is required. b) Yes, both. | **a.** (agent's assumption, not yet confirmed) |
| **OD-421-11** | Which entry mode opens first, and is the toggle remembered? | a) Suggested first. b) Manual first. c) Remember the last choice per device. | **c.** |
| **OD-421-12** | Inline "new ingredient": available also while creating a PO, or only in Stock Update? | a) Both. b) Stock Update only. | **a.** A PO line needs an existing ingredient, so a missing one would otherwise block the order (owner said "during purchase / stock update"). |
| **OD-421-13** | Expected rate on a PO line (the API requires it) | a) Optional field, default 0 (needs B-12). b) Required. c) Hidden, 0 sent. | **a.** Owner said "PO only quantity". |

**Decided by the owner on 2026-12-20 (recorded here):** workflow in section 1b; our own grid (not the reference screen); suggestions and manual grid both available with a toggle; GST and fare belong to Stock Update only; PO carries quantity only; receive pre-fills the ordered quantity; Review & Confirm is wanted; a new ingredient can be added inline.

## 7. Requests to the owner before Gate 3

- **R-1 (probe):** provide a working login for a test outlet (the saved Cafe 103 owner credentials return 401) so the PO endpoints can be probed read-only (list, show, check-invoice-number) and B-1 / B-4 answered from a real response. Gate 3 should not close on assumptions for date format and units.
- Answer the open decisions OD-421-02 to OD-421-13 that are still open (OD-421-01 is decided; one at a time works best).
- Confirm that backend questions B-1 to B-13 go to the backend team.

## 8. Risk summary

| Risk | Level | Note |
|---|---|---|
| Money: receive records vendor payments, partial legs must sum to the receive total (±0.01) | CRITICAL | Client must compute and check the total before submit; server rejects mismatches. |
| Stock: wrong unit or quantity credits wrong stock | HIGH | B-4 first. |
| Duplicate receive / double click | HIGH | Disable buttons while saving; use `check-invoice-number`; line IDs change after edit. |
| Role abuse (anyone with `inventory` can approve / receive) | HIGH | OD-421-03. |
| Two ways to record the same delivery (Stock Update vs PO receive) | MEDIUM | OD-421-01. |
| Stock freeze (423) and over-receive (422) errors not understood by users | MEDIUM | Map every error code in the brief to a clear message. |
| Planning skip | **Not eligible:** CRITICAL, money. Full gates; Gate 4 GO needed from the owner. |

## 9. Handover

Impact Analysis (Gate 2) written for CR-421. Code reality NONE (adjacent purchase code exists). Risk CRITICAL. 14-20 new files, 4-6 edited (including `SmartPurchasePanel.jsx`, which posts real purchases today). **Not yet closed:** R11 probe blocked (login 401), open owner decisions (section 6) and 13 backend questions. Next: owner answers section 6 and 7, then Gate 3 (Implementation Plan).
