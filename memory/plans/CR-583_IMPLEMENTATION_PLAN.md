# Implementation Plan - CR-583 (Phase 1)
## Hide different-menu orders in the Merge and Item-Transfer lists

**Date:** 2026-12-21 · **Planning agent:** ALPHA v0.7 Role 2, Gate 3 (no code written) · **Status:** PLAN READY, awaiting **Gate 4 GO**
**Risk:** HIGH (order flow) — but this plan **does not touch any R5 hotspot file** · **Priority:** P1 · **Client:** ALL · **Assignee:** Abhishek · **Sprint:** `dec_sprint`
**Inputs:** `impact/CR-583_IMPACT_ANALYSIS.md` (Gate 2, all decisions answered), `OWNER_DECISIONS_CR576_CR583_2026_12_21.md`, `MergeTableModal.jsx`, `TransferFoodModal.jsx`, `tableTransform.js`, `orderTransform.js`, preprod running-orders probe.

---

## 0. Plan freshness / change versus the Impact Analysis
- Anchors re-read today in `MergeTableModal.jsx` (285 lines) and `TransferFoodModal.jsx` (254 lines); `OrderEntry.jsx` modal call sites at L3185 / L3198 already pass everything the check needs (`orders`, `currentTable`, `item`).
- **Improvement over Gate 2:** `OrderEntry.jsx` needs **zero** edits (Gate 2 had budgeted 1-3 lines). So the R5 file list for this CR is **empty**: no `OrderEntry.jsx`, no `orderTransform.js`, no `CollectPaymentPanel.jsx`.
- Menu data is present on every order in context as `order.rawOrderDetails[].food_details.food_for` (verified on preprod: 18 running orders). The same predicate for cancelled lines that `orderTransform.js` already uses (`food_status === 3 || cancel_at != null || cancel_type != null`, L1917-1923) is reused.

## 1. Decisions implemented (frozen)

| ID | Rule in code |
|---|---|
| OD-583-01 | Menu unknown (a side has no known menu, or the order is not found) → **allowed** |
| OD-583-02 / 03 | Not in this plan (add-item guard and transfer-to-room are separate CRs) |
| OD-583-04 | Different-menu orders are **hidden** from the lists (same place as the existing prepaid / room filters) |
| OD-583-05 | An already-mixed order is never a target or source; moving one item **out** of a mixed order to a matching order stays allowed |
| Compare | Case-insensitive, trimmed (`kop` = `Kop`) |

## 2. Scope lock

**Files WILL change**
1. **NEW** `frontend/src/utils/menuGuard.js` (pure helpers, ~35 lines; imports `menuKey` from `utils/foodMenu.js`)
2. `frontend/src/components/order-entry/MergeTableModal.jsx` (3 small edits)
3. `frontend/src/components/order-entry/TransferFoodModal.jsx` (3 small edits)
4. **NEW** `frontend/src/__tests__/utils/menuGuard.cr583.test.js`
5. **NEW** `frontend/src/__tests__/components/order-entry/MergeTransferMenuGuard.cr583.test.jsx` (component test for both modals)
6. Docs/registry on completion (section 7)

**Files will NOT touch:** `OrderEntry.jsx`, `orderTransform.js`, `CollectPaymentPanel.jsx`, `ShiftTableModal.jsx`, `SplitRoomItemsModal.jsx`, `tableTransform.js` (API payloads unchanged), `constants.js`, `OrderContext`, `AppProviders.jsx`, reports, `utils/foodMenu.js` (import only), any tax/bill/print code, localStorage keys, `.env`.

## 3. Exact edits

Marker `// CR-583` on every edit.

### E0 — NEW `src/utils/menuGuard.js` (prototype-verified: 20 assertions passed in a scratch run)

