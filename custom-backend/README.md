# Muncheez Custom Backend (Isolated Workspace)

This directory is dedicated to planning and building the custom, high-performance enterprise backend for Muncheez. It remains completely decoupled from the active frontend and active Supabase database.

---

## 1. Architectural Philosophy
Our goal is to build an independent service layer that handles:
- **Authentication & Sessions** (Replacing Supabase Auth with custom JWT/OAuth solutions)
- **User Management** (Roles: Customer, Merchant, Rider, Admin)
- **Real-time Event Processing** (GPS tracking, Order state updates)
- **High Concurrency Database Connections**

---

## 2. Proposed Technology Stack
For a high-performance backend, we recommend:
- **Language/Runtime:** Node.js (TypeScript) with Fastify (faster than Express, highly extensible) or Go (Golang) for ultimate concurrency control.
- **Database Wrapper:** Prisma or Drizzle ORM (connected to our PostgreSQL instance).
- **Session Speed Layer:** Redis (for session caching, rider GPS coordinates, and rate limiting).
- **Authentication:** Custom JWT (JSON Web Tokens) with short-lived access tokens and secure, HTTP-only cookie-based refresh tokens.

---

## 3. High-Level Directory Structure
We will organize the backend as a monorepo or structured project:
```text
custom-backend/
├── src/
│   ├── config/          # Database, Redis, and JWT configurations
│   ├── middleware/      # Auth checks, rate-limiting, error handling
│   ├── modules/
│   │   ├── auth/        # Login, Signup, OTP, Token Refresh, Password Reset
│   │   ├── users/       # User profiles, Role management (Customer, Rider, Merchant)
│   │   └── orders/      # Core order state machine (future phase)
│   ├── utils/           # Encryption, helpers, logger
│   ├── app.ts           # App entry point
│   └── server.ts        # Server listener
├── tests/               # Unit and integration tests
├── package.json
└── tsconfig.json
```

---

## 4. Current Phase: Authentication & User Handling Discussion
We need to design how users will register and log in securely.
- **Login Credentials:** Email/Password or Phone Number/OTP (very common for delivery apps).
- **Role Control:** When a user logs in, the backend must return a scoped JWT token representing their roles and permissions to keep pages isolated.
- **Database Tables:**
  - `users`: ID, email, phone, password_hash, role (Enum: customer, merchant, rider, admin), created_at, updated_at.
  - `sessions`: ID, user_id, refresh_token, ip_address, user_agent, expires_at.
