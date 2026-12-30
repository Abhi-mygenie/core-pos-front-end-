# SESSION HANDOVER — REQ tracker intake (2026-12-30)

**From:** INTAKE agent (Role 1) · **To:** team review, then PLANNING (Role 2) · **Entry doc:** `change_requests/REQ_TRACKER_INTAKE_2026-12-30.md`

## 0. State header
- **Sprint:** TBD. **Priorities:** TBD for every entry (team review). **Assignee:** Parth on all (owner override).
- **Shipped this session:** 17 new entries (BUG-772..778, CR-594..603), 5 merges into existing items, 1 entry closed by the owner (BUG-774).
- **No code, no testing agent.** Nothing was tested; BUG-774 "solved" is the owner's statement, not verified.
- **Tracker policy (owner):** the Google Sheet "MyGenie – Bug & Feature Tracker" also holds Flutter app and backend requirements. This repo's registry keeps a tracking entry for them (`platform` and `req_id` fields added to registry entries).

## 1. What changed in the registry
- New entries (17): BUG-772, BUG-773, BUG-774 (closed), BUG-775, BUG-776, BUG-777, BUG-778, CR-594, CR-595, CR-596, CR-597, CR-598, CR-599, CR-600, CR-601, CR-602, CR-603.
- Merged (5): CR-587 = REQ-020, BUG-771 = REQ-005, CR-571 = REQ-018, CR-590 = REQ-008, CR-589 = REQ-012. Their titles, risk, related items and notes were updated; the old title, priority and assignee are kept in the notes.
- Reset to priority TBD: CR-588, CR-591 (+A to D), CR-592, CR-593 (agent-proposed values earlier today; kept in notes).
- Registry total 1,264. 22 entries now carry `req_id`.
- New additive fields: `req_id`, `platform`.

## 2. Docs updated
`control/registry.json`, `control/CR_REGISTRY.md`, `control/BUG_TRACKER.md`, `control/CONTROL_DASHBOARD.md`, `change_requests/REQ_TRACKER_INTAKE_2026-12-30.md`, `evidence/REQ-TRACKER/` (extract and xlsx copy).

## 3. Open owner/team items
- Priorities and the review order for all intakes.
- BUG-777: is the reset in the web app or in the separate Printer Agent app?
- Confirm the Captain App parts (BUG-776, CR-571, CR-600, CR-601) are tracked in the sheet by the Flutter team.
- BUG-773 allocation rule for partially paid orders and refunds.
- CRITICAL items need owner approval before Gate 4: BUG-773, BUG-776, CR-597, CR-603, CR-571, CR-590.
- Related earlier handover: `SESSION_HANDOVER_2026_12_30_STUCK_RELEASE.md` (stuck items, role gating CR-071).

## 4. Where the next agent picks up
After the team review, go to PLANNING Gate 2. Suggested order once priorities exist: group BUG-773 + CR-597 + CR-603 (one money and room-billing slice), CR-600 + CR-601 (KOT), BUG-771 (LM), CR-571 with CR-071. Check hotspot rules (R5) and FILE_OWNERSHIP.md first.
