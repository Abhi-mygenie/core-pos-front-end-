# CR-582 — Weighted item quantity and unit on KOT, bill and screens (intake record)

**Role:** INTAKE (Role 1) | **Date:** 2026-12-20 | **Registered:** CR-582 (next free CR number after CR-581)
**Source:** OWNER-REPORTED 2026-12-20 (photos of bill #001479 and its KOT; conversation)
**Gate:** GATE_1_INTAKE — BACKEND-BLOCKED (see section 6) | **Sprint:** `dec_sprint` (proposed) | **Client:** ALL
**Severity / risk (agent-assigned, owner to confirm):** P2 / HIGH. HIGH because it changes what every restaurant's kitchen and customers read on paper and needs the backend / print team. Kitchen mis-reading is the real-world risk.
**Assignee (proposal):** Abhishek (POS side); backend / print team for the print template.
**Evidence:** `evidence/BUG-767/03_bill_print_0.1Kg.webp`, `evidence/BUG-767/04_kot_print_0.1Kg.png`; investigation `investigations/BUG-767_PRINT_UNIT_INVESTIGATION_2026_12_20.md`.

## 1. The problem

A weighted line entered as **100 gm** shows "100gm" on the POS screen but prints **"0.1Kg"** on both the **KOT** and the **bill**. The money is correct. Paper and screen use different display rules, and the KOT is hard to read for the kitchen.

## 2. Owner decisions (2026-12-20)

| # | Decision |
|---|---|
| **OD-582-01** | The item's **"Sold By" unit is used only for unit pricing** (the rate refers to Kg, gm, L or ml). It does **not** decide how quantity is displayed or printed. |
| **OD-582-02** | **One display rule for KOT, bill and screens (option B):** if the quantity is **1 Kg / 1 L or more**, show the **big unit** (for example **1.5 Kg**). If it is **under 1 Kg / 1 L**, show the **small unit** in whole units (**100 gm**, **250 ml**). Exactly 1 shows as 1 Kg / 1 L. |
| **OD-582-03** | The rule is by **quantity, not by Sold By**: an item priced per gram whose quantity is 1500 gm shows **1.5 Kg**; 100 gm stays **100 gm** (agent's reading of "if more than one it is always 1.5 kg", stated to the owner on 2026-12-20 and not contradicted). |
| **OD-582-04** | **Litre and millilitre items follow the same rule.** |
| **OD-582-05** | **No restaurant setting** for this in this item. A setting is Phase 2 and **not part of this CR**. |
| **OD-582-06** | Registered as a **new CR**, not a reopen of BUG-209 (BUG-209's receipt half is superseded; BUG-209 stays as it is, marked related). |

## 3. The rule as a specification (for planning)

```
display(qty, baseUnit):   # baseUnit is Kg, gm, L or ml
  big = qty converted to Kg / L  (gm /1000 -> Kg, ml /1000 -> L, Kg and L as is)
  if big >= 1:   print  trimmed(big, up to 3 decimals) + " " + (Kg | L)      e.g. 1.5 Kg, 1 Kg, 1.255 Kg
  else:          small = round(big * 1000); if small >= 1000 use "1 Kg" / "1 L"
                 print  small + " " + (gm | ml)                              e.g. 100 gm, 250 ml, 50 gm
```
Edge cases to test: 0.9996 Kg (rounds to 1000 gm, must read 1 Kg), 0.05 Kg (50 gm), 1.255 Kg, 0.125 Kg (125 gm), 1 gm items, non-weighted items (unchanged), cancelled lines.

## 4. Code reality

PARTIAL.
- **Screen:** the rule already exists for **Kg and L items only**: `CartPanel.jsx` L189-191, `CollectPaymentPanel.jsx` `formatQty` L202-207 (BUG-209), `CancelFoodModal.jsx` L104-106. It does **not** convert gm / ml items upward (1500 gm shows "1500gm") and the 1 Kg boundary uses `toFixed(2)`.
- **Paper:** the POS posts raw order rows (`billFoodList`: `quantity`, `item_unit`, `item_unit_price`) to `/api/v1/vendoremployee/order-temp-store`; the backend template or the print agent (not in this repo) draws "0.1Kg". Not verified who.

## 5. Duplicate / related check

| Item | Verdict |
|---|---|
| **BUG-209** (weight item qty display; receipt shows decimal Kg instead of gm) | RELATED. Screen half done (QA pass, awaiting owner smoke), receipt half never done; superseded by this CR |
| **BUG-767** | RELATED, separate scope (weight window precision, Kg pricing, 3-decimal quantity). The 3-decimal quantity (B1) makes this CR more necessary ("0.125Kg" on paper) |
| CR-010 | RELATED (origin of weight items, closed) |
| CR-577 | DISTINCT (reverse gram calculation) |
| CR-512 / printer-agent items | RELATED (same print path); not a duplicate |

## 6. Blockers and open questions

- **Backend / print (B4 in `backend_briefs/BACKEND_BRIEF_BUG-767_2026-12-20.md`):** who draws the KOT and bill text (backend template or print agent)? Can it print a display string sent by the POS (for example `qty_display: "100 gm"`), or apply the rule itself? Do KDS screens, the Flutter apps and the reports show the same text? **Status: sent in the brief, no answer yet. This item cannot go to Gate 2 until the print owner is known.**
- **Where the rule lives (Gate 2 decision, after the backend answer):** (a) the backend / print agent applies the rule itself, or (b) the POS sends `qty_display` per line and the template prints it. Either way the POS screens get the same rule from one shared helper.
- **Owner to confirm:** severity P2 and risk HIGH; assignee; sprint.
- **Not verified:** the print template code; live print (preprod login returns 401 for the saved test account).

## 7. Handover

Next: **PLANNING (Gate 2 Impact Analysis)** once the backend / print team answers B4. Files likely on the POS side: `CartPanel.jsx`, `CollectPaymentPanel.jsx`, `CancelFoodModal.jsx` (shared display helper), `orderTransform.js` (only if the POS sends `qty_display`). No code was edited.
