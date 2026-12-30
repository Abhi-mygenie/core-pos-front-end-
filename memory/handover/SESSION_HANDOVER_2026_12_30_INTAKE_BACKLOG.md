# SESSION HANDOVER — Owner backlog intake (2026-12-30)

**From:** INTAKE agent (Role 1) · **To:** PLANNING agent (Role 2), Gate 2 · **Entry doc:** `change_requests/BATCH_INTAKE_2026_12_30_OWNER_BACKLOG.md`

## 0. State header
- **Sprint:** TBD
- **Shipped this session:** CR-587, CR-588, CR-589, CR-590, CR-591 (+A–D), CR-592, CR-593, BUG-771 registered (GATE_1_INTAKE). Item 6 linked to CR-071, item 8 linked to CR-571.
- **Env:** repo `main` redeployed into /app earlier this session (frontend under supervisor). Intake needs no live app.
- **Blocked/parked:** CR-587, CR-588, CR-589, CR-590, CR-592, CR-593 need owner detail before Gate 2. Backend dependencies unconfirmed for CR-587/588/590/591/592/593; the timeout part of BUG-771 is backend-blocked (BUG-612/719/722).
- **Not received:** owner list items 1–3 were not in the message.

## 1. Suggested Planning order
1. BUG-771 (P1, reproduce first; likely first-load state race plus backend timeouts)
2. CR-591 (P1, pick sub-item order with owner: OD-591-1)
3. CR-071 / CR-571 (existing, already in the queue)
4. The rest after the owner answers their open decisions.

## 2. Owner answers (2026-12-30)
Link 6 and 8 to existing; subscription noted as is, to be completed step by step; PMS = one parent CR with sub-items; reports symptom = long-range timeouts + Last Month blank + first-open blank until re-click; client = ALL.

## 3. Docs updated
`control/registry.json`, `control/CR_REGISTRY.md`, `control/BUG_TRACKER.md`, `control/CONTROL_DASHBOARD.md`, `change_requests/BATCH_INTAKE_2026_12_30_OWNER_BACKLOG.md`. No application code changed.
