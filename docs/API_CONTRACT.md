# AMA Store — REST API Contract (for the Python backend)

The frontend is finished and already talks to an API with **exactly** this shape
(through a mock that lives in the browser). Build these endpoints in Flask (or any
Python framework), flip one flag, and the UI uses your SQL database.

- Base URL (default): `http://127.0.0.1:5000/api` → change in `js/config.js`
- All bodies are JSON. Send `Content-Type: application/json`.
- Enable CORS if the frontend is served from a different port
  (`pip install flask-cors` → `CORS(app)`), or serve the frontend from Flask itself (see README).

---

## 0. Sign-in & roles (Google)

Google OAuth is done **by the backend** (e.g. Flask + Authlib). The frontend never sees
Google tokens; it only uses the session cookie your backend sets.

### Flow
1. User clicks **Continue with Google** → browser goes to `AUTH_LOGIN_URL`
   (default `http://127.0.0.1:5000/auth/google/login`, set in `js/config.js`).
2. Your callback gets the Google profile (`sub`, `name`, `email`):
   - `SELECT * FROM Employee WHERE Google_sub = %s`
   - not found → `INSERT INTO Employee (EName, Email, Google_sub, Role, JoinDate) VALUES (%s, %s, %s, NULL, CURDATE())`
3. Store the `EID` in the Flask session, then `redirect()` back to the frontend URL.
4. The frontend calls `GET /api/me` on every load.

### Endpoints
| Method | URL | Response |
|---|---|---|
| GET | `/me` | `200` the signed-in Employee row (`EID, EName, Email, Role, JoinDate, Mobile_Number`) · `401` if not signed in |
| POST | `/logout` | clear the session · `200 {"success": true}` |

### Roles (`Employee.Role`)
| Role value | What the frontend shows |
|---|---|
| `'Admin'` | Full system (all pages) |
| `'Cashier'` | Cashier workspace only: **New Sale** + **My Receipts** (create receipts, edit own receipts) |
| `NULL` / empty | "Waiting for approval" screen — an admin must set the role |

Role matching is case-insensitive (`admin`, `ADMIN`, `Admin` all work).

### Enforce permissions on the server too
The frontend hides pages, but **the backend must check the role** on every request:

| Endpoint | Admin | Cashier | No role |
|---|---|---|---|
| `GET /me`, `POST /logout` | ✅ | ✅ | ✅ |
| `GET /products`, `/categories`, `/customers` | ✅ | ✅ (needed for the POS) | ❌ 403 |
| `POST /receipts` | ✅ | ✅ — **use the session EID**, ignore `eid` in the body | ❌ |
| `GET /receipts` | ✅ all | ✅ only `WHERE EID = session EID` | ❌ |
| `PUT /receipts/<rid>` | ✅ | ✅ only if the receipt's `EID` = session EID, else `403` | ❌ |
| `DELETE /receipts/<rid>` | ✅ | ❌ 403 | ❌ |
| everything else (POST/PUT/DELETE products, categories, suppliers, customers, employees; GET suppliers, employees) | ✅ | ❌ 403 | ❌ |

Return `401` when there is no session (the UI goes back to the login screen) and
`403 {"error": "..."}` when the role is not allowed (the UI shows the message).

### CORS + cookies
`fetch` is sent with `credentials: 'include'`. If the frontend and API are on different
origins: `CORS(app, supports_credentials=True, origins=["http://localhost:8000"])` — the
origin must be explicit (not `*`). Easiest: serve the frontend from Flask (README §2), same origin, no CORS needed.

---

## 1. Conventions

### Column names
Return rows straight from `cursor.fetchall()` with a dict cursor
(`pymysql.cursors.DictCursor`, `sqlite3.Row` → `dict(row)`, `psycopg2.extras.RealDictCursor`).
**Any casing works**: `PName`, `pname`, `P_Name` are all accepted
(see `js/models/mapper.js`). The names below are the ones the frontend **sends**.

