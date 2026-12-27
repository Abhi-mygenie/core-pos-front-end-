# Vendor Profile API — role gates and access guards

This is the reference for every field on the employee Vendor Profile response that the POS app uses as a role gate, a screen guard, or a feature switch.

It covers the Flutter app in this repo. The profile is the logged-in vendor employee, not a separate “permissions” API.

Related existing notes:

- Discount UI when the restaurant turns role-based discount on: `docs/ROLE_BASED_DISCOUNT.md`
- This file is the full catalog. That note stays the source for the discount math and the `order-discount-manage` call.

---

## 1. Where the profile comes from

| Step | What happens |
|------|----------------|
| Login | `POST /api/v1/auth/vendoremployee/common-login` (`AppConstants.EMPLOYEE_LOGIN_URI`) |
| Profile | `GET /api/v1/vendoremployee/profile` (`AppConstants.WAITER_PROFILE_URI`) |
| Call site | `AuthRepo.getProfileInfo()` → `AuthController.getProfile()` |
| Parse | `ProfileModel.fromJson` in `lib/data/model/response/profile_model.dart` |
| Memory | `AuthController.profileModel` |
| Disk | SharedPreferences key `employee_profile` (`AppConstants.EMPLOYEEPROFILE`) |
| Write | `AuthController.saveProfileDetail` → `AuthRepo.saveEmpleyeeProfile`, called after a successful login, password reset, or admin “login as restaurant” |
| Read back | Splash calls `AuthController.getProfileDataFromLocal()`, which runs the saved JSON through `ProfileModel.fromJson` again |
| Clear | Employee logout removes `employee_profile` |

Almost every check in the app reads `Get.find<AuthController>().profileModel` after that. A cold start uses the saved copy until the next profile fetch. Parser defaults (`'No'`, empty lists, printer filtering) apply again on that reload.

The response has three layers that the app treats as gates:

1. **Employee fields** on the root object: `role`, `role_name`, `station_role`, `default_user`, `bill_user_view`, `edc_user`, `emp_id`, `category_ids`, `auto_kot_id`, `employee_last_order_id`.
2. **Values inside `role`**. This is one JSON key. Each string in the list is its own permission. The app does not look up a role table. It calls `role.contains('exact-string')`. Matching is case-sensitive.
3. **Restaurant fields** on `restaurants[0]`, including `restaurants[0].settings` and `restaurants[0].payment_types`. These are restaurant switches. Many of them only take effect together with an employee role.

---

## 2. How a check is evaluated

There is no central permission service. Each screen reads the profile and branches.

Typical employee check:

```dart
Get.find<AuthController>().profileModel!.role!.contains('order')
```

Typical restaurant check:

```dart
Get.find<AuthController>().profileModel!.restaurants!.first.isShowTips == 'Yes'
```

Typical combined check (role-based discount):

- If `restaurants[0].settings.role_base_discount` is `'Yes'`, the employee must also have `'discount'` in `role`.
- If the restaurant flag is `'No'`, the role is not required for that UI.

Yes/No flags are compared as the strings `'Yes'` and `'No'`, not as booleans. Missing values fall back to the defaults in `fromJson` (listed on each key below).

### Parser side effects that change access

These happen inside `ProfileModel.fromJson` before any screen runs.

**Billing printer filter.** If any entry in `role`, lowercased, equals `billing`, the parser keeps only `restaurant_printer_new` rows whose `printer_type` is `offline`. Every other login keeps only `online` printers. The bill-printer IP, paper roll, vendor id, and product id are taken from the row whose `area_name` is `BILL` inside that filtered list. A billing user and a waiter can therefore see different printers from the same API payload.

**Station list.** Every `station_role` value is stored uppercased. Later `contains` checks must use the uppercase station name.

**Role list.** `role` values are stored exactly as the API sent them. `'Billing'` and `'bill'` are different permissions. `'Delivery'` and `'delivery_man'` are different permissions.

---

## 3. What screen opens after login

Order matters. The first matching branch wins. Sign-in and splash do not use the same order.

### Sign-in (`lib/view/screens/auth/sign_in_screen.dart`, `_handlePostLogin`)

After `getProfile()` returns 200:

| Order | Condition | Destination |
|------|-----------|-------------|
| 1 | `role` contains `STATION` | If `role` also contains `token_display`, token display home. Otherwise KDS home. |
| 2 | `role` contains `Delivery` | Delivery dashboard |
| 3 | `role` contains `Billing` **or** `bill_user_view == 'Yes'` | Load billing categories and products, then billing dashboard |
| 4 | Otherwise (waiter path) | Load products only if `role` contains `order`. Always load cancel reasons and tables. Then: restaurant type `Restaurant buffet` → buffet home; else if `role` does **not** contain `order` → revenue `PrintReport`; else table-view home |

`Waiter` and `Manager` are not top-level routes on sign-in. A user with neither `STATION`, `Delivery`, nor `Billing`/`bill_user_view` always takes the waiter path.

### Splash (`lib/view/screens/splash/splash_screen.dart`)

Uses the profile saved in SharedPreferences. `role == null` sends the user to sign-in.

