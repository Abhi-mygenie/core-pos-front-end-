# CR-586 — 3 new settings toggles in General Settings: IMPACT ANALYSIS (Gate 2)

**Role:** PLANNING · **Date:** 2026-12-26 · **Repo:** `xmas-26th-release` @ `92464e99` · **Stage:** Gate 2 only (no plan, no code). Intake: `change_requests/CR-586_SETTINGS_KEYS_TOGGLES_INTAKE_2026-12-26.md`. Evidence: `evidence/CR-585/*_settings_list.json`.

## A. Header

| Check | Result |
|---|---|
| **Code Reality** | **PARTIAL.** `auto_hk_on_rm_checkout` is read only from the **room-status** response (`api/transforms/roomStatusTransform.js` L38, CR-385 M0 G-52), not from settings. `edit_order_confirm_web` and `show_out_of_stock_items`: **0 hits** anywhere in `src/` (re-grepped). No UI to view or set the 3 keys exists. |
| **Backend** | **READY on preprod, verified read-only.** `GET settings-list` returns all 3 in `data.basic` on outlets 69 and 675 (69: `"Yes"`, `"No"`, `false`; 675: `"No"`, `"No"`, `false`). Owner/backend 2026-12-26: `update-settings` is a **partial update** (omitted keys, or an omitted whole `basic`/`advanced`, stay unchanged); `false` / `"No"` / `0` are saved when sent; `auto_hk_on_rm_checkout` `false` = changed manually. |
| **Conflict pre-check** | CR-134 (HOLD, backend pending): tile-vs-wizard field parity; same files (`SettingsPanel`, `ViewEditViews`, `restaurantSettingsService`) but on hold and not started: no edit conflict, but CR-134 would later absorb these 3 keys. CR-568 (merged) added the Order Alerts tile; the tile list now ends at "Test Notifications". No other open item edits the files in scope. |
| **Risk** | **MEDIUM** (agent proposal, matches intake). Writes to the shared `update-settings` endpoint, but with a partial 3-key payload; no money, tax, print or order flow touched. Not R5 hotspot. |
| **Blast radius** | SMALL: 2 new/changed source files + service functions + tests (~70-110 lines). |

## B. Findings from code reading (important)

