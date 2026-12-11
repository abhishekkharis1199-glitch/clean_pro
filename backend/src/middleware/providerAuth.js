import { pool } from '../config/database.js'

export async function requireProvider(req, res, next) {
  if (req.user?.role !== 'provider') {
    return res.status(403).json({ message: 'Provider access required' })
  }

  try {
    const result = await pool.query(
      `SELECT id, user_id, business_name, service_category, custom_service_category,
              team_size, review_status, profile_photo_key,
              contact_person_name, business_description, accepting_new_bookings,
              base_location, latitude, longitude, service_radius_km
       FROM cleanpro.provider_profiles
       WHERE user_id = $1`,
      [req.user.id],
    )

    if (result.rowCount === 0) {
      return res.status(404).json({ message: 'Provider profile not found' })
    }

    req.provider = result.rows[0]
    next()
  } catch (error) {
    next(error)
  }
}
