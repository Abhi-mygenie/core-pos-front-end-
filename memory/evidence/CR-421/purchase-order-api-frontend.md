# Purchase Order API (frontend brief)

Non-import endpoints only. Import/template routes (`parse-import`, `import-template`, `parse-receive-import`, `receive-import-template`) are out of scope.

**Controller:** `app/Http/Controllers/Api/V2/Vendoremployee/PurchaseOrderApiController.php`  
**Service:** `app/Services/PurchaseOrderService.php`  
**Base path:** `/api/v2/vendoremployee/inventory/purchase-order/...`  
**Auth:** middleware `localization` + `react` + `vendoremployee.api`. Actor from `$request['vendoremployee']` (`restaurant_id`, `id`).

Missing actor → **403**

```json
{ "status": false, "code": "UNAUTHORIZED", "message": "Permission denied." }
```

**Statuses:** `draft` → `approved` → `sent` → `partially_received` / `received` → `closed` | `cancelled`

**Settings that change behavior:**

| Setting | Default | Effect |
|---|---|---|
| `require_po_approval` | `false` | When true, `send` requires `approved` |
| `allow_over_receive` | — | When false, receive qty cannot exceed remaining |
| `po_auto_close_on_full_receive` | `true` | Full receive may auto-set `closed` |
| `po_variance_alert_pct` | `10` | Rate variance flag threshold |
| `allow_child_direct_vendor_purchase` | — | Central/franchise create gate |

**Common error envelope:** `{ "status": false, "code": "...", "message": "..." }`  
**Validation:** `{ "status": false, "code": "VALIDATION_FAILED", "message": "Validation failed", "errors": { "field": ["..."] } }`  
**Unknown runtime:** `500` `PO_FAILED`

---

## Status lifecycle

```mermaid
flowchart LR
  draft --> approved
  draft --> sent
  approved --> sent
  sent --> partially_received
  sent --> received
  partially_received --> received
  partially_received --> closed
  received --> closed
  draft --> cancelled
  approved --> cancelled
  sent --> cancelled
  partially_received --> cancelled
  received --> cancelled
```

`send` from `draft` only when `require_po_approval` is off. Franchise actors cannot approve.

---

## Shared response shapes

### Header (`mapHeader`) — list items and detail root

```
id, restaurant_id, reference_code, vendor_id, vendor_name, status,
expected_delivery_date, notes, cancel_reason, item_total, tot_tax, tot_amount,
payment_type, approved_at, sent_at, cancelled_at, closed_at, created_at, updated_at
```

### Detail (`show` / `create` / `update` / transitions)

Header + `lines[]`:

```
id, line_no, line_reference, inventory_master_id, stock_title,
ordered_qty, ordered_unit, ordered_cal_qty, expected_rate, expected_line_total,
received_qty, remaining_qty, line_status, receipts[],
+ unit fields: unit_id, consumption_unit_id, consumption_unit, converion_factor,
  has_unit_conversion, display_qty, display_qty_text, display_qty_parts
  (+ purchase_unit / purchase_display_qty / consumption_qty / consumption_unit_normalized when conversion on)
```

### `receipts[]` per line

```
id, receive_event_no, stock_vendor_id, stock_item_id, purchase_id,
invoice_number, received_qty, actual_rate, actual_line_total,
variance_pct, variance_flagged, batch, expiry_date
```

---

## 1. Create

`POST /purchase-order/create` → **201**

### Body

| Field | Type | Req | Rules / default |
|---|---|---|---|
| `vendor_id` | int | yes | must belong to actor restaurant |
| `expected_delivery_date` | date | no | nullable |
| `notes` | string | no | |
| `payment_type` | string | no | max 64 |
| `tot_tax` | numeric | no | default 0 |
| `tot_amount` | numeric | no | default `sum(line totals) + tot_tax` |
| `lines` | array | yes | min 1 |
| `lines.*.inventory_master_id` | int | yes | must exist for restaurant |
| `lines.*.ordered_qty` | numeric | yes | min `0.000001` |
| `lines.*.ordered_unit` | string | yes | max 64; lowercased/trimmed server-side |
| `lines.*.expected_rate` | numeric | yes | min 0 |

Validation:

```php
'vendor_id' => 'required|integer',
'lines' => 'required|array|min:1',
'lines.*.inventory_master_id' => 'required|integer',
'lines.*.ordered_qty' => 'required|numeric|min:0.000001',
'lines.*.ordered_unit' => 'required|string|max:64',
'lines.*.expected_rate' => 'required|numeric|min:0',
```

### Success

```json
{ "status": true, "message": "Purchase order created.", "data": "<detail>" }
```

