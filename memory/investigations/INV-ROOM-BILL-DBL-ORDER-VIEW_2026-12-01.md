# INVESTIGATION REPORT — Room Bill Double-Counting in Order View
**Date:** 2026-12-01
**Role:** INVESTIGATION (Role 6)
**Classification:** FE_BUG
**Confidence:** HIGH
**Steps used:** 10/10

---

## 1. Summary

**Root cause:** `OrderCard.handlePrintBill` uses the `order` prop's `amount` field directly (without override). After the BUG-755 fix (`ChannelColumn.jsx`), `order.amount` passed to `OrderCard` in Order View equals the enriched amount (`computeRoomCardAmount` = food + transfers + roomBal). `buildBillPrintPayload` then adds `associatedTotalForPrint + roomBalanceForPrint` on top of this already-enriched `order.amount`, double-counting both.

**Classification:** FE_BUG — introduced as a side-effect of BUG-755

---

## 2. Data Flow Trace — Order View "Bill" button path

```
allRoomsList (DashboardPage.jsx L757-783):
  item.amount = computeRoomCardAmount(order)   ← food + transfers + roomBal (e.g. ₹3126)
  item.order  = raw order { amount: food_only } ← e.g. ₹X (food only)

ChannelColumn.jsx L348-350 (BUG-755 fix):
  const order = item.isRoom && item.amount != null
    ? { ...item.order, amount: item.amount }  ← amount = ₹3126 (ENRICHED)
    : (item.order || item);
  <OrderCard order={order} .../>

OrderCard.jsx L251-276 handlePrintBill():
  await printOrder(orderId, 'bill', null, order, scPct, {
    serviceChargeTaxPct: ...,
    deliveryChargeGstPct: ...,
    // ← NO paymentAmount override
    // ← NO grantAmount override
  })

buildBillPrintPayload(order, overrides={}):
  finalPaymentAmount = order.amount = ₹3126 (ENRICHED — food+transfers+roomBal)
  associatedTotalForPrint = sum(associated_orders[].order_amount) = transfers
  roomBalanceForPrint = roomBal
  
  finalGrantAmount = finalPaymentAmount + associatedTotalForPrint + roomBalanceForPrint
                   = (food + transfers + roomBal) + transfers + roomBal
                   = food + 2×transfers + 2×roomBal   ← DOUBLE COUNTED
```

---

## 3. Why Table View is Correct

```
TableCard.jsx L220-246 handlePrintBill():
  const order = getOrderById(table.orderId)  ← fetches from OrderContext orders[] 
                                                (fromAPI.order → amount = food-only)
  await printOrder(table.orderId, 'bill', null, order, scPct, {...})

buildBillPrintPayload(order, overrides={}):
  finalPaymentAmount = order.amount = food-only  ✓
  finalGrantAmount = food_only + transfers + roomBal  ✓ CORRECT
```

`TableCard.handlePrintBill` calls `getOrderById` which returns the clean, untouched order from `OrderContext.orders[]` where `order.amount = api.order_amount` (food-only). This path is unaffected by BUG-755.

---

## 4. Break Point

**File:** `src/components/cards/OrderCard.jsx` — Line 265  
```javascript
// BREAK POINT: `order` prop has enriched amount after BUG-755
await printOrder(orderId, 'bill', null, order, scPctForPrint, { ... })
//                                       ^^^^^
// order.amount = computeRoomCardAmount (enriched) in Order View
// No paymentAmount or grantAmount override → buildBillPrintPayload uses order.amount as-is
// → double-counts transfers and roomBalance
```

**Introduced by:** BUG-755 fix (`ChannelColumn.jsx` enriching `order.amount` for display), which propagated to `OrderCard.handlePrintBill`'s print path as an unintended side-effect.

---

## 5. Hypotheses Tested

| # | Hypothesis | Test Method | Result |
|---|-----------|-------------|--------|
| H1 | CPP `effectiveTotal` double-counts associatedTotal | Code trace of CPP lines 907-913 + collectPaymentPanel.jsx | ELIMINATED — CPP always provides `grantAmount` override; correct |
| H2 | `getOrderDataForEntry` returns wrong order in Order View | Code trace of DashboardPage L1360-1397 | ELIMINATED — same code path, same `orderItemsByTableId` data |
| H3 | `TableCard` and `OrderCard` receive different `item` objects | Code trace of ChannelColumn.jsx L320-414 + DashboardPage L1662 | ELIMINATED — both pass same `item` from `allRoomsList` to `handleBillClick` |
| H4 | `OrderCard.handlePrintBill` uses `order` prop amount directly (no `getOrderById`) | Code trace of OrderCard.jsx L265 vs TableCard.jsx L226 | **CONFIRMED** |
| H5 | BUG-755 enriched `order.amount` on OrderCard prop is used by `handlePrintBill` | Code trace of ChannelColumn L348-350 → OrderCard L265 → buildBillPrintPayload L2128-2209 | **CONFIRMED** |

---

## 6. Evidence Artifacts

Path: `/app/memory/evidence/ROOM-BILL-DBL/`

**Key code locations:**
- BUG-755 fix: `src/components/dashboard/ChannelColumn.jsx` L348-350
- Break point: `src/components/cards/OrderCard.jsx` L265
- Comparison (correct): `src/components/cards/TableCard.jsx` L226
- Double-count in payload: `src/api/transforms/orderTransform.js` L2128-2130, L2205-2209

---

## 7. Recommendations

**Classification:** FE_FIX

**Fix approach (1 file, low risk — NOT an R5 hotspot):**  
In `OrderCard.handlePrintBill`, use `getOrderById(orderId)` to get the order (identical to how `TableCard` does it) instead of using the `order` prop directly:

```javascript
// CURRENT (OrderCard.jsx L265):
await printOrder(orderId, 'bill', null, order, scPctForPrint, { ... });

// FIX:
const orderForPrint = getOrderById(orderId) || order;  // fallback to prop if context miss
await printOrder(orderId, 'bill', null, orderForPrint, scPctForPrint, { ... });
```

This mirrors `TableCard.handlePrintBill` exactly and ensures `order.amount` is always food-only from the transform (not enriched by the display layer).

**Planning skip eligible?** YES — 1 file, 1 line change, not a hotspot, not financial formula change (only which order object feeds the existing formula). **Owner must approve skip.**

**Risk:** LOW — aligns OrderCard with TableCard's already-proven approach. No change to CPP, transformers, or the BUG-755 display fix.

---

## 8. Retroactive Candidates

None — BUG-755 is correctly registered. This is a NEW side-effect bug, not registered.

---

Investigation complete. Root cause: HIGH confidence.  
Steps used: 10/10.  
FE fix: YES (scope above).  
Backend ask: NO.  
Planning skip eligible: YES (owner approve).
