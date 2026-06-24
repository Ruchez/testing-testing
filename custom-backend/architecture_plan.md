# Muncheez Custom Backend Architecture & Design Plan

This plan details the custom backend blueprint for Muncheez, matching the structure and requirements of our rich frontend application.

---

## 1. Why a Custom Backend is Correct (Critique & Validation)

You are **100% correct** to push for a custom backend rather than sticking solely to BaaS platforms like Supabase. Here is why:

1. **Rider Dispatch & Real-Time Tracking Concurrency:**
   - *Supabase Limitation:* Writing GPS updates to Postgres every 5–10 seconds for thousands of riders will saturate database write capacity and bloat disk storage.
   - *Custom Backend Solution:* GPS pings are sent via WebSockets or high-performance REST endpoints straight to a **Redis memory layer**. Postgres is only updated when an order changes status.
2. **Strict Session & Role Isolation:**
   - *Glovo Feature:* A courier cannot be logged into multiple devices simultaneously.
   - *Custom Backend Solution:* Every time a user logs in, we generate a unique `session_id` and store it in Redis. If a login request arrives for an active user, the old session is immediately invalidated (revoked in Redis), forcing the other device to log out.
3. **Optimized Inventory & Store Discovery:**
   - *Glovo Feature:* Customers read restaurant listings, menus, and item details with sub-100ms latency.
   - *Custom Backend Solution:* Menu reads are cached in Redis. When a merchant edits a product/price, the cache is evicted. This protects Postgres from traffic spikes.

---

## 2. Secure Auth System (Silo Isolation)

Our system has four distinct user classes: **Customers, Merchants, Riders, and Admins**. To keep them separate and secure, we use a single User table with rigid role structures and custom JWT claims.

### Database Auth Schema
```sql
-- Core User Account
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    phone_number VARCHAR(15) UNIQUE NOT NULL,
    email VARCHAR(255) UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(20) NOT NULL, -- 'customer', 'merchant', 'rider', 'admin'
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Device Session Tracker (Prevents Double Logins)
CREATE TABLE user_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    device_fingerprint VARCHAR(255) NOT NULL,
    refresh_token VARCHAR(512) NOT NULL,
    is_revoked BOOLEAN DEFAULT FALSE,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
```

### Double Login Prevention Flow (Glovo Style)
```mermaid
sequenceDiagram
    participant App as Client App (New Device)
    participant API as Custom Backend API
    participant Cache as Redis Session Store
    participant DB as Postgres DB

    App->>API: POST /api/auth/login (Credentials + Fingerprint)
    API->>DB: Verify User Credentials
    DB-->>API: User Info (Valid)
    API->>Cache: Check Active Session for User ID
    alt Active Session Exists
        API->>Cache: Delete/Revoke Old Session Key
        API->>DB: Mark old session as revoked in DB
    end
    API->>Cache: Set Key `session:user_id` = New Session Token (TTL 30 Days)
    API->>DB: Insert new session record
    API-->>App: Return short-lived JWT + HTTP-Only Cookie Refresh Token
```

---

## 3. Product & Catalog Management (Merchant Engine)

Merchants need tools to manage their store listings, menus, categories, items, and images.

### Catalog Database Schema
```sql
-- Restaurant/Store Profile
CREATE TABLE merchants (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    business_name VARCHAR(255) NOT NULL,
    logo_url TEXT,
    banner_url TEXT,
    status VARCHAR(20) DEFAULT 'PENDING_APPROVAL', -- PENDING, ACTIVE, SUSPENDED
    rating DECIMAL(3, 2) DEFAULT 5.00
);

-- Menu Categories (e.g., Drinks, Burgers)
CREATE TABLE menu_categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    merchant_id UUID REFERENCES merchants(id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL,
    sort_order INT DEFAULT 0
);

-- Menu Items
CREATE TABLE menu_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    category_id UUID REFERENCES menu_categories(id) ON DELETE CASCADE,
    name VARCHAR(150) NOT NULL,
    description TEXT,
    price INT NOT NULL, -- Stored in cents (e.g. 500 KES = 50000)
    image_url TEXT,
    is_available BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
```

### Media Upload Protocol
- Backend exposes a signed URL endpoint (`GET /api/media/upload-url`).
- Frontend uploads the image directly to object storage (like AWS S3 or Cloudflare R2).
- This prevents the custom backend from wasting CPU cycles on multipart/form-data parsing.

---

## 4. Frontend Integration Mapping (How Front & Back Sing)

Here is how our existing React views will map directly to our new custom API endpoints:

| Frontend File | UI Component / Action | API Endpoint | Payload / Notes |
| :--- | :--- | :--- | :--- |
| `src/pages/customer/Login.tsx` | Customer Login Form | `POST /api/auth/login` | `{ email, password, role: 'customer' }` |
| `src/pages/customer/Signup.tsx` | Customer Signup Form | `POST /api/auth/register` | Creates basic profile + default customer role |
| `src/pages/merchant/PartnerLogin.tsx` | Merchant Portal Access | `POST /api/auth/login` | Role check strictly enforces `merchant` |
| `src/pages/merchant/Onboarding.tsx` | Merchant Setup Details | `POST /api/merchant/profile` | Stores business details + logo uploads |
| `src/pages/merchant/Dashboard.tsx` | Inventory Management | `POST /api/merchant/items` | Add/delete/edit products; invalidates Redis cache |
| `src/pages/customer/StoreListing.tsx` | Search & List Stores | `GET /api/customer/stores` | Reads from Redis cached merchant directory |
| `src/pages/customer/StoreFront.tsx` | Browse Merchant Menu | `GET /api/customer/menu/:id` | Paginated catalog queries |
| `src/pages/customer/CheckoutView.tsx` | Submit Order | `POST /api/orders` | Locks inventory in Redis, creates order queue item |
| `src/pages/courier/Dashboard.tsx` | Live GPS & Dispatch | `WS /api/courier/socket` | Bidirectional websocket for GPS updates |