| Order | Condition | Destination |
|------|-----------|-------------|
| 1 | `restaurants[0].restaurant_type == 'Restaurant buffet'` | Buffet home. This runs **before** any role check. |
| 2 | `role` contains `Waiter` **or** `Manager` | If `bill_user_view == 'Yes'` or `order_payment_type == 'prepaid'`, beach billing. Else if `role` lacks `order`, `PrintReport`. Else table-view home. Logo: waiter without `order` but with `bill` gets the cashier logo; `report` gets the owner logo; otherwise waiter or manager logo. Submenu index is `2` when `order` is missing, else `1`. |
| 3 | `role` contains `Delivery` | Delivery dashboard |
| 4 | `role` contains `STATION` | `token_display` → token home, else KDS |
| 5 | `role` contains `Billing` | Billing dashboard |
| 6 | Anything else | Sign-in |

### Password reset (`lib/view/screens/forget/employee_reset_password.dart`)

After the new password is saved and the profile is fetched again: `STATION` → KDS (no `token_display` branch), `Delivery` → delivery dashboard, `Billing` → billing dashboard, `bill_user_view == 'Yes'` → beach billing, otherwise table view. This path does not send a user without `order` to `PrintReport`, and it does not route `Restaurant buffet` to the buffet home.

### Admin “login as restaurant” (`lib/view/screens/admin/admin_dashboard_screen.dart`)

Same idea as sign-in: `STATION` → KDS, `Delivery` → delivery, then billing if `Billing` or `bill_user_view == 'Yes'` or `order_payment_type == 'prepaid'`, otherwise buffet type, then `PrintReport` when `order` is absent, otherwise table view.

---

## 4. Employee-level keys

These are root fields on the profile JSON.

### 4.1 `role`

| | |
|--|--|
| **JSON key** | `role` |
| **Dart field** | `ProfileModel.role` (`List<String>?`) |
| **Default** | Empty list when the key is null. Splash treats a null list as “not logged in” and opens sign-in. |
| **Purpose** | The employee’s permission list. Every in-app role gate that is not a restaurant switch reads this list. |
| **How it is used** | `role.contains('<exact token>')`. One employee can hold many tokens at once (`Waiter` + `order` + `bill` + `printer`). |
| **Source** | Root of `GET /api/v1/vendoremployee/profile`. Each element is stored with `toString()`. |
| **Storage** | In memory on `AuthController.profileModel`. Persisted inside the `employee_profile` JSON. |
| **Implementation** | Login, splash, drawers, order cards, payment screens, KDS, reports, inventory. The tokens are listed in section 5. |
| **Dependencies** | Often combined with order status (`fOrderStatus`), `orderType`, `isDeliveryAssign`, `orderEditAccess`, `billPrint`, and `restaurants[0].settings`. |

Section 5 is the full list of tokens the app actually checks.

### 4.2 `role_name`

| | |
|--|--|
| **JSON key** | `role_name` |
| **Dart field** | `ProfileModel.roleName` |
| **Default** | `null` |
| **Purpose** | Names the kitchen station this employee belongs to (for example BAR, KITCHEN). It is an identity, not a permission token. |
| **How it is used** | Compared, usually uppercased, to a food line’s `station`, to `stationOrderStatus['<ROLE>']`, and to `restaurantPrinterNew[].areaName`. Also sent to KDS APIs as `role_name`. |
| **Source** | Root `role_name`. |
| **Storage** | `profileModel.roleName`, inside `employee_profile`. |
| **Implementation** | `lib/controller/kds_controller.dart`, `lib/view/screens/KDS/home/kds_home_screen.dart`, `lib/view/screens/KDS/home/widget/Kds_order_list.dart`, `lib/view/screens/KDS/home/widget/kds_tablet_home_view.dart`, `lib/view/screens/KDS/home/widget/order_type_listview.dart`, `lib/data/repository/kds_repo.dart`, `lib/view/screens/token_display/token_display.dart` |
| **Dependencies** | Station printing (`printing_option == 'Station'`), order `fOrderStatus`, and the station string on each food line. A KDS user whose `role_name` does not match an item’s station does not see that item on the station list. |

This is separate from the `Manager` / `Waiter` query parameter that some repos build from `role.contains('Manager')`. That query param is also named `role_name`, but its value is the word `Manager` or `Waiter`, not this profile field.

### 4.3 `station_role`

| | |
|--|--|
| **JSON key** | `station_role` |
| **Dart field** | `ProfileModel.stationRole` |
| **Default** | Empty list |
| **Purpose** | Lists the kitchen stations a buffet employee is allowed to see. |
| **How it is used** | When `role` contains `Buffet`, an order line is kept only if `stationRole.contains(food.station)`. Values are uppercased at parse time. |
| **Source** | Root `station_role` array. |
| **Storage** | `profileModel.stationRole`, inside `employee_profile`. |
| **Implementation** | `lib/controller/buffet_controller.dart` |
| **Dependencies** | Requires `role` to contain `Buffet`. Without that token, this list is not applied. |

### 4.4 `default_user`

| | |
|--|--|
| **JSON key** | `default_user` |
| **Dart field** | `ProfileModel.defaultUser` |
| **Default** | `'No'` |
| **Purpose** | Marks the employee who owns fixed-station printing for the restaurant. |
| **How it is used** | `defaultUser == 'Yes'` together with `printing_option == 'Fixed'`. That user receives socket auto-KOT and local print. A user who is not the default user calls `callApiFixedStation` instead of printing locally. |
| **Source** | Root `default_user`. |
| **Storage** | `profileModel.defaultUser`, inside `employee_profile`. |
| **Implementation** | `lib/controller/kds_controller.dart`, `lib/view/base/select_print_dialog.dart`, `lib/view/screens/pos/beach_billing/beach_home_screen.dart`, `lib/view/screens/new_ui/online_delivery_mode/online_delivery_mode_UI.dart`, `lib/view/screens/waiter/collect_payment/widget/payment_method_tab.dart`, `lib/view/screens/waiter/tablet_screen/payment_tab/tablet_payment_method.dart` |
| **Dependencies** | `restaurants[0].printing_option` (`Fixed`, `Waiter`, or `Station`), `print_kot`, `emp_id` (cancel-by and “this waiter’s order”), and often `role` containing `Manager`. |

