# CR-585 — CRM profile (owner) + 3 new restaurant-settings keys: INTAKE

**Role:** INTAKE (AGENT_PROMPT_ALPHA v0.7, role 1) · **Date:** 2026-12-26 · **Status:** GATE_1_INTAKE · **No code changed.**
**Source:** OWNER-REPORTED (backend brief "CRM profile and settings keys (frontend brief)", pasted by owner) · **Confidence:** CONFIRMED (backend reachable on preprod, read-only probes below).

## 0. Header

| Field | Value |
|---|---|
| ID / type | **CR-585** / CR (feature) |
| Title | Owner CRM profile import/review/edit page (SQL is master) + 3 new restaurant-settings keys (`edit_order_confirm_web`, `show_out_of_stock_items`, `auto_hk_on_rm_checkout`) |
| Severity (agent, owner to confirm) | **P2** (new feature, backend done; no money path). Owner may raise to P1 if it must ship in the xmas release |
| **Risk** | **HIGH** — owner-only permission rules, legal/tax identity data (GSTIN, PAN, FSSAI), bill-display settings, and a write to the shared settings payload used by every outlet. Not CRITICAL (no money, tax maths or print code is changed by this CR). FAST LANE: **NOT eligible** |
| Client / assignee | **ALL** / **Abhishek** (frontend work, backend not blocking) |
| Sprint | proposed `dec_sprint` follow-up (owner decides if it is in the xmas release) |
| Duplicate check | **RELATED** (not duplicate): CR-483/CR-489/CR-493 (settings keys pattern), CR-385 (reads `auto_hk_on_rm_checkout` from room status), CR-527a (CRM calls). No existing CR for a CRM profile page |
| Code reality | **NONE** for the CRM profile (grep `crm-profile`, `import-draft`, `pos_managed` = 0 hits). **PARTIAL** for the keys: `auto_hk_on_rm_checkout` already read from the room-status response (`roomStatusTransform.js` L38, CR-385); `edit_order_confirm_web` and `show_out_of_stock_items` = 0 hits |
| Blast radius | **MEDIUM-LARGE**: ~6-9 files (new panel + service + transform, `SettingsPanel.jsx` tile list, General Settings view, `restaurantSettingsTransform.js`, `profileTransform.js`, constants, tests). R5 hotspots: none directly. `RestaurantSettingsPage.jsx` is 900 lines (CR-352 history) |

## 1. Scope (from the backend brief)

### Part A — CRM profile (owner only, base `/api/v2/vendoremployee/crm-profile`)
Owner token only (non-owner → 403 "Restaurant owner access is required."; missing token 401). Restaurant id comes from the token (never sent). Frontend never calls `POST /api/v2/pos/crm-profiles/import-drafts` (one-time backend load).

| Call | Use |
|---|---|
| `GET /` | `{ profile, sync, pos_managed, pos_managed_at }`; profile keys: `pos_id`, `restaurant_id`, `restaurant_name`, `email`, `phone`, `legal_name`, `gstin`, `pan`, `vat_number`, `fssai_license`, `address_line1/2`, `city`, `state`, `pincode`, `pos_name`, `einvoice_link`, `instagram_link`, `google_review_link`, `feedback_link`, `bill_settings{…}` |
| `PUT /` | partial JSON (empty/null ignored), returns `{ saved, ignored_fields, profile, sync }`; 415 not JSON, 422 field errors, 503 CRM sync disabled. SQL saved at once, CRM pushed after the response |
| `POST /sync` | manual retry → `{ sync }` (503 if not ready) |
| `GET /import-draft` | review payload per field: `same / crm_only / sql_only / conflict / invalid` (+ `reason`); 404 = no draft (new restaurant) |
| `POST /import-draft/apply` | `{ decisions: { "<field>": "sql"|"crm" } }`; 422 for crm on invalid/empty, duplicate phone 422, 409 not awaiting review → sets `pos_managed: true` |
| `POST /import-draft/fetch` | owner re-fetch (`{ "refresh": true }` if a draft is pending); outcomes `draft_created / draft_refreshed / auto_applied (no_crm_profile | no_differences)`; 502 CRM down |
| `DELETE /import-draft` | discard pending draft (does not set `pos_managed`); 409 if none |

Page flow: `GET crm-profile` → `pos_managed` true → profile editor; false → `GET import-draft` → 200 pending_review → review page; 404 → `POST import-draft/fetch` → editor or review; apply → editor. Show `sync.status` warning + Retry when `pending / blocked / unknown`. Validation (server): GSTIN/PAN formats, FSSAI 14 digits, pincode 6 digits (not starting 0), colors `#RRGGBB`, `date_format` one of 4, bill booleans JSON true/false. SSO emails `@mygenie.online` are hidden. `bill_logo_url` is NOT part of this (logo stays on the existing settings upload).

