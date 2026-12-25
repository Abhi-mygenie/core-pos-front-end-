# BUG-767 — Weighted item: cart line vs Collect Bill (₹670 vs ₹704): Impact Analysis (Gate 2)

**Role:** PLANNING, stage = Impact Analysis only (no implementation plan, no code).
**Date:** 2026-12-20 | **Repo HEAD at analysis:** `2a320511` (branch `20261218_054317`)
**Item:** BUG-767 | P1 | Assignee Abhishek | Sprint `dec_sprint` | Client ALL | Intake: `change_requests/BUG-767_INTAKE_2026-12-18_WEIGHT_ITEM_APPROX_TOTAL.md` (imported from the owner's handoff pack) | Evidence: `evidence/BUG-767/`
**Scope rule (owner, 2026-12-20):** this analysis is for BUG-767 alone. CR-577 (reverse gram / "enter ₹ amount" mode) is **not** part of it and is not planned here.

## 0. Header results

| Check | Result |
|---|---|
| **Root cause (verified by arithmetic and code)** | The price entered was ₹0.67 per **gram**. The exact ex-tax rate is ₹700 ÷ 1.05 ÷ 1000 = ₹0.666667/gm. Rounding to 2 decimals adds ₹0.0033/gm, which is **₹3.33 per kg**, ₹3.50 with 5% GST, plus ₹0.50 whole-rupee round-off = the ₹4. Tax math is correct. The app only supports tax *added on top* for products (the Inclusive option was removed from the product form in BUG-359 / CR-394, so no inclusive setting exists to choose). |
| **Owner decision (2026-12-20)** | **Price weighted items per Kg** ("Sold By" = Kg, Price = inclusive price ÷ 1.05, for example 666.67). The rate error shrinks to about ₹0.003 per kg (1 kg: 666.67 + 33.33 = ₹700). Done by the owner as a data change; no code is needed for this part. |
| **Code reality** | PARTIAL. Weight billing exists (CR-010). The Kg rate path already works. **Four places lose gram precision for Kg items** (section 3), so the Kg-pricing decision is only safe for weights in 10 gm steps until they are fixed. |
| **Owner smoke 2026-12-20** | Item re-priced per Kg at **666.67**: 100 gm now bills ₹70 (an earlier attempt showed ₹71 because the rate was saved as 667.67, one rupee too high; Item Total ₹66.767 + GST 3.34 = ₹70.11, then the round-off rule rounded it up). **The data change works for the weights tested.** Other weights (125 gm, 255 gm, 1.5 kg) were not tested; the precision issues in section 3 are code-confirmed, not smoke-confirmed. |
| **Is a code change needed?** | **Yes, a small one** (display and rounding in 4 files, no tax math). Without it, Kg pricing is correct for 100 gm / 250 gm / 500 gm / 1 kg and any multiple of 10 gm, and **wrong for other weights** (125 gm is billed as 130 gm). |
| **R11 probe (updated 2026-12-20)** | **Partly done** with a working preprod login (outlet 69). **B-767-2 is answered by data:** the backend stores and returns `item_unit_price` with **6 decimals** (item `maka`, id 248339, Sold By gm: `item_unit_price "0.666667"`, price 0.666667, GST 5% Exclusive). So per-gram pricing at 0.666667 is possible without a backend change. **B-767-1 (3-decimal quantity) is NOT answered:** that outlet has no weighted order lines (316 running orders, 0 with a unit), so it needs a test order (a write); not done. Earlier text: **BLOCKED.** Preprod login returns 401 for the saved Cafe 103 account (same as for CR-421); the backend question B-767-1 cannot be answered from a real response yet. |
| **Risk** | The intake says MEDIUM. **Recommend HIGH:** pricing, order quantity sent to the backend, order entry and Collect Payment are hotspot files. Owner to confirm. |

## 0b. New evidence 2026-12-20: real preprod orders, outlet 69 (**corrects an earlier note in this section**)

- **Order #000330** (item `maka` sold by **Kg at 670**): bill **704**. The Kg rate of 670 (not 666.67) is the cause.
- **Order #000331** (same item re-set to **gm at 0.666667**, product saved with 6 decimals; owner's exact ₹700 example): the backend order is **correct**: quantity 1000 gm, `food_amount` **666.67**, GST **33.33**, `order_amount` **700.00**. **But the POS shows three different numbers for this one order (owner screenshots 2026-12-20):**

| Screen | Shows | Source |
|---|---|---|
| Order panel, line price | **₹670.00** | POS: rate 0.67 × 1000 |
| Order panel, "Collect Bill" button | **₹700** | backend `order_amount` |
| Collect Payment, bill summary and "Pay" | **₹704** (Item Total 670, CGST 16.75, SGST 16.75, round-off +0.50) | POS recomputes from the line rate |

- **Root cause (verified in code and data):** the backend stores the **per-unit rate on the order line rounded to 2 decimals** (`unit_price "0.67"`, `item_unit_price 0.67`) even though the product has 0.666667. `fromAPI` builds a placed line's price from `detail.unit_price` (`orderTransform.js` ~L131-132) and the screens compute line = rate × quantity = 0.67 × 1000 = **670**, ignoring the stored `food_amount` (666.67) that the backend kept correctly. 670 + 33.50 GST = 703.50, +0.50 round-up = **704**. So **per-gram pricing at 6 decimals does NOT survive the round trip**; **this is a POS recompute bug on placed weighted lines**, plus a backend 2-decimal limit on the line rate.
- **Money risk:** the screen asks the cashier to collect **₹704** while the backend order says ₹700. The amount sent on payment is not checked yet.
- **Backend finding (B5, partly answered):** place-order **keeps `food_amount` and tax amounts as the POS sent them**; it does not recompute price × quantity.
- **Fix options:** (1) **POS (recommended):** for weight items, a placed line's total comes from the backend `food_amount` (and rate = `food_amount` ÷ quantity), not from `unit_price` × quantity. Same rule is needed by CR-577 (fixed-amount lines). Files: `orderTransform.js` (keep `food_amount` on the placed item), `CollectPaymentPanel.jsx` and `CartPanel.jsx` (line total), possibly `OrderEntry.jsx` totals. (2) **Backend:** store the line rate with 6 decimals (`unit_price` / `item_unit_price` on order lines). (3) **Workaround today:** price per Kg (666.67): the 2-decimal rate is then accurate to ₹0.003 per Kg, so the recompute stays within a paisa.
- **Not seen:** the amount charged on Pay (₹704 against 700): to be checked by the owner or by a test payment.

## 1. What the owner needs

A weighted item priced per Kg must bill exactly what the cashier sees, for **any** weight in grams (125 gm, 255 gm, 1.5 kg), and the cashier must be able to see that tax is added before reaching Collect Bill.

## 2. Verified numbers (Kg rate 666.67, GST 5% exclusive)

| Weight | Line | GST | Bill | Today (10 gm rounding) |
|---|---|---|---|---|
| 1 kg | 666.67 | 33.33 | 700 | correct |
| 500 gm | 333.34 | 16.67 | 350 | correct |
| 250 gm | 166.67 | 8.33 | 175 | correct |
| 125 gm | 83.33 | 4.17 | 87.50 | **billed as 0.13 kg: 86.67 + 4.33 = 91** (₹3.50 over) |
| 255 gm | 170.00 | 8.50 | 178.50 | **billed as 0.26 kg: ₹182** |

## 3. Where precision or visibility is lost (code, read-only)

| # | File and place | What it does today | Needed |
|---|---|---|---|
| 1 | `WeightEntryModal.jsx` `handleConfirm` (~L112) and `handleInputKeyDown` (Enter, ~L125): `parseFloat(weightBase.toFixed(2))` | Rounds the weight to 2 decimals of the base unit. For Kg/L that is **10 gm steps**. The live preview uses the unrounded weight, so the **modal shows ₹83.33 but the cart gets 0.13 kg** | 3 decimals for Kg and L (1 gm) |
| 2 | `CartPanel.jsx` ~L189-191 qty label; `CollectPaymentPanel.jsx` `formatQty` ~L202-207; `CancelFoodModal.jsx` ~L104-106 | For weights of 1 kg or more: `parseFloat(qty.toFixed(2))`, so 1.255 kg is **shown as 1.26 kg**. Below 1 kg it shows whole gm (correct) | Show up to 3 decimals |
| 3 | `CartPanel.jsx` weight stepper (+/- buttons ~L1396-1410, and the keyboard handlers ~L1403-1407): `Math.round((qty ± 0.05) * 100) / 100` | Rounds the quantity to **2 decimals**, so a cart line of 0.125 kg becomes 0.18 kg after one "+" (0.175 → 0.18) | Round to 3 decimals |
| 4 | `CancelFoodModal.jsx` `decreaseQty` / `increaseQty` (~L18-23): same `* 100) / 100` rounding | Cancel quantity for a weighted line is rounded to 2 decimals | Round to 3 decimals |
| 6 | `WeightEntryModal.jsx` `UNIT_FAMILIES.Kg` (`defaultSmall: 1000`) and `PILLS.Kg` (100, 250, 500 gm, 1, 2, 5 Kg) | A Kg item opens at 1000 gm (1 Kg preselected) and has no small buttons below 100 gm. A per-gram item opens at 100 gm with 50, 100, 250, 500, 750, 1000 gm. **Owner decision 2026-12-20 (OD-767-06):** a Kg item opens at **50 gm** and shows all the small buttons: **50, 100, 250, 500, 750 gm, 1 Kg, 2 Kg, 5 Kg** | Change the Kg family default and pill list |
| 5 | No tax visibility. `WeightEntryModal` shows `weight × rate = ₹X` pre-tax only; cart line `₹670.00` pre-tax; the footer jumps to `Collect Bill ₹704` | The reported symptom | Show a short tax hint (see section 5) |

Unchanged on purpose: tax math in `CartPanel` `taxTotals` (L475-505) and `OrderEntry` `localTax` / `unplacedTax` (L1150-1180); `orderTransform.js` (`quantity: item.qty`, decimals already pass through); the product form and `menuManagementTransform` (`item_unit_price` is written from the Price field in the chosen unit, so a Kg item stores 666.67).

### 3b. Round-off rule that amplifies small differences (found 2026-12-20)

`utils/roundOffUtils.js` (`applyGrandTotalRoundOff`, CR-170, owner-confirmed): grand total paise **under 10 round down, 10 or more round up to the next rupee**. So a rate that is only ₹1/kg too high can move the bill by a full rupee (₹70.01 → ₹70, but ₹70.11 → ₹71). Not a bug and **not to be changed**, but the plan must test a spread of weights and rates, and the owner should enter the ex-tax Kg rate exactly (666.67, not 667.67). Per-item tax is rounded to 2 decimals first (BUG-684), then the split into CGST / SGST is rounded again, so tax can differ by a paisa between the hint and Collect Bill; the hint must reuse the same rounding.

## 4. Files

- **WILL change (small, display and rounding only):** `WeightEntryModal.jsx`, `CartPanel.jsx` (display + stepper rounding + hint), `CollectPaymentPanel.jsx` (`formatQty` only), `CancelFoodModal.jsx` (display + rounding).
- **Also in scope (item 6):** the Kg default and pill list live only in `WeightEntryModal.jsx` constants (`UNIT_FAMILIES`, `PILLS`); no other file. L (litre) items use the same family table: the plan should apply the same default (50 ml) and buttons to **L** for consistency unless the owner says otherwise (OD-767-07). The "weight prompt OFF" path in `OrderEntry.jsx` `addToCart` still adds 1 Kg / 1 L (`defaultWeight`); unchanged unless the owner asks (OD-767-08).
- **WILL NOT change:** tax calculation in `CartPanel` and `OrderEntry`, `orderTransform.js`, product form, `productTransform.js`, backend.
- **Tests:** extend `__tests__/components/WeightEntryModal.bug648.test.jsx` (not to break the BUG-648 select-on-focus behaviour); add cases for 125 gm / 255 gm / 1.5 kg and the cart stepper.
- **Size:** 4 files edited, about 20 to 40 lines. `CartPanel.jsx` and `CollectPaymentPanel.jsx` are large shared files with recent edits (BUG-744, CR-527); keep edits minimal. Blast radius MEDIUM.

## 5. The tax hint (what is shown)

The weight window and the cart line show **"+ 5% GST ≈ ₹X, total ≈ ₹Y"** under the pre-tax figure for items with tax, so ₹670 versus ₹704 is explained. It must follow the existing rules: hidden when the item has no tax, when the restaurant's GST / VAT toggle is off (BUG-647, BUG-683), and it must use the same per-item 2-decimal rounding as the cart (BUG-684) so the hint matches Collect Bill. Open design choice (owner): show the hint for every taxed weighted item (recommended) or only in the weight window.

## 6. Backend dependency (blocks part of the fix)

**B-767-1:** Do the place-order and update-order APIs and the printed bill / KOT accept and keep a **quantity with 3 decimals** (0.125, 1.255)? Today the app only produces 2 decimals (steps of 0.05), so 3 decimals is new. If the backend rounds to 2 decimals, the fix in section 3 would show 125 gm in the app but the saved order, the invoice and reports would hold 0.13 kg (a wrong amount). If B-767-1 is "no", the fallback is to **keep 10 gm steps** and make the weight window refuse or round-and-warn odd weights, or have the owner price those items per gram with a precise rate (needs the backend to accept 4+ decimals on `item_unit_price`, which is a separate backend change).
**B-767-3 (Phase 2, owner request 2026-12-20): backend brief needed for configurable quick-select tiles.** The owner wants the quick-weight buttons shown in the weight window to be configurable (per restaurant or per item). Phase 1 ships fixed buttons (item 6). Phase 2 needs the backend to store and return the tile list (for example a list of weights in the small unit per item, with a restaurant-wide default) and a menu-management screen to edit it. To be written as a separate backend brief when Phase 2 starts.
**B-767-4 (separate topic, 2026-12-20):** the KOT and bill print the weight in Kg ("0.1Kg") while the screen shows "100gm". See `investigations/BUG-767_PRINT_UNIT_INVESTIGATION_2026_12_20.md`; the question is in the backend brief as B4. **Not part of the BUG-767 code change.**
**B-767-2 (later, optional):** store `item_unit_price` with 4+ decimals (and optionally Inclusive for weighted items) so per-gram pricing can be exact.

## 7. Conflicts and related items

| Item | Relation |
|---|---|
| **CR-577** | Related by topic only; **not in this scope** (owner instruction). It would touch the same weight window; if both proceed, sequence them. |
| **CR-071** (frozen) | Changes the same shared files (`CartPanel`, `CollectPaymentPanel`) for permission gates. No logic overlap; plan edits so they merge. |
| **CR-572** | Order-entry hotspot (`OrderEntry.jsx`); this bug does not edit that file. |
| BUG-209 / BUG-374 / BUG-648 / BUG-684 / BUG-647 / BUG-683 / CR-010 / CR-482 | Past work in the same area; must be re-tested (section 8). |
| **Reports** | Re-pricing an item from gm to Kg changes the unit its quantities are recorded in (item-wise sales will show kg after, gm before). Old orders keep their own unit and data. Owner should expect mixed units in reports for that item. |

## 8. Verification the later plan must include

1. Kg item at 666.67 (5% GST exclusive): 1 kg shows ₹700, 100 gm shows ₹70 (owner-verified); round-off behaves per section 3b; 125 gm shows ₹87.50; 255 gm ₹178.50; 1 gm accepted; 1.255 kg label reads "1.255 Kg".
2. Cart stepper: 0.125 kg then "+" gives 0.175 kg, not 0.18; "-" goes back to 0.125.
3. Cancel one weighted line quantity (CancelFoodModal) with a 3-decimal weight.
4. Modal preview equals cart line equals Collect Bill equals the placed order total equals the backend echo; also after reload of the placed order.
5. No change to non-weight items, weight items without tax, gm/ml items (whole numbers), Inclusive legacy items.
6. Existing tests: BUG-648 weight modal, BUG-684 per-item tax rounding, BUG-647 / 683 tax toggles; checks with QSR / keyboard mode on (CR-482).
7. Weight window for a Kg item: opens at 50 gm, shows the eight buttons, active-button highlight follows the typed value (50 gm button active at start); per-gram items unchanged (still open at 100 gm); BUG-648 select-on-focus test still passes (it uses a Kg item).
8. Print: KOT and bill print the weight correctly (backend-rendered; owner smoke on a real printer).

## 9. Owner questions

| # | Question | Recommendation |
|---|---|---|
| **OD-767-01** | Risk level: keep MEDIUM or raise to HIGH? | HIGH |
| **OD-767-02** | Tax hint on every taxed weighted item (weight window and cart line) or only in the weight window? | Both |
| **OD-767-03** | If the backend does not keep 3-decimal quantities (B-767-1), accept the fallback of 10 gm steps with a warning for odd weights? | Yes, as a fallback only |
| **OD-767-04** | Which existing items will be re-priced per Kg, and by whom? (Data task, not code; reports will mix units for those items.) | Owner |
| **OD-767-06** | Kg item default and small buttons | **DECIDED 2026-12-20:** opens at 50 gm; buttons 50, 100, 250, 500, 750 gm, 1 Kg, 2 Kg, 5 Kg. | |
| **OD-767-01** (decided 2026-12-20) | Risk level | **HIGH** (owner agreed). | |
| **OD-767-03** (decided 2026-12-20) | Fallback if the backend cannot keep 3 decimals | **Yes**: 10 gm steps with a warning ("125 gm will be billed as 130 gm"). | |
| **OD-767-04** (decided 2026-12-20) | Who re-prices items per Kg | **Support team.** Checklist in section 9b. | |
| **OD-767-05** (decided 2026-12-20) | Send the 3-decimal question to the backend | **Brief written:** `backend_briefs/BACKEND_BRIEF_BUG-767_2026-12-20.md` (B1 now, B2 later, B3 Phase 2). | |
| **OD-767-08** (decided 2026-12-20) | Weight prompt OFF default | **Keep a default of 100 gm** (not 1 Kg) for Kg items when the prompt is off; per-gram items already use 100 gm. Phase 2: configurable (brief B3). | |
| **OD-767-07** (decided 2026-12-20) | Litre items follow the Kg rule | **Yes**: opens at 50 ml, same buttons in ml / L; prompt OFF adds 100 ml. | |
| **OD-767-05** | Send B-767-1 and B-767-2 to the backend team now? | B-767-1 yes; B-767-2 later |

## 9b. Checklist for the support team (re-pricing an item per Kg)

1. Product edit: **Sold By = Kilogram (Kg)**.
2. **Price (₹) = inclusive price per kg ÷ 1.05** (for 5% GST), to 2 decimals. Example: ₹700 → **666.67**.
3. Keep Tax Type GST and Tax % 5. Do not touch the other fields.
4. Read the digits back before saving (a saved 667.67 instead of 666.67 caused a ₹1 bill error on 2026-12-20).
5. Items already priced per gram at a clean rate (for example ₹0.7/gm) are exact and do not need changes.
6. Check once in Order Entry: 1 kg and 100 gm bill as expected. Reports will show this item in kilos from then on.

## 10. Handover

Impact Analysis (Gate 2) written for BUG-767 alone. Code reality PARTIAL. Root cause verified; the owner's decision (price per Kg) is recorded. A small frontend change is needed (4 files, display and rounding, no tax math) to make Kg pricing correct for any weight and to explain the tax. **Decided 2026-12-20 (second round):** OD-767-01 HIGH; 03 fallback yes; 04 support team; 05 backend brief written; 07 Litre same; 08 prompt-OFF default 100 gm, configurable in Phase 2. **Still open:** OD-767-02 (tax hint; the owner's reply "no where" is read as "do not show" but is unconfirmed). **Added 2026-12-20:** Kg default 50 gm and the full small buttons (item 6); configurable tiles go to Phase 2 with a backend brief (B-767-3). **Open:** B-767-1 (backend must keep 3-decimal quantities; probe blocked by login 401), and OD-767-01 to 05. Next: owner answers section 9, then Gate 3 (Implementation Plan).

