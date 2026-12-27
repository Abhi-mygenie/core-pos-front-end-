# Collect Bill: front-end calculation and the backend issues to test before removing it — Investigation Report

**Role:** INVESTIGATION (Role 6) | **Date:** 2026-12-20 | **Repo HEAD:** `ec7ea87a`
**Trigger:** owner, 2026-12-20: "after an order is placed, if nothing is changed, Collect Bill should use the backend values; the front-end calculation was an interim arrangement. Which backend issues must be tested before we remove it?"
**Method:** code reading (`CollectPaymentPanel.jsx`, `orderTransform.js`, `CartPanel.jsx`, `OrderEntry.jsx`), the registry (about 1,200 items), `OPEN_GAPS_REGISTER.md`, backend briefs, investigations, and a read-only probe of preprod outlet 69 (8 running orders). **Nothing was tested live beyond that** (no orders were placed, so discounts, service charge, split and edits are not verified).
**Confidence:** HIGH for where the front end calculates; MEDIUM for each backend issue's *current* status (most were last recorded in 2026, none re-verified today).

## 1. Where the front end calculates today

| # | Place | What it calculates | Used for |
|---|---|---|---|
| 1 | `CollectPaymentPanel.jsx` ~L286-900 ("Bill Summary — computed, read-only") | Line total (`price × qty`, `totalPrice`, add-ons, variations), manual / preset / loyalty / coupon / wallet discounts, service charge, tip, delivery, per-item GST and VAT (item rate × price), SC / tip / delivery GST, split of tax into CGST / SGST, grand total, round-off (CR-170) | Bill Summary, Pay button, split caps, cash pills, **payment payload**. **Runs for every order, even an unchanged placed one.** The panel receives `orderFinancials` from the backend as a prop but does **not** use it for the totals |
| 2 | `orderTransform.js` (`calcOrderTotals`, `buildCartItem`, `buildBillPrintPayload`, collect-bill builders) | Same math for the **place-order / update-order amounts** and for the **bill-payment payload** (`order_amount`, `grant_amount`, `payment_amount`, `order_item_total`, `order_subtotal`, discounts, round-off) | What the backend stores and prints |
| 3 | `OrderEntry.jsx` (`localTax`, `unplacedTax`, `localSCTaxRate`, Collect Bill CTA delta) | Cart total and the "Collect Bill ₹X" button: **backend `orderFinancials.amount` for placed items plus a local amount for new items** | Order panel |
| 4 | `CartPanel.jsx` (line display, `QsrBillingSection`) | Line price display, QSR inline bill (same math as 1) | Cart, QSR billing |
| 5 | `DashboardPage.jsx` `computeRoomCardAmount`, room folio panels | Room tile amounts, F&B plus room | Dashboard room tiles, checkout |
| 6 | Print payload (`order-temp-store`: `payment_amount`, discount, round-off) | Sends the POS's numbers; the printed bill shows them | KOT / bill print |

## 2. What the backend gives us today

| Capability | Status |
|---|---|
| Stores **place-order amounts exactly as the POS sends them** (`food_amount`, tax amounts); does not recompute | Seen on order #000331 (preprod 2026-12-20) |
| Returns a **full breakdown** on the order list: `order_amount` (includes round-up), `order_sub_total_amount`, `order_sub_total_without_tax`, `gst_tax`, `vat_tax`, `service_tax`, `total_service_tax_amount`, `service_gst_tax_amount`, `round_up`, `restaurant_discount_amount`, `order_discount`, `coupon_discount`, `tip_amount`, `tip_tax_amount`, `delivery_charge` | Seen (fields exist; values 0 on the 8 sample orders, so discount / SC / tip not verified) |
| **A bill preview / calculate endpoint** (give lines + discounts + SC, get the payable total) | **Does not exist** (no such constant in `api/constants.js`). Only `order-bill-payment` (v2) takes the POS's amounts. `order-discount-manage` v2 recalculates `order_amount` + `restaurant_discount_amount` server-side (BUG-680) |
| Stores the **per-unit rate on the order line rounded to 2 decimals** | New finding: BUG-767 (`unit_price "0.67"` for 0.666667). The owner has asked the backend to fix the weight part |

**Consequence:** for an **unchanged** placed order the data needed to show the bill already exists, so showing the backend values is possible. For **any edit** (discount, coupon, loyalty, service charge, tip, delivery, items) there is **no backend calculator**, so the front end must still calculate until a preview endpoint exists.

## 3. Why the front-end calculation exists (what the records say)

- Collect Payment was built as one calculator for new, placed and edited orders. **No decision record says "recompute an unchanged placed order"**; it looks like a design shortcut.
- The payment API takes the totals from the POS.
- The backend was not reliable on several paths (section 4), and earlier investigations recorded the local calculation as the correct one ("recomputes locally, correct (only here)", INV-BUG-680).

## 4. Issues to test before removing the front-end calculation

Status is the last recorded status; **re-test each against the current backend**. Priority: P0 = money wrong or lost, P1 = amount or tax wrong, P2 = display / rare.

