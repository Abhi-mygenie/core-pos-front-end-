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

## C-03 confirmations (answered 2026-12-18)
1. Key: existing `clear_payment`.
2. Changeover: `bill` OR `clear_payment` for one release on the POS order screen and dashboard cards, then `clear_payment` only.
3. PMS guest-folio payments: outside C-03, keep their current permissions (agent's reading of "no, same permissions"; revisit in N-02).
4. Role-form label for `clear_payment`: "Collect payment".

## Still open from earlier (ask when relevant)
- N-01 device clock until server time; one-time grant of new keys vs manual role setup; names of the agent-chosen new keys.

## First task for the next agent (owner request, 2026-12-18)
Per-item review pages. Today there are none; every decision lives only in the main report (section 13 freeze log).
1. Make one HTML + MD page per decided or parked item: C-01, N-01, N-02, C-02, C-03 (and every item frozen later). Generate them from that item's block in section 13, e.g. `frontend/public/CR-071_C-03_2026_12_18.html` and `.md`. Extend `memory/investigations/build_cr071_html.py`; never hand-edit HTML.
2. In the main report's decision tracker (section 4.1), add a link on each item ID to its page. Just a link.
3. Section 13 stays the single source; the item pages are generated copies.
4. Add this step to the process note (section 2, step 7) so every future item gets its page and link.
5. Rebuild, check every page returns 200, push to `20261218_054317`, share the URLs.

## Next item
C-04 — `TableCard` ignores permissions. Follow the process note, one item per turn.

## Review pages (public, remove before production deploy)
`<REACT_APP_BACKEND_URL>/CR-071_ROLE_GATING_INVESTIGATION_2026_12_18.html` and `<REACT_APP_BACKEND_URL>/CR-071_BACKEND_BRIEF_2026_12_18.html`. Rebuild with `python3 /app/memory/investigations/build_cr071_html.py` (needs `pip install markdown`).