---

# v2 REDO (2026-12-25) — Backend fixed; frontend-only scope. **Supersedes sections 0b, 3b, 6 and 9 above where they conflict.**

**Role:** PLANNING, stage = Impact Analysis (Gate 2) only. No plan, no code. Repo `xmas-26th-release` @ `92464e99`. Risk **HIGH** (OD-767-01). Evidence: `investigations/BUG-767_CR-582_CR-584_BACKEND_RECHECK_INVESTIGATION_2026_12_25.md`, `evidence/XMAS_26TH_PROBE_2026_12_25/`.

## A. Header results (v2)

| Check | Result |
|---|---|
| **Code Reality** | **PARTIAL.** Weight billing exists (CR-010). Backend part is DONE; **no BUG-767 frontend code exists** (grep `BUG-767` in `src/` = 0 hits). Every frontend defect in section 3 is still present at HEAD (re-verified, anchors in section C). |
| **Original symptom (₹670 cart vs ₹704 Collect Bill)** | **Closed by backend, verified 2026-12-25 on preprod.** Order lines now store the rate with 6 decimals (`unit_price "666.670000"`, `"0.666667"`). Order #001505: cart ₹666.67 → Collect Bill ₹700 → Collect Payment grand total ₹700 → backend `order_amount` 700. Fix option 2 (backend) of section 0b was chosen and delivered. **Option 1 (use backend `food_amount` in `orderTransform.js`) is NOT needed.** |
| **B-767-1 (3-decimal quantity)** | **ANSWERED by backend (owner relayed 2026-12-25): YES.** `order_details.quantity` is decimal(10,3); place/update order keep the cart quantity as sent; amount = round(rate × qty, 2); KOT/bill print keep 3 decimals ("125 gm"). Only a 4th decimal is rounded (0.1255 → 0.126). **No test order needed; frontend fix alone is enough.** (Backend statement, not probed by us.) OD-767-03 fallback (10 gm steps) is **no longer needed**. |
| **Frontend rounding PROVEN (owner screenshots 2026-12-25)** | Modal for `test m` ₹666.67/Kg, 125 gm typed → preview ₹83.33 (right). After "Add to Cart" the cart shows **130 gm, ₹86.67** (0.13 Kg). The POS rounds before the order is placed: overcharge ₹3.34 on a 125 gm line. |
| **Conflict pre-check** | Files in scope were last touched by BUG-744 / CR-527 / CR-482 / CR-493 (merged). Open items on the same files: **CR-071** (frozen, permission gates in CartPanel/CollectPaymentPanel, different lines), **CR-577** (reverse-gram mode, same weight window, **not planned**), **CR-582** (display rule on the same quantity labels; backend part done, POS display already follows it). No open edit conflict. Sequence: BUG-767 before CR-577; CR-582 reuses the label helper. |
| **Hotspot files in scope (R5 traps)** | `OrderEntry.jsx` (1 edit, prompt-OFF default) and `CollectPaymentPanel.jsx` (1 edit, `formatQty`). 2 hotspots → regression checklist + 2 cross-flow tests. Not 3+, so no extra owner approval beyond Gate 4. |
| **Risk** | **HIGH.** Quantity and price of a billed line; order entry; Collect Payment. |

