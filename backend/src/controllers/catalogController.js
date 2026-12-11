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
          AND ($1 = '' OR sla.postal_code = $1
            OR $2 ILIKE '%' || sla.city || '%'
            OR $2 ILIKE '%' || sla.area || '%'
            OR sla.city ILIKE '%' || $2 || '%'
            OR sla.area ILIKE '%' || $2 || '%')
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
