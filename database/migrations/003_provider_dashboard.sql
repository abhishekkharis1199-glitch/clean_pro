CREATE SCHEMA IF NOT EXISTS cleanpro;
SET search_path TO cleanpro, public;

DO $$ BEGIN
    CREATE TYPE cleanpro.booking_status AS ENUM (
        'requested', 'accepted', 'declined', 'cancelled', 'expired'
    );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
    CREATE TYPE cleanpro.job_status AS ENUM (
        'scheduled', 'on_the_way', 'arrived', 'in_progress', 'completed', 'cancelled'
    );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
    CREATE TYPE cleanpro.payout_status AS ENUM (
        'pending', 'processing', 'completed', 'failed'
    );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$ BEGIN
    CREATE TYPE cleanpro.support_ticket_status AS ENUM (
        'open', 'in_progress', 'resolved', 'closed'
    );
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

ALTER TABLE cleanpro.provider_profiles
    ADD COLUMN IF NOT EXISTS contact_person_name TEXT,
    ADD COLUMN IF NOT EXISTS business_description TEXT,
    ADD COLUMN IF NOT EXISTS accepting_new_bookings BOOLEAN NOT NULL DEFAULT TRUE,
    ADD COLUMN IF NOT EXISTS base_location TEXT,
    ADD COLUMN IF NOT EXISTS latitude NUMERIC(9,6),
    ADD COLUMN IF NOT EXISTS longitude NUMERIC(9,6),
    ADD COLUMN IF NOT EXISTS service_radius_km SMALLINT,
    ADD COLUMN IF NOT EXISTS profile_completed_at TIMESTAMPTZ;

DO $$ BEGIN
    ALTER TABLE cleanpro.provider_profiles
        ADD CONSTRAINT provider_profiles_service_radius_check
        CHECK (service_radius_km IS NULL OR service_radius_km BETWEEN 1 AND 100);
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

