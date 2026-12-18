# Dec Sprint Batch Intake #2 (2026-12-18): 6 owner items

**Role:** INTAKE | **Registered:** 2026-12-18 | **Sprint:** `dec_sprint` | **Client:** ALL (except CR-581 = Aarva)
**Source:** OWNER-REPORTED (in session) | **Code changes:** none (intake only)

Second collection batch for the end-week release, added after `DEC_SPRINT_BATCH_INTAKE_2026-12-17.md` (CR-071/CR-421/CR-569..576/BUG-765). Owner is batching intakes; agent registered and classified, severities are agent rubric and await owner confirmation.

## Registry summary

| # | ID | Title | Type | Agent sev | Risk | Code reality | Duplicate check | Assignee (routing) | Blocked |
|---|---|---|---|---|---|---|---|---|---|
| 1 | CR-577 | Reverse gram calculation — enter price, weight is derived (and vice versa) | CR | P2 | HIGH (pricing) | NONE: no weight/gram pricing in order entry | DISTINCT | Abhishek (frontend) | TBD — per-gram rate source |
| 2 | CR-578 | Item-wise sales report: qty sold + role-based price visibility | CR | P2 | HIGH (hides financial field by role) | PARTIAL: item-sales mockups exist, not wired | RELATED: CR-576 | Abhishek (frontend) | No (verify sales API) |
| 3 | CR-579 | Role-based table area — waiter sees/operates only assigned area | CR | P1 | HIGH (permissions) | NONE | RELATED: CR-069, CR-071 | Gyan (backend-blocked) | Yes — waiter→area mapping |
| 4 | CR-580 | Table reservation for a customer at a specified time | CR | P2 | MEDIUM | NONE for dine-in (only PMS room reservation) | RELATED: CR-385 | Gyan (backend-blocked) | Yes — reservation storage |
| 5 | BUG-766 | Add Role: permission modules not dynamic — frozen static catalog, new backend modules don't appear | BUG | P1 | HIGH (permissions) | FULL: `permissionCatalog.js` hardcoded | RELATED: CR-069, CR-071 | Abhishek (frontend) | Check — does backend expose full catalog? |
| 6 | CR-581 | POS feedback / order-source capture (Aarva) — mandatory before bill, per order, source report, repeat-customer handling | CR | P1 | HIGH (blocks bill generation) | PARTIAL: order-source socket exists; capture/report/profile = NONE | DISTINCT | Gyan (backend-blocked) | Yes — per-order source + report API |

## Detail

### CR-577 — Reverse gram calculation
Owner: "where we put price and weight gets calculated." Bidirectional calc for weight-based items (price ↔ weight).
- Code reality: NONE in order entry (grep only hit consumption-report weight copy).
- Open: is the item rate per-gram supplied by backend, or computed client-side from a unit price/MRP? Which items are weight-based (flag/category)?

### CR-578 — Item-wise sales report (qty + role-based price)
"How many qty sold" always visible; price column shown only to permitted roles.
- Code reality: PARTIAL — `ItemSalesLedgerMockup.jsx`, `ItemSalesHybridMockup.jsx`, `ItemDrillSheet.jsx` exist as mockups (not wired). Role-based price gating is new.
- Open: which permission key gates the price column? Date-range / outlet filters needed?

### CR-579 — Role-based table area
A waiter assigned to a specific area cannot see or operate tables outside that area.
- Code reality: NONE — no table-area assignment or area-scoped filtering.
- Open: can a waiter hold multiple areas? Do managers/admins bypass? Where is the area set — on the table or on the role/user?

### CR-580 — Table reservation
Reserve a table for a customer at a specified time.
- Code reality: NONE for dine-in tables; only PMS **room** reservation exists (cr385 fixtures). RELATED CR-385.
- Open: reservation fields (name, phone, party size, start, duration)? Auto-release on no-show? Visible on the table grid?

### BUG-766 — Add Role permissions not dynamic
Owner: "when adding a role the modules backend provides — it doesn't show dynamically."
- Code reality: **FULL** — `src/constants/permissionCatalog.js` defines `PERMISSION_GROUPS` as a hardcoded list (52/53 keys, header note "Live GET … verified 2026-07-15"). `RoleFormView.jsx` imports the static catalog; `roleService` fetches only roleTypes / master list, not the permission catalog. So any module the backend adds never appears in the Add Role form.
- Evidence: `evidence/BUG-766/add_role_static_permissions.png` — Add Role form, "0 / 53 selected", static groups.
- Confidence: CONFIRMED (agent + owner screenshot).
- Open: does a backend endpoint already return the full permission/module catalog to drive the form dynamically?

### CR-581 — POS feedback / order-source capture (client Aarva)
Mandatory "how did the order originate / feedback source" selection.
- Rules (owner): (1) bill **cannot be generated or closed** without a selection; (2) answer saved **against each order**; (3) **report/export** of order count + revenue by source, filterable by **date range + outlet**; (4) repeat customers asked **every time**; if hard, ask **once per customer** and save to profile.
- Code reality: PARTIAL — an order-source socket event (`UPDATE_ORDER_SOURCE`) exists; the mandatory capture gate, per-order save, source report/export, and per-customer profile save are NONE.
- Open: fixed source list or configurable per outlet? Is per-order the preferred behaviour (vs once-per-customer)?

## Blast radius (quick)
- LARGE: CR-579 (permission model + table view + order entry), CR-581 (billing gate + capture + report + profile)
- MEDIUM-LARGE: CR-580 (table grid reservation state + new UI)
- MEDIUM: CR-577 (order-entry pricing calc), CR-578 (report page + price gate), BUG-766 (3 files)
- Hotspots: order entry (CR-577), permissions (CR-579, BUG-766), billing (CR-581)

## Owner decisions needed
1. **Severity:** agent classified via rubric (above). Confirm P0 for the end-week release, or accept agent P1/P2 / defer any to next sprint.
2. **CR-577:** per-gram rate from backend or client-side unit price? Which items are weight-based?
3. **CR-578:** which permission gates the price column?
4. **CR-579:** multiple areas per waiter? Who bypasses? Area on table or on user/role?
5. **CR-580:** reservation fields + no-show auto-release?
6. **BUG-766:** confirm backend exposes a dynamic permission/module catalog.
7. **CR-581 (Aarva):** per-order every time vs once-per-customer; source list fixed or configurable; outlet filter granularity.

## Handover (to PLANNING)
6 items registered: CR-577..581 + BUG-766. Sprint `dec_sprint`, client ALL (CR-581 = Aarva). Frontend-ready first: BUG-766, CR-577, CR-578. Backend-blocked: CR-579, CR-580, CR-581. Awaiting owner severity confirmation + the open questions above before Gate 2.
