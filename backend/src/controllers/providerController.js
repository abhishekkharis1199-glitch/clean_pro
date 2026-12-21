import { pool } from '../config/database.js'

async function providerProfileId(req) {
  return req.provider.id
}

function numberOrZero(value) {
  return Number(value || 0)
}

export async function dashboard(req, res, next) {
  try {
    const providerProfileId = await providerProfileId(req)

    const [profile, requestCount, upcoming, earnings, reviews] = await Promise.all([
      pool.query(`SELECT business_name, review_status FROM cleanpro.provider_profiles WHERE id = $1`, [providerProfileId]),
      pool.query(`SELECT count(*) FROM cleanpro.bookings WHERE provider_profile_id = $1 AND booking_status = 'requested'`, [providerProfileId]),
      pool.query(`SELECT id, booking_number, service_address, scheduled_start, scheduled_end, gross_amount, booking_status, job_status
                  FROM cleanpro.bookings WHERE provider_profile_id = $1
                  AND booking_status IN ('accepted','requested')
                  AND scheduled_start >= now()
                  ORDER BY scheduled_start LIMIT 5`, [providerProfileId]),
      pool.query(`SELECT coalesce(sum(provider_payout),0) AS gross,
                         count(*) FILTER (WHERE job_status='completed') AS completed
                  FROM cleanpro.bookings
                  WHERE provider_profile_id=$1 AND scheduled_start >= date_trunc('month', now())`, [providerProfileId]),
      pool.query(`SELECT coalesce(round(avg(rating)::numeric,1),0) AS average,
                         count(*) AS total
                  FROM cleanpro.provider_reviews WHERE provider_profile_id=$1`, [providerProfileId]),
    ])

    res.json({
      profile: profile.rows[0],
      requestCount: Number(requestCount.rows[0].count),
      upcomingJobs: upcoming.rows,
      earnings: {
        gross: numberOrZero(earnings.rows[0].gross),
        completedJobs: Number(earnings.rows[0].completed),
      },
      reviews: {
        average: numberOrZero(reviews.rows[0].average),
        total: Number(reviews.rows[0].total),
      },
    })
  } catch (error) { next(error) }
}

export async function requests(req, res, next) {
  try {
    const result = await pool.query(`SELECT b.id, b.booking_number, b.scheduled_start, b.scheduled_end,
      b.property_size, b.customer_note, b.gross_amount, b.provider_payout, sc.name AS service_name
      FROM cleanpro.bookings b JOIN cleanpro.service_catalog sc ON sc.id=b.service_id
      WHERE b.provider_profile_id=$1 AND b.booking_status='requested'
      ORDER BY b.scheduled_start`, [req.provider.id])

    res.json({ requests: result.rows.map((row) => ({
      id: row.id,
      bookingNumber: row.booking_number,
      serviceName: row.service_name,
      scheduleStart: row.scheduled_start,
      scheduleEnd: row.scheduled_end,
      propertySize: row.property_size,
      customerNote: row.customer_note,
      grossAmount: numberOrZero(row.gross_amount),
      estimatedPayout: numberOrZero(row.provider_payout),
    })) })
  } catch (error) { next(error) }
}

export async function acceptRequest(req, res, next) {
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const result = await client.query(`UPDATE cleanpro.bookings
      SET booking_status='accepted', accepted_at=now(), updated_at=now()
      WHERE id=$1 AND provider_profile_id=$2 AND booking_status='requested'
      RETURNING id, booking_number, service_address, customer_phone`,
      [req.params.bookingId, req.provider.id])

    if (result.rowCount === 0) {
      await client.query('ROLLBACK')
      return res.status(404).json({ message: 'Pending booking request not found' })
    }

    await client.query(`INSERT INTO cleanpro.booking_status_history
      (booking_id, old_status, new_status, changed_by)
      VALUES ($1, 'scheduled', 'scheduled', $2)`, [req.params.bookingId, req.user.id])

    await client.query('COMMIT')
    res.json({ message: 'Booking accepted', booking: result.rows[0] })
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {})
    next(error)
  } finally { client.release() }
}

export async function declineRequest(req, res, next) {
  try {
    const result = await pool.query(`UPDATE cleanpro.bookings
      SET booking_status='declined', declined_at=now(), updated_at=now()
      WHERE id=$1 AND provider_profile_id=$2 AND booking_status='requested'
      RETURNING id, booking_number`, [req.params.bookingId, req.provider.id])

    if (result.rowCount === 0) return res.status(404).json({ message: 'Pending booking request not found' })
    res.json({ message: 'Booking declined', booking: result.rows[0] })
  } catch (error) { next(error) }
}

