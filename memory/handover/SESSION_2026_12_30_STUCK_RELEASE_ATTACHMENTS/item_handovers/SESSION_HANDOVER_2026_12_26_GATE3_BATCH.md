# SESSION HANDOVER — 2026-12-26 · Planning Gate 3 batch (CR-585, CR-586, CR-584)

**Branch:** `xmas-26th-release` · **Base HEAD at session start:** `92464e99` → **HEAD now:** see `git log -1` (planning commits only)
**Also pushed this session:** snapshot branch **`20261226-153027`** (timestamp branch requested by the owner, same content as `xmas-26th-release` at that moment, commit `b53981ea`).
**Roles used (AGENT_PROMPT_ALPHA.md):** Role 1 INTAKE (CR-585, CR-586) → Role 2 PLANNING Gate 2 → Role 2 PLANNING **Gate 3** (CR-586, CR-585, revision 2 of CR-585, CR-584) → Role 7-style git push.
**Attachments:** `handover/SESSION_2026_12_26_ATTACHMENTS/` (index in section 7).

---

## 0. READ THIS FIRST

- **NO application code was changed, fixed or refactored in this session.** `git status` touched only `memory/**`. Nothing under `frontend/src/` was edited. Any claim of a "fix" in this session means a **document** was fixed, not code.
- **No testing agent was used** (nothing was built). All backend facts come from read-only curl probes on preprod plus owner-relayed backend replies.
- **Preprod credentials are owner-supplied and are NOT stored in `memory/`.** Ask the owner in chat (outlets 69 "The Goan Kitchen", 675 "Mantri", "TH").
- **Nothing is approved for coding.** CR-584, CR-585 and CR-586 all sit at **Gate 3 complete, awaiting the owner's Gate 4 GO**. Do not write code for them until the owner says GO.
- `frontend/public/BACKEND_BRIEF_*.md/.html` (from the 2026-12-25 session) are **publicly reachable and ship with production builds** → remove before any production release. Still open.

## 1. What this session actually produced

| # | Work | Output | Code? |
|---|---|---|:---:|
| 1 | **INTAKE** of the owner's CRM/settings brief, then split into two items | `change_requests/CR-585_CRM_PROFILE_AND_SETTINGS_KEYS_INTAKE_2026-12-26.md`, `change_requests/CR-586_SETTINGS_KEYS_TOGGLES_INTAKE_2026-12-26.md` | no |
| 2 | **Read-only backend probes** for CRM profile / import draft / settings-list on outlets 69 and 675 | `evidence/CR-585/*.json` (6 files, all HTTP 200) | no |
| 3 | **Gate 2** Impact Analysis for CR-586 and CR-585 | `impact/CR-586_IMPACT_ANALYSIS.md`, `impact/CR-585_IMPACT_ANALYSIS.md` | no |
| 4 | Owner decision rounds (OD-586-1/2/3, OD-585-2..7) recorded, incl. the corrected Apply/CRM-push semantics | sections J/K of each IA | no |
| 5 | **Gate 3** Implementation Plan for CR-586 | `plans/CR-586_IMPLEMENTATION_PLAN.md` | no |
| 6 | **Gate 3** Implementation Plan for CR-585 | `plans/CR-585_IMPLEMENTATION_PLAN.md` | no |
| 7 | **Gate 3 revision 2** for CR-585 after the owner said the "Owner access required" message is not needed | same plan + `impact/CR-585_IMPACT_ANALYSIS.md` updated | no |
| 8 | **Gate 3** Implementation Plan for CR-584 | `plans/CR-584_IMPLEMENTATION_PLAN.md` | no |
| 9 | Registry / dashboard updates for every step above | `control/CR_REGISTRY.md`, `control/CONTROL_DASHBOARD.md` | no |
| 10 | Pushed a timestamp snapshot branch at the owner's request | branch `20261226-153027` | no |
| 11 | This handover + attachment pack | `handover/SESSION_HANDOVER_2026_12_26_GATE3_BATCH.md`, `handover/SESSION_2026_12_26_ATTACHMENTS/` | no |

