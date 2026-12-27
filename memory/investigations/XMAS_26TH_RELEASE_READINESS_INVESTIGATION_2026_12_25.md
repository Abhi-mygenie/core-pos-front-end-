# Investigation: which CR/BUG items are needed for the xmas-26th release, and are they ready?

**Role:** 6 INVESTIGATION (AGENT_PROMPT_ALPHA v0.7) · **Date:** 2026-12-25 · **Branch:** `xmas-26th-release` @ `92464e99` · **Steps used:** 8/10 · **No code changed. No gate advanced. No registry edits.**
Evidence: `control/registry.json`, handover `SESSION_HANDOVER_XMAS_26TH_RELEASE_2026_12_25.md`, impact analyses, QA report CR-576, code greps in `frontend/src`.

## 1. Release set (registry, owner decision 2026-12-24): 5 items, not 3-4

| ID | Gate now | Code in repo? | Blocker | Ship-ready? |
|---|---|---|---|---|
| CR-576 | GATE_5B_QA_PASS (F1/F2 fixed, re-test 3/3) | YES (`OrderReportBetaPage.jsx`, `utils/foodMenu.js`, test) | Owner Gate 6 smoke only. Reconcile-ON case (A2) never testable on preprod | **YES after Gate 6** |
| BUG-768 | GATE_2_IA_COMPLETE (decisions D-768-1..4 recorded) | NO (`PaymentsMockup.jsx` still drops `d.payments`) | None. Needs Gate 3 plan, Gate 4 GO, implement, QA | **Not yet. Doable (1 file)** |
| CR-584 | GATE_2_IA_COMPLETE_BACKEND_BLOCKED | NO | Backend must add menu (`food_for`/`food_id`) to `top-food sales-report`. Brief ready, **not sent** | **No. Blocked** |
| BUG-767 | GATE_2_IA_DRAFT | NO (weight rounding still `toFixed(2)` in `WeightEntryModal.jsx` L115/129) | Owner choice of fix option. B1 (3-decimal qty) unanswered. Money / order-entry area (HIGH) | **No** |
| CR-582 | GATE_1_INTAKE, BACKEND-BLOCKED | NO | Backend B4 (who draws KOT/bill text), no answer | **No** |

Not in release (owner): BUG-769, BUG-770 (Gate 1). CR-583 parked.

## 2. Finding

Only **CR-576** is close to shippable. **BUG-768** is the only other item that can be finished without waiting on anyone. CR-584, CR-582 and BUG-767 are all waiting on backend or owner input, and none has code.
If the owner wants a realistic 3-4 item release, the registry set needs trimming. Suggested cut (owner decision, not made here):
- **Ship:** CR-576 (smoke) + BUG-768 (Gate 3 to QA).
- **Ship only if backend answers in time:** CR-584 (after brief is sent, reply verified, Gate 3, build, QA).
- **Defer:** CR-582, BUG-767 (the Kg-pricing data workaround already works for the tested weights; weights not in 10 gm steps still bill wrong, e.g. 125 gm billed as 130 gm).

## 3. Release hygiene

- 6 files `frontend/public/BACKEND_BRIEF_*.{md,html}` are public and ship in production builds. Remove before release. Also check for other mockups/design JSON in `frontend/public/` (CR-576 plan said to move them out before QA).
- Memory `registry.json` and `CONTROL_DASHBOARD.md` say the same as the handover. No drift found for the 5 items.
- App compiles on this branch (1 lint warning, `SettlementReportMockup.jsx`, pre-existing).

## 4. Retroactive candidates
NONE. No code exists for BUG-768, CR-584, BUG-767 or CR-582.

## 5. Recommendations (next steps, in gate order)
1. Owner: decide the final 3-4 item release set (section 2).
2. Owner: Gate 6 smoke for CR-576 on preprod.
3. PLANNING: BUG-768 Gate 3 plan, then owner Gate 4 GO.
4. Owner/team: send the CR-584 backend brief (`backend_briefs/BACKEND_BRIEF_CR-584_TOP_FOOD_SALES_MENU_2026-12-25.md`); chase B1 and B4.
5. Owner: pick a BUG-767 fix option if it stays in the release.
