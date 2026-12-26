# CR-585 — Owner CRM profile page (SQL master, import review): IMPACT ANALYSIS (Gate 2)

**Role:** PLANNING · **Date:** 2026-12-26 · **Repo:** `xmas-26th-release` @ `92464e99` · **Stage:** Gate 2 only (no plan, no code). Intake: `change_requests/CR-585_CRM_PROFILE_AND_SETTINGS_KEYS_INTAKE_2026-12-26.md` (Part A only; the 3 toggles are CR-586). Evidence: `evidence/CR-585/`.

## A. Header

| Check | Result |
|---|---|
| **Code Reality** | **NONE.** `crm-profile`, `import-draft`, `pos_managed`, `crmProfile` = 0 hits in `src/`. No service, constants entry, transform, component or route. The nearest existing code is the **customer** CRM client (`CRM_BASE_URL`, CRM token, CR-527a customer lookup) which is a different system and is **not** used here: these endpoints are on the POS backend (`REACT_APP_API_BASE_URL`, normal Bearer token). |
| **Backend** | **READY on preprod (read-only verified 2026-12-26, owner logins of outlets 69 and 675):** `GET crm-profile` 200 `{profile, sync, pos_managed, pos_managed_at}`; `GET import-draft` 200 `pending_review` with `fields{…state…}`. Not exercised (writes): PUT, apply, fetch, DELETE, sync. Production deploy of the backend to be confirmed before release. |
| **Conflict pre-check** | Files in scope: `SettingsPanel.jsx` (last touched 877695a5, CR-568 Order Alerts tile, merged), `api/constants.js` (open items touch other lines: CR-117, CR-138, CR-361, CR-367, BUG-712, BUG-749 — different endpoints, 1 line each; append-only edits do not collide). CR-134 (HOLD, tile parity) shares `SettingsPanel`. CR-586 touches `ViewEditViews`/`restaurantSettingsService`, different lines. **No blocking conflict.** |
| **Risk** | **HIGH** (agreed at intake): owner-only data, legal/tax identity (GSTIN, PAN, FSSAI, bill settings), two-way sync with CRM, first-run import that writes SQL. No money path, no print path. Not CRITICAL. |
| **Blast radius** | MEDIUM: ~7 files (4 new + 3 small edits), ~450-650 lines incl. tests. No R5 hotspot. Additive: no existing flow changes (owner decision). |

## B. What gets built (from the backend brief, verified against live responses)

**Entry:** a new **"CRM Profile"** tile in `/settings` (`SettingsPanel.jsx` TILES L21-33 + `DETAIL_VIEWS` L36-50), visible to **everyone** (owner 2026-12-26). **No role gating and no "Owner access required" screen** (owner, revision 2026-12-26: not needed). The backend may answer 403 for non-owners; that is handled by the page's single generic error state ("Couldn't load CRM Profile. Try again." + Retry), like any other load failure.

**States (page flow):**
1. `GET crm-profile` → `pos_managed === true` → **Profile editor**.
2. `pos_managed === false` → `GET import-draft`:
   - 200 `pending_review` → **Import review** (SQL vs CRM).
   - 404 (no draft; new restaurant) → `POST import-draft/fetch` automatically once → follow response (`auto_applied` → editor; `draft_created` → review). 502 → "CRM unavailable, try again" (keep `pos_managed:false`).
3. Review: per field `same` (hidden or "already matching"), `crm_only`, `sql_only`, `conflict`, `invalid` (+`reason`). **Default Option A: SQL pre-selected for every field** (owner default, backend brief). CRM choice **disabled** for `invalid` and `sql_only`. Buttons: **Apply** (`POST apply {decisions}` only for fields where the owner picked CRM, others keep SQL), **Discard** (`DELETE import-draft`, does not set `pos_managed`), **Refresh from CRM** (`POST fetch {refresh:true}`).
4. Editor: `GET`/`PUT` partial (only changed fields), validation errors 422 shown per field, `ignored_fields` ignored silently, 415/503 shown as messages. `sync.status` badge; for `pending` / `blocked` / `unknown` show a small warning with **Retry** (`POST /sync`; 503 shown). No `/sync` after every save.

**Fields (editor):** `restaurant_name`, `email`, `phone`, `legal_name`, `gstin`, `pan`, `vat_number`, `fssai_license`, `address_line1/2`, `city`, `state`, `pincode`, `pos_name`, `einvoice_link`, `instagram_link`, `google_review_link`, `feedback_link`; read-only `pos_id`, `restaurant_id`. `bill_settings`: text (`invoice_prefix`, `currency_symbol`, `date_format` select of 4, `header_color`, `accent_color` `#RRGGBB`, `tagline`, `footer_message`, `footer_contact`, `terms_and_conditions`, `sac_code`, `social_instagram`, `social_google_review`) and 7 booleans (`show_gstin`, `show_fssai`, `show_sac_code`, `show_loyalty_section`, `show_veg_dots`, `show_amount_in_words`, `show_customer_gstin`). **No bill logo** (stays on the existing logo upload). SSO emails `@mygenie.online` are omitted by the backend.

