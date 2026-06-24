-- Phase 0: Infrastructure Hardening Migration
-- Muncheez Production Scaling

-- 1. USER ROLES & APP MODES
-- ==========================================
DO $$ BEGIN
    CREATE TYPE public.app_role AS ENUM ('customer', 'merchant', 'courier', 'admin');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- Extend Profiles
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS role public.app_role DEFAULT 'customer',
ADD COLUMN IF NOT EXISTS is_deleted BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;

-- 2. PARTNER LIFECYCLE ENUMS
-- ==========================================
DO $$ BEGIN
    CREATE TYPE public.merchant_status AS ENUM ('PENDING', 'APPROVED', 'SUSPENDED', 'REJECTED', 'UNDER_REVIEW');
    CREATE TYPE public.rider_status AS ENUM ('PENDING', 'ACTIVE', 'SUSPENDED', 'OFFBOARDED');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- 3. AUDIT LOGGING SYSTEM
-- ==========================================
CREATE TABLE IF NOT EXISTS public.audit_logs (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    table_name TEXT NOT NULL,
    record_id UUID NOT NULL,
    action TEXT NOT NULL,
    old_data JSONB,
    new_data JSONB,
    changed_by UUID REFERENCES auth.users(id),
    created_at TIMESTAMPTZ DEFAULT now()
);

-- Audit Trigger Function
CREATE OR REPLACE FUNCTION public.audit_all_changes()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.audit_logs (table_name, record_id, action, old_data, new_data, changed_by)
    VALUES (
        TG_TABLE_NAME,
        COALESCE(NEW.id, OLD.id),
        TG_OP,
        to_jsonb(OLD),
        to_jsonb(NEW),
        auth.uid()
    );
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 4. WALLET LEDGER (DOUBLE-ENTRY)
-- ==========================================
CREATE TABLE IF NOT EXISTS public.wallet_ledger (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) NOT NULL,
    amount DECIMAL(12,2) NOT NULL,
    transaction_type TEXT NOT NULL,
    reference_id UUID,
    metadata JSONB,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- 5. ORDER EVENT TRACKING
-- ==========================================
CREATE TABLE IF NOT EXISTS public.order_events (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    order_id UUID NOT NULL,
    from_status TEXT,
    to_status TEXT NOT NULL,
    actor_id UUID REFERENCES auth.users(id),
    created_at TIMESTAMPTZ DEFAULT now()
);

-- 6. MERCHANT & RIDER CORE TABLES (Hardened)
-- ==========================================
CREATE TABLE IF NOT EXISTS public.merchants (
    id UUID REFERENCES auth.users(id) PRIMARY KEY,
    business_name TEXT NOT NULL,
    status public.merchant_status DEFAULT 'PENDING',
    owner_name TEXT,
    owner_phone TEXT,
    email TEXT,
    address TEXT,
    is_deleted BOOLEAN DEFAULT false,
    deleted_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.riders (
    id UUID REFERENCES auth.users(id) PRIMARY KEY,
    name TEXT NOT NULL,
    status public.rider_status DEFAULT 'PENDING',
    is_online BOOLEAN DEFAULT false,
    vehicle_type TEXT,
    phone TEXT,
    is_deleted BOOLEAN DEFAULT false,
    deleted_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- Apply Audit to Partners
DROP TRIGGER IF EXISTS audit_merchants ON public.merchants;
CREATE TRIGGER audit_merchants AFTER INSERT OR UPDATE OR DELETE ON public.merchants FOR EACH ROW EXECUTE PROCEDURE public.audit_all_changes();

DROP TRIGGER IF EXISTS audit_riders ON public.riders;
CREATE TRIGGER audit_riders AFTER INSERT OR UPDATE OR DELETE ON public.riders FOR EACH ROW EXECUTE PROCEDURE public.audit_all_changes();
