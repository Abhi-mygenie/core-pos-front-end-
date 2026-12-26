# Implementation Plan — BUG-767
## Weighted item: 125 gm must stay 125 gm + Kg/L quick-select list same as gm/ml

**Date:** 2026-12-26 · **Planning agent:** ALPHA Role 2, stage = Gate 3 (Implementation Plan). **No code written.**
**Status:** PLAN READY, **awaiting Gate 4 GO** · **Risk:** HIGH (OD-767-01 — it sets the billed quantity) · **Blast radius:** SMALL (1 source file) · **Priority:** P1 · **Sprint:** `dec_sprint` (**IN RELEASE**) · **Client:** ALL · **Assignee:** Abhishek
**Inputs:** `impact/BUG-767_IMPACT_ANALYSIS.md` — **v2 REDO (2026-12-25)** and **section I (owner scope cut 2026-12-25)**; intake `change_requests/BUG-767_INTAKE_2026-12-18_WEIGHT_ITEM_APPROX_TOTAL.md`; backend recheck `investigations/BUG-767_CR-582_CR-584_BACKEND_RECHECK_INVESTIGATION_2026_12_25.md`; evidence `evidence/BUG-767/`, `evidence/XMAS_26TH_PROBE_2026_12_25/`.

---

## 0. Plan-freshness check (re-verified 2026-12-26, branch `xmas-26th-release`, HEAD `a7aea29`)

| Anchor | Verified today |
|---|---|
| `grep -rn "BUG-767" frontend/src` | **0 hits** → Code Reality for the frontend fix: **NONE** (backend part delivered and verified 2026-12-25) |
| `WeightEntryModal.jsx` | 285 lines |
| L12 | `Kg: { small: 'gm', base: 'Kg', factor: 1000, step: 50, defaultSmall: 1000 },` |
| L14 | `L:  { small: 'ml', base: 'L',  factor: 1000, step: 50, defaultSmall: 1000 },` |
| L19-52 | `PILLS` — `Kg` L20-27 (100/250/500 gm, 1/2/5 Kg), `gm` L28-35 (50/100/250/500/750/1000 gm), `L` L36-43, `ml` L44-51 |
| L110-116 | `handleConfirm` → **L115** `onConfirm(parseFloat(weightBase.toFixed(2)));` |
| L119-130 | `handleInputKeyDown` (CR-482 Enter) → **L129** `onConfirm(parseFloat((clamped / family.factor).toFixed(2)));` |
| L79 | `const weightBase = weightSmall / family.factor;` |
| Consumer | `OrderEntry.jsx` L933-950 `confirmWeightAndAdd(weightInBaseUnit)` → `qty: weightInBaseUnit` straight into the cart. **No edit needed there.** |
| Label path (why the fix is visible) | Sub-1 Kg labels are exact already: `CartPanel.jsx` L190 and L374 `Math.round(item.qty*1000)`, `CollectPaymentPanel.jsx` L205 `formatQty` → 0.125 renders **"125gm"** with no change to those files |
| Conflict | `FILE_OWNERSHIP.md`: last modifiers of `WeightEntryModal.jsx` = CR-010, BUG-648, CR-482 (all merged). Open items on the file: **CR-577** (reverse-gram mode, not planned — sequence BUG-767 first). No open edit conflict. |
| Existing test | `__tests__/components/WeightEntryModal.bug648.test.jsx` (64 lines) uses a **Kg** item and asserts only `select()` on focus — it does **not** assert the pre-filled value, so the new default does not break it |

**Implementation agent Step 0 must re-read these lines before editing.**

## 1. Scope — exactly the two owner-approved changes (IA section I)

Owner (verbatim intent): *"my only wanted task is: 125 transforms into 130: stop that; and when the suggestion box comes it should be the same as the /gm items; nothing other than these two."*

