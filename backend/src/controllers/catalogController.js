import { pool } from '../config/database.js'

export async function getServices(req, res, next) {
  try {
    const location = String(req.query.location || '').trim()
    const postalCode = location.match(/\b\d{6}\b/)?.[0] || ''

    let result
    if (!location) {
      result = await pool.query(`
        SELECT id, name, slug, description, image_url, alt_text, starting_price, sort_order
        FROM services
        WHERE is_active = true
        ORDER BY sort_order, name
      `)
    } else {
      result = await pool.query(`
        SELECT DISTINCT s.id, s.name, s.slug, s.description, s.image_url,
               s.alt_text, s.starting_price, s.sort_order
        FROM services s
        JOIN service_location_availability sla ON sla.service_id = s.id
        WHERE s.is_active = true AND sla.is_active = true
          AND (
            $1 <> '' AND sla.postal_code = $1
            OR $1 = '' AND (
              LOWER(BTRIM(sla.city)) = LOWER(BTRIM($2))
              OR LOWER(BTRIM(COALESCE(sla.area, ''))) = LOWER(BTRIM($2))
              OR EXISTS (
                SELECT 1
                WHERE LOWER($2) LIKE '%' || LOWER(BTRIM(sla.area)) || '%'
                  AND COALESCE(sla.area, '') <> ''
              )
            )
          )
        ORDER BY s.sort_order, s.name
      `, [postalCode, location])
    }

    res.json({
      location: location || null,
      services: result.rows.map((row) => ({
        id: row.id,
        name: row.name,
        value: row.slug,
        description: row.description || '',
        image: row.image_url,
        alt: row.alt_text || row.name,
        rate: row.starting_price == null ? null : `₹${Number(row.starting_price).toLocaleString('en-IN')}`,
      })),
    })
  } catch (error) {
    next(error)
  }
}

export async function getLocations(req, res, next) {
  try {
    const result = await pool.query(`
      SELECT DISTINCT city, area, postal_code, state
      FROM service_location_availability
      WHERE is_active = true
      ORDER BY city, postal_code, area
    `)
    res.json({ locations: result.rows })
  } catch (error) {
    next(error)
  }
}