export async function sendQuote(req, res, next) {
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const booking = await client.query(
      `SELECT id,scheduled_start,scheduled_end
       FROM cleanpro.bookings
       WHERE id=$1 AND provider_profile_id=$2 AND booking_status='requested'
       FOR UPDATE`,
      [req.params.bookingId, req.provider.id],
    )
    if (booking.rowCount === 0) {
      await client.query('ROLLBACK')
      return res.status(404).json({ message: 'Pending quote request not found' })
    }
    const body = req.validatedBody
    const scheduledStart = body.scheduledStart || booking.rows[0].scheduled_start
    const scheduledEnd = body.scheduledEnd || booking.rows[0].scheduled_end

    await client.query(
      `UPDATE cleanpro.bookings
       SET gross_amount=$1,provider_payout=$1,customer_note=coalesce(customer_note,''),
           scheduled_start=$2,scheduled_end=$3,updated_at=now()
       WHERE id=$4`,
      [body.amount, scheduledStart, scheduledEnd, req.params.bookingId],
    )
    await client.query(
      `INSERT INTO cleanpro.provider_quotes
       (booking_id,provider_profile_id,customer_id,status,quoted_amount,quote_note,valid_until,quoted_at)
       SELECT b.id,b.provider_profile_id,b.customer_id,'quoted',$1,$2,$3,now()
       FROM cleanpro.bookings b WHERE b.id=$4
       ON CONFLICT (booking_id) DO UPDATE SET status='quoted',
         quoted_amount=$1,quote_note=$2,valid_until=$3,quoted_at=now(),updated_at=now()`,
      [body.amount, body.note, body.validUntil || null, req.params.bookingId],
    )
    await client.query('COMMIT')
    res.json({ message: 'Quote sent to the customer', amount: body.amount })
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {})
    next(error)
  } finally { client.release() }
}

export async function jobs(req, res, next) {
  try {
    const status = req.query.status
    const values = [req.provider.id]
    let filter = ''

    if (status === 'upcoming') filter = ` AND b.booking_status='accepted' AND b.job_status='scheduled'`
    if (status === 'active') filter = ` AND b.job_status IN ('on_the_way','arrived','in_progress')`
    if (status === 'completed') filter = ` AND b.job_status='completed'`

    const result = await pool.query(`SELECT b.id, b.booking_number, b.scheduled_start,
      b.scheduled_end, b.gross_amount, b.booking_status, b.job_status, sc.name AS service_name
      FROM cleanpro.bookings b JOIN cleanpro.service_catalog sc ON sc.id=b.service_id
      WHERE b.provider_profile_id=$1${filter}
      ORDER BY b.scheduled_start DESC`, values)

    res.json({ jobs: result.rows.map((row) => ({
      id: row.id,
      bookingNumber: row.booking_number,
      serviceName: row.service_name,
      scheduleStart: row.scheduled_start,
      scheduleEnd: row.scheduled_end,
      grossAmount: numberOrZero(row.gross_amount),
      bookingStatus: row.booking_status,
      jobStatus: row.job_status,
    })) })
  } catch (error) { next(error) }
}

export async function updateJobStatus(req, res, next) {
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const current = await client.query(`SELECT id, job_status FROM cleanpro.bookings
      WHERE id=$1 AND provider_profile_id=$2`, [req.params.bookingId, req.provider.id])

    if (current.rowCount === 0) {
      await client.query('ROLLBACK')
      return res.status(404).json({ message: 'Job not found' })
    }

    const status = req.validatedBody.status
    const updates = {
      on_the_way: 'started_at=coalesce(started_at,now())',
      arrived: 'started_at=coalesce(started_at,now())',
      in_progress: 'started_at=coalesce(started_at,now())',
      completed: 'completed_at=now()',
      cancelled: 'cancelled_at=now()',
    }

    await client.query(`UPDATE cleanpro.bookings
      SET job_status=$1, updated_at=now(), ${updates[status] || 'updated_at=now()'}
      WHERE id=$2`, [status, req.params.bookingId])

    await client.query(`INSERT INTO cleanpro.booking_status_history
      (booking_id, old_status, new_status, changed_by, note)
      VALUES ($1,$2,$3,$4,$5)`, [req.params.bookingId, current.rows[0].job_status, status, req.user.id, req.validatedBody.note || null])

    await client.query('COMMIT')
    res.json({ message: 'Job status updated', status })
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {})
    next(error)
  } finally { client.release() }
}

