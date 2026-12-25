# SESSION HANDOVER — "xmas-26th release" (sessions 2026-12-24 → 2026-12-25)

**Branch pushed:** `xmas-26th-release` (owner asked for "xmas-26th release"; Git does not allow spaces, so `-` is used). Earlier push same day: `20261225_135421`.
**Base branch:** `20261223_142729` (commit `60b150fc`) → deployed into `/app` as-is.
**Roles used (AGENT_PROMPT_ALPHA.md):** Role 6 INVESTIGATION → Role 1 INTAKE → Role 2 PLANNING (Gate 2 Impact Analysis only).

## 0. Read this first

- **NO application code was changed or fixed in these sessions.** Only `memory/` documents and evidence, plus public copies of two backend briefs in `frontend/public/`.
- No testing agent was used (nothing was built). Live checks were done with curl + browser screenshots on preprod.
- Preprod test account for outlet "TH" is owner-supplied. **Do not store the password in memory files**; ask the owner in chat if needed.
- `frontend/public/BACKEND_BRIEF_*.md/.html` are **publicly reachable and ship with production builds** → remove before any production release.

## 1. Release set (dec_sprint, "xmas-26th")

| ID | What | Status now | Blocker | Next step |
|---|---|---|---|---|
| **CR-576** | Orders (Beta) split by food menu (Menu filter, column, per-menu totals; "Multiple" for mixed orders) | GATE_5B_QA_PASS (code done earlier) | none | **Owner Gate 6 smoke on preprod.** Multi-menu orders allowed and shown as "Multiple" (backend sends it). |
| **CR-582** | Weight unit on KOT and bill | GATE_1_INTAKE | **Backend B4** (who draws KOT/bill text) | Wait for backend answer. |
| **BUG-767** | Weighted item ₹700 → ₹0.67/gm → wrong total | GATE_2_IA_DRAFT | **Backend B1** (3-decimal qty) + owner choice of fix option | Wait for backend + owner. |
| **BUG-768** | Payments: Daily Payment Breakdown shows "—" for Cash/UPI | **GATE_2_IA_COMPLETE, owner decisions recorded, NOT blocked** | none | **Next agent: Gate 3 plan (PLANNING role)** |
| **CR-584** | **Item Sales report `/reports-module/item-sales`**: By Menu tab + Menu column (+ download) | **GATE_2_IA_COMPLETE_BACKEND_BLOCKED**, owner decisions recorded | **Backend must add menu to `top-food sales-report`** (brief READY TO SEND) | Send brief → verify reply on preprod → Gate 3 |
| CR-583 | Block merge/transfer across menus | **PARKED** 2026-12-24 (owner) | — | none |

Not in release (registered at Gate 1 only): **BUG-769** Orders (Beta) PDF prints empty table · **BUG-770** Orders (Beta) KPI strip 0 on ranges > 31 days.

## 2. What was done, in order

1. **Deploy** repo branch `20261223_142729` into `/app` (yarn frozen lockfile, supervisor, port 3000). Memory dir verified equal to remote (3,797 files).
2. **Investigation (Role 6):** Payments daily split blank → frontend never maps per-day methods; backend did not send them at the time. Wrote investigation + consolidated backend brief (payments per day, item `food_for`, date-window bug, order-logs `sort_by`).
   - Corrected wrong early claim: order-logs-report "403" was **missing `sort_by`**, not permissions.
3. **Backend reply 2026-12-24** received and **verified on preprod**: `daily[].payments` ✔, `food_for` on `insights-items` ✔, date-window fix ✔. ₹200 vs ₹480 → order #000323 was manually DB-cancelled test order → **closed as test-data exception**.
4. **Owner direction:** CR-583 parked; mixed-menu orders show "Multiple".
5. **Intake (Role 1):** registered BUG-768, CR-584, BUG-769, BUG-770 (all clients, Abhishek).
6. **Planning Gate 2 (Role 2):**
   - BUG-768 IA + live-data IA (bug reproduced live; API sums match on 6 ranges).
   - CR-584 IA **v1** targeted `/reports-module/items` (Item Ledger) → **owner corrected: Item Ledger is NOT changed; feature goes to `/reports-module/item-sales`.** v1 superseded.
   - CR-584 IA **v2** on `ItemSalesLedgerMockup.jsx`: live probe shows `top-food sales-report` has **no `food_for`/`food_id` and merges the same dish from two menus** (24 Dec: a1 kop ₹100 + a1 Premium ₹20 → one row qty 2 ₹120) → **BACKEND BLOCKED**. Backend brief drafted, owner chose backend option.
7. Brief made downloadable via `frontend/public/`; work pushed to `20261225_135421`, then this handover to `xmas-26th-release`.

## 3. Owner decisions recorded

**BUG-768:** amount only per cell · keep zero-sale days · **leave "Digital vs Cash Trend" export sheet as it is (stays empty)** · same method list for header/body/footer (₹0 methods hidden).

**CR-584 (Item Sales page):** backend adds menu to its report · **"By Menu" tab + Menu column** (no dropdown) · **Menu column shown once for everyone** even with saved column choice (localStorage `cr136.columnVisibility.v1`) · **Unique Items counts 2** for a dish in two menus · menu badge in By Category/By Station rows (recommended) · missing menu → "Normal" (recommended) · download: Menu column via column chooser + "By Menu" sheet.

## 4. Where the next agent picks up