| # | Issue | Source | Last recorded | Why it blocks removal | Test to run (pass = backend figure is right) |
|---|---|---|---|---|---|
| 1 | **Line rate stored with 2 decimals** | BUG-767 | **Backend is fixing (owner, 2026-12-20)** | Weighted lines recompute wrongly (₹670 / ₹704 instead of ₹700) | 1000 gm at 0.666667 and a Kg item at 666.67: order, Collect Bill and payment all ₹700; rate stored with 6 decimals |
| 2 | **`update-place-order` recomputes from the catalog tax rate**, not the stored line GST: qty reduction raises the total, ghost GST on 0% items, GST on cancelled items | OG-BE-02 (P1) | OPEN (2026-06-04) | After any edit the backend total can be wrong, so we cannot trust it | Edit a placed order: reduce qty; item with line GST 0 but catalog 5%; cancel one item. Compare `order_amount` with the sum of stored line amounts |
| 3 | **`split_order` copies stale financial headers** to every child (sub-total, GST) | OG-BE-01 (P0) | OPEN | Child orders show the parent's totals | Split an order into two; check each child's sub-total, GST and `order_amount` |
| 4 | **`transfer_order_in` double counts GST** when the source was edited | OG-BE-03 (P2) | OPEN | Wrong delta on table transfer | Edit an order, then transfer it; compare delta |
| 5 | **Discount: `order_amount` and `restaurant_discount_amount`** after manual / preset / role-based discount | BUG-680 (v2 switch), "`restaurant_discount_amount=0` despite discount applied", BUG-138, BUG-538, BUG-606 | v2 shipped, **not verified with a discounted order** | The Collect Bill, dashboard and order panel must agree | Apply percent and amount discounts on a placed order; read `order_amount`, `order_discount`, `restaurant_discount_amount`; test preset, role-based; both discount before and after tax rules |
| 6 | **Service charge in `order_amount`** (SC after discount, SC only on dine-in / room, tax on SC) | BUG-532 (backend ask filed: order amount excludes SC), BUG-006, BUG-013, CR-013 | Open ask | Dashboard / order panel mismatch with Collect Bill | Dine-in order with SC and a discount; compare `order_amount`, `total_service_tax_amount`, `service_gst_tax_amount` with the bill; takeaway / delivery (no SC) |
| 7 | **GST off, VAT-only, item-level GST** restaurants | BUG-647 (smoke fail: payload sent GST when GST was off), BUG-683, BUG-607, BUG-608 | Rework / design approved | Totals depend on restaurant tax flags the backend must honour | One restaurant with GST off, one VAT-only, one mixed items; place and collect |
| 8 | **Round-off** rule (CR-170: paise under 10 down, otherwise up) and `totalRound = false` restaurants; sign and value of `round_up`; the cart button vs Pay mismatch | CR-170, BUG-684 (reopened), BUG-051, CR-513 | Mixed | Backend must produce the same rounded total the POS shows | Totals ending .05 / .09 / .10 / .50 / .99; a restaurant with `totalRound` off (Ruby); compare `order_amount` and `round_up` |
| 9 | **Split payments and 1-paisa mismatches** (half-rounding of CGST / SGST, per-item tax rounding) | BUG-665, BUG-666, BUG-368 | Implemented, partly smoke | If backend and POS round differently, split payment fails by ₹0.01 | Split payment with SC on items like 114.29 × 5%; cash + card + UPI splits |
| 10 | **Tip and delivery charge GST** | CR-013 (parity warning), BUG-019, BUG-269 | Implemented | Backend must tax tip and delivery the same way | Delivery order with delivery charge and tip; compare GST on each |
| 11 | **Complimentary items** (partial comp, runtime comp, reason) | BUG-298, BUG-018, CR-104, CR-492 | QA pass / blocked | Charged quantity changes the amount | Comp 1 of 3; comp whole item; check `order_amount` and tax |
| 12 | **Loyalty, coupon, wallet** (CRM): idempotency key null on a loyalty order; coupon line not printed; scan orders do not pre-load coupon / loyalty | BUG-108, CR-409, CR-410, OPEN_GAPS action items | OPEN / smoke | The discount amounts come from CRM and are posted by the POS | Apply loyalty, coupon, wallet; check the stored amounts and the printed bill |
| 13 | **Re-settlement** (make unpaid, settle again): duplicate payment entries, COD fallback | BUG-481, BUG-482 | Owner smoke | Backend must void old allocations | Pay, make unpaid, pay again: one payment record, right method |
| 14 | **Room orders**: `payment_amount` must be F&B only; room plus F&B discounts; dashboard tile excludes SC | BUG-484, BUG-499, BUG-518, BUG-529, BUG-532 | Mostly implemented | Room bill has two parts; the backend returns only part of the picture | Room checkout with F&B, room discount, both; tile equals Collect Payment |
| 15 | **Print bill** shows POS numbers (discount %, round-off, payment amount sent in `order-temp-store`) | CR-513, BUG-659, BUG-592 | QA pass | If the POS stops calculating, the print payload needs values from the backend | Print and reprint a discounted order |
| 16 | **Backend validation of the amount paid** vs its own order total | not recorded | Unknown | If it accepts any amount, a POS mismatch silently loses money (₹704 vs ₹700) | Pay an order with an amount different from `order_amount` on preprod: accepted, rejected, or adjusted? |
| 17 | **Cancelled and partly cancelled items** in `order_amount` | OG-BE-02 (B3), BUG-471 family | OPEN | Totals must exclude cancelled lines | Cancel a line, cancel part of a quantity; compare totals |
| 18 | **Aggregator / prepaid orders** (amounts come from the platform) | CR-008, BUG-019 | Implemented | They already trust backend values; confirm no local recompute overrides them | Prepaid scan and aggregator order: Collect Bill equals backend |