| # | In scope | Where |
|---|---|---|
| 1 | **125 gm stays 125 gm** — the weight handed to the cart keeps 3 decimals of the base unit (1 gm precision) | `WeightEntryModal.jsx` L115 (Add button) and L129 (Enter key) |
| 2 | **Kg / L items get the gm / ml quick-select list and open at 50** | `WeightEntryModal.jsx` L12, L14 (`defaultSmall`), L20-27 (`PILLS.Kg`), L36-43 (`PILLS.L`) |

**Explicitly OUT of scope (owner instruction — do NOT build):** tax hint (OD-767-02 = **no**), `OrderEntry.jsx` prompt-OFF default (item 8), `CollectPaymentPanel.jsx` `formatQty`, `CancelFoodModal.jsx`, `CartPanel.jsx` labels and +/− stepper rounding (items 3-7, 10), whole-gm-only input (OD-767-09), label decimals (OD-767-10), CR-577 reverse-gram mode.

## 2. Scope lock

**Files WILL change**
1. `frontend/src/components/order-entry/WeightEntryModal.jsx` (4 edits, ~18 lines)
2. **NEW** `frontend/src/__tests__/components/WeightEntryModal.bug767.test.jsx` (the BUG-648 file stays untouched so its guarantee cannot be weakened)
3. Docs/registry on completion (section 6)

**Files will NOT touch:** `OrderEntry.jsx`, `CartPanel.jsx`, `CollectPaymentPanel.jsx`, `CancelFoodModal.jsx`, `orderTransform.js`, `roundOffUtils.js`, tax maths anywhere, product form / `menuManagementTransform.js`, `WeightEntryModal.bug648.test.jsx`, backend. **No R5 hotspot file is edited.**

## 3. Exact edits

Marker `// BUG-767` on every edited block.

### E1 — L12 and L14: Kg / L open at 50 (OD-767-06 / OD-767-07)

```js
  Kg: { small: 'gm', base: 'Kg', factor: 1000, step: 50, defaultSmall: 50 }, // BUG-767: was 1000
  gm: { small: 'gm', base: 'gm', factor: 1, step: 50, defaultSmall: 100 },
  L:  { small: 'ml', base: 'L',  factor: 1000, step: 50, defaultSmall: 50 }, // BUG-767: was 1000
  ml: { small: 'ml', base: 'ml', factor: 1, step: 50, defaultSmall: 100 },
```
`step: 50` stays, so on open the "−" button is disabled (`weightSmall <= family.step`, L177) and the **50 gm** pill shows as active — intended.

### E2 — L20-27 `PILLS.Kg`: same list as gm, plus the big units

```js
  Kg: [ // BUG-767: same quick-select list as gm items + 1/2/5 Kg
    { label: '50 gm',  value: 50 },
    { label: '100 gm', value: 100 },
    { label: '250 gm', value: 250 },
    { label: '500 gm', value: 500 },
    { label: '750 gm', value: 750 },
    { label: '1 Kg',   value: 1000 },
    { label: '2 Kg',   value: 2000 },
    { label: '5 Kg',   value: 5000 },
  ],
```

### E3 — L36-43 `PILLS.L`: same in ml / L

```js
  L: [ // BUG-767
    { label: '50 ml',  value: 50 },
    { label: '100 ml', value: 100 },
    { label: '250 ml', value: 250 },
    { label: '500 ml', value: 500 },
    { label: '750 ml', value: 750 },
    { label: '1 L',    value: 1000 },
    { label: '2 L',    value: 2000 },
    { label: '5 L',    value: 5000 },
  ],
```
`PILLS.gm` and `PILLS.ml` are **not** changed.

### E4 — L115 and L129: keep gram precision (1 gm = 3 decimals of Kg)

L115 (`handleConfirm`):
```js
    onConfirm(parseFloat(weightBase.toFixed(3))); // BUG-767: was toFixed(2) — 125 gm became 0.13 Kg
```
L129 (`handleInputKeyDown`, CR-482 Enter path — must stay identical in behaviour to the button):
```js
    onConfirm(parseFloat((clamped / family.factor).toFixed(3))); // BUG-767: was toFixed(2)
```
Nothing else in the file changes: `updateWeight` (L82-88), `handleInputChange` (L90-98), `handleInputBlur`, `formatWeightDisplay` (L58-65), the preview and the JSX stay exactly as they are.