**Priority 1 — BUG-768 Gate 3 (PLANNING role).** Not blocked.
- File: `frontend/src/pages/reports-module/PaymentsMockup.jsx`
  - L261-265: daily rows keep only date/total/orders → spread `d.payments` as `{[method]: revenue}` (sum duplicates).
  - L542-543 table reads `d[m]` → works once keys exist. L313-316 export uses same rows.
  - Align header/body (`allMethodNames`) and footer (`activeMethods`) lists.
- Do **not** touch the empty "Digital vs Cash Trend" sheet (L276/L338-347).
- QA baseline (outlet TH, 7D 19-25 Dec): 24 Dec Cash ₹420.00, UPI ₹100.00, other days "—", footer ₹420/₹100. Credit/Card/partial payments: mock-only (no preprod data).
- After Gate 3 → owner Gate 4 GO → implementation → **testing agent required**.

**Priority 2 — CR-584: send backend brief, then verify reply.**
- Brief: `memory/backend_briefs/BACKEND_BRIEF_CR-584_TOP_FOOD_SALES_MENU_2026-12-25.md` (public copy `/BACKEND_BRIEF_CR-584_TOP_FOOD_SALES_MENU_2026-12-25.html`).
- When backend replies: probe `POST /api/v1/vendoremployee/top-food%20sales-report {from,to}` for 24 Dec outlet TH; expect 4 rows (premium food Premium 3/300 · a1 kop 1/100 · korean gimchi kop 1/100 · a1 Premium 1/20), root `total_sales` 520.00 unchanged, `food_for` + `food_id` on every row.
- Then Gate 3 for: `api/services/topFoodSalesService.js` (`parseTopFoodSalesRow` L19-58) and `pages/reports-module/ItemSalesLedgerMockup.jsx` (COLUMNS L63-77, DEFAULT_VISIBLE L79-84 + one-time add for saved users, TABS L87-92, new byMenu memo like L254-267, accordion like L659-700, export L298-332). Reuse `utils/foodMenu.js` (CR-576, import only).
- **Sequence:** CR-584 before CR-138 / CR-578 (same page); CR-136 still awaits Gate 6.
- **Do NOT edit** `ItemSalesHybridMockup.jsx` (`/reports-module/items`) for CR-584.

**Priority 3 — CR-576 owner Gate 6 smoke.** CR-582 / BUG-767 wait for backend B4 / B1.

## 5. Side findings (seen live, NOT registered — ask owner before registering)

1. **Preset highlight mismatch** on Payments and Item Sales: `activePreset` starts `'7D'` while dates come from shared context (today→today). (`ItemSalesLedgerMockup.jsx` L107; Payments same pattern.)
2. **Item Ledger (`/reports-module/items`)** shows ₹0 for pending/credit/cancel/comp money though backend sends it (`ItemSalesHybridMockup.jsx` L271-280; 7D pending ₹10,020.62 shown ₹0.00).
3. **Item Ledger Veg Only** filter returns nothing (`isVeg: false`, L268).
4. `top-food sales-report` business-day window differs per range (asked as info Q3 in brief).
5. Orders (Beta) `paid_revenue` 2 Dec ₹3,150 (unpaid aggregator orders) vs Payments ₹0 — not investigated.

## 6. Files of this session (all under `memory/` unless noted)

**Investigation reports**
- `investigations/PAYMENTS_DAILY_BREAKDOWN_INVESTIGATION_2026_12_24.md`

**Backend briefs**
- `backend_briefs/BACKEND_BRIEF_REPORTS_PAYMENT_SPLIT_AND_ITEM_MENU_2026-12-24.md` (sent; answered)
- `backend_briefs/BACKEND_BRIEF_CR-584_TOP_FOOD_SALES_MENU_2026-12-25.md` (READY TO SEND)
- Public copies: `frontend/public/BACKEND_BRIEF_REPORTS_PAYMENT_SPLIT_AND_ITEM_MENU_2026-12-24.{md,html}`, `frontend/public/BACKEND_BRIEF_CR-584_TOP_FOOD_SALES_MENU_2026-12-25.{md,html}` (**remove before prod**)

**Backend replies**
- `backend_replies/REPORTS_BRIEF_REPLY_2026-12-24.md` (reply + our verification)

**Intake**
- `change_requests/DEC_SPRINT_REPORTS_INTAKE_2026-12-24.md`

**Impact analyses (Gate 2)**
- `impact/BUG-768_IMPACT_ANALYSIS.md` (sections 1-9 incl. live data + decisions)
- `impact/CR-584_IMPACT_ANALYSIS.md` (v2, Item Sales page; v1 superseded)

**Evidence**
- `evidence/BUG-PAYMENTS-DAILY/` (API responses + reply-check probes 2026-12-24)
- `evidence/BUG-768/` (owner screenshots)
- `evidence/CR-584/` (owner screenshot, `probe_2026-12-25/` insights-items + Orders Beta incl. #000353, `item_sales_probe_2026-12-25/` top-food sales-report 3 ranges)
- `evidence/IA_LIVE_2026-12-25/` (6 insights-sales + 6 insights-items ranges, Orders Beta 1-25 Dec, `ui/` screenshots)

**Control files updated**
- `control/registry.json`, `control/CR_REGISTRY.md`, `control/BUG_TRACKER.md`, `control/CONTROL_DASHBOARD.md`

## 7. Do not repeat these mistakes

- Treating a 403 as a permission problem without reading the error body (it was missing `sort_by`).
- Assuming which page a route maps to: `/reports-module/items` = `ItemSalesHybridMockup.jsx` (Item Ledger, insights-items); `/reports-module/item-sales` = `ItemSalesLedgerMockup.jsx` (Item Sales, top-food sales-report). **They use different APIs.**
- Planning role never writes code, even if the message says "edit code" — confirm with owner.
