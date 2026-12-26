# Implementation Plan — CR-586
## General Settings: 4 server toggles (edit order confirm, out-of-stock, auto housekeeping, E invoice)

**Date:** 2026-12-26 · **Planning agent:** ALPHA v0.7 Role 2, stage = Gate 3 (Implementation Plan). **No code written.**
**Status:** PLAN READY, **awaiting Gate 4 GO** · **Risk:** MEDIUM · **Priority:** P3 · **Sprint:** `dec_sprint` (owner: in xmas release set) · **Client:** ALL · **Assignee:** Abhishek
**Inputs:** `impact/CR-586_IMPACT_ANALYSIS.md` (Gate 2 complete, sections J-K + M re-verification), intake `change_requests/CR-586_SETTINGS_KEYS_TOGGLES_INTAKE_2026-12-26.md`, evidence `evidence/CR-585/*_settings_list.json`.

---

## 0. Plan-freshness check
HEAD frontend tree unchanged since the Impact Analysis (re-verified 2026-12-26: 0 hits for `edit_order_confirm_web` / `show_out_of_stock_items`; `auto_hk_on_rm_checkout` only in `roomStatusTransform.js` L38). Anchors below were re-read today:
`restaurantSettingsService.js` 72 lines, last export `updateFrontDeskRules` ends at L71-72; `ViewEditViews.jsx` `GeneralSettingsView` L220-297, closing `</div>` of the component at L295; `shared.jsx` exports `ToggleSwitch` (accepts `testId`, `disabled`), `SectionTitle`. **Implementation Step 0 must re-verify these before editing.**

## 1. Decisions this plan implements (frozen)

| Decision | Rule |
|---|---|
| OD-586-1 (a) | New section **inside the General Settings tile**, own Save button; existing General Settings fields and Edit bar untouched |
| OD-586-2 | Labels exactly: **"Confirm before saving an order edit (web)"**, **"Show out-of-stock items (web)"**, **"Auto housekeeping on room checkout"**, **"E invoice"** |
| OD-586-3 | **No hint** under the housekeeping toggle |
| OD-586-4 | After saving E invoice show a one-line toast **"E invoice applies after your next login"**. No profile refresh code |
| Owner "additive" | Nothing in the POS reads or acts on the 3 new keys. No change to Order Entry, order edit, menu, room checkout. (`e_invoice` is already read at login by `profileTransform.js` L455 and gates the Orders (Beta) link; that code is not edited) |
| Backend | `update-settings` is a **partial update**: only keys sent change; omitted keys / omitted `advanced` stay. Value formats: Yes/No for 3 keys, boolean for `auto_hk_on_rm_checkout` (backend also accepts true/false/1/0) |

## 2. Scope lock

**Files WILL change**
1. `frontend/src/api/services/restaurantSettingsService.js` (append 2 functions + 1 helper; no existing line edited)
2. **NEW** `frontend/src/components/panels/settings/GeneralApiToggles.jsx` (~90 lines)
3. `frontend/src/components/panels/settings/ViewEditViews.jsx` (1 import line + 1 JSX line inside `GeneralSettingsView`)
4. **NEW** `frontend/src/__tests__/api/services/restaurantSettingsToggles.cr586.test.js`
5. **NEW** `frontend/src/__tests__/components/GeneralApiToggles.cr586.test.jsx`
6. Docs/registry on completion (section 6)

**Files will NOT touch:** `RestaurantSettingsPage.jsx`, `restaurantSettingsTransform.js`, `profileTransform.js`, `roomStatusTransform.js`, `SettingsPanel.jsx`, `shared.jsx`, `api/constants.js` (endpoints already exist), `OrderReportBetaPage.jsx`, Order Entry, any menu / room / print / report code, backend, the existing General Settings fields (Dynamic Tables, Coupons, Loyalty…).

## 3. Exact edits

Marker `// CR-586` on every new/edited block.

### E1 — `restaurantSettingsService.js`: append after L72 (end of file)

