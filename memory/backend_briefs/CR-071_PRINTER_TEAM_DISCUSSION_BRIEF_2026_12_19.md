# CR-071: Printer discussion brief for the team

**Status:** DRAFT for the owner's team discussion, 2026-12-19. Created at the owner's request so the printer points can be discussed with the team in one place.
**Branch:** `20261218_054317`. **Source:** the CR-071 investigation report (frozen decisions C-02, C-04, C-06, C-09, C-10, N-01, OD-04) and the Flutter access-gate document.
**Owner answers (2026-12-20): all six printer points are decided (Q-P1 not applicable, Q-P2 leave as is, Q-P3 to Q-P6 recommendations confirmed); see the status line under each question. The team may still confirm the backend asks in section 4.**
**Owner direction (2026-12-19):** only the open points below (OD-07, OD-09, Q-P3 to Q-P6) are held for the team; nothing changes for them in this release. The frozen decisions in section 2 stay in the release.
**Rule for this document:** only decisions the owner has already frozen are marked FROZEN. Everything else is an open question for the team. Nothing here changes code.

Related: [Investigation report](CR-071_ROLE_GATING_INVESTIGATION_2026_12_18.html), [Backend brief](CR-071_BACKEND_BRIEF_2026_12_18.html).

---

## 1. How printing works in React today (checked in code, 2026-12-19)

- React does not talk to a printer directly from the browser for orders. `printOrder` (`api/services/orderService.js` L162) sends a print request together with a list of **print agents** (`restaurant.printerAgents`, built from the profile `print_agent` field). For a bill it uses the bill agent (`selectAgentsForBill`); for a KOT it uses the agents for the stations on the order (`selectAgentsForKot`). If agents exist but none match, it only logs a console warning (L208); the user is not shown a message.
- Flutter works differently: it keeps `online` or `offline` printers from `restaurant_printer_new`, and decides per user whether this device prints locally.
- Settings has a Printers area with these tabs: Printers, Printer Mapping (includes a "default users" picker), Station Mapping, Auto Print, Bill Content, Print Style, Printer Agent Config and a Print Preview panel. There is also a local printer set-up page (`/local-printer-setup`).
- Automatic prints (auto KOT, auto bill) follow restaurant settings only (`print_kot`, `billing_auto_bill_print`, for example `OrderEntry.jsx` L1745).

## 2. Frozen decisions that touch printing (owner, do not reopen unless the owner asks)

| # | Decision | Where decided |
|---|---|---|
| F-1 | **One key, `printer`, gates every print in React:** KOT, bill, Print Bill on the payment screen, reprint of a paid bill in the reports. `kot_print` and `bill_reprint` are not created. | C-02 |
| F-2 | **Changeover:** for one release React accepts `printer` OR `print_icon`; then `printer` only. React stops using `print_icon` (Flutter-only). | C-02 |
| F-3 | **Aggregator prints** (Swiggy, Zomato KOT and bill) keep skipping the permission check, by design (BUG-286). | C-02 |
| F-4 | **Automatic prints** (auto KOT, auto bill) always print, following only the restaurant setting, not the user's permission. | C-02 |
| F-5 | **Table view and order view use the same gate per button:** Print KOT, Bill, C/Out and On The Way all need `printer`. | C-04 |
| F-6 | **Settings:** the Printers tab and the local printer set-up page need `printer_management`; users without it do not see the tab, and typing the address redirects them. | C-09, C-10 |
| F-7 | **Billing users and the offline-printer filter:** React does not copy Flutter's rule "Billing users see offline printers only". A deliberate difference, because React prints through print agents. | OD-04 |
| F-8 | **Day lock** (when the backend delivers closed-day status, server time and enforcement): edit, delete and back-dated adds are blocked on a closed day. Printing is not named in that rule (see question Q-P5). | N-01 |
| F-9 | **Lock after bill print** (restaurant setting): with it ON, a printed order can only be collected or reprinted by a user without `order_edit_access`. | C-06 |
| F-10 | `STATION`, `Delivery` and `Buffet` role logins are blocked in React ("Please use the mobile app"), so kitchen-display and delivery-boy printing do not run through React. | OD-03 |

### Print buttons and their gate after the decisions

| Where | Prints | Gate today | Gate after C-02 / C-04 |
|---|---|---|---|
| Order screen: cart KOT print, Re-print button | KOT / bill | `print_icon` | `printer` |
| Order view card: Print KOT | KOT | `print_icon` | `printer` |
| Order view card: Bill, On The Way | Bill | `bill` | `printer` |
| Table view card: Print KOT, Bill, C/Out, On The Way | KOT / bill | none | `printer` |
| Payment screen: Print Bill | Bill | none | `printer` |
| Orders (Beta): Reprint | Paid bill | `print_icon` | `printer` |
| Order detail sheet: Print Bill | Paid bill | none | `printer` |
| Audit report, Paid tab: Print Bill | Paid bill | none | `printer` |
| Auto KOT / auto bill | KOT / bill | restaurant setting | no change (F-4) |
| Aggregator KOT / bill | KOT / bill | none | no change (F-3) |

Risk the team should know: a user with neither `print_icon` nor `printer` can print today from table view, the payment screen and two reports; after the change they cannot. A role with `print_icon` but not `printer` loses printing after the changeover release unless the backend grant is done (ask B-P1).

---

## 3. Questions for the team (not decided)

