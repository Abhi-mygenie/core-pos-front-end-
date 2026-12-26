# Implementation Plan — CR-585
## Owner CRM Profile page (SQL master): import review, editor, sync

**Date:** 2026-12-26 (**revision 2** — owner: drop the "Owner access required" message and all role gating) · **Planning agent:** ALPHA v0.7 Role 2, stage = Gate 3 (Implementation Plan). **No code written.**
**Status:** PLAN READY, **awaiting Gate 4 GO** · **Risk:** HIGH (owner-only legal/tax data, two-way CRM sync, preprod writes) · **Priority:** P2 · **Sprint:** `dec_sprint`, **in the xmas release** (owner 2026-12-26) · **Client:** ALL · **Assignee:** Abhishek
**Inputs:** `impact/CR-585_IMPACT_ANALYSIS.md` (Gate 2 complete; sections K, L, M), intake `change_requests/CR-585_CRM_PROFILE_AND_SETTINGS_KEYS_INTAKE_2026-12-26.md`, evidence `evidence/CR-585/`, the backend brief (owner paste, intake section 1).

---

## 0. Plan-freshness check
Re-verified 2026-12-26: 0 hits in `src/` for `crm-profile`, `import-draft`, `pos_managed`; `SettingsPanel.jsx` TILES L21-34 (13 tiles, last = `notification-test`), `DETAIL_VIEWS` L36-50, imports L3-6; `api/constants.js` L119-122 settings block; `shared.jsx` exports `TextInput` (testid from label), `ToggleSwitch`, `SectionTitle`, `Field`; UI kit has `components/ui/alert-dialog.jsx`, `select.jsx`, `textarea.jsx`, `badge.jsx`; `sonner` + shadcn toaster both mounted in `App.js`. **Step 0 must re-check these before editing.**

## 1. Decisions this plan implements (frozen)

| Decision | Implementation rule |
|---|---|
| New tile "CRM Profile", **visible to everyone**; separate page | tile always rendered. **No role gating and no "Owner access required" screen** (owner 2026-12-26: not needed). Any load failure, including a backend 403, shows the one generic state: "Couldn't load CRM Profile. Try again." + Retry |
| Page flow (backend brief) | **always decide from `GET crm-profile.pos_managed` first.** `true` → editor, **never** call `import-draft` / never reopen review (backend may still return the old draft). `false` → `GET import-draft` |
| 404 on draft (new restaurant) | auto `POST import-draft/fetch` **once per visit** (ref guard) |
| `auto_applied` result | reload `GET crm-profile` → editor |
| Review list | only differences (`crm_only`, `conflict`, `invalid`, `sql_only`); `same` hidden; counts shown |
| Default A | every field starts as **SQL**; owner can flip a field to CRM only when `crm_only` or `conflict` (CRM valid, non-empty). `invalid` and `sql_only`: CRM option disabled |
| OD-585-4 | button **"Use CRM for all blank fields"** sets CRM **only** on `crm_only` rows; never `conflict`, `invalid`, `sql_only`. "Reset to SQL" link restores default |
| Decisions payload | send **only** `{"<field>": "crm"}` entries; SQL fields omitted (backend: omitted = SQL) |
| OD-585-2 | **confirm dialog** before Apply with the explicit overwrite wording (section 3, E9) |
| OD-585-3 | editor hint: "Leave a field blank to keep the saved value. A saved value can't be cleared from here." `PUT` sends only changed, non-empty fields |
| OD-585-5 | note on page: "Restaurant Info and Tax & GST screens are separate. Changes here do not change them." |
| After Apply | switch to editor from the apply response (`profile`, `sync`, `pos_managed:true`); second Apply → 409 shown as friendly message and reload |
| Sync | badge only when `pos_managed`; `pending` / `blocked` / `unknown` show a warning + **Retry** (`POST /sync`); no `/sync` after every save |
| Auth | normal Bearer via `api/axios`; 401 → existing interceptor logout; **403 is not special-cased** — generic error state |
| Not called | `POST /pos/crm-profiles/import-drafts`, `GET /pos/restaurants/{id}/export`; bill logo import |