```js
// CR-586 — General Settings server toggles (partial write, same pattern as CR-385 M7 Front Desk rules)
const isOn = (v) => v === true || v === 1 || ['yes', 'true', '1'].includes(String(v).toLowerCase());

// Returns null for a key the server did not send (older backend) so the UI can disable it.
export const getGeneralApiToggles = async () => {
  const basic = (await api.get(API_ENDPOINTS.RESTAURANT_SETTINGS_LIST)).data?.data?.basic ?? {};
  const read = (k) => (basic[k] === undefined ? null : isOn(basic[k]));
  return {
    editOrderConfirmWeb: read('edit_order_confirm_web'),
    showOutOfStockItems: read('show_out_of_stock_items'),
    autoHkOnRmCheckout:  read('auto_hk_on_rm_checkout'),
    eInvoice:            read('e_invoice'),
  };
};

const TOGGLE_WRITE = {
  editOrderConfirmWeb: ['edit_order_confirm_web', (b) => (b ? 'Yes' : 'No')],
  showOutOfStockItems: ['show_out_of_stock_items', (b) => (b ? 'Yes' : 'No')],
  autoHkOnRmCheckout:  ['auto_hk_on_rm_checkout', (b) => Boolean(b)],
  eInvoice:            ['e_invoice', (b) => (b ? 'Yes' : 'No')],
};

// `changed` = only the toggles the owner flipped, e.g. { eInvoice: true }
export const updateGeneralApiToggles = async (changed) => {
  const basic = {};
  Object.entries(changed).forEach(([k, v]) => { if (TOGGLE_WRITE[k]) basic[TOGGLE_WRITE[k][0]] = TOGGLE_WRITE[k][1](v); });
  if (!Object.keys(basic).length) return null;
  const formData = new FormData();
  formData.append('data', JSON.stringify({ basic }));
  const response = await api.post(API_ENDPOINTS.RESTAURANT_SETTINGS_UPDATE, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return response.data;
};
```
Verify: unit test (section 5, T1-T6). Rule: **the payload never contains a key the owner did not change** (R1 of the IA).

### E2 — NEW `components/panels/settings/GeneralApiToggles.jsx`

