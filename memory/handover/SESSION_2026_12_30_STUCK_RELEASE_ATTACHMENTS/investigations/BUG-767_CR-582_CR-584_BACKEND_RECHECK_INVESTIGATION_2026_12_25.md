# Investigation: BUG-767, CR-582, CR-584 backend re-check (preprod)

**Role:** 6 INVESTIGATION · **Date:** 2026-12-25 · **Branch:** `xmas-26th-release` @ `92464e99` · **Steps used:** 9/10 · **No code changed. No gate advanced. No registry edits.**
**Account:** owner-supplied Mantri outlet (restaurant id 675), employee Owner role. Credentials NOT stored (ask owner in chat). Read-only calls only: no order was placed or changed.
**Evidence:** `evidence/XMAS_26TH_PROBE_2026_12_25/` (`order_1505.json`, `weighted_lines_scan.json` = every weighted line on 19 orders 15-26 Dec, `products.json`, `topfood_*.json`) + 6 owner screenshots (cart, Collect Payment, placed order, printed bill #001498, weight modal for a gm item and a Kg item).

## 1. Summary

| Item | Backend fix confirmed? | What is left | Confidence |
|---|---|---|---|
| **BUG-767** | **YES.** Order lines now keep the rate with 6 decimals (`unit_price "666.670000"`, `"0.666667"`). Order #001505: cart ₹666.67, Collect Bill ₹700, Collect Payment ₹700, backend `order_amount` 700. The ₹670 / ₹704 split is gone | Frontend precision (see 2.2) and the Kg quick-pick list. **3-decimal quantity (B1) still unproven** | HIGH for the fix, MEDIUM for what is left |
| **CR-582** | **YES for the printed bill.** Printed bill #001498 shows `100gm` and `1.25Kg` (unit chosen from the quantity by the backend) | One print inconsistency, one data risk, and the order-taking quick-pick (the owner's "small change") | HIGH |
| **CR-584** | **YES.** `food_for` and `food_id` are now on every row of `top-food sales-report` (284/284 rows, 2026-01-01 to 12-25). Root `total_sales` = sum of rows (706,175.23) | **The two-menu case could not be tested on this outlet** (all data is Normal). Row grouping changed, so the old Impact Analysis (v2) must be refreshed | HIGH for the fields, LOW for two-menu behaviour |

## 2. BUG-767

### 2.1 Backend (confirmed)
- Weighted lines on 19 orders (15-26 Dec): every order after the 21 Dec fix has `unit_price` with 6 decimals; older ones (#001487, #001488, 18 Dec) have `0.660000` / `0.670000` (2 decimals, before the fix).
- Sample: #001492 `decimal` 100 gm, `unit_price 0.666667`, line 66.67, bill ₹67. #001505 `test m 2` 1 Kg, `unit_price 666.670000`, line 666.67, GST 33.33, `order_amount` 700.
- Every bill total reconciles with its lines (examples: 0.1 Kg → ₹70, 0.25 Kg → ₹175, 0.5 Kg → ₹350, 1.25 Kg → ₹875).
- Screenshots (cart ₹666.67 → Collect Bill ₹700 → Collect Payment grand total ₹700, round-off ₹-0.01) match the backend. The money split of the original bug is fixed without a frontend change.

### 2.2 Still open in the frontend (code read, not browser-proven)
- `WeightEntryModal.jsx` L115 and L129 round the entered weight to 2 decimals of the base unit. For a Kg item that means 10 gm steps: 125 gm becomes 0.13 Kg. No order in the data has a 3-decimal quantity (all are 0.1, 0.25, 0.5, 1, 1.25), which matches this.
- Quantity labels and the cart "+/-" stepper round to 2 decimals too (`CartPanel.jsx`, `CollectPaymentPanel.jsx formatQty`, `CancelFoodModal.jsx`), per IA section 3.
- **B1 ANSWERED by backend (owner relayed, 2026-12-25): YES.** `order_details.quantity` is decimal(10,3), so 0.125 is stored exactly (only a 4th decimal is rounded). Place order and update order use the cart quantity as sent (`OrderController.php` ~L1055, ~L3568). Line amount = round(item_unit_price x quantity, 2) = 666.67 x 0.125 = 83.33. KOT/bill print keeps 3 decimals (0.125 Kg prints "125 gm"; bill rate 0.66667/gm). No test order needed: **the frontend fix alone is enough.** (Backend claim, relayed; not independently probed.)
- **Frontend rounding PROVEN by owner screenshots (2026-12-25):** weight modal for `test m` (Rs 666.67/Kg), 125 gm typed: preview Rs 83.33 (correct). After "Add to Cart", the cart line shows **130 gm, Rs 86.67** (0.13 Kg). So the POS rounds before placing the order, exactly at `WeightEntryModal.jsx` L115/L129 (`toFixed(2)`). The Rs 3.34 overcharge is created in the POS, not by the backend. The modal also still shows the Kg pill list without 50/750 gm (OD-767-06).

### 2.3 Quick-pick buttons (the owner's "small change")
Screenshots confirm the owner's observation:

| Item sold by | Opens at | Buttons shown |
|---|---|---|
| gm (`ભરેલા મરચા` ₹0.7/gm) | 100 gm | 50, 100, 250, 500, 750, 1000 gm (6) |
| Kg (`test m 2` ₹666.67/Kg) | 1000 gm (1 Kg) | 100, 250, 500 gm, 1 Kg, 2 Kg, 5 Kg (6, no 50 and no 750 gm) |

Code: `PILLS.Kg` and `UNIT_FAMILIES.Kg.defaultSmall: 1000` in `WeightEntryModal.jsx` (same gap for L vs ml). This is already owner decision **OD-767-06** (IA 2026-12-20): a Kg item opens at 50 gm and shows **50, 100, 250, 500, 750 gm, 1 Kg, 2 Kg, 5 Kg**. Not built yet. Same change should apply to L (opens at 50 ml, same list in ml / L).

## 3. CR-582

- **B4 is answered by evidence:** the backend draws the bill text and picks the unit from the quantity. Printed bill #001498 (22 Dec): `100gm` and `1.25Kg`, both from items saved per Kg. KOT was not in the screenshots, so the KOT is **not verified**.
- **Finding F-582-1 (print):** the PRICE column changes unit with the quantity. Row 1: `100gm  0.67  66.67` (a per-gm rate rounded to 2 decimals). Row 2: `1.25Kg  666.67  833.34` (per-Kg rate). A customer multiplying 100 × 0.67 gets 67.00, not 66.67. **Backend ask:** print the rate in the same unit as the quantity with enough decimals (0.6667), or always print the per-Kg rate (666.67/Kg). Backend / print team.
- **Finding F-582-2 (data risk):** the order line stores no unit of its own; the unit comes from the item snapshot. Two lines look inconsistent: #001503 `test m` (unit `gm`, qty 0.1, rate 666.67, line 66.67) and #001504 `test m 2` (unit `gm`, qty 0.5, rate 666.67, line 333.34). The amounts are right for Kg, but the snapshot says gm, so a bill or KOT for these lines may print "0.1gm". Likely cause: the item was switched between gm and Kg during testing while the POS had the old menu cached ("New version available" banner in the screenshots). **Owner to confirm; ask backend to store the sold unit on the line.** Medium confidence.
- POS screens already apply the "sub-1 Kg shows gm" rule (`CartPanel.jsx` L189-191, `CollectPaymentPanel.jsx formatQty` L202-207), but cart shows `1Kg` and the modal shows `1 Kg` (spacing differs). Minor wording, same shared-helper idea as the intake.
- Scope after backend fix: CR-582 may shrink to "POS display rule check + quick-pick buttons (OD-767-06) + the two backend asks above".

## 4. CR-584

- **Confirmed:** every row has `food_for` (string) and `food_id` (number); no blanks. Row keys: `addon_price, category_name, complementary_price, complementary_status, discount, food_for, food_id, food_item, gst, item_price, net_sales, service_charge, station_name, total_quantity, total_sales, variation_price, vat`.
- **Two-menu case PROVEN (second probe, outlet 69 "The Goan Kitchen", owner-supplied login, read-only, evidence `evidence/CR-584_PROBE2_2026_12_25/`):** 24 Dec returns exactly the 4 expected rows: `premium food` Premium 3 / ₹300 (id 248359), `a1` kop 1 / ₹100 (id 248367), `korean gimchi` kop 1 / ₹100 (id 248360), `a1` Premium 1 / ₹20 (id 248368). Root `total_sales` 520.00 = sum of rows. Same result for 1 Dec-25 Dec and 1 Jan-25 Dec ranges. The two `a1` rows have **different `food_id`** (one product per menu), so they are not merged. Custom menu name `kop` arrives lowercase (CR-576 F1 rule: show as created).
- On the first outlet (Mantri) all 284 rows were Normal, so the two-menu check was only possible on outlet 69.
- **New for the refreshed IA (important):** the same `food_id` appears in several rows. 31 ids repeat. The grouping key is food + menu + complementary flag + station (examples: id 138161 one row paid ₹23,270 + one complimentary row ₹0; id 138153 one KDS row + one BAR row). So:
  - "Unique Items" (decision D-584: counts 2 for a dish in two menus) must count distinct `food_id` + menu, **not rows**.
  - Complimentary rows (25 of 284) show ₹0 and would be a separate Menu row too.
- **Quantity unit:** weighted items add raw quantities with no unit. `જલેબી` (gm) shows `total_quantity 1000`, Kg items would show 0.1, 1.25. The report has no unit column. Side finding for the Gate 2 refresh (and CR-582).
- Today's weighted orders (all on this outlet) are unpaid, so they are not in `top-food sales-report` (it counts settled sales); they could not be used to check weighted rows.

## 5. Recommendations

1. **BUG-767:** refresh the Impact Analysis as "backend fixed". Remaining scope: 3-decimal quantity (4 files), OD-767-06 pill list, tax hint. **First answer B1** (needs one owner-approved test order, e.g. 0.125 Kg) or ask backend directly. Registry: keep Gate 2, note backend fix.
2. **CR-582:** (a) raise the two backend asks (F-582-1 print rate unit, F-582-2 unit on the order line); (b) verify the KOT print with a real printer test (owner); (c) then Gate 2 with a smaller scope.
3. **CR-584:** run the two-menu probe on the TH outlet (or have the owner create one dish in two menus on this outlet and settle it), then refresh the Impact Analysis (v3) with: the row-grouping rule above, unique-items counting, complimentary rows, quantity units.
4. Keep CR-582 and BUG-767 together at planning time (both touch quantity display and `orderTransform` / weight display, HIGH risk).

## 6. Retroactive candidates
NONE.