## C. Live-data findings that shape the build

| # | Observation (read-only) | Consequence for design |
|---|---|---|
| 1 | Outlet 69: 20 draft fields: 17 `crm_only`, 2 `conflict`, 1 `sql_only` (phone), 1 `same`. Default A leaves all 17 CRM-only fields empty unless the owner ticks each | UX note, not a defect: a "Use CRM for all blanks" shortcut would help (OD-585-4); owner chose default A |
| 2 | Outlet 675: `restaurant_name` conflict is only **case** (`Mantri` vs `mantri`); `gstin` `invalid` (CRM `abdc`, SQL `ABDC`, reason "Invalid value for gstin."); `vat_number` crm_only; `bill_settings.footer_message` sql_only | `invalid` rows must show the reason and no CRM choice; case-only conflicts look like noise: show both values clearly |
| 3 | Profile keys returned are **sparse** (outlet 69 only 7 keys; 675 8 keys); `bill_settings` can be `{}` | Editor must treat every key as optional; empty ≠ error |
| 4 | `sync.status` was `not_synced` (69) and `pending` (675) while `pos_managed:false` | Show sync badge only when `pos_managed` is true; otherwise it is noise |
| 5 | Draft `fields` keys are dotted (`bill_settings.footer_message`) | Review/apply decisions use the dotted key as is; the editor maps dotted ↔ nested `bill_settings` |
| 6 | `PUT`: empty/null are **ignored and do not clear** a saved value | The UI cannot clear a field by emptying it. Must tell the owner (hint "leave blank = unchanged") or hide the clear affordance (OD-585-3) |
| 7 | Two screens now carry the same data (Restaurant Info / Tax & GST tiles vs CRM profile) | Owner: "yes, separate". Add a one-line note on the CRM page: "Bills and settings elsewhere in the app are not changed from here" (OD-585-5) |

## D. Files (proposed)

| File | Change | Size |
|---|---|---|
| `api/constants.js` | + `CRM_PROFILE`, `CRM_PROFILE_SYNC`, `CRM_PROFILE_DRAFT`, `…_APPLY`, `…_FETCH` (one block, append) | ~6 lines |
| New `api/services/crmProfileService.js` | get / put / sync / getDraft / applyDraft / fetchDraft / discardDraft; JSON `Content-Type`; maps 403 / 404 / 409 / 422 / 502 / 503 to typed results | ~90 |
| New `api/transforms/crmProfileTransform.js` | dotted ↔ nested `bill_settings`, field list/validators for UI hints, draft rows grouping, `decisions` builder | ~110 |
| New `components/panels/settings/CrmProfileView.jsx` (+ `CrmImportReview.jsx`, `CrmProfileEditor.jsx`) | the three states, one generic error state, sync badge/retry | ~300 |
| `components/panels/SettingsPanel.jsx` | + icon import, 1 TILES entry, 1 DETAIL_VIEWS entry | ~4 lines |
| tests (`__tests__/api/services/crmProfileService.test.js`, transform test, view test) | flow states, decisions, errors | ~200 |

