# Admin API (`/api/admin/*`)

Backend for the new admin panel (`admin/`), ported from the old Laravel Blade backend
(`right human old/routes/web.php`). Same database, same rules; only the UI is new.

## Auth and permissions

- Login: `POST /api/auth/login` (email + password, `users` table) → JWT. Admin = `users.type` in `1,4,5`.
- Every `/api/admin/*` request: `Authorization: Bearer <jwt>`.
- Section access uses the old per-user JSON in `rolepermission.permission`
  (`{"order":"on","product":"off",...}`), see `src/middlewares/adminPermission.js`.
  The old panel only hid sidebar links; the new API also enforces them.
- `users.type = 1` (super admin) gets every permission.
- Responses: `{ status, message, data }`; lists are Laravel paginators; errors are Laravel-style (`422 { message, errors }`).

## Batch 1 — dashboard, orders, tickets, cancel orders

| Method | Path | Old route | Who |
| --- | --- | --- | --- |
| GET | `/session` | (layout) | any admin — user, permissions, site name/logo |
| GET | `/dashboard` | `super-admin/dashboard` | type 1 |
| GET | `/orders?scope=all\|online\|offline\|pos&q=&page=&per_page=` | `orders/show/all`, `order/show/{status}`, `poslist/show/all`, `search_order` | `order` or `possale` |
| GET | `/orders/:id` | `orders/show/all/detail/{id}` + `orders/invoice/print/{id}` | `order` or `possale` |
| POST | `/orders/:id/process` `{payment_status, order_status, track_link}` | `orders/processing/{id}` | `order` or `possale` |
| PUT | `/order-details/:detailId/track` `{tracklink, tracknumber}` | `updatetracklink` | `order` or `possale` |
| POST | `/orders/:id/assign-staff` `{staff_id}` | `assignstaffupdate` | type 1, 5 |
| POST | `/orders/:id/commission` `{commission_amount}` | `ordercommisionupdate` | type 1, 5 |
| DELETE | `/orders/:id` | `orders/delete/{id}` | type 1, 5 |
| GET | `/staff` | (users where type = 4) | any admin |
| GET | `/cancel-orders?page=` | `cancel_orders` | `possale` or `cancelorders` |
| GET | `/tickets` | `ticketsupport` | any admin (staff: only assigned to them) |
| PATCH | `/tickets/:id/status` `{status}` | `status/{id}` | any admin |
| POST | `/tickets/:id/assign` `{assigned_to}` | `assignStaff` | type 1, 5 |
| DELETE | `/tickets/:id` | `ticketdelete/{id}` | type 1, 5 |

### Behaviour notes

- **Order status update** sends, like before, one Firebase push per order line (title `RightHuman - <product>`,
  body = status text) and one fast2sms DLT SMS (template `FAST2SMS_ORDER_TEMPLATE_ID`, default `188236`,
  variables `order_number|status|tracking_id`). Both are best-effort and never block the update.
  Without `FAST2SMS_API_KEY` / Firebase credentials they are skipped (logged).
- The old status form did not send `track_link`, which wiped `orders.track_link` on every save; the new panel sends the
  current value back so it is kept.
- **Commission:** the old code set `staffpercent`/`status` on **every** order of that customer
  (`where user_id`); the new code updates only the order being edited.
- **Order lists** are paginated server-side (the old page loaded all ~2,000 orders at once). Search uses the same three
  fields (customer phone, order number, line track number) without the duplicate rows the old join produced.
- **Tickets:** the app creates tickets with status `open in progress`; the old page toggled on `open in-progress`, so
  most tickets could not be closed. Now: open (either spelling) ↔ `closed`.
- Order detail returns both total sets the old pages computed (`screen_totals` = order page, `invoice_totals` = print
  page) because they differed (qty-multiplied subtotal and advance only for `liststatus = 1` on screen).