export async function services(req, res, next) {
  try {
    const result = await pool.query(`SELECT sc.id AS service_catalog_id, sc.name, sc.slug,
      ps.id AS provider_service_id, ps.is_active, ps.starting_price, ps.quote_required,
      ps.cleaning_1_bhk_price, ps.cleaning_2_bhk_price,
      ps.cleaning_3_bhk_price, ps.cleaning_sqft_price, ps.cleaning_duties,
      ps.cleaning_1_bhk_sqft, ps.cleaning_1_bhk_extra_per_sqft,
      ps.cleaning_2_bhk_sqft, ps.cleaning_2_bhk_extra_per_sqft,
      ps.cleaning_3_bhk_sqft, ps.cleaning_3_bhk_extra_per_sqft
      FROM cleanpro.service_catalog sc
      LEFT JOIN cleanpro.provider_services ps
        ON ps.service_catalog_id=sc.id AND ps.provider_profile_id=$1
      WHERE sc.is_active=TRUE ORDER BY sc.name`, [req.provider.id])

    res.json({ services: result.rows.map((row) => ({
      serviceCatalogId: row.service_catalog_id,
      name: row.name,
      slug: row.slug,
      isActive: Boolean(row.is_active),
      startingPrice: numberOrZero(row.starting_price),
      quoteRequired: Boolean(row.quote_required),
      cleaning1BhkPrice: numberOrZero(row.cleaning_1_bhk_price),
      cleaning2BhkPrice: numberOrZero(row.cleaning_2_bhk_price),
      cleaning3BhkPrice: numberOrZero(row.cleaning_3_bhk_price),
      cleaningSqftPrice: numberOrZero(row.cleaning_sqft_price),
      cleaningDuties: Array.isArray(row.cleaning_duties) ? row.cleaning_duties : [],
      cleaning1BhkSqft: Number(row.cleaning_1_bhk_sqft || 550),
      cleaning1BhkExtraPerSqft: numberOrZero(row.cleaning_1_bhk_extra_per_sqft),
      cleaning2BhkSqft: Number(row.cleaning_2_bhk_sqft || 800),
      cleaning2BhkExtraPerSqft: numberOrZero(row.cleaning_2_bhk_extra_per_sqft),
      cleaning3BhkSqft: Number(row.cleaning_3_bhk_sqft || 1300),
      cleaning3BhkExtraPerSqft: numberOrZero(row.cleaning_3_bhk_extra_per_sqft),
    })) })
  } catch (error) { next(error) }
}

export async function updateServices(req, res, next) {
  const client = await pool.connect()
  try {
    await client.query('BEGIN')

    for (const service of req.validatedBody.services) {
      await client.query(`INSERT INTO cleanpro.provider_services
        (provider_profile_id, service_catalog_id, is_active, starting_price, quote_required,
         cleaning_1_bhk_price, cleaning_2_bhk_price, cleaning_3_bhk_price, cleaning_sqft_price,
         cleaning_duties, cleaning_1_bhk_sqft, cleaning_1_bhk_extra_per_sqft,
         cleaning_2_bhk_sqft, cleaning_2_bhk_extra_per_sqft,
         cleaning_3_bhk_sqft, cleaning_3_bhk_extra_per_sqft)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10::jsonb,$11,$12,$13,$14,$15,$16)
        ON CONFLICT (provider_profile_id, service_catalog_id)
        DO UPDATE SET is_active=$3, starting_price=$4, quote_required=$5,
          cleaning_1_bhk_price=$6, cleaning_2_bhk_price=$7,
          cleaning_3_bhk_price=$8, cleaning_sqft_price=$9,
          cleaning_duties=$10::jsonb,
          cleaning_1_bhk_sqft=$11, cleaning_1_bhk_extra_per_sqft=$12,
          cleaning_2_bhk_sqft=$13, cleaning_2_bhk_extra_per_sqft=$14,
          cleaning_3_bhk_sqft=$15, cleaning_3_bhk_extra_per_sqft=$16,
          updated_at=now()`,
        [req.provider.id, service.serviceCatalogId, service.isActive, service.startingPrice, service.quoteRequired,
          service.cleaning1BhkPrice, service.cleaning2BhkPrice, service.cleaning3BhkPrice, service.cleaningSqftPrice,
          JSON.stringify(service.cleaningDuties || []),
          service.cleaning1BhkSqft, service.cleaning1BhkExtraPerSqft,
          service.cleaning2BhkSqft, service.cleaning2BhkExtraPerSqft,
          service.cleaning3BhkSqft, service.cleaning3BhkExtraPerSqft])
    }

    await client.query('COMMIT')
    res.json({ message: 'Services and pricing updated' })
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {})
    next(error)
  } finally { client.release() }
}

