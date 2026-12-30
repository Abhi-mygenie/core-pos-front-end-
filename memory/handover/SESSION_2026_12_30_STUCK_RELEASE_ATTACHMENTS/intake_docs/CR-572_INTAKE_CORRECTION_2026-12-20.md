# CR-572 intake correction (2026-12-20)

**Role:** INTAKE record. No code touched. Gate stays GATE_1_INTAKE.

## What was recorded before
2026-12-17 batch intake registered CR-572 as "Order entry: selective KOT print (pick items)", reusing the CR-547 checkbox pattern, frontend-only, Abhishek, P0, CRITICAL.

## Owner correction (2026-12-20)
That is **not** the intent. CR-572 is about **print failure feedback**:
- When an **auto-print** or a **KOT print** is triggered, it sometimes does not actually print (connectivity problem, printer not working, etc.).
- **The user is not told.** The order looks fine, the kitchen/counter never gets the paper.
- Wanted: the user **gets that information back** (that the print did not happen).
- The **printer team is working on their side**. CR-572 **depends on their work**, so it is **blocked on the printer team**, not frontend-ready.

## Decisions
| # | Decision | Source |
|---|----------|--------|
| 1 | CR-572 scope = tell the user when an auto-print / KOT print did not happen | Owner 2026-12-20 |
| 2 | Dependency: printer team's work. Status: GATE_1_INTAKE, blocked on printer team | Owner 2026-12-20 |
| 3 | Selective KOT item picking (the old title) is out of this CR | Owner correction |

## Registry changes made
Title, status, code_reality, related, blast radius, notes updated in `control/registry.json`; row updated in `control/CR_REGISTRY.md`; row flagged in `DEC_SPRINT_BATCH_INTAKE_2026-12-17.md`; session handover moved CR-572 from frontend-ready to blocked.

## Open questions (not decided, do not assume)
1. What does the printer team deliver (a status or error returned to the POS, or something else)? What shape, and when?
2. Which prints must be covered: auto-print on order placement, manual KOT, bill print, all?
3. How should the user be told (message on screen, a mark on the order, a retry button, a list of failed prints)? Does it need to survive a page reload?
4. Is the existing handling of unreachable printers and "unstable connection print duplicate/fail" (BUG-554) part of this, or separate? CR-071 decision 17 kept "unreachable-printer messaging" separate from print-button permissions.
5. Is the old "selective KOT item picking" still wanted? If yes it needs its own CR (CR-547 pattern exists in ScanOrderPopOut.jsx).
6. Priority/risk (P0, CRITICAL, Abhishek) carried over from the old record; confirm they still apply.

## Not yet done
No investigation of how the POS knows today whether a print succeeded. That is the first step once the printer team's contract is known.