## 5. Can we know where the problems occur? (owner's logging question)

Yes, in three steps, none needing a rule change yet:

1. **Read-only consistency audit (no code):** a script compares, for every order in an outlet's list or report export, `order_amount` against `order_sub_total_without_tax + gst_tax + vat_tax + total_service_tax_amount + tip + delivery − discount + round_up`. It flags orders where the backend's own numbers do not add up (OG-BE-01/02/03 classes). I ran the check on the 8 sample orders (all consistent apart from the BUG-767 line rate); it needs a **larger and richer sample** (discounts, SC, splits, edits).
2. **Diagnostic log in the app (a small CR):** when Collect Bill opens for an **unchanged placed order**, compare the panel's computed `finalTotal` with the backend `order_amount` and log or report any difference larger than ₹0.01 (CR-013 already has a parity warning of this kind in the console). Run for a sprint on real outlets; the log is the list of issues.
3. **Test matrix on preprod:** the 18 rows above.

## 6. Recommended approach

1. **Do not remove the front-end calculation in one step.** Introduce an **"unchanged placed order" mode** for Collect Payment: show and pay with the backend values; switch to the local calculation on the first edit (discount, coupon, loyalty, SC, tip, delivery, items). Keep the local calculation for all edits until the backend offers a preview endpoint.
2. **Order of work:** (a) the diagnostic log and the consistency audit, (b) the test matrix rows 1, 2, 5, 6, 8, 16 first (they decide the "unchanged order" mode), (c) the mode itself behind a feature switch, (d) the remaining rows, (e) a **backend ask for a bill preview endpoint** to remove the calculation for edits.
3. **BUG-767:** the owner asked the backend to fix the weight rate. Keep the targeted POS fix (use the stored `food_amount` for weighted lines) as a fallback if that does not arrive.
4. Register the work as a new CR ("Collect Payment uses backend totals for unchanged placed orders"), HIGH / P1, planning not skippable.

## 7. Questions for the owner

1. Register the CR and the diagnostic-log item now?
2. Which restaurants can be used on preprod for the test matrix (GST off, VAT-only, SC, room, split)?
3. Should the audit script run on a production-like export (read-only), and who provides it?
4. Should the backend be asked for a **bill preview endpoint** (lines, discounts, SC, tip, delivery in; payable total and breakdown out)?

## 8. Not verified

- Current status of the OPEN backend items (all recorded in 2026, not re-tested).
- Any value for discount, SC, tip, delivery, split or edit (the preprod sample has none).
- Whether the backend validates the amount at payment (row 16).

## 9. Owner decisions (2026-12-20, later in the session)

1. **Rule: zero difference.** The backend total and the POS total must be identical after round-off (the same rupee when round-off is ON, the same paisa when it is OFF). **If they ever differ, the order must be blocked** (no payment). This is a requirement for the later CR; **it is not built**.
2. **Test first, decide the CR afterwards.** The owner will run the HTML checklist (`Collect-Bill-Backend-Test-Checklist_2026-12-20.html`) and then decide on the CR.
3. **More use cases added to the checklist** (6, now 24 items): 19 add-ons and variations, 20 many items (rounding accumulation), 21 discount + service charge + tip + delivery together, 22 QSR quick billing, 23 pay later / credit / TAB, 24 weighted item with tax, discount and service charge.
4. **Current behaviour (code):** the app has **no** check that compares its total with the backend's and no block; only a console warning about GST parity (CR-013). The backend rejects mismatched **split** payments (BUG-665) but its behaviour for a single full payment is unknown (checklist item 16).
5. **Suggested test on preprod:** pay order #000331 (backend ₹700, app asks ₹704) and record what the backend does.

6. **Scope of comparison (owner, 2026-12-20):** not only Grand Total. **Quantity of every line, Item Total, Subtotal and Grand Total must match between POS and backend.** Checklist v2 now has a comparison table per item (required: Quantity, Item Total, Subtotal, Grand Total; optional: Discount, Service charge, GST, Round-off) across four places (order panel, Collect Payment, order details/report = backend, printed bill) with an automatic Match / MISMATCH flag. Definitions as on the Collect Payment screen: Item Total = sum of price × qty; Subtotal = Item Total − discount + SC + tip + delivery (pre-GST); Grand Total = Subtotal + GST ± round-off. Saved answers use a new key (v2); earlier answers (A-D format) are not carried over.
