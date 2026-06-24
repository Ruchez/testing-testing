-- Fix: Add explicit public schema and search_path to the trigger function
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  -- Insert into profiles using explicit schema casting
  INSERT INTO public.profiles (id, full_name, phone, role, status)
  VALUES (
    new.id,
    new.raw_user_meta_data->>'full_name',
    new.raw_user_meta_data->>'phone',
    COALESCE((new.raw_user_meta_data->>'role')::public.user_role, 'customer'::public.user_role),
    'ACTIVE'
  )
  ON CONFLICT (id) DO NOTHING;

  -- Insert merchant if applicable
  IF new.raw_user_meta_data->>'role' = 'merchant' THEN
    INSERT INTO public.merchants (id, business_name, type, status, kra_pin, health_permit, mpesa_till, address)
    VALUES (
      new.id,
      COALESCE(new.raw_user_meta_data->>'full_name', 'Unnamed Business'),
      COALESCE((new.raw_user_meta_data->>'merchant_type')::public.merchant_type, 'Restaurant'::public.merchant_type),
      'PENDING',
      new.raw_user_meta_data->>'kra_pin',
      new.raw_user_meta_data->>'health_permit',
      new.raw_user_meta_data->>'mpesa_till',
      new.raw_user_meta_data->>'address'
    )
    ON CONFLICT (id) DO NOTHING;
  END IF;

  -- Insert rider if applicable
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
$$;
