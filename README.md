# Finance Tracker API

A JSON REST API for registering users and managing their expenses. Expense routes are scoped to the authenticated user.

## Run locally

Requirements: Node.js, npm, and PostgreSQL.

1. Install dependencies:

   ```sh
   npm install
   ```

2. Create a `.env` file in the project root with the PostgreSQL connection details and JWT signing key:

   ```dotenv
   HOST=localhost
   USER=your_postgres_user
   PASSWORD=your_postgres_password
   DATABASE=your_database_name
   SECRET_KEY=replace_with_a_private_signing_key
   ```

3. Ensure the database contains the tables and columns used by the API:

   - `users`: `id`, `name`, `password`
   - `expenses`: `id`, `user_id`, `month`, `expense_name`, `expense_amount`

   `users.password` stores a bcrypt hash. `expenses.user_id` identifies the owning user, and `expenses.month` stores the full English month name.

4. Start the API:

   ```sh
   npm start
   ```

The app listens on port `8000`. The `npm start` launcher also starts a listener on `PORT` (default `3000`). Set `PORT` to change the launcher's port; the app's direct listener remains on `8000`.

## Conventions

- All endpoints are prefixed with `/api`.
- JSON request bodies are supported; send `Content-Type: application/json`.
- Successful and most validation-error responses are JSON objects with a `success` field and usually a `message`.
- Login sets an HTTP-only cookie named `token`. Send that cookie with requests to expense endpoints; do not send a bearer token in an `Authorization` header.
- Expense routes only read or modify records belonging to the logged-in user.
- Amounts are positive whole numbers. A newly added expense is assigned the current month on the server.
- The month filter takes a zero-based month number: `0` is January, `1` is February, through `11` for December.

## Endpoints

### Register

`POST /api/register`

Request body:

```json
{
  "name": "Alex",
  "password": "example-password"
}
```

Success (`200`):

```json
{
  "success": true,
  "message": "User registered successfully",
  "userId": 1
}
```

The response contains the generated user ID. A missing password or a non-string name returns `400`.

### Log in

There are two login options:

| Method and path | Request body | Notes |
| --- | --- | --- |
| `POST /api/login` | `{"username":"Alex","password":"example-password"}` | Logs in by username. The cookie is marked `Secure` and therefore is intended for HTTPS. |
| `POST /api/login/{id}` | `{"password":"example-password"}` | Logs in by user ID. The cookie is not marked `Secure`, which permits local HTTP development. |

On success (`200`), the response confirms the login and sets the `token` cookie. Missing credentials return `400`, an unknown user returns `404`, and an incorrect password returns `403`. Logging in while a token cookie is already present returns `400`; log out first.

### Log out

`DELETE /api/logout`

Clears the `token` cookie. Success returns `200`; if no token cookie is present, the API returns `404`.

### Add an expense

`POST /api/add` — authentication required.

Request body:

```json
{
  "expenseName": "Groceries",
  "expenseAmount": 45
}
```

The API assigns the current month and the authenticated user's ID. Success returns `201`:

```json
{
  "success": true,
  "message": "Expense added successfully with the id of 12!"
}
```

Missing or invalid fields return `400`.

### Get all expenses

`GET /api/get-all` — authentication required.

Returns `200` with an `expenses` array containing the user's database expense rows. If the user has no expenses, returns `404`.

### Get expenses by month

`GET /api/get-by-month/{month}` — authentication required.

`month` is a zero-based month number from `0` through `11` (January through December). Returns `200` with an `expenses` array, or `404` if no matching expenses are found.

### Get expenses up to an amount

`GET /api/get-by-limit/{limit}` — authentication required.

Returns expenses whose amount is less than or equal to the positive numeric `limit`. Returns `200` with an `expenses` array, `400` for a non-positive or non-numeric limit, or `404` if there are no matches.

### Update an expense

`PUT /api/update/{id}` — authentication required.

Send either or both fields:

```json
{
  "expenseName": "Weekly groceries",
  "expenseAmount": 52
}
```

Fields not supplied (or values the API does not accept) retain their existing values. Success returns `200` with the updated database row in `expenses`. An expense not owned by the logged-in user returns `400`.

### Delete an expense

`DELETE /api/delete/{id}` — authentication required.

Deletes the specified expense if it belongs to the logged-in user. Success returns `200` with a confirmation message; an expense not found for that user returns `400`.

## Examples

Use `curl.exe` and a cookie jar to retain the login cookie between requests (these commands work in PowerShell):

```powershell
# Register a user
curl.exe -X POST "http://localhost:8000/api/register" -H "Content-Type: application/json" -d '{"name":"Alex","password":"example-password"}'

# Log in by user ID (replace 1 with the ID returned by registration)
curl.exe -i -c cookies.txt -X POST "http://localhost:8000/api/login/1" -H "Content-Type: application/json" -d '{"password":"example-password"}'

# Add an expense using the saved login cookie
curl.exe -b cookies.txt -X POST "http://localhost:8000/api/add" -H "Content-Type: application/json" -d '{"expenseName":"Groceries","expenseAmount":45}'

# List expenses for the logged-in user
curl.exe -b cookies.txt "http://localhost:8000/api/get-all"

# Log out and save the cleared cookie
curl.exe -b cookies.txt -c cookies.txt -X DELETE "http://localhost:8000/api/logout"
```

## Authentication errors

Expense endpoints require a valid login cookie. If no token cookie is present, the authentication middleware returns `404` with a plain-text message. Invalid or expired tokens are passed to Express's error handling.
