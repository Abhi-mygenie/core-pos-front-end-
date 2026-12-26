# Payments report: Daily Payment Breakdown shows "—" for Cash / UPI — Investigation Report

**Role:** INVESTIGATION (read-only, no code) | **Date:** 2026-12-24 | **Page:** `/reports-module/payments` (`PaymentsMockup.jsx`)
**Evidence:** `evidence/BUG-PAYMENTS-DAILY/` (login via owner-supplied preprod account, password not recorded)

## 1. Summary
- **Root cause (HIGH confidence): FRONTEND + BACKEND CONTRACT GAP.** The daily table has Cash / UPI columns, but nothing ever fills them.
  - `PaymentsMockup.jsx` L261-265 builds each daily row as `{date, total, orders}` only.
  - L537-541 then renders `d[m]` for each method. `d['Cash']` is always undefined, so every cell shows "—".
  - The TOTAL row reads `analytics.activeMethods[].revenue` from the separate `payments[]` summary, which is why it shows ₹100 / ₹100.
- **The backend does not send a per-day, per-method split.** `insights-sales` returns `daily[]` with only `date, revenue, orders, tax, discount, tab_settlement`. The contract doc lists only those fields. Payment methods exist only as one range-wide `payments[]` list.
- Classification: FE_BUG (columns drawn with no data) + BACKEND contract gap (no per-day method field).
- Steps used: 5/10.

## 2. Evidence (24 Dec 2026, outlet of the test login)
| Check | Result |
|---|---|
| `insights-sales` 24..24 | `daily` = 1 row `{2026-12-24, revenue 200, orders 2}`; `payments` = Cash 100 (1 order), UPI 100 (1 order) |
| Per-day method field in `daily[]` | **Absent** (key set: date, revenue, orders, tax, discount, tab_settlement) |
| Screenshot | Daily row Total ₹200, Cash "—", UPI "—"; footer Cash ₹100, UPI ₹100. Matches the API exactly |
| Alternative source `order-logs-report` | **CORRECTED 2026-12-24:** the 403 was NOT a permission block. My first call omitted `sort_by`; the body said "sort_by is required". With `sort_by` it returns 200. It lists per-order payment method, so a per-day split could be rebuilt from it |

## 3. Fix options (for Planning; owner decides)
1. **Backend (cleanest):** add `daily[].payments = [{method, revenue, orders}]` to `insights-sales`. The frontend then maps it into each row. Frontend change is about 5 lines in `PaymentsMockup.jsx` (fill `d[method]`), plus the Excel/PDF export, which uses the same rows.
2. **Frontend only:** rebuild per-day splits from per-order data. This needs another endpoint (not available to this login) and goes against CR-049, which moved aggregation to the backend. Not recommended.
- Footer totals and the donut already match the API; no change is needed there.
- Risk: MEDIUM (report display, not money logic) if only the display changes. Files: `PaymentsMockup.jsx`; the Excel/PDF export reads the same `analytics.daily`.

## 4. Separate anomaly seen during the probe (NOT the cause of this bug)
`insights-sales` with different start dates returned inconsistent totals for the same data:
- 12-17..12-24, 12-21..12-24, 12-22..12-24, 12-01..12-24 and 12-24..12-24 all return ₹200 / 2 orders.
- **12-18..12-24 and 12-20..12-24 return ₹0 / 0 orders**, repeated twice. 12-23..12-23 also returns 0.
- This resembles the known backend date-window quirk (CR-576 QA note N3). It means the 7D preset can show an empty report while a one-day range shows data. It needs a backend question and is not explained yet.

## 5. Other points from the owner's message (recorded only, no code)
1. **CR-583 parked.** Multi-menu operations are no longer blocked. An order with more than one menu already shows as **Multiple** in Orders (Beta) (screenshot: #000347, #000349, #000350). Registry should move CR-583 to PARKED, and CR-576 should record that "Multiple" is now a shown value. The CR-576 owner decision "mixed order keeps one menu" is superseded. Whether the "Multiple" label comes from the backend or was added in the POS is **not verified** here: I have not confirmed it in code or in the API.
2. **Item sales report: add a Menu filter** next to Station, Category and Type. The screenshot is the Item Ledger page (`ItemSalesLedgerMockup.jsx`). It needs its own Gate 2: whether `insights-items` returns a menu per item is not known. Not probed yet.
3. This investigation is item 3 of the message.

## 6. Recommendation
Hand to PLANNING with a backend brief for `daily[].payments`. Owner decision needed: backend field (option 1) or no per-day split.

## 7. Follow-up 2026-12-24 (owner answers: 1 backend split, 2 verify, 3 yes)
- **Decision:** the per-day payment split comes from the backend (`insights-sales` `daily[].payments`). Brief: `backend_briefs/BACKEND_BRIEF_REPORTS_PAYMENT_SPLIT_AND_ITEM_MENU_2026-12-24.md`.
- **Item Ledger Menu filter (verified):** the Item Ledger page (`/reports-module/items`, `ItemSalesHybridMockup.jsx`) reads `insights-items`. Its item rows (checked 17..24 Dec, 15 items) have **no menu field** (only `menu_price`, which is a price). So a Menu filter cannot be built in the frontend today; the backend must add a menu per item row. Also: an item sold in several menus would need one row per menu or a menu list: backend to decide.
- **"Multiple" (verified):** `daily-order-report-details-combined` (body keys `from`/`to`) returns `food_for: "Multiple"` for #000347, #000349, #000350; Normal for #334/#348/#323; Premium for #351/#352. The frontend does not create this value; it shows the backend value as is.
- **Registry:** CR-583 set to PARKED; CR-576 note updated.

## 8. New finding 2026-12-24 (after the 403 correction)
For 24 Dec, `insights-sales` = 2 orders / ₹200 (Cash 100, UPI 100), but `order-logs-report` with `sort_by=collect_bill` = 3 orders / ₹480 (Cash 380, UPI 100). The extra order #000323 (₹280 cash) was created 17 Dec and collected 24 Dec. With `sort_by=created_at` it matches `insights-sales`. So the Payments page ("collection date") may be using created date and miss ₹280. NOT yet confirmed which is intended: sent to backend as Question 4 in `backend_briefs/BACKEND_BRIEF_REPORTS_PAYMENT_SPLIT_AND_ITEM_MENU_2026-12-24.md`. Evidence in `evidence/BUG-PAYMENTS-DAILY/`.

## 9. Backend reply verified (2026-12-24)
Backend delivered all four points; the first three are live on preprod and verified, point 4 is consistent with the data. Full table: `backend_replies/REPORTS_BRIEF_REPLY_2026-12-24.md`. Root cause section 1 is now FRONTEND ONLY: the data is available and the Payments page still shows "—" until the mapping is added.

**Owner note 2026-12-24:** order #000323 was a manual test order cancelled directly in the database. Treated as an exception; the ₹200 vs ₹480 difference (section 8) is closed and needs no action.