```js
// CR-583: food-menu compatibility checks for merge / item transfer (pure, no React)
import { menuKey } from './foodMenu';

// same "inactive line" rule as orderTransform.js (L1917-1923) + the room "Check In" marker
const isIgnoredLine = (d) =>
  Number(d?.food_status) === 3 || d?.cancel_at != null || d?.cancel_type != null ||
  String(d?.food_details?.name ?? '').trim().toLowerCase() === 'check in';

// set of lower-cased menus of the active lines of an order (empty set = unknown / empty order)
export const orderMenuKeys = (order) => {
  const keys = new Set();
  (order?.rawOrderDetails || []).forEach((d) => {
    if (isIgnoredLine(d)) return;
    const k = menuKey(d?.food_details?.food_for);
    if (k) keys.add(k);
  });
  return keys;
};

// menu of one placed line (item.id = orderDetails.id) inside its order; '' = unknown
export const itemMenuKey = (order, item) => {
  const line = (order?.rawOrderDetails || []).find((d) => String(d?.id) === String(item?.id));
  return menuKey(line?.food_details?.food_for);
};

// merge: current order + source order must end up with exactly one menu (unknown side = allowed)
export const canMergeOrders = (currentOrder, sourceOrder) => {
  const a = orderMenuKeys(currentOrder);
  const b = orderMenuKeys(sourceOrder);
  if (a.size === 0 || b.size === 0) return true;
  return new Set([...a, ...b]).size === 1;
};

// item transfer: target must be single-menu and equal to the item's menu (unknown = allowed)
export const canReceiveItem = (targetOrder, itemKey) => {
  const t = orderMenuKeys(targetOrder);
  if (!itemKey || t.size === 0) return true;
  return t.size === 1 && t.has(itemKey);
};
```
Behaviour table: kop+kop ✓, kop+Normal ✗, mixed+anything ✗ (incl. mixed+mixed), empty/unknown ✓, cancelled lines and "Check In" ignored, order not in context ✓.

### E1 — `MergeTableModal.jsx`
- **E1a** import (line 4, after `COLORS`): `import { canMergeOrders } from "../../utils/menuGuard"; // CR-583`
- **E1b** replace the `occupiedOrders` memo (L18-24):
```js
  // CR-583: current order (merge target) — menu of different-menu orders is hidden below
  const currentOrder = useMemo(
    () => orders.find((o) => o.orderId === currentTable?.orderId),
    [orders, currentTable?.orderId]
  );
  const occupiedOrders = useMemo(() => {
    return orders.filter(
      (o) => o.orderId !== currentTable?.orderId &&
             (o.orderType === 'dineIn' || o.isWalkIn) &&
             o.paymentType !== 'prepaid' &&
             canMergeOrders(currentOrder, o) // CR-583: hide orders of a different food menu
    );
  }, [orders, currentTable?.orderId, currentOrder]);
```
- **E1c** (optional hint, see OD-583-06) below.

### E2 — `TransferFoodModal.jsx`
- **E2a** import (line 3, after `COLORS`): `import { itemMenuKey, canReceiveItem } from "../../utils/menuGuard"; // CR-583`
- **E2b** replace the `occupiedOrders` memo (L17-24):
```js
  // CR-583: menu of the item being moved (looked up in the current order's raw lines)
  const itemKey = useMemo(
    () => itemMenuKey(orders.find((o) => o.orderId === currentTable?.orderId), item),
    [orders, currentTable?.orderId, item]
  );
  const occupiedOrders = useMemo(() => {
    return orders.filter(
      (o) => o.orderId !== currentTable?.orderId &&
             (o.orderType === 'dineIn' || o.isWalkIn) &&
             o.paymentType !== 'prepaid' &&
             !o.isRoom &&
             canReceiveItem(o, itemKey) // CR-583: hide orders of a different food menu
    );
  }, [orders, currentTable?.orderId, itemKey]);
```

