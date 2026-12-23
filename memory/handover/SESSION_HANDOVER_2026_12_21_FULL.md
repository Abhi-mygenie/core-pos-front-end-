# Session Handover — 2026-12-20 / 2026-12-21 — FULL (CR-576 built and QA-passed; CR-583 planned; CR-582 and BUG-767 reviewed)

**Push status:** pushed to GitHub on a new branch named by the push time (see the last section; the previous push `20261221_075712` was before the last doc updates)
**Registry synced:** YES (`control/registry.json`, `CR_REGISTRY.md`, `FILE_OWNERSHIP.md`, owner decisions file)
**Scope drift:** NONE (every code change followed an approved plan; one tiny extra: "1 order" singular on chips)
**Next:** (1) owner gives **Gate 4 GO** for CR-583 → implementation; (2) forward the backend brief(s); (3) CR-576 Gate 6 owner smoke; (4) BUG-767 Gate 3 plan after backend answer B1

Read this file first. Rules of the project live in `control/AGENT_PROMPT_ALPHA.md` (roles: Intake, Planning, Implementation, QA, Bug Fix). The owner approves at Gate 4 before any code. The testing agent is mandatory after implementation (it was NOT used in the CR-576 deployment session by explicit owner rule).

---

## 0. What this session was (chronological)

1. **Environment:** the repo `Abhi-mygenie/core-pos-front-end-` branch `20261218_054317` was deployed into `/app` (frontend only, `yarn install`, `yarn start` under supervisor on 0.0.0.0:3000, memory folder in sync with remote). Frontend `.env` rebuilt from the values the owner gave; four keys were collected through the secure card (`REACT_APP_FIREBASE_API_KEY`, `REACT_APP_FIREBASE_VAPID_KEY`, `REACT_APP_CRM_API_KEYS`, `REACT_APP_GOOGLE_MAPS_KEY`). A GitHub token (`GITHUB_PAT`, backend env) was also collected; it is never written to files. Pushes so far: `20261220_104857`, `20261221_075712`, and the final one listed in section 8.
2. **CR-576 (report split by food menu), Phase 1:** Planning (Gate 2) → backend probe → design mockup → Gate 3 plan → Gate 4 GO → implementation → QA (13/13 pass, 1 blocked) → bug fixes F1/F2 → re-test.
3. **Order #000340 investigation** (mixed Kop + Normal order) → created **CR-583** (block merge / transfer across menus): intake → validation → Gate 2 → Gate 3. **Waiting for Gate 4 GO.**
4. **Reviewed CR-582 and BUG-767** (weight unit on KOT/bill, and decimal precision) and recorded the owner's "is it backend or frontend?" answer.

---

## 1. CR-576 — Orders (Beta) report split by food menu — DONE, QA PASS (Gate 5B), awaiting owner smoke (Gate 6)

**Status in registry:** `GATE_5B_QA_PASS` (Phase 1). Assignee Abhishek.
**Owner decisions:** `control/OWNER_DECISIONS_CR576_CR583_2026_12_21.md` (11 decisions).

### What was built (all in git; markers `// CR-576`)
| File | What |
|---|---|
| `frontend/src/pages/reports-module/OrderReportBetaPage.jsx` | Menu dropdown (`filter-menu`) after PG; **Menu column** after "Type" (`menu-col-header`, `menu-cell-<order_id>`); **per-menu totals strip** (`per-menu-totals-strip`, chips `menu-chip-<key>`, optional dashed "No menu value" chip, hint text); clicking a chip sets / clears the Menu filter; `menuLabels` + `menuTotals` memos (follow tab and all filters EXCEPT Menu; amount = `getDisplayAmount`, so chips add up to `summary-amount`); F2 `useEffect` that clears the Menu filter if its menu is absent in a newly loaded range |
| `frontend/src/utils/foodMenu.js` (NEW) | `menuKey`, `buildMenuLabels` (custom names kept exactly; only Normal/Party/Premium/Aggregator get a capital if lowercase), `listMenus`, `matchesMenuFilter` (blank-menu rows stay visible), `buildMenuTotals`, `menuBadgeCls` |
| `frontend/src/__tests__/utils/foodMenu.cr576.test.js` (NEW) | 9 jest tests, all pass |
| Not touched (by decision) | PDF export, Excel code (backend adds "Food Menu" last column), KPI strip and Grand Total, `reportService.js`, R5 hotspots |