export async function availability(req, res, next) {
  try {
    const [availabilityResult, daysResult] = await Promise.all([
      pool.query(`SELECT is_accepting_bookings, work_start_time, work_end_time, timezone
                  FROM cleanpro.provider_availability
                  WHERE provider_profile_id=$1`, [req.provider.id]),
      pool.query(`SELECT day_of_week FROM cleanpro.provider_working_days
                  WHERE provider_profile_id=$1 ORDER BY day_of_week`, [req.provider.id]),
    ])

    const row = availabilityResult.rows[0]
    res.json({
      availability: {
        isAcceptingBookings: row?.is_accepting_bookings ?? req.provider.accepting_new_bookings,
        workStartTime: row?.work_start_time ? String(row.work_start_time).slice(0, 5) : '09:00',
        workEndTime: row?.work_end_time ? String(row.work_end_time).slice(0, 5) : '18:00',
        timezone: row?.timezone || 'Asia/Kolkata',
        baseLocation: req.provider.base_location || '',
        serviceRadiusKm: req.provider.service_radius_km || 10,
        workingDays: daysResult.rows.map((day) => Number(day.day_of_week)),
      },
    })
  } catch (error) { next(error) }
}

export async function updateAvailability(req, res, next) {
  const client = await pool.connect()
  try {
    const body = req.validatedBody
    await client.query('BEGIN')

    await client.query(`INSERT INTO cleanpro.provider_availability
      (provider_profile_id,is_accepting_bookings,work_start_time,work_end_time,timezone)
      VALUES ($1,$2,$3,$4,$5)
      ON CONFLICT (provider_profile_id)
      DO UPDATE SET is_accepting_bookings=$2, work_start_time=$3, work_end_time=$4,
                    timezone=$5, updated_at=now()`,
      [req.provider.id, body.isAcceptingBookings, body.workStartTime, body.workEndTime, body.timezone])

    await client.query(`UPDATE cleanpro.provider_profiles
      SET accepting_new_bookings=$1, base_location=coalesce($2,base_location),
          service_radius_km=coalesce($3,service_radius_km), updated_at=now()
      WHERE id=$4`, [body.isAcceptingBookings, body.baseLocation || null, body.serviceRadiusKm || null, req.provider.id])

    await client.query(`DELETE FROM cleanpro.provider_working_days WHERE provider_profile_id=$1`, [req.provider.id])
    for (const day of body.workingDays || []) {
      await client.query(`INSERT INTO cleanpro.provider_working_days (provider_profile_id,day_of_week)
        VALUES ($1,$2) ON CONFLICT DO NOTHING`, [req.provider.id, day])
    }

    await client.query('COMMIT')
    res.json({ message: 'Availability updated' })
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {})
    next(error)
  } finally { client.release() }
}

export async function earnings(req, res, next) {
  try {
    const period = String(req.query.period || 'month')
    const interval = period === 'today' ? 'day' : period === 'week' ? 'week' : 'month'

    const result = await pool.query(`SELECT
      coalesce(sum(gross_amount) FILTER (WHERE job_status='completed'),0) AS gross,
      coalesce(sum(provider_payout) FILTER (WHERE job_status='completed'),0) AS payout,
      count(*) FILTER (WHERE job_status='completed') AS completed_jobs,
      count(*) FILTER (WHERE booking_status='requested') AS pending_requests
      FROM cleanpro.bookings
      WHERE provider_profile_id=$1 AND scheduled_start >= date_trunc($2::text, now())`,
      [req.provider.id, interval])

    res.json({ period, ...result.rows[0], gross: numberOrZero(result.rows[0].gross), payout: numberOrZero(result.rows[0].payout), completedJobs: Number(result.rows[0].completed_jobs), pendingRequests: Number(result.rows[0].pending_requests) })
  } catch (error) { next(error) }
}