## B. What is wrong now (frontend, all code-confirmed at HEAD)

| # | Where | Today | Effect | Needed |
|---|---|---|---|---|
| 1 | `WeightEntryModal.jsx` **L115** `handleConfirm` and **L129** Enter key: `parseFloat(weightBase.toFixed(2))` | Kg/L weight (gm/ml ÷ 1000) rounded to **2 decimals** | 125 gm → 0.13 Kg; 255 gm → 0.26 Kg; steps of 10 gm only. Preview shows the right price, the cart does not | 3 decimals (`toFixed(3)`) |
| 2 | `WeightEntryModal.jsx` **L83-84** `updateWeight`, **L95** `handleInputChange`, **L128**: `Math.round(x*100)/100` on the **small unit** | Allows 2 decimals of gm (e.g. 125.55 gm) | In Kg/L families that becomes 0.12555 Kg → backend rounds the 4th decimal (0.126) while POS shows another amount | **Whole gm / ml only** for Kg and L items (OD-767-09). gm/ml items: whole numbers |
| 3 | `WeightEntryModal.jsx` **L62** `formatWeightDisplay`: `toFixed(2)` | "1.255 Kg" shows as 1.26 Kg | wrong label in the modal | 3 decimals, trailing zeros trimmed |
| 4 | `CartPanel.jsx` **L191, L375** (≥1 Kg label) `toFixed(2)`; **L190, L374** sub-1 Kg label `Math.round(qty*1000)` (exact, keep) | 1.255 Kg shows as 1.26 Kg | label | 3 decimals |
| 5 | `CartPanel.jsx` stepper **L368-379** (NewItemRow) and **L1403-1408** (second stepper): step 0.05, `Math.round((qty ± step)*100)/100` | 0.125 + 0.05 = 0.175 → **0.18**; 0.125 − 0.05 = 0.075 → **0.08** | quantity jumps off the typed value after one tap | round to 3 decimals (`*1000)/1000`). Also keep the existing min guard (`qty > step`) |
| 6 | `CollectPaymentPanel.jsx` **L205-206** `formatQty`: `toFixed(2)` | label for ≥1 Kg | label | 3 decimals |
| 7 | `CancelFoodModal.jsx` **L12** step; **L24, L27** `Math.round(x*100)/100`; **L106, L132** `toFixed(2)` | cancel quantity of a 3-decimal line is rounded to 2 | cancelling 0.125 Kg can send 0.13 and the backend rejects or mis-cancels | 3 decimals |
| 8 | `OrderEntry.jsx` **L833** prompt-OFF default `defaultWeight = (gm/ml) ? 100 : 1` | Kg/L items add **1 Kg / 1 L** | contradicts OD-767-08 (decided 2026-12-20: Kg item adds **100 gm**, L item **100 ml**) | Kg/L default `0.1` |
| 9 | `WeightEntryModal.jsx` **L12, L14** `UNIT_FAMILIES.Kg/L.defaultSmall: 1000`; **L19-43** `PILLS.Kg / PILLS.L` (6 buttons, no 50 / 750) | Kg item opens at 1 Kg (screenshot) with 100, 250, 500 gm, 1, 2, 5 Kg | OD-767-06 / OD-767-07 not built | open at **50**; Kg: 50, 100, 250, 500, 750 gm, 1 Kg, 2 Kg, 5 Kg; L: same in ml / L |
| 10 | Quantity sent to backend: `orderTransform.js` **L771** `quantity: item.qty` | Sends the float as is | After 3-decimal stepper maths a value like 0.17500000000000002 could be sent | Normalize to 3 decimals at the point of change (items 1, 5, 7) so the sent value is clean |

