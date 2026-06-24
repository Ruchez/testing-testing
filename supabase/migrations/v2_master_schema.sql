-- ============================================================
-- MUNCHEEZ V2: MASTER SCHEMA — IDEMPOTENT EDITION
-- Safe to run multiple times. Uses IF NOT EXISTS everywhere.
-- Project: jjkieifzptlqujwbhgle.supabase.co
-- ============================================================

-- STEP 1: Extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- STEP 2: Enums (safe: only create if they don't exist)
DO $$ BEGIN
    CREATE TYPE user_role AS ENUM ('customer', 'merchant', 'courier', 'admin');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    CREATE TYPE merchant_type AS ENUM ('Restaurant', 'Supermarket', 'Pharmacy', 'Water', 'Flowers');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    CREATE TYPE merchant_status AS ENUM ('PENDING', 'VERIFICATION_PENDING', 'APPROVED', 'SUSPENDED', 'DELETED');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    CREATE TYPE rider_status AS ENUM ('PENDING', 'APPROVED', 'SUSPENDED', 'DELETED');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    CREATE TYPE order_status AS ENUM (
        'CREATED', 'PAYMENT_PENDING', 'PAYMENT_CONFIRMED', 'ACCEPTED',
        'PREPARING', 'READY_FOR_PICKUP', 'RIDER_ASSIGNED', 'PICKED_UP',
        'OUT_FOR_DELIVERY', 'DELIVERED', 'COMPLETED', 'CANCELLED', 'FAILED'
    );
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    CREATE TYPE complaint_status AS ENUM ('OPEN', 'INVESTIGATING', 'RESOLVED', 'CLOSED');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    CREATE TYPE complaint_priority AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'URGENT');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
    CREATE TYPE warning_severity AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- STEP 3: Core Tables