## 2. Scope lock

**Files WILL change**
1. `frontend/src/api/constants.js` (+1 line in the settings block)
2. **NEW** `frontend/src/api/services/crmProfileService.js`
3. **NEW** `frontend/src/api/transforms/crmProfileTransform.js` (pure)
4. **NEW** `frontend/src/components/panels/settings/CrmProfileView.jsx` (container / state machine)
5. **NEW** `frontend/src/components/panels/settings/CrmImportReview.jsx`
6. **NEW** `frontend/src/components/panels/settings/CrmProfileEditor.jsx`
7. `frontend/src/components/panels/SettingsPanel.jsx` (3 small edits: import, TILES entry, DETAIL_VIEWS entry)
8. **NEW tests:** `__tests__/api/transforms/crmProfileTransform.cr585.test.js`, `__tests__/api/services/crmProfileService.cr585.test.js`, `__tests__/components/CrmProfileView.cr585.test.jsx`
9. Docs/registry on completion

**Files will NOT touch:** `RestaurantInfoView` / `TaxGstView` (ViewEditViews), `RestaurantSettingsPage.jsx`, `restaurantSettingsService.js` / `restaurantSettingsTransform.js` (CR-586's), `profileTransform.js`, `shared.jsx`, bill/print settings, bill logo upload, the customer CRM client (`CRM_BASE_URL`, `crm*` services), Order Entry, reports, backend. No R5 hotspot file.

## 3. Exact edits

Marker `// CR-585` on every new/edited block.

### E1 — `api/constants.js`: after L122 (`PRINTER_AGENT_CONFIG`) add
```js
  CRM_PROFILE: '/api/v2/vendoremployee/crm-profile', // CR-585 owner CRM profile (+ /sync, /import-draft, /import-draft/apply, /import-draft/fetch)
```

### E2 — NEW `crmProfileService.js`
All calls use the shared `api` (JSON default header is correct here; no multipart). Functions return `response.data`:
- `getCrmProfile()` → `GET CRM_PROFILE`
- `putCrmProfile(body)` → `PUT CRM_PROFILE` (partial JSON)
- `syncCrmProfile()` → `POST CRM_PROFILE + '/sync'`
- `getImportDraft()` → `GET …/import-draft`; **returns `null` on HTTP 404** (new restaurant), rethrows others
- `fetchImportDraft(refresh=false)` → `POST …/import-draft/fetch` with `refresh ? { refresh: true } : {}`
- `applyImportDraft(decisions)` → `POST …/import-draft/apply` `{ decisions }`
- `discardImportDraft()` → `DELETE …/import-draft`

### E3 — NEW `crmProfileTransform.js` (pure, unit-tested; this is where the rules live)
- `FIELD_DEFS`: ordered sections → `{ key, label, type: 'text'|'email'|'tel'|'url'|'select'|'color'|'textarea'|'bool', validate? }`:
  Identity (`restaurant_name`, `email`, `phone`, `pos_name`) · Legal & tax (`legal_name`, `gstin`, `pan`, `vat_number`, `fssai_license`) · Address (`address_line1`, `address_line2`, `city`, `state`, `pincode`) · Links (`einvoice_link`, `instagram_link`, `google_review_link`, `feedback_link`) · Bill text (`bill_settings.invoice_prefix`, `currency_symbol`, `date_format` select [`DD MMM YYYY`,`DD/MM/YYYY`,`MM/DD/YYYY`,`YYYY-MM-DD`], `tagline`, `footer_message`, `footer_contact`, `terms_and_conditions` textarea, `sac_code`, `social_instagram`, `social_google_review`) · Bill colours (`header_color`, `accent_color`) · Bill switches (7 booleans: `show_gstin`, `show_fssai`, `show_sac_code`, `show_loyalty_section`, `show_veg_dots`, `show_amount_in_words`, `show_customer_gstin`). Read-only: `pos_id`, `restaurant_id`.
- `validators` (early hint, server stays the authority; mirror the brief): GSTIN `^\d{2}[A-Z]{5}\d{4}[A-Z][1-9A-Z]Z[0-9A-Z]$`, PAN `^[A-Z]{5}\d{4}[A-Z]$`, FSSAI `^\d{14}$`, pincode `^[1-9]\d{5}$`, colour `^#[0-9A-Fa-f]{6}$`. Client errors block Save; server 422 messages still shown per field.
- `flattenProfile(profile)` → flat map with dotted `bill_settings.*` keys; `nestBody(flat)` → body with `bill_settings:{…}`.
- `buildPutBody(saved, form)` → **only keys whose trimmed value changed AND is non-empty** (booleans: any change is sent); empty/blank = skipped (OD-585-3). Returns `{}` when nothing to send.
- `buildReviewRows(fields)` → array of `{ key, label, sql, crm, state, reason }` excluding `same`, ordered `conflict`, `crm_only`, `invalid`, `sql_only`; label from `FIELD_DEFS` (fallback: the key).
- `canChooseCrm(row)` → `(state==='crm_only'||state==='conflict') && crm != null && String(crm).trim()!==''`.
- `defaultChoices(rows)` → every key `'sql'`; `useCrmForBlanks(choices, rows)` → sets `'crm'` **only** where `state==='crm_only' && canChooseCrm`.
- `buildDecisions(choices)` → `{ key:'crm' }` entries only.
- `summarizeApply(rows, choices)` → `{ crmCount, overwriteCount }` where `overwriteCount` = rows with `state==='conflict'` and choice `'sql'` (these overwrite CRM, backend note L).
- `classifyError(err)` → `{ kind: 'validation'(422, fieldErrors) | 'conflict'(409) | 'unsupported'(415) | 'unavailable'(502/503) | 'unauthorized'(401) | 'unknown', message, fieldErrors }`; `fieldErrors` keys normalized to the dotted form. **403 is not a separate kind** — it falls into `unknown` and renders the generic error message (owner 2026-12-26).

### E4 — NEW `CrmProfileView.jsx` (container; state machine `loading | error | review | editor | idle(no pending draft)`)
Load sequence in one `useEffect` with a `cancelled` flag:
1. `getCrmProfile()`. Any error → single generic error panel (`data-testid="crm-profile-error"`): "Couldn't load CRM Profile. Try again." + Retry button (`crm-profile-retry`). **No role check, no owner-access panel.**
2. `pos_managed === true` → state `editor` with `{profile, sync}`. **Stop. Do not call import-draft.**
3. else `getImportDraft()`: `null` (404) → `fetchedOnce` ref guard → `fetchImportDraft(false)`; `result.result==='auto_applied'` → reload step 1 → editor; `draft_created|draft_refreshed` → review with `response.draft`; 502 → "CRM is unavailable. Try again" + Retry (stays `pos_managed:false`).
   - 200 with `draft.status==='pending_review'` → review.
   - 200 with any other status (not pending) → state `idle`: text "No import waiting for review." + button **"Fetch from CRM"** (explicit click → `fetchImportDraft(false)`; never auto, avoids loops). (Plan decision; see risk R6 / backend question B-585-5.)
- Page header note (OD-585-5) only — **no "Owner only" label**. Handlers: `onApply(choices)` → confirm dialog (E9) → `applyImportDraft(buildDecisions(choices))` → success: `toast.success('Profile imported. SQL is now the master.')` and switch to `editor` using the response (`profile`, `sync`, `pos_managed:true`); `validation` → show the field error (duplicate phone: "This phone number is already used by another restaurant.") and stay in review; `conflict` (409) → toast "This import was already applied" + reload step 1. `onDiscard()` → confirm → `discardImportDraft()` → state `idle`; `409` → reload. `onRefresh()` → `fetchImportDraft(true)` → new draft. `onRetrySync()` → `syncCrmProfile()` → update `sync`; 503 → toast "Sync not ready".

### E5 — NEW `CrmImportReview.jsx` (props: `draft`, `onApply`, `onDiscard`, `onRefresh`, `busy`)
`rows = buildReviewRows(draft.fields)`; `choices` state from `defaultChoices(rows)`. Layout: summary line ("N differences: x only in CRM, y conflicts, z invalid, w only in POS"), table with columns Field · POS (SQL) · CRM · Use (radio SQL / CRM); CRM radio `disabled` when `!canChooseCrm(row)`; `invalid` rows show `reason` in red; `sql_only` rows show "CRM is empty. POS value stays." Buttons: **Use CRM for all blank fields** (count of crm_only; disabled when 0), **Reset to SQL**, **Apply**, **Discard**, **Refresh from CRM**. Empty differences (rows=[]) → "Nothing to choose" + Apply keeps SQL (valid: backend would have auto-applied, but handle anyway). `data-testid`s: `crm-review`, `review-row-<key>`, `choice-<key>-sql`, `choice-<key>-crm`, `crm-use-crm-for-blanks`, `crm-review-reset`, `crm-review-apply`, `crm-review-discard`, `crm-review-refresh`.

### E6 — NEW `CrmProfileEditor.jsx` (props: `profile`, `sync`, `onSaved`, `onRetrySync`)
Sectioned form from `FIELD_DEFS` (shared `TextInput`/`ToggleSwitch` where they fit; `Select`, `Textarea` from `components/ui`); read-only `pos_id` / `restaurant_id`. Hint line (OD-585-3). Save → `buildPutBody(saved, form)`; `{}` → toast "No changes"; else `putCrmProfile(body)` → update `saved` from response `profile`/`sync`; per-field 422 messages; 415 / 503 → messages ("CRM sync is disabled" for 503). Sync badge (`not_synced`, `pending`, `sending`, `synced`, `blocked`, `unknown`) + Retry for `pending|blocked|unknown`. `data-testid`s: `crm-editor`, `crm-field-<key>`, `crm-editor-save`, `crm-sync-badge`, `crm-sync-retry`.

### E7 — `SettingsPanel.jsx`
- imports (L4-6 block): add `Contact` to the lucide import; add `import CrmProfileView from "./settings/CrmProfileView"; // CR-585` after the `OrderAlertToneView` import.
- `TILES`: insert **before** `notification-test` (L33): `{ id: "crm-profile", label: "CRM Profile", icon: Contact },`
- `DETAIL_VIEWS`: add `"crm-profile": CrmProfileView,` before `"notification-test"`.

### E8 — Apply confirm dialog (inside `CrmImportReview.jsx`, shadcn `AlertDialog`)
Text: "Apply your choices? **{crmCount}** field(s) will be copied from CRM into this restaurant's profile. **{overwriteCount}** field(s) where you kept the POS value will **overwrite** the different value in CRM. Fields empty here stay empty, and CRM is never cleared. After this, the POS is the master and this review can't be reopened from here." Buttons "Cancel" / "Apply" (`crm-apply-confirm`).

### E9 — Tests (section 5)

## 4. Execution sequence (Implementation agent)
1. Step 0 entry verification (section 0).
2. E1 constants, E2 service, E3 transform → write transform + service tests → run (`CI=true yarn test crmProfile --watchAll=false`).
3. E4-E6 components + E7 tile/map; write view tests with the service mocked.
4. Compile check (`yarn start` already running; webpack no new errors / lint).
5. **Manual QA prerequisites:** confirm backend answers B-585-3/4/5 (below). **No non-owner login needed** (role gating dropped). Browser self-check read-only first (both outlets), then writes in the order of section 5 M-cases.
6. Registry checklist (section 6), handover.

## 5. Verification Matrix

| # | Edit | Check | How | Auto? |
|---|---|---|---|:---:|
| T1 | E3 | `flattenProfile`/`nestBody` round trip incl. `bill_settings.*` | jest | YES |
| T2 | E3 | `buildPutBody`: only changed non-empty; blank skipped; booleans sent; `{}` when nothing | jest | YES |
| T3 | E3 | `buildReviewRows`: `same` excluded; order conflict, crm_only, invalid, sql_only; unknown key falls back to key as label | jest | YES |
| T4 | E3 | `canChooseCrm`: false for `invalid`, `sql_only`, empty CRM; true for `crm_only`, `conflict` | jest | YES |
| T5 | E3 | `useCrmForBlanks` sets crm **only** on `crm_only` (not conflict / invalid / sql_only) | jest | YES |
| T6 | E3 | `buildDecisions` returns only crm picks; default = `{}` | jest | YES |
| T7 | E3 | `summarizeApply` counts crm picks and kept-SQL conflicts | jest | YES |
| T8 | E3 | validators GSTIN / PAN / FSSAI / pincode / colour (valid + invalid samples incl. `abdc`) | jest | YES |
| T9 | E3 | `classifyError` maps 401/409/415/422(field errors)/502/503; 403 → `unknown` (generic message, no special panel) | jest | YES |
| T10 | E2 | each service fn hits the right URL + method; `getImportDraft` returns `null` on 404, rethrows 500 | jest (mock `api`) | YES |
| T11 | E4 | any error on `GET crm-profile` (403 or 500) → generic error panel + Retry, **no draft call**; Retry re-runs the load | RTL | YES |
| T12 | E4 | `pos_managed:true` → editor, **`getImportDraft` NOT called** (even if it would return a draft) | RTL | YES |
| T13 | E4 | `pos_managed:false` + pending draft → review | RTL | YES |
| T14 | E4 | `pos_managed:false` + 404 → fetch **once** → `auto_applied` → reload → editor; `draft_created` → review; 502 → retry state | RTL | YES |
| T15 | E5 | defaults all SQL; CRM radio disabled for invalid / sql_only; blanks button count; button sets only crm_only | RTL | YES |
| T16 | E5/E8 | Apply opens confirm with correct counts; Cancel does nothing; confirm calls apply with only crm picks | RTL | YES |
| T17 | E4 | apply success → editor with response profile; 422 phone shown; 409 → reload | RTL | YES |
| T18 | E4 | discard → idle state with "Fetch from CRM" (no auto fetch) | RTL | YES |
| T19 | E6 | edit one field → `putCrmProfile` called with only that key; blank not sent; 422 per-field errors; sync badge + retry (only when `pos_managed`) | RTL | YES |
| T20 | E7 | Settings grid shows 14 tiles incl. "CRM Profile"; opening it renders the view | RTL | YES |
| M1 | all | **Read-only both outlets (69, Mantri 675):** review rendering matches `evidence/CR-585/*_import_draft.json` (69: 19 rows after hiding `same`; 675: 5 rows: 1 conflict (name, case only), 1 invalid (gstin), 2 crm_only (email, vat_number), 1 sql_only (footer_message)) | browser | NO |
| M2 | all | *(removed — role gating dropped by owner 2026-12-26; covered by T11)* | — | — |
| M3 | write | **Mantri 675 first (test outlet):** Discard → idle → Fetch → review again → Apply with mixed picks (invalid GSTIN cannot take CRM) → editor; `GET crm-profile` shows chosen CRM values in SQL, `pos_managed:true` | browser + curl read | NO |
| M4 | write | **Outlet 69:** "Use CRM for all blank fields" → Apply; check `crm_only` fields filled, conflicts kept SQL; `sync` goes `pending` → `synced`; kept-SQL conflict replaces CRM value (owner checks CRM side) | browser | NO |
| M5 | write | After Apply: reopen tile → editor (not review); second Apply attempt (replay) → 409 message | browser/curl | NO |
| M6 | write | Editor: change one text, one colour, one boolean ON and OFF (see B-585-3), invalid GSTIN/PAN/pincode → 422 per field, then valid save; blank fields leave values unchanged | browser | NO |
| M7 | edge | Sync Retry: with sync `pending`/`blocked` → Retry updates badge; 503 handled | browser | NO |
| M8 | regression | Other 13 Settings tiles open and behave as before; Restaurant Info / Tax & GST values unchanged by CRM page | browser smoke | NO |
| M9 | new restaurant | 404 → auto fetch path (needs a new restaurant from backend/admin; if none available, covered by T14 only; owner told) | browser | NO |

Counts: **20 automated, 8 manual** (M2 removed). QA-order note: Apply is one-way, so each outlet's review can be exercised only once per draft; run the review cases above in the given order (Mantri discard/fetch loop first), and ask the backend for a draft reset (B-585-4) if a re-run is needed.

## 6. Post-code Registry Checklist
```
- [ ] registry.json: CR-585 -> IMPLEMENTED / GATE_5A_IMPLEMENTED, sprint_key dec_sprint, files [list]
- [ ] CR_REGISTRY.md row updated
- [ ] FILE_OWNERSHIP.md: constants.js (line added), crmProfileService.js, crmProfileTransform.js, CrmProfileView/CrmImportReview/CrmProfileEditor.jsx, SettingsPanel.jsx, 3 test files
- [ ] // CR-585 marker in every edited/new source file
- [ ] CONTROL_DASHBOARD.md + handover; QA handover with M1-M9 and the outlet write log
```

## 7. Risk register

| # | Risk | L | Mitigation |
|---|---|---|---|
| R1 | Owner applies CRM values by mistake | Med | default SQL, per-field radios, confirm dialog with counts (E8) |
| R2 | Conflict kept as SQL overwrites CRM silently | Med | dialog states overwrite count explicitly (backend note L) |
| R3 | One-way `pos_managed` flip | Med | dialog text; editor afterwards; T12 guard never reopens review |
| R4 | Old draft returned after Apply reopens review | Med | pos_managed-first rule; T12 |
| R5 | Auto-fetch loop on 404 | Low | `fetchedOnce` ref; idle state needs explicit click |
| R6 | Behaviour of `GET import-draft` after Discard unknown (404 vs status discarded) | Med | handled both (404 → auto fetch; non-pending status → idle). Confirm with backend B-585-5 |
| R7 | PUT cannot clear fields; can a boolean be set to `false`? (`false` may count as empty) | Med | hint; M6 tests ON/OFF; backend B-585-3; if `false` is ignored, hide the switch-off or raise a backend fix |
| R8 | Duplicate phone 422 on Apply | Med | field error shown, stays in review |
| R9 | Non-owner staff open the tile and the page fails to load | Certain for non-owners | generic "Couldn't load CRM Profile. Try again." state; no role gating by owner decision; revisit if staff report confusion |
| R10 | QA writes change real preprod data, irreversible from UI | High | only outlets 69 and Mantri (owner-approved test outlets); log every write; no other outlet |
| R11 | Backend not on production at release | Med | owner confirms (same as CR-584) |
| R12 | Client validators stricter than server | Low | server is authority; if client rejects a value the server accepts, relax the regex (QA M6) |
| R13 | Large form on tablet | Low | sectioned cards, single column ≤ 1024 px |

## 8. Backend questions to raise now (not blockers for coding, blockers for some QA)
- **B-585-3:** can `PUT crm-profile` set a boolean `bill_settings.show_*` to `false` (is `false` treated as empty and ignored)?
- **B-585-4:** can the backend reset a test outlet's import draft / `pos_managed` so QA can repeat the review? (Apply is irreversible otherwise.)
- **B-585-5:** what does `GET import-draft` return after Discard (404 or a draft with another status)?
- **B-585-6:** a new restaurant (404 path) for M9, or confirmation it is covered by unit tests only.

## 9. Owner decisions still needed
None for the plan. Needed for QA: confirmation that writes on **both** outlets 69 and Mantri are allowed (already given), plus a new restaurant for M9 (optional). No non-owner login needed.

## 10. Handover
"Plan ready (revision 2, 2026-12-26) at `plans/CR-585_IMPLEMENTATION_PLAN.md`. 7 edits across 2 existing files (`constants.js` 1 line, `SettingsPanel.jsx` 3 small edits) + 5 new source files + 3 new test files (≈600-750 lines). Code reality: NONE. Revision 2: the "Owner access required" screen and all role gating are **removed** — one generic error state covers every load failure including 403. Scope: WILL change constants, SettingsPanel and the new CRM files; will NOT touch Restaurant Info / Tax & GST views, the wizard, `restaurantSettings*`, `profileTransform`, customer CRM client, Order Entry, reports, backend. Verification matrix: 28 checks (20 automated, 8 manual). Owner decisions needed: none. Backend questions B-585-3..6 raised. Awaiting Gate 4 GO."
