CREATE SCHEMA IF NOT EXISTS cleanpro;
SET search_path TO cleanpro, public;

CREATE TABLE IF NOT EXISTS cleanpro.services (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    description TEXT,
    image_url TEXT,
    alt_text TEXT,
    starting_price NUMERIC(12,2),
    sort_order SMALLINT NOT NULL DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS cleanpro.service_location_availability (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    service_id UUID NOT NULL REFERENCES cleanpro.services(id) ON DELETE CASCADE,
    city TEXT NOT NULL,
    area TEXT,
    postal_code TEXT,
    state TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (service_id, city, area, postal_code)
);

CREATE INDEX IF NOT EXISTS service_location_availability_lookup_idx
    ON cleanpro.service_location_availability (is_active, city, area, postal_code);

INSERT INTO cleanpro.services
    (name, slug, description, image_url, alt_text, starting_price, sort_order)
VALUES
    ('Cleaning Services', 'cleaning', 'Home cleaning tailored to your space and schedule.', 'https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=720&h=420&q=82', 'Professional cleaner caring for a home', 299, 1),
    ('Electricians', 'electricians', 'Safe electrical repairs, installations, and checks.', 'https://images.unsplash.com/photo-1621905251918-48416bd8575a?auto=format&fit=crop&w=720&h=420&q=82', 'Electrician working on a home electrical panel', 249, 2),
    ('Plumbers', 'plumbers', 'Reliable help with leaks, fittings, and repairs.', 'https://images.unsplash.com/photo-1607472586893-edb57bdc0e39?auto=format&fit=crop&w=720&h=420&q=82', 'Plumber repairing a pipe', 199, 3),
    ('Painters', 'painters', 'Refresh your home with careful interior painting.', 'https://images.unsplash.com/photo-1562259949-e8e7689d7828?auto=format&fit=crop&w=720&h=420&q=82', 'Painter working on a home interior', 349, 4),
    ('Carpentry', 'carpentry', 'Furniture assembly and everyday woodwork repairs.', 'https://images.unsplash.com/photo-1504148455328-c376907d081c?auto=format&fit=crop&w=720&h=420&q=82', 'Carpentry tools ready for a repair', 249, 5),
    ('Appliance Repair', 'appliance-repair', 'Help diagnosing and repairing home appliances.', 'https://images.unsplash.com/photo-1626806787461-102c1bfaaea1?auto=format&fit=crop&w=720&h=420&q=82', 'Home appliance ready for repair', 299, 6),
    ('Pest Control', 'pest-control', 'Indoor and outdoor pest treatment for your home.', 'https://images.unsplash.com/photo-1621905252472-943afaa20e20?auto=format&fit=crop&w=720&h=920&q=82', 'Professional providing home maintenance services', 189, 7),
    ('Roofing & Gutters', 'roofing-gutters', 'Roof inspections, gutter repairs, and seasonal cleaning.', 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=720&h=920&q=82', 'Modern home exterior and roof', 549, 8),
    ('Gardening & Landscaping', 'gardening-landscaping', 'Garden maintenance, planting, and landscape care.', 'https://images.unsplash.com/photo-1416879595882-3373a0480b5b?auto=format&fit=crop&w=720&h=920&q=82', 'Gardener caring for plants', 349, 9),
    ('Heating & AC', 'heating-ac', 'Routine maintenance and home climate repairs.', 'https://images.unsplash.com/photo-1581092918056-0c4c3acd3789?auto=format&fit=crop&w=720&h=920&q=82', 'Technician servicing home equipment', 449, 10),
    ('Window Cleaning', 'window-cleaning', 'Interior and exterior window cleaning for your home.', 'https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=720&h=920&q=82', 'Professional cleaning a home', 199, 11),
    ('Handyman Services', 'handyman', 'General home repairs, assembly, and installations.', 'https://images.unsplash.com/photo-1504148455328-c376907d081c?auto=format&fit=crop&w=720&h=920&q=82', 'Tools for home repair and assembly', 249, 12)
ON CONFLICT (slug) DO UPDATE SET
    name = EXCLUDED.name,
    description = EXCLUDED.description,
    image_url = EXCLUDED.image_url,
    alt_text = EXCLUDED.alt_text,
    starting_price = EXCLUDED.starting_price,
    sort_order = EXCLUDED.sort_order,
    updated_at = now();

-- Demo availability: add all services for Bengaluru only.
INSERT INTO cleanpro.service_location_availability
    (service_id, city, area, postal_code, state)
SELECT service.id, 'Bengaluru', NULL, '560001', 'Karnataka'
FROM cleanpro.services service
WHERE service.is_active = true
ON CONFLICT (service_id, city, area, postal_code) DO NOTHING;