Status is always `draft`. Line totals = `ordered_qty * expected_rate`.

### Errors

| code | HTTP | When |
|---|---|---|
| `VALIDATION_FAILED` | 422 | field rules |
| `RESTAURANT_FROZEN` | 423 | active stock freeze |
| `VENDOR_PURCHASE_NOT_ALLOWED` | 403 | child/central direct purchase disabled |
| `VENDOR_NOT_FOUND` | 404 | vendor not for this store |
| `INGREDIENT_NOT_FOUND` | 404 | inventory master missing |

---

## 2. Check invoice number

`POST /purchase-order/check-invoice-number` → **200**

### Body

| Field | Type | Req | Notes |
|---|---|---|---|
| `vendor_id` | int | yes | |
| `invoice_number` | string max 128 | yes | |
| `restaurant_id` | int | no | defaults to actor; must be in actor+children scope |

### Success `data`

```
available, existing_purchase_id, existing_purchase_order_id, existing_po_reference_code
```

Match is case-insensitive on `stock_vendor.invoice_number`.

### Errors

| code | HTTP | When |
|---|---|---|
| `INVALID_INVOICE_NUMBER` | 422 | blank after trim |
| `VALIDATION_FAILED` | 422 | field rules |
| `INVALID_SCOPE` | 403 | restaurant out of scope |

---

## 3. List

`GET /purchase-order/list` → **200**

### Query

| Field | Req | Notes |
|---|---|---|
| `status` | no | filter |
| `vendor_id` | no | filter |
| `from_date` + `to_date` | no | both needed; filter on `created_at` |
| `limit` | no | 1–100, default **20** |
| `offset` | no | default **0** |
| `restaurant_ids[]` | no | intersected with actor scope |

### Success

```json
{
  "status": true,
  "data": ["<header>..."],
  "meta": {
    "total": 0,
    "limit": 20,
    "offset": 0,
    "applied_restaurant_ids": []
  }
}
```

Headers only — **no lines / line_count**.

---

## 4. Show

`GET /purchase-order/{id}` → **200**

Path: `id`. Scope = actor + accessible children.

### Success

```json
{ "status": true, "data": "<detail>" }
```

### Errors

| code | HTTP | When |
|---|---|---|
| `PO_NOT_FOUND` | 404 | missing / out of scope |

---

## 5. Update

`PUT /purchase-order/{id}/update` → **200**

**Draft only.** Owns PO (`restaurant_id === actor`). Frozen check applies.

### Body

| Field | Req | Notes |
|---|---|---|
| `vendor_id` | no | must belong to PO restaurant |
| `expected_delivery_date` | no | |
| `notes` | no | |
| `payment_type` | no | |
| `tot_tax` | no | |
| `tot_amount` | no | |
| `lines` | no | if present: **full replace** (delete all lines, reinsert) — **line IDs change** |

When `lines` is sent, line fields use the same rules as create (`required_with:lines`). If lines are replaced and `tot_amount` is omitted → `item_total + existing tot_tax`.

### Errors

| code | HTTP | When |
|---|---|---|
| `PO_NOT_EDITABLE` | 422 | not draft |
| `PO_UNAUTHORIZED` | 403 | not own restaurant |
| `PO_NOT_FOUND` | 404 | |
| `RESTAURANT_FROZEN` | 423 | |
| `VENDOR_NOT_FOUND` / `INGREDIENT_NOT_FOUND` | 404 | |
| `VALIDATION_FAILED` | 422 | |

---

## 6. Delete

`DELETE /purchase-order/{id}` → **200**

Draft only. Owns PO.

### Success

```json
{ "status": true, "message": "Purchase order deleted." }
```

(no `data`)

### Errors

| code | HTTP | When |
|---|---|---|
| `PO_NOT_DELETABLE` | 422 | not draft |
| `PO_UNAUTHORIZED` | 403 | |
| `PO_NOT_FOUND` | 404 | |

---

## 7. Approve

`POST /purchase-order/{id}/approve` → **200**

Body unused. **`draft` → `approved`** only.

**Auth:** franchise actors **cannot** approve (`PO_UNAUTHORIZED` 403). Non-franchise can approve own or in-scope child PO.

### Errors

| code | HTTP | When |
|---|---|---|
| `PO_INVALID_STATUS` | 422 | not draft |
| `PO_UNAUTHORIZED` | 403 | franchise / out of scope |
| `PO_NOT_FOUND` | 404 | |

---

## 8. Send

`POST /purchase-order/{id}/send` → **200**

Owns PO. Depends on `require_po_approval`:

- **true:** must be `approved`, else `PO_APPROVAL_REQUIRED` 422
- **false:** `draft` or `approved` → `sent`; other statuses → `PO_INVALID_STATUS`

