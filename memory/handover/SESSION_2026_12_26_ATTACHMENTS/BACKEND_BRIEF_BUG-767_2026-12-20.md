# BACKEND_BRIEF_BUG-767_2026-12-20 — Weighted items: 3-decimal quantity (now), price precision (later), configurable weight tiles (Phase 2)

## Summary
- **Issue:** Items sold by weight (Kg, gm, L, ml) lose precision on the POS (web) side. A customer buys 125 gm of an item priced per Kg and the app can only bill in 10 gm steps. The fix needs the backend to keep a finer quantity.
- **Classification:** CONTRACT_QUESTION (B1) + DATA_PRECISION (B2) + FEATURE_REQUEST (B3, Phase 2).
- **Frontend item:** BUG-767 (P1). Impact analysis: `memory/impact/BUG-767_IMPACT_ANALYSIS.md`.
- **Priority / risk:** P1 / HIGH (money and order quantity).
- **Why now:** The owner has decided to price weighted items per Kg (for example ₹666.67/Kg = ₹700 incl. 5% GST). That works for weights in 10 gm steps. Anything else (125 gm, 255 gm) needs quantity with **3 decimals**.

---

## Current behaviour (what the POS sends today)

For a weighted item the POS sends, per cart line (place-order and update-place-order):

```
quantity:        <decimal, base unit>      e.g. 0.25 (Kg), 1.5 (Kg)
item_unit:       "Kg" | "gm" | "L" | "ml"
item_unit_price: "<string>"                e.g. "666.67"
price:           <number>                  = item_unit_price
```
The POS produces **2-decimal quantities only** (steps of 0.05 Kg; the weight window rounds to 0.01 Kg). Today there is no case in which a 3-decimal quantity is sent, so we do not know how the backend behaves.

---

## Questions for the Backend Team

### B1 — Does the backend keep a quantity with 3 decimals? (needed now, blocks the fix)

- **Endpoints to check:** `POST /api/v2/vendoremployee/order/place-order`, `PUT /api/v2/vendoremployee/order/update-place-order`, `PUT /api/v2/vendoremployee/order/cancel-food-item` (cancel quantity), the order-detail responses, the bill print (`order-temp-store`), the KOT print, and the sales reports.
- **Test case:** place an order with one weighted line, `quantity: 0.125`, `item_unit: "Kg"`, `item_unit_price: "666.67"`, GST 5% exclusive.
- **Expected:** the saved line shows quantity `0.125`, the line total is 666.67 × 0.125 = 83.33, the bill and KOT print "125 gm" (or 0.125 Kg), and the order total equals the total the POS shows.
- **Please answer:**
  1. Is `quantity` stored with 3 (or more) decimals, or rounded to 2? (Column type and scale.)
  2. If rounded, can the scale be increased to at least 3 decimals?
  3. How is the line total computed on the server (quantity × unit price, rounded to how many decimals, when)? The POS computes the line total unrounded and rounds tax per item to 2 decimals.
  4. Are there other places (inventory deduction, KDS, reports, aggregator sync, Flutter apps) that assume 2 decimals?
- **If NO (cannot support 3 decimals):** the POS will fall back to 10 gm steps with a warning to the cashier. Please tell us so we choose this path.

### B2 — Higher precision for `item_unit_price` (ANSWERED by data, 2026-12-20)

- **Probe:** on preprod outlet 69 the product `maka` (id 248339, Sold By gm) already returns `item_unit_price: "0.666667"`. Six decimals are stored and returned, so no change is needed for precision. The remaining part of this question (Inclusive tax for weighted items) is still optional.
- Original question below:

- **Today:** the product API returns `item_unit_price` as a 2-decimal string ("0.67", "100.00"). A per-gram price derived from a per-Kg inclusive price cannot be stored exactly (700 ÷ 1.05 ÷ 1000 = 0.666667).
- **Question:** can `item_unit_price` (and the product `price` for weighted items) be stored with at least 4 decimals, and returned as is?
- **Optional:** can weighted items support `tax_calc = "Inclusive"` so an all-in price can be entered?
- **Note:** The POS decision for now is to price per Kg (2 decimals are enough), so this is not blocking.

