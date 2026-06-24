-- ============================================================
-- MUNCHEEZ: CLEAN SLATE RESET
-- Run this FIRST in Supabase SQL Editor to wipe the schema
-- Then run v2_master_schema.sql fresh
-- ============================================================

-- Drop triggers
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP TRIGGER IF EXISTS orders_updated_at ON orders;
DROP TRIGGER IF EXISTS profiles_updated_at ON profiles;

-- Drop functions
DROP FUNCTION IF EXISTS public.handle_new_user();
DROP FUNCTION IF EXISTS public.update_updated_at();

-- Drop tables (in dependency order)
DROP TABLE IF EXISTS promo_codes CASCADE;
DROP TABLE IF EXISTS campaigns CASCADE;
DROP TABLE IF EXISTS warnings CASCADE;
DROP TABLE IF EXISTS complaints CASCADE;
DROP TABLE IF EXISTS wallet_ledger CASCADE;
DROP TABLE IF EXISTS order_status_history CASCADE;
DROP TABLE IF EXISTS orders CASCADE;
DROP TABLE IF EXISTS products CASCADE;
DROP TABLE IF EXISTS categories CASCADE;
DROP TABLE IF EXISTS riders CASCADE;
DROP TABLE IF EXISTS merchants CASCADE;
DROP TABLE IF EXISTS profiles CASCADE;

-- Drop enums
DROP TYPE IF EXISTS warning_severity;
DROP TYPE IF EXISTS complaint_priority;
DROP TYPE IF EXISTS complaint_status;
DROP TYPE IF EXISTS order_status;
DROP TYPE IF EXISTS rider_status;
DROP TYPE IF EXISTS merchant_status;
DROP TYPE IF EXISTS merchant_type;
DROP TYPE IF EXISTS user_role;