### Errors

| code | HTTP | When |
|---|---|---|
| `PO_APPROVAL_REQUIRED` | 422 | approval required and not approved |
| `PO_INVALID_STATUS` | 422 | wrong status |
| `PO_UNAUTHORIZED` | 403 | |
| `PO_NOT_FOUND` | 404 | |

---

## 9. Receive

`POST /purchase-order/{id}/receive` → **200**

Status must be `sent` or `partially_received`. Owns PO. Frozen check applies.

### Body

| Field | Type | Req | Rules |
|---|---|---|---|
| `purchase_date` | date | no | default today |
| `payment_type` | string max 64 | no | falls back to PO `payment_type` |
| `invoice_number` | string max 128 | no | if non-blank after trim, uniqueness vs vendor+store |
| `partial_payments` | array | no | only used when `payment_type=partial` |
| `partial_payments.*.payment_mode` | string | no* | max 64 (*required by payment service when partial) |
| `partial_payments.*.amount` | numeric | no* | min 0.01 at validator; service requires >0 |
| `partial_payments.*.transaction_id` | string | no | max 128 |
| `receive_lines` | array | yes | min 1 |
| `receive_lines.*.line_id` | int | yes | must belong to this PO |
| `receive_lines.*.received_qty` | numeric | yes | min `0.000001` |
| `receive_lines.*.actual_rate` | numeric | yes | min 0 |
| `receive_lines.*.batch` | string | no | max 100 |
| `receive_lines.*.expiry_date` | date | no | **`after:today`** — `"Expiry date must be a future date."` |

Validation:

```php
'receive_lines' => 'required|array|min:1',
'receive_lines.*.line_id' => 'required|integer',
'receive_lines.*.received_qty' => 'required|numeric|min:0.000001',
'receive_lines.*.actual_rate' => 'required|numeric|min:0',
'receive_lines.*.batch' => 'nullable|string|max:100',
'receive_lines.*.expiry_date' => 'nullable|date|after:today',
```

### Partial payments

- `payment_type=partial` requires **≥2** legs
- Allowed modes: `Cash`, `Card`, `UPI`, `Cash Draw`, `Unpaid`, `UPI Drawer`, `Bank Transfer`, `Others`, `TAB`
- Aliases accepted: `payment_type`/`payment_mode`, `amount`/`payment_amount`/`grant_amount`
- `sum(amounts)` must equal receive total `Σ(received_qty * actual_rate)` (±0.01)
- If `partial_payments` is sent **without** `payment_type=partial`, legs are **ignored** today (mapped code `PARTIAL_PAYMENTS_REQUIRE_PARTIAL_TYPE` exists but is not thrown)

### Over-receive / variance / status

- Over-receive blocked unless `allow_over_receive` → else `PO_LINE_OVER_RECEIVE` 422
- `variance_pct = (actual_rate - expected_rate) / expected_rate * 100`; flagged if `|pct| > po_variance_alert_pct`
- Header after receive:
  - all lines `received` → `received` (or auto-`closed` if `po_auto_close_on_full_receive`)
  - any qty received → `partially_received`
  - else stays `sent`
- Line statuses: `partial` / `received`

### Success `data`

Full detail **plus** `stock_vendor_id`, `transaction_id`, `partial_payments` (saved legs), `payment_type` (resolved).

### Errors

| code | HTTP | When |
|---|---|---|
| `VALIDATION_FAILED` | 422 | field rules |
| `PO_INVALID_STATUS` | 422 | not sent/partially_received |
| `PO_UNAUTHORIZED` | 403 | |
| `PO_NOT_FOUND` | 404 | |
| `PO_LINE_NOT_FOUND` | 404 | bad `line_id` |
| `PO_LINE_OVER_RECEIVE` | 422 | qty > remaining |
| `DUPLICATE_INVOICE_NUMBER` | 422 | invoice already used (+ `data` with existing ids) |
| `INVALID_RECEIVE_PAYLOAD` / `INVALID_RECEIVE_LINE` | 422 | payload/line invalid |
| `RESTAURANT_FROZEN` | 423 | |
| `PARTIAL_PAYMENTS_*` / `INVALID_PAYMENT_MODE` / `INVALID_PARTIAL_*` | 422 | partial payment rules |

Duplicate invoice response includes:

```json
{
  "status": false,
  "code": "DUPLICATE_INVOICE_NUMBER",
  "message": "This invoice number has already been used…",
  "data": {
    "existing_purchase_id": null,
    "existing_purchase_order_id": null,
    "existing_po_reference_code": null
  }
}
```

---

## 10. Cancel

