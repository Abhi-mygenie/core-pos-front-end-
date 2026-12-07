# INV — Inventory Audit Page (Ingredient Reconciliation) — Brainstorm + Backend Brief
**Date:** 2026-12-07 · **Role:** INVESTIGATION (no code) · **Status:** Pre-intake brainstorm → needs owner decisions → INTAKE (new CR id)
**Source:** Owner request + 4 UAT screenshots (pos-uat.mygenie.online: Item Consumption, Ingredient Movement, Purchase Report, Stock Audit)

---

## 1. Summary
- **Problem:** Inventory truth is split across 5 separate screens (Item Consumption · Ingredient Movement · Purchase Report · Wastage Report · Stock Audit). None answers "for ingredient X, where did every gram go, and does it add up?". There is no per-ingredient **stock ledger / reconciliation** view, and no way to **re-simulate consumption with a corrected recipe**.
- **Classification:** BACKEND_ASK (primary) + FE_NEW_PAGE. FE alone cannot build this correctly — no FE endpoint returns a per-ingredient movement ledger (grep: 0 hits for stock log / history / ledger in `src/api`).
- **Confidence:** HIGH on the gap (code traced). MEDIUM on backend data availability (not probed — need backend to confirm what is persisted per deduction).
- Steps used: 6/10.

## 2. What exists today (code-traced)
| Screen | Endpoint | Gives | Missing for audit |
|---|---|---|---|
| Item Consumption (CR-472) | `POST /report/item-consumption-report` | per **menu item**: punched / cancelled / returned / consumed / inv-loss + ingredient arrays | ingredient-centric view, purchases, transfers, audit |
| Daily Consumption (CR-078) | `POST /report/daily-consumption-report` | per ingredient `opening_stock`, `total_consumed`, `closing_stock` | no breakdown of *what* consumed/added it |
| Ingredient Movement (CR-477) | `POST /inventory-transfer/ingredient-movement-report` | central-store received / dispatched | not tied to closing stock |
| Purchase Report | purchase endpoints | PO lines, vendor, qty, price | not tied to closing stock |
| Wastage Report (CR-153) | `POST /inventory/wastage-report` | manual + audit wastage | — |
| Stock Audit (CR-072/BUG-459) | `POST /inventory/add-stock/{id}` with `quantity:0, physical_qty` | sets physical count, response `wastage{type,difference,unit}` | **no audit history / session**, no variance report after save |

## 3. Evidence found in owner screenshots (UAT, 2026-12-01 → 07) — "single glance" would have caught this
Recipe for **mko** (inferred from returned row = 1 plate): **m1 100 gm + m2 200 ml**.

| m1 (gm) | Value | Source |
|---|---|---|
| Purchased | +1000 | Purchase Report #17238 |
| Punched 3 × 100 | −300 | Item Consumption |
| Returned to inv (1) | +100 | Item Consumption |
| **Expected closing** | **800** | — |
| System qty | 800 (0.8 kg) | Stock Audit ✅ ties |
| Physical (being entered) | 0 | Stock Audit → **variance −800 gm** |

**Finding F1 — ingredient breakdown doesn't balance (Item Consumption):** INV LOSS = 1 plate, but **Wastage Ingredients panel is empty**, and Consumed Ingredients shows m1 100 / m2 200 (= 1 plate). Item-level says 2 plates consumed from inventory (1 sold + 1 lost). So 100 gm m1 / 200 ml m2 of the cancelled-not-returned plate is **unaccounted in the ingredient panels** (stock itself is correctly −200 net). → Backend should list the inv-loss plate's ingredients under `wastage_ingredients` (or FE label "Consumed" is ambiguous). **Needs backend confirm (OQ-AUD-05).**

**Finding F2 — Purchase Report unit price shows ₹0 while line total ₹1 / ₹2** (₹1 / 1000 gm = ₹0.001 rounds to 0). Cosmetic precision issue; valuation in audit page must use ≥3–4 decimals per base unit.