### Numbers & dates
- `DECIMAL` values may come back as numbers **or** strings (`"599.00"`) — both are fine.
- Dates: ISO-8601 is preferred (`row['Date'].isoformat()`), but Flask's default
  date format also works.

### Responses
| Action | Success status | Body |
|---|---|---|
| List | `200` | JSON **array** of rows |
| Get one | `200` | row object |
| Create | `201` (or 200) | the **created row** including its new ID |
| Update | `200` | the **updated row** |
| Delete | `200` / `204` | anything (e.g. `{"success": true}`) or empty |

### Errors (the UI shows `error` to the user)
```json
{ "error": "Cannot delete this category: it still has 3 product(s).", "details": { "category_name": "already exists" } }
```
| Situation | Status |
|---|---|
| Missing / invalid field | `400` (optional `details` per field highlights the form input) |
| Row not found | `404` |
| Foreign-key violation, duplicate, not enough stock | `409` |
| Database/connection failure | `500` |

Wrap every SQL call in `try/except` and return JSON — never let Flask return an HTML error page.
(If it does, the UI still shows a generic message; it will not crash.)

---

## 2. Endpoints

`search` must be implemented **in SQL** (this is the "Read / Search" requirement):
`WHERE PName LIKE %s` with `f"%{search}%"` — always use parameters, never string formatting.

### Products  (`Product` table)
| Method | URL | Notes |
|---|---|---|
| GET | `/products?search=&category_id=&sid=` | all filters optional; `search` matches `PName LIKE` or `PID =` |
| GET | `/products/<pid>` | |
| POST | `/products` | body below |
| PUT | `/products/<pid>` | same body |
| DELETE | `/products/<pid>` | `409` if it appears in `Contains` |

```json
{ "pname": "Logitech G502 X Plus", "price": 599, "quantity": 12, "discount": 10, "category_id": 8, "sid": 3 }
```
Row returned: `PID, PName, Price, Quantity, Discount, Category_ID, SID` (`discount` is a **percentage** 0–100).

### Categories  (`Category`)
| Method | URL | Body |
|---|---|---|
| GET | `/categories?search=` | |
| GET | `/categories/<category_id>` | |
| POST / PUT | `/categories[/<id>]` | `{ "category_name": "Graphics Cards" }` |
| DELETE | `/categories/<id>` | `409` if products still use it |

### Suppliers  (`Supplier`)
| Method | URL | Body |
|---|---|---|
| GET | `/suppliers?search=` | search name / email / mobile |
| GET | `/suppliers/<sid>` | |
| POST / PUT | `/suppliers[/<sid>]` | `{ "sname": "...", "mobile_number": "05XXXXXXXX", "email": "..." }` |
| DELETE | `/suppliers/<sid>` | `409` if products reference it |

### Customers  (`Customer`)
| Method | URL | Body |
|---|---|---|
| GET | `/customers?search=` | search name / mobile |
| GET | `/customers/<cid>` | |
| POST / PUT | `/customers[/<cid>]` | `{ "cname": "...", "mobile_number": "05XXXXXXXX" }` |
| DELETE | `/customers/<cid>` | `409` if they have receipts |

### Employees  (`Employee`)
| Method | URL | Body |
|---|---|---|
| GET | `/employees?search=&role=` | `role=Admin` / `role=Cashier` / `role=pending` (→ `WHERE Role IS NULL`) |
| GET | `/employees/<eid>` | |
| POST / PUT | `/employees[/<eid>]` | `{ "ename": "...", "email": "...", "role": "Cashier", "join_date": "2025-09-15", "mobile_number": "05XXXXXXXX" }` — `role` may be `null` (no access); `mobile_number` may be `null` |
| DELETE | `/employees/<eid>` | `409` if they issued receipts |

`Google_sub` is **not** sent or displayed by the frontend. On `PUT`, update only the
columns above so `Google_sub` is kept. On `POST` (admin adds someone manually) insert `NULL`;
when that person later signs in with Google, match them by `Email` and fill in `Google_sub`.

