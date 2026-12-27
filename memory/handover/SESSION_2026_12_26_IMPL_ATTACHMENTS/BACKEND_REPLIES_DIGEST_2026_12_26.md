# BACKEND REPLIES — as recorded up to 2026-12-26 (digest)

All replies below were **relayed by the owner in chat** and, where marked, **verified read-only on preprod**. No credentials, tokens or passwords are stored anywhere in `memory/`. Original wording lives in the intake / investigation / impact documents named under each item.

---

## 1. BUG-767 — weighted item quantity precision (B1) — **ANSWERED: YES**
*Relayed 2026-12-25. Source of record: `BUG-767_CR-582_CR-584_BACKEND_RECHECK_INVESTIGATION_2026_12_25.md` §2.2, `BUG-767_IMPACT_ANALYSIS.md` (v2).*

- `order_details.quantity` is **`decimal(10,3)`** → `0.125` is stored exactly as `0.125`; only a 4th decimal is rounded (`0.1255` → `0.126`).
- Place order and update order pass the **cart quantity as sent** — no rounding (`OrderController.php` ~L1055, ~L3568).
- Line amount = `round(item_unit_price × quantity, 2)` → `666.67 × 0.125 = 83.33`. Only money is rounded to 2 decimals.
- KOT / bill conversion keeps the 3-decimal quantity → `0.125 Kg` prints `125 gm`.
- Backend conclusion: **no backend change needed, the frontend fix alone is enough.**
- Verified separately on preprod: weighted order lines now carry a 6-decimal rate (`unit_price "666.670000"`, `"0.666667"`); order #001505 reconciles end to end (cart ₹666.67 → bill ₹700 → `order_amount` 700).
- **Frontend cause proven by owner screenshots:** typing 125 gm previews ₹83.33, but after "Add to Cart" the line shows **130 gm / ₹86.67** → `WeightEntryModal.jsx` L115/L129 `toFixed(2)`.

## 2. CR-582 — weight unit on KOT and bill (B4) — **ANSWERED BY EVIDENCE**
*Source: same investigation, §3.*

- The **backend draws the bill text and picks the unit from the quantity**. Printed bill #001498 shows `100gm` and `1.25Kg` for items priced per Kg.
- KOT itself was not captured → still unverified.
- Two open backend asks raised from the evidence: **F-582-1** the PRICE column switches unit with the quantity (`100gm 0.67 66.67` does not multiply out) and **F-582-2** the order line stores no unit of its own (snapshot said `gm` on a Kg item).

## 3. CR-584 — menu on `top-food sales-report` — **DELIVERED AND VERIFIED**
*Brief sent: `BACKEND_BRIEF_CR-584_TOP_FOOD_SALES_MENU_2026-12-25.md`. Verification: same investigation §4 + `evidence_CR-584_PROBE2/`.*

- Every row now carries **`food_for` (string)** and **`food_id` (number)**: 284/284 rows (outlet Mantri, 2026-01-01..12-25) and 4/4 rows (outlet 69), none blank.
- **Two-menu case proven** — outlet 69, 24 Dec: `premium food` Premium 3/₹300 (id 248359) · `a1` **kop** 1/₹100 (id 248367) · `korean gimchi` kop 1/₹100 (id 248360) · `a1` **Premium** 1/₹20 (id 248368). Root `total_sales` ₹520.00 = sum of rows. The two `a1` rows have **different `food_id`** → no longer merged.
- Row grouping is **food + menu + complimentary flag + station** (the same `food_id` can appear in several rows).
- Custom menu names arrive lowercase (`kop`) → display exactly as created (CR-576 rule).
- **Still to confirm: the change is live on PRODUCTION, not only preprod (OD-584-J).**

