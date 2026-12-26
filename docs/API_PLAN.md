# API Plan

This document defines the complete REST API contract between the Next.js 16 frontend and the Express.js backend for the Cybersecurity Club of GCET.

---

## Base URL

| Environment | Base URL |
|:---|:---|
| Development | `http://localhost:5000/api/v1` |
| Production | `https://<your-backend-domain>/api/v1` |

---

## Authentication

All protected endpoints require a **Bearer Token** in the `Authorization` header:

```
Authorization: Bearer <jwt-token>
```

Tokens are issued upon successful Google OAuth login via `POST /api/v1/auth/google`. The backend also supports server-side sessions via cookies as a fallback.

### Role Hierarchy

| Role | Access Level |
|:---|:---|
| `member` | Public + Registration endpoints |
| `admin` | All member access + admin pages (events, registrations, check-in, announcements, settings, activity) |
| `super_admin` | All admin access + Member management (add, rename, change role) |

Role assignment priority:
1. `SUPER_ADMIN_EMAILS` env var (highest)
2. `ADMIN_EMAILS` env var
3. `Members` Google Sheet lookup
4. Defaults to `member`

---

## Standard Response Format

All endpoints return responses in this consistent JSON envelope:

```json
{
  "success": true,
  "message": "Human-readable status message.",
  "data": { }
}
```

Error responses follow the same format with `"success": false` and an appropriate HTTP status code.

---

## Rate Limiting

| Scope | Window | Max Requests | Notes |
|:---|:---|:---|:---|
| Signed-in person | 15 minutes | 400 | Counted by account, because a whole campus can share one IP address |
| Everyone else | 15 minutes | 1000 | Counted by IP address |
| `POST /auth/google` | 1 minute | 60 | Counted by IP address |

`/health` and `/webhooks` are not limited.

Rate limit headers follow the `draft-8` standard. When exceeded, a `429 Too Many Requests` response is returned.

---

## Endpoints

### 🟢 Public Endpoints (No Auth Required)

#### `GET /`
- **Description:** Root health check. Confirms the API server is online.
- **Response:** `{ success: true, message: "CS-CLUB Backend API is online and running.", healthCheck: "/api/v1/health" }`

#### `GET /api/v1/health`
- **Description:** Lightweight health probe for uptime monitoring.
- **Response:** `{ success: true, message: "OK" }`

#### `GET /api/v1/announcements`
- **Description:** Lists all currently **active** public announcements (banners).
- **Response:** Array of announcement objects `{ announcementId, title, message, type, active, createdAt }`.
- **Caching:** Served from Vercel's edge for 60 seconds.

#### `GET /api/v1/events/featured`
- **Description:** The event people can register for now: the first active event whose deadline hasn't passed, otherwise the first active one.
- **Response:** `{ eventId, title, description, date, capacity, deadline, status, location, price, teamMin, teamMax, registrationOpen, placesLeft }`, or `null` when no event is active.
- **Caching:** Served from Vercel's edge for 60 seconds, and cleared when an admin changes an event.

#### `GET /api/v1/events/past`
- **Description:** Events that are completed or cancelled.

---

### 🔐 Auth Endpoints (`/api/v1/auth`)

#### `POST /api/v1/auth/google`
- **Description:** Authenticates a user via a Google OAuth ID token. Creates a server session and returns a JWT.
- **Body:**
  ```json
  { "idToken": "google-oauth-id-token-string" }
  ```
- **Validation:** `idToken` is required (Zod schema).
- **Response:** `{ user: SessionUser, token: "jwt-string" }`
- **Side Effects:** Regenerates session to prevent session fixation. Looks up user role from env vars and the Members Google Sheet.

#### `GET /api/v1/auth/me` 🔒
- **Description:** Returns the currently authenticated user's profile from the active session.
- **Response:** `SessionUser { email, name, picture, role, loginAt }`

#### `POST /api/v1/auth/logout` 🔒
- **Description:** Destroys the server session and clears the `sid` cookie.
- **Response:** `{ message: "Logged out successfully." }`

---

### 📝 Registration Endpoints (`/api/v1/registrations`) 🔒

All registration routes require authentication (`requireAuth`).

#### `POST /api/v1/registrations`
- **Description:** Registers the authenticated user for a specific event.
- **Validation:** Zod schema (`eventRegistrationSchema`) validates all fields.
- **Body:**
  ```json
  {
    "eventId": "evt-01",
    "name": "Student Name",
    "phone": "9876543210",
    "year": "3rd Year",
    "section": "A",
    "branch": "CSE",
    "rollNumber": "21R11A0501",
    "teamSize": 2,
    "teamName": "Packet Pirates",
    "teamMembers": [
      {
        "name": "Second Student",
        "email": "second@example.com",
        "phone": "9876543211",
        "rollNumber": "21R11A0502",
        "branch": "CSE",
        "section": "A"
      }
    ]
  }
  ```
- **Business Rules:**
  1. The event must be active, before its deadline, and registration must be switched on in Settings.
  2. The team size must be within the event's `teamMin` and `teamMax`, and roll numbers must be unique.
  3. The event must have a place left. A team takes one place, whatever its size.
  4. Repeating the request after a completed registration returns the existing one.
- **Response:** `201 Created` with the generated registration object (includes `registrationId`).