Backend contract (answered 2026-12-25): `order_details.quantity` is `decimal(10,3)`; place/update keep the quantity as sent; amount = `round(rate × qty, 2)`; KOT/bill print 3 decimals. So 0.125 survives the round trip; `orderTransform.js` needs no change (`quantity: item.qty`, `fromAPI` `qty: detail.quantity`).

## 4. Execution sequence (Implementation agent)
1. Step 0: re-verify the 7 anchors in section 0; `grep -rn "BUG-767" frontend/src` = 0 hits.
2. Apply E1-E4 (single file).
3. Write the new test file; run `cd /app/frontend && CI=true yarn test WeightEntryModal --watchAll=false` → **both** files must pass (BUG-648 unchanged).
4. Webpack compiles with no new warning.
5. Browser self-check on preprod (outlet 69, item priced per Kg at 666.67, GST 5% exclusive): M1-M4 below.
6. Registry checklist (section 6) + QA handover (include the known-consequence note of section 7, R3/R4).

## 5. Verification Matrix

| # | Edit | Check | How | Auto? |
|---|---|---|---|:---:|
| T1 | E4 | Kg item, type `125`, press **Add to Cart** → `onConfirm` called with **0.125** (not 0.13) | RTL + jest | YES |
| T2 | E4 | Kg item, type `255` → `onConfirm(0.255)`; `1255` → `1.255`; `1` → `0.001` | RTL | YES |
| T3 | E4 | Enter key path (`kbdEnabled`) gives the **same** value as the Add button for 125 / 255 / 1255 | RTL (keyDown Enter) | YES |
| T4 | E4 | Enter below the minimum clamps to 50 gm → `0.05`; invalid input → no `onConfirm`, error shown (CR-482 behaviour kept) | RTL | YES |
| T5 | E4 | gm item (factor 1): type `125` → `onConfirm(125)`; no decimals introduced | RTL | YES |
| T6 | E4 | No float tail is ever sent: value equals `parseFloat(x.toFixed(3))` (e.g. 0.175 not 0.17500000000000002) | jest | YES |
| T7 | E1 | Kg item opens with input **50** and the `50 gm` pill active; "−" disabled on open | RTL | YES |
| T8 | E1 | L item opens with **50** (ml); gm item still opens at **100**, ml item at **100** | RTL | YES |
| T9 | E2/E3 | Kg item shows 8 pills `50/100/250/500/750 gm, 1 Kg, 2 Kg, 5 Kg` (testids `weight-pill-50…5000`); L the same in ml/L; gm and ml pill lists unchanged (6) | RTL | YES |
| T10 | E2 | Clicking a pill sets the input and the active highlight follows the typed value | RTL | YES |
| T11 | all | `WeightEntryModal.bug648.test.jsx` still passes unchanged (select-on-focus, Kg item) | jest | YES |
| M1 | E4 | Preprod, Kg item @ 666.67 + 5% GST: type **125 gm** → cart line reads **"125gm" ₹83.33**; Collect Bill **₹87.50** (GST 4.17); place order → backend `quantity` 0.125, `food_amount` 83.33, `order_amount` 87.50; reload shows 125gm | browser + API echo | NO |
| M2 | E4 | Spread check against the backend echo: 255 gm → ₹178.50; 100 gm → ₹70; 250 gm → ₹175; 500 gm → ₹350; 1 Kg → ₹700; 1 gm accepted. POS total = backend total for each | browser + API | NO |
| M3 | E1/E2 | Weight window for a Kg item opens at 50 gm with the 8 buttons; L item same in ml/L; gm/ml items unchanged; keyboard mode (CR-482) Enter adds the typed weight | browser | NO |
| M4 | regression | Non-weight items, weight items without tax, gm/ml items, GST/VAT toggles (BUG-647/683), per-item tax rounding (BUG-684), QSR/keyboard mode (CR-482), cancel + re-add of a weighted line, split/merge screens with a weighted line: unchanged | browser smoke | NO |
| M5 | print | Owner, real printer: KOT and bill for a 125 gm line print the weight correctly (backend-rendered) | owner smoke | NO |