### 1a. Document corrections made this session (so the next agent does not re-derive them)
- **CR-585 revision 2:** removed role gating, the "Owner access required" panel, the "Owner only" label, the `forbidden` error kind, verification case T11's forbidden panel (now a generic-error case), manual case **M2** and the non-owner QA login requirement. A 403 — like any load failure — now shows one state: *"Couldn't load CRM Profile. Try again."* + Retry. Matrix went 29 → **28 checks (20 automated, 8 manual)**.
- **CR-585 Apply semantics corrected** (owner): keeping SQL overwrites CRM **only** on `conflict`; `crm_only` kept as SQL leaves SQL blank and never clears CRM; `sql_only` is not pushed; a second Apply returns 409; the UI must decide from `pos_managed`, never from a stale draft.
- **CR-586 scope grew from 3 to 4 toggles** (+ `e_invoice`), placement Option A (inside the existing General Settings tile, own Save button), no housekeeping hint.
- **CR-584 discrepancy resolved:** the 2026-12-25 investigation §4 suggested "Unique Items" should count distinct `food_id` + menu. The **owner decision D-584-G (row count, no special logic) wins** and is what IA v3 and the Gate 3 plan implement. Ignore the investigation's wording.

## 2. Release set — status right now (`dec_sprint`, "xmas-26th")

| ID | What | Status | Blocker | Next step |
|---|---|---|---|---|
| **CR-576** | Orders (Beta) split by food menu | GATE_5B_QA_PASS (code merged earlier) | none | **Owner Gate 6 smoke** on preprod |
| **BUG-768** | Payments: Daily Payment Breakdown shows "—" for Cash/UPI | **GATE_2_IA_COMPLETE**, owner decisions recorded, backend delivered | none | **Gate 3 plan (PLANNING role)** |
| **CR-584** | Item Sales: Menu column + By Menu tab | **GATE_3 PLAN READY** | owner Gate 4 GO · **PD-584-1** · **OD-584-J** (production backend) | Owner GO → implement |
| **CR-585** | Owner CRM Profile page (import review + editor + sync) | **GATE_3 PLAN READY (rev 2)** | owner Gate 4 GO · backend B-585-3..6 (QA-only) | Owner GO → implement |
| **CR-586** | General Settings: 4 server toggles | **GATE_3 PLAN READY** | owner Gate 4 GO | Owner GO → implement |
| **BUG-767** | 125 gm becomes 130 gm; Kg/L quick-pick list shorter than gm/ml | **GATE_2_IA_COMPLETE (v2)**, backend answered (3-dec qty OK) | none for planning | **Gate 3 plan**, scope narrowed by the owner to exactly two things (section 4) |
| **CR-582** | Weight unit on KOT and bill | GATE_1_INTAKE | backend F-582-1 / F-582-2, KOT print unverified | owner + backend |
| CR-583 | Block merge/transfer across menus | **PARKED** (owner, 2026-12-24) | — | none |
| BUG-769 / BUG-770 | Orders (Beta) PDF empty table · KPI strip 0 on > 31-day ranges | GATE_1_INTAKE | — | not in this release |

## 3. Gate 4 queue — exactly what the owner must answer

| Item | Ask |
|---|---|
| **CR-584** | **PD-584-1**: approve 5 additive lines in the shared `utils/reportExporter.js` for a 3-decimal `qty3` Qty format (needed for OD-584-H; the existing `decimal` format rounds 0.125 → 0.13). Fallbacks if refused: export Qty as text, or accept 2 decimals. Also **OD-584-J**: confirm `food_for`/`food_id` is live on production |
| **CR-585** | GO. (Owner decisions are all closed; QA needs backend B-585-3..6 answers and permission to write on outlets 69 and Mantri — already given) |
| **CR-586** | GO. Optional: rename the proposed section heading "Order, Room & Invoice Settings" |

## 4. Where the next agent picks up (in priority order)

