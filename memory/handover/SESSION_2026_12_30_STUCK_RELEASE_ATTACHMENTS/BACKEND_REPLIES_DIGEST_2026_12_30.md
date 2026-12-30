# BACKEND REPLIES AND OPEN BACKEND ASKS — digest as of 2026-12-30

Replies were relayed by the owner in chat. Full wording is in `backend_replies/` and `backend_briefs/` in this folder. The earlier digest (up to 2026-12-26) is kept as `BACKEND_REPLIES_DIGEST_2026_12_26.md` in `../SESSION_2026_12_26_ATTACHMENTS/` and is still valid. No credentials, tokens or passwords are stored here.

## A. Replies received (all verified on preprod unless noted)

| Item | Reply | Verified | Where it lives |
|---|---|---|---|
| CR-576 Phase 1 (menu split) | `food_for` on every row of the combined order report, "Food Menu" last column in the Excel, backfilled for any range. Mixed-menu orders show one item's menu (no "Mixed"). Q2 (stored or computed, speed) not answered | YES, curl-probed 2026-12-21 | `backend_replies/CR-576_PHASE1_BACKEND_REPLY_2026_12_20.md` |
| BUG-768 Payments per day | `daily[].payments` per-day method split, `food_for` on `insights-items`, report date-window fix. The Rs200 vs Rs480 gap was a DB-cancelled test order (closed) | YES, 2026-12-24 | `backend_replies/REPORTS_BRIEF_REPLY_2026-12-24.md` |
| BUG-767 weight precision (B1) | `order_details.quantity` is decimal(10,3), no rounding on place/update order; frontend fix alone is enough | YES | `BACKEND_REPLIES_DIGEST_2026_12_26.md` section 1 |
| CR-582 KOT/bill unit (B4) | Backend draws the bill text and picks the unit; KOT not captured. Open: F-582-1 (PRICE column switches unit), F-582-2 (line stores no unit) | Partly (bill only) | digest 12-26 section 2 |
| CR-584 menu on top-food report | `food_for` and `food_id` on every row; two-menu case proven | YES on preprod. **Production deploy NOT confirmed (OD-584-J)** | digest 12-26 section 3 |
| CR-585 CRM profile | Backend ready on preprod. Open questions B-585-3..6 | read-only probes only | digest 12-26 section 5 |
| CR-586 settings keys | Partial update confirmed (omitted keys unchanged) | YES | digest 12-26 section 6 |

## B. Backend asks still open (these keep items stuck)

| Item | What is needed | Brief |
|---|---|---|
| **CR-071 role gating** | One-time grant of new permission keys A-1..A-14 to the matching roles, plus backend questions Q-1..Q-19 (flags Q-6, Q-8, Q-14, Q-16, Q-18, Q-19), day-lock server support (N-01: closed-day status, server time, server enforcement) | `backend_briefs/TEAM_BRIEF_2026_12_18_CR-071_ROLE_GATING.md`, printer questions in `CR-071_PRINTER_TEAM_DISCUSSION_BRIEF_2026_12_19.md` |
| BUG-720 | Restricted-page gating for low-rights users (deep links) | `TEAM_BRIEF_2026_11_19_BUG-720_RESTRICTED_PAGE_GATING.md` |
| BUG-766 | Does a backend endpoint already return the full permission catalog? (`all-role-list`) | in CR-071 brief section 1 |
| CR-577 | B5-B7: can a weighted line carry a fixed amount; B1 already answered | `BACKEND_BRIEF_CR-577_2026-12-20.md` |
| CR-583 | Mixed-menu block (parked by owner; backend no longer blocking) | `BACKEND_BRIEF_CR-583_MIXED_MENU_BLOCK_2026-12-21.md` |
| CR-570 | SKU id per item and first-expiry-first-out | none written yet (registry says BACKEND) |
| CR-573 | WhatsApp messages on check-in and other operations through CRM | none written yet |
| CR-574 | Tab account with several diners | none written yet |
| CR-575 | Clear a tab with a discount | none written yet |
| CR-579 | Waiter to area mapping and table area field | none written yet |
| CR-580 | Table reservation storage and time slots | none written yet |
| CR-581 | Order source stored per order plus source report endpoint (client Aarva) | none written yet |
| CR-572 | Printer team (print failure feedback) | printer brief |
| BUG-612, BUG-719, BUG-722 | Reports for long ranges (year, 30D, LM, FY) take 65–78 s and exceed the 60 s timeout | `BACKEND_BRIEF_2026_11_19_INSIGHTS_DASHBOARD_TIMEOUT.md` (in `backend_briefs/` of the repo, not copied here) |
| New 2026-12-30 items | CR-587, CR-588, CR-590, CR-591 (non-AIOSELL reservations), CR-592, CR-593 (pax field name): backend need unconfirmed; no briefs written | none yet |

## C. Rule for the next agent
Do not treat any item in section B as unblocked until the owner relays a reply and a read-only preprod probe confirms it (R11). Write a missing brief with the BACKEND HANDOFF TEMPLATE in `control/AGENT_PROMPT_ALPHA.md`.
