# Weighted items: how unit and quantity reach the KOT and the bill — Investigation Report

**Role:** INVESTIGATION (Role 6, read-only, no code, no testing agent) | **Date:** 2026-12-20 | **Repo HEAD:** `2430ab51`
**Related item:** BUG-767 (weight window precision). This question is a **separate topic**; see section 6.
**Evidence:** `evidence/BUG-767/03_bill_print_0.1Kg.webp` (bill #001479) and `04_kot_print_0.1Kg.png` (KOT for the same order), both from the owner, 20/12/2026 13:01, outlet MANTRI.
**Confidence:** HIGH for what the POS sends; **MEDIUM for who draws the paper** (the print template is not in this repo; see section 3).

## 1. The question

If a cashier enters the weight in the **small unit** (100 gm), should the KOT and the bill also print the small unit and quantity (100 gm), and the other way round? Or should the restaurant decide?

## 2. What the owner's screenshots show

| Where | Shows | Note |
|---|---|---|
| POS screen (cart, Collect Payment, cancel window) | **100gm** | The app converts any weight under 1 Kg to grams for display |
| **Bill** (paper) | QTY **0.1Kg**, PRICE 666.67, AMT 66.67 (Item Total 66.67, Service Charge 6.67, Sub Total 73.34, CGST 2.5% 1.83, SGST 2.5% 1.83, TOTAL 77) | Money is correct. Unit and quantity are printed in **kilos** |
| **KOT** (paper) | QTY **0.1Kg** | Same: kilos |

So the **same line reads "100gm" on the screen and "0.1Kg" on both papers.**

## 3. Current flow, step by step

| # | Step | What happens | Where (read-only) |
|---|---|---|---|
| 1 | **Product setup** | "Sold By" = Kg, price per Kg 666.67 → saved as `item_unit: "Kg"`, `item_unit_price: "666.67"` | `ProductForm.jsx` L334; `menuManagementTransform.js` L290-291 |
| 2 | **Cashier enters weight** | Types 100 in the window. The window works in gm but converts to the item's base unit and stores **0.1** (Kg). The unit the cashier used (gm) is not kept anywhere | `WeightEntryModal.jsx` (`weightBase = weightSmall / factor`) |
| 3 | **Cart / Collect Payment display** | Rule: under 1 Kg (or 1 L) show whole gm (ml); otherwise show the base unit. Display only | `CartPanel.jsx` L189-191, `CollectPaymentPanel.jsx` `formatQty` (BUG-209), `CancelFoodModal.jsx` L104-106 |
| 4 | **Place order** | The line carries `quantity: 0.1`, `item_unit: "Kg"`, `item_unit_price: "666.67"`, `price`. There is **no field for the unit the cashier entered** | `orderTransform.js` L771-788 |
| 5 | **Print (KOT or bill)** | The POS calls `POST /api/v1/vendoremployee/order-temp-store` with `order_id`, `print_type` (`kot` / `bill`), table, customer, note, `station_kot`, `printer_agent` list, and **`billFoodList` = the raw order rows from the backend** (bill also adds the money fields). **The POS does not format quantity or unit for paper** | `orderService.js` `printOrder` L162-210; `orderTransform.js` `buildBillPrintPayload` ~L1924 |
| 6 | **Drawing the paper** | Done **outside this repo**: the backend template and/or the print-agent software read `billFoodList` and print `quantity` + `item_unit`. Result: "0.1Kg". (A code comment confirms the printer agent reads fields of `billFoodList`, for example `food_details.complementary`) | not in repo |

**Answer to "who controls unit and quantity on paper":** the **item's "Sold By" unit** stored in the product (via the saved line), formatted by the backend / print agent. **The cashier's entry unit has no effect, and the restaurant has no setting for it.** The screen and the paper therefore follow two different display rules.

## 4. Findings

| # | Finding |
|---|---|
| F1 | **Screen and paper disagree** for weights under 1 Kg: "100gm" on screen, "0.1Kg" on the KOT and the bill. |
| F2 | The kitchen reads a KOT quickly. "0.1Kg" or later "0.125Kg" is harder to read than "100 gm" / "125 gm". Risk of mis-weighing is real, not only cosmetic. |
| F3 | This was already seen once: **BUG-209** is titled "Bill Summary missing unit labels + **Receipt shows decimal Kg instead of gm**". Only the on-screen part was fixed (file list is `CollectPaymentPanel.jsx` only). **The receipt part was never fixed**, which matches the screenshots. |
| F4 | The order line has **no "entered unit" field**, so "print what the cashier typed" is not possible with today's data. |
| F5 | There is **no restaurant-level setting** for how weights print. |
| F6 | The 3-decimal change (BUG-767, B1) makes the paper worse unless the print rule is also handled: a 125 gm line would print "0.125Kg". |
| F7 | The money on both papers is correct (66.67 + 6.67 service charge + GST 3.66 = 77). No amount error here. |

## 5. Options (what the owner can decide)

| Option | What the paper shows for 100 gm | Needs | Effort / risk |
|---|---|---|---|
| **A. Keep** | 0.1Kg | nothing | none; F1 and F2 stay |
| **B. Same rule as the screen:** under 1 Kg / 1 L print gm / ml; otherwise print Kg / L | **100 gm**, and 1.5 Kg stays 1.5 Kg | Backend print template or print agent (or the POS sends a ready text, see below) | Small, one rule for all restaurants |
| **C. As entered:** print the unit the cashier typed | 100 gm if typed in gm; 0.1 Kg is not possible to produce from a gm entry | New field on the order line (entered unit + quantity in that unit): backend **and** POS change | Larger; only needed if the entered unit really matters |
| **D. Restaurant setting** (the owner's second idea) | per setting: "Always base unit" / "Small unit under 1 Kg" (recommended default) / "As entered" | Backend setting + template; POS only for C | Medium; fits Phase 2 with the configurable weight buttons (B3) |

**A POS-side shortcut that works with B and D:** the POS can add a ready-made display text to each weighted line in `billFoodList` (for example `qty_display: "100 gm"`), and the backend template / print agent prints that field when it is present. It is additive and old templates ignore it. **The template still has to be changed** to use it, so the backend / print team is needed in every option except A.

## 6. Recommendation

1. **Decide the rule:** B now (under 1 Kg print in gm / ml, same as the screen), and D later as a restaurant setting alongside the configurable weight buttons (Phase 2, brief B3). C only if the owner confirms "as entered" matters.
2. Treat this as its **own item**, not part of BUG-767's code: **reopen BUG-209's receipt part, or register a new CR**, "Weighted item unit and quantity on KOT and bill". BUG-767 stays with the weight window, the Kg pricing and the 3-decimal quantity.
3. **Sequence:** answer the backend question below first. If the template is drawn by the print agent (local software) and not by the backend, the change is in a different team's code.

## 7. Questions

**Backend / print team (new, added to the BUG-767 backend brief as B4):**
1. Who draws the KOT and the bill text: the backend template behind `order-temp-store`, or the print-agent software? For both KOT and bill?
2. Which fields does it print for the quantity and unit (`quantity` + `item_unit`)? Is there already a rule that shows gm for small quantities?
3. Can it print a `qty_display` string when the POS sends one, and can it follow a restaurant setting later (option D)?
4. Do KDS screens, the Flutter apps and the reports show the same "0.1Kg" form?

**Owner:**
1. Option B for now, D in Phase 2, C only if needed? (recommended)
2. New item or reopen BUG-209?
3. Is the same needed for Litre items (0.1 L shown as 100 ml)? (assumed yes)

## 8. Not verified

- The print template or the print-agent code (not in this repo, no access).
- Live responses: preprod login still returns 401 for the saved test account, so no order was fetched and no print was triggered.
- Which restaurants and printers use which template.

## 9. Owner decisions (2026-12-20) and outcome

Registered as **CR-582** (`change_requests/CR-582_INTAKE_2026-12-20_WEIGHT_UNIT_ON_KOT_BILL.md`). Decided: "Sold By" unit = unit pricing only; display and print follow **option B** by quantity (1 Kg / 1 L or more: big unit, e.g. 1.5 Kg; under 1: small unit in whole gm / ml); gm / ml items follow the same rule (1500 gm = 1.5 Kg); Litre same; no restaurant setting (option D is Phase 2, not this CR); new CR, BUG-209's receipt half superseded. Open: backend / print answer (B4).
