# BUG-767 — Weighted item: cart line ₹670 but Collect Bill ₹704 (intended ₹700 incl.)

| Field | Value |
|---|---|
| ID | BUG-767 |
| Type | BUG (frontend, reproducible before an order is placed) |
| Gate | GATE_1_INTAKE (registered 2026-12-18) |
| Sprint | `dec_sprint` — in the one-day release plan |
| Severity / Risk | P1 / MEDIUM (agent-assigned, pending owner confirmation) — pricing |
| Assignee | Abhishek |
| Client | ALL |
| Related | **CR-577** (reverse gram calc + approx fix). Plan BUG-767 and CR-577 as ONE work unit. |
| Source | OWNER-REPORTED on pos-uat |

## 1. Owner report
"When I put an inclusive item price of ₹700, the per-gm price becomes ₹0.67, but the final total is calculated as ₹704." Owner: it happens in the frontend itself, before placing the order.

## 2. Steps to reproduce (pos-uat → Dashboard → Order Entry)
1. Open Order Entry (Walk-In).
2. Tap the weighted item **"test m"** (chip shows `₹0.67/gm`).
3. The weight modal opens → enter `1000` gm (or Quick select `1000 gm`).
4. Modal shows `1000 gm × ₹0.67/gm = ₹670.00` → **Add to Cart — 1000 gm**.
5. Cart line: `test m — 1000gm — ₹670.00`.
6. Footer: **Collect Bill ₹704**.

**Expected (owner):** the item was set up as ₹700 incl. tax per 1000 gm → bill ₹700.
**Actual:** bill ₹704, and the cart/modal show no tax line, so the ₹670 → ₹704 jump is unexplained.

## 3. Evidence
- `memory/evidence/BUG-767/01_cart_670_collect_704.png` — cart line ₹670.00, Collect Bill ₹704
- `memory/evidence/BUG-767/02_weight_modal_670.png` — weight modal 1000 gm × ₹0.67 = ₹670.00
- `memory/evidence/CR-577/` — earlier screenshots (order entry ₹704, collect payment ₹704, item edit ₹0.67) + backend foods-list capture
- Investigation: `memory/investigations/CR-577_INVESTIGATION_REPORT_2026-12-18_REVERSE_GRAM_PRECISION.md`

## 4. Backend data (preprod foods-list, read-only)
| Product | id | item_unit | item_unit_price | tax | tax_calc | tax_type |
|---|---|---|---|---|---|---|
| test m | 233055 | gm | 0.67 | 5.00 | Exclusive | GST |
| test m 2 | 233056 | gm | 0.67 | 5.00 | Exclusive | GST |

## 5. Root cause (arithmetic, HIGH confidence)
```
0.67 × 1000 gm          = ₹670.00   (line, pre-tax)
670 × 5% GST (Exclusive) = ₹33.50
670 + 33.50              = ₹703.50 → rounded ₹704
```
For ₹700 **incl.** 5% GST per 1000 gm the per-gm rate must be `700 ÷ 1.05 ÷ 1000 = 0.666667`, and the tax must be treated as inclusive.

Two compounding causes:
1. **Precision:** `item_unit_price` is stored to 2dp (`0.67`); × weight magnifies the error (0.003333 × 1000 = ₹3.33).
2. **Tax mode:** item is `Exclusive`, so GST is added on top instead of being extracted from ₹700.
3. **UX gap (the frontend bug):** the weight modal and the cart line show only the pre-tax ₹670; nothing tells the cashier the bill will be ₹704.

Tax arithmetic itself is correct — not a tax-engine bug.

## 6. Code reality (frontend, read-only trace)
| File | Location | Behaviour |
|---|---|---|
| `src/api/transforms/productTransform.js` | L75 | `isInclusive: api.tax_calc === TAX_CALC_TYPES.INCLUSIVE` |
| `src/components/order-entry/OrderEntry.jsx` | L113 | `isWeightItem: ['Kg','gm','L','ml'].includes(product.itemUnit)` |
| `src/components/order-entry/OrderEntry.jsx` | L832-833 | prompt disabled → default 100 gm/ml, 1 Kg/L |
| `src/components/order-entry/OrderEntry.jsx` | L933-941 `confirmWeightAndAdd` | `totalPrice = itemUnitPrice × weightInBaseUnit` |
| `src/components/order-entry/OrderEntry.jsx` | L1048 | weight items recalc totalPrice from rate × weight |
| `src/components/order-entry/OrderEntry.jsx` | L1162, L1178 | per-item tax rounding (BUG-684) |
| `src/components/order-entry/WeightEntryModal.jsx` | — | shows `weight × rate = ₹X` (pre-tax only) |
| `src/components/order-entry/CartPanel.jsx` | L475-505 `taxTotals` | inclusive → extract; exclusive → `linePrice × pct/100` added |

## 7. Proposed fix (approx, frontend — ships with CR-577)
1. `WeightEntryModal`: show **"≈ ₹X incl. tax"** under the pre-tax total when the item has tax (exclusive: `rate × weight × (1 + pct)`; inclusive: as is).
2. Cart line for weight items: show an incl./excl. tax hint so ₹670 vs ₹704 is explained.
3. CR-577 "Enter amount ₹" mode in the modal: weight = amount ÷ (rate × (1 + pct)) for exclusive items (amount treated as final incl. tax); round weight to whole gm/ml (3dp for Kg/L).
4. Known limit: ±₹1 can remain because the stored rate is 2dp.

**Deferred (backend brief, not this release):** raise `item_unit_price` precision to ≥4dp and/or support Inclusive `tax_calc` for weight items, so ₹700 incl. → exactly ₹700.

## 8. Owner decisions needed
- D1: In amount mode, is the entered ₹ the final bill incl. tax (recommended) or pre-tax?
- D2: Weight rounding — whole gm (recommended) or 1 decimal?
- D3: Is ±₹1 rounding acceptable for this release?
- D-767: Should the "incl. tax" hint show for all taxed weight items, or only exclusive ones?

## 9. Blast radius / regression watch
- Files: `WeightEntryModal.jsx`, `OrderEntry.jsx` (hotspot), `CartPanel.jsx` (display only — do NOT change `taxTotals` math).
- Regression: BUG-648 weight modal tests (`__tests__/components/WeightEntryModal.bug648.test.jsx`), BUG-684 per-item tax rounding, BUG-647/683 GST/VAT status gates, CR-010 weight pricing, place/update order payload totals.

## 10. Acceptance checks
1. `test m` 1000 gm → modal shows ₹670.00 and ≈ ₹704 incl. tax; Collect Bill ₹704 (unchanged math).
2. Amount mode ₹700 → weight ≈ 995 gm; Collect Bill ₹700 ±₹1.
3. Inclusive-tax weight item → no extra tax added; hint matches bill.
4. Non-weight items and untaxed weight items → no visual or total change.
5. Placed order total = Collect Bill shown before placing.

## 11. Handover
Next: PLANNING (Gate 2 Impact Analysis + Gate 3 Plan) together with CR-577. No code was edited during intake/investigation.
