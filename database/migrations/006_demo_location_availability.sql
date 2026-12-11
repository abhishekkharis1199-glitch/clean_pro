SET search_path TO cleanpro, public;

-- Demo data: all services are available at PIN 680003.
-- Use area/city values for matching and retain the PIN code for precise lookup.
INSERT INTO cleanpro.service_location_availability
    (service_id, city, area, postal_code, state)
SELECT service.id, 'Thrissur', 'Ayyanthole', '680003', 'Kerala'
FROM cleanpro.services service
WHERE service.is_active = true
ON CONFLICT (service_id, city, area, postal_code) DO NOTHING;

-- PIN 682030 intentionally has no availability mappings.
DELETE FROM cleanpro.service_location_availability
WHERE postal_code = '682030';