## 4. BUG-768 — per-day payments on the Payments report — **DELIVERED AND VERIFIED (2026-12-24)**
*Brief: `BACKEND_BRIEF_REPORTS_PAYMENT_SPLIT_AND_ITEM_MENU_2026-12-24.md`. Verification: `PAYMENTS_DAILY_BREAKDOWN_INVESTIGATION_2026_12_24.md`.*

- `daily[].payments` per-day method split is sent ✔ · `food_for` on `insights-items` ✔ · report date-window fix ✔.
- The ₹200 vs ₹480 mismatch was traced to order #000323, a manually DB-cancelled test order → closed as a test-data exception.
- Remaining work is **frontend only**: `PaymentsMockup.jsx` ignores the per-day values, so the Cash/UPI cells render "—".

## 5. CR-585 — owner CRM Profile (SQL master) — **BACKEND READY ON PREPROD**
*Owner brief pasted in full into `CR-585_CRM_PROFILE_AND_SETTINGS_KEYS_INTAKE_2026-12-26.md` §1. Read-only probes: `evidence_CR-585/`.*

- Base `/api/v2/vendoremployee/crm-profile`; owner bearer token; restaurant comes from the token (never in the URL).
- Flow: `GET crm-profile` → `pos_managed:true` ⇒ editor · `false` ⇒ `GET import-draft` → `pending_review` ⇒ review · `404` ⇒ `POST import-draft/fetch` → follow the returned state · decisions via `POST import-draft/apply` → `pos_managed` becomes true permanently.
- Read probes on outlets **69** and **675 (Mantri)** returned 200: `pos_managed:false`, draft `pending_review`, field states `same / crm_only / conflict / invalid / sql_only`.
- Apply semantics confirmed by the owner: chosen CRM values are saved to SQL and staged for CRM · on `conflict`, keeping SQL **overwrites** CRM's differing value · on `crm_only`, keeping SQL leaves SQL empty and does **not** clear CRM · `sql_only` is not pushed · a second Apply returns **409** · `GET import-draft` may still return the old draft, so the UI must trust `pos_managed`.
- Sync states: `not_synced`, `pending`, `sending`, `synced`, `blocked`, `unknown`.
- Open backend questions **B-585-3..6** (boolean `false` on PUT, draft reset for repeat QA, `GET import-draft` after Discard, a new restaurant for the 404 path).

## 6. CR-586 — restaurant settings keys — **BACKEND READY, PARTIAL UPDATE CONFIRMED**
*Source: `CR-586_SETTINGS_KEYS_TOGGLES_INTAKE_2026-12-26.md`, `CR-586_IMPACT_ANALYSIS.md`, probes in `evidence_CR-585/*_settings_list.json`.*

- `GET /api/v2/vendoremployee/restaurant-settings/settings-list` returns the keys; `POST …/update-settings` takes form field `data` = `{"basic":{…},"advanced":{…}}`.
- **Partial update:** only the keys sent are changed; omitted keys (and an omitted `advanced`) stay as they are. Sending `false` / `"No"` / `0` saves a false-like value.
- Keys read live: `edit_order_confirm_web`, `show_out_of_stock_items`, `auto_hk_on_rm_checkout`, `e_invoice`. Both probed outlets had `e_invoice = No`.
- `auto_hk_on_rm_checkout` returned false against a documented default of true → **owner confirmed he changed it manually**; not a backend defect.
- `e_invoice` takes effect **after the next login** (read once at login by `profileTransform.js` L455) and controls the invoice download link in Orders (Beta).

## 7. Status at implementation session end (2026-12-26 late)
- BUG-767, BUG-768, CR-584, CR-585, CR-586: frontend implemented against the replies above; no new backend reply received this session.
- Still open: **OD-584-J** (CR-584 live on production), **B-585-3** (PUT boolean `false`), **B-585-4** (reset import draft for repeat QA), **B-585-5** (`GET import-draft` after Discard), **B-585-6** (new restaurant for 404 path), CR-585 production deploy, CR-582 **F-582-1 / F-582-2**.