### 4.5 `bill_user_view`

| | |
|--|--|
| **JSON key** | `bill_user_view` |
| **Dart field** | `ProfileModel.billingUserView` |
| **Default** | `'No'` |
| **Purpose** | Puts an employee into the billing experience without requiring the `Billing` role token. |
| **How it is used** | `billingUserView == 'Yes'` is OR-ed with `role.contains('Billing')` on sign-in (`_isBillingUser`). On splash and admin login it is also OR-ed with `order_payment_type == 'prepaid'`, which opens beach billing instead of the normal waiter home. POS cart then opens `BillingViewCheckout` rather than the waiter cart. |
| **Source** | Root `bill_user_view`. |
| **Storage** | `profileModel.billingUserView`, inside `employee_profile`. |
| **Implementation** | `lib/view/screens/auth/sign_in_screen.dart`, `lib/view/screens/splash/splash_screen.dart`, `lib/view/screens/admin/admin_dashboard_screen.dart`, `lib/view/screens/forget/employee_reset_password.dart`, `lib/view/screens/waiter/waiter_product_list/pos_screen.dart`, `lib/view/screens/waiter/tablet_screen/tablet_product_list/tablet_waiter_product_list.dart` |
| **Dependencies** | Sign-in ignores prepaid for this decision (that check is commented out). Splash and admin login still treat prepaid as a billing route. |

### 4.6 `edc_user`

| | |
|--|--|
| **JSON key** | `edc_user` |
| **Dart field** | `ProfileModel.isEdcUser` |
| **Default** | `'No'` |
| **Purpose** | Chooses the card/UPI terminal path for this employee. |
| **How it is used** | When the selected payment mode is card or UPI and the restaurant EDC config is Pine Labs: `edc_user == 'Yes'` starts `PineLabsService.startPayment` on the device. `No` sends the server EDC payload (Razorpay / merchant token fields) instead. |
| **Source** | Root `edc_user`. |
| **Storage** | `profileModel.isEdcUser`, inside `employee_profile`. |
| **Implementation** | `lib/view/screens/waiter/collect_payment/widget/payment_method_tab.dart` (tablet payment tab mirrors the same branch) |
| **Dependencies** | `restaurants[0].edc` (`EDCResponse`). The flag does nothing for cash or when the restaurant has no Pine Labs EDC config. |

### 4.7 `emp_id`

| | |
|--|--|
| **JSON key** | `emp_id` |
| **Dart field** | `ProfileModel.empId` |
| **Default** | `null` |
| **Purpose** | Identifies this employee so the app can limit orders, prints, and delivery actions to that person. |
| **How it is used** | Compared with `order.waiterId`, `order.deliveryManId`, `order.employeeId`, and food status. New-order toasts and prints fire for the matching waiter. Delivery lists keep orders assigned to this id when `delivery_man` is set. Aggregator auto print runs only when `auto_kot_id` contains this id. Offline order ids are built as `{restaurantId}/{empId}/{sequence}`. |
| **Source** | Root `emp_id`. |
| **Storage** | `profileModel.empId`, inside `employee_profile`. |
| **Implementation** | `lib/controller/kds_controller.dart`, `lib/controller/delivery_man_controller.dart`, `lib/controller/swiggy_controller.dart`, `lib/view/screens/new_ui/home/order_view.dart`, `lib/view/screens/waiter/home/widget/waiter_order_list.dart`, `lib/view/screens/waiter/home/widget/category_wise_orderlist.dart`, `lib/view/screens/schedule_order/schedule_order.dart`, `lib/view/screens/billing/checkout_screen.dart` |
| **Dependencies** | `role` tokens `Manager`, `delivery_man`, `show_online_order`, `assign_online_order`; restaurant `delivery_assign`; `default_user`; `auto_kot_id`. Older waiter-home filters on `emp_id` are commented out and do not run. |

### 4.8 `category_ids`

| | |
|--|--|
| **JSON key** | `category_ids` |
| **Dart field** | `ProfileModel.categoryIds` (`List<int>`) |
| **Default** | Empty list |
| **Purpose** | Limits which menu categories this employee can sell. |
| **How it is used** | A category is shown only when `categoryIds.contains(category.id)`. Categories named `CHECK IN` (case-insensitive on the popular list) are dropped even if the id is present. |
| **Source** | Root `category_ids`. |
| **Storage** | `profileModel.categoryIds`, inside `employee_profile`. |
| **Implementation** | `lib/controller/restaurant_controller.dart` (POS category list and popular categories). `lib/controller/product_controller.dart` also reads the profile category list when building product scope. |
| **Dependencies** | The category API must return the category. An empty `category_ids` list shows no POS categories. |

### 4.9 `auto_kot_id`