**Finding F3 — Stock-Update purchases show vendor "system"** and don't appear in Ingredient Movement (correct — that's transfers only). Audit page must show all 3 inflow types separately: Purchase / Transfer-in / Manual stock update (CR-519 "update stock without recording purchase").

## 4. Proposed page — "Inventory Audit" (Reports module + Inventory tab bar)
### 4.1 Core formula (per ingredient, per period, in **base unit**)
```
Opening
 + Purchases (PO)            + Transfers IN (central store)   + Manual stock-in
 + Cancel-returns (back to inv)
 − Sales consumption (recipe × sold qty, incl. addons & sub-recipe explode)
 − Cancel wastage (cancelled, not returned)
 − Manual wastage            − Transfers OUT                  − Sub-recipe production usage
 ± Audit adjustments (physical count corrections)
 = Expected closing   vs   System closing   → LEDGER GAP (must be 0; ≠0 = data bug)
Physical count (last audit) − System closing → VARIANCE (theft / wrong recipe / unrecorded wastage)
```
### 4.2 Layout (single glance)
1. **KPI strip:** Opening value · Inflow value · Consumption value · Wastage value · Audit variance value (₹ + %) · # ingredients with Ledger Gap ≠ 0 (red) · # with variance > threshold (amber).
2. **Reconciliation table** (one row/ingredient): Opening | Purchase | Transfer In | Stock-in | Returned | Sold | Cancel-waste | Manual waste | Transfer Out | Audit adj | Expected | System | **Gap** | Physical | **Variance %** | Status chip (OK / Gap / High variance / Never audited).
   Filters: date range presets (Today/7D/30D/MTD/3M — same pattern as other reports), category, "show only problems".
