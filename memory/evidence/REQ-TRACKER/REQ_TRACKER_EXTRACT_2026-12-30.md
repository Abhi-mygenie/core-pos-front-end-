# REQ TRACKER EXTRACT — MyGenie Bug & Feature Tracker, tab "Requirements" (2026-12-30)

Source: owner upload `MyGenie – Bug & Feature Tracker.xlsx` (copy in this folder). Full cell text, unedited. Sheet priorities are reference only; the team sets real priority at review.

REQ-007 was removed from intake by the owner (backend bug, already fixed; the original xlsx copy still contains the row). REQ-013 is closed (owner: solved). REQ-011 comes from the owner's message, not from the uploaded file.


---

## REQ-001 — Cash Drawer Integration

- Date reported: 2026-12-24
- **Module:** Hardware Integration
- **Platform:** Web POS
- **Type:** Feature
- **Priority (sheet):** p2
- **Status (sheet):** Awaiting approval
- **Assigned To (sheet):** (blank)
- **Current Behaviour:** Cash drawer integration requested; the current hardware behaviour has not been specified.
- **Expected Behaviour:** Open the cash drawer automatically for configured payment methods or manually from Web POS.
- **Functional Requirements:** Support direct USB and RJ11/RJ12 via a compatible printer.
  Restaurant-level enable/disable and payment-method selection; applies to all terminals.
  Open immediately on successful configured payment, including partial/split payments.
  Allow all Web POS users to open manually without payment. Disable both actions if integration is off.
  Auto-detect where possible; provide manual setup and a test button.
  If opening fails, complete payment, warn where detectable, and retry the drawer without repeating payment.
  Log automatic/manual action, user, date/time, payment method and order ID where applicable.
- **Additional Notes:** Validate browser/USB and printer compatibility; physical opening feedback is not supported by every drawer.

---

## REQ-002 — Daily Wastage Tracking and Automatic Variance

- Date reported: 2026-12-24
- **Module:** Inventory Management
- **Platform:** (blank)
- **Type:** Enhancement
- **Priority (sheet):** p1
- **Status (sheet):** Awaiting approval
- **Assigned To (sheet):** (blank)
- **Current Behaviour:** Daily raw-material wastage tracking and automatic variance calculation are requested.
- **Expected Behaviour:** Record daily raw-material wastage, deduct stock immediately, calculate cost and separate recorded wastage from unexplained variance.
- **Functional Requirements:** Dedicated Wastage Entry for raw materials only: item, quantity, inventory unit, reason; capture date/time/user automatically.
  Restaurant-configurable reason dropdown plus custom reason.
  Deduct immediately; current-date entries only; reject quantities exceeding available stock.
  Use existing inventory costing method. Authorised users may edit/delete; adjust stock, cost and variance without double deduction.
  Expected before wastage = opening + purchases − recorded consumption ± other stock movements. Expected after = expected before − wastage. Overall variance = actual − expected before; unexplained variance = actual − expected after.
  Dedicated wastage report with item, quantity, unit, cost, reason, date/time, user, date filters, Excel/PDF exports. Include wastage and both variances in Stock Variance Report.
- **Additional Notes:** Specific authorised roles and rules for editing historical records are not defined. Example: before wastage 9 kg, wastage 1 kg, actual 7.5 kg; overall −1.5 kg, unexplained −0.5 kg.

---

## REQ-003 — Expense Sorting Order

- Date reported: 2026-12-24
- **Module:** Expense Management
- **Platform:** (blank)
- **Type:** Bug
- **Priority (sheet):** p0
- **Status (sheet):** Awaiting approval
- **Assigned To (sheet):** (blank)
- **Current Behaviour:** Expenses are not being sorted as required; exact current ordering is not specified.
- **Expected Behaviour:** Latest expense date first; most recently created expense first when dates match.
- **Functional Requirements:** Primary sort: expense date descending.
  Secondary sort: creation timestamp descending.
  Editing an expense does not change its position unless its expense date changes.
  Maintain the same ordering across refreshes, filters and pagination.
- **Additional Notes:** (blank)

---

## REQ-004 — Incorrect Net Sales Calculation