CREATE TABLE IF NOT EXISTS profiles (
    id           UUID REFERENCES auth.users ON DELETE CASCADE PRIMARY KEY,
    full_name    TEXT,
    phone        TEXT UNIQUE,
    role         user_role DEFAULT 'customer',
    avatar_url   TEXT,
    status       TEXT DEFAULT 'ACTIVE',
    created_at   TIMESTAMPTZ DEFAULT NOW(),
    updated_at   TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS merchants (
    id                UUID REFERENCES profiles(id) ON DELETE CASCADE PRIMARY KEY,
    business_name     TEXT NOT NULL,
    type              merchant_type NOT NULL DEFAULT 'Restaurant',
    status            merchant_status DEFAULT 'PENDING',
    logo_url          TEXT,
    cover_url         TEXT,
    description       TEXT,
    address           TEXT,
    kra_pin           TEXT,
    health_permit     TEXT,
    mpesa_till        TEXT,
    mpesa_shortcode   TEXT,
    operating_hours   JSONB DEFAULT '{}'::jsonb,
    branding          JSONB DEFAULT '{}'::jsonb,
    is_active         BOOLEAN DEFAULT false,
    created_at        TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS riders (
    id              UUID REFERENCES profiles(id) ON DELETE CASCADE PRIMARY KEY,
    vehicle_type    TEXT DEFAULT 'Motorbike',
    vehicle_make    TEXT,
    vehicle_model   TEXT,
    vehicle_plate   TEXT,
    status          rider_status DEFAULT 'PENDING',
    is_online       BOOLEAN DEFAULT false,
    rating          DECIMAL(3,2) DEFAULT 5.0,
    total_orders    INTEGER DEFAULT 0,
    has_id_doc      BOOLEAN DEFAULT false,
    has_license     BOOLEAN DEFAULT false,
    has_logbook     BOOLEAN DEFAULT false,
    has_helmet      BOOLEAN DEFAULT false,
    has_thermal_bag BOOLEAN DEFAULT false,
    has_vest        BOOLEAN DEFAULT false,
    created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- STEP 4: Product Catalog
CREATE TABLE IF NOT EXISTS categories (
    id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    merchant_id UUID REFERENCES merchants(id) ON DELETE CASCADE,
    name        TEXT NOT NULL,
    priority    INTEGER DEFAULT 0
);

CREATE TABLE IF NOT EXISTS products (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    merchant_id     UUID REFERENCES merchants(id) ON DELETE CASCADE,
    category_id     UUID REFERENCES categories(id) ON DELETE SET NULL,
    name            TEXT NOT NULL,
    description     TEXT,
    price           DECIMAL(12,2) NOT NULL,
    image_url       TEXT,
    is_available    BOOLEAN DEFAULT true,
    stock_level     INTEGER,
    sku             TEXT,
    is_featured     BOOLEAN DEFAULT false,
    metadata        JSONB DEFAULT '{}'::jsonb,
    created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- STEP 5: Order Engine
CREATE TABLE IF NOT EXISTS orders (
    id                      UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    customer_id             UUID REFERENCES profiles(id),
    merchant_id             UUID REFERENCES merchants(id),
    rider_id                UUID REFERENCES riders(id),
    status                  order_status DEFAULT 'CREATED',
    total                   DECIMAL(12,2) NOT NULL DEFAULT 0,
    delivery_fee            DECIMAL(12,2) DEFAULT 0,
    service_fee             DECIMAL(12,2) DEFAULT 0,
    delivery_address        TEXT,
    delivery_instructions   TEXT,
    payment_method          TEXT DEFAULT 'MPESA',
    payment_status          TEXT DEFAULT 'PENDING',
    mpesa_code              TEXT,
    notes                   TEXT,
    items                   JSONB NOT NULL DEFAULT '[]'::jsonb,
    created_at              TIMESTAMPTZ DEFAULT NOW(),
    updated_at              TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS order_status_history (
    id          UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_id    UUID REFERENCES orders(id) ON DELETE CASCADE,
    status      order_status NOT NULL,
    changed_by  UUID REFERENCES profiles(id),
    note        TEXT,
    created_at  TIMESTAMPTZ DEFAULT NOW()
);

-- STEP 6: Financial Engine
CREATE TABLE IF NOT EXISTS wallet_ledger (
    id                  UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id             UUID REFERENCES profiles(id) ON DELETE CASCADE,
    order_id            UUID REFERENCES orders(id) ON DELETE SET NULL,
    amount              DECIMAL(12,2) NOT NULL,
    transaction_type    TEXT NOT NULL,
    metadata            JSONB DEFAULT '{}'::jsonb,
    created_at          TIMESTAMPTZ DEFAULT NOW()
);

-- STEP 7: Support Engine
CREATE TABLE IF NOT EXISTS complaints (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_id        UUID REFERENCES orders(id) ON DELETE SET NULL,
    filed_by        UUID REFERENCES profiles(id),
    against_id      UUID REFERENCES profiles(id),
    subject         TEXT NOT NULL,
    description     TEXT NOT NULL,
    priority        complaint_priority DEFAULT 'MEDIUM',
    status          complaint_status DEFAULT 'OPEN',
    resolution      TEXT,
    created_at      TIMESTAMPTZ DEFAULT NOW(),
    updated_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS warnings (
    id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    issued_to    UUID REFERENCES profiles(id) ON DELETE CASCADE,
    issued_by    UUID REFERENCES profiles(id),
    severity     warning_severity DEFAULT 'LOW',
    reason       TEXT NOT NULL,
    details      TEXT,
    acknowledged BOOLEAN DEFAULT false,
    created_at   TIMESTAMPTZ DEFAULT NOW()
);

-- STEP 8: Marketing Engine
CREATE TABLE IF NOT EXISTS campaigns (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name            TEXT NOT NULL,
    type            TEXT NOT NULL,
    status          TEXT DEFAULT 'DRAFT',
    target_zone     TEXT,
    discount_type   TEXT,
    discount_value  DECIMAL(8,2),
    start_at        TIMESTAMPTZ,
    end_at          TIMESTAMPTZ,
    created_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS promo_codes (
    id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    campaign_id     UUID REFERENCES campaigns(id) ON DELETE SET NULL,
    code            TEXT UNIQUE NOT NULL,
    discount_type   TEXT NOT NULL,
    discount_value  DECIMAL(8,2) NOT NULL,
    usage_count     INTEGER DEFAULT 0,
    usage_limit     INTEGER,
    expires_at      TIMESTAMPTZ,
    is_active       BOOLEAN DEFAULT true,
    created_at      TIMESTAMPTZ DEFAULT NOW()
);

-- STEP 9: Triggers (CREATE OR REPLACE = always safe)
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, phone, role, status)
  VALUES (
    new.id,
    new.raw_user_meta_data->>'full_name',
    new.raw_user_meta_data->>'phone',
    COALESCE((new.raw_user_meta_data->>'role')::user_role, 'customer'),
    'ACTIVE'
  )
  ON CONFLICT (id) DO NOTHING;

  IF new.raw_user_meta_data->>'role' = 'merchant' THEN
    INSERT INTO public.merchants (id, business_name, type, status, kra_pin, health_permit, mpesa_till, address)
    VALUES (
      new.id,
      COALESCE(new.raw_user_meta_data->>'full_name', 'Unnamed Business'),
      COALESCE((new.raw_user_meta_data->>'merchant_type')::merchant_type, 'Restaurant'),
      'PENDING',
      new.raw_user_meta_data->>'kra_pin',
      new.raw_user_meta_data->>'health_permit',
      new.raw_user_meta_data->>'mpesa_till',
      new.raw_user_meta_data->>'address'
    )
    ON CONFLICT (id) DO NOTHING;
  END IF;

  IF new.raw_user_meta_data->>'role' = 'courier' THEN
    INSERT INTO public.riders (id, vehicle_type, status)
    VALUES (
      new.id,
      COALESCE(new.raw_user_meta_data->>'vehicle_type', 'Motorbike'),
      'PENDING'
    )
    ON CONFLICT (id) DO NOTHING;
  END IF;

  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Drop and recreate trigger (so it's always fresh)
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE handle_new_user();

CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS trigger AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS orders_updated_at ON orders;
CREATE TRIGGER orders_updated_at BEFORE UPDATE ON orders
  FOR EACH ROW EXECUTE PROCEDURE update_updated_at();

DROP TRIGGER IF EXISTS profiles_updated_at ON profiles;
CREATE TRIGGER profiles_updated_at BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE PROCEDURE update_updated_at();

-- STEP 10: RLS
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE merchants ENABLE ROW LEVEL SECURITY;
ALTER TABLE riders ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE wallet_ledger ENABLE ROW LEVEL SECURITY;
ALTER TABLE complaints ENABLE ROW LEVEL SECURITY;
ALTER TABLE warnings ENABLE ROW LEVEL SECURITY;

-- STEP 11: RLS Policies (drop first so they don't duplicate)
-- Profiles
DROP POLICY IF EXISTS "Profiles readable by all" ON profiles;
DROP POLICY IF EXISTS "Users update own profile" ON profiles;
DROP POLICY IF EXISTS "Users insert own profile" ON profiles;
CREATE POLICY "Profiles readable by all" ON profiles FOR SELECT USING (true);
CREATE POLICY "Users update own profile" ON profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Users insert own profile" ON profiles FOR INSERT WITH CHECK (auth.uid() = id);

-- Merchants
DROP POLICY IF EXISTS "Merchants readable by all" ON merchants;
DROP POLICY IF EXISTS "Merchants update own record" ON merchants;
CREATE POLICY "Merchants readable by all" ON merchants FOR SELECT USING (true);
CREATE POLICY "Merchants update own record" ON merchants FOR UPDATE USING (auth.uid() = id);

-- Riders
DROP POLICY IF EXISTS "Riders readable by all" ON riders;
DROP POLICY IF EXISTS "Riders update own record" ON riders;
CREATE POLICY "Riders readable by all" ON riders FOR SELECT USING (true);
CREATE POLICY "Riders update own record" ON riders FOR UPDATE USING (auth.uid() = id);

-- Products
DROP POLICY IF EXISTS "Products visible to all" ON products;
DROP POLICY IF EXISTS "All products visible to merchant" ON products;
DROP POLICY IF EXISTS "Merchants manage own products" ON products;
CREATE POLICY "Products visible to all" ON products FOR SELECT USING (is_available = true);
CREATE POLICY "All products visible to merchant" ON products FOR SELECT USING (auth.uid() = merchant_id);
CREATE POLICY "Merchants manage own products" ON products FOR ALL USING (auth.uid() = merchant_id);

-- Orders
DROP POLICY IF EXISTS "Order parties can view" ON orders;
DROP POLICY IF EXISTS "Customers can create orders" ON orders;
DROP POLICY IF EXISTS "Order parties can update" ON orders;
CREATE POLICY "Order parties can view" ON orders FOR SELECT USING (
  auth.uid() = customer_id OR auth.uid() = merchant_id OR auth.uid() = rider_id
);
CREATE POLICY "Customers can create orders" ON orders FOR INSERT WITH CHECK (auth.uid() = customer_id);
CREATE POLICY "Order parties can update" ON orders FOR UPDATE USING (
  auth.uid() = merchant_id OR auth.uid() = rider_id
);

-- Wallet
DROP POLICY IF EXISTS "Users see own wallet" ON wallet_ledger;
CREATE POLICY "Users see own wallet" ON wallet_ledger FOR SELECT USING (auth.uid() = user_id);

-- Complaints
DROP POLICY IF EXISTS "Users see own complaints" ON complaints;
DROP POLICY IF EXISTS "Users create complaints" ON complaints;
CREATE POLICY "Users see own complaints" ON complaints FOR SELECT USING (auth.uid() = filed_by OR auth.uid() = against_id);
CREATE POLICY "Users create complaints" ON complaints FOR INSERT WITH CHECK (auth.uid() = filed_by);

-- Warnings
DROP POLICY IF EXISTS "Users see own warnings" ON warnings;
CREATE POLICY "Users see own warnings" ON warnings FOR SELECT USING (auth.uid() = issued_to);
