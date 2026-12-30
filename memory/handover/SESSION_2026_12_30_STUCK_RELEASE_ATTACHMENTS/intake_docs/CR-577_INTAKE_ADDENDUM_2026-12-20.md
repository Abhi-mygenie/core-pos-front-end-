# CR-577 — Reverse gram calculation: decisions and backend check (intake addendum, 2026-12-20)

**Role:** INTAKE (Role 1) | **Item:** CR-577 | P2 | HIGH | Gate 1 | Assignee Abhishek | Sprint `dec_sprint` | Client ALL
**Scope rule (owner):** CR-577 is planned on its own. BUG-767 (weight window precision, Kg pricing) and CR-582 (unit on KOT and bill) are **dependencies**, not part of this item.
**No code was edited.**

## 1. The ask

A cashier enters an **amount in ₹** for a weighted item and the app works out the weight, and the other way round. Weight to price already exists (CR-010).

## 2. Owner decisions (2026-12-20)

| # | Decision |
|---|---|
| **OD-577-01** | The ₹ the cashier types is the **final amount including GST**. |
| **OD-577-02** | The **price must be exactly what was typed** (₹100 stays ₹100). The weight is **rounded to whole grams / ml** and that rounding **must not change the price**. (Replaces the earlier proposal to accept ±₹1.) |
| **OD-577-03** | Entry point: the **weight window** (new "Amount incl. GST" box next to the weight box) **and the cart line**: tapping the weight on an unplaced weighted line reopens the same window, prefilled with the current weight. The ± buttons (50 gm per tap) stay. Confirming **replaces that line's weight** (no second line). The cart line keeps showing the **pre-GST** price as it does today; the window shows weight, before-GST amount, GST and the **bill amount**. Approved by the owner. |
| **OD-577-04** | **Placed lines stay locked** (cancel and re-add), as today. |
| **OD-577-05** | Tax handling: weight = amount ÷ (rate × (1 + GST%)); no tax or GST toggle off: no division; a legacy Inclusive item: divide by the rate only. |

## 3. What the OD-577-02 decision changes

Today the line amount is always **rate × weight** (`food_amount = price × quantity`, `orderTransform.js` L747). If the weight is rounded to whole grams, rate × weight no longer equals the typed amount (143 gm × ₹666.67/Kg = ₹95.34 before GST, not ₹95.24). So to keep the price exact, **the line must carry its own fixed amount** (₹100 / 1.05 = ₹95.24 before GST, GST ₹4.76, total ₹100.00) and the rounded weight is information for the kitchen.

Worked example (rate ₹666.67/Kg, GST 5%, typed ₹100): weight 0.1429 Kg → **143 gm**; fixed line amount ₹95.24; GST ₹4.76; bill ₹100.00. Where the two roundings differ by a paisa (₹99.99 or ₹100.01) the CR-170 round-off rule (under 10 paise down, otherwise up) still gives ₹100.

**What the POS sends today (read-only):** each line carries `price` (rate), `quantity`, `food_amount`, `gst_amount` / `vat_amount`, `item_unit`, `item_unit_price`. The **POS computes the amounts itself and sends them**. It is **not known whether the backend stores them as sent or recalculates them** from price × quantity.

## 4. The backend check (needed; blocks Gate 2)

Brief: `backend_briefs/BACKEND_BRIEF_CR-577_2026-12-20.md`.
- **B5:** Does place-order / update-place-order keep `food_amount` and tax amounts as sent when `food_amount` ≠ `price` × `quantity`? Or does it recompute?
- **B6:** If it recomputes: can a line carry a fixed total (a line-level override field), or a per-line unit price with more decimals? Which is easiest for them?
- **B7:** What do the bill and KOT print for such a line (stored amount or price × quantity)? What do reports and order totals use?
- Depends on **B1 (BUG-767): quantity with 3 decimals** (143 gm = 0.143 Kg).
- If the backend recomputes and cannot accept a fixed amount: the exact price cannot be guaranteed. Then the owner must choose between (i) the effective unit price per line (amount ÷ quantity, shown on the bill as that rate), (ii) accepting ±₹1, or (iii) a backend change.

## 4b. Probe result (2026-12-20, preprod outlet 69)

The backend **stores and returns per-gram rates with 6 decimals** (`item_unit_price "0.666667"` on item `maka`). So the product side already allows exact per-gram rates. B5 to B7 (fixed line amount) and B1 (3-decimal quantity) still need a **test order (a write)**; not done.

## 4c. Evidence from two real preprod orders (outlet 69, read-only, 2026-12-20)

Same product `maka` (id 248339, GST 5% Exclusive), two orders:

| Order | Product setup | Line as stored | Result |
|---|---|---|---|
| **#000330** (12:51) | Sold By **Kg**, rate **670** | quantity 1, unit Kg, `item_unit_price` 670, `food_amount` 670, GST 33.50 | order_amount **704** (703.50 + 0.50 round-up). The wrong rate (670, not 666.67) is the cause. |
| **#000331** (13:44) | Sold By **gm**, rate **0.666667** (6 decimals) | quantity **1000** gm, `food_amount` **666.67**, GST **33.33**, `item_unit_price` **0.67**, `unit_price "0.67"` | order_amount **700.00**, round-up 0.00 |

**What #000331 shows (answers B5 for place-order, partly):** the backend **stored `food_amount` and the GST exactly as the POS sent them** (666.67 and 33.33) and the order amount is 700.00. It did **not** recompute price × quantity. **Correction (same day):** the backend **did round the per-unit rate on the line to 2 decimals** (`unit_price "0.67"`), and the **POS then recomputed 0.67 × 1000 = 670 on the Collect Payment screen (₹704) and in the order panel (₹670.00)**, ignoring the stored `food_amount`. See `impact/BUG-767_IMPACT_ANALYSIS.md` section 0b. **For CR-577 this means:** a fixed line amount is accepted on place-order, but the POS must **use the stored `food_amount` as the line total for weight lines when it reloads a placed order**, or the fixed amount is lost on screen. This POS fix is shared with BUG-767 and must come first.
**Quantity:** with per-gram pricing the quantity is a whole number of grams, so the 3-decimal quantity question (B1) does not arise for gm-priced items.

## 5. Status of the older questions

- Rate source: **answered** (per-unit `item_unit_price`; Kg pricing decided in BUG-767).
- Which items are weight-based: items whose "Sold By" is Kg, gm, L or ml.
- Earlier ±₹1 question (D3): **replaced by OD-577-02**.

## 6. Still open

1. Behaviour of the ± buttons on a line that was set by amount: recommended is that tapping ± returns the line to normal rate × weight pricing (the fixed amount is dropped), with the window as the way to set an amount again. **Owner to confirm.**
2. The bill prints QTY, PRICE (rate), AMT (stored amount). A fixed-amount line can show 143 gm × 666.67 ≠ 95.24 (₹0.10 apart). Acceptable, or print an effective rate? (Depends on B7.)
3. Backend answers B5 to B7 and B1.
4. Dependencies in sequence: BUG-767 weight-precision fix (1 gm), then CR-577. CR-582 (print rule) is independent but affects what the kitchen reads.

## 7. Handover

Next: backend answers, then **PLANNING (Gate 2)**. Likely POS files: `WeightEntryModal.jsx` (amount box and edit mode), `CartPanel.jsx` (tappable weight), `OrderEntry.jsx` (open the window for an existing line and replace it), `orderTransform.js` (fixed line amount and tax amounts). Hotspot files: `OrderEntry.jsx`, `CartPanel.jsx`.