### Backend reply (attached) and verification
- Reply: `backend_replies/CR-576_PHASE1_BACKEND_REPLY_2026_12_20.md` (copy in `handover/SESSION_2026_12_21_ATTACHMENTS/`). `food_for` on every report row (never null; Normal/Party/Premium/Aggregator or custom outlet names as created; old orders default to Normal; some very old rows lowercase `normal`; mixed orders show one item's menu), Excel new last column "Food Menu".
- Probed on preprod 2026-12-21 (`evidence/CR-576/probe_food_for.py`, summary JSON): PASS. 340 unique rows over ~12 months, 0 blank; values seen Normal, Aggregator, Premium and a custom `kop`; all 6 aggregator-source rows = Aggregator; the report is restaurant-wide (not filtered by the employee's menu); Excel header 64 columns, Food Menu last, 13/13 values equal the list API.
- Not seen in real data: lowercase `normal`, hold/merged/partial rows, 7+ custom menus (tested with rewritten responses in the browser only).

### QA outcome (`test_reports/QA_REPORT_CR-576_2026-12-21.md`)
13 executed cases pass; 1 blocked (reconcile-ON layout, needs a restaurant with that setting). Findings fixed and re-tested: **F1** custom menu `kop` was shown as "Kop" (now exact); **F2** a selected menu that no longer exists after a date change left an empty table with "All" in the dropdown (now auto-resets).
Known / not caused by CR-576: PDF export prints an empty table (reads `day.orders`, API returns `day.report`; owner chose to leave it; **not yet registered as a bug**); KPI strip shows 0 on ranges over 31 days (merged chunks lack `order_stats`); backend date quirk (a range `D..D` can miss orders of day D; use `D..D+1`).

### Docs (all in `memory/`)
`impact/CR-576_IMPACT_ANALYSIS.md`, `plans/CR-576_IMPLEMENTATION_PLAN.md`, `handover/QA_HANDOVER_CR-576_2026-12-21.md`, `handover/SESSION_HANDOVER_2026_12_21_CR576_IMPL.md`, `investigations/CR-576_REPORT_MENU_SPLIT_INVESTIGATION_2026_12_20.md`, `backend_briefs/BACKEND_BRIEF_CR-576_PHASE1_2026-12-20.md`, `mockups/cr576-food-menu-split-mockup.html`, `design/CR-576_design_guidelines.json` (the mockup and the design JSON were moved out of `frontend/public` and the repo root so they do not ship).

### What the next agent must do for CR-576
Gate 6 owner smoke (open Orders (Beta), try filter and chips, open an Excel file); ask backend for one real sample each of lowercase `normal` and a custom menu name; register the PDF bug if the owner wants it; Phase 2 (all Insights reports by menu) is not started and needs a backend design.

---

## 2. Order #000340 investigation (mixed-menu order)

`investigations/CR-576_ORDER_340_MIXED_MENU_INVESTIGATION_2026_12_21.md` + `evidence/CR-583/order_000340_mixed_menu_evidence.json`.
Order #000340 (id 1579560) holds *korean gimchi* (menu `kop`, ₹100) and *nol* (menu `Normal`, ₹100); the gimchi line was moved in from #339 (now cancelled, empty). The report labels the whole ₹200 as Normal because the backend returns one menu per order. Owner: **keep the report as is** and **prevent the cause** (CR-583). Existing mixed orders are left alone.

---

## 3. CR-583 — Block merge / transfer of items between orders of different food menus

**Status in registry:** `GATE_3_PLAN_DRAFT` — plan ready, **awaiting owner Gate 4 GO** (and the optional hint OD-583-06). P1, HIGH risk, client ALL, assignee Abhishek.
**Docs:** intake `change_requests/CR-583_BLOCK_MIXED_MENU_MERGE_TRANSFER.md`, validation `…/CR-583_INTAKE_VALIDATION_2026_12_21.md`, `impact/CR-583_IMPACT_ANALYSIS.md`, **`plans/CR-583_IMPLEMENTATION_PLAN.md` (exact code, test checklist)**, `handover/INTAKE_HANDOVER_CR-583_MIXED_MENU_BLOCK_2026_12_21.md`, backend brief v2 `backend_briefs/BACKEND_BRIEF_CR-583_MIXED_MENU_BLOCK_2026-12-21.md` (copy-ready message at the top; **not sent**, no reply yet).

**Decisions (owner):** frontend gate does not wait for backend; scope = merge + item transfer; menu unknown → allow; blocked targets HIDDEN in the existing list filters; an already-mixed order can take nothing new (moving one item out to a matching order is allowed); add-item guard and transfer-to-room are separate follow-ups (not registered yet).

**Plan in one paragraph:** new `src/utils/menuGuard.js` (pure helpers; menu of an order = the active lines' `food_details.food_for` in `order.rawOrderDetails`, ignoring cancelled lines and the "Check In" marker; compare case-insensitively), plus one extra condition in the existing `occupiedOrders` filters of `MergeTableModal.jsx` and `TransferFoodModal.jsx`; **`OrderEntry.jsx`, `orderTransform.js`, `CollectPaymentPanel.jsx` are NOT touched**; 10 unit + 7 component + 11 browser checks (browser checks are read-only: never press Confirm on real preprod orders). Testing agent required after the build. Optional hint line "N order(s) of a different food menu are not shown" needs the owner's yes/no.

**Conflicts:** BUG-656 (edit lock, adjacent only, different lines), BUG-470 (permissions in `OrderEntry.jsx`, adjacent).
**Key finding to remember:** "one menu per employee" does not close the add-item path (two employees can edit one order; employee 5865 has both a Normal and a kop order).

---

## 4. CR-582 and BUG-767 (reviewed, no code, no status change)

- **CR-582** — weight unit on KOT/bill/screens (1 Kg/1 L or more = big unit, under = whole gm/ml; Sold By only for pricing). `GATE_1_INTAKE — BACKEND-BLOCKED`. Blocked on backend question **B4** (who draws the KOT/bill text: backend template or print agent); the brief exists but no reply and the sending is unconfirmed. Intake doc: `change_requests/CR-582_INTAKE_2026-12-20_WEIGHT_UNIT_ON_KOT_BILL.md`.
- **BUG-767** — weighted item ₹670 vs ₹704 and odd-weight rounding. `GATE_2_IA_DRAFT` (Impact Analysis `impact/BUG-767_IMPACT_ANALYSIS.md`). Owner asked on 2026-12-21 whether it is backend-only. **Answer recorded in the registry:** both. (a) The ₹670/₹704 mismatch = the backend stores the order-line rate with 2 decimals and the POS recomputes from it; the owner's data change (price per Kg, e.g. 666.67) fixes the tested weights with no code. (b) Odd weights (125 gm billed as 130 gm, 255 gm as 260 gm) are a **frontend** precision bug in 4 files (`WeightEntryModal`, `CartPanel` stepper, `CollectPaymentPanel` formatQty, `CancelFoodModal`), about 20-40 lines, no tax math; it is only safe if the backend keeps a **3-decimal quantity** (question **B1**, no reply on file; owner-approved fallback = 10 gm steps with a warning). Next: Gate 3 plan once B1 is answered (or with the fallback).
- CR-577 (reverse gram calculation) is also at intake and touches the same weight window: sequence with BUG-767.

---

## 5. Open items (priority order for the next agent)
1. **Gate 4 GO for CR-583** (owner), then Implementation → testing agent → QA.
2. **Forward backend briefs** (owner has to; agents have no channel): CR-583 v2, BUG-767 (B1 3-decimal quantity, B4 print unit). Record replies in `backend_replies/`.
3. **CR-576 Gate 6** owner smoke; ask backend for sample orders (lowercase `normal`, custom menu); decide on Phase 2 (Insights).
4. **Register** (if the owner wants): empty PDF export bug; add-item menu guard CR; transfer-to-room across menus CR; backend date-window quirk question.
5. A full order → settle → report smoke was **not** run for CR-576 (placing a real order on preprod was not authorised).

## 6. Environment and tooling notes
- Preview URL is in `frontend/.env` (`REACT_APP_BACKEND_URL`); the app talks to the preprod API `https://preprod.mygenie.online`. Login for testing: owner-supplied preprod accounts; **never store the password in files** (probe script reads `E`/`P` or `PROBE_EMAIL`/`PROBE_PASS` from the environment). Report page route: `/reports-module/order-report-beta`.
- Running orders API: `GET /api/v1/vendoremployee/pos/employee-orders-list?role_name=Manager`; single order: `POST /api/v2/vendoremployee/get-single-order-new {order_id}`; both carry `food_details.food_for` per line.
- Jest: `cd frontend && CI=true npx craco test --watchAll=false --testPathPattern=<name>`.
- Platform auto-commits the working tree; `.env` files are untracked and must never be pushed.
- Pre-existing webpack warning in `SettlementReportMockup.jsx` / `SalesAuditPage.jsx` (not ours).

## 7. Attachments (copies in `handover/SESSION_2026_12_21_ATTACHMENTS/`)
Backend reply (`CR-576_PHASE1_BACKEND_REPLY_2026_12_20.md`); investigations (`CR-576_REPORT_MENU_SPLIT_INVESTIGATION_2026_12_20.md`, `CR-576_ORDER_340_MIXED_MENU_INVESTIGATION_2026_12_21.md`, `BUG-767_PRINT_UNIT_INVESTIGATION_2026_12_20.md`); backend briefs (CR-576 Phase 1, CR-583 v2, BUG-767); `QA_REPORT_CR-576_2026-12-21.md`; evidence (`probe_summary_2026-12-21.json`, `order_000340_mixed_menu_evidence.json`). Originals stay in their normal folders (`backend_replies/`, `investigations/`, `backend_briefs/`, `test_reports/`, `evidence/`).

## 8. Git
All work is committed by the platform; pushed to the owner's repo `Abhi-mygenie/core-pos-front-end-` on timestamp branches: `20261220_104857` (deployment), `20261221_075712` (after CR-583 plan), and the final branch for this handover (name = push time, recorded in the final chat message and below if set).