| | |
|--|--|
| **JSON key** | `auto_kot_id` |
| **Dart field** | `ProfileModel.aggregatorAutoKotId` (`List<int>`) |
| **Default** | Empty list |
| **Purpose** | Allow-list of employee ids that may auto-print aggregator KOT and bills. |
| **How it is used** | Auto print runs only when `aggregatorAutoKotId.contains(profileModel.empId)` and the matching settings flag is on. |
| **Source** | Root `auto_kot_id`. |
| **Storage** | `profileModel.aggregatorAutoKotId`, inside `employee_profile`. |
| **Implementation** | `lib/controller/swiggy_controller.dart` |
| **Dependencies** | `settings.aggregator_auto_kot`, `settings.aggregator_auto_bill`, `settings.aggregator_auto_bill_stage`, plus order `foodStatus` / `fOrderStatus`. If this employee’s id is not in the list, those restaurant flags do not print on this device. |

### 4.10 `employee_last_order_id`

| | |
|--|--|
| **JSON key** | `employee_last_order_id` |
| **Dart field** | `ProfileModel.lastOrderId` |
| **Default** | `''` |
| **Purpose** | Seeds the next offline order number for this employee. |
| **How it is used** | `generateOrderId` in billing checkout: empty string starts the sequence at `1`; otherwise the trailing number is incremented. The id pattern is `{restaurantId}/{empId}/{padded}`. |
| **Source** | Root `employee_last_order_id`. |
| **Storage** | `profileModel.lastOrderId`, inside `employee_profile`. Local last-order storage can override it once the device has placed an order. |
| **Implementation** | `lib/view/screens/billing/checkout_screen.dart` |
| **Dependencies** | `emp_id` and restaurant id. This does not hide a screen. It decides which order id the device is allowed to issue next. |

### 4.11 `pos` — parsed, not a gate

| | |
|--|--|
| **JSON key** | `pos` |
| **Dart field** | `ProfileModel.isPOS` |
| **Status** | Stored on the model. No screen in `lib/` reads `profileModel.isPOS` to allow or block anything. |

---

## 5. Every permission string inside `role`

There are **57** distinct strings the app checks with `role.contains(...)`. Spelling and case are the contract. The backend must send these exact strings.

Source and storage for every row below are the same as section 4.1: JSON `role` → `ProfileModel.role` → `AuthController.profileModel` and SharedPreferences `employee_profile`.

“Present” means the string is in the list. “Absent” means the check fails and the control or route is the other branch.

### 5.1 Routes and identity

| Token | Present | Absent | Where |
|-------|---------|--------|-------|
| `STATION` | KDS or token-display home | Waiter, billing, or delivery path | Sign-in, splash, admin dashboard, password reset |
| `token_display` | With `STATION`, opens token display instead of KDS | Standard KDS home | Sign-in and splash only. Password reset always opens KDS for `STATION`. |
| `Delivery` | Delivery dashboard | Other home | Sign-in, splash, admin dashboard, password reset. Capital D. This is the job, not the order type `delivery`. |
| `Billing` | Billing dashboard and billing product load (`loginType: 'Billing'`) | Waiter path, unless `bill_user_view` is `Yes` | Sign-in, splash, admin dashboard, password reset. Also triggers the offline-printer filter because the parser lowercases the token. |
| `Waiter` | On splash, enters the waiter/manager branch and picks the waiter or cashier logo | On splash, does not enter that branch unless `Manager` is also present. Sign-in does not require this token. | `splash_screen.dart`, `employee_reset_password.dart`, `admin_dashboard_screen.dart` |
| `Manager` | Broader order visibility, assignee names, merge/confirm bypass, and API query `role_name=Manager` | Those calls send `role_name=Waiter`. Order lists stay waiter-scoped. | `lib/data/repository/kds_repo.dart`, `lib/data/repository/buffet_repo.dart`, `lib/controller/kds_controller.dart`, `lib/view/screens/resturant_config/controller/aggregator_setup_controller.dart` (`isOwner`), waiter order lists, schedule orders, drawers |
| `Owner` | Owner logo when admin login also has `report` or `report_summery` | Other logos | `admin_dashboard_screen.dart` only |
| `order` | Table-view home, product load on login, order actions, drawer order tiles, submenu index 1 | `PrintReport` as the home screen on sign-in, splash, and admin login; submenu index 2; product catalog is not loaded on sign-in | Widespread. This is the main “can take orders” gate. |
| `bill` | Collect / pay / bill buttons, and the cashier logo when the user is a `Waiter` without `order` | Those buttons stay hidden | Drawers and order cards. Lowercase. Not the same as `Billing`. |
| `Buffet` | Buffet station socket filtering and the station order-list API | Standard buffet list endpoint | `buffet_controller.dart`, Hyatt buffet screens. The buffet **home route** is `restaurant_type == 'Restaurant buffet'`, not this token. |

**`Manager` request shape.** `kds_repo.dart` and `buffet_repo.dart` append `?role_name=Manager` or `?role_name=Waiter` based on `role.contains('Manager')`. That changes which orders the API returns.

### 5.2 Order actions

These run on the order card after the user is already inside table view, schedule orders, or the online-delivery UI. The same checks are duplicated in `waiter_order_list.dart`, `category_wise_orderlist.dart`, and `schedule_order.dart`.