**Line total maths (unchanged on purpose):** cart line = `itemUnitPrice × qty` (`CartPanel.jsx` L393-396, `OrderEntry.jsx` L940, L1050), shown with 2 decimals. Backend: `round(rate × qty, 2)`. Worked example (Kg rate 666.67, GST 5% exclusive): 0.125 Kg → 83.33375 → **₹83.33**, GST 4.17 (per-item rounding, BUG-684), bill **₹87.50**. Plan must check the POS value equals the backend value for a spread of weights (section E).

## C. Files

| File | Lines | Change | Hotspot? |
|---|---|---|---|
| `components/order-entry/WeightEntryModal.jsx` | L12, L14, L19-43, L62, L83-84, L95, L115, L128-129 | defaults, pill lists, whole-number input, 3-decimal output and label | no |
| `components/order-entry/CartPanel.jsx` | L191, L375, L368-379, L1403-1408 | labels, stepper rounding | large shared file (BUG-744, CR-527, CR-071) |
| `components/order-entry/CollectPaymentPanel.jsx` | L205-206 | `formatQty` label only | **R5 trap file** |
| `components/order-entry/CancelFoodModal.jsx` | L24, L27, L106, L132 | rounding + labels | no |
| `components/order-entry/OrderEntry.jsx` | L833 | prompt-OFF default 0.1 for Kg/L | **R5 trap file** |
| `__tests__/components/WeightEntryModal.bug648.test.jsx` | existing | keep BUG-648 select-on-focus; add cases (section E) | — |

