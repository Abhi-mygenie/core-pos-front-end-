# CR-583 — Intake validation (2026-12-21)

**Validator:** ALPHA v0.7 Role 1 (Intake). **Result: VALIDATED, with 6 corrections applied.** Checked against `INTAKE_WORKFLOW.md`, `REGISTRATION_GATE_POLICY.md`, Role 1 Steps 0a-4.

| # | Check | Result | Note |
|---|---|:---:|---|
| 1 | Registered ID, unique, next free number | PASS | `CR-583` appears once in `registry.json` and `CR_REGISTRY.md`; CR-577..582 belong to other items |
| 2 | Step 0a code reality | PASS (NONE) | Re-grepped: no `food_for` / menu check in `MergeTableModal`, `TransferFoodModal`, `SplitRoomItemsModal`, `OrderEntry.jsx`, `orderTransform.js` |
| 3 | Step 0b duplicate check | PASS, **corrected** | Result RELATED, not just CR-576. Added BUG-656 (edit lock gates food transfer in `OrderEntry.jsx`, conflict-adjacent) and BUG-470 (permission checks for merge/food transfer). No duplicate exists |
| 4 | Area is an exact list value | PASS | `Menu / Order Entry` |
| 5 | Severity | PASS with note | Owner chose P1. By the strict rubric a new rule with no money loss would be P2; the owner decision stands (recorded) |
| 6 | Risk (Step 1b) | PASS | HIGH: R5 hotspots `OrderEntry.jsx` and `orderTransform.js`; R6 not triggered. Fast lane: NO (now written in the doc) |
| 7 | Client + assignee + routing reason (Step 1c) | PASS, **corrected** | Intake doc wrongly called Abhishek an "owner override". The decision tree gives Abhishek because the item is not backend-blocked (owner's choice); fixed, routing reason line added |
| 8 | Evidence section | PASS | Source OWNER-REPORTED, confidence CONFIRMED, evidence JSON exists |
| 9 | Blast radius | PASS | ~24 refs / 10 files, LARGE, hotspots listed |
| 10 | CR extra fields (expected behaviour, reference) | PASS, **corrected** | "Expected behaviour" section was missing; added. Reference: order #000340 + investigation (no old-POS reference) |
| 11 | Registry entry complete | **FAIL → fixed** | Missing `registered_date`, `duplicate_check`, `related`, `blocked_on`, `blast_radius`, `source`; `completeness` was `0%`. Set to the sibling convention (`1/7`); `gate` set to `GATE_1_INTAKE` like CR-580/581/582 |
| 12 | Backend dependency stated consistently | PASS, **corrected** | `blocked_on` now says: NONE for the frontend gate, backend rule parallel (brief v2 not sent) |
| 13 | Owner confirmation recorded | PASS | Priority, client, assignee, risk, scope answered 2026-12-21 (`OWNER_DECISIONS_CR576_CR583_2026_12_21.md`) |
| 14 | Registered via `create_intake.py` | NOTE | The script does not exist in this environment (no `/app/scripts/create_intake.py`); registration was manual, like other recent entries |
| 15 | `CONTROL_DASHBOARD.md` / sprint status | NOTE | Not updated (also not for CR-576); the dashboard is a narrative file. Add an entry when the owner wants it |

## Open items (not blockers for Gate 2)
- Backend brief v2 is ready but **not sent** (owner must forward); reply pending.
- Planning must resolve: menu data on the order items in the modals; the "two employees with different menus edit one order" question; exact room-move paths; unknown-menu behaviour; conflicts with BUG-656/BUG-470 edits in `OrderEntry.jsx`.

**Verdict:** CR-583 is a valid, registered CR at Gate 1 (intake complete) and can go to Gate 2 (Impact Analysis).