export async function getProviders(req, res, next) {
  try {
    const serviceSlug = String(req.query.service || '').trim()
    if (!serviceSlug) return res.status(400).json({ message: 'A service is required' })
    const enteredSqft = Math.max(0, Number(req.query.sqft || 0))

    const result = await pool.query(`
      SELECT p.id, p.business_name, p.service_category, p.base_location,
             p.profile_photo_key,
             coalesce(round(avg(r.rating)::numeric,1),0) AS rating,
             count(DISTINCT r.id) AS review_count,
             count(DISTINCT b.id) FILTER (WHERE b.job_status='completed') AS completed_jobs,
             max(ps.cleaning_1_bhk_price) FILTER (WHERE sc.slug=$1 OR $1='cleaning') AS cleaning_1_bhk_price,
             max(ps.cleaning_2_bhk_price) FILTER (WHERE sc.slug=$1 OR $1='cleaning') AS cleaning_2_bhk_price,
             max(ps.cleaning_3_bhk_price) FILTER (WHERE sc.slug=$1 OR $1='cleaning') AS cleaning_3_bhk_price,
             max(ps.cleaning_sqft_price) FILTER (WHERE sc.slug=$1 OR $1='cleaning') AS cleaning_sqft_price,
             max(ps.cleaning_1_bhk_sqft) FILTER (WHERE sc.slug=$1 OR $1='cleaning') AS cleaning_1_bhk_sqft,
             max(ps.cleaning_1_bhk_extra_per_sqft) FILTER (WHERE sc.slug=$1 OR $1='cleaning') AS cleaning_1_bhk_extra,
             max(ps.cleaning_2_bhk_sqft) FILTER (WHERE sc.slug=$1 OR $1='cleaning') AS cleaning_2_bhk_sqft,
             max(ps.cleaning_2_bhk_extra_per_sqft) FILTER (WHERE sc.slug=$1 OR $1='cleaning') AS cleaning_2_bhk_extra,
             max(ps.cleaning_3_bhk_sqft) FILTER (WHERE sc.slug=$1 OR $1='cleaning') AS cleaning_3_bhk_sqft,
             max(ps.cleaning_3_bhk_extra_per_sqft) FILTER (WHERE sc.slug=$1 OR $1='cleaning') AS cleaning_3_bhk_extra,
             coalesce((array_agg(ps.cleaning_duties ORDER BY ps.updated_at DESC)
               FILTER (WHERE ps.cleaning_duties IS NOT NULL
                 AND (sc.slug=$1 OR $1='cleaning')))[1], '[]'::jsonb) AS cleaning_duties
      FROM cleanpro.provider_profiles p
      JOIN cleanpro.users u ON u.id=p.user_id
      LEFT JOIN cleanpro.provider_reviews r ON r.provider_profile_id=p.id
      LEFT JOIN cleanpro.bookings b ON b.provider_profile_id=p.id
      LEFT JOIN cleanpro.provider_services ps ON ps.provider_profile_id=p.id AND ps.is_active=TRUE
      LEFT JOIN cleanpro.service_catalog sc ON sc.id=ps.service_catalog_id
      WHERE u.is_active=TRUE
        AND p.review_status='approved'
        AND (
          p.service_category=$1
          OR ($1='cleaning' AND p.service_category IN ('regular','deep','move','office'))
          OR sc.slug=$1
        )
      GROUP BY p.id
      ORDER BY rating DESC, p.business_name
    `, [serviceSlug])

    const availabilityResult = await pool.query(`
      SELECT pa.provider_profile_id, pa.is_accepting_bookings,
             pa.work_start_time, pa.work_end_time,
             array_remove(array_agg(pwd.day_of_week ORDER BY pwd.day_of_week), NULL) AS working_days
      FROM cleanpro.provider_availability pa
      LEFT JOIN cleanpro.provider_working_days pwd ON pwd.provider_profile_id=pa.provider_profile_id
      GROUP BY pa.provider_profile_id, pa.is_accepting_bookings, pa.work_start_time, pa.work_end_time
    `)
    const availabilityByProvider = new Map(availabilityResult.rows.map((row) => [
      row.provider_profile_id,
      {
        isAcceptingBookings: row.is_accepting_bookings,
        workStartTime: row.work_start_time ? String(row.work_start_time).slice(0, 5) : '09:00',
        workEndTime: row.work_end_time ? String(row.work_end_time).slice(0, 5) : '18:00',
        workingDays: Array.isArray(row.working_days) ? row.working_days.map(Number) : [],
      },
    ]))

    const calculatedPrice = (base, threshold, extraPerSqft) => {
      const basePrice = base == null ? null : Number(base)
      if (basePrice == null) return null
      if (!enteredSqft) return basePrice
      const standardSqft = Number(threshold || 0)
      const extra = Number(extraPerSqft || 0)
      return enteredSqft > standardSqft
        ? basePrice + ((enteredSqft - standardSqft) * extra)
        : basePrice
    }

    res.json({
      providers: result.rows.map((row) => ({
        id: row.id,
        name: row.business_name,
        specialty: row.service_category,
        location: row.base_location,
        image: row.profile_photo_key
          ? (String(row.profile_photo_key).startsWith('http')
              ? row.profile_photo_key
              : `http://localhost:4000/${String(row.profile_photo_key).replace(/^\/+/, '')}`)
          : null,
        rating: Number(row.rating),
        reviews: Number(row.review_count),
        completedJobs: Number(row.completed_jobs),
        cleaning1BhkPrice: row.cleaning_1_bhk_price == null ? null : Number(row.cleaning_1_bhk_price),
        cleaning2BhkPrice: row.cleaning_2_bhk_price == null ? null : Number(row.cleaning_2_bhk_price),
        cleaning3BhkPrice: row.cleaning_3_bhk_price == null ? null : Number(row.cleaning_3_bhk_price),
        cleaningSqftPrice: row.cleaning_sqft_price == null ? null : Number(row.cleaning_sqft_price),
        cleaning1BhkSqft: Number(row.cleaning_1_bhk_sqft || 550),
        cleaning1BhkExtraPerSqft: Number(row.cleaning_1_bhk_extra || 5),
        cleaning2BhkSqft: Number(row.cleaning_2_bhk_sqft || 800),
        cleaning2BhkExtraPerSqft: Number(row.cleaning_2_bhk_extra || 5),
        cleaning3BhkSqft: Number(row.cleaning_3_bhk_sqft || 1300),
        cleaning3BhkExtraPerSqft: Number(row.cleaning_3_bhk_extra || 5),
        cleaning1BhkCalculatedPrice: calculatedPrice(row.cleaning_1_bhk_price, row.cleaning_1_bhk_sqft, row.cleaning_1_bhk_extra),
        cleaning2BhkCalculatedPrice: calculatedPrice(row.cleaning_2_bhk_price, row.cleaning_2_bhk_sqft, row.cleaning_2_bhk_extra),
        cleaning3BhkCalculatedPrice: calculatedPrice(row.cleaning_3_bhk_price, row.cleaning_3_bhk_sqft, row.cleaning_3_bhk_extra),
        cleaning4BhkCalculatedPrice: enteredSqft && row.cleaning_sqft_price != null
          ? enteredSqft * Number(row.cleaning_sqft_price)
          : row.cleaning_sqft_price == null ? null : Number(row.cleaning_sqft_price),
        cleaningDuties: Array.isArray(row.cleaning_duties) ? row.cleaning_duties : [],
        isAcceptingBookings: availabilityByProvider.get(row.id)?.isAcceptingBookings ?? true,
        workStartTime: availabilityByProvider.get(row.id)?.workStartTime || '09:00',
        workEndTime: availabilityByProvider.get(row.id)?.workEndTime || '18:00',
        workingDays: availabilityByProvider.get(row.id)?.workingDays || [],
      })),
    })
  } catch (error) { next(error) }
}