**WILL NOT touch:** tax maths (`CartPanel` taxTotals, `OrderEntry` localTax), `orderTransform.js`, `roundOffUtils.js`, product form, backend, `SplitRoomItemsModal.jsx` (reads weighted items only for totals; re-test only), CR-577 reverse-gram mode.
Estimated size: ~40-60 lines in 5 files + tests. Blast radius MEDIUM-HIGH (shared billing screens).

## D. Downstream consumers

| Consumer | Effect |
|---|---|
| Place order / update order | Receives 3-decimal quantity (backend stores exactly). Amounts equal POS if rounding rule matches (section E). |
| Collect Payment / bill summary | Label and line from the same qty; tax per item (BUG-684) unchanged. |
| Placed-order reload (`orderTransform.fromAPI` L127) | `qty: detail.quantity` already numeric; 0.125 comes back as 0.125. No change. |
| KOT / bill print | Backend prints 3 decimals ("125 gm"); verified by backend, **owner printer smoke needed**. |
| Reports (Item Sales, Orders Beta) | Quantities for Kg items become 3-decimal (0.125). **Finding:** Item Sales (`ItemSalesLedgerMockup.jsx` L358) prints the parsed number as is (0.125 shows 0.125), but its **Excel/PDF export formats `Qty Sold` as `integer`** (L303), so a Kg item sold at 0.125 would export as 0 / 1. Not caused or fixed by BUG-767; flagged for CR-584 Gate 3 (owner to decide) and QA. Orders Beta row quantity `row.quantity` (L825) prints the raw value. |
| Other flows with weighted lines (transfer, merge, split room items) | Only display/total reads; regression only. |
| Existing cart rows from before the fix | Re-typed weights only; old carts reload from backend. |

