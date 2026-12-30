# Flutter app configuration requests — tracking-only intake (2026-12-30)

**Role:** INTAKE (AGENT_PROMPT_ALPHA v0.7, role 1) · **Status:** GATE_1_INTAKE, tracking only · **No code changed.**
**Source:** OWNER-REPORTED (chat) · **Type:** enhancement (CR) · **Client:** ALL · **Priority/severity:** TBD (team review) · **Assignee:** Parth (carried over from the tracker intake rule; owner to confirm) · **Risk:** MEDIUM · **Platform:** Flutter app (not this repo)

| ID | Request | Duplicate check | Code reality |
|---|---|---|---|
| **CR-604** | Flutter app: a configuration to decide which orders go to the KDS and which do not | RELATED to BUG-067 (KDS station view toggle, closed), BUG-288 (station dropdown). Not a duplicate | NOT IN THIS REPO. Web POS has KDS station view and station config pages only |
| **CR-605** | Flutter app: a configuration for confirmation when a web order is edited | RELATED to CR-586 (adds the `edit_order_confirm_web` toggle to web POS settings), CR-552 (web edit approval). Not a duplicate | Web POS: setting added by CR-586 (GATE_5A). Flutter: NOT IN THIS REPO |

Evidence: none (owner text only). Blast radius: none in this repo; web POS unchanged.

## Open questions
- **OD-604-1:** what decides "goes to KDS or not": order source (dine-in, web/QR, aggregator), order type, station or category, or a per-order toggle? Is the setting per restaurant or per device?
- **OD-605-1:** is "edit web order confirmation" the same `edit_order_confirm_web` Yes/No setting the web POS now has? Does the Flutter app read the same server setting, or does it need its own?
- Backend: setting keys and the KDS routing rule (Flutter team and backend to confirm).

Next: team review of all intakes.
