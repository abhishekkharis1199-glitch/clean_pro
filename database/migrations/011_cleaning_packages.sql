CREATE SCHEMA IF NOT EXISTS cleanpro;
SET search_path TO cleanpro, public;

CREATE TABLE IF NOT EXISTS cleanpro.cleaning_categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL UNIQUE,
    slug TEXT NOT NULL UNIQUE,
    short_description TEXT,
    image_url TEXT,
    sort_order SMALLINT NOT NULL DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS cleanpro.cleaning_packages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    category_id UUID NOT NULL REFERENCES cleanpro.cleaning_categories(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    description TEXT,
    image_url TEXT,
    duration_minutes SMALLINT,
    rating NUMERIC(2,1) DEFAULT 0,
    review_count INTEGER DEFAULT 0,
    sort_order SMALLINT NOT NULL DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS cleanpro.cleaning_package_variants (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    package_id UUID NOT NULL REFERENCES cleanpro.cleaning_packages(id) ON DELETE CASCADE,
    property_size TEXT NOT NULL,
    property_sort SMALLINT NOT NULL DEFAULT 0,
    price NUMERIC(12,2) NOT NULL CHECK (price >= 0),
    original_price NUMERIC(12,2),
    duration_minutes SMALLINT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    UNIQUE (package_id, property_size)
);

CREATE TABLE IF NOT EXISTS cleanpro.cleaning_package_inclusions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    package_id UUID NOT NULL REFERENCES cleanpro.cleaning_packages(id) ON DELETE CASCADE,
    inclusion TEXT NOT NULL,
    sort_order SMALLINT NOT NULL DEFAULT 0
);

CREATE UNIQUE INDEX IF NOT EXISTS cleaning_package_inclusions_unique_idx
    ON cleanpro.cleaning_package_inclusions (package_id, inclusion);

INSERT INTO cleanpro.cleaning_categories
    (name, slug, short_description, image_url, sort_order)
