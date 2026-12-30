# BUG-764 Intake — Room Bill (Order View): Print Bill Double-Counts Transfers + Room Balance

**ID:** BUG-764
**Type:** BUG
**Registered:** 2026-12-01
**Registered by:** Agent (INTAKE role) — owner confirmed P0 / ALL clients
**Sprint:** dec_sprint
**Gate:** GATE_1_INTAKE_COMPLETE

---

## 1. Summary

**One-line:** Clicking "Bill" on a room order card in **Order View** prints a Grand Total that double-counts associated (transfer) orders and room balance — side-effect of BUG-755.

---

## 2. Symptom

| View | Bill Print Result |
|---|---|
| **Order View** (broken) | Grand Total = food + **2×** transfers + **2×** roomBal |
| **Table View** (correct) | Grand Total = food + 1× transfers + 1× roomBal |

Example: a room order with food ₹1,500 + transfer ₹800 + room balance ₹826 prints:
- **Expected:** ₹3,126
- **Actual (Order View):** ≈ ₹5,252 (transfers and roomBal counted twice)

---

## 3. Root Cause (from Investigation)

**Investigation report:** `memory/investigations/INV-ROOM-BILL-DBL-ORDER-VIEW_2026-12-01.md`
(branch `20261201_165659_clean`, 10/10 steps, HIGH confidence)

**Break point:** `src/components/cards/OrderCard.jsx` — `handlePrintBill` at **L265**

```
allRoomsList (DashboardPage.jsx L757-783):
  item.amount = computeRoomCardAmount(order)
              = food + transfers + roomBal     ← ENRICHED (display-correct)

ChannelColumn.jsx L348-350  [BUG-755 fix — still correct for DISPLAY]
  const order = item.isRoom && item.amount != null
    ? { ...item.order, amount: item.amount }  ← enriched amount spread into order prop
    : (item.order || item);
  → <OrderCard order={order} />

OrderCard.jsx L265  ← BREAK POINT
  await printOrder(orderId, 'bill', null, order, ...)
                                        ^^^^^
    order.amount = enriched (food + transfers + roomBal)
    No paymentAmount or grantAmount override passed

orderTransform.js L2128-2209
  finalPaymentAmount = order.amount             = food+transfers+roomBal   ← already enriched
  associatedTotalForPrint = sum(transfers)       = transfers                ← ADDED AGAIN
  roomBalanceForPrint = order.roomInfo.roomBal   = roomBal                 ← ADDED AGAIN
  finalGrantAmount = finalPaymentAmount + associatedTotalForPrint + roomBalanceForPrint
                   = food + 2×transfers + 2×roomBal                         ← DOUBLE-COUNT
```

**Why BUG-755 caused this:** BUG-755 correctly enriched `order.amount` on the `OrderCard` prop for dashboard display. The unintended side-effect is that `handlePrintBill` (L265) uses the same `order` prop for printing — it has no `getOrderById` call to retrieve the clean, food-only amount.

**Why Table View is correct:** `TableCard.handlePrintBill` (L226) calls `getOrderById(table.orderId)` which returns the raw order from `OrderContext.orders[]` where `order.amount = api.order_amount` (food-only). `buildBillPrintPayload` then adds transfers + roomBal once → correct.

**Classification:** FE_BUG (side-effect of BUG-755)
**Introduced by:** BUG-755 fix (`ChannelColumn.jsx` L348-350)

---

## 4. Classification

| Field | Value |
|---|---|
| **Type** | BUG |
| **Severity / Priority** | **P0** (owner-confirmed) — wrong money on printed customer bills |
| **Risk** | **CRITICAL** — printing + billing + room billing path |
| **Area** | Printing / Printer Agent |
| **Client** | **ALL** (owner-confirmed) |
| **Assignee** | **Abhishek** (FE-only, not backend-blocked; auto-routed) |
| **Routing reason** | FE work, not blocked at backend → Abhishek |

---

## 5. Duplicate Check

| Candidate | Verdict |
|---|---|
| BUG-755 — Order View uses enriched order.amount (display) | PARENT — this bug is a NEW unregistered side-effect |
| BUG-529 — Folio CPP double-discount from roomInfoFromCharge | DISTINCT — CPP path, different root cause |
| BUG-646 — Inclusive tax double-counted in grand total | DISTINCT — inclusive-GST logic, different file |

**Result: DISTINCT — RELATED to BUG-755**

---

## 6. Evidence

| Item | Detail |
|---|---|
| **Source** | AGENT-DISCOVERED via Investigation |
| **Confidence** | CONFIRMED — HIGH |
| **Investigation report** | `memory/investigations/INV-ROOM-BILL-DBL-ORDER-VIEW_2026-12-01.md` (branch `20261201_165659_clean`) |
| **Screenshot** | Not provided — preprod print required to show inflated ₹ values |
| **Steps to reproduce** | 1. Log in to any restaurant with room orders. 2. Open Order View on the Dashboard. 3. Find a room order that has associated transfer orders or a room balance. 4. Click the "Bill" button on the room order card. 5. Observe the printed Grand Total — it will be inflated vs expected. |
| **Control (correct path)** | Table View → "Bill" button on the same room order → prints correct Grand Total |

**Evidence artifacts path:** `memory/evidence/BUG-764/`

---

## 7. Blast Radius

| Item | Value |
|---|---|
| **Files that WILL change** | `src/components/cards/OrderCard.jsx` (1 file) |
| **Files that WILL NOT change** | `orderTransform.js`, `TableCard.jsx`, `ChannelColumn.jsx`, `DashboardPage.jsx` |
| **Hotspot files touched** | YES — `OrderCard.jsx` is R5 |
| **Estimated scope** | SMALL (1 file, ~1 line) |
| **Code Reality** | NONE |

---

## 8. Recommended Fix (from Investigation)

**In `OrderCard.jsx` L265 — `handlePrintBill`:**

```javascript
// CURRENT (uses enriched order prop — WRONG for printing):
await printOrder(orderId, 'bill', null, order, scPctForPrint, { ... });

// FIX (use getOrderById — same as TableCard, food-only amount):
const orderForPrint = getOrderById(orderId) || order;
await printOrder(orderId, 'bill', null, orderForPrint, scPctForPrint, { ... });
```

`getOrderById` is already available via `useOrders()` — same import already used by `TableCard`.

---

## 9. Fast Lane Eligibility

| Condition | Status |
|---|---|
| 1 file only | ✅ OrderCard.jsx |
| ≤10 changed lines | ✅ ~1 line |
| No API / state / socket / env change | ✅ |
| Hotspot file? | ⚠️ YES — R5. Fast Lane requires owner approval. |
| Financial / billing? | ⚠️ CRITICAL risk — requires owner Fast Lane approval |

**Fast Lane eligible: YES — but owner must explicitly approve (`FAST LANE APPROVED`).**
If owner does not approve Fast Lane → full Gate 2-3 cycle.

---

## 10. Owner Decisions

| ID | Question | Status |
|---|---|---|
| OD-764-01 | Fast Lane approved for 1-line `getOrderById` fix? Or full Gate 2-3? | **OPEN** |
| OD-764-02 | Priority confirmed P0? | **LOCKED = P0 (owner 2026-12-01)** |
| OD-764-03 | Client confirmed ALL? | **LOCKED = ALL (owner 2026-12-01)** |

---

## 11. Open Questions for Planning

None — root cause is HIGH confidence, fix approach is confirmed by mirroring the already-proven `TableCard` path.

---

*Intake complete — 2026-12-01*