- Date reported: 2026-12-24
- **Module:** Sales & Reporting
- **Platform:** (blank)
- **Type:** Bug
- **Priority (sheet):** p0
- **Status (sheet):** Awaiting approval
- **Assigned To (sheet):** (blank)
- **Current Behaviour:** Net Sales is not being calculated according to the required business definition.
- **Expected Behaviour:** Net Sales should represent collected food and beverage revenue, net of discounts and refunds, excluding taxes and non-menu charges.
- **Functional Requirements:** Net Sales = Paid Revenue − Total GST − VAT − Service Charge − Tips − Delivery Charges − Packaging Charges − signed round-off.
  Include food, beverages, alcohol, variations and add-ons. Exclude GST on items and on service charges, without double deduction.
  Account for discounts, coupons, loyalty redemptions and refunds without double deduction.
  Exclude unpaid orders; for partial payments, include only the food/beverage revenue attributable to collected payment.
  Use consistent logic across applicable dashboards and reports.
- **Additional Notes:** Allocation method for partially paid orders and refunds is pending technical clarification. This is MyGenie's defined paid net F&B metric, not necessarily accounting net sales.

---

## REQ-005 — LM Filter Not Working Across All Reports

- Date reported: 2026-12-24
- **Module:** Reports & Analytics
- **Platform:** (blank)
- **Type:** Bug
- **Priority (sheet):** p0
- **Status (sheet):** Awaiting approval
- **Assigned To (sheet):** (blank)
- **Current Behaviour:** Selecting LM (Last Month) does not display report data.
- **Expected Behaviour:** Show data for the entire previous calendar month across all applicable reports.
- **Functional Requirements:** Retrieve all records between the first and last day of the previous calendar month in the restaurant's time zone, not the rolling last 30 days.
  Handle 28-, 29-, 30- and 31-day months, leap years and year transitions.
  Exported reports must match the displayed data; show No Data Available only when there are no records.
  Example: on 24 Dec 2026, LM must return 1–30 Nov 2026.
- **Additional Notes:** Root cause not yet identified.

---

## REQ-006 — Menu Restructuring: Add-ons and Variations

- Date reported: 2026-12-24
- **Module:** Menu Management
- **Platform:** (blank)
- **Type:** Enhancement
- **Priority (sheet):** p2
- **Status (sheet):** Awaiting approval
- **Assigned To (sheet):** (blank)
- **Current Behaviour:** The current menu structure restricts add-on grouping, display order and variation-based add-on pricing, limiting the ability to replicate Swiggy and Zomato menus.
- **Expected Behaviour:** Allow flexible, menu-specific add-on configuration, including variation-based prices and availability, without disrupting existing menus.
- **Functional Requirements:** Support multiple reusable add-on groups mapped to multiple items, with item-specific customisation.
  Allow sorting of groups and individual add-ons independently.
  Support different prices for the same add-on by variation (e.g. Regular/Medium/Large Margherita extra cheese ₹30/₹50/₹70).
  Configure add-on availability by variation.
  Configure mandatory/optional groups and min/max selections; allow a fixed number of free selections, charging additional selections.
  All add-ons support multiple quantities; calculate charges using variation price, quantity and free limits, and validate against group limits.
  Configure groups, prices, availability, order and limits independently per menu, including menus mapped to MyGenie, Swiggy or Zomato.
  Preserve existing menu prices, configurations and ordering operations.
- **Additional Notes:** Product decisions: item/variation mapping architecture, default-price inheritance and overrides, allocation of free selections with different prices, migration approach and aggregator integration compatibility.

---

## REQ-008 — Wallet-Based Payments and NFC Integration

- Date reported: 2026-12-25
- **Module:** Wallet, Payments & CRM
- **Platform:** MyGenie POS
- **Type:** Feature
- **Priority (sheet):** P1
- **Status (sheet):** Awaiting approval
- **Assigned To (sheet):** (blank)
- **Current Behaviour:** Prepaid wallet and NFC-linked payment functionality requested; current implementation is not specified.
- **Expected Behaviour:** Enable rechargeable closed-loop wallet payments for items billed through MyGenie POS, with optional shared-wallet controls and CRM integration.
- **Functional Requirements:** Support registered CRM-linked wallets and temporary NFC wallets without mandatory registration.
  Business-configurable outlet-only or group-wide usage; no external merchant payments.
  Recharge through POS or online payment gateway; credit balance only after successful payment confirmation.
  Wallet payment method: full or split payment; if insufficient, allow recharge or pay remainder by another method. Prevent duplicate deductions and unauthorised negative balances.
  Link compatible NFC cards, wristbands or tags. Configure one or multiple devices per wallet; track each device independently.
  By default devices access shared balance; wallet owner can optionally set per-device spending limits. No item/category restrictions.
  Block lost/damaged devices and link replacements, retaining wallet balance, history and applicable limits.
  Business-configurable refund/retention of unused balances. Link registered wallets to CRM, including shared relationships and recharge/purchase/refund histories.
  Business reports: recharges, wallet payments, refunds, outstanding balances, customer/device/outlet transactions and item-level purchases. Separate recharge from actual sales to avoid double-counting. Registered customers see only their own balance/history, including linked device transactions.
  School canteen: parent recharges a shared wallet, each child has an NFC card, purchases tracked individually; optional spending limits per child.
