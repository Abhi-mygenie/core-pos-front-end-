# CR-586 — Three new restaurant-settings toggles in General Settings: INTAKE

**Role:** INTAKE · **Date:** 2026-12-26 · **Status:** GATE_1_INTAKE · **No code changed.** Split out of CR-585 by the owner ("own CR, more clean").
**Source:** OWNER-REPORTED (backend brief) · **Confidence:** CONFIRMED (read-only probes: `evidence/CR-585/*_settings_list.json`).

| Field | Value |
|---|---|
| Severity / Risk | **P3 / MEDIUM** (agent). Additive toggles; touches the shared settings payload (transform + General Settings screen). Not eligible for Fast Lane (settings payload) unless the owner approves |
| Client / assignee | ALL / Abhishek · sprint proposed `dec_sprint` follow-up |
| Duplicate check | RELATED to CR-483 / CR-489 / CR-493 (same pattern), CR-385 (`auto_hk_on_rm_checkout` already read from room status); not a duplicate |
| Code reality | **PARTIAL**: `auto_hk_on_rm_checkout` read in `roomStatusTransform.js` L38 (different endpoint). `edit_order_confirm_web`, `show_out_of_stock_items`: 0 hits. `restaurantSettingsTransform.js` `fromAPI` (~L24-110) and `toAPI` (~L225-262) do not know them |
| Blast radius | SMALL (2-4 files: `restaurantSettingsTransform.js`, `profileTransform.js` if read at login, the General Settings view, tests). No R5 hotspot |

## Scope
`GET /api/v2/vendoremployee/restaurant-settings/settings-list` and `POST .../update-settings` (existing, any logged-in employee), `data.basic`:

| Key | Type | Default | Notes |
|---|---|---|---|
| `edit_order_confirm_web` | "Yes"/"No" | "No" | update also accepts true/false/1/0 |
| `show_out_of_stock_items` | "Yes"/"No" | "No" | same normalization |
| `auto_hk_on_rm_checkout` | boolean | true | housekeeping on room checkout (outlets 69 and 675 return `false` because it was changed manually, owner 2026-12-26) |

**Owner decision (2026-12-26): additive only.** Toggles are shown and saved in General Settings. **No enforcement in any existing flow** (Order Entry, order edit, menu out-of-stock display, room checkout). Backend confirmed: `update-settings` is a **partial update**, omitted keys stay unchanged (existing POS saves do not wipe these keys).

## Open
- Where in General Settings the 3 toggles sit and their labels (owner, at Gate 2/mockup).
- Release: follow-up or xmas release (owner).
- Whether the POS should later act on the keys (separate CR if yes).

Next: PLANNING Gate 2 when the owner asks.
