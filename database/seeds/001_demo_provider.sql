BEGIN;

DO $$
DECLARE
    provider_user cleanpro.users%ROWTYPE;
    profile_id UUID;
BEGIN
    SELECT * INTO provider_user
    FROM cleanpro.users
    WHERE role = 'provider'
    ORDER BY created_at DESC
    LIMIT 1;

    IF provider_user.id IS NULL THEN
        SELECT * INTO provider_user
        FROM cleanpro.users
        ORDER BY created_at DESC
        LIMIT 1;

        IF provider_user.id IS NOT NULL THEN
            UPDATE cleanpro.users SET role = 'provider', updated_at = now()
            WHERE id = provider_user.id;
        END IF;
    END IF;

    IF provider_user.id IS NOT NULL THEN
        INSERT INTO cleanpro.provider_profiles (
            user_id, business_name, service_category, team_size,
            review_status, contact_person_name, business_description,
            accepting_new_bookings, base_location, service_radius_km,
            profile_completed_at
        ) VALUES (
            provider_user.id, 'BrightNest Cleaning', 'regular', 5,
            'approved', provider_user.first_name || ' ' || provider_user.last_name,
            'Professional home and deep cleaning services.', TRUE,
            'Ernakulam, Kerala', 10, now()
        )
        ON CONFLICT (user_id) DO UPDATE SET
            business_name = EXCLUDED.business_name,
            accepting_new_bookings = EXCLUDED.accepting_new_bookings,
            base_location = EXCLUDED.base_location,
            service_radius_km = EXCLUDED.service_radius_km,
            review_status = 'approved',
            updated_at = now()
        RETURNING id INTO profile_id;

        INSERT INTO cleanpro.provider_availability (
            provider_profile_id, is_accepting_bookings,
            work_start_time, work_end_time, timezone
        ) VALUES (
            profile_id, TRUE, '09:00', '18:00', 'Asia/Kolkata'
        ) ON CONFLICT (provider_profile_id) DO UPDATE SET
            is_accepting_bookings = TRUE,
            work_start_time = '09:00',
            work_end_time = '18:00',
            updated_at = now();

        INSERT INTO cleanpro.provider_working_days (provider_profile_id, day_of_week)
        SELECT profile_id, day
        FROM unnest(ARRAY[1,2,3,4,5]) AS day
        ON CONFLICT DO NOTHING;

        INSERT INTO cleanpro.provider_services (
            provider_profile_id, service_catalog_id, is_active,
            starting_price, quote_required
        )
        SELECT profile_id, sc.id,
               sc.slug <> 'office-cleaning',
               CASE sc.slug
                   WHEN 'full-home-cleaning' THEN 1499
                   WHEN 'bathroom-deep-cleaning' THEN 499
                   WHEN 'kitchen-cleaning' THEN 699
                   WHEN 'sofa-upholstery' THEN 799
                   ELSE 0
               END,
               sc.slug = 'office-cleaning'
        FROM cleanpro.service_catalog sc
        ON CONFLICT (provider_profile_id, service_catalog_id) DO UPDATE SET
            is_active = EXCLUDED.is_active,
            starting_price = EXCLUDED.starting_price,
            quote_required = EXCLUDED.quote_required,
            updated_at = now();
    END IF;
END $$;

COMMIT;
