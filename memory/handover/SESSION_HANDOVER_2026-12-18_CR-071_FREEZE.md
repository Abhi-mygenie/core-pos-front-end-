# Session handover — CR-071 role gating freeze (2026-12-18)

**Read first:** `memory/handover/CR-071_FREEZE_PROCESS_AGENT_NOTE.md` (the method). This file says where the session stopped.
**Role:** INVESTIGATION. Documentation only. No app code has been changed for CR-071. Do not plan, intake or implement until the owner freezes the whole report.

## Branch
- Working branch: `20261218_054317` on `Abhi-mygenie/core-pos-front-end-` (pushed). Source branch was `intake_17_dec_end_week_release`.
- Push uses the `GITHUB_PAT` secret. Never write the token into git config or print it.

## Frozen so far
| Item | Decision |
|---|---|
| P-1 | One function, one permission. `pos` is no longer a gate in React. Add Role form must load keys from the backend (BUG-766). |
| C-01 | Sidebar: `order`, `day_closure` (new), `sattle_report`, `expence`, `expense_setup` (new), `credit_management` (new), `pms` (new). Stays on `pos` until the backend sends the new key. |
| N-01 | Day lock for orders, expenses, purchases, credit: locks when backend says the day is closed, else at next business-day start (default 6 am IST). Blocks edit, delete, back-dated add. Support-only override. New keys `expense_edit`, `expense_delete`. |
| C-03 | `clear_payment` gates every collect / clear payment: running order on the POS, dashboard card bill button, hold, pay-later / TAB, Order Report Collect Bill, Credit Record Payment / Bulk Settle. `bill` is Flutter-only; React stops using it. |

## Parked
- C-02 print permission (proposal + 4 questions in report section 13). Bring back after C-14.
- N-02 action-level pass inside Menu Management, Daily Report, Settings, Inventory, Insights, Aggregator and other back-office screens.

## Ask the owner first (before C-04)
1. C-03: owner wrote "clear_bill". Recorded as existing key `clear_payment`. Confirm, or is a new `clear_bill` key wanted?
2. C-03: changeover — accept `bill` OR `clear_payment` for one release, or `clear_payment` only (backend grants it to every role that has `bill`)?
3. C-03: does "any kind of payment" include PMS guest-folio payments (`GuestFolioPage.jsx`, not yet inspected)?
4. C-03: rename role-form label for `clear_payment` from "Clear or void a payment" to "Collect / clear payment"?
5. Still open from earlier: N-01 device clock until server time; one-time grant of new keys vs manual role setup; names of the agent-chosen new keys.

## Next item
C-04 — `TableCard` ignores permissions. Follow the process note, one item per turn.

## Review pages (public, remove before production deploy)
`<REACT_APP_BACKEND_URL>/CR-071_ROLE_GATING_INVESTIGATION_2026_12_18.html` and `<REACT_APP_BACKEND_URL>/CR-071_BACKEND_BRIEF_2026_12_18.html`. Rebuild with `python3 /app/memory/investigations/build_cr071_html.py` (needs `pip install markdown`).
