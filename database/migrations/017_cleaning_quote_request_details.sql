ALTER TABLE cleanpro.cleaning_provider_cart_items
    ADD COLUMN IF NOT EXISTS service_category_slug TEXT,
    ADD COLUMN IF NOT EXISTS property_type TEXT,
    ADD COLUMN IF NOT EXISTS occupancy_status TEXT,
    ADD COLUMN IF NOT EXISTS furnishing_status TEXT,
    ADD COLUMN IF NOT EXISTS preferred_start_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS customer_requirements TEXT;