### E3 — optional one-line hint (needs owner OK, OD-583-06)
When the menu check hides at least one otherwise-eligible order, show a muted line in each modal, **count only, no names**: "N order(s) of a different food menu are not shown." Implementation: a `hiddenByMenu` count = orders that pass the old filters but fail the menu check; render one `<div data-testid="menu-hidden-hint">` above the list. Reason: owner chose "hidden", but staff may otherwise think the app lost a table. If the owner says no, E3 is dropped and nothing else changes.

### Not edited (explicit)
All API calls and payloads (`handleMerge`, `handleTransfer`, `tableToAPI.*`), the existing modal filters (prepaid, room, order type), `onMerge` / `onTransfer` flows, KDS/print, socket handling.

## 4. Test plan

### Unit tests — `menuGuard.cr583.test.js` (automated, written first, run before touching the modals)
| # | Case | Expect |
|---|---|---|
| U1 | `orderMenuKeys`: mixed order | `{kop, normal}`; case-insensitive (`Kop` = `kop`) |
| U2 | cancelled line (`food_status 3`, or `cancel_at`, or `cancel_type`) ignored | not in set |
| U3 | "Check In" marker line ignored | not in set |
| U4 | `itemMenuKey` by id (number vs string id), unknown id | key / `''` |
| U5 | `canMergeOrders` kop+kop, kop+Kop | true |
| U6 | kop+Normal | false |
| U7 | mixed+kop, kop+mixed, mixed+mixed | false |
| U8 | empty order, order with no `food_for`, undefined order | true (fail-open) |
| U9 | `canReceiveItem` kop→kop true, kop→Normal false, mixed target false, empty target true, empty item key true | as stated |
| U10 | moving a kop item OUT of a mixed order to a kop order | true |

### Component tests — `MergeTransferMenuGuard.cr583.test.jsx` (React Testing Library; both modals)
| # | Case | Expect |
|---|---|---|
| C1 | Merge modal: current order kop, list has kop, Normal, mixed, prepaid-kop orders | only the kop (non-prepaid) order tile is rendered (`merge-table-<id>`) |
| C2 | Merge modal: current order mixed | no tiles; empty-state text shown |
| C3 | Merge modal: current order unknown (not in `orders`) | existing behaviour: all eligible orders shown |
| C4 | Transfer modal: item menu kop | only kop target tiles (`transfer-table-<id>`); Normal and mixed hidden |
| C5 | Transfer modal: item taken from a mixed order, item = Normal line | only Normal single-menu orders |
| C6 | Existing exclusions still hold (prepaid, room, takeaway/delivery) | still hidden |
| C7 | (if E3 kept) hint appears with correct count and disappears when nothing is hidden | `menu-hidden-hint` |

### Browser verification on preprod (QA, **read-only: open the modals, never press Confirm**)
Real orders at probe time: #000338 kop, #000334 Normal, #000340 mixed (kop + Normal), #000341-#000346 kop, #000323-#000333 Normal. Re-probe before QA because they change.
| # | Check | Expect |
|---|---|---|
| B1 | Open #000338 (kop) → Merge | list shows kop orders only; no Normal, no #000340 |
| B2 | Open #000334 (Normal) → Merge | list shows Normal orders only; no kop, no #000340 |
| B3 | Open #000340 (mixed) → Merge | empty list ("No occupied tables available to merge") |
| B4 | #000340 → item "korean gimchi" → Transfer | only kop single-menu orders |
| B5 | #000340 → item "nol" → Transfer | only Normal single-menu orders |
| B6 | Existing exclusions (prepaid, takeaway/delivery, rooms) unchanged | same as before |
| B7 | Dashboard-launched transfer / merge (BUG-372 entry points) behave the same | same lists |
| B8 | Edit-lock (BUG-656) restaurant: Merge/Shift buttons still hidden when locked | unchanged |
| B9 | Shift table: free tables list unchanged | unchanged |
| B10 | Single-menu restaurant (everything Normal): merge/transfer lists identical to before the change | no regression |
| B11 | No new console errors; webpack 0 new warnings | |