### Part B — 3 new keys on the existing settings API
`GET settings-list` / `POST update-settings` (existing endpoints, any logged-in employee), in `data.basic`:

| Key | Type | Default | Note |
|---|---|---|---|
| `edit_order_confirm_web` | "Yes"/"No" | "No" | update also accepts true/false/1/0 |
| `show_out_of_stock_items` | "Yes"/"No" | "No" | |
| `auto_hk_on_rm_checkout` | boolean | true | housekeeping on room checkout |

## 2. Evidence — R11 read-only probes on preprod (2026-12-26, GET only, no writes)

Evidence files: `evidence/CR-585/{r69,r675}_{crm_profile,import_draft,settings_list}.json`. Both owner logins gave HTTP 200 on all three calls.

| Check | Result |
|---|---|
| `GET crm-profile` outlet 69 "The Goan Kitchen" | 200, `pos_managed:false`, `sync: not_synced`, profile keys `pos_id, restaurant_id, restaurant_name, phone, address_line1, pos_name, bill_settings` |
| `GET import-draft` outlet 69 | 200 `pending_review`, 20 fields: `crm_only` ×17 (email, gstin, state, 14 `bill_settings.*`), `conflict` ×2 (address_line1 "…Down St" vs "…Down St1", pos_name "MyGenie" vs "mygenie"), `sql_only` ×1 (phone), `same` ×1 |
| `GET crm-profile` + draft outlet 675 "Mantri" | 200, `pos_managed:false`, `sync: pending`; draft has a **conflict** only by case (`Mantri` vs `mantri`), an **invalid** GSTIN (`ABDC` vs `abdc` → "Invalid value for gstin."), `crm_only` email and `vat_number`, `sql_only` `bill_settings.footer_message` |
| `GET settings-list` | The 3 keys are present in `data.basic` on both outlets: r69 `edit_order_confirm_web "Yes"`, `show_out_of_stock_items "No"`, `auto_hk_on_rm_checkout false`; r675 `"No"`, `"No"`, `false`. **Brief says default `true` for auto_hk; both real outlets return `false`.** |
| Frontend code | `GET`/`PUT crm-profile`, `import-draft`, `pos_managed`: 0 hits. `restaurantSettingsTransform.js` (`fromAPI`/`toAPI` ~L24-110 / L225-262) does not know `edit_order_confirm_web` or `show_out_of_stock_items` |

Backend is therefore **ready on preprod** (no backend blocker for the CRM profile calls). Not tested (writes): PUT, apply, fetch, discard, update-settings.

## 3. Where it would live (screenshot: `pos.mygenie.online/settings`, 13 tiles)

`SettingsPanel.jsx` L21-33 lists the tiles (Restaurant Info, Operating Hours, Tax & GST, Payment Methods, Discount Types, Printers, Cancellation Reasons, Table Management, Delivery Settings, General Settings, Service Charge, Order Alerts, Test Notifications). Natural fit: a new **"CRM Profile"** tile (owner only) or a section under **Restaurant Info**; the 3 toggles under **General Settings**. Owner to choose.

## 4. Findings the owner must decide (not guessed — rule R3)

1. **Two places edit the same business data.** Existing Restaurant Info / Tax & GST screens (SQL settings `name`, `address`, `fssai`, `phone_number_on_bill`, `gst.code`, `vat.code`) vs the new CRM profile (`restaurant_name`, `address_line1`, `fssai_license`, `phone`, `gstin`, `vat_number`). Is the CRM profile the new source for these fields, a separate page, or should the old fields become read-only / point to it? (Risk of two screens showing different GSTIN.)
2. **What do the two behaviour keys do in the POS app?** `edit_order_confirm_web` (confirm before saving an order edit on web?) and `show_out_of_stock_items` (show sold-out items greyed instead of hiding?). Only a toggle in General Settings (store the value), or also enforce the behaviour in Order Entry (R5 hotspot)? `auto_hk_on_rm_checkout` is already read from room status; is a Settings toggle enough?
3. **Owner-only gating:** show the CRM tile only for the Owner role, and what for other roles (hidden or message)? The login response gives `role_names` ("Owner").
4. **Release:** in the xmas release, or a follow-up? (Current release set: CR-576, BUG-768, CR-584, BUG-767.)
5. **Split:** keep one CR with Parts A and B (recommended for tracking) or register Part B (3 toggles, small) as its own CR so it can ship alone.
6. **Review page defaults:** default to SQL for every field (brief suggests) and disable CRM for `invalid` and `sql_only`: confirm.

## 5. Backend questions (to raise, no frontend work until answered)