### B3 — Phase 2: configurable quick-select weights and default weight

- **Owner request (2026-12-20):** the quick-weight buttons shown in the POS weight window, and the weight the window opens at, should be **configurable**. Phase 1 ships fixed values: opens at 50 gm, buttons 50, 100, 250, 500, 750 gm, 1 Kg, 2 Kg, 5 Kg; "weight prompt OFF" adds a default of 100 gm.
- **What we need from the backend:**
  1. A place to store, **per restaurant** (default for all weighted items) and optionally **per item**:
     - `weight_tiles`: ordered list of weights in the item's small unit (gm for Kg and gm items, ml for L and ml items), for example `[50, 100, 250, 500, 750, 1000, 2000, 5000]`.
     - `weight_default`: the weight the window opens at, and the weight added when the weight prompt is switched off, in the small unit (for example `100`).
  2. Return these fields in the product / foods list and the restaurant settings the POS already loads.
  3. Accept them on the product create / update API and on the restaurant-settings update API (item-level overrides the restaurant-level value).
  4. Validation: tiles are positive numbers, at most 12 tiles, the default must be greater than 0. Missing values mean "use the POS defaults above".
- **Open for the backend to propose:** field names and exact endpoints; whether the restaurant-level setting lives in `restaurant-settings` or in the menu config.
- **Frontend (Phase 2, not this brief):** the POS reads the values and a menu-management screen edits them.

### B4 — How are quantity and unit printed on the KOT and the bill? (new, 2026-12-20)

- **Observed (owner photos, bill #001479 and its KOT, 20/12/2026):** a weighted item entered as **100 gm** on the POS screen prints as **0.1Kg** on both the KOT and the bill. The POS screen shows 100gm for anything under 1 Kg.
- **What the POS sends:** `POST /api/v1/vendoremployee/order-temp-store` with `order_id`, `print_type`, `billFoodList` (the raw order rows: `quantity: 0.1`, `item_unit: "Kg"`, `item_unit_price`), `printer_agent`, and other fields. The POS does not format quantity or unit.
- **Questions:**
  1. Who draws the KOT and the bill text: the backend template, or the print-agent software? Is it the same for KOT and bill?
  2. Which fields does it print for quantity and unit? Is there any rule that shows gm / ml for small quantities?
  3. Can it print a ready display string if the POS sends one per line (for example `qty_display: "100 gm"`), and fall back to the current text when the field is absent?
  4. Can a restaurant-level setting later choose: "always base unit" / "small unit under 1 Kg (1 L)" / "as entered"? (Part of the Phase 2 weight configuration, B3.)
  5. Do KDS screens, the Flutter apps and reports show the same "0.1Kg" form?
- **Owner decision (2026-12-20, tracked as CR-582):** the item's Sold By unit is used only for pricing. Print rule, by **quantity**: **1 Kg / 1 L or more → big unit (1.5 Kg)**; **under 1 → small unit in whole gm / ml (100 gm, 250 ml)**. Same rule for KOT and bill, for Kg, L, gm and ml items (1500 gm prints as 1.5 Kg). No restaurant setting in this item.
- **We need to know:** whether you apply this rule in the template / print agent, or print a display string the POS sends per line (`qty_display`). Either is acceptable to us; tell us which.
- **Analysis:** `memory/investigations/BUG-767_PRINT_UNIT_INVESTIGATION_2026_12_20.md`.

---

## Evidence
- Owner screenshots and root cause: `memory/evidence/BUG-767/`, `memory/impact/BUG-767_IMPACT_ANALYSIS.md` (sections 2 and 3).
- Frontend code (read-only): `WeightEntryModal.jsx` (weight window), `orderTransform.js` (`quantity`, `item_unit`, `item_unit_price`), `CartPanel.jsx` (stepper), `CancelFoodModal.jsx` (cancel quantity).

## What we need back
0. B4: who draws the KOT and the bill text and whether it can print a given display string (this sprint, it decides who owns the change).
1. B1: yes or no for 3-decimal quantity, plus the answers to points 1 to 4, **this sprint**.
2. B2: yes or no, and a date (can wait).
3. B3: a proposed contract and a date (Phase 2).