export async function payout(req, res, next) {
  try {
    const [account, transactions] = await Promise.all([
      pool.query(`SELECT account_type, account_mask, is_verified, is_default
                  FROM cleanpro.provider_payout_accounts
                  WHERE provider_profile_id=$1 ORDER BY is_default DESC, created_at DESC LIMIT 1`, [req.provider.id]),
      pool.query(`SELECT id, gross_amount, platform_fee, payout_amount, status,
                         scheduled_at, processed_at, created_at
                  FROM cleanpro.payout_transactions
                  WHERE provider_profile_id=$1 ORDER BY created_at DESC LIMIT 20`, [req.provider.id]),
    ])

    res.json({ account: account.rows[0] || null, transactions: transactions.rows })
  } catch (error) { next(error) }
}

export async function updatePayout(req, res, next) {
  try {
    await pool.query(`UPDATE cleanpro.provider_payout_accounts
      SET is_default=FALSE WHERE provider_profile_id=$1`, [req.provider.id])

    await pool.query(`INSERT INTO cleanpro.provider_payout_accounts
      (provider_profile_id,account_type,account_mask,encrypted_account_details,is_default,is_verified)
      VALUES ($1,$2,$3,$4,$5,FALSE)`, [req.provider.id, req.validatedBody.accountType,
      req.validatedBody.accountMask, req.validatedBody.encryptedAccountDetails,
      req.validatedBody.isDefault])

    res.json({ message: 'Payout details saved' })
  } catch (error) { next(error) }
}

export async function reviews(req, res, next) {
  try {
    const result = await pool.query(`SELECT pr.id, pr.rating, pr.comment, pr.created_at,
      u.first_name, u.last_name, sc.name AS service_name
      FROM cleanpro.provider_reviews pr
      JOIN cleanpro.users u ON u.id=pr.customer_id
      JOIN cleanpro.bookings b ON b.id=pr.booking_id
      JOIN cleanpro.service_catalog sc ON sc.id=b.service_id
      WHERE pr.provider_profile_id=$1 ORDER BY pr.created_at DESC`, [req.provider.id])

    const summary = await pool.query(`SELECT coalesce(round(avg(rating)::numeric,1),0) average,
      count(*) total, count(*) FILTER (WHERE rating=5) five_star
      FROM cleanpro.provider_reviews WHERE provider_profile_id=$1`, [req.provider.id])

    res.json({ summary: summary.rows[0], reviews: result.rows })
  } catch (error) { next(error) }
}

export async function profile(req, res, next) {
  res.json({ profile: req.provider })
}

export async function updateProfile(req, res, next) {
  try {
    const body = req.validatedBody
    await pool.query(`UPDATE cleanpro.provider_profiles
      SET contact_person_name=$1, business_name=$2, business_description=$3,
          base_location=coalesce($4,base_location), latitude=coalesce($5,latitude),
          longitude=coalesce($6,longitude), updated_at=now()
      WHERE id=$7`, [body.contactPersonName, body.businessName, body.businessDescription || null,
      body.baseLocation || null, body.latitude || null, body.longitude || null, req.provider.id])

    res.json({ message: 'Provider profile updated' })
  } catch (error) { next(error) }
}

export async function notifications(req, res, next) {
  if (req.method === 'PATCH') {
    try {
      await pool.query(`UPDATE cleanpro.provider_notifications
        SET is_read=TRUE WHERE id=$1 AND provider_profile_id=$2`, [req.params.notificationId, req.provider.id])
      return res.json({ message: 'Notification marked read' })
    } catch (error) { return next(error) }
  }

  try {
    const result = await pool.query(`SELECT id,title,message,notification_type,related_booking_id,is_read,created_at
      FROM cleanpro.provider_notifications
      WHERE provider_profile_id=$1 ORDER BY created_at DESC LIMIT 50`, [req.provider.id])
    res.json({ notifications: result.rows })
  } catch (error) { next(error) }
}

export async function createSupportTicket(req, res, next) {
  try {
    const result = await pool.query(`INSERT INTO cleanpro.provider_support_tickets
      (provider_profile_id,category,subject,description)
      VALUES ($1,$2,$3,$4)
      RETURNING id,category,subject,status,created_at`,
      [req.provider.id, req.validatedBody.category, req.validatedBody.subject, req.validatedBody.description])

    res.status(201).json({ message: 'Support ticket submitted', ticket: result.rows[0] })
  } catch (error) { next(error) }
}
