# BACKEND_BRIEF_CR-577_2026-12-20

## Summary
- **Issue:** The POS wants to let a cashier type an amount (for example ₹100 including GST) for a weighted item. The weight is rounded to whole grams, but **the line price must stay exactly the typed amount**. Today the line amount is always price × quantity, so a rounded weight would change the price.
- **Classification:** CONTRACT_QUESTION (line amount) + FEATURE
- **Frontend item:** CR-577 (P2, HIGH). Intake: `memory/change_requests/CR-577_INTAKE_ADDENDUM_2026-12-20.md`.
- **Depends on:** BUG-767 brief, question B1 (quantity with 3 decimals).

## Example
Item rate ₹666.67 per Kg, GST 5% exclusive. The cashier types ₹100 incl. GST.
- Weight = 100 ÷ 1.05 ÷ 666.67 = 0.1429 Kg → **0.143 Kg (143 gm)**
- Line before GST = **₹95.24** (not 666.67 × 0.143 = 95.34)
- GST = ₹4.76, order amount = ₹100.00

## What the POS sends today (per line, place-order and update-place-order)
`price` (rate), `quantity`, `food_amount` (= price × quantity), `gst_amount` or `vat_amount`, `item_unit`, `item_unit_price`. The POS computes these amounts itself.

## Questions for the Backend Team

### B5 — Does the backend keep the line amounts as sent?
- **Endpoints:** `POST /api/v2/vendoremployee/order/place-order`, `PUT /api/v2/vendoremployee/order/update-place-order`.
- **Test case:** one weighted line: `price: 666.67`, `quantity: 0.143`, `food_amount: 95.24`, `gst_amount: "4.76"`, `item_unit: "Kg"`, `item_unit_price: "666.67"`.
- **Expected:** the stored line amount is **95.24** and the order amount is **100.00** (before round-off).
- **Question:** is `food_amount` stored as sent, or recalculated as `price × quantity` (= 95.34)? Same for the tax amounts?

### B6 — If it is recalculated: how can a line carry a fixed total?
Please tell us which is easiest for you:
1. A line-level field that overrides the amount (for example `line_total` or `food_amount_override`), or
2. Accept a per-line `price` (unit price) with more decimals, so price × quantity reproduces the amount (here 95.24 ÷ 0.143 = 666.0420), or
3. Another approach you prefer.
Is there an existing path used for price edits we can reuse (for example `update-food-price`)?

### B7 — What prints and what is reported for such a line?
- Do the **bill** and the **KOT** print the stored line amount or price × quantity? (A fixed-amount line would show 143 gm × 666.67 and AMT 95.24.)
- Do order totals, reports and inventory use the stored amount and the quantity? Anything that re-derives the amount from quantity?

## What we need back
B5 and B6 this sprint (they decide whether the exact price is possible). B7 for the bill layout. Also the answer to B1 in the BUG-767 brief (3-decimal quantity).