- **Additional Notes:** Product decisions: CRM parent/child structure, customer access interface, NFC hardware, authentication/security, offline synchronisation, limit periods/reset, reversals and order refunds, financial reconciliation and applicable compliance. Ensure transaction integrity and prevent duplicate spending. Use cases include school canteens, resorts, adventure parks and cafeterias.

---

## REQ-009 — Room Price, Room GST and Total Sales in Order Report (Beta)

- Date reported: 2026-12-25
- **Module:** Reports & Analytics — Order Report (Beta)
- **Platform:** (blank)
- **Type:** Enhancement
- **Priority (sheet):** P0
- **Status (sheet):** Awaiting approval
- **Assigned To (sheet):** (blank)
- **Current Behaviour:** Order Report (Beta) does not separately display accommodation charges and the applicable GST, complicating reconciliation of room and F&B revenue.
- **Expected Behaviour:** Display room charges, Room GST and combined Total Sales separately for outlets that capture room prices.
- **Functional Requirements:** Display Room Price (accommodation excluding GST) and Room GST only for outlets with room price capture enabled.
  Leave both blank for F&B-only orders; leave Room GST blank if not applicable.
  Exclude room charges and Room GST from F&B Net Sales and F&B GST; retain in overall bill and collected revenue wherever applicable.
  Total Sales = F&B Net Sales + Room Price, excluding GST and additional charges. Display combined Total Sales alongside the separate amounts.
  Include Room Price, Room GST and Total Sales on screen and in Excel/PDF exports.
- **Additional Notes:** Example: F&B net sales ₹1,000 + Room price ₹5,000 = Total Sales ₹6,000; F&B GST ₹50 + Room GST ₹250 = total bill ₹6,300 (no other adjustments). Related to REQ-004.

---

## REQ-010 — Customer Order History in Web POS

- Date reported: 2026-12-25
- **Module:** POS & CRM
- **Platform:** Web POS
- **Type:** Enhancement
- **Priority (sheet):** P2
- **Status (sheet):** Awaiting approval
- **Assigned To (sheet):** (blank)
- **Current Behaviour:** Staff need to see previous orders after identifying a returning customer without leaving the billing screen.
- **Expected Behaviour:** Show a read-only order history button for existing customers in Web POS.
- **Functional Requirements:** Identify customer by registered mobile number; display Order History when an existing customer is identified.
  View the last three completed orders at the current outlet, regardless of date, newest first; exclude pending and cancelled orders.
  Show order ID/date, ordered items and quantities, variations, add-ons and quantities, special instructions and total bill amount.
  Keep history read-only; no editing, reordering or adding previous-order items to the current cart. Keep current billing screen accessible.
- **Additional Notes:** Web POS only; Captain App and cross-outlet history outside scope. Last three orders, not three days.

---

## REQ-011 — POS Item Tile Layout and Image Display

- Date reported: 2026-12-30 (owner message)
- **Module:** POS — Menu / Order Entry
- **Type:** Enhancement
- **Priority (sheet):** not confirmed
- **Assigned To (sheet):** not confirmed
- **Current Behaviour:** (not stated)
- **Expected Behaviour:** Provide larger, consistently sized item tiles in a structured grid, with the option to display item images.
- **Functional Requirements:** Increase item tile size and use a visually consistent grid, targeting 4–5 items per row.
  Provide an option to display item images on the POS.
  Allow restaurants to configure the item display layout.
- **Additional Notes:** Previously reserved REQ-011; added to the tracker on 30 Dec 2026. Priority and assignee not yet confirmed.

