DO $$ BEGIN
    CREATE TYPE cleanpro.provider_quote_status AS ENUM (
        'pending',
        'quoted',
        'approved',
        'declined',
        'expired'
    );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS cleanpro.provider_quotes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_id UUID NOT NULL UNIQUE REFERENCES cleanpro.bookings(id) ON DELETE CASCADE,
    provider_profile_id UUID NOT NULL REFERENCES cleanpro.provider_profiles(id) ON DELETE CASCADE,
    customer_id UUID NOT NULL REFERENCES cleanpro.users(id) ON DELETE CASCADE,
    status cleanpro.provider_quote_status NOT NULL DEFAULT 'pending',
    quoted_amount NUMERIC(12,2),
    quote_note TEXT,
    valid_until TIMESTAMPTZ,
    quoted_at TIMESTAMPTZ,
    approved_at TIMESTAMPTZ,
    declined_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS provider_quotes_customer_status_idx
    ON cleanpro.provider_quotes (customer_id, status, created_at DESC);