## E. Verification the plan must include

1. Kg item 666.67 / 5% GST exclusive, cart → Collect Bill → backend `order_amount`: **125 gm = 87.50** (line 83.33, GST 4.17), 255 gm = 178.50, 1.255 Kg label reads "1.255 Kg" and bills 836.67+GST, 1 gm accepted, 100 gm 70, 250 gm 175, 500 gm 350, 1 Kg 700. Compare POS against backend echo for each.
2. Type 125 gm → "Add to Cart" → cart shows **125 gm** (not 130 gm). Place order → reload → still 125 gm.
3. Stepper: 125 gm "+" → 175 gm; "−" → 75 gm; further "−" blocked at the minimum. No jump to 180 / 80 gm.
4. Cancel a weighted line by quantity (0.125 and 1.255 Kg): cancel quantity and label correct; backend accepts.
5. Input box: typing 125.5 gm on a Kg item is refused or rounded to whole gm (OD-767-09); no 4-decimal quantity is ever sent.
6. Pills: Kg item opens at 50 gm with the 8 buttons, active button follows the typed value; L item same in ml / L; gm / ml items unchanged (open at 100, 6 buttons). BUG-648 select-on-focus test passes.
7. Prompt-OFF setting: Kg item adds 100 gm; L item 100 ml; gm/ml items 100 (unchanged).
8. Non-weight items, weight items without tax, gm/ml items, Inclusive legacy items: no change. BUG-684 per-item tax rounding, BUG-647/683 GST/VAT toggles, CR-482 keyboard mode.
9. Cross-flow (2 hotspots): place weighted order → add second item → Collect Bill → settle → open in report.
10. Print (owner, real printer): 125 gm KOT and bill.
11. Reports: quantity for a 0.125 Kg line is not shown as 0.13 on the Item Sales / Orders Beta screens.