---

## REQ-012 — Inventory Dashboard Improvements

- Date reported: 2026-12-25
- **Module:** Inventory Management
- **Platform:** (blank)
- **Type:** Bug Fix & Enhancement
- **Priority (sheet):** p1
- **Status (sheet):** Awaiting approval
- **Assigned To (sheet):** (blank)
- **Current Behaviour:** Dashboard metrics and View Details do not redirect to the relevant reports. Some data is missing or incorrect, and existing metrics do not provide sufficient actionable inventory insights.
- **Expected Behaviour:** Provide accurate, real-time, actionable inventory insights, with direct navigation to the corresponding reports and relevant filters retained.
- **Functional Requirements:** Report redirection: clicking a metric or View Details opens the respective detailed report with applicable filters and selected items retained.
  Data accuracy: reconcile metrics with corresponding reports; display Data Not Available for missing/incomplete data and retain genuine zeros. Use consistent calculations and reporting periods.
  Insights: current stock valuation; low/out-of-stock ingredients; estimated days of stock remaining; ingredient purchase price fluctuations; recipe cost and profit margins; expected vs actual consumption; wastage and stock variance; fast/slow-moving ingredients; purchase trends and vendor price comparisons.
  Filters: date range, inventory location, ingredient category, individual ingredient and vendor; apply where relevant and retain when opening reports.
  Refresh: reflect inventory transactions in real time.
  Dashboard alerts: low/out-of-stock ingredients, unusual price increases, high wastage/variance, low/negative recipe margins and excess/slow-moving stock; link each alert to its relevant report.
- **Additional Notes:** Product team to decide layout and visual representation, alert thresholds and calculation methodology for predictive metrics. Screenshot shows zero recipe cost with 100% margin and inconsistent ingredient cost-trend periods; validate against source data. Priority to be decided.

---

## REQ-013 — Intermittent Blank Pages and Completed Order Details Not Loading

- Date reported: 2026-12-27
- **Module:** Mobile App — Order Management
- **Platform:** Android
- **Type:** Bug
- **Priority (sheet):** p0
- **Status (sheet):** Awaiting approval
- **Assigned To (sheet):** Piyush
- **Current Behaviour:** At Sutrra Fine Dine, certain MyGenie Android app pages intermittently go blank while loading, preventing Amit Banwal from viewing information, including completed order details. Logging out and logging in again temporarily resolves the issue.
- **Expected Behaviour:** App pages and completed order details should load reliably without requiring the user to log out and log back in.
- **Functional Requirements:** Ensure affected app pages load reliably and display the requested data.
  Ensure completed order details remain accessible.
  Investigate account-specific session management, API responses and page-loading failures; identify the root cause of intermittent blank screens.
  Verify the fix using the affected user's account, including repeated access to completed orders without re-login.
- **Additional Notes:** Restaurant: Sutrra Fine Dine. Affected user: Amit Banwal. Reported as account-specific and intermittent on Android. Device model, OS version, app version and specific affected pages other than completed order details are not yet known. Priority to be decided.

---

## REQ-014 — Recipe Cost Not Reflecting After Purchase Entry

- Date reported: 2026-12-27
- **Module:** Inventory & Recipe Management
- **Platform:** (blank)
- **Type:** Bug
- **Priority (sheet):** p0
- **Status (sheet):** Awaiting approval
- **Assigned To (sheet):** (blank)
- **Current Behaviour:** Recipe costs remain blank or unavailable for all recipes at the affected outlet on both the Inventory Dashboard and Recipe Dashboard, even after ingredient purchases are recorded. Ingredient purchase costs and stock quantities update correctly, and recipe ingredients, quantities and units are correctly mapped.
- **Expected Behaviour:** Automatically calculate and display consistent, accurate recipe costs and profit margins across both dashboards after purchase entries, using the applicable inventory costing method.
- **Functional Requirements:** Calculate recipe cost from mapped ingredient quantities, unit conversions and applicable inventory costing method.
  Update recipe costs when ingredient purchase costs change according to existing costing logic.
  Show consistent recipe costs on the Inventory Dashboard and Recipe Dashboard.
  Calculate recipe margins using correct recipe costs; show Data Not Available only when sufficient costing information is genuinely unavailable.
  Investigate recipe costing calculations, purchase cost synchronisation and dashboard data retrieval. Verify against correctly mapped recipes and recorded purchases.
