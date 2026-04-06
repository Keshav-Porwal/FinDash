# Finance Dashboard Backend
This is a backend API for a finance dashboard project. It includes JWT authentication, role-based access control, record management, and summary analytics endpoints.

## Project Overview
The service is built around a simple but practical finance workflow: users log in, roles decide access, records are managed through CRUD APIs, and dashboard endpoints return aggregate insights.

## Tech Stack
- Node.js
- Express
- MongoDB (Mongoose)

## Architecture Summary
- Models: `User`, `Record`
- Controllers: auth, records, dashboard summary
- Middleware: JWT verification, role checks, global error handler
- Routes: grouped under `/api` by module (`/auth`, `/users`, `/records`, `/dashboard`)

## Assumptions and Trade-offs
- Roles are static (`Viewer`, `Analyst`, `Admin`) for predictable route-level authorization.
- Dates are stored in UTC via MongoDB `Date` values.
- Validation stays straightforward (controller checks + Mongoose schema validation) to keep code easy to follow.
- The project favors clarity and maintainability over advanced abstractions.

## Setup
1. Copy `.env.example` to `.env`.
2. Configure environment values:
   ```env
   MONGO_URI=mongodb://127.0.0.1:27017/finance_dashboard
   JWT_SECRET=replace_with_a_strong_secret
   PORT=5000
   ```
3. Install dependencies:
   ```bash
   npm install
   ```
4. Start development server:
   ```bash
   npm run dev
   ```
5. Optional demo data seed:
   ```bash
   npm run seed
   ```

## API Endpoints

| Method | Route | Action | Roles |
|---|---|---|---|
| GET | /health | Service health and DB connection state | Public |
| POST | /api/auth/register | Register new user | Public |
| POST | /api/auth/login | Login and issue JWT | Public |
| GET | /api/users | Fetch all users (without passwords) | Admin |
| PUT | /api/users/:id/role | Update user role | Admin |
| GET | /api/records | Fetch records with pagination and filters (type, category, minAmount, maxAmount, startDate, endDate, sortBy, order, q) | Viewer, Analyst, Admin |
| POST | /api/records | Create record | Admin |
| PUT | /api/records/:id | Update record | Admin |
| DELETE | /api/records/:id | Delete record | Admin |
| GET | /api/dashboard/summary | Fetch aggregated dashboard summary | Analyst, Admin |

## Response Shape
- Error responses follow:
   { success: false, error: "Human readable message" }
- List endpoints follow:
   { success: true, count: number, data: [...] }

## API Request Examples

Login example

POST /api/auth/login

Request body:
{
   "email": "admin@demo.com",
   "password": "Admin@123"
}

Create record example (Admin token required)

POST /api/records
Authorization: Bearer <admin_token>

Request body:
{
   "amount": 2100,
   "type": "income",
   "category": "freelance",
   "notes": "Client payout"
}

Get records example (filter + search + sort + pagination)

GET /api/records?page=1&limit=10&type=income&minAmount=500&sortBy=amount&order=desc&q=free
Authorization: Bearer <token>

Dashboard summary example (Analyst/Admin)

GET /api/dashboard/summary
Authorization: Bearer <analyst_or_admin_token>

## Postman Collection
- Import file: docs/Finance-Dashboard-Backend.postman_collection.json
- The collection includes:
   - Health check
   - Login requests for Admin, Analyst, Viewer
   - Record create/list/delete flow
   - User listing and dashboard summary checks
- Tokens are auto-saved as collection variables after login requests.

## Validation and Reliability
- Invalid IDs, schema validation failures, and duplicate keys are handled by global error middleware.
- Controller-level checks validate required fields, enums, numeric inputs, and date query ranges.
- Unauthorized or forbidden requests return `401/403` consistently with structured error payloads.
- Auth routes include basic in-memory rate limiting to reduce brute-force and spam attempts.
- Rate limiter includes periodic memory cleanup for long-running process stability.
- Startup validates required environment variables and fails fast on missing configuration.

## Manual Verification Flow
1. Seed demo users: `npm run seed`.
2. Login as each role and store JWT token.
3. Validate RBAC rules:
   - Viewer cannot access `/api/users`.
   - Analyst can access `/api/dashboard/summary`.
   - Only Admin can create/update/delete records.
4. Validate pagination/filtering on `/api/records` with query params.

## Notes
- This project is intentionally kept simple and readable, suitable for internship-level backend evaluation.
- It is not production-hardened, but it does cover correctness, validation, access control, and maintainability.