- **B-585-1 (data-safety, important):** does `update-settings` leave omitted keys unchanged? The POS save today never sends the 3 new keys; outlet 69 has `edit_order_confirm_web: "Yes"`. If a save without the key resets it to the default, existing POS saves would silently wipe the setting.
- **B-585-2:** `auto_hk_on_rm_checkout` default is documented `true` but both outlets return `false`: which is right?
- **B-585-3:** what exactly do `edit_order_confirm_web` and `show_out_of_stock_items` change on the backend (does any API already hide/flag items)?
- **B-585-4:** does the CRM `GET crm-profile` return the same data to non-owner employees (expected 403) and which role names count as "owner" (franchise/admin login)?

## 6. Evidence block (registry format)
- Screenshot: owner Settings screen (13 tiles) · Steps: n/a (new feature) · Curl: 6 GET probes saved under `evidence/CR-585/` · Source: OWNER-REPORTED · Confidence: CONFIRMED (backend reachable).

## 7. Handover

Intake complete: CR-585 · Classification: CR, Severity P2 (proposed), Risk HIGH · Duplicate check: RELATED (settings keys CR-483/489/493, CR-385; no duplicate) · Evidence: captured (6 probes + brief) · Blast radius: MEDIUM-LARGE (no R5 hotspot) · Docs: this file, `registry.json`, `CR_REGISTRY.md`, `CONTROL_DASHBOARD.md`, `evidence/CR-585/` · Next: owner answers section 4 (esp. 1, 2, 4), backend answers B-585-1/2, then **Planning Gate 2**.

## 8. OWNER DECISIONS RECORDED (2026-12-26)

| # | Question (section 4) | Owner answer | Meaning for scope |
|---|---|---|---|
| 1 | CRM profile vs existing Restaurant Info / Tax & GST fields | **"Yes, separate"** | CRM Profile is its **own separate page/tile**. Existing Restaurant Info and Tax & GST screens stay exactly as they are (no read-only, no redirect). Two sources can show different GSTIN etc.: accepted by the owner; backend keeps CRM in sync from SQL after saves |
| 2 | What the 2 behaviour keys do in POS | **"Additive: it doesn't change anything in any existing flow, it just sits; it changes the CRM settings. Main motive: centralized settings"** | CR-585 is **additive only**: a settings surface that reads/writes the new CRM profile and the 3 keys. **No change** to Order Entry, order edit, menu/out-of-stock display, room checkout or any existing flow. The 3 keys are shown/saved as toggles only (General Settings); the POS does not enforce them in this CR |

**Effect on risk and scope:** no R5 hotspot, no change to existing screens' behaviour; blast radius MEDIUM (new panel + service + transform, one new Settings tile, 3 toggles + `restaurantSettingsTransform.js` mapping). Risk stays HIGH only because of owner-only permissions, legal/tax identity data and the shared settings payload (see B-585-1). Part B is cleanly separable.

**Still open (owner):** (3) owner-only tile gating for non-owner roles (recommend: hidden); (4) in the xmas release or follow-up; (5) one CR or split Part B; (6) review defaults SQL, CRM disabled for `invalid` / `sql_only` (recommend yes). **Backend:** B-585-1 (omitted keys on `update-settings`), B-585-2 (auto_hk default). Status: GATE_1_INTAKE (no gate advanced). No code changed.

## 9. OWNER DECISIONS ROUND 2 (2026-12-26) — scope split

| # | Question | Owner answer | Effect |
|---|---|---|---|
| 3 | CRM tile for non-owners | **Visible to everyone for now** | Tile shows for all roles. Backend returns 403 "Restaurant owner access is required." for non-owners, so the page must show a clear "Owner access required" message instead of an error. To be tightened later |
| 5 | Split the 3 toggles | **Yes, own CR (cleaner)** | Part B moved to **CR-586** (`change_requests/CR-586_SETTINGS_KEYS_TOGGLES_INTAKE_2026-12-26.md`). **CR-585 = Part A only (CRM profile page).** |
| B-585-2 | Why `auto_hk_on_rm_checkout` is `false` on both outlets although the default is `true` | **Changed manually** | Closed: not a backend defect |
| B-585-1 | Do omitted settings stay unchanged on `update-settings`? | **Backend: YES** (brief v2: "POST update-settings is a partial update; omitted keys, or an omitted whole `basic` / `advanced` object, stay unchanged; sending `false`/`"No"`/`0` saves") | Closed: existing POS saves that do not send the 3 keys do NOT wipe them. Also confirmed: PUT crm-profile omitted fields unchanged; apply decisions not listed keep SQL |
| 4 | Release timing / 6 review defaults | answered in chat (explanation); owner decision pending | see CR_REGISTRY / chat; Gate 1 stays |

CR-585 remains GATE_1_INTAKE. No code changed.