- **Additional Notes:** Related: REQ-012 (Inventory Dashboard Improvements). Reported for all recipes at the affected outlet; outlet name and root cause not yet confirmed. Priority to be decided.

---

## REQ-015 — Reprint Last KOT and Selected KOTs

- Date reported: 2026-12-27
- **Module:** Order Management & Printing
- **Platform:** Web POS and Captain App
- **Type:** Enhancement
- **Priority (sheet):** p0
- **Status (sheet):** Awaiting approval
- **Assigned To (sheet):** Piyush
- **Current Behaviour:** Staff lack a convenient option to reprint the most recently generated KOT or select specific previously generated KOTs for an ongoing order.
- **Expected Behaviour:** Allow staff to reprint the latest KOT for a selected table/order or select and reprint one or multiple original KOTs from that active order without duplicating transactions or kitchen requests.
- **Functional Requirements:** Reprint Last KOT: select the most recently generated ticket for the selected table/order, regardless of the original staff member.
  Selective reprint: list previous KOTs for the active order; allow single or multiple selection. Show KOT number, original generation date/time, items and quantities, variations, add-ons, special instructions and original staff member.
  Route reprints to original kitchen printers, respecting individual station mappings.
  Print REPRINT prominently; retain original KOT number and details without generating a new KOT number.
  Available only for active/ongoing orders and all users with order management access.
  Audit each reprint: original KOT number, reprint date/time, initiating staff member and printer used.
  Do not create duplicate orders or KOT records, deduct inventory again, modify order status or billing amounts, or trigger duplicate KDS preparation requests.
- **Additional Notes:** Priority to be decided. Completed and cancelled orders are outside scope.

---

## REQ-016 — Additional Order Identification on KOT for Running Tables

- Date reported: 2026-12-27
- **Module:** Order Management & Printing
- **Platform:** Web POS and Captain App
- **Type:** Enhancement
- **Priority (sheet):** p0
- **Status (sheet):** Awaiting approval
- **Assigned To (sheet):** Piyush
- **Current Behaviour:** When customers at an existing table order additional dishes, the newly generated KOT does not distinguish an initial order from a subsequent order. Kitchen staff cannot readily identify additional orders that may need preparation priority.
- **Expected Behaviour:** Display a prominent additional-order indication on each subsequent printed KOT against an active table order, enabling kitchen staff to recognise and prioritise preparation.
- **Functional Requirements:** Apply the indication to every subsequent KOT generated against the same active order, irrespective of previous items' preparation or serving status. Do not mark the initial KOT; reset identification for a new order on the same table.
  Support Web POS and Captain App, with restaurant-level enable/disable configuration.
  Show the indication prominently on applicable printed KOTs; retain the original indication alongside REPRINT on reprinted tickets.
  Kitchen staff determine preparation priority; do not automatically reorder the kitchen queue.
  Example: Table 5 initial 3 dishes = normal KOT; second order 1 dish and third order 2 dishes = additional order indication; new customer/order after settlement = normal KOT.
- **Additional Notes:** Product team to decide wording, placement and visual representation. KDS changes out of scope. Related: REQ-015 (Reprint Last KOT and Selected KOTs). Priority to be decided.

---

## REQ-017 — Payment Collection Restricted by Order Status in Postpaid Orders

- Date reported: 2026-12-27
- **Module:** Billing & Order Management
- **Platform:** Web POS and Captain App
- **Type:** Bug
- **Priority (sheet):** P1
- **Status (sheet):** Awaiting approval
- **Assigned To (sheet):** piyush and Abhishek
- **Current Behaviour:** After creating a postpaid order, staff cannot collect payment until they mark the order Ready and then Served, even when food has not actually been prepared or served. This forces incorrect fulfilment status updates and affects kitchen coordination and operational tracking.
- **Expected Behaviour:** Allow collection against an existing postpaid order at any stage after creation, independently of its actual preparation and serving status.
- **Functional Requirements:** Enable Collect Bill immediately after creating an eligible unpaid postpaid order; remove mandatory Ready and Served dependencies.
  Update payment status independently of order fulfilment; mark payment Paid when the full outstanding amount is successfully collected and preserve actual preparation/serving status.
  Allow kitchen preparation and serving to continue normally after payment. Disable collection when the order is already fully paid.
  Retain existing payment methods, billing calculations, and paid-order modification rules; do not introduce unrelated changes.
  Example: Collect ₹1,200 for a newly placed order before food is ready, while the order remains in its actual preparation status.