Counts: **16 checks — 11 automated, 5 manual.**

## 6. Post-code Registry Checklist
```
- [ ] registry.json: BUG-767 → status/gate IMPLEMENTED (GATE_5A_IMPLEMENTED), sprint_key dec_sprint, files listed
- [ ] BUG_TRACKER.md: BUG-767 row → IMPLEMENTED (scope-cut version)
- [ ] FILE_OWNERSHIP.md: add WeightEntryModal.jsx + WeightEntryModal.bug767.test.jsx (BUG-767, date)
- [ ] // BUG-767 marker on every edited block
- [ ] CONTROL_DASHBOARD.md + handover file for QA (carry the section 7 known-consequence note)
```

## 7. Risk register

| # | Risk | L | Mitigation |
|---|---|---|---|
| R1 | A 4-decimal quantity reaches the backend (input still allows `125.5` gm → 0.1255 Kg → `toFixed(3)` = 0.126, backend keeps 0.126 but the modal preview showed 83.66) | Low (cashiers type whole gm) | OD-767-09 (whole-gm input) is **out of scope by owner**; T6 proves nothing beyond 3 decimals is sent; QA flags it, owner can add later |
| R2 | POS line total (0.125 × 666.67 = 83.33375) vs backend `round(rate×qty,2)` differ by a paisa at a `.005` boundary | Low | maths unchanged by this plan; M2 compares a weight spread against the backend echo |
| R3 | **Known consequence of the scope cut:** the cart +/− stepper still rounds to 2 decimals, so 125 gm "+" jumps to 180 gm (`CartPanel.jsx` L368-379, L1403-1408) | Certain | Owner informed (IA section I); QA records it as expected, not a new defect |
| R4 | **Known consequence:** a quantity of 1 Kg or more still shows 2 decimals in labels (1.255 Kg → "1.26 Kg" in the modal L62, cart L191/L375, Collect Payment L206) while billing uses the real 1.255 | Certain | Display only; owner informed (OD-767-10 not built); QA records it |
| R5 | Opening a Kg item at 50 gm changes a habit (1 Kg was preselected) and the "−" button starts disabled | Medium | OD-767-06; confirm at Gate 4 (section 8) |
| R6 | Enter path and Add button drift apart | Low | T3 asserts both give the same value |
| R7 | BUG-648 select-on-focus regression | Low | T11; the BUG-648 test file is not edited |
| R8 | CR-577 will touch the same modal later | Low | sequence BUG-767 first (IA §7) |

## 8. Owner decisions still needed
None blocking. **Two confirmations at Gate 4 (both recommended as planned):**
- The Kg list keeps **1 Kg / 2 Kg / 5 Kg** on top of the gm list (8 buttons) — "same as the /gm items" read as "the gm buttons are also there", per OD-767-06.
- Kg / L items **open at 50 gm / 50 ml** (OD-767-06/07). Say the word if you prefer the window to still open at 1 Kg.

## 9. Handover
"Plan ready at `plans/BUG-767_IMPLEMENTATION_PLAN.md`. 4 edits in 1 file (`WeightEntryModal.jsx`) + 1 new test file (~18 lines of source). Code reality: NONE for the frontend fix (backend delivered). Scope: the owner's two changes only — 3-decimal weight on Add/Enter and the Kg/L quick-select list opening at 50; will NOT touch OrderEntry, CartPanel, CollectPaymentPanel, CancelFoodModal, transforms or tax maths. Verification matrix: 16 checks (11 automated, 5 manual). Known consequences of the cut (cart stepper 2-decimal rounding, ≥1 Kg labels) carried to QA. Owner decisions needed: none blocking; 2 confirmations listed. Awaiting Gate 4 GO."