| Token | What it opens or allows | Extra conditions |
|-------|-------------------------|------------------|
| `order_edit` | Edit button while the order is not in status 2 | Status 2 (served / closed for edit) requires `order` instead. See the ternary `fOrderStatus == 2 ? 'order' : 'order_edit'`. |
| `order_edit_access` | May edit an order after the bill has been printed | Only matters when `settings.order_edit_access == 'Yes'` and `billPrint == 'Yes'`. Logic is `OrderList.isEditLocked` in `get_waiter_order_list_response.dart`: locked when the setting is on, the bill is printed, and this token is missing. |
| `order_cancel` | Cancel item and cancel order | Also needs `cancle_post_serve` for post-serve cancel, and is blocked when a payment link was sent, the order is a child of a parent order, or food status is outside the allowed range. |
| `confirm_order` | See and confirm unconfirmed orders (`fOrderStatus == 7`) | Restaurant `confirm_order_show_tab` changes whether those orders appear in the normal list. |
| `Ready` | Ready-status action on the order card | Hidden when the token is missing. Capital R. |
| `merge_table` | Merge-table control | Also depends on order status. `Manager` can bypass some of the same checks. |
| `transfer_table` | Move an order to another table | Disabled when missing. |
| `food_transfer` | Move items between orders | The control is shown only when the contains check is true. |
| `delivery_man` | Delivery tab shows only orders assigned to this `emp_id` | Requires `delivery_assign == 'Yes'`. |
| `show_online_order` | See online delivery orders even when they are not assigned to this employee | Used when `delivery_assign == 'Yes'` and `delivery_man` did not match. |
| `assign_online_order` | Edit and collect-payment actions on a delivery order | Required only when `delivery_assign == 'Yes'` and `orderType == 'delivery'`. Other order types skip this check. |
| `table_view` | Call the table-view order-list API and apply live socket table updates | `online_delivery_mode_UI.dart`, `kds_controller.dart`. Missing token skips that fetch. |
| `order_unpaid` | Unpaid-order actions on paid, tab, and room flows | `show_paid_order_content.dart`, `tab_order_content.dart` |
| `update_payment` | Change payment on an already paid order | `show_paid_order_content.dart` |
| `print_icon` | Extra print icon on schedule orders | `schedule_order.dart` |
| `whatsapp_icon` | WhatsApp share control on the order card | `waiter_order_list.dart`, `category_wise_orderlist.dart`, `schedule_order.dart` |
| `BAR` | KDS tab label “Making” instead of “Cooking” | `kds_home_screen.dart`, `kds_tablet_home_view.dart`. Does not change the route. |

### 5.3 Money, print, and discount

| Token | What it opens or allows | Extra conditions |
|-------|-------------------------|------------------|
| `printer` | Print bill, KOT, and receipt buttons | Often also requires a printable order status. |
| `clear_payment` | Clear / reset payment fields on checkout and payment tabs | Some of those buttons also show when `bill` is present (`bill` OR `clear_payment`). |
| `discount` | Edit discount fields | If `settings.role_base_discount == 'Yes'`, this token is required. If that flag is `'No'`, discount stays available without this token. The Apply checkbox on collect bill / pay later needs **both** the flag and this token. Coupon already applied, and restaurant `discount_type == 'No'`, still hide the fields. See `docs/ROLE_BASED_DISCOUNT.md`. |
| `complementary_food` | Complementary-item controls on collect payment, checkout, and pay later | Separate from the restaurant flag `complementary`, which hides prices. |

### 5.4 Reports

Drawer and report screens share these checks. Primary files: `lib/view/screens/revenue_report/print_report.dart`, `lib/view/screens/report_summary/report_summary.dart`, `lib/view/screens/hyatt/home_screen.dart`, `lib/view/screens/new_ui/online_delivery_mode/online_delivery_mode_UI.dart`, waiter / tablet / beach / employee home drawers.

| Token | Section it shows |
|-------|------------------|
| `report` | Main revenue / report entry. Also selects the owner logo on splash when the user is in the waiter/manager branch and is not a `Waiter`. |
| `report_summery` | Report summary entry. Spelling is `summery` in the API string. Also used for the owner logo on admin login. |
| `revenue_report` | Revenue report menu row |
| `revenue_report_average` | Average-revenue block inside report summary |
| `sales_report` | Sales charts in report summary |
| `cancellation_report` | Cancellation block in report summary |
| `consumption_report` | Consumption block in report summary |
| `waiter_revenue_report` | Waiter-wise revenue |
| `wastage_report` | Wastage report |
| `pl_report` | Profit and loss report |
| `sattle_report` | Settlement / day-settle sections inside `PrintReport`. Spelling is `sattle_report`. |
| `expence` | Expense module. Spelling is `expence`. |
| `aggregator` | Swiggy / Zomato order fetch, aggregator menu, and aggregator report sections. On KDS, fetch also depends on `def_ord_status == 1`. |
| `swiggy_zomato_price` | Order amount on Swiggy / Zomato cards and the date-wise aggregator list. Without it the price text is omitted. |

Missing a report token hides that tile. It does not log the user out. A user with no `order` token is sent to `PrintReport` on sign-in, and then these tokens decide which blocks inside that screen exist.

### 5.5 Back office

Same drawer cluster as the reports (Hyatt home, online delivery mode, `PrintReport`, waiter and tablet home).

| Token | Screen or action |
|-------|------------------|
| `menu` | Menu management |
| `employee` | Employee management |
| `inventory` | Inventory module |
| `customer_management` | CRM / customer management |
| `coupon` | Coupon setup |
| `Loyalty` | Loyalty setup. Capital L. |
| `restaurant_settings` | Restaurant settings |
| `delivery_management` | Delivery management |
| `printer_management` | Printer management |
| `table_management` | Table management |
| `virtual_wallet` | Wallet controls inside customer management (`customer_management.dart`) |
| `physicalqty_master` | Shows the physical-quantity master fields on add-stock, and sends `physicalqty_master: true` on the stock POST body (`inventory_controller.dart`, `add_stock_screen.dart`). Absent sends `false` and hides those fields. |