`POST /purchase-order/{id}/cancel` → **200**

### Body

| Field | Type | Req | Rules |
|---|---|---|---|
| `cancel_reason` | string | yes | max 500; trim-empty → `CANCEL_REASON_REQUIRED` |

**Cannot cancel `closed`.** Franchise can only cancel **own** PO; others may cancel in-scope children. Non-`received` lines → `line_status=cancelled`.

### Errors

| code | HTTP | When |
|---|---|---|
| `CANCEL_REASON_REQUIRED` | 422 | blank reason |
| `PO_INVALID_STATUS` | 422 | closed |
| `PO_UNAUTHORIZED` | 403 | |
| `PO_NOT_FOUND` | 404 | |
| `VALIDATION_FAILED` | 422 | |

---

## 11. Close

`POST /purchase-order/{id}/close` → **200**

Owns PO. Only from **`received` or `partially_received`** → `closed`.

### Errors

| code | HTTP | When |
|---|---|---|
| `PO_INVALID_STATUS` | 422 | wrong status |
| `PO_UNAUTHORIZED` | 403 | |
| `PO_NOT_FOUND` | 404 | |

---

## Status / ownership cheat sheet

| Action | Allowed status | Ownership |
|---|---|---|
| update / delete | `draft` | own restaurant only |
| approve | `draft` | own or child; **not franchise actor** |
| send | `approved` (or `draft` if approval off) | own |
| receive | `sent`, `partially_received` | own |
| close | `received`, `partially_received` | own |
| cancel | anything except `closed` | own; child OK if not franchise |

---

## Error code map (non-validation)

| code | HTTP | message |
|---|---|---|
| `PO_NOT_FOUND` | 404 | Purchase order not found. |
| `PO_UNAVAILABLE` | 503 | Purchase order module is not available. |
| `PO_INVALID_STATUS` | 422 | Invalid purchase order status for this action. |
| `PO_NOT_EDITABLE` | 422 | Only draft purchase orders can be edited. |
| `PO_NOT_DELETABLE` | 422 | Only draft purchase orders can be deleted. |
| `PO_APPROVAL_REQUIRED` | 422 | Purchase order must be approved before sending. |
| `PO_UNAUTHORIZED` | 403 | You are not allowed to perform this action on this purchase order. |
| `PO_LINE_NOT_FOUND` | 404 | Purchase order line not found. |
| `PO_LINE_OVER_RECEIVE` | 422 | Received quantity exceeds remaining ordered quantity. |
| `INVALID_PO_PAYLOAD` / `INVALID_PO_LINE` | 422 | Invalid purchase order payload/line. |
| `INVALID_RECEIVE_PAYLOAD` / `INVALID_RECEIVE_LINE` | 422 | Invalid receive payload/line. |
| `INVALID_INVOICE_NUMBER` | 422 | Invoice number is required and cannot be blank. |
| `DUPLICATE_INVOICE_NUMBER` | 422 | This invoice number has already been used… (+ `data`) |
| `CANCEL_REASON_REQUIRED` | 422 | Cancel reason is required. |
| `VENDOR_NOT_FOUND` | 404 | Vendor not found for this store. |
| `VENDOR_PURCHASE_NOT_ALLOWED` | 403 | Direct vendor purchase is disabled for this store. |
| `INGREDIENT_NOT_FOUND` | 404 | Ingredient not found. |
| `INVALID_SCOPE` | 403 | Restaurant scope is invalid. |
| `RESTAURANT_FROZEN` | 423 | An active stock freeze session blocks this action. |
| `PARTIAL_PAYMENTS_*` / `INVALID_PAYMENT_MODE` / `INVALID_PARTIAL_*` | 422 | partial-payment / payment-mode failures |
| `UNAUTHORIZED` | 403 | Permission denied. |
| `VALIDATION_FAILED` | 422 | Validation failed (+ `errors`) |
| `PO_FAILED` | 500 | unexpected runtime failure |

---

## Route index (from `routes/api/v2/api.php`)

| Method | Path | Action |
|---|---|---|
| POST | `purchase-order/create` | create |
| POST | `purchase-order/check-invoice-number` | checkInvoiceNumber |
| GET | `purchase-order/list` | index |
| GET | `purchase-order/{id}` | show |
| PUT | `purchase-order/{id}/update` | update |
| DELETE | `purchase-order/{id}` | destroy |
| POST | `purchase-order/{id}/approve` | approve |
| POST | `purchase-order/{id}/send` | send |
| POST | `purchase-order/{id}/receive` | receive |
| POST | `purchase-order/{id}/cancel` | cancel |
| POST | `purchase-order/{id}/close` | close |