## F. Risks

| # | Risk | Mitigation |
|---|---|---|
| R1 | POS float line total (83.33375) vs backend round(…,2) differ by a paisa at .005 boundaries | Plan: round the line total once with the same rule (half-up on 2 decimals) where the POS builds it; test a weight spread against backend |
| R2 | A 4-decimal quantity reaches the backend (typed 125.5 gm on a Kg item) | OD-767-09 whole gm/ml; normalize to 3 decimals before sending |
| R3 | Shared big files (`CartPanel`, `CollectPaymentPanel`, `OrderEntry`) | edits limited to the lines above; re-run existing tests; hotspot regression |
| R4 | Round-off rule amplifies a paisa (section 3b, CR-170) | not changed; test spread |
| R5 | Old orders with 2-decimal rates (#001487, #001488) | unchanged; display only |

## G. Owner questions (v2)

| ID | Question | Recommendation |
|---|---|---|
| **OD-767-02** (still open) | Tax hint ("+5% GST ≈ ₹X") in the weight window and cart line? Your 2026-12-20 reply "no where" is read as **do not show**, unconfirmed. With the backend fix the cart ₹666.67 vs Collect Bill ₹700 gap is just tax, as for any item | **Do not build** (keep scope small), unless you say otherwise |
| **OD-767-09** (new) | Kg / L items accept whole gm / ml only (no 125.5 gm)? | **Yes** (3 decimals of Kg = whole grams exactly) |
| **OD-767-10** (new) | Fix the quantity label so 1.255 Kg is shown in full in the cart, Collect Payment and cancel window (3 decimals, trailing zeros trimmed: "1.25 Kg", "1.255 Kg")? | Yes |
| OD-767-03 | 10 gm fallback | **Withdrawn** (backend keeps 3 decimals) |
| OD-767-05 / B-767-1 | Backend question | **Closed** (answered YES) |

Still decided and unchanged: OD-767-01 HIGH; 04 support team re-prices items; 06 Kg opens at 50 gm with 8 buttons; 07 Litre same in ml/L; 08 prompt-OFF default 100 gm/ml. B-767-2 (more than 6 decimals) not needed; B-767-3 (configurable quick-select tiles, Phase 2) stays a later backend brief.

## H. Handover (v2)

"Impact Analysis v2 complete for BUG-767. Code reality: PARTIAL (backend fixed and verified; all frontend defects still present). Backend B1 answered YES. Scope: 5 files, ~40-60 lines, 2 R5 hotspots (OrderEntry, CollectPaymentPanel), risk HIGH. Open owner questions: OD-767-02 (tax hint, recommend no), OD-767-09 (whole gm only, recommend yes), OD-767-10 (label decimals). Next: owner answers, then Gate 3 (Implementation Plan). Stay in Gate 2."

---

## I. OWNER SCOPE DECISION (2026-12-25, after v2) — scope cut to TWO changes

Owner (verbatim intent): *"my only wanted task is: 125 transforms into 130: stop that; and when the suggestion box comes it should be the same as the /gm items; nothing other than these two."*

| # | In scope (owner-approved) | Where | Size |
|---|---|---|---|
| **1** | **125 gm must stay 125 gm** (stop 0.125 Kg becoming 0.13 Kg when added to cart) | `WeightEntryModal.jsx` L115 (Add button) and L129 (Enter key): `toFixed(2)` → 3 decimals | 2 lines |
| **2** | **Kg (and L) items show the same quick-select list as gm (ml) items** and open at 50 | `WeightEntryModal.jsx` `PILLS.Kg` / `PILLS.L` (L19-43) and `UNIT_FAMILIES.Kg/L.defaultSmall` (L12, L14): 50, 100, 250, 500, 750 gm, 1 Kg, 2 Kg, 5 Kg (L: same in ml / L) | ~15 lines |

**Out of scope by owner instruction (do NOT plan or build):** tax hint (**OD-767-02 = no**), prompt-OFF default of 100 gm in `OrderEntry.jsx` (item 8), `CollectPaymentPanel.jsx` label, `CancelFoodModal.jsx`, CartPanel label/stepper rounding (items 3-7, 10), whole-gm-only input (OD-767-09), label decimals (OD-767-10). **Files now touched: 1 (`WeightEntryModal.jsx`) + its test.** No R5 hotspot file. Risk stays HIGH (it sets the billed quantity) but the blast radius drops to SMALL.

**Known consequence of the cut (owner informed, her/his call):** with only changes 1 and 2, the cart line is exact the moment 125 gm is added (label "125gm", ₹83.33, placed as 0.125). But the cart's own **+ / − stepper still rounds to 2 decimals** (125 gm "+" → 180 gm instead of 175 gm; "−" → 80 gm instead of 75 gm; `CartPanel.jsx` L368-379 and L1403-1408), and a quantity of 1 Kg or more still shows 2 decimals in labels (1.255 Kg shows 1.26 Kg; display only, billing uses the real quantity). These are **not fixed** unless the owner later adds them. Registered as follow-up candidates, not as new IDs.

OD-767-02 → **no**. OD-767-09 / OD-767-10 → **not built** (out of scope). Gate 2 stays COMPLETE. Next: Gate 3 plan limited to the 2 changes, only when the owner asks. No code changed.
