CREATE TABLE IF NOT EXISTS cleanpro.cleaning_provider_cart_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    cart_id UUID NOT NULL REFERENCES cleanpro.cleaning_carts(id) ON DELETE CASCADE,
    provider_profile_id UUID NOT NULL REFERENCES cleanpro.provider_profiles(id) ON DELETE CASCADE,
    category_slug TEXT NOT NULL,
    property_size TEXT NOT NULL,
    square_feet INTEGER NOT NULL CHECK (square_feet > 0),
    calculated_price NUMERIC(12,2) NOT NULL CHECK (calculated_price >= 0),
    provider_name TEXT NOT NULL,
    provider_image TEXT,
    duties JSONB NOT NULL DEFAULT '[]'::jsonb,
    quantity SMALLINT NOT NULL DEFAULT 1 CHECK (quantity BETWEEN 1 AND 10),
    is_deleted BOOLEAN NOT NULL DEFAULT FALSE,
    deleted_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (cart_id, provider_profile_id, category_slug, property_size, square_feet)
);

ALTER TABLE cleanpro.cleaning_provider_cart_items
    ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ;
