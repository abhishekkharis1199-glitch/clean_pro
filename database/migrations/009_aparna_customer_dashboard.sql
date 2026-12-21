CREATE SCHEMA IF NOT EXISTS cleanpro;
SET search_path TO cleanpro, public;

DO $$
DECLARE
    aparna_customer_id UUID;
BEGIN
    SELECT id INTO aparna_customer_id
    FROM cleanpro.users
    WHERE lower(email) = 'apzajith60@gmail.com'
      AND role = 'customer';

    IF aparna_customer_id IS NULL THEN
        RAISE EXCEPTION 'Customer account apzajith60@gmail.com was not found';
    END IF;

    UPDATE cleanpro.users
    SET first_name='Aparna', last_name='Ajith', updated_at=now()
    WHERE id=aparna_customer_id;

    DELETE FROM cleanpro.customer_saved_providers WHERE customer_id=aparna_customer_id;
    DELETE FROM cleanpro.customer_notifications WHERE customer_id=aparna_customer_id;
    DELETE FROM cleanpro.bookings WHERE customer_id=aparna_customer_id;

    INSERT INTO cleanpro.customer_reward_accounts (customer_id, points)
    VALUES (aparna_customer_id, 1250)
    ON CONFLICT (customer_id) DO UPDATE SET points=1250, updated_at=now();

    INSERT INTO cleanpro.customer_saved_providers (customer_id, provider_profile_id)
    SELECT aparna_customer_id, p.id
    FROM cleanpro.provider_profiles p
    JOIN cleanpro.users u ON u.id=p.user_id
    WHERE u.email IN (
        'demo.sparkle@cleanhome.example',
        'demo.brightwire@cleanhome.example',
        'demo.flowfix@cleanhome.example'
    )
    ON CONFLICT DO NOTHING;

    INSERT INTO cleanpro.customer_notifications
        (customer_id, title, message, notification_type, is_read)
    VALUES
        (aparna_customer_id, 'Your cleaning visit is tomorrow', 'Sparkle Cleaners · 10:00 AM', 'booking', FALSE),
        (aparna_customer_id, 'Payment successful', '₹499 · Deep home cleaning', 'payment', FALSE),
        (aparna_customer_id, 'Rate your recent service', 'How was your electrical safety check?', 'review', TRUE);

    INSERT INTO cleanpro.bookings
        (booking_number, customer_id, provider_profile_id, service_id,
         booking_status, job_status, scheduled_start, scheduled_end,
         service_address, gross_amount, provider_payout)
    SELECT 'CP-APARNA-UPCOMING',
           aparna_customer_id,
           p.id,
           sc.id,
           'accepted',
           'scheduled',
           date_trunc('day', now()) + interval '1 day 10 hours',
           date_trunc('day', now()) + interval '1 day 12 hours',
           'Green Valley Apartments, Flat 402, 12th Main, Bengaluru',
           499,
           399
    FROM cleanpro.provider_profiles p
    JOIN cleanpro.users pu ON pu.id=p.user_id
    JOIN cleanpro.service_catalog sc ON sc.slug='full-home-cleaning'
    WHERE pu.email='demo.sparkle@cleanhome.example';

    INSERT INTO cleanpro.bookings
        (booking_number, customer_id, provider_profile_id, service_id,
         booking_status, job_status, scheduled_start, scheduled_end,
         service_address, gross_amount, provider_payout, completed_at)
    SELECT v.booking_number,
           aparna_customer_id,
           p.id,
           sc.id,
           'accepted',
           'completed',
           now() - (v.days_ago || ' days')::interval,
           now() - (v.days_ago || ' days')::interval + interval '2 hours',
           'Green Valley Apartments, Flat 402, 12th Main, Bengaluru',
           v.amount,
           v.amount * 0.8,
           now() - (v.days_ago || ' days')::interval
    FROM (VALUES
        ('CP-APARNA-CLEANING', 'demo.sparkle@cleanhome.example', 'full-home-cleaning', 499::numeric, 28),
        ('CP-APARNA-PLUMBING', 'demo.flowfix@cleanhome.example', 'bathroom-deep-cleaning', 349::numeric, 19),
        ('CP-APARNA-ELECTRIC', 'demo.brightwire@cleanhome.example', 'kitchen-cleaning', 599::numeric, 6)
    ) AS v(booking_number, provider_email, service_slug, amount, days_ago)
    JOIN cleanpro.provider_profiles p ON p.user_id=(SELECT u.id FROM cleanpro.users u WHERE u.email=v.provider_email)
    JOIN cleanpro.service_catalog sc ON sc.slug=v.service_slug
    ON CONFLICT (booking_number) DO NOTHING;

    INSERT INTO cleanpro.provider_reviews
        (booking_id, provider_profile_id, customer_id, rating, comment)
    SELECT b.id, b.provider_profile_id, aparna_customer_id, v.rating, v.comment
    FROM cleanpro.bookings b
    JOIN (VALUES
        ('CP-APARNA-CLEANING', 5::smallint, 'Excellent deep cleaning and very professional team.'),
        ('CP-APARNA-PLUMBING', 4::smallint, 'Fixed the issue quickly and arrived on time.')
    ) AS v(booking_number, rating, comment)
      ON v.booking_number=b.booking_number
    ON CONFLICT (booking_id) DO NOTHING;
END $$;