### Priority 1 — the owner's Gate 4 GO, then IMPLEMENTATION
Implement **only** what the matching plan locks. Each plan has a *Plan-freshness check* section 0: **re-verify those line numbers first** (Step 0 entry verification) and stop if the file drifted.
- `plans/CR-586_IMPLEMENTATION_PLAN.md` — smallest, 3 edits + 2 test files, 19 checks. Start here if the owner GOes several items.
- `plans/CR-584_IMPLEMENTATION_PLAN.md` — 15 edits in 3 source files + 2 test files, 19 checks. Needs PD-584-1 answered before step E15.
- `plans/CR-585_IMPLEMENTATION_PLAN.md` — largest: 2 existing files + 5 new source files + 3 test files, 28 checks. QA writes are **irreversible** (Apply flips `pos_managed` one way) — only outlets 69 and Mantri, log every write.
- After coding: EXIT GATE 5/5 (registry sync, CR_REGISTRY row, FILE_OWNERSHIP, `// CR-XXX` markers, clean compile) → QA handover → **testing agent is required for CR-584 and CR-585**.

### Priority 2 — BUG-768 Gate 3 (not blocked, backend delivered)
- File: `frontend/src/pages/reports-module/PaymentsMockup.jsx`
  - L261-265: daily rows keep only date/total/orders → spread `d.payments` into `{[method]: revenue}` (sum duplicates).
  - L542-543 table reads `d[m]` → works once the keys exist. L313-316 export uses the same rows.
  - Align the header/body list (`allMethodNames`) with the footer list (`activeMethods`).
  - Do **not** touch the empty "Digital vs Cash Trend" sheet (L276 / L338-347) — owner decision.
- Owner decisions on file: amount in each cell · keep zero-sale days · ₹0 methods hidden.
- QA baseline (outlet TH, 19-25 Dec): 24 Dec Cash ₹420.00, UPI ₹100.00, other days "—", footer ₹420 / ₹100.

### Priority 3 — BUG-767 Gate 3, **owner-narrowed scope (do not widen)**
The owner cut this to exactly two outcomes:
1. **Stop 125 gm becoming 130 gm.** Root cause proven: `WeightEntryModal.jsx` **L115 and L129** `toFixed(2)` on the base unit (10 gm steps for a Kg item). Backend stores `decimal(10,3)` and does not round, so this is frontend-only. Quantity labels/steppers that also round to 2 dp: `CartPanel.jsx`, `CollectPaymentPanel.jsx` (`formatQty`), `CancelFoodModal.jsx`.
2. **A `/kg` item must show the same quick suggestions as a `/gm` item** (OD-767-06): open at 50 gm and show 50, 100, 250, 500, 750 gm, 1 Kg, 2 Kg, 5 Kg. Today `PILLS.Kg` / `UNIT_FAMILIES.Kg.defaultSmall: 1000` give 6 pills starting at 1 Kg. **Same change for L vs ml.**
Everything else once discussed for BUG-767 (tax hint OD-767-02, whole gm/ml OD-767-09, label decimals OD-767-10) is **out of scope unless the owner reopens it**. Note: `WeightEntryModal.jsx`-adjacent files include R5 hotspots (`OrderEntry.jsx`, `orderTransform.js`) → full gate flow, regression checklist.

### Priority 4 — housekeeping before any production release
- Remove `frontend/public/BACKEND_BRIEF_*` (public and shipped in builds).
- CR-136 Gate 6 owner smoke is still pending and owns both CR-584 target files; CR-138 and CR-578 must re-baseline **after** CR-584 ships.

## 5. Facts a new agent would otherwise re-derive

- **Backend truth** for every item is collected in `SESSION_2026_12_26_ATTACHMENTS/BACKEND_REPLIES_DIGEST_2026_12_26.md`. Read it before probing anything again.
- **Two-menu proof data** (use for CR-584 QA): outlet 69, 24 Dec → 4 rows, `a1` appears twice (`kop` ₹100 id 248367, `Premium` ₹20 id 248368), root total ₹520.00. Outlet Mantri 1 Jan-25 Dec → 284 rows, all `Normal`, root 706,175.23.
- **`utils/foodMenu.js` (CR-576) is reused, never edited.** Its helpers read **`row.food_for`** (snake_case), while `parseTopFoodSalesRow` returns camelCase → the CR-584 plan keeps a `food_for` alias on the parsed row.
- **localStorage:** never rename `cr136.columnVisibility.v1` (R8). CR-584 adds the Menu column once through a **new** flag key `cr584.menuColAdded.v1`.
- **Export formats** available in `utils/reportExporter.js`: `text | inr | integer | decimal | date | percent`. `decimal` is fixed at 2 dp — that is why CR-584 asks for `qty3`.
- **CR-585 one-way rule:** once `GET crm-profile` says `pos_managed:true`, never call `import-draft` and never reopen the review, even if the backend still returns an old draft.
- **CR-586 partial write rule:** send only the toggles the user actually flipped; omitted keys stay unchanged. Values: `"Yes"/"No"` for 3 keys, boolean for `auto_hk_on_rm_checkout`.
- **Settings tile count today is 13**; CR-585 makes it 14 (`crm-profile` before `notification-test`).

