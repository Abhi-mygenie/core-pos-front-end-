# Session Handover — 2026-12-18 — Dec Sprint End-Week Release Intake

**Role this session:** INTAKE (doc-only, no code edits)
**Branch:** `intake_17_dec_end_week_release`
**Sprint:** `dec_sprint` | **Client:** ALL (except CR-581 = Aarva)

---

## 1. One-line summary
Collected the full end-week-release intake set onto `intake_17_dec_end_week_release`: **17 open items** at `GATE_1_INTAKE`. No planning, no code. Next agent starts **PLANNING (Gate 2)**.

---

## 2. What this session did
1. **Pulled Batch #1** (already registered by a prior session, 11 items) into the local base and verified it matches the branch:
   CR-071 (reopened), CR-421 (updated), CR-569, CR-570, CR-571, CR-572, CR-573, CR-574, CR-575, CR-576, BUG-765.
   Intake doc: `change_requests/DEC_SPRINT_BATCH_INTAKE_2026-12-17.md`.
2. **Registered Batch #2** (6 new items this session):
   CR-577, CR-578, CR-579, CR-580, CR-581, BUG-766.
   Intake doc: `change_requests/DEC_SPRINT_BATCH_INTAKE_2_2026-12-18.md`.
3. Updated `registry.json`, `CR_REGISTRY.md`, `BUG_TRACKER.md` for Batch #2.
4. Saved Batch #2 evidence: `evidence/BUG-766/add_role_static_permissions.png`.
5. Wrote this handover and pushed everything to the branch.

**Total open intake items for the release: 17** (11 + 6).

---

## 3. Full item list (all at GATE_1_INTAKE)

### Batch #1 (2026-12-17) — 11 items
| ID | Title | Sev | Risk | Assignee | Blocked |
|---|---|---|---|---|---|
| CR-071 (reopened) | Role gating parity w/ Flutter APK + hyperlink cleanup | P0 | CRITICAL | Abhishek | owner Flutter doc |
| CR-421 (updated) | Inventory Purchase Orders full lifecycle (11 endpoints) | P0 | CRITICAL | Abhishek | no (backend ready) |
| CR-569 | Order Report + Beta: exact-order search | P0 | MEDIUM | Abhishek | no |
| CR-570 | Inventory SKU ID + FEFO consumption | P0 | HIGH | Parth | backend |
| CR-571 | Order entry multi-select item cancel | P0 | HIGH | Abhishek | partial |
| CR-572 | Print failure feedback (corrected 2026-12-20; was selective KOT print) | P0 | CRITICAL | Abhishek | printer team |
| CR-573 | WhatsApp on check-in via CRM | P0 | HIGH | Parth | backend |
| CR-574 | Tab account per-diner payment clearing | P0 | CRITICAL | Gyan | backend |
| CR-575 | Clear credit with discount | P0 | CRITICAL | Gyan | backend |
| CR-576 | Sales/order report split by food menu | P0 | HIGH | Gyan | backend |
| BUG-765 | Credit/Change-Method shows only hardcoded Cash/Card/UPI | P0 | CRITICAL | Abhishek | check API |

### Batch #2 (2026-12-18) — 6 items (agent severity, owner confirmation pending)
| ID | Title | Sev | Risk | Code reality | Assignee | Blocked |
|---|---|---|---|---|---|---|
| CR-577 | Reverse gram calc (price↔weight) for weight-based items | P2 | HIGH | NONE | Abhishek | TBD rate source |
| CR-578 | Item-wise sales report: qty sold + role-based price visibility | P2 | HIGH | PARTIAL (mockups) | Abhishek | no |
| CR-579 | Role-based table area (waiter sees/operates only assigned area) | P1 | HIGH | NONE | Gyan | backend |
| CR-580 | Table reservation for a customer at a specified time | P2 | MEDIUM | NONE (only PMS rooms) | Gyan | backend |
| CR-581 | POS feedback / order-source capture — **Aarva** | P1 | HIGH | PARTIAL | Gyan | backend |
| BUG-766 | Add Role: permission modules not dynamic (frozen static catalog) | P1 | HIGH | **FULL (confirmed)** | Abhishek | check backend catalog |

---

## 4. Key confirmed finding (BUG-766)
Confirmed in code: `src/constants/permissionCatalog.js` hardcodes `PERMISSION_GROUPS` (52/53 keys, header "Live GET … verified 2026-07-15"). `components/panels/employee/RoleFormView.jsx` renders from that static import; `api/services/roleService.js` fetches only roleTypes / master list, **not** the permission catalog. So any module/permission the backend adds never surfaces in the Add Role form. Evidence screenshot attached.

---

## 5. Where the next agent picks up — PLANNING (Gate 2)
Recommended Gate 2 order (frontend-ready first, then backend-blocked):
1. **Frontend-ready:** BUG-765, CR-569, CR-571, CR-421, BUG-766, CR-577, CR-578
2. **Backend-blocked (start once APIs land):** CR-572 (printer team), CR-570, CR-573, CR-574, CR-575, CR-576, CR-579, CR-580, CR-581
3. **Awaiting owner doc:** CR-071 (Flutter role-module mapping)

Per AGENT_PROMPT_ALPHA, PLANNING writes Impact Analysis (Gate 2) then Implementation Plan (Gate 3). **No code until Gate 4 GO.**

---

## 6. Open questions for owner / planning
**Batch #1:** CR-071 Flutter role doc + which links are "messy"; CR-569 search scope (order id only or bill/phone/table); CR-571 one cancel reason vs per-item; BUG-765 where custom methods are configured + does settle API accept them; CR-574 pick diner first vs orders; CR-575 % or flat discount + permission; CR-573 which ops besides check-in.
**Batch #2:** severity confirmation (P0 for release vs agent P1/P2); CR-577 per-gram rate backend vs client-side + which items are weight-based; CR-578 which permission gates the price column; CR-579 multiple areas per waiter / who bypasses / area on table or user; CR-580 reservation fields + no-show auto-release; BUG-766 confirm backend exposes a dynamic catalog; CR-581 (Aarva) per-order every time vs once-per-customer, fixed vs configurable source list, outlet filter granularity.

---

## 7. Attached references on this branch
- **Evidence:** `evidence/CR-071/`, `evidence/CR-421/purchase-order-api-frontend.md` (backend brief, 11 endpoints), `evidence/CR-576/`, `evidence/BUG-765/`, `evidence/BUG-766/add_role_static_permissions.png`.
- **Backend replies:** `backend_replies/` (CR-527, CR-528 + validation packs, FE validation pack, ques3 reply) — already on branch.
- **Investigation reports:** `investigations/` (117 reports) + root-level `*_INVESTIGATION_REPORT*.md` — already on branch. Directly relevant to this sprint: `CR-385_IMPACT_ANALYSIS` (table/PMS reservation → CR-580), BUG-765-adjacent credit/settlement investigations, permission/role investigations (→ CR-071, CR-579, BUG-766).

---

## 8. Guardrails honoured
- INTAKE role only. **No code files modified** (`frontend/src` untouched).
- Only `memory/` docs + evidence changed.
- Severities for Batch #2 are agent-rubric and flagged for owner confirmation.
