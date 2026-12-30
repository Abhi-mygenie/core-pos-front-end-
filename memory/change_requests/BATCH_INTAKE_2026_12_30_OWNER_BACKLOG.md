# BATCH INTAKE — Owner backlog list (items 4–13), 2026-12-30

**Role:** INTAKE (AGENT_PROMPT_ALPHA v0.7, role 1) · **Date:** 2026-12-30 · **Status:** GATE_1_INTAKE · **No code changed.**
**Source:** OWNER-REPORTED (list items 4–13; items 1–3 were not in the message) · **Confidence:** REPORTED (unverified by agent, code-reality grep done)
**Client:** ALL (owner answer 2026-12-30) · **Priorities:** agent-classified, owner to confirm · **Assignees:** auto-routed, owner to confirm
**Evidence:** none provided (no screenshots). Steps to reproduce for BUG-771 are in the owner's words only.

## 0. Owner answers recorded (2026-12-30)
| Question | Answer |
|---|---|
| Items 6 and 8 already exist | **Link to existing** CR-071 and CR-571. No new IDs |
| Item 5 subscription: which kind | "Note this as is — this requirement will be completed step by step." Scope is NOT defined yet |
| Item 11 PMS packaging | **One parent CR with sub-items** |
| Item 10 LM/reports symptom | (a) long ranges time out; (b) Last Month shows blanks; (c) first open sometimes shows blank, re-clicking the pre-selected filter loads it |
| Client | **All clients** |

## 1. Summary table

| Owner # | ID | Type | Title | Area | Risk | Sev (agent) | Duplicate check | Code reality | Blast radius | Assignee (proposed) |
|---|---|---|---|---|---|---|---|---|---|---|
| 4 | **CR-587** | CR | Integration-only items: frontend work that waits for backend confirmation (scope to be clarified) | Other | MEDIUM | P2 | DISTINCT (wording unclear, see OD-587-1) | UNKNOWN | UNKNOWN | Gyan (backend-blocked) |
| 5 | **CR-588** | CR | Subscription module (kind and scope to be defined step by step) | Settings / Configuration | HIGH | P2 | RELATED to CR-446 (report subscription), not the same unless owner says so | NONE (0 hits for plan/subscription billing) | UNKNOWN | Gyan (backend-blocked) |
| 6 | **CR-071** (existing) | CR | Role gating: owner note linked | Permissions / Security | CRITICAL? (existing: P0) | P0 existing | DUPLICATE of CR-071 | PARTIAL (see CR-071) | LARGE | Abhishek (existing) |
| 7 | **CR-589** | CR | Inventory improvement (details to be listed by owner) | Inventory / Stock | HIGH | P2 | RELATED to CR-519, CR-570, CR-436, CR-498, CR-499, CR-421 | PARTIAL (inventory module exists) | UNKNOWN | Abhishek (Parth if backend-blocked) |
| 8 | **CR-571** (existing) | CR | Multi-select item cancel by checkbox: owner note linked | Menu / Order Entry | HIGH | P0 owner override (existing) | DUPLICATE of CR-571 | NONE (0 hits for bulk/multi cancel) | MEDIUM (CancelFoodModal, CartPanel, OrderEntry) | per CR-571 |
| 9 | **CR-590** | CR | RFID support | Other | HIGH | P2 | DISTINCT (0 hits in registry and code) | NONE (0 hits for rfid) | UNKNOWN | Gyan (backend/hardware-blocked) |
| 10 | **BUG-771** | BUG | Reports: Last Month shows blanks, first open sometimes blank until the pre-selected filter is clicked again, long ranges time out | Reports / Analytics | HIGH | **P1** | RELATED to BUG-612, BUG-719, BUG-722 (backend timeouts), CR-422 (Last Month), BUG-704 (preset persistence) | PARTIAL (CR-422 and BUG-704 are GATE_5A) | MEDIUM-LARGE (all report pages that use presets) | Abhishek |
| 11 | **CR-591** (parent) + CR-591-A/B/C/D | CR | Own PMS for non-AIOSELL properties: reservation, check-in, housekeeping, captain app integration | PMS / Rooms | HIGH (CRITICAL if room billing is touched) | **P1** | RELATED to CR-358 (+P1..P5), CR-381 (laundry), CR-385 | PARTIAL (CR-358 phases built mainly around the AIOSELL channel manager; housekeeping view exists, no captain integration, 0 "captain" hits in PMS code) | LARGE | Parth |
| 12 | **CR-592** | CR | Customer feedback capture | CRM / Customer Intelligence | MEDIUM | P2 | RELATED to CR-581 (order-source capture, client Aarva). Different goal; owner to confirm | PARTIAL (a `feedback_link` setting exists in CRM profile and bill config; no capture flow) | MEDIUM | Gyan (backend-blocked) |
| 13 | **CR-593** | CR | Customer count (pax) per table at order entry | Menu / Order Entry | HIGH | P2 | DISTINCT (PMS guest count only, none for restaurant tables) | NONE for table orders (0 hits) | MEDIUM (order payload, table card, reports) | Abhishek |

