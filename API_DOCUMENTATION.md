# API Notes

These are the API routes used by the dashboard. They run through the Next.js app, so the local base URL is `http://localhost:3000`.

Start the app with:

```bash
npm install
npm run dev
```

## Before testing

Most routes need an active login session. The login API sets an HTTP-only cookie, so save that cookie and send it with the next requests.

```bash
curl -i -c cookies.txt -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"olivia.bennett@yopmail.com","password":"MultiTenant@123"}'
```

For the examples below, use `-b cookies.txt` with each authenticated request.

## Routes

| Method | Endpoint | What it does |
|---|---|---|
| POST | `/api/auth/login` | Sign in and create a session |
| GET | `/api/auth/me` | Get the current session |
| POST | `/api/auth/logout` | Sign out |
| GET | `/api/employees` | Get employees with pagination, search, filters and sorting |
| POST | `/api/employees` | Add an employee |
| GET | `/api/employees/{id}` | Get one employee |
| PATCH | `/api/employees/{id}` | Update an employee |
| DELETE | `/api/employees/{id}` | Delete an employee |
| POST | `/api/employees/bulk-delete` | Delete selected employees |
| GET | `/api/organizations` | Get organizations available to the signed-in user |
| POST | `/api/organizations` | Create an organization |
| GET | `/api/organizations/{id}` | Get one organization |
| PATCH | `/api/organizations/{id}` | Update an organization |
| POST | `/api/imports` | Create an employee import preview |
| GET | `/api/imports/{id}` | Check an import job |
| POST | `/api/imports/{id}/process` | Process an import |
| POST | `/api/imports/{id}/retry` | Retry failed import rows |
| POST | `/api/imports/{id}/cancel` | Cancel an import |

## A few request examples

### Get employees

The list endpoint accepts `page`, `limit`, `search`, `organizationId`, `department`, `role`, `status`, `sortBy` and `sortOrder`.

```bash
curl -b cookies.txt \
  "http://localhost:3000/api/employees?page=1&limit=10&search=aarav&department=Engineering&sortBy=firstName&sortOrder=asc"
```

`page` starts at `1`; `limit` defaults to `10` and cannot be greater than `100`. Valid employee roles are `ORG_ADMIN` and `VIEWER`. Valid statuses are `ACTIVE`, `INACTIVE` and `ON_LEAVE`.

### Add an employee

```bash
curl -b cookies.txt -X POST http://localhost:3000/api/employees \
  -H "Content-Type: application/json" \
  -d '{
    "firstName": "Aarav",
    "lastName": "Mehta",
    "email": "aarav.new@example.com",
    "department": "Engineering",
    "designation": "Software Developer",
    "role": "VIEWER",
    "status": "ACTIVE",
    "joiningDate": "2026-01-15"
  }'
```

An Organization Admin creates employees in their own organization. The server applies that organization automatically. A Super Admin can choose the target organization through `organizationId`.

### Update an employee

Use the employee's latest `version` value as `expectedVersion`. This is checked by the API to avoid overwriting a newer change.

```json
{
  "expectedVersion": 1,
  "firstName": "Aarav Updated",
  "department": "Platform"
}
```

Send this body with `PATCH /api/employees/{id}`. If the version is out of date, the API returns a `409` conflict.

### Bulk delete

```json
{
  "employeeIds": ["EMPLOYEE_ID_1", "EMPLOYEE_ID_2"]
}
```

Send this body to `POST /api/employees/bulk-delete`. The endpoint accepts between 1 and 100 IDs and checks access for each employee.

### Create an organization

```json
{
  "name": "Cedar Technologies",
  "slug": "cedar-technologies",
  "email": "contact@cedar.example",
  "industry": "Information Technology",
  "location": "Ahmedabad, India",
  "status": "ACTIVE"
}
```

Send this to `POST /api/organizations`. The API creates the ID, employee count and timestamps; those fields should not be included in the request. Organization status must be `ACTIVE` or `INACTIVE`.

For `PATCH /api/organizations/{id}`, send only the fields to change. Supported fields are `name`, `slug`, `email`, `industry`, `location` and `status`.

### Start an employee import

The import endpoint accepts a `rows` array. A Super Admin can also include `organizationId`.

```json
{
  "rows": [
    {
      "firstName": "Mira",
      "lastName": "Patel",
      "email": "mira.patel@example.com",
      "department": "Engineering",
      "designation": "Frontend Developer",
      "role": "VIEWER",
      "status": "ACTIVE",
      "joiningDate": "2026-03-10"
    }
  ]
}
```

Send this to `POST /api/imports`. Use the returned job ID with the status, process, retry and cancel routes listed above.

## Access and errors

The API checks the signed-in user's role and organization on the server. Hiding a button in the UI is not the only permission check.

Common status codes:

- `400` – invalid request or validation failed.
- `401` – no valid login session.
- `403` – the user does not have permission or is outside the allowed organization.
- `404` – the requested record was not found.
- `409` – a conflict, such as a duplicate employee or an outdated employee version.
- `500` – unexpected server error.

Errors use a response similar to:

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Please correct the employee details."
  }
}
```

The exact message and error code depend on the route and the problem.

## Demo data

This assignment uses an in-memory mock database populated from seed data. Changes are temporary. Restarting the server can reset the data and invalidate active sessions. Use the demo accounts in `README.md` when testing the different roles.