- **Additional Notes:** Related: REQ-007 (Incorrect Payment Collection Attribution in Real-Time Prepaid Orders). Root cause not confirmed; priority to be decided.

---

## REQ-018 — Multiple Item Cancellation in a Single Order

- Date reported: 2026-12-27
- **Module:** Order Management & Cancellation
- **Platform:** Web POS and Captain App
- **Type:** Enhancement
- **Priority (sheet):** p0
- **Status (sheet):** Awaiting approval
- **Assigned To (sheet):** piyush and Abhishek
- **Current Behaviour:** Staff must cancel items individually when multiple items need removal from an existing order, resulting in repetitive actions. The client has followed up on the requested functionality and asked when it will be available.
- **Expected Behaviour:** Allow staff to select multiple items, specify partial or full cancellation quantities and reasons, and process them together in one action.
- **Functional Requirements:** Allow selection of multiple items in one order with partial or full cancellation quantity per item and a single confirmation.
  Apply a common cancellation reason to all selected items, with individual reason overrides.
  Introduce a separate role-level permission for multiple item cancellation; retain existing individual cancellation permissions.
  Generate one consolidated cancellation KOT per applicable kitchen printer with relevant cancelled items and quantities, following existing printer routing.
  Retain existing cancellation eligibility, refund and settlement rules. Apply current bill recalculation (discounts and taxes), inventory adjustment and KDS update logic to each selected item.
  Maintain item-level cancellation records and reports with quantities, reasons and staff details.
  Example: cancel 1 of 3 Paneer Tikka, 2 of 2 Dal Makhani and 3 of 5 Butter Naan together.
- **Additional Notes:** Client has chased an update and requested expected availability. Product/development teams to confirm implementation status and expected release date; no release date or priority confirmed.

---

## REQ-019 — Printer Agent Settings Reset After Restart or Configuration Refresh

- Date reported: 2026-12-27
- **Module:** Printer Agent & Hardware Integration
- **Platform:** Web POS
- **Type:** Bug
- **Priority (sheet):** P0
- **Status (sheet):** Awaiting approval
- **Assigned To (sheet):** (blank)
- **Current Behaviour:** At Myra Bliss (RID 910), all Printer Agent settings reset to default after PC restart, Printer Agent refresh or restaurant settings updates. In a two-counter setup with different employee IDs, the other counter's printer settings also get reset. Staff must repeatedly enter employee ID, driver name, paper size (80 mm or A4) and other settings.
- **Expected Behaviour:** Retain independent Printer Agent configurations by restaurant ID, employee ID and billing counter/PC, without unintended resets or overwrites.
- **Functional Requirements:** Persist all configured settings, including employee ID, printer driver name, paper size and other printer settings, across PC restarts and Printer Agent refresh/restart.
  Retain printer settings when restaurant settings are updated.
  Maintain independent configurations using the combination of restaurant ID, employee ID and billing counter/PC.
  Ensure configuration changes at one counter do not reset or overwrite another counter's settings; settings should change only when intentionally modified.
  Verify the fix with two counters using different employee IDs, including PC restart, agent refresh and restaurant settings update.
- **Additional Notes:** Reported by Myra Bliss, restaurant ID 910. Investigate configuration persistence, synchronisation and unintended cross-counter overwrites; root cause and priority not yet confirmed.

---

## REQ-020 — Ownly Integration with MyGenie via UrbanPiper

- Date reported: 2026-12-27
- **Module:** Aggregator Integrations
- **Platform:** MyGenie POS
- **Type:** Feature
- **Priority (sheet):** P1
- **Status (sheet):** Awaiting approval
- **Assigned To (sheet):** (blank)
- **Current Behaviour:** MyGenie does not currently support Ownly integration; UrbanPiper reportedly already supports it.
- **Expected Behaviour:** Integrate Ownly through UrbanPiper so restaurants can manage Ownly orders in MyGenie using the existing aggregator workflow.
- **Functional Requirements:** Add Ownly to existing aggregator integration settings alongside Swiggy and Zomato, with restaurant-level configuration.
  Receive Ownly orders directly in MyGenie POS; support incoming notifications, acceptance and order status updates.
  Follow existing KOT and bill printing configurations.
  Support menu, pricing and item availability synchronisation wherever supported by UrbanPiper.
  Display Ownly as a separate channel in applicable sales reports, dashboards and Order Report (Beta).
  Support all other Ownly capabilities available via UrbanPiper; preserve existing aggregator integrations.
