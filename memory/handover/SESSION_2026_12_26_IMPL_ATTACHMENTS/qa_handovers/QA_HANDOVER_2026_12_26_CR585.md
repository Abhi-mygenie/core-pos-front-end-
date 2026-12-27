# QA Handover — CR-585 CRM Profile (2026-12-26)

## 1. Inherited from plan (`plans/CR-585_IMPLEMENTATION_PLAN.md` §5)
- T1-T20 (automated): **PASS** — 26/26 jest across `__tests__/api/transforms/crmProfileTransform.cr585.test.js`, `__tests__/api/services/crmProfileService.cr585.test.js`, `__tests__/components/CrmProfileView.cr585.test.jsx` (added T12b StrictMode, T14b/c/d, T18b).
- Browser run with **MOCKED** CRM endpoints: testing agent review run (`handover/SESSION_2026_12_26_IMPL_ATTACHMENTS/test_reports/review_run_CR585_full_app.json`) found R-BUG-001 (spinner stuck under React StrictMode) → **FIXED**; R-BUG-018 and R-BUG-025 → **FIXED**.
- M1, M3-M9 (live preprod): **NOT RUN**. No write was sent to preprod by any agent.

## 2. Manual run order (writes are irreversible — Apply flips `pos_managed` for good)
1. **M1 read-only, both outlets:** open Settings → CRM Profile. Expected rows: **outlet 69 = 21 rows** (plan said 19; evidence has 22 fields, 1 `same`), **Mantri 675 = 5 rows** (1 conflict name, 2 crm_only email/vat_number, 1 invalid gstin, 1 sql_only footer_message).
2. **M3 Mantri 675 first:** Discard → "No import waiting for review" → Fetch from CRM → review → Apply with mixed picks (GSTIN CRM radio must be disabled) → editor. Confirm via `GET crm-profile`: `pos_managed:true`.
3. **M4 outlet 69:** Use CRM for all blank fields → Apply; crm_only filled, conflicts kept POS; sync `pending` → `synced`.
4. **M5:** reopen tile → editor (never review). Second Apply → 409 message.
5. **M6 editor:** one text, one colour, a boolean ON and OFF (backend B-585-3: does `false` save?), invalid GSTIN/PAN/pincode → errors; blanks leave values unchanged.
6. **M7** sync Retry; **M8** other 13 tiles + Restaurant Info / Tax & GST unchanged; **M9** 404 auto-fetch (needs a new restaurant, B-585-6).
- **Write log required:** record every Apply / Discard / PUT / sync with outlet, time, and fields. Only outlets **69** and **Mantri 675**.

## 3. Deviations from plan (intentional)
- `useCrmForBlanks` is named **`pickCrmForBlanks`** (a `use*` name would be treated as a React hook by lint).
- Date format uses a native `<select>` (shadcn Select is not testable in jsdom); Discard also has a confirm dialog.
- A fetch result without a `pending_review` draft now reloads the page state instead of opening an empty review.

## 4. Open CR-585 findings left for the owner (not fixed)
R-BUG-002 no unsaved-changes warning on Back/Close · R-BUG-003 open tile not kept on reload · R-BUG-004 Apply enabled with 0 differences · R-BUG-005 dialog does not show the kept-POS count.

## 5. Backend still open
B-585-3 (boolean false on PUT) · B-585-4 (reset draft for repeat QA) · B-585-5 (`GET import-draft` after Discard) · B-585-6 (new restaurant for 404 path) · production backend live (R11).

## 6. Credentials
Owner-supplied, not stored in `memory/`.