---

## 6. Restaurant keys that gate behavior

All of these live on `restaurants[0]` inside the same profile response. The app reads `profileModel.restaurants!.first` (or `?.first`). They are stored in the same `employee_profile` blob.

Defaults below are the `Restaurant.fromJson` fallbacks.

### 6.1 Navigation and order modes

| JSON key | Dart field | Default | Gate |
|----------|------------|---------|------|
| `restaurant_type` | `restaurantType` (also copied to `resturantType`) | `'Restaurant'` | `Restaurant buffet` sends splash, sign-in waiter path, admin login, cart, and table APIs down the buffet route. Other values stay on table view / normal reports. Splash checks this **before** role. |
| `order_payment_type` | `isOrderPaymentType` | `'both'` | `prepaid` on splash and admin login opens beach billing (together with `bill_user_view`). Checkout uses it to pick service charge and the prepaid vs postpaid flow. `postpaid` and `both` stay on the normal collect path. |
| `dine_in` | `isDineIn` | `'Yes'` | `'Yes'` shows the dine-in table option and the Dine In tab. |
| `delivery` | `delivery` (`bool`) | true only when the JSON string is `'true'` | Adds the Delivery pseudo-table and the delivery tab on KDS and online UI. |
| `take_away` | `takeAway` (`bool`) | true only when the JSON string is `'true'` | Adds the Take Away pseudo-table and tab. |
| `def_ord_status` | `defOrdStatus`, also copied onto `showOrderStatus` | none | Integer `1`, `2`, or `5` picks the initial KDS sub-tab, whether the Swiggy tab loads, and the status threshold sent to station order APIs. |
| `confirm_order_show_tab` | `isShowOrderConfirmTab` | `'No'` | When `'No'`, unconfirmed orders (`fOrderStatus == 7`) follow the normal list rules instead of a separate confirm tab. Interacts with the `confirm_order` role. |
| `search_by` | `searchBy` (`List<String>`) | `[]` | Order search boxes include a field only when the list contains `table no`, `order id`, `user id`, or `phone no`. |
| `settelment_report` | `settelmentReport` | `'No'` | `'Yes'` shows Day Closing / Settlement in the drawer (`hyatt/home_screen.dart`, `print_report.dart`). Spelling is `settelment_report`. |
| `show_popular_category` | `isShowPopularCategory` | `'Yes'` | `'Yes'` fetches and shows popular foods on home, schedule, buffet, and online UI. |

### 6.2 Who can see which orders

| JSON key | Dart field | Default | Gate |
|----------|------------|---------|------|
| `delivery_assign` | `isDeliveryAssign` | `'No'` | `'Yes'` turns on assigned-delivery filtering. Then `delivery_man` limits the list to `emp_id == deliveryManId`, `show_online_order` shows unassigned online orders, and `assign_online_order` is required to edit or collect a delivery order. `'No'` shows delivery orders without those role checks. |
| `cancle_post_serve` | `isPreCancel` | `'Yes'` | `'Yes'` allows item cancel after serve when food status is in `0..2`, and only if `role` contains `order_cancel`. Spelling is `cancle_post_serve`. |
| `billing_emp` | `isShowEmpList` | `'Yes'` | `'Yes'` loads the employee list before billing and beach home. `'No'` skips that list. |

### 6.3 Printing

| JSON key | Dart field | Default | Gate |
|----------|------------|---------|------|
| `printing_option` | `printingOption` | `'Waiter'` | `Fixed` prints on the `default_user`. `Waiter` prints on the waiter device. `Station` prints by `role_name` / station area. Read together with `default_user` and `emp_id`. |
| `print_kot` | `printKot` | `'Yes'` | `'Yes'` allows socket-driven KOT reprint on status updates and on checkout / walk-in edit. |
| `billing_auto_bill_print` | `isAutoBillPrintBilling` | `'No'` | `'Yes'` auto-prints the bill after payment on collect, pay later, beach checkout, prepaid collect, and checkout init. |
| `show_address_on_bill` | `isShowAddressKot` | `'Yes'` | `'Yes'` includes the address block on bill and KOT bytes (`print_byte_convert.dart`, `windows_byte_convert.dart`). |
| `list_serve_item` | `listServeItem` | `'Fixed'` | `'Fixed'` uses the fixed serve-item list height and layout on delivery and KDS item widgets. Any other value uses the dynamic layout. |

`printing_in_kds` (`showPrintInKds`, default `'Yes'`) and `voice_in_kds` (`showVoiceInKds`, default `'Yes'`) are parsed and can be saved from restaurant config. No order or KDS screen in `lib/` currently branches on them.

### 6.4 Payment methods