1. **There are two settings UIs.** (a) `/settings` = `SettingsPage` → `SettingsPanel.jsx` (13 tiles; this is the screen in the owner's screenshot). (b) `/restaurant-settings` = `RestaurantSettingsPage.jsx` (900 lines, onboarding wizard, writes the **full** payload through `restaurantSettingsService.updateSettings` + `restaurantSettingsTransform.toAPI`).
2. **The tile views do not save to the API.** `GeneralSettingsView` (`components/panels/settings/ViewEditViews.jsx` L220-297) edits a local `form`; its `onSave` only stores "Dynamic Tables" in localStorage. Coupons / Loyalty / Customer Wallet / Aggregator Auto KOT / Default Prep Time toggles look editable but are **not persisted** (the file has no call to the settings service). So a new "API toggle" cannot copy that save pattern.
3. **A clean precedent exists:** CR-385 M7 `FrontDeskRulesTab.jsx` + `restaurantSettingsService.getFrontDeskRules` / `updateFrontDeskRules` do exactly what is needed: read `settings-list` `data.basic`, write a **partial** multipart `data={"basic":{…}}`, then re-read to show server truth. Comment there: the shared axios instance defaults to `application/json`, so multipart must be set explicitly (`headers: {'Content-Type':'multipart/form-data'}`).
4. **Why not the wizard:** `toAPI.settingsPayload` (`restaurantSettingsTransform.js` ~L225-262) knows ~60 basic keys but none of the 3 new ones. Adding them there would also be correct (partial update means no wipe), but it widens the change into the 900-line wizard and a full-payload write. Not needed.
5. **Other readers of the same keys:** `profileTransform.js` (login/profile) builds `restaurant.settings` from the profile response; it does not have the 3 keys and does not need them for an additive toggle CR. If a later CR makes the POS act on them, `profileTransform` is where the flags would be added.

## C. Proposed scope (additive only, per owner)

| File | Change |
|---|---|
| `api/services/restaurantSettingsService.js` | + `getCrmSettingsToggles()` (read 3 keys from `settings-list` `data.basic`, normalize "Yes"/"No"/boolean) and `updateCrmSettingsToggles(partial)` (multipart `{basic:{…}}` with only the keys changed) — mirrors the CR-385 M7 pair |
| New `components/panels/settings/SettingsToggles586.jsx` (name by plan) | small view: 3 toggles with hints, own Save, load/error state, re-read after save; `data-testid`s |
| `components/panels/settings/ViewEditViews.jsx` `GeneralSettingsView` **or** `SettingsPanel.jsx` | mount point (see OD-586-1). One import + one JSX line (or 2 lines for a tile). No change to existing fields |
| tests | service (read normalization, partial payload has ONLY the changed keys), component (load, toggle, save, error) |

**WILL NOT touch:** `RestaurantSettingsPage.jsx` (wizard), `restaurantSettingsTransform.js`, `profileTransform.js`, Order Entry, menu display, room checkout, `roomStatusTransform.js`, any existing flow. **No enforcement** of the keys anywhere (owner: "it just sits").

## D. Downstream and edge cases

| Item | Effect |
|---|---|
| Backend payload | Only the keys the owner changed are sent, so the other 2 new keys and every other setting stay as they are (backend confirmed). Safer than the wizard's full write. |
| Existing wizard / other settings saves | Do not send the 3 keys → unchanged (backend confirmed). No wipe. |
| Value formats | Read: `"Yes"/"No"` for two keys, boolean for `auto_hk`; accept true/false/1/0. Write: `"Yes"/"No"` for the two, boolean for `auto_hk` (backend accepts both forms). |
| Room checkout | `auto_hk_on_rm_checkout` changes backend behaviour (housekeeping on checkout) and the CR-385 room-status response already echoes it. Flipping it in this UI therefore has a real backend effect even though the POS code does nothing. Owner should know (OD-586-3). |
| Permissions | Settings routes are open to any logged-in vendor employee (backend brief), same as the rest of settings; the Settings page is already reachable by all roles. No gating added (owner). |
| Caching | `settings-list` is read fresh each time (no cache found for the 3 keys). After save, re-read. |
| Axios | multipart header must be explicit (finding 3). 401 triggers the existing auto-logout interceptor; 403 is not handled globally (not expected here). |
| Reports / print / orders | none |

## E. Risks

| # | Risk | L | Mitigation |
|---|---|---|---|
| R1 | Sending a full object would reset other keys if backend semantics change | Low | send only changed keys (like CR-385 M7); test asserts payload keys |
| R2 | Owner flips `auto_hk_on_rm_checkout` and room checkout behaviour changes at the backend | Med | plain hint under the toggle; owner decides label text |
| R3 | Confusion with the non-saving toggles already on General Settings (finding 2) | Med | separate section with its own Save, or its own tile (OD-586-1); finding S1 below |
| R4 | `application/json` default header breaks multipart | Low | explicit header, copy CR-385 M7 |
| R5 | Same-file overlap with CR-134 later | Low | CR-134 on hold; note in its IA |

## F. Test plan for QA (Gate 5b, later)

1. Open Settings → the new section shows 3 toggles with the server values (outlet 69: Yes / No / off; outlet 675: No / No / off).
2. Toggle one, Save → request body is `data={"basic":{"<key>":…}}` with only that key; success toast; re-read shows the saved value; reload keeps it.
3. Other settings unchanged after save (compare `settings-list` before/after; spot check `multiple_menu`, `e_invoice`, `cancel_note_mandatory`).
4. Error path: backend 4xx/5xx shows an error, form keeps unsaved state.
5. Existing flows unchanged (order edit, menu, room checkout), because nothing reads the keys.
6. Existing General Settings fields unchanged.

## G. Owner questions

| ID | Question | Recommendation |
|---|---|---|
| **OD-586-1** | Where do the toggles live? (a) a new section inside the **General Settings** tile with its own Save; (b) a new tile | **(a)** |
| **OD-586-2** | Labels and hints: "Confirm before saving order edit (web)", "Show out-of-stock items", "Auto housekeeping on room checkout" — OK, or your wording? | use these |
| **OD-586-3** | Note that `auto_hk_on_rm_checkout` does change room checkout at the backend; show a one-line hint? | yes |

## H. Side findings (not registered)
- **S1:** In the `/settings` tiles, the Edit/Save of **Restaurant Info, Tax & GST, Service Charge, Delivery Settings (`ViewEditViews.jsx` L45, L114, L157, L198: `onSave={() => setIsEditing(false)}`) and General Settings (L245: only Dynamic Tables to localStorage)** does **not call the API**. Edits there look saved but are lost (the wizard `/restaurant-settings` is the real writer). Known gap behind CR-134 (tile/wizard parity, on HOLD). Not caused by CR-586; owner decides whether to register it as a bug.

## I. Handover
"Impact Analysis complete for CR-586. Code reality: PARTIAL (`auto_hk` read from room status; other keys none). Backend ready; partial update confirmed. Scope: 1 service pair + 1 small component + 1 mount line + tests (~70-110 lines), SMALL blast radius, MEDIUM risk, no hotspot. Reuse CR-385 M7 pattern. Open: OD-586-1/2/3. Next: owner answers, then Gate 3."

---

## J. OWNER DECISIONS (2026-12-26) — Gate 2 stays COMPLETE, scope updated to **4 toggles**

| ID | Decision |
|---|---|
| **OD-586-1** | **(a)** New section inside the **General Settings** tile with its own Save |
| **OD-586-2** | Labels: **"Confirm before saving an order edit (web)"** (`edit_order_confirm_web`), **"Show out-of-stock items (web)"** (`show_out_of_stock_items`), **"Auto housekeeping on room checkout"** (`auto_hk_on_rm_checkout`), plus a **4th toggle "E invoice"** (`e_invoice`, owner add) |
| **OD-586-3** | **Not needed** — no hint under the housekeeping toggle |

### Impact of adding `e_invoice` (new, found at code read)
- `e_invoice` **already exists** in settings-list `data.basic` (`"No"` on outlets 69 and 675) and is **already read by the POS at login**: `api/transforms/profileTransform.js` L455 → `restaurant.settings.eInvoice` (CR-431). It gates the **e-invoice download link in Orders (Beta)** (`OrderReportBetaPage.jsx` L804-805: `restaurant?.settings?.eInvoice && row.invoice_details?.pdf_url`).
- So this toggle is **not** inert like the other three: switching it ON/OFF changes whether that link shows. The code is unchanged by CR-586; the owner's setting drives it. (Consistent with the owner's "additive" decision: no code change in the existing flow.)
- **The POS keeps the value from login.** After saving E invoice in the new section, `restaurant.settings.eInvoice` does not update until the profile is reloaded (re-login / page reload that refetches the profile). Plan decision: tell the owner with a one-line toast ("applies after next login") **or** refresh the profile after save. Question for Gate 3: OD-586-4 below.
- The wizard (`RestaurantSettingsPage` / `restaurantSettingsTransform.toAPI`) does **not** send `e_invoice` today; unaffected. Partial write of `e_invoice` alone is safe (backend: omitted keys unchanged).
- `e_invoice` read format: backend may return `"Yes"/"No"` or boolean (profileTransform accepts both). Write `"Yes"/"No"`.