Behaviour (≈90 lines, uses existing `ToggleSwitch`, `SectionTitle` from `./shared`, `toast` from `sonner` like `FrontDeskRulesTab.jsx`, `Loader2` from lucide):
- Heading `SectionTitle title="Order, Room & Invoice Settings"` + one muted line "These settings are saved to the server when you press Save." (heading wording is the planner's choice; owner can rename at Gate 4).
- State: `saved` (server truth), `form` (edits), `loading`, `saving`, `error`. `load()` = `getGeneralApiToggles()` → set both; on error show message + "Retry" button (`data-testid="general-api-toggles-retry"`).
- 4 `ToggleSwitch` rows with the exact labels; `testId` = `toggle-edit-order-confirm-web`, `toggle-show-out-of-stock-items`, `toggle-auto-hk-on-rm-checkout`, `toggle-e-invoice`. A toggle whose value is `null` (key missing on server) is rendered `disabled` with the muted text "Not available on this server".
- `dirty` = keys where `form[k] !== saved[k]` (ignoring nulls). Buttons: **Save** (`data-testid="general-api-toggles-save"`, disabled unless dirty or while saving) and **Reset** (`general-api-toggles-reset`, restores `saved`).
- Save: `updateGeneralApiToggles(onlyChanged)` → `await load()` (re-read server truth, same as FrontDeskRulesTab) → `toast.success('Settings saved')`; if `eInvoice` was in the changed set also `toast.info('E invoice applies after your next login')`. On failure `toast.error(e?.response?.data?.message ?? 'Could not save settings')`, form keeps the unsaved state.
- No other side effects: **does not** call `refreshProfile`, `setRestaurant`, or touch `useRestaurant` / `useSettings` (OD-586-4).

### E3 — `ViewEditViews.jsx`
- Add after L8 (`} from "./shared";`): `import GeneralApiToggles from "./GeneralApiToggles"; // CR-586`
- In `GeneralSettingsView` insert **after L294** (the line `)}` that closes the `isEditing ? … : …` block of the "General" section, immediately before the final `</div>` at L295): 
  `{/* CR-586 */}<GeneralApiToggles />`
- The component renders independently of the view's own `isEditing` / EditBar. No other line in the file changes.

### Not edited (explicit)
`profileTransform.js` L455 stays; `OrderReportBetaPage.jsx` L804-805 stays; so E invoice only affects the existing link after the next login, as decided.

## 4. Execution sequence (Implementation agent)
1. Step 0 entry verification (section 0 anchors; run `grep` for the 3 keys = 0 hits).
2. E1 service → write T1-T6 tests → run (`cd frontend && CI=true yarn test restaurantSettingsToggles.cr586 --watchAll=false`).
3. E2 component → write T7-T13 tests → run.
4. E3 mount line → run both new test files + `ViewEditViews`-adjacent existing tests (`yarn test src/__tests__/components` smoke) → webpack compiles, no lint errors.
5. Browser self-check on preprod (Mantri, test outlet): open Settings → General Settings → 4 toggles show the server values.
6. Registry checklist (section 6), handover.

## 5. Verification Matrix

| # | Edit | Check | How | Auto? |
|---|---|---|---|:---:|
| T1 | E1 | `getGeneralApiToggles` maps `"Yes"/"No"/true/false/1/0` to booleans for 4 keys | jest (mock `api.get`) | YES |
| T2 | E1 | Key absent in `data.basic` → value `null` | jest | YES |
| T3 | E1 | `updateGeneralApiToggles({ eInvoice: true })` → `FormData` `data` = `{"basic":{"e_invoice":"Yes"}}` **only that key** | jest (parse `formData.get('data')`) | YES |
| T4 | E1 | `{ autoHkOnRmCheckout: false }` sends boolean `false` (not "No"); the Yes/No keys send "Yes"/"No" | jest | YES |
| T5 | E1 | Posts to `RESTAURANT_SETTINGS_UPDATE` with header `Content-Type: multipart/form-data` | jest | YES |
| T6 | E1 | Empty change set → no request, returns `null` | jest | YES |
| T7 | E2 | Renders exact 4 labels with server values | RTL | YES |
| T8 | E2 | Save disabled until a toggle changes; Reset restores | RTL | YES |
| T9 | E2 | Toggle one + Save → service called with only that key; then re-reads; success toast | RTL | YES |
| T10 | E2 | Flipping E invoice shows the "applies after your next login" toast; flipping another key does not | RTL | YES |
| T11 | E2 | Server error on save → error toast, form keeps edits, Save still enabled | RTL | YES |
| T12 | E2 | Load error → message + Retry | RTL | YES |
| T13 | E2 | Missing key (null) → toggle disabled + "Not available on this server" | RTL | YES |
| M1 | E3 | General Settings tile shows the existing section unchanged + new section below | browser (preprod) | NO |
| M2 | all | **Write test on Mantri (675, test outlet):** flip each of the 4 toggles one at a time, Save, reload page → server value persisted; request body contains only that key (Network tab) | browser | NO |
| M3 | all | After each write: `GET settings-list` for the **other 3 keys and `multiple_menu`, `e_invoice`, `cancel_note_mandatory`** unchanged (partial update) | curl read-only | NO |
| M4 | E invoice | Flip E invoice ON for Mantri, **log out / in**, open Orders (Beta): download link appears for an order with `invoice_details.pdf_url`; before re-login it does not | browser | NO |
| M5 | regression | Existing General Settings Edit / Save, Dynamic Tables, other tiles, order entry, room checkout unchanged | browser smoke | NO |
| M6 | cleanup | **Restore Mantri values** to `No / No / false / No` (and 69 if touched: `Yes / No / false / No`) | curl read + UI | NO |

Counts: **13 automated, 6 manual.**

## 6. Post-code Registry Checklist
```
- [ ] registry.json: CR-586 -> status IMPLEMENTED, gate GATE_5A_IMPLEMENTED, sprint_key dec_sprint, files [6 files above]
- [ ] CR_REGISTRY.md: CR-586 row -> IMPLEMENTED
- [ ] FILE_OWNERSHIP.md: add restaurantSettingsService.js, GeneralApiToggles.jsx, ViewEditViews.jsx, 2 test files (CR-586, date)
- [ ] // CR-586 marker in every edited/new source file
- [ ] CONTROL_DASHBOARD.md + handover file
```

## 7. Risk register

| # | Risk | L | Mitigation |
|---|---|---|---|
| R1 | A save resets other settings | Low | send only changed keys; T3; M3 after-write read; backend confirms partial update |
| R2 | Production backend lacks the 3 new keys | Med | `null` → toggle disabled "Not available on this server" (T13); owner confirms production deploy |
| R3 | Confusion with the old non-saving General Settings Edit bar (IA finding S1) | Med | separate heading and own Save; owner informed (S1 stays unregistered unless owner asks) |
| R4 | `application/json` default header breaks multipart | Low | explicit multipart header (T5) |
| R5 | E invoice looks "not working" until re-login | Med | toast text (OD-586-4) |
| R6 | `auto_hk_on_rm_checkout` changes backend room checkout | Low | owner knows; QA writes only on test outlet and restores values (M6) |
| R7 | Hot file `ViewEditViews.jsx` shared with other tiles | Low | 2-line change; M5 smoke |

## 8. Owner decisions still needed
None for the plan. Optional at Gate 4: rename the section heading "Order, Room & Invoice Settings".

## 9. Handover
"Plan ready at `plans/CR-586_IMPLEMENTATION_PLAN.md`. 3 edits across 3 existing files + 2 new test files + 1 new component (≈80-120 lines). Code reality: PARTIAL (only `auto_hk_on_rm_checkout` is read, in room status). Scope: WILL change `restaurantSettingsService.js`, new `GeneralApiToggles.jsx`, `ViewEditViews.jsx` (2 lines) + tests; will NOT touch wizard, transforms, `profileTransform`, order/menu/room/print code. Verification matrix: 19 checks (13 automated, 6 manual). Owner decisions needed: none. Awaiting Gate 4 GO."
