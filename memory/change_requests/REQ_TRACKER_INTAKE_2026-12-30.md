# REQ TRACKER INTAKE — MyGenie Bug & Feature Tracker, tab "Requirements" (2026-12-30)

**Role:** INTAKE (AGENT_PROMPT_ALPHA v0.7, role 1) · **Status:** GATE_1_INTAKE · **No code changed.**
**Source:** OWNER-REPORTED (tracker upload; REQ-011 from the owner's message) · **Confidence:** REPORTED
**Client:** ALL · **Assignee:** Parth on every entry (owner override, 2026-12-30) · **Priority and severity:** TBD (the team reviews all intakes and sets priority; the sheet's priority is kept only as a reference note)
**Full source text:** `evidence/REQ-TRACKER/REQ_TRACKER_EXTRACT_2026-12-30.md` (unedited) and the uploaded xlsx copy in the same folder.
**Evidence:** none other than the sheet (no screenshots).

## 0. Owner decisions recorded (2026-12-30)
1. Do not set priorities now.
2. Merge similar CRs and bugs (5 merges below).
3. Platform rows outside this repo (Android, Old POS) are tracking entries only.
4. REQ-007 is removed (backend bug, already fixed).
5. All assignees are Parth.
6. REQ-011 (POS item tile layout and images) was added as a new requirement.
7. BUG-774 (REQ-013): solved by the owner's report (GST stored as a float froze the Android app on a blank page; logout was impossible). Registered as a closed tracking entry. Not verified by the agent.
8. Plan confirmed ("looks fine"). Defaults used for the questions the owner did not answer: CR-589 stays the inventory umbrella with CR-595 and BUG-775 linked; Web + Captain items are one entry tagged "Web POS + Captain App"; BUG-777 is tagged "Web POS / Printer Agent (platform to confirm)".

## 1. Merged into existing items (5)
| REQ | Existing ID | Result |
|---|---|---|
| REQ-020 Ownly via UrbanPiper | **CR-587** | Retitled. Owner list item 4 "ownly integration" meant Ownly. Backend/UrbanPiper must confirm support |
| REQ-005 LM filter | **BUG-771** | LM = previous calendar month in the restaurant time zone, across all reports |
| REQ-018 Multi-item cancel | **CR-571** | Adds Captain App, partial qty, common reason with per-item override, new permission (overlaps CR-071) |
| REQ-008 Wallet and NFC | **CR-590** | Retitled "Wallet payments and NFC/RFID" |
| REQ-012 Inventory dashboard | **CR-589** | Becomes the inventory umbrella; children CR-595 and BUG-775 |

## 2. New entries (17)
| REQ | ID | Title | Platform | Risk | Code reality | Duplicate check |
|---|---|---|---|---|---|---|
| 003 | BUG-772 | Expense sorting | Web POS | MEDIUM | PARTIAL | RELATED CR-059, CR-061 |
| 004 | BUG-773 | Net Sales calculation (new formula) | Web POS, backend to confirm | **CRITICAL** | PARTIAL | RELATED BUG-630 |
| 013 | BUG-774 | Android blank pages (Sutrra Fine Dine) | Android/Flutter, tracking only | MEDIUM | NOT IN THIS REPO | CLOSED by owner |
| 014 | BUG-775 | Recipe cost blank after purchase | Web POS, backend | HIGH | PARTIAL | RELATED CR-589, BUG-611 |
| 017 | BUG-776 | Postpaid payment blocked until Ready/Served | Web POS + Captain App | **CRITICAL** | UNKNOWN | RELATED CR-571 |
| 019 | BUG-777 | Printer Agent settings reset (Myra Bliss, RID 910) | Web POS / Printer Agent | HIGH | PARTIAL | RELATED CR-133, CR-167, CR-352 |
| 022 | BUG-778 | Old POS loyalty redeem option missing (Hungry) | Old POS, tracking only | HIGH | NOT IN THIS REPO | DISTINCT |
| 001 | CR-594 | Cash drawer integration | Web POS | HIGH | NONE | DISTINCT |
| 002 | CR-595 | Daily wastage and variance | Web POS | HIGH | PARTIAL | RELATED CR-153, BUG-223, BUG-266 |
| 006 | CR-596 | Menu add-ons and variations restructure | Web POS, backend, aggregators | HIGH | PARTIAL | RELATED BUG-166, CR-155 |
| 009 | CR-597 | Room price and Room GST in Order Report (Beta) | Web POS | **CRITICAL** | PARTIAL | RELATED BUG-773, CR-603, CR-465 |
| 010 | CR-598 | Customer order history | Web POS | MEDIUM | NONE | DISTINCT |
| 011 | CR-599 | POS item tile layout and images | Web POS | MEDIUM | PARTIAL | RELATED BUG-390 |
| 015 | CR-600 | Reprint last / selected KOTs | Web POS + Captain App | HIGH | PARTIAL (RePrintButton.jsx) | RELATED CR-572, BUG-137 |
| 016 | CR-601 | Additional-order marker on KOT | Web POS + Captain App | HIGH | NONE | RELATED CR-600 |
| 021 | CR-602 | Resend / copy payment link | Web POS | HIGH | PARTIAL (paymentLinkService) | RELATED CR-017, CR-164 |
| 023 | CR-603 | Itemised room charges on bills | Web POS (A4, PDF) | **CRITICAL** | PARTIAL | RELATED CR-597, BUG-773, BUG-484 |

Cross-links: REQ-004 ↔ 009 ↔ 023 (room and net sales); 015 ↔ 016; 017 ↔ 018; 012 ↔ 014 ↔ 002.

## 3. Blast radius and gate notes
- **CRITICAL (full gates, owner approval, E2E regression, audit note):** BUG-773, BUG-776, CR-597, CR-603, CR-571, CR-590 (money, tax, reports, print, collect bill).
- Hotspot files are not named here; Planning must check R5 and FILE_OWNERSHIP.md per item. Blast radius per item is in `registry.json`.
- CR-571 needs a new permission key; plan it together with CR-071 (role gating).
- Captain App and backend parts are not coded in this repo. They are tracked on the same entries; the owner's Flutter and backend work is maintained in the tracker.

## 4. Open questions / dependencies
Backend: BUG-773 (partial-payment and refund allocation), BUG-775 (costing), CR-587 (UrbanPiper/Ownly), CR-598 (customer orders endpoint), CR-599 (layout setting), CR-600 (KOT history), CR-603 (bill payload), CR-590 (wallet).
Product: CR-596 (mapping and migration), CR-601 (wording and placement), CR-602 (expired links), CR-589 (layout, thresholds).

## 5. Not registered
- REQ-007: removed by the owner.
- Owner list items 5, 11, 12, 13 (subscription, PMS, feedback, pax) are not in the sheet; they stay as CR-588, CR-591, CR-592, CR-593.

**Next:** team review of all intakes and priorities, then Planning Gate 2.