- **Additional Notes:** Development team to validate UrbanPiper's Ownly capabilities, API requirements and onboarding process. Integration availability is based on the reported information, not independently verified. Priority to be decided.

---

## REQ-021 — Resend and Copy Payment Link for Postpaid Orders

- Date reported: 2026-12-28
- **Module:** Billing & Payment Management
- **Platform:** Web POS
- **Type:** Enhancement
- **Priority (sheet):** p1
- **Status (sheet):** Awaiting approval
- **Assigned To (sheet):** (blank)
- **Current Behaviour:** After a payment link is sent for a closed postpaid order, staff cannot resend or copy the existing link while payment is pending.
- **Expected Behaviour:** Allow staff to resend the original payment link via the restaurant's configured WhatsApp channel or copy it for manual sharing without creating a new link or order.
- **Functional Requirements:** Provide Resend Payment Link and Copy Payment Link actions for closed postpaid orders with pending payment.
  Resend the original link exclusively via the restaurant's configured WhatsApp channel, to the mobile number recorded against the order; do not allow recipient number changes.
  Copy the original payment link to the clipboard for manual sharing; do not generate a new link.
  Hide both actions once payment is completed or the order is cancelled.
  Retain existing billing and payment gateway workflow.
  Where technically feasible, log resend date/time, staff member and WhatsApp message delivery status when available.
- **Additional Notes:** Order is closed when the payment link is generated; adding items and amount changes are outside scope. Product team to determine expired-link handling. Resend history subject to technical feasibility; priority to be decided.

---

## REQ-022 — Loyalty Points Redemption Option Intermittently Missing in Old POS

- Date reported: 2026-12-29
- **Module:** CRM & Loyalty Management
- **Platform:** Old POS
- **Type:** Bug
- **Priority (sheet):** P0
- **Status (sheet):** Awaiting approval
- **Assigned To (sheet):** Piyush
- **Current Behaviour:** At Hungry, the Redeem Loyalty Points option intermittently fails to appear in the Old POS, even when all customer details are captured, the customer has sufficient points and meets all configured redemption criteria.
- **Expected Behaviour:** Show the loyalty redemption option consistently for eligible customers without requiring staff to switch to New POS or re-enter customer details.
- **Functional Requirements:** Display the loyalty redemption option consistently for eligible customers.
  Retrieve the customer's loyalty balance and validate redemption eligibility correctly.
  Allow staff to redeem points without re-entering customer details or switching to the New POS.
  Retain existing loyalty programme rules and redemption calculations.
- **Additional Notes:** Restaurant: Hungry. Intermittent issue specific to Old POS. Temporary workaround: switch to New POS and re-enter customer details. Investigate customer identification, loyalty data retrieval and eligibility validation. Root cause and priority unconfirmed.

---

## REQ-023 — Itemised Room Accommodation Charges on Customer Bills

- Date reported: 2026-12-29
- **Module:** Room Management & Billing
- **Platform:** A4 and Digital/PDF bills
- **Type:** Enhancement
- **Priority (sheet):** P0
- **Status (sheet):** Awaiting approval
- **Assigned To (sheet):** (blank)
- **Current Behaviour:** Room accommodation charges are displayed in the subtotal and GST section rather than as separate itemised bill lines.
- **Expected Behaviour:** Show accommodation charges as itemised lines alongside F&B items, with room details, nightly rates and separate Room GST and F&B GST.
- **Functional Requirements:** Display room accommodation as separate line items alongside F&B items.
  Include room number, room type, number of nights, nightly rate and accommodation amount excluding GST.
  Use separate line items for nights charged at different rates.
  Include accommodation and F&B amounts in the combined subtotal.
  Display Room GST and F&B GST separately in the tax section; prevent double-counting of charges or GST.
  Retain existing billing and tax calculation logic.
  Apply to A4 and digital/PDF bills only; leave thermal bill formats unchanged.
- **Additional Notes:** Related requirement: REQ-009 – Room Price, Room GST and Total Sales in Order Report (Beta). Priority unassigned.