#### `GET /api/v1/registrations/me`
- **Description:** Retrieves all event registrations belonging to the logged-in user.
- **Response:** Array of `Registration` objects.

---

### 💳 Payment Endpoints (`/api/v1/payments`) 🔒

All payment routes require authentication (`requireAuth`).

#### `POST /api/v1/payments/create-order`
- **Description:** Initiates a Cashfree payment order for an event registration. If the event is free, registers the user immediately.
- **Validation:** Zod schema (`eventRegistrationSchema`).
- **Response:** `{ success: true, message: "...", data: { registrationId, paymentSessionId, orderId } }`

#### `POST /api/v1/payments/verify`
- **Description:** Verifies the payment status with Cashfree and confirms the registration if paid.
- **Validation:** Zod schema (`verifyPaymentSchema` requiring `orderId` and `registrationId`).
- **Security:** Protected against IDOR; verifies that `orderId` corresponds to the `registrationId` and the authenticated user.

---

### 🌐 Webhook Endpoints (`/api/v1/webhooks`)

#### `POST /api/v1/webhooks/cashfree`
- **Description:** Cashfree server-to-server webhook endpoint. Listens for `PAYMENT_SUCCESS_WEBHOOK` to asynchronously confirm registrations.
- **Security:** Requires `x-webhook-signature` cryptographic validation using the Cashfree SDK.

---

### 🛡️ Admin Endpoints (`/api/v1/admin`) 🔒👑

All admin routes require `requireAuth` + `requireRole("admin")`. Some routes additionally require `requireRole("super_admin")`.

#### Events CRUD

| Method | Endpoint | Access | Description |
|:---|:---|:---|:---|
| `GET` | `/admin/events` | admin | List all events (including cancelled/completed) |
| `POST` | `/admin/events` | admin | Create a new event (Zod-validated) |
| `PUT` | `/admin/events/:eventId` | admin | Update an existing event's details |
| `DELETE` | `/admin/events/:eventId` | admin | Archive/cancel an event |

#### Registrations

| Method | Endpoint | Access | Description |
|:---|:---|:---|:---|
| `GET` | `/admin/summary` | admin | Active events with places, check-ins and unpaid counts, plus failed emails, from one read |
| `GET` | `/admin/registrations` | admin | List all registrations across all events |
| `POST` | `/admin/attendance` | admin | Mark people present or absent, up to 100 at once (body: `{ marks: [{ registrationId, rollNumber, present }] }`). Safe to repeat. Returns `{ saved, unknown }` |
| `PUT` | `/admin/registrations/:registrationId/payment-status` | admin | Change the recorded payment status (body: `{ status }`). Moves no money and sends no email |
| `POST` | `/admin/registrations/:registrationId/resend-email` | admin | Send the confirmation again. Returns `502` if the email couldn't be sent |
| `POST` | `/admin/registrations/resend-failed-emails` | admin | Send up to 15 confirmations that failed. Returns `{ sentIds, remaining, stopped }` |

#### Member Management

| Method | Endpoint | Access | Description |
|:---|:---|:---|:---|
| `GET` | `/admin/members` | admin | List all club members and their roles |
| `POST` | `/admin/members` | **super_admin** | Add a new member to the roster |
| `PATCH` | `/admin/members/:email/role` | **super_admin** | Promote or demote a member's role |
| `PATCH` | `/admin/members/:email/display` | **super_admin** | Update name, visibility, and display order |

**Guards:** Cannot modify your own role. Cannot modify roles of seed admins defined in environment variables.

#### Settings

| Method | Endpoint | Access | Description |
|:---|:---|:---|:---|
| `GET` | `/admin/settings` | admin | Retrieve club settings + system info + Google Sheets connection status |
| `PATCH` | `/admin/settings` | admin | Update club settings (`clubName`, `clubDiscord`, `clubGithub`, `clubLinkedIn`, `registrationOpen`) |

#### Activity Logs

| Method | Endpoint | Access | Description |
|:---|:---|:---|:---|
| `GET` | `/admin/activities` | admin | Retrieve reverse-chronological activity/audit logs |

#### Announcements

| Method | Endpoint | Access | Description |
|:---|:---|:---|:---|
| `GET` | `/admin/announcements` | admin | List all announcements (active + archived) |
| `POST` | `/admin/announcements` | admin | Create a new announcement banner (`title`, `message`, `type: info/warning/urgent`) |
| `PATCH` | `/admin/announcements/:id/active` | admin | Toggle announcement active/archived status |
| `DELETE` | `/admin/announcements/:id` | admin | Permanently delete an announcement |

---

## Error Codes Reference

| HTTP Status | Meaning | Common Cause |
|:---|:---|:---|
| `400` | Bad Request | Missing/invalid parameters, deadline passed, event at capacity |
| `401` | Unauthorized | Missing or invalid Bearer token / session |
| `403` | Forbidden | Insufficient role (e.g., admin trying super_admin action) |
| `404` | Not Found | Event or registration ID does not exist |
| `409` | Conflict | Duplicate registration or duplicate event ID |
| `422` | Unprocessable | The request body failed validation |
| `429` | Too Many Requests | Rate limit exceeded |
| `500` | Internal Server Error | Google Sheets API failure or unhandled exception |
| `502` | Bad Gateway | The email service refused the message |