3. **Row drill-down = Ledger:** chronological movements (date-time, type, ref → order # / PO # / transfer # / audit #, qty ±, running balance, user). This is what tells "what's wrong".
4. **Audit sessions tab:** each physical count saved as a session (who, when, items counted, total variance ₹, reasons). Today a save is N independent `add-stock` calls → no session.
5. **Recipe what-if / recalculation tab** (§5).
6. Export Excel/PDF (existing pattern).

### 4.3 Auto "what's wrong" flags (rule-based, cheap)
- Gap ≠ 0 → system inconsistency (backend bug, e.g. BUG-471/472 type deduction errors).
- Variance > X% with consumption high → **recipe likely under-stated**.
- Negative system stock at any point in ledger.
- Item sold but no recipe mapped (zero deduction) — incl. aggregator items (CR-119 mapping).
- Cancelled-after-prep high for an item (cancel-waste outlier).
- Ingredient not audited in N days.
- Purchase price jump > X% vs last PO.

## 5. Recipe change → recalculate consumption
Two modes (recommend both, Mode A first):
- **Mode A — Simulation (read-only, safe):** pick recipe + date range + proposed new quantities → backend replays sold/cancelled qty × new recipe → shows old vs new consumption, new expected closing, and how much of the audit variance it explains. No stock change.
- **Mode B — Apply correction (write, owner-only, permissioned):** posts **one adjustment ledger entry per ingredient** ("Recipe correction R-v2, period X"), never rewrites historical order deductions. Requires recipe **versioning** (recipe_version_id stored on each deduction) so the replay knows what was actually used.
- Guardrails: period lock after audit close; cannot apply twice for same version+period; audit trail entry (who/when/delta).

## 6. BACKEND BRIEF (for backend owner)
**BB-AUD-1 — Stock movement ledger (foundation, P0 for this feature)**
- Confirm (OQ-AUD-01): is every stock change already persisted as a row (type, qty, unit, ref_id, timestamp, user)? If not, add `inventory_stock_movements`: `restaurant_id, ingredient_id, movement_type ENUM(purchase, transfer_in, transfer_out, manual_in, sale, cancel_return, cancel_waste, manual_waste, audit_adjust, subrecipe_produce, subrecipe_consume, recipe_correction), qty_base (signed), unit_base, unit_cost, ref_type, ref_id (order_item / po / transfer / audit_session), recipe_id, recipe_version_id, balance_after, created_by, created_at`.
- All existing writers (order punch, cancel w/ return flag, add-stock, add-purchase, transfer receive/dispatch, wastage, sub-recipe stock) must insert a row in the same DB transaction.
- Backfill: build opening balance row per ingredient at go-live (history before cannot be reconstructed reliably — OQ-AUD-02).

**BB-AUD-2 — `POST /api/v2/vendoremployee/inventory/audit-reconciliation`**
- Body: `{ from_date, to_date, category_id?, ingredient_ids?, only_issues? }`
- Response per ingredient (base unit + display_qty_parts like BUG-459): `opening, purchase, transfer_in, manual_in, cancel_return, sale, cancel_waste, manual_waste, transfer_out, audit_adjust, expected_closing, system_closing, gap, last_physical{qty, at, session_id}, variance, variance_pct, value fields (₹ at weighted avg cost), flags[]`. Plus `summary` totals.

**BB-AUD-3 — `POST .../inventory/stock-ledger`** `{ ingredient_id, from_date, to_date, page }` → chronological movements with running balance + ref links.

**BB-AUD-4 — Audit sessions:** `POST .../inventory/audit-session` (create, items[] {ingredient_id, physical_qty, unit, reason_id}) — atomic, one session id, writes `audit_adjust` movements; `GET .../audit-session/list`, `GET .../audit-session/{id}`. Replaces FE looping N `add-stock` calls (current `StockAuditPanel.jsx handleSaveAll`).

**BB-AUD-5 — Recipe versioning + replay:** store `recipe_version_id` on each sale movement; `POST .../recipe/consumption-simulate` `{ recipe_id, from_date, to_date, items:[{ingredient_id, qty, unit}] }` → old vs new per ingredient; `POST .../recipe/consumption-apply` (permission `inventory.recipe_correction`) → writes `recipe_correction` movements, idempotent per (version, period).

**BB-AUD-6 — Fix item-consumption wastage arrays (Finding F1):** inv-loss plates' ingredients should populate `wastage_ingredients`. Confirm expected semantics.

## 7. Open questions (owner / backend)
- **OQ-AUD-01** (backend): does a per-movement stock log already exist in DB? (Biggest scope driver.)
- **OQ-AUD-02** (owner): history start — from go-live only, or attempt backfill from orders/POs?
- **OQ-AUD-03** (owner): valuation method — weighted average cost (recommended) vs last purchase price.
- **OQ-AUD-04** (owner): recipe correction — simulation only first (recommended) or also apply?
- **OQ-AUD-05** (backend): Finding F1 — is the empty wastage panel a bug?
- **OQ-AUD-06** (owner): who can see/apply — Owner only, or Manager too? Variance threshold default (e.g. 5%)?
- **OQ-AUD-07** (owner): multi-outlet / central-store hierarchy view needed in v1?

## 8. Suggested phasing
- **Phase 0 (FE-only, possible now, LOW value):** "Audit summary" stitching daily-consumption (opening/consumed/closing) + purchase + movement + wastage reports client-side. Cannot show Gap or ledger; risk of mismatched definitions. Not recommended as final.
- **Phase 1 (needs BB-AUD-1/2/3):** Reconciliation table + ledger drill-down + flags. ← core value.
- **Phase 2 (BB-AUD-4):** Audit sessions + variance history.
- **Phase 3 (BB-AUD-5):** Recipe what-if, then apply.

## 9. Duplicate / related check
DISTINCT (no registry item for ledger/reconciliation). RELATED: CR-072, CR-472, CR-477, CR-153, CR-519, BUG-459, BUG-471, BUG-472, BUG-473, CR-119.

## 10. Retroactive candidates
NONE.

## Handover
"Gap: no ingredient ledger/reconciliation. Confidence: HIGH (gap) / MEDIUM (backend data). Steps 6/10. FE: new page, multi-file, NOT planning-skip eligible. Backend ask: YES (BB-AUD-1..6). Next: owner answers OQ-AUD-01..07 → INTAKE registers new CR → backend confirms BB-AUD-1."
