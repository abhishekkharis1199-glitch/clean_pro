CREATE SCHEMA IF NOT EXISTS cleanpro;
SET search_path TO cleanpro, public;

CREATE TABLE IF NOT EXISTS cleanpro.customer_saved_providers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id UUID NOT NULL REFERENCES cleanpro.users(id) ON DELETE CASCADE,
    provider_profile_id UUID NOT NULL REFERENCES cleanpro.provider_profiles(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (customer_id, provider_profile_id)
);

CREATE TABLE IF NOT EXISTS cleanpro.customer_reward_accounts (
    customer_id UUID PRIMARY KEY REFERENCES cleanpro.users(id) ON DELETE CASCADE,
    points INTEGER NOT NULL DEFAULT 0 CHECK (points >= 0),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS cleanpro.customer_notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id UUID NOT NULL REFERENCES cleanpro.users(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    notification_type TEXT NOT NULL DEFAULT 'booking',
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS customer_notifications_customer_created_idx
    ON cleanpro.customer_notifications (customer_id, created_at DESC);

INSERT INTO cleanpro.users
    (first_name, last_name, email, phone_e164, password_hash, role, email_verified_at)
VALUES
    ('Sparkle', 'Cleaners', 'demo.sparkle@cleanhome.example', '+919810001001',
     '$2b$12$demoaccountdoesnotrequireavalidbcryptvalue', 'provider', now()),
    ('BrightWire', 'Electric', 'demo.brightwire@cleanhome.example', '+919810001002',
     '$2b$12$demoaccountdoesnotrequireavalidbcryptvalue', 'provider', now()),
    ('FlowFix', 'Plumbing', 'demo.flowfix@cleanhome.example', '+919810001003',
     '$2b$12$demoaccountdoesnotrequireavalidbcryptvalue', 'provider', now())
ON CONFLICT (email) DO UPDATE SET role='provider', is_active=TRUE, updated_at=now();

INSERT INTO cleanpro.provider_profiles
    (user_id, business_name, service_category, team_size, review_status,
     contact_person_name, business_description, accepting_new_bookings,
     base_location, latitude, longitude, service_radius_km, profile_completed_at, profile_photo_key)
SELECT u.id, v.business_name, v.category, v.team_size, 'approved',
       v.business_name, v.description, TRUE, v.location, v.latitude, v.longitude, 15, now(), v.photo_url
FROM cleanpro.users u
JOIN (VALUES
    ('demo.sparkle@cleanhome.example', 'Sparkle Cleaners', 'cleaning', 8,
     'Thorough and reliable home cleaning.', 'Indiranagar, Bengaluru', 12.9719, 77.6412,
     'https://images.unsplash.com/photo-1551836022-d5d88e9218df?auto=format&fit=crop&w=240&h=240&q=82'),
    ('demo.brightwire@cleanhome.example', 'BrightWire Electric', 'electricians', 6,
     'Safe electrical repairs and safety checks.', 'Koramangala, Bengaluru', 12.9352, 77.6245,
     'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=240&h=240&q=82'),
    ('demo.flowfix@cleanhome.example', 'FlowFix Plumbing', 'plumbers', 5,
     'Fast plumbing repairs and pipe maintenance.', 'Jayanagar, Bengaluru', 12.9250, 77.5938,
     'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=240&h=240&q=82')
) AS v(email, business_name, category, team_size, description, location, latitude, longitude, photo_url)
  ON u.email = v.email
ON CONFLICT (user_id) DO UPDATE SET
    business_name=EXCLUDED.business_name,
    service_category=EXCLUDED.service_category,
    review_status='approved',
    accepting_new_bookings=TRUE,
    base_location=EXCLUDED.base_location,
    profile_photo_key=EXCLUDED.profile_photo_key,
    updated_at=now();

INSERT INTO cleanpro.customer_reward_accounts (customer_id, points)
SELECT id, 1250 FROM cleanpro.users WHERE role='customer'
ON CONFLICT (customer_id) DO NOTHING;

INSERT INTO cleanpro.customer_saved_providers (customer_id, provider_profile_id)
SELECT c.id, p.id
FROM cleanpro.users c
CROSS JOIN cleanpro.provider_profiles p
JOIN cleanpro.users pu ON pu.id=p.user_id
WHERE c.role='customer'
  AND pu.email LIKE 'demo.%@cleanhome.example'
ON CONFLICT DO NOTHING;

INSERT INTO cleanpro.customer_notifications
    (customer_id, title, message, notification_type)
SELECT c.id, 'Your cleaning visit is coming up',
       'Sparkle Cleaners · 10:00 AM', 'booking'
FROM cleanpro.users c
WHERE c.role='customer'
  AND NOT EXISTS (
      SELECT 1 FROM cleanpro.customer_notifications n WHERE n.customer_id=c.id
  );

INSERT INTO cleanpro.customer_notifications
    (customer_id, title, message, notification_type)
SELECT c.id, 'Payment successful', '₹499 · Home cleaning', 'payment'
FROM cleanpro.users c
WHERE c.role='customer'
  AND (SELECT count(*) FROM cleanpro.customer_notifications n WHERE n.customer_id=c.id) < 2;

WITH customers AS (
    SELECT id FROM cleanpro.users WHERE role='customer'
),
catalog AS (
    SELECT id, slug, name FROM cleanpro.service_catalog
),
providers AS (
    SELECT p.id, u.email
    FROM cleanpro.provider_profiles p
    JOIN cleanpro.users u ON u.id=p.user_id
)
INSERT INTO cleanpro.bookings
    (booking_number, customer_id, provider_profile_id, service_id, booking_status, job_status,
     scheduled_start, scheduled_end, service_address, gross_amount, provider_payout)
SELECT 'CP-' || substring(c.id::text FROM 1 FOR 8) || '-' || substring(p.id::text FROM 1 FOR 4),
       c.id, p.id,
       coalesce((SELECT id FROM catalog WHERE slug='full-home-cleaning'),
                (SELECT id FROM cleanpro.service_catalog ORDER BY created_at LIMIT 1)),
       'accepted', 'scheduled',
       date_trunc('day', now()) + interval '1 day 10 hours',
       date_trunc('day', now()) + interval '1 day 12 hours',
       coalesce((SELECT address_line || ', ' || city FROM cleanpro.customer_addresses a
                 WHERE a.user_id=c.id AND a.is_default ORDER BY created_at LIMIT 1),
                'Bengaluru, Karnataka'),
       499, 399
FROM customers c
CROSS JOIN LATERAL (
    SELECT id FROM providers WHERE email='demo.sparkle@cleanhome.example' LIMIT 1
) p
WHERE NOT EXISTS (
    SELECT 1 FROM cleanpro.bookings b
    WHERE b.customer_id=c.id
      AND b.job_status='scheduled'
      AND b.scheduled_start >= now()
);

WITH seed_rows AS (
    SELECT *
    FROM (VALUES
        ('full-home-cleaning', 'demo.sparkle@cleanhome.example', 499::numeric, 28, 'CP-DEMO-1'),
        ('bathroom-deep-cleaning', 'demo.flowfix@cleanhome.example', 349::numeric, 19, 'CP-DEMO-2'),
        ('kitchen-cleaning', 'demo.brightwire@cleanhome.example', 599::numeric, 6, 'CP-DEMO-3')
    ) AS v(slug, provider_email, amount, days_ago, suffix)
),
customers AS (
    SELECT id FROM cleanpro.users WHERE role='customer'
)
INSERT INTO cleanpro.bookings
    (booking_number, customer_id, provider_profile_id, service_id,
     booking_status, job_status, scheduled_start, scheduled_end,
     service_address, gross_amount, provider_payout, completed_at)
SELECT v.suffix || '-' || substring(c.id::text FROM 1 FOR 8),
       c.id, p.id, sc.id,
       'accepted', 'completed',
       now() - (v.days_ago || ' days')::interval,
       now() - (v.days_ago || ' days')::interval + interval '2 hours',
       coalesce((SELECT address_line || ', ' || city FROM cleanpro.customer_addresses a
                 WHERE a.user_id=c.id AND a.is_default LIMIT 1),
                'Bengaluru, Karnataka'),
       v.amount, v.amount * 0.8,
       now() - (v.days_ago || ' days')::interval
FROM customers c
CROSS JOIN seed_rows v
JOIN cleanpro.service_catalog sc ON sc.slug=v.slug
JOIN cleanpro.provider_profiles p ON p.user_id=(SELECT u.id FROM cleanpro.users u WHERE u.email=v.provider_email)
WHERE NOT EXISTS (
    SELECT 1 FROM cleanpro.bookings b
    WHERE b.customer_id=c.id AND b.job_status='completed'
);