## 2. Per-item notes and open owner decisions

**CR-587 (item 4).** Owner text: "only integration need to confirmed by backend". Wording is ambiguous. Possible readings: (a) only the integration part needs backend confirmation; (b) only integrations that are confirmed by backend should be built. OD-587-1: which integrations, and which are already confirmed? Owner 2026-12-30: "it's only food app", so scope is the food/restaurant side only (no PMS/rooms). Will not go to Planning until OD-587-1 (which integrations) is answered.

**CR-588 (item 5).** Owner: "note this as is, will complete step by step". Recorded with no scope. OD-588-1: kind of subscription (restaurant plans, report subscription = CR-446, or customer membership). OD-588-2: first step to build. Planning must not start until the first step is defined.

**CR-071 (item 6).** Owner's "role gating" request is linked to CR-071 (REOPENED 2026-12-17, P0, awaiting the old Flutter role-module doc). Also related: BUG-470 (waiter can edit orders), CR-396 (waiter serve-only, frontend open), BUG-720 (low-rights user deep-link). No new ID.

**CR-589 (item 7).** "Inventory improvement" has no specifics. OD-589-1: list the improvements wanted. Open inventory items that may already cover them: CR-519 (stock update without purchase), CR-570 (SKU + FEFO, backend-blocked), CR-436 (out-of-stock auto-disable), CR-498/CR-499 (recipe correction, final audit), CR-421 (purchase order, parked), BUG-611 (dashboard skeletons, backend-blocked).

**CR-571 (item 8).** Owner's "multiple cancellation by check box" matches CR-571 "Order entry: multi-select item cancel". Linked. CR-571 Gate 2 questions still open: bulk cancel API vs sequential per-item cancel, one reason vs per-item reason.

**CR-590 (item 9).** RFID has no detail. OD-590-1: RFID for what (staff login, customer card/wallet/loyalty, table/room key, attendance)? OD-590-2: reader hardware and how it connects (USB keyboard-emulating reader, mobile NFC, printer agent)? Backend support needed for card-to-user mapping, to be confirmed.

**BUG-771 (item 10).** Three symptoms from the owner:
1. Long date ranges time out. Backend: same family as BUG-612 / BUG-719 / BUG-722 (insights-dashboard 65-78 s, above the 60 s axios timeout). Needs a BACKEND_BRIEF at Planning.
2. Last Month preset shows blanks. Frontend/data suspect: CR-422 (Last Month), BUG-704.
3. First open of a report sometimes shows blank. Clicking the already-selected preset again loads the data. Frontend suspect: first load runs before the preset/date state or auth/outlet context is ready (the re-click re-triggers the fetch). Not yet reproduced. OD-771-1: which reports? Item Sales, Audit, Order report, others? Repro steps and screenshot would help.
Severity P1 because reports are unusable on first open and have a workaround (re-click). Risk HIGH (reports). Registered as a single BUG linked to the three symptoms; Planning may split the backend part into a brief.

**CR-591 (item 11).** Parent CR for a full PMS that works without AIOSELL (own reservations, not via channel manager), integrated with the captain app. Sub-items (each gets its own Gate 2/3):
- **CR-591-A** Room reservation (own booking engine / calendar, no AIOSELL dependency)
- **CR-591-B** Check-in / check-out flow for non-AIOSELL bookings
- **CR-591-C** Housekeeping module (task board, status, assignment, link to check-out)
- **CR-591-D** Captain app integration (room orders and service requests from check-in through housekeeping)
Open: OD-591-1 build order and which sub-item first; OD-591-2 how the captain app talks to POS (existing API / sockets or new); OD-591-3 backend support for non-AIOSELL reservations (blocks A/B). Risk may go to CRITICAL at Planning when room billing/folio is touched.

**CR-592 (item 12).** Customer feedback capture. Different from CR-581 (which captures order source for Aarva). OD-592-1: when is feedback asked (after bill, QR on bill, SMS/WhatsApp link) and what fields (rating, comment)? OD-592-2: where is it stored/shown (CRM profile, report)? Existing hint: `feedback_link` is already a CRM profile / bill setting.

**CR-593 (item 13).** Customer count per table. OD-593-1: entered when opening a table or at billing, mandatory or optional? OD-593-2: shown on table card, bill, reports? OD-593-3: backend field for the order (name, e.g. pax / no_of_persons) must be confirmed; no existing frontend field.

## 3. Doc updates
- `control/registry.json`: CR-587, CR-588, CR-589, CR-590, CR-591 (+A/B/C/D), CR-592, CR-593, BUG-771 appended; CR-071 and CR-571 notes appended (no status change)
- `control/CR_REGISTRY.md`, `control/BUG_TRACKER.md`: rows added
- `control/CONTROL_DASHBOARD.md`: one line
- `handover/SESSION_HANDOVER_2026_12_30_INTAKE_BACKLOG.md`

**Next:** Planning Gate 2 (owner picks order; BUG-771 and CR-591 proposed first).
