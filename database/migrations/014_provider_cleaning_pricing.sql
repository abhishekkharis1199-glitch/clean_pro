ALTER TABLE cleanpro.provider_services
    ADD COLUMN IF NOT EXISTS cleaning_1_bhk_price NUMERIC(12,2),
    ADD COLUMN IF NOT EXISTS cleaning_2_bhk_price NUMERIC(12,2),
    ADD COLUMN IF NOT EXISTS cleaning_3_bhk_price NUMERIC(12,2),
    ADD COLUMN IF NOT EXISTS cleaning_sqft_price NUMERIC(12,2);

ALTER TABLE cleanpro.provider_services
    ADD COLUMN IF NOT EXISTS cleaning_duties JSONB NOT NULL DEFAULT '[]'::jsonb;

ALTER TABLE cleanpro.provider_services
    ADD COLUMN IF NOT EXISTS cleaning_1_bhk_sqft INTEGER NOT NULL DEFAULT 550,
    ADD COLUMN IF NOT EXISTS cleaning_1_bhk_extra_per_sqft NUMERIC(12,2) NOT NULL DEFAULT 5,
    ADD COLUMN IF NOT EXISTS cleaning_2_bhk_sqft INTEGER NOT NULL DEFAULT 800,
    ADD COLUMN IF NOT EXISTS cleaning_2_bhk_extra_per_sqft NUMERIC(12,2) NOT NULL DEFAULT 5,
    ADD COLUMN IF NOT EXISTS cleaning_3_bhk_sqft INTEGER NOT NULL DEFAULT 1300,
    ADD COLUMN IF NOT EXISTS cleaning_3_bhk_extra_per_sqft NUMERIC(12,2) NOT NULL DEFAULT 5;

DELETE FROM cleanpro.provider_services ps
USING cleanpro.provider_profiles p, cleanpro.service_catalog sc
WHERE ps.provider_profile_id=p.id
  AND ps.service_catalog_id=sc.id
  AND p.service_category NOT IN ('cleaning','regular','deep','move','office','general')
  AND sc.slug IN (
      'full-home-cleaning','bathroom-deep-cleaning','kitchen-cleaning',
      'sofa-upholstery','office-cleaning'
  );

INSERT INTO cleanpro.provider_services
    (provider_profile_id, service_catalog_id, is_active, starting_price, quote_required,
     cleaning_1_bhk_price, cleaning_2_bhk_price, cleaning_3_bhk_price, cleaning_sqft_price, cleaning_duties,
     cleaning_1_bhk_sqft, cleaning_1_bhk_extra_per_sqft,
     cleaning_2_bhk_sqft, cleaning_2_bhk_extra_per_sqft,
     cleaning_3_bhk_sqft, cleaning_3_bhk_extra_per_sqft)
SELECT p.id, sc.id, TRUE, 1499,
       FALSE,
       CASE sc.slug
           WHEN 'bathroom-deep-cleaning' THEN 799
           WHEN 'kitchen-cleaning' THEN 999
           WHEN 'sofa-upholstery' THEN 799
           ELSE 5500
       END,
       CASE sc.slug
           WHEN 'bathroom-deep-cleaning' THEN 1299
           WHEN 'kitchen-cleaning' THEN 1499
           WHEN 'sofa-upholstery' THEN 1299
           ELSE 6500
       END,
       CASE sc.slug
           WHEN 'bathroom-deep-cleaning' THEN 1799
           WHEN 'kitchen-cleaning' THEN 1999
           WHEN 'sofa-upholstery' THEN 1799
           ELSE 7500
       END,
       CASE sc.slug
           WHEN 'bathroom-deep-cleaning' THEN 0
           WHEN 'kitchen-cleaning' THEN 0
           WHEN 'sofa-upholstery' THEN 0
           ELSE 6.50
       END,
       CASE sc.slug
           WHEN 'bathroom-deep-cleaning' THEN
             '["Bathroom and toilet cleaning","Floor sweeping and mopping","Dusting and vacuuming","Stain and hard-water removal","Window and door cleaning"]'::jsonb
           WHEN 'kitchen-cleaning' THEN
             '["Kitchen deep cleaning","Cabinet and appliance exterior cleaning","Floor sweeping and mopping","Stain and hard-water removal"]'::jsonb
           WHEN 'sofa-upholstery' THEN
             '["Dusting and vacuuming","Stain and hard-water removal","Carpet and upholstery cleaning"]'::jsonb
           WHEN 'office-cleaning' THEN
             '["Floor sweeping and mopping","Dusting and vacuuming","Window and door cleaning","Living room and ceiling wall cleaning"]'::jsonb
           ELSE
             '["Kitchen deep cleaning","Bathroom and toilet cleaning","Floor sweeping and mopping","Dusting and vacuuming","Bedroom and wardrobe cleaning","Living room and ceiling wall cleaning","Window and door cleaning"]'::jsonb
       END
       ,
       550,
       5,
       800,
       5,
       1300,
       5
FROM cleanpro.provider_profiles p
CROSS JOIN cleanpro.service_catalog sc
WHERE p.review_status='approved'
  AND p.service_category IN ('cleaning','regular','deep','move','office','general')
  AND sc.is_active=TRUE
ON CONFLICT (provider_profile_id, service_catalog_id) DO UPDATE SET
    cleaning_1_bhk_price=COALESCE(cleanpro.provider_services.cleaning_1_bhk_price, EXCLUDED.cleaning_1_bhk_price),
    cleaning_2_bhk_price=COALESCE(cleanpro.provider_services.cleaning_2_bhk_price, EXCLUDED.cleaning_2_bhk_price),
    cleaning_3_bhk_price=COALESCE(cleanpro.provider_services.cleaning_3_bhk_price, EXCLUDED.cleaning_3_bhk_price),
    cleaning_sqft_price=COALESCE(cleanpro.provider_services.cleaning_sqft_price, EXCLUDED.cleaning_sqft_price),
    cleaning_duties=CASE
        WHEN cleanpro.provider_services.cleaning_duties='[]'::jsonb THEN EXCLUDED.cleaning_duties
        ELSE cleanpro.provider_services.cleaning_duties
    END,
    cleaning_1_bhk_sqft=COALESCE(cleanpro.provider_services.cleaning_1_bhk_sqft, EXCLUDED.cleaning_1_bhk_sqft),
    cleaning_1_bhk_extra_per_sqft=COALESCE(cleanpro.provider_services.cleaning_1_bhk_extra_per_sqft, EXCLUDED.cleaning_1_bhk_extra_per_sqft),
    cleaning_2_bhk_sqft=COALESCE(cleanpro.provider_services.cleaning_2_bhk_sqft, EXCLUDED.cleaning_2_bhk_sqft),
    cleaning_2_bhk_extra_per_sqft=COALESCE(cleanpro.provider_services.cleaning_2_bhk_extra_per_sqft, EXCLUDED.cleaning_2_bhk_extra_per_sqft),
    cleaning_3_bhk_sqft=COALESCE(cleanpro.provider_services.cleaning_3_bhk_sqft, EXCLUDED.cleaning_3_bhk_sqft),
    cleaning_3_bhk_extra_per_sqft=COALESCE(cleanpro.provider_services.cleaning_3_bhk_extra_per_sqft, EXCLUDED.cleaning_3_bhk_extra_per_sqft),
    updated_at=now();