Each question has the agent's recommendation. **Owner decided on 2026-12-20:** Q-P1 (OD-07) a, Q-P2 (OD-09) b, Q-P3 to Q-P6 confirmed as recommended.

### Q-P1 (OD-07): `default_user` and `printing_option`: should React follow Flutter's Fixed / Station printing?

**DECIDED 2026-12-20 (owner, a):** not applicable to React. React stays as it is; the print agents decide which device prints.

- **Flutter:** when `printing_option` is `Fixed` and the employee is `default_user` (`Yes`), that device receives the socket auto-KOT and prints locally. Any other user in Fixed mode asks the API to print from a fixed station instead. `Station` printing matches food lines against the employee's station (`role_name`) and the printer's area name.
- **React:** parses `default_user` as `isDefaultUser` (`profileTransform.js` L96) but nothing reads it. Printing goes through print agents. The Settings "default users" picker only configures the value.
- **Question for the team:** do the print agents already cover Fixed and Station routing on the backend, so React never needs to decide who prints? If yes, this is not applicable to React.
- **Recommendation:** not applicable to React (print agents handle it). If the team says the backend does not route, treat it as a separate printing CR, not part of the role gates.

### Q-P2 (OD-09): aggregator auto-print allow-list (`auto_kot_id`)

**DECIDED 2026-12-20 (owner, b):** leave as it is. React does not apply `auto_kot_id`; every device that gets the order may auto-print, duplicates are possible. (The agent had recommended a.)

- **Flutter:** only employees listed in `auto_kot_id` auto-print aggregator KOT and bill, so several devices do not print the same order twice.
- **React:** the Aggregator pop-out reads only the restaurant flags (`aggregatorAutoKot`, `aggregatorAutoBill`, `AggregatorOrderPopOut.jsx` L69-71). The `auto_kot_id` list is kept in the config but not shown in the UI and not applied at runtime.
- **Risk:** with several React devices logged in on one restaurant, each device that gets the order may auto-print it, so the kitchen gets duplicates.
- **Question for the team:** should auto-print on aggregator orders happen only on the devices of employees in `auto_kot_id`? Where should the check live (React or the backend)?
- **Recommendation:** a. Auto-print only when `auto_kot_id` contains this employee, so duplicates are avoided. This matters because aggregator orders will load only for users with `aggregator` (C-11), which already reduces the number of devices.

### Q-P3: do automatic prints need a permission? (F-4 revisited)

**CONFIRMED 2026-12-20 (owner):** keep F-4. Auto prints always print, with or without `printer`.

- The owner froze "auto prints always print" (F-4). The team should confirm this suits kitchens where a user without `printer` still places an order that auto-prints a KOT.
- **Recommendation:** keep F-4. Auto-KOT is a kitchen process, not a user action.

### Q-P4: print agents and the Billing role

**CONFIRMED 2026-12-20 (owner):** F-7 stays. Keep skipping the Billing printer filter (OD-04 b).

- Flutter uses `printer_type` (`online` / `offline`) to filter by login; React does not (F-7). Flutter also reads bill-printer fields from the profile root (IP, paper roll, vendor id, product id).
- **Question for the team:** confirm that the React print-agent path does not need those fields, and that skipping the Billing filter does not leave a Billing user without a printer.
- **Recommendation:** confirm F-7.

### Q-P5: printing after the day is closed

**CONFIRMED 2026-12-20 (owner):** a reprint of a paid bill or KOT from a closed day is allowed with `printer` only. Re-check when N-01 is built.

- N-01 locks edit, delete and back-dated adds on a closed day. Reprinting a paid bill or KOT from an earlier day is not an edit. The report does not say whether it stays allowed.
- **Question for the team:** may a reprint of a paid bill from a closed day be done, and by whom (`printer` only)?
- **Recommendation:** allow it with `printer` only. It is a read of existing data. Re-check when N-01 is built.

### Q-P6: what the permission gate does when the print agent is offline

**CONFIRMED 2026-12-20 (owner):** hide the Print button without `printer`; a 'no printer found' message is a separate item for the team.

- When agents exist but none match, React only logs a console warning (`orderService.js` L208); the user sees no message. The new `printer` gate hides the button; it does not change what happens when the printer is offline.
- **Question for the team:** should the user see a message when no printer matches (today: silent), separate from "no permission" (button hidden)?
- **Recommendation:** hide the button for no permission; adding a "no printer found" message is a separate improvement for the team to decide.

---

## 4. Asks for the backend team

| # | Ask | Why |
|---|---|---|
| B-P1 | Grant `printer` once to every role that has `print_icon` today, before the changeover release ends. | F-2: otherwise those roles lose printing. |
| B-P2 | Confirm `printer_management` is in every catalog (it is in the backend list as an existing key). | F-6. |
| B-P3 | Describe how Fixed and Station printing are routed by the backend and print agents (Q-P1). | OD-07. |
| B-P4 | Say whether `auto_kot_id` is enforced on the backend for aggregator auto-prints (Q-P2). | OD-09. |
| B-P5 | Confirm whether the `online` / `offline` printer type matters to the print agents (Q-P4). | F-7. |

---

## 5. How to use this document

1. Discuss Q-P1 to Q-P6 with the team. Bring the answers back to the owner.
2. The owner then decides OD-07 and OD-09 (and confirms the recommendations for Q-P3 to Q-P6). The decisions are recorded in the CR-071 report as usual.
3. This document is a living draft; update it when the team answers, and keep the FROZEN table above consistent with the report.