### Regression targets
Order Entry open/place/update; cart; collect bill; BUG-656 edit lock; BUG-271 prepaid exclusions; BUG-066 room exclusion; CR-163 split room items (unchanged code, smoke only).

## 5. Risks (re-assessed for the plan)
| # | Risk | Level | Mitigation |
|---|---|---|---|
| 1 | Stale `orders` in context hides or shows the wrong orders | LOW-MED | Backend rule is the real guard (brief v2 pending); orders refresh over the existing socket flow |
| 2 | Hidden table confuses staff | LOW-MED | Owner decision; optional hint E3 (count only) |
| 3 | Unknown menu allowed (fail-open) | LOW (accepted) | OD-583-01 |
| 4 | Order not found in `orders` (just placed, `effectiveTable.orderId` vs `table.orderId`) | LOW | Fail-open; modals already use `currentTable.orderId` for the same exclusion |
| 5 | Wrong `item.id` lookup for the item's menu (cart id vs line id) | LOW | `transferFood` payload already uses `item.id` as `orderDetails.id`; fall back to unknown → allowed; covered by U4/B4/B5 |
| 6 | Test impact: no existing tests for these modals | LOW | New component tests C1-C7 |
| 7 | Existing mixed orders become un-mergeable | LOW (intended, OD-583-05) | Documented; the backend side stays open |

R6 (financial logic): nothing in tax, service charge, discount, round-off, billing or print changes. R5: no hotspot file edited.

## 6. Verification Matrix (seeds the QA handover)
| Edit | Verify with |
|---|---|
| E0 | U1-U10 |
| E1b | C1, C2, C3, C6; B1, B2, B3, B6, B7, B10 |
| E2b | C4, C5, C6; B4, B5, B6, B7 |
| E3 | C7 (if kept) |
| Non-edits | B8, B9, B11 and regression targets |

## 7. Execution sequence and rollback
1. **Step 0 entry check:** re-read anchors in both modals; confirm CR-583 is at Gate 3-approved; check `git status`/FILE_OWNERSHIP for other edits to the two modals (BUG-470 / BUG-656 only touch `OrderEntry.jsx`).
2. E0 + U1-U10, run `craco test --testPathPattern=menuGuard.cr583` → must pass before anything else.
3. E1 and E2 (+E3 if approved), then C1-C7.
4. Compile check (0 new warnings), then browser checks B1-B11 on preprod (read-only), one screenshot per modal.
5. Registry/doc checklist: `registry.json` CR-583 → IMPLEMENTED; `CR_REGISTRY.md`; `FILE_OWNERSHIP.md` (3 source files + 2 tests); `// CR-583` markers; QA handover with exit gate.
6. Testing agent: **required** for this CR (merge/transfer flow) after implementation.

**Rollback:** revert the two modal files and delete the new util and test files; no data, API or backend change to undo.

## 8. Gate 4

```
OWNER APPROVAL REQUIRED
Reason: change to the merge and item-transfer flows (order flow), scope as listed above
Risk: HIGH (no R5 file touched)
Open small decision: OD-583-06 — add the optional count-only hint line "N order(s) of a different food menu are not shown"? (recommended: yes)
Proposed next step: Gate 4 GO for CR-583 Phase 1
I will not proceed until the owner approves.
```

## Handover
```
Plan ready at plans/CR-583_IMPLEMENTATION_PLAN.md.
Code reality: NONE · Files WILL change: NEW utils/menuGuard.js, MergeTableModal.jsx, TransferFoodModal.jsx, 2 NEW test files
Files WILL NOT touch: OrderEntry.jsx, orderTransform.js, CollectPaymentPanel.jsx, ShiftTableModal.jsx, SplitRoomItemsModal.jsx, tableTransform.js
Verification: 10 unit + 7 component + 11 browser checks
Owner decisions needed: Gate 4 GO; OD-583-06 (optional hint)
Awaiting Gate 4 GO.
```