**WILL NOT touch:** `RestaurantInfoView` / `TaxGstView`, the wizard `RestaurantSettingsPage.jsx`, `restaurantSettingsService.js` (CR-586's), bill/print settings, bill logo upload, customer CRM client (`crm*` customer APIs), Order Entry, reports. Backend endpoint `POST /pos/crm-profiles/import-drafts` and `GET /pos/restaurants/{id}/export` are **never called** by the app (brief).

## E. Downstream

| Consumer | Effect |
|---|---|
| Backend SQL + CRM | owner saves go to SQL, then pushed to CRM after the response; `apply` sets `pos_managed:true` (one-way: no UI to undo) |
| Printing / bills | **Not affected by this CR**: `bill_settings` here is stored for CRM/bill templates by the backend; the POS print code is not changed. (If the backend later uses these on printed bills that is a backend/print CR.) |
| Existing Restaurant Info / Tax & GST | unchanged (separate page); values may differ until the owner aligns them |
| Auth | normal Bearer; 401 → existing auto-logout interceptor; 403 is not special-cased (generic error state) |
| Other roles | can open the tile; if the backend refuses, they see the same generic "Couldn't load CRM Profile" state |

## F. Risks

| # | Risk | L | Mitigation |
|---|---|---|---|
| R1 | Owner applies CRM values by mistake | Med | default SQL (A), clear per-field choice, a confirm step before Apply, no auto-apply from the UI |
| R2 | `pos_managed` flip is irreversible from the UI | Med | confirm dialog text: "SQL becomes the master" |
| R3 | Fetch auto-call on 404 repeats on every visit | Low | call once, then rely on the response; guard with state; handle 409 (draft exists) by showing the draft |
| R4 | Duplicate phone 422 on apply | Med | show the field error returned by the backend next to phone |
| R5 | Cannot clear fields (finding 6) | Med | UI hint; owner decision |
| R6 | CRM down (502) | Med | retry state; no `pos_managed` change |
| R7 | Two screens, two truths for GSTIN/FSSAI/address | Med | note on the page; owner accepted |
| R8 | Non-owner staff open the tile | Certain (owner chose "everyone", no gating) | generic error state; no owner-access message by owner decision (2026-12-26); revisit only if staff report confusion |
| R9 | Backend not on production at release | Med | owner confirms (same dependency as CR-584) |
| R10 | Wide form on tablet / sync badge noise | Low | responsive sections; badge only when `pos_managed` |

## G. QA outline (later gates)

Preprod, two owners (outlet 69: many CRM-only fields + conflicts; outlet 675: invalid GSTIN + case conflict) and a brand-new restaurant (404 → fetch). **No non-owner login case** (role gating dropped by owner 2026-12-26; 403 is covered by the generic error unit test). Cases: review rendering per state, default SQL, CRM disabled for invalid/sql_only, apply with mixed decisions, duplicate-phone 422, discard keeps `pos_managed:false`, refresh with pending draft, editor partial save with validation errors (GSTIN/PAN/FSSAI/pincode/colour/date format), sync badge + retry, generic error message, 502 message, unchanged existing tiles. **Writes (apply/PUT/fetch/discard) change real preprod data: use a designated test outlet and tell the owner before QA.**

## H. Owner questions (Gate 2 → Gate 3)

| ID | Question | Recommendation |
|---|---|---|
| **OD-585-1** | Review defaults | **A (SQL for all), as decided**; keep an optional "use CRM for all blank fields" button (OD-585-4) |
| **OD-585-2** | Confirm dialog before Apply ("SQL becomes the master; this cannot be undone from here") | yes |
| **OD-585-3** | Fields cannot be cleared (blank = unchanged). Accept and show a hint? | yes |
| **OD-585-4** | Add a "Use CRM for all blank fields" shortcut on the review screen? | yes (small; keeps default A) |
| **OD-585-5** | Note on the page that Restaurant Info / Tax & GST screens are separate? | yes |
| **OD-585-6** | Release: follow-up release (recommended) or the xmas release | follow-up |
| **OD-585-7** | Write-testing on a test outlet (69 or 675) at QA: which outlet? | outlet 69 (Goan Kitchen) |

## I. Handover
"Impact Analysis complete for CR-585. Code reality: NONE (new service, transform, 3 views, 1 tile). Backend ready on preprod (read-only verified). Scope ~7 files, ~450-650 lines, MEDIUM blast radius, HIGH risk, no R5 hotspot, additive. Defaults per owner: A (SQL), tile for everyone, separate page. Open: OD-585-2..7. Next: owner answers, then Gate 3 (Implementation Plan). Gate 2 only; no code."

## J. Owner answer recorded (2026-12-26)
- **OD-585-7: write-testing outlet = Mantri (outlet 675, `owner@mantri.com`). Mantri is for testing only** (owner). Outlet 69 is not used for writes. Mantri's draft covers: `invalid` GSTIN, case-only `conflict`, `crm_only` (email, vat_number), `sql_only` (footer_message); it has no bill-settings `crm_only` rows, so the large-review case (17 CRM-only fields) needs outlet 69 for read-only checking, or CRM data added on Mantri before QA.

---

## K. OWNER DECISIONS (2026-12-26) — all OD-585 questions answered; Gate 2 COMPLETE

| ID | Decision | Effect |
|---|---|---|
| OD-585-1 | Review default **A: SQL for every field** | unchanged |
| **OD-585-2** | **YES** confirm dialog before Apply ("SQL becomes the master…") | |
| **OD-585-3** | **YES** — blank = unchanged; show hint. (`PUT` ignores omitted / empty / null; never clears a saved value) | |
| **OD-585-4** | **YES** — "Use CRM for all blank fields" button. Default stays SQL. The button sets `crm` **only on `crm_only` fields**; never on `invalid`, `sql_only`, `conflict` or `same`. Backend treats omitted decisions as SQL | |
| **OD-585-5** | **YES** — note that Restaurant Info / Tax & GST screens are separate | |
| **OD-585-6** | **NOW — CR-585 is in the xmas release** (was recommended as follow-up) | release set grows, see below |
| **OD-585-7** | Write tests on **both outlet 69 and Mantri (675)** — Mantri is for testing only | 69 covers the large review (17 CRM-only fields + 2 conflicts); 675 covers invalid GSTIN + case-only conflict |

**Release impact (OD-585-6 = now):** CR-585 is the largest item (~450-650 lines, 7 files, HIGH risk, 6 build/QA steps, with preprod **writes**). Xmas release set becomes: CR-576 (done), BUG-768, BUG-767, CR-584, **CR-586 (4 toggles), CR-585**. Dependencies for release: backend CRM profile endpoints must be live on **production** (not only preprod) before shipping, plus the CR-584 backend. QA of CR-585 needs write access to 69 and 675 (data will be changed: apply sets `pos_managed:true`, which cannot be undone from the UI; tell the owner which outlet each write case uses). Gate 2 stays complete; Gate 3 plan next, only when the owner asks. No code changed.

---

## L. BACKEND CLARIFICATIONS (owner relayed, 2026-12-26) — corrects the chat summary of 2026-12-26

**Review screen**
- The API returns every field with a SQL or CRM value, **including `same`**. The screen **lists only the differences** (`crm_only`, `conflict`, `sql_only`, `invalid`); `same` is hidden.
- SQL is the default. A field not sent in `decisions` keeps SQL.
- CRM can be chosen only when CRM has a **valid** value: `invalid` and `sql_only` cannot take CRM (UI disables; backend would 422).
- **Apply writes only the chosen CRM values into SQL.** Then `pos_managed` becomes `true` and the page switches to the editor.
- **"Use CRM for all blank fields" = `crm_only` only** (SQL empty, CRM has a value). Never `conflict`, `invalid`, `sql_only`.

**What Apply pushes to CRM (correction)**
- Chosen CRM values are saved to SQL and staged for CRM. Conflicts where the owner **kept SQL** are staged too, so **CRM's different value is replaced by the SQL value**. Push runs after the response; `sync.status` becomes `pending`, then `synced` if CRM accepts it.
- **Not pushed / not cleared:** keeping SQL on a `crm_only` field does **not** clear CRM (SQL stays empty, CRM keeps its value; **CRM never clears a field**). `sql_only` fields are **not** pushed on Apply (CRM stays empty there until a later SQL edit).
- So a kept SQL value replaces a CRM value **only when both sides had a value and they conflicted**.

**One-way rule (UI)**
- After Apply, `GET crm-profile` returns `pos_managed:true` → show the editor. A second apply returns **409**. Discard works only while the draft is `pending_review`.
- **`GET import-draft` can still return the old draft after Apply. The frontend must NOT reopen the review once `pos_managed` is true.** Always decide from `GET crm-profile.pos_managed` first (this matches the page flow in section B; add as an explicit test).

### Effect on this analysis
| Area | Change |
|---|---|
| Review UI | list differences only; hide `same`; no change to file list or size |
| Confirm dialog text (OD-585-2) | must say: "Where you keep SQL and CRM has a different value, CRM will be overwritten with the SQL value. Fields empty in SQL stay empty; CRM is never cleared." |
| QA | add cases: kept-SQL conflict → CRM value replaced after sync (check CRM or `sync.status` pending → synced); `crm_only` kept SQL → CRM unchanged and SQL still empty; `sql_only` → nothing pushed; second Apply → 409 shown as a friendly message; reopening the tile after Apply shows the editor, not the old draft |
| Risk | R1/R2 wording updated; overwrite-of-CRM-on-conflict is now an explicit, visible consequence in the dialog |

Gate 2 stays COMPLETE. No code changed.

---

## M. RE-VERIFICATION (2026-12-26, after all owner decisions) — result: **Gate 2 stands, no re-write needed**

| Check | Result |
|---|---|
| Code reality at HEAD (`ee88d23d`, memory-only commits since the analysis) | **Unchanged.** `crm-profile` / `import-draft` / `pos_managed` / `edit_order_confirm_web` / `show_out_of_stock_items`: 0 hits in `src/`; `auto_hk_on_rm_checkout` only in `roomStatusTransform.js` L38; `SettingsPanel.jsx` tile list unchanged (13 tiles). Frontend tree clean (only the untracked `.env`). |
| Backend (read-only GET, outlets 69 and 675) | `crm-profile`, `import-draft`, `settings-list` all **200**. Draft fields **identical** to the 2026-12-26 first probe on both outlets (`pending_review`, `pos_managed:false`; 69 `not_synced`, 675 `pending`). The 4 keys unchanged: 69 `Yes / No / false / No`, 675 `No / No / false / No` (edit_order_confirm_web, show_out_of_stock_items, auto_hk_on_rm_checkout, e_invoice). |
| Owner decisions folded in | Sections J-L (CR-585: K, L; CR-586: J, K). The decision tables there supersede earlier recommendations. |
| New conflicts | None. |

**Gate 2 status: COMPLETE for CR-585 and CR-586. Next: Gate 3 (Implementation Plan), only when the owner asks.** No code changed.
