-- Muncheez Staging Seed Data
-- For test/staging environments only

-- 1. SEED MERCHANTS
INSERT INTO public.merchants (id, business_name, status, owner_name, email, address)
VALUES 
('00000000-0000-0000-0000-000000000001', 'Java House - Nairobi Central', 'APPROVED', 'John Doe', 'john@javahouse.co.ke', 'Mama Ngina St'),
('00000000-0000-0000-0000-000000000002', 'Carrefour - Sarit Centre', 'PENDING', 'Jane Smith', 'jane.s@carrefour.com', 'Westlands'),
('00000000-0000-0000-0000-000000000003', 'GoodLife Pharmacy', 'UNDER_REVIEW', 'Dr. Musa', 'musa@goodlife.com', 'Sarit Hub');

-- 2. SEED RIDERS
INSERT INTO public.riders (id, name, status, is_online, vehicle_type)
VALUES 
('10000000-0000-0000-0000-000000000001', 'Kevin Boda', 'ACTIVE', true, 'Motorbike'),
('10000000-0000-0000-0000-000000000002', 'Sarah Cyclist', 'ACTIVE', false, 'Bicycle'),
('10000000-0000-0000-0000-000000000003', 'Amos Fast', 'PENDING', false, 'Motorbike');

-- 3. INITIAL WALLET BALANCES
INSERT INTO public.wallet_ledger (user_id, amount, transaction_type, metadata)
VALUES 
('10000000-0000-0000-0000-000000000001', 500.00, 'SYSTEM_CREDIT', '{"reason": "Signup Bonus"}');