export async function getCleaningPackages(req, res, next) {
  try {
    const [categoriesResult, packagesResult, variantsResult, inclusionsResult] = await Promise.all([
      pool.query(`SELECT id,name,slug,short_description,image_url
                  FROM cleanpro.cleaning_categories
                  WHERE is_active=TRUE
                  ORDER BY sort_order,name`),
      pool.query(`SELECT p.id,p.category_id,p.name,p.description,p.image_url,
                         p.duration_minutes,p.rating,p.review_count,p.sort_order
                  FROM cleanpro.cleaning_packages p
                  JOIN cleanpro.cleaning_categories c ON c.id=p.category_id
                  WHERE p.is_active=TRUE AND c.is_active=TRUE
                  ORDER BY c.sort_order,p.sort_order,p.name`),
      pool.query(`SELECT pv.id,pv.package_id,pv.property_size,pv.property_sort,
                         pv.price,pv.original_price,pv.duration_minutes
                  FROM cleanpro.cleaning_package_variants pv
                  JOIN cleanpro.cleaning_packages p ON p.id=pv.package_id
                  WHERE pv.is_active=TRUE
                  ORDER BY pv.property_sort,pv.property_size`),
      pool.query(`SELECT package_id,inclusion,sort_order
                  FROM cleanpro.cleaning_package_inclusions
                  ORDER BY package_id,sort_order,inclusion`),
    ])

    const inclusionsByPackage = new Map()
    for (const row of inclusionsResult.rows) {
      const items = inclusionsByPackage.get(row.package_id) || []
      items.push(row.inclusion)
      inclusionsByPackage.set(row.package_id, items)
    }

    const variantsByPackage = new Map()
    for (const row of variantsResult.rows) {
      const variants = variantsByPackage.get(row.package_id) || []
      variants.push({
        id: row.id,
        propertySize: row.property_size,
        propertySort: row.property_sort,
        price: Number(row.price),
        originalPrice: row.original_price == null ? null : Number(row.original_price),
        durationMinutes: row.duration_minutes,
      })
      variantsByPackage.set(row.package_id, variants)
    }

    res.json({
      categories: categoriesResult.rows.map((row) => ({
        id: row.id,
        name: row.name,
        slug: row.slug,
        description: row.short_description,
        image: row.image_url,
      })),
      packages: packagesResult.rows.map((row) => ({
        id: row.id,
        categoryId: row.category_id,
        name: row.name,
        description: row.description,
        image: row.image_url,
        durationMinutes: row.duration_minutes,
        rating: Number(row.rating),
        reviewCount: Number(row.review_count),
        inclusions: inclusionsByPackage.get(row.id) || [],
        variants: variantsByPackage.get(row.id) || [],
      })),
    })
  } catch (error) { next(error) }
}