### Updated scope
4 toggles in one new section; service pair reads/writes 4 keys; payload contains **only changed keys**. Size unchanged (~80-120 lines). Risk MEDIUM (was MEDIUM; e_invoice adds an indirect effect on one existing link). Test plan add: with E invoice ON, Orders (Beta) shows the download link for orders that have `invoice_details.pdf_url` (after profile reload), OFF hides it; other 3 toggles unchanged.

### New question
| ID | Question | Recommendation |
|---|---|---|
| **OD-586-4** | After saving, should the POS refresh the profile so E invoice applies at once, or show "applies after next login"? | Toast "applies after next login" (smaller change, no profile refresh code) |

OD-586-2 wording note: the labels end "(web)" for the two order-related keys exactly as the owner wrote; "Show out-of-stock items (web)".

### K. OD-586-4 answered (2026-12-26): **E invoice takes effect after the next login.** Show a one-line toast ("applies after next login"); no profile refresh code. All CR-586 owner questions closed. Gate 2 stays COMPLETE.

---

## M. RE-VERIFICATION (2026-12-26, after all owner decisions) — result: **Gate 2 stands, no re-write needed**

| Check | Result |
|---|---|
| Code reality at HEAD (`ee88d23d`, memory-only commits since the analysis) | **Unchanged.** `crm-profile` / `import-draft` / `pos_managed` / `edit_order_confirm_web` / `show_out_of_stock_items`: 0 hits in `src/`; `auto_hk_on_rm_checkout` only in `roomStatusTransform.js` L38; `SettingsPanel.jsx` tile list unchanged (13 tiles). Frontend tree clean (only the untracked `.env`). |
| Backend (read-only GET, outlets 69 and 675) | `crm-profile`, `import-draft`, `settings-list` all **200**. Draft fields **identical** to the 2026-12-26 first probe on both outlets (`pending_review`, `pos_managed:false`; 69 `not_synced`, 675 `pending`). The 4 keys unchanged: 69 `Yes / No / false / No`, 675 `No / No / false / No` (edit_order_confirm_web, show_out_of_stock_items, auto_hk_on_rm_checkout, e_invoice). |
| Owner decisions folded in | Sections J-L (CR-585: K, L; CR-586: J, K). The decision tables there supersede earlier recommendations. |
| New conflicts | None. |

**Gate 2 status: COMPLETE for CR-585 and CR-586. Next: Gate 3 (Implementation Plan), only when the owner asks.** No code changed.