| JSON key | Dart field | Default | Gate |
|----------|------------|---------|------|
| `pay_upi` | `payUpi` | `'No'` | `'Yes'` shows UPI on collect, billing, beach, and prepaid, and shows the UPI column on settlement reports. |
| `pay_cash` | `payCash` | `'No'` | Same for cash. |
| `pay_cc` | `payCC` | `'No'` | Same for card. |
| `pay_tab` | `payTab` | `'No'` | Same for tab. |
| `payment_types` | `paymentModes` | `[]` | Each object is a payment method. `prepaid` and `postpaid` are ints, default `1`. On collect payment, `isPostpaid == 0` hides that method for a postpaid bill. Room bills and delivery / take-away bills hide methods that are not allowed for that order type. |
| `dynamic_upi_value` | `dynamicUpiValue` | `'Yes'` | `'No'` builds the UPI URI with amount `0` (static QR). `'Yes'` puts the bill amount in the QR. |
| `show_user_gst` | `showUserGst` | `'No'` | `'Yes'` shows the customer GST field on collect, payment tabs, pay later, and the print dialog. The copy under `settings.show_user_gst` is parsed and not read. |
| `gst_status` | `gstStatus` | `'false'` (string) | String `'true'` turns on GST calculation in checkout, the edit-food dialog, and report totals. |
| `total_round` | `isTotalRound` | `'No'` | `'Yes'` rounds the payable total on checkout, collect, pay later, and reports. |

### 6.5 Charges, rooms, and hotel check-in

| JSON key | Dart field | Default | Gate |
|----------|------------|---------|------|
| `tip` | `isShowTips` | `'No'` | `'Yes'` shows the tip field on checkout, collect, pay later, billing checkout, and reports. |
| `surcharge` | `isSurcharge` | `'No'` | `'Yes'` shows surcharge on checkout. |
| `service_charge` | `serviceCharge` | none | Together with `auto_service_charge == 'Yes'`, and when the order is not delivery or take-away, checkout and collect pre-fill the service charge. |
| `auto_service_charge` | `autoServiceCharge` | `'No'` | See the row above. Files: collect payment, pay later, checkout, billing checkout, prepaid collect, beach checkout, split table. |
| `complementary` | `isComplementry` | `'No'` | `'Yes'` hides item prices and shows complementary UI on POS, buffet, and walk-in. This is the restaurant switch. The role token `complementary_food` is a separate gate on the payment screens. |
| `room` | `showRoom` | `'No'` | `'Yes'` shows the room order tab, room payment methods, drawer room entries, settlement room columns, and the room type on KDS. |
| `guest_details` | `guestDetail` | none | `'Yes'` shows the guest section on check-in. |
| `booking_details` | `bookingDetail` | `'No'` | `'Yes'` shows booking type and dates on check-in. |
| `room_gst_applicable` | `roomGstApply` | `'No'` | Anything other than `'Yes'` skips room GST on check-in pricing. `'Yes'` applies `room_gst`. |
| `member_id` | `isShowMemberId` | `'No'` | `'Yes'` shows the member-id field on checkout. |
| `show_ac_non_menu` | `isShowAcNonAcMenu` | `'No'` | `'Yes'` shows the AC / Non-AC menu toggle on waiter POS and buffet food lists. |
| `food_level_notes` | `foodLevelNotes` | `'No'` | `'Yes'` shows the notes field and forces the product bottom sheet instead of quick-add on the walk-in grid. |
| `show_food_varriance` | `foodWithVariance` | `'No'` | `'Yes'` uses the variation / add-on label layout in edit dialogs, delivery items, and KOT bytes. Spelling is `show_food_varriance`. |
| `inventory` | `isShowInventory` | `'No'` | Sent on the place-order body so the server can enforce stock. The inventory **screen** is gated by the role token `inventory`, not by this flag. |
| `inventory_negative` | `isNegativeInventory` | `'No'` | Sent on the same place-order body. `'Yes'` tells the server negative stock is allowed. |

`room_price` on the restaurant and `pos_system` are parsed. Screens do not branch on them. Room price on an order comes from the order’s own `roomInfo`, not from this profile field.

---

## 7. `restaurants[0].settings` keys that gate behavior

Parsed by `Settings.fromJson`. Read as `profileModel.restaurants!.first.settings`.

| JSON key | Dart field | Default | Gate |
|----------|------------|---------|------|
| `role_base_discount` | `isRoleBaseDiscount` | `'No'` | `'Yes'` makes discount editing require `role` to contain `discount`. `'No'` leaves discount open to anyone who already passed the other discount rules. Full rules: `docs/ROLE_BASED_DISCOUNT.md`. |
| `is_coupon` | `isCoupon` | `'No'` | `'Yes'` shows the coupon block on checkout, collect, and pay later. |
| `is_loyality` | `isLoyality` | `'No'` | `'Yes'` shows loyalty redemption and applies loyalty after the customer lookup. Spelling is `is_loyality`. |
| `is_customer_wallet` | `isCustomerWallet` | `'No'` | `'Yes'` fetches wallet balance and shows wallet as a tender. |
| `aggregator_auto_kot` | `aggregatorAutoKot` | none (`null` if missing) | `'Yes'` plus `auto_kot_id` containing `emp_id` auto-prints KOT on aggregator status updates. |
| `aggregator_auto_bill` | `aggregatorAutoBill` | none | `'Yes'` with the same employee allow-list auto-prints the bill. |
| `aggregator_auto_bill_stage` | `aggregatorAutoBillStage` | none | Which status triggers the bill: `Acknowledged` or `Ready`. |
| `auto_dispatch` | `autoDispatch` | `'No'` | Forwarded on place-order as `auto_dispatch`. The server decides dispatch. The client does not hide a button on this flag. |
| `auto_paid` | `autoPaid` | `'No'` | `'Yes'` changes the table-list API (buffet vs all tables), keeps non-`TB` tables in the local cache, defaults payment to cash, hides manual payment entry, and uses the prepaid place-order URL. Some of the hidden payment UI also requires `role` to contain `clear_payment`. |
| `use_token` | `useDisplayToken` | `'No'` | `'Yes'` shows `restaurantOrderId (tokenNo)` on KDS cards, waiter order cards, and paid-order headers. |
| `cancel_note_mandatory` | `cancelNoteMandatory` | `'No'` | Lowercased `'yes'` blocks cancel submit until a reason is entered (`cancel_order_dialog.dart`). |
| `order_edit_access` | `orderEditAccess` | `'No'` | `'Yes'` locks edits after `billPrint == 'Yes'` unless `role` contains `order_edit_access`. See `OrderList.isEditLocked`. |
| `restaurant_for` | `restaurantFor` | `null` | Lowercased `food_court` shows station GST fields in printer management. |
| `short_code` | `shortCode` | `'No'` | `'Yes'` searches products by item code, `'No'` by name, `'Both'` by either. Waiter POS and tablet POS. |
| `kot_language` | `language` | `'English'` | `'english'` uses the Latin bill font. `'gujarati'` uses the Gujarati font on the Windows print path. |

