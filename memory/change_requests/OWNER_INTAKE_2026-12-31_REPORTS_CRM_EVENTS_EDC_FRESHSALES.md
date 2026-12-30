# Owner intake — reports to employees, CRM events, Razorpay EDC, Freshsales to SQL (2026-12-31)

**Role:** INTAKE (AGENT_PROMPT_ALPHA v0.7, role 1) · **Status:** GATE_1_INTAKE · **No code changed.**
**Source:** OWNER-REPORTED (chat) · **Client:** ALL · **Priority/severity:** TBD (team review) · **Assignee:** Abhishek (owner-confirmed for all three new items)

## Outcome of the 6 requests

| # | Request | Duplicate check | Result |
|---|---|---|---|
| 1 | Send reports by email and WhatsApp to selected employees | RELATED to CR-424, CR-446 (also CR-573 for WhatsApp) | No new ID. Owner chose: note added to CR-424 and CR-446. New open decision OD-424-1 / OD-446-07: which employees receive which report |
| 2 | POS sends events to the CRM (purchase order to vendor, room check-in, etc.); the CRM sends the WhatsApp message to the right user | RELATED to CR-573 (WhatsApp on check-in via CRM), CR-421 (PO workflow), CR-367 (PMS guest notifications). Not a duplicate | **CR-606** registered. Framework only; event list decided later |
| 3 | Razorpay enterprise integration | **DUPLICATE of CR-447** (Razorpay Enterprise Partnership Migration) | No new ID. Note added to CR-447 |
| 4 | Razorpay EDC (card machine) integration | DISTINCT. No EDC in registry; code has Razorpay payment link and refund only | **CR-607** registered |
| 5 | Freshsales CRM keys integrated with SQL: subscription start and end date, plan purchased, ID | DISTINCT. RELATED to CR-588 (subscription module), CR-585 (CRM profile, SQL as master) | **CR-608** registered |
| 6 | Flutter app: which orders go to KDS, edit web-order confirmation (tracking only, enhancement) | **DUPLICATE of CR-604 and CR-605** | No new ID. Note added to both |

## New items

| ID | Title | Area | Risk | Blocked on | Code reality | Blast radius |
|---|---|---|---|---|---|---|
| **CR-606** | POS sends business events to the CRM (for example purchase order to vendor, room check-in); the CRM sends the WhatsApp message | CRM / Customer Intelligence | HIGH (customer data, outbound messages) | BACKEND | NONE | UNKNOWN until backend and CRM scope it |
| **CR-607** | Razorpay EDC (card machine) integration for in-person card payments | Payments / Coupons / Credit | CRITICAL (money, settlement) | OWNER | NONE (EDC). Razorpay link and refund code exists: `paymentLinkService.js`, `razorpayRefundService.js` | LARGE (payment flow, settlement, reports) |
| **CR-608** | Freshsales CRM keys integrated with SQL: subscription start date, end date, plan purchased, id | CRM / Customer Intelligence | HIGH (customer data, keys) | BACKEND | NONE (no Freshsales reference in code) | UNKNOWN until backend scopes the SQL side |

Evidence: none (owner text only). Confidence: REPORTED.

## Open questions
- **Direction (owner, 2026-12-30):** POS → CRM event, then CRM → WhatsApp. POS does not send the message.
- **OD-606-1:** which events in phase 1 (owner: list to be decided later), which channel per event (WhatsApp, email, SMS), and who the recipient is.
- **OD-607-1:** which EDC provider and hardware (Razorpay POS machine or other), how the POS is told the payment result (API, webhook, manual confirm), refund and settlement handling. Related to CR-447 (enterprise account).
- **OD-608-1:** is Freshsales the master for subscription data and SQL the copy, or the reverse? Sync direction and frequency, key ownership, where the plan data is shown (see CR-588, CR-585).
- **OD-424-1 / OD-446-07:** selection of employees who receive each report (per report, per outlet, per role?).
- Priority for CR-606, CR-607, CR-608 is TBD; team reviews all intakes.

Next: team review of intakes, then Planning (Gate 2) for the owner-chosen items.