**Approve** button on the Employees page = `PUT /employees/<eid>` with `"role": "Cashier"`.

### Receipts  (`Receipt` + `Contains`)
| Method | URL | Notes |
|---|---|---|
| GET | `/receipts?search=&cid=&eid=&from=YYYY-MM-DD&to=YYYY-MM-DD` | each receipt **includes `items`** |
| GET | `/receipts/<rid>` | includes `items` |
| POST | `/receipts` | created by the POS screen |
| PUT | `/receipts/<rid>` | edit (cashier: own receipts only) — see below |
| DELETE | `/receipts/<rid>` | admin only · delete `Contains` rows first, then the receipt |

`search` matches the receipt ID or the customer's name (`JOIN Customer`).

**GET row shape**
```json
{
  "RID": 1042, "Date": "2026-11-24T18:30:00", "TotalDiscount": 49.9, "TotalPrice": 1449.1,
  "CID": 4, "EID": 2,
  "items": [ { "PID": 28, "Quantity_Sold": 2, "Price_At_Sale": 599.0 } ]
}
```
(One simple way: `SELECT * FROM Receipt`, then `SELECT * FROM Contains WHERE RID IN (...)` and attach the lists in Python.)

**POST body**
```json
{ "cid": 1, "eid": 2, "items": [ { "pid": 28, "quantity_sold": 2, "price_at_sale": 599 } ] }
```
Do it in **one transaction**:
1. For each item: `SELECT Price, Discount, Quantity FROM Product WHERE PID = %s` → if `Quantity < quantity_sold` return `409 "Not enough stock for <name>"`.
2. Compute (use the **database price**, not the one sent):
   - `gross = Σ price × qty`
   - `total_discount = Σ price × qty × discount / 100`
   - `total_price = gross − total_discount`
3. `INSERT INTO Receipt (Date, TotalDiscount, TotalPrice, CID, EID)` → new `RID`.
4. `INSERT INTO Contains (RID, PID, Quantity_Sold, Price_At_Sale)` for each item.
5. `UPDATE Product SET Quantity = Quantity - %s WHERE PID = %s`.
6. `COMMIT` and return the new receipt (same shape as GET). On any error → `ROLLBACK` + JSON error.

**PUT body** — same shape as POST (the full new list of items):
```json
{ "cid": 4, "eid": 2, "items": [ { "pid": 28, "quantity_sold": 3, "price_at_sale": 599 }, { "pid": 33, "quantity_sold": 1, "price_at_sale": 399 } ] }
```
One transaction:
1. Permission check (cashier → receipt's `EID` must equal the session EID, else `403`).
2. Load the old lines: `SELECT PID, Quantity_Sold, Price_At_Sale FROM Contains WHERE RID = %s`.
3. For each new item: available = `Product.Quantity + old quantity of that PID on this receipt`; if the new quantity is bigger → `409`.
4. Put the old quantities back: `UPDATE Product SET Quantity = Quantity + old_qty …`.
5. `DELETE FROM Contains WHERE RID = %s`, insert the new lines.
   Keep the **old `Price_At_Sale`** for products that were already on the receipt; new products use the current `Price`.
6. Subtract the new quantities from `Product`, recompute `TotalDiscount` / `TotalPrice`, update `Receipt` (`CID` may change; keep `Date` and `EID`).
7. `COMMIT` and return the receipt (same shape as GET).

---

## 3. What the frontend computes itself (no endpoint needed)
Dashboard totals, low-stock alerts, inventory health, best sellers, sales chart,
customer spending and employee sales are all calculated in the browser from the
list endpoints above (`js/services/insights.js`). If you want, you can later add
SQL-aggregate endpoints and swap them into `dashboardService.js`, but nothing requires it.

The **Recent Activity** feed is kept in the browser (there is no activity table in the ER diagram).
