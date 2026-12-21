UPDATE cleanpro.provider_profiles p
SET profile_photo_key=v.photo_url,
    updated_at=now()
FROM (VALUES
    ('cleaning',
     'https://images.unsplash.com/photo-1551836022-d5d88e9218df?auto=format&fit=crop&w=500&h=500&q=82'),
    ('regular',
     'https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=500&h=500&q=82'),
    ('deep',
     'https://images.unsplash.com/photo-1527515637462-cff94eecc1ac?auto=format&fit=crop&w=500&h=500&q=82'),
    ('move',
     'https://images.unsplash.com/photo-1560185007-c5ca9d2c014d?auto=format&fit=crop&w=500&h=500&q=82'),
    ('office',
     'https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=500&h=500&q=82'),
    ('electricians',
     'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=500&h=500&q=82'),
    ('plumbers',
     'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=500&h=500&q=82'),
    ('painters',
     'https://images.unsplash.com/photo-1562259949-e8e7689d7828?auto=format&fit=crop&w=500&h=500&q=82'),
    ('carpentry',
     'https://images.unsplash.com/photo-1504148455328-c376907d081c?auto=format&fit=crop&w=500&h=500&q=82'),
    ('appliance-repair',
     'https://images.unsplash.com/photo-1626806787461-102c1bfaaea1?auto=format&fit=crop&w=500&h=500&q=82'),
    ('pest-control',
     'https://images.unsplash.com/photo-1621905252472-943afaa20e20?auto=format&fit=crop&w=500&h=500&q=82'),
    ('roofing-gutters',
     'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=500&h=500&q=82'),
    ('gardening-landscaping',
     'https://images.unsplash.com/photo-1416879595882-3373a0480b5b?auto=format&fit=crop&w=500&h=500&q=82'),
    ('heating-ac',
     'https://images.unsplash.com/photo-1581092918056-0c4c3acd3789?auto=format&fit=crop&w=500&h=500&q=82'),
    ('window-cleaning',
     'https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=500&h=500&q=82'),
    ('handyman',
     'https://images.unsplash.com/photo-1504148455328-c376907d081c?auto=format&fit=crop&w=500&h=500&q=82'),
    ('general',
     'https://images.unsplash.com/photo-1551836022-d5d88e9218df?auto=format&fit=crop&w=500&h=500&q=82')
) AS v(category, photo_url)
WHERE lower(p.service_category)=v.category
  AND (p.profile_photo_key IS NULL OR length(trim(p.profile_photo_key))=0);

UPDATE cleanpro.provider_profiles
SET profile_photo_key='https://images.unsplash.com/photo-1551836022-d5d88e9218df?auto=format&fit=crop&w=500&h=500&q=82',
    updated_at=now()
WHERE profile_photo_key IS NULL OR length(trim(profile_photo_key))=0;