VALUES
    ('Full home cleaning', 'full-home-cleaning', 'Complete deep clean for every room', 'https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=600&h=600&q=82', 1),
    ('Bathroom cleaning', 'bathroom-cleaning', 'Tiles, fittings and sanitary care', 'https://images.unsplash.com/photo-1552321554-5fefe8c9ef14?auto=format&fit=crop&w=600&h=600&q=82', 2),
    ('Kitchen cleaning', 'kitchen-cleaning', 'Degreasing and appliance exterior care', 'https://images.unsplash.com/photo-1556911220-bff31c812dba?auto=format&fit=crop&w=600&h=600&q=82', 3),
    ('Sofa & upholstery', 'sofa-upholstery', 'Vacuuming and stain removal', 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=600&h=600&q=82', 4),
    ('Office cleaning', 'office-cleaning', 'Workplace and commercial cleaning', 'https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=600&h=600&q=82', 5)
ON CONFLICT (slug) DO UPDATE SET
    name=EXCLUDED.name,
    short_description=EXCLUDED.short_description,
    image_url=EXCLUDED.image_url,
    sort_order=EXCLUDED.sort_order;

CREATE UNIQUE INDEX IF NOT EXISTS cleaning_packages_category_name_idx
    ON cleanpro.cleaning_packages (category_id, name);

INSERT INTO cleanpro.cleaning_packages
    (category_id, name, description, image_url, duration_minutes, rating, review_count, sort_order)
SELECT c.id, v.name, v.description, v.image_url, v.duration_minutes, v.rating, v.review_count, v.sort_order
FROM cleanpro.cleaning_categories c
JOIN (VALUES
    ('full-home-cleaning', 'Essential home cleaning', 'Complete cleaning for every room with professional tools', 'https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=900&h=600&q=82', 240, 4.9, 1280, 1),
    ('full-home-cleaning', 'Intensive deep cleaning', 'Detailed deep clean including hard-to-reach areas', 'https://images.unsplash.com/photo-1527515637462-cff94eecc1ac?auto=format&fit=crop&w=900&h=600&q=82', 360, 4.8, 864, 2),
    ('bathroom-cleaning', 'Bathroom deep cleaning', 'Tiles, glass, toilet and hard-water stain removal', 'https://images.unsplash.com/photo-1552321554-5fefe8c9ef14?auto=format&fit=crop&w=900&h=600&q=82', 90, 4.8, 720, 1),
    ('kitchen-cleaning', 'Kitchen deep cleaning', 'Cabinets, counters, sink and appliance exterior', 'https://images.unsplash.com/photo-1556911220-bff31c812dba?auto=format&fit=crop&w=900&h=600&q=82', 150, 4.9, 940, 1),
    ('sofa-upholstery', 'Sofa cleaning', 'Vacuuming and upholstery stain treatment', 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=900&h=600&q=82', 120, 4.7, 610, 1)
) AS v(category_slug, name, description, image_url, duration_minutes, rating, review_count, sort_order)
  ON c.slug=v.category_slug
ON CONFLICT (category_id, name) DO UPDATE SET
    description=EXCLUDED.description,
    image_url=EXCLUDED.image_url,
    duration_minutes=EXCLUDED.duration_minutes,
    rating=EXCLUDED.rating,
    review_count=EXCLUDED.review_count,
    sort_order=EXCLUDED.sort_order;

INSERT INTO cleanpro.cleaning_package_variants
    (package_id, property_size, property_sort, price, original_price, duration_minutes)
SELECT p.id,
       v.property_size,
       v.property_sort,
       ROUND(CASE p.name
           WHEN 'Essential home cleaning' THEN v.property_price
           WHEN 'Intensive deep cleaning' THEN v.property_price + 250
           WHEN 'Bathroom deep cleaning' THEN v.property_price * 0.6
           WHEN 'Kitchen deep cleaning' THEN v.property_price * 0.75
           WHEN 'Sofa cleaning' THEN v.sofa_price
           ELSE v.property_price
       END, 2),
       ROUND(CASE p.name
           WHEN 'Essential home cleaning' THEN v.property_price + 300
           WHEN 'Intensive deep cleaning' THEN v.property_price + 550
           WHEN 'Bathroom deep cleaning' THEN v.property_price * 0.6 + 150
           WHEN 'Kitchen deep cleaning' THEN v.property_price * 0.75 + 200
           WHEN 'Sofa cleaning' THEN v.sofa_price + 200
           ELSE v.property_price + 250
       END, 2),
       p.duration_minutes
FROM cleanpro.cleaning_packages p
CROSS JOIN (VALUES
    ('1 BHK', 1, 1499::numeric, 799::numeric),
    ('2 BHK', 2, 2199::numeric, 1299::numeric),
    ('3 BHK', 3, 2999::numeric, 1799::numeric),
    ('4 BHK', 4, 3799::numeric, 2299::numeric),
    ('5 BHK', 5, 4599::numeric, 2799::numeric)
) AS v(property_size, property_sort, property_price, sofa_price)
ON CONFLICT (package_id, property_size) DO UPDATE SET
    property_sort=EXCLUDED.property_sort,
    price=EXCLUDED.price,
    original_price=EXCLUDED.original_price,
    duration_minutes=EXCLUDED.duration_minutes;

INSERT INTO cleanpro.cleaning_package_inclusions
    (package_id, inclusion, sort_order)
SELECT p.id, v.inclusion, v.sort_order
FROM cleanpro.cleaning_packages p
CROSS JOIN (VALUES
    ('Professional equipment and safe cleaning solutions', 1),
    ('Trained and verified cleaning professionals', 2),
    ('Room-by-room quality checklist', 3),
    ('Dusting and vacuuming of accessible surfaces', 4)
) AS v(inclusion, sort_order)
ON CONFLICT DO NOTHING;