`print_bill_customer_copy` (`printBillCustomerCopy`, default `'No'`) is parsed. The call sites that would print a customer copy are commented out, so it is not an active gate.

`settings.show_user_gst` is parsed and unused. The live GST-field gate is `restaurants[0].show_user_gst`.

---

## 8. Keys that look like gates but are not

Checked in `lib/` and not used to allow or block a screen or action:

| JSON key | Dart field | Why it is listed |
|----------|------------|------------------|
| `pos` | `isPOS` | Parsed only |
| `pos_system` | `posSystem` | Parsed only |
| `printing_in_kds` | `showPrintInKds` | Saved from restaurant config, not read by KDS UI |
| `voice_in_kds` | `showVoiceInKds` | Same |
| `room_price` | `roomPrice` on the restaurant | Order room price comes from the order payload |
| `settings.show_user_gst` | `Settings.showUserGst` | The restaurant-level `show_user_gst` is the one that is checked |
| `settings.print_bill_customer_copy` | `printBillCustomerCopy` | Only commented call sites |

Name, phone, address, tax percentages, logo, FSSAI, printer IP, and Razorpay keys are configuration or display data. They are omitted here except where a flag above uses them as a condition (EDC config with `edc_user`, UPI id with `dynamic_upi_value`).

---

## 9. Combinations that are easy to misread

| If you change… | Also check… | Because |
|----------------|-------------|---------|
| `role` contains `Billing` | Printer list | Parser keeps offline printers only for a billing login |
| `bill_user_view` | Splash vs sign-in | Sign-in opens the billing dashboard. Splash opens beach billing, and also does that for `order_payment_type == prepaid` |
| `order` missing | Home screen | Sign-in, splash, and admin login open `PrintReport` instead of table view |
| `restaurant_type == Restaurant buffet` | Splash | Buffet wins even when the role would otherwise be KDS, delivery, or billing |
| `delivery_assign` | `delivery_man`, `show_online_order`, `assign_online_order`, `emp_id` | The three role tokens do nothing while assign is `No` |
| `order_edit_access` setting | `order_edit_access` role and `billPrint` | The setting locks everyone who lacks the role, after the bill is printed |
| `role_base_discount` | `discount` role | Flag `No` means the role is ignored. Flag `Yes` means the role is required |
| `aggregator_auto_kot` / `aggregator_auto_bill` | `auto_kot_id` and `emp_id` | Auto print runs only on devices whose employee id is in the allow-list |
| `printing_option == Fixed` | `default_user` | Only the default user prints locally |
| `printing_option == Station` | `role_name` | Items print and display only for the matching station |
| `STATION` + `token_display` | Password-reset route | Sign-in and splash honor `token_display`. Password reset sends every station user to KDS |

---

## 10. File index

| Area | Files |
|------|--------|
| Parse | `lib/data/model/response/profile_model.dart` |
| Fetch and store | `lib/data/repository/auth_repo.dart`, `lib/controller/auth_controller.dart`, `lib/util/app_constants.dart` (`WAITER_PROFILE_URI`, `EMPLOYEEPROFILE`) |
| Login route | `lib/view/screens/auth/sign_in_screen.dart` |
| Cold start route | `lib/view/screens/splash/splash_screen.dart` |
| Password-reset route | `lib/view/screens/forget/employee_reset_password.dart` |
| Admin impersonation route | `lib/view/screens/admin/admin_dashboard_screen.dart` |
| Order action gates | `lib/view/screens/waiter/home/widget/waiter_order_list.dart`, `lib/view/screens/waiter/home/widget/category_wise_orderlist.dart`, `lib/view/screens/schedule_order/schedule_order.dart` |
| Edit lock | `lib/data/model/response/get_waiter_order_list_response.dart` (`isEditLocked`) |
| Drawers and reports | `lib/view/screens/hyatt/home_screen.dart`, `lib/view/screens/new_ui/online_delivery_mode/online_delivery_mode_UI.dart`, `lib/view/screens/revenue_report/print_report.dart`, `lib/view/screens/report_summary/report_summary.dart` |
| KDS station | `lib/controller/kds_controller.dart`, `lib/view/screens/KDS/home/kds_home_screen.dart` |
| Aggregator auto print | `lib/controller/swiggy_controller.dart` |
| Discount gate | `lib/view/screens/waiter/collect_payment/collect_payment.dart`, `lib/view/screens/pos/checkout_order_screen.dart`, `lib/view/screens/paid_order/pay_later_collect_bill.dart` |