## 6. Risks / watch-outs carried forward

| # | Risk | Where |
|---|---|---|
| 1 | CR-584 / CR-585 backend changes verified on **preprod only** — production deploy unconfirmed | OD-584-J, CR-585 plan R11 |
| 2 | CR-585 QA writes are irreversible (Apply) and touch real preprod data | CR-585 plan R10, backend B-585-4 |
| 3 | Four items queue on the same two Item Sales files (CR-136 Gate 6, BUG-704, CR-138, CR-578) | CR-584 plan R7 |
| 4 | Public backend briefs under `frontend/public/` ship with builds | section 0 |
| 5 | BUG-767 touches R5 hotspots; keep the owner's narrow scope | Priority 3 |

## 7. Attachment index — `handover/SESSION_2026_12_26_ATTACHMENTS/`

**Backend replies**
- `BACKEND_REPLIES_DIGEST_2026_12_26.md` — all six replies (BUG-767 B1, CR-582 B4, CR-584, BUG-768, CR-585, CR-586) in one place
- `BACKEND_BRIEF_CR-584_TOP_FOOD_SALES_MENU_2026-12-25.md` — the brief that produced the CR-584 fix
- `BACKEND_BRIEF_REPORTS_PAYMENT_SPLIT_AND_ITEM_MENU_2026-12-24.md` — payments per-day split + `food_for`
- `BACKEND_BRIEF_BUG-767_2026-12-20.md`

**Investigation reports (all of the current release cycle)**
- `BUG-767_CR-582_CR-584_BACKEND_RECHECK_INVESTIGATION_2026_12_25.md` (9/10 steps, preprod)
- `XMAS_26TH_RELEASE_READINESS_INVESTIGATION_2026_12_25.md`
- `PAYMENTS_DAILY_BREAKDOWN_INVESTIGATION_2026_12_24.md`
- Earlier, still relevant, left in place: `investigations/BUG-767_PRINT_UNIT_INVESTIGATION_2026_12_20.md`, `handover/SESSION_2026_12_21_ATTACHMENTS/CR-576_*`

**Impact analyses (Gate 2)** — `CR-584_IMPACT_ANALYSIS.md` (v3), `CR-585_IMPACT_ANALYSIS.md` (rev 2), `CR-586_IMPACT_ANALYSIS.md`, `BUG-767_IMPACT_ANALYSIS.md` (v2), `BUG-768_IMPACT_ANALYSIS.md`

**Implementation plans (Gate 3, awaiting GO)** — `CR-584_IMPLEMENTATION_PLAN.md`, `CR-585_IMPLEMENTATION_PLAN.md`, `CR-586_IMPLEMENTATION_PLAN.md`

**Intakes** — `CR-585_…_INTAKE_2026-12-26.md` (contains the owner's full CRM API brief), `CR-586_…_INTAKE_2026-12-26.md`, `BUG-767_INTAKE_2026-12-18_…md`

**Evidence (read-only probes, no writes)** — `evidence_CR-585/` (6 JSON: crm-profile, import-draft, settings-list × outlets 69 and 675), `evidence_CR-584_PROBE2/` (3 JSON: top-food sales report, outlet 69). Larger probe set stays at `memory/evidence/XMAS_26TH_PROBE_2026_12_25/`.

## 8. Self-assessment (mandatory)

1. **Confidence that the next agent can continue without asking me anything: 5/5** for CR-584/585/586 (plans carry exact edits, line anchors, test matrices and open asks); **4/5** for BUG-767/768 (plans not written yet, but root cause, files and owner scope are recorded).
2. **Risk that something was changed silently: low.** Session touched `memory/**` only; verify with `git show --stat HEAD` — no path under `frontend/src/`.
3. Gate discipline held: no code written at any point, no gate advanced without the owner's decision on record.