CREATE TABLE IF NOT EXISTS cleanpro.service_catalog (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL UNIQUE,
    slug TEXT NOT NULL UNIQUE,
    description TEXT,
    icon_key TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO cleanpro.service_catalog (name, slug, description)
VALUES
    ('Full home cleaning', 'full-home-cleaning', 'Complete residential cleaning'),
    ('Bathroom deep cleaning', 'bathroom-deep-cleaning', 'Deep bathroom cleaning'),
    ('Kitchen cleaning', 'kitchen-cleaning', 'Kitchen surface and appliance cleaning'),
    ('Sofa and upholstery', 'sofa-upholstery', 'Sofa and upholstery cleaning'),
    ('Office cleaning', 'office-cleaning', 'Commercial office cleaning')
ON CONFLICT (slug) DO NOTHING;

CREATE TABLE IF NOT EXISTS cleanpro.provider_services (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    provider_profile_id UUID NOT NULL REFERENCES cleanpro.provider_profiles(id) ON DELETE CASCADE,
    service_catalog_id UUID NOT NULL REFERENCES cleanpro.service_catalog(id) ON DELETE RESTRICT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    starting_price NUMERIC(12,2) NOT NULL CHECK (starting_price >= 0),
    quote_required BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (provider_profile_id, service_catalog_id)
);

CREATE INDEX IF NOT EXISTS provider_services_active_idx
    ON cleanpro.provider_services (service_catalog_id, is_active);

CREATE TABLE IF NOT EXISTS cleanpro.provider_availability (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    provider_profile_id UUID NOT NULL UNIQUE REFERENCES cleanpro.provider_profiles(id) ON DELETE CASCADE,
    is_accepting_bookings BOOLEAN NOT NULL DEFAULT TRUE,
    work_start_time TIME,
    work_end_time TIME,
    timezone TEXT NOT NULL DEFAULT 'Asia/Kolkata',
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CHECK (work_start_time IS NULL OR work_end_time IS NULL OR work_start_time < work_end_time)
);

CREATE TABLE IF NOT EXISTS cleanpro.provider_working_days (
    provider_profile_id UUID NOT NULL REFERENCES cleanpro.provider_profiles(id) ON DELETE CASCADE,
    day_of_week SMALLINT NOT NULL CHECK (day_of_week BETWEEN 1 AND 7),
    PRIMARY KEY (provider_profile_id, day_of_week)
);

CREATE TABLE IF NOT EXISTS cleanpro.provider_service_areas (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    provider_profile_id UUID NOT NULL REFERENCES cleanpro.provider_profiles(id) ON DELETE CASCADE,
    area_name TEXT NOT NULL,
    postal_code TEXT,
    latitude NUMERIC(9,6),
    longitude NUMERIC(9,6),
    radius_km SMALLINT CHECK (radius_km BETWEEN 1 AND 100),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS provider_service_areas_location_idx
    ON cleanpro.provider_service_areas (provider_profile_id, area_name);

CREATE TABLE IF NOT EXISTS cleanpro.bookings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_number TEXT NOT NULL UNIQUE,
    customer_id UUID NOT NULL REFERENCES cleanpro.users(id) ON DELETE RESTRICT,
    provider_profile_id UUID NOT NULL REFERENCES cleanpro.provider_profiles(id) ON DELETE RESTRICT,
    service_id UUID NOT NULL REFERENCES cleanpro.service_catalog(id) ON DELETE RESTRICT,
    booking_status cleanpro.booking_status NOT NULL DEFAULT 'requested',
    job_status cleanpro.job_status NOT NULL DEFAULT 'scheduled',
    scheduled_start TIMESTAMPTZ NOT NULL,
    scheduled_end TIMESTAMPTZ,
    customer_note TEXT,
    property_size TEXT,
    service_address TEXT NOT NULL,
    customer_phone TEXT,
    latitude NUMERIC(9,6),
    longitude NUMERIC(9,6),
    gross_amount NUMERIC(12,2) NOT NULL CHECK (gross_amount >= 0),
    platform_fee NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (platform_fee >= 0),
    provider_payout NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (provider_payout >= 0),
    accepted_at TIMESTAMPTZ,
    declined_at TIMESTAMPTZ,
    started_at TIMESTAMPTZ,
    completed_at TIMESTAMPTZ,
    cancelled_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS bookings_provider_status_schedule_idx
    ON cleanpro.bookings (provider_profile_id, booking_status, job_status, scheduled_start);

CREATE INDEX IF NOT EXISTS bookings_customer_created_idx
    ON cleanpro.bookings (customer_id, created_at DESC);

CREATE TABLE IF NOT EXISTS cleanpro.booking_status_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_id UUID NOT NULL REFERENCES cleanpro.bookings(id) ON DELETE CASCADE,
    old_status cleanpro.job_status,
    new_status cleanpro.job_status NOT NULL,
    changed_by UUID REFERENCES cleanpro.users(id),
    note TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS booking_status_history_booking_idx
    ON cleanpro.booking_status_history (booking_id, created_at DESC);

CREATE TABLE IF NOT EXISTS cleanpro.provider_reviews (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_id UUID NOT NULL UNIQUE REFERENCES cleanpro.bookings(id) ON DELETE CASCADE,
    provider_profile_id UUID NOT NULL REFERENCES cleanpro.provider_profiles(id) ON DELETE CASCADE,
    customer_id UUID NOT NULL REFERENCES cleanpro.users(id) ON DELETE CASCADE,
    rating SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
    comment TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS provider_reviews_profile_created_idx
    ON cleanpro.provider_reviews (provider_profile_id, created_at DESC);

CREATE TABLE IF NOT EXISTS cleanpro.provider_payout_accounts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    provider_profile_id UUID NOT NULL REFERENCES cleanpro.provider_profiles(id) ON DELETE CASCADE,
    account_type TEXT NOT NULL CHECK (account_type IN ('bank', 'upi')),
    account_mask TEXT NOT NULL,
    encrypted_account_details TEXT NOT NULL,
    is_default BOOLEAN NOT NULL DEFAULT TRUE,
    is_verified BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS cleanpro.payout_transactions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_id UUID REFERENCES cleanpro.bookings(id) ON DELETE SET NULL,
    provider_profile_id UUID NOT NULL REFERENCES cleanpro.provider_profiles(id) ON DELETE CASCADE,
    payout_account_id UUID REFERENCES cleanpro.provider_payout_accounts(id) ON DELETE SET NULL,
    gross_amount NUMERIC(12,2) NOT NULL,
    platform_fee NUMERIC(12,2) NOT NULL,
    payout_amount NUMERIC(12,2) NOT NULL,
    status cleanpro.payout_status NOT NULL DEFAULT 'pending',
    external_payout_reference TEXT,
    scheduled_at TIMESTAMPTZ,
    processed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS payout_transactions_provider_idx
    ON cleanpro.payout_transactions (provider_profile_id, created_at DESC);

CREATE TABLE IF NOT EXISTS cleanpro.provider_support_tickets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    provider_profile_id UUID NOT NULL REFERENCES cleanpro.provider_profiles(id) ON DELETE CASCADE,
    category TEXT NOT NULL,
    subject TEXT NOT NULL,
    description TEXT NOT NULL,
    status cleanpro.support_ticket_status NOT NULL DEFAULT 'open',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    resolved_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS provider_support_status_idx
    ON cleanpro.provider_support_tickets (provider_profile_id, status, created_at DESC);

CREATE TABLE IF NOT EXISTS cleanpro.provider_notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    provider_profile_id UUID NOT NULL REFERENCES cleanpro.provider_profiles(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    notification_type TEXT NOT NULL,
    related_booking_id UUID REFERENCES cleanpro.bookings(id) ON DELETE CASCADE,
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS provider_notifications_unread_idx
    ON cleanpro.provider_notifications (provider_profile_id, is_read, created_at DESC);
