import { pool } from '../config/database.js'

function normalizePhone(phone) {
  const digits = phone.replace(/[^0-9]/g, '').replace(/^91(?=[0-9]{10}$)/, '')
  return `+${digits.startsWith('91') && digits.length === 12 ? digits : `91${digits}`}`
}

export async function getCustomerProfile(req, res, next) {
  try {
    const [user, addresses, paymentMethods] = await Promise.all([
      pool.query(`SELECT id, first_name, last_name, email, phone_e164, role
                  FROM cleanpro.users WHERE id=$1 AND role='customer' AND is_active=TRUE`,
      [req.user.id]),
      pool.query(`SELECT id, label, address_line, address_line_two, city, state,
                         postal_code, country, is_default
                  FROM cleanpro.customer_addresses WHERE user_id=$1
                  ORDER BY is_default DESC, created_at DESC`, [req.user.id]),
      pool.query(`SELECT id, card_brand, cardholder_name, last_four, expiry_month,
                         expiry_year, is_default
                  FROM cleanpro.customer_payment_methods WHERE user_id=$1
                  ORDER BY is_default DESC, created_at DESC`, [req.user.id]),
    ])

    if (user.rowCount === 0) return res.status(404).json({ message: 'Customer not found' })

    res.json({
      profile: {
        id: user.rows[0].id,
        firstName: user.rows[0].first_name,
        lastName: user.rows[0].last_name,
        email: user.rows[0].email,
        phone: user.rows[0].phone_e164,
        role: user.rows[0].role,
      },
      addresses: addresses.rows.map((row) => ({
        id: row.id,
        label: row.label,
        addressLine: row.address_line,
        addressLineTwo: row.address_line_two,
        city: row.city,
        state: row.state,
        postalCode: row.postal_code,
        country: row.country,
        isDefault: row.is_default,
      })),
      paymentMethods: paymentMethods.rows.map((row) => ({
        id: row.id,
        cardBrand: row.card_brand,
        cardholderName: row.cardholder_name,
        lastFour: row.last_four,
        expiryMonth: row.expiry_month,
        expiryYear: row.expiry_year,
        isDefault: row.is_default,
      })),
    })
  } catch (error) { next(error) }
}

export async function updateCustomerProfile(req, res, next) {
  try {
    const { firstName, lastName, email, phone } = req.validatedBody
    const result = await pool.query(
      `UPDATE cleanpro.users
       SET first_name=$1, last_name=$2, email=$3, phone_e164=$4, updated_at=now()
       WHERE id=$5 AND role='customer' AND is_active=TRUE
       RETURNING id, first_name, last_name, email, phone_e164, role`,
      [firstName, lastName, email.toLowerCase(), normalizePhone(phone), req.user.id],
    )
    if (result.rowCount === 0) return res.status(404).json({ message: 'Customer not found' })
    const row = result.rows[0]
    res.json({ profile: {
      id: row.id,
      firstName: row.first_name,
      lastName: row.last_name,
      email: row.email,
      phone: row.phone_e164,
      role: row.role,
    } })
  } catch (error) {
    if (error?.code === '23505') return res.status(409).json({ message: 'Email or phone already belongs to another account' })
    next(error)
  }
}

export async function listAddresses(req, res, next) {
  try {
    const result = await pool.query(
      `SELECT id, label, address_line, address_line_two, city, state, postal_code, country, is_default
       FROM cleanpro.customer_addresses WHERE user_id=$1
       ORDER BY is_default DESC, created_at DESC`, [req.user.id],
    )
    res.json({ addresses: result.rows.map(mapAddress) })
  } catch (error) { next(error) }
}

function mapAddress(row) {
  return {
    id: row.id,
    label: row.label,
    addressLine: row.address_line,
    addressLineTwo: row.address_line_two,
    city: row.city,
    state: row.state,
    postalCode: row.postal_code,
    country: row.country,
    isDefault: row.is_default,
  }
}

export async function createAddress(req, res, next) {
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    if (req.validatedBody.isDefault) {
      await client.query('UPDATE cleanpro.customer_addresses SET is_default=FALSE, updated_at=now() WHERE user_id=$1', [req.user.id])
    }
    const result = await client.query(
      `INSERT INTO cleanpro.customer_addresses
       (user_id,label,address_line,address_line_two,city,state,postal_code,country,is_default)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
       RETURNING id,label,address_line,address_line_two,city,state,postal_code,country,is_default`,
      [req.user.id, req.validatedBody.label, req.validatedBody.addressLine, req.validatedBody.addressLineTwo || null,
       req.validatedBody.city, req.validatedBody.state || null, req.validatedBody.postalCode || null,
       req.validatedBody.country, req.validatedBody.isDefault],
    )
    await client.query('COMMIT')
    res.status(201).json({ address: mapAddress(result.rows[0]) })
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {})
    next(error)
  } finally { client.release() }
}

export async function updateAddress(req, res, next) {
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    if (req.validatedBody.isDefault) {
      await client.query('UPDATE cleanpro.customer_addresses SET is_default=FALSE, updated_at=now() WHERE user_id=$1', [req.user.id])
    }
    const result = await client.query(
      `UPDATE cleanpro.customer_addresses
       SET label=$1,address_line=$2,address_line_two=$3,city=$4,state=$5,postal_code=$6,country=$7,is_default=$8,updated_at=now()
       WHERE id=$9 AND user_id=$10
       RETURNING id,label,address_line,address_line_two,city,state,postal_code,country,is_default`,
      [req.validatedBody.label, req.validatedBody.addressLine, req.validatedBody.addressLineTwo || null,
       req.validatedBody.city, req.validatedBody.state || null, req.validatedBody.postalCode || null,
       req.validatedBody.country, req.validatedBody.isDefault, req.params.addressId, req.user.id],
    )
    await client.query('COMMIT')
    if (result.rowCount === 0) return res.status(404).json({ message: 'Address not found' })
    res.json({ address: mapAddress(result.rows[0]) })
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {})
    next(error)
  } finally { client.release() }
}

export async function deleteAddress(req, res, next) {
  try {
    const result = await pool.query(
      'DELETE FROM cleanpro.customer_addresses WHERE id=$1 AND user_id=$2 RETURNING id',
      [req.params.addressId, req.user.id],
    )
    if (result.rowCount === 0) return res.status(404).json({ message: 'Address not found' })
    await pool.query(
      `UPDATE cleanpro.customer_addresses SET is_default=TRUE
       WHERE id=(SELECT id FROM cleanpro.customer_addresses WHERE user_id=$1 ORDER BY created_at LIMIT 1)`,
      [req.user.id],
    )
    res.json({ message: 'Address deleted' })
  } catch (error) { next(error) }
}

function mapPayment(row) {
  return {
    id: row.id,
    cardBrand: row.card_brand,
    cardholderName: row.cardholder_name,
    lastFour: row.last_four,
    expiryMonth: row.expiry_month,
    expiryYear: row.expiry_year,
    isDefault: row.is_default,
  }
}

export async function listPaymentMethods(req, res, next) {
  try {
    const result = await pool.query(
      `SELECT id,card_brand,cardholder_name,last_four,expiry_month,expiry_year,is_default
       FROM cleanpro.customer_payment_methods WHERE user_id=$1
       ORDER BY is_default DESC, created_at DESC`, [req.user.id],
    )
    res.json({ paymentMethods: result.rows.map(mapPayment) })
  } catch (error) { next(error) }
}

export async function createPaymentMethod(req, res, next) {
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    if (req.validatedBody.isDefault) {
      await client.query('UPDATE cleanpro.customer_payment_methods SET is_default=FALSE,updated_at=now() WHERE user_id=$1', [req.user.id])
    }
    const result = await client.query(
      `INSERT INTO cleanpro.customer_payment_methods
       (user_id,card_brand,cardholder_name,last_four,expiry_month,expiry_year,is_default)
       VALUES ($1,$2,$3,$4,$5,$6,$7)
       RETURNING id,card_brand,cardholder_name,last_four,expiry_month,expiry_year,is_default`,
      [req.user.id, req.validatedBody.cardBrand, req.validatedBody.cardholderName, req.validatedBody.lastFour,
       req.validatedBody.expiryMonth, req.validatedBody.expiryYear, req.validatedBody.isDefault],
    )
    await client.query('COMMIT')
    res.status(201).json({ paymentMethod: mapPayment(result.rows[0]) })
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {})
    next(error)
  } finally { client.release() }
}

export async function setDefaultPaymentMethod(req, res, next) {
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const owned = await client.query(
      'SELECT id FROM cleanpro.customer_payment_methods WHERE id=$1 AND user_id=$2',
      [req.params.paymentMethodId, req.user.id],
    )
    if (owned.rowCount === 0) {
      await client.query('ROLLBACK')
      return res.status(404).json({ message: 'Payment method not found' })
    }
    await client.query('UPDATE cleanpro.customer_payment_methods SET is_default=FALSE,updated_at=now() WHERE user_id=$1', [req.user.id])
    await client.query('UPDATE cleanpro.customer_payment_methods SET is_default=TRUE,updated_at=now() WHERE id=$1 AND user_id=$2', [req.params.paymentMethodId, req.user.id])
    await client.query('COMMIT')
    res.json({ message: 'Default payment method updated' })
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {})
    next(error)
  } finally { client.release() }
}

export async function deletePaymentMethod(req, res, next) {
  try {
    const result = await pool.query(
      'DELETE FROM cleanpro.customer_payment_methods WHERE id=$1 AND user_id=$2 RETURNING id',
      [req.params.paymentMethodId, req.user.id],
    )
    if (result.rowCount === 0) return res.status(404).json({ message: 'Payment method not found' })
    res.json({ message: 'Payment method deleted' })
  } catch (error) { next(error) }
}

export async function getCustomerDashboard(req, res, next) {
  try {
    const customerId = req.user.id
    const [
      reward,
      counts,
      upcoming,
      repeat,
      recommended,
      favorites,
      recent,
      notifications,
    ] = await Promise.all([
      pool.query('SELECT points FROM cleanpro.customer_reward_accounts WHERE customer_id=$1', [customerId]),
      pool.query(`SELECT
        (SELECT count(*) FROM cleanpro.bookings
         WHERE customer_id=$1 AND job_status='completed') AS completed,
        (SELECT count(*) FROM cleanpro.customer_saved_providers
         WHERE customer_id=$1) AS saved`, [customerId]),
      pool.query(`SELECT b.id, b.booking_number, b.scheduled_start, b.job_status, b.booking_status,
                         b.gross_amount, b.service_address,
                         sc.name AS service_name, sc.slug AS service_slug,
                         p.id AS provider_profile_id, p.business_name, p.base_location,
                         p.profile_photo_key,
                         coalesce(round(avg(r.rating)::numeric,1),0) AS rating
                  FROM cleanpro.bookings b
                  JOIN cleanpro.service_catalog sc ON sc.id=b.service_id
                  JOIN cleanpro.provider_profiles p ON p.id=b.provider_profile_id
                  LEFT JOIN cleanpro.provider_reviews r ON r.provider_profile_id=p.id
                  WHERE b.customer_id=$1
                    AND b.job_status NOT IN ('completed','cancelled')
                    AND b.scheduled_start >= now() - interval '1 day'
                  GROUP BY b.id, sc.id, p.id
                  ORDER BY b.scheduled_start LIMIT 1`, [customerId]),
      pool.query(`SELECT DISTINCT ON (sc.id)
                         sc.id, sc.name, sc.slug, sc.description
                  FROM cleanpro.bookings b
                  JOIN cleanpro.service_catalog sc ON sc.id=b.service_id
                  WHERE b.customer_id=$1 AND b.job_status='completed'
                  ORDER BY sc.id, b.completed_at DESC LIMIT 3`, [customerId]),
      pool.query(`SELECT name, slug, description, image_url, alt_text, starting_price
                  FROM cleanpro.services
                  WHERE is_active=TRUE
                  ORDER BY sort_order LIMIT 3`),
      pool.query(`SELECT p.id, p.business_name, p.service_category, p.base_location,
                         p.profile_photo_key,
                         coalesce(round(avg(r.rating)::numeric,1),0) AS rating,
                         count(r.id) AS jobs
                  FROM cleanpro.customer_saved_providers s
                  JOIN cleanpro.provider_profiles p ON p.id=s.provider_profile_id
                  LEFT JOIN cleanpro.provider_reviews r ON r.provider_profile_id=p.id
                  WHERE s.customer_id=$1
                  GROUP BY p.id
                  ORDER BY max(s.created_at) DESC LIMIT 12`, [customerId]),
      pool.query(`SELECT b.id, b.scheduled_start, b.completed_at, b.gross_amount,
                         b.job_status, sc.name AS service_name, sc.slug AS service_slug,
                         p.business_name
                  FROM cleanpro.bookings b
                  JOIN cleanpro.service_catalog sc ON sc.id=b.service_id
                  JOIN cleanpro.provider_profiles p ON p.id=b.provider_profile_id
                  WHERE b.customer_id=$1
                  ORDER BY coalesce(b.completed_at,b.scheduled_start) DESC LIMIT 8`, [customerId]),
      pool.query(`SELECT id,title,message,notification_type,is_read,created_at
                  FROM cleanpro.customer_notifications
                  WHERE customer_id=$1
                  ORDER BY created_at DESC LIMIT 20`, [customerId]),
    ])

    res.json({
      summary: {
        rewardPoints: Number(reward.rows[0]?.points || 0),
        completedServices: Number(counts.rows[0]?.completed || 0),
        savedProviders: Number(counts.rows[0]?.saved || 0),
      },
      upcomingBooking: upcoming.rows[0] ? {
        id: upcoming.rows[0].id,
        bookingNumber: upcoming.rows[0].booking_number,
        scheduledStart: upcoming.rows[0].scheduled_start,
        jobStatus: upcoming.rows[0].job_status,
        bookingStatus: upcoming.rows[0].booking_status,
        grossAmount: Number(upcoming.rows[0].gross_amount),
        serviceAddress: upcoming.rows[0].service_address,
        serviceName: upcoming.rows[0].service_name,
        serviceSlug: upcoming.rows[0].service_slug,
        provider: {
          id: upcoming.rows[0].provider_profile_id,
          name: upcoming.rows[0].business_name,
          location: upcoming.rows[0].base_location,
          image: upcoming.rows[0].profile_photo_key,
          rating: Number(upcoming.rows[0].rating),
        },
      } : null,
      repeatServices: repeat.rows.map((row) => ({
        id: row.id,
        title: row.name,
        serviceSlug: row.slug,
        description: row.description,
      })),
      recommendedServices: recommended.rows.map((row) => ({
        name: row.name,
        slug: row.slug,
        description: row.description,
        image: row.image_url,
        alt: row.alt_text,
        startingPrice: Number(row.starting_price || 0),
      })),
      favoriteProviders: favorites.rows.map((row) => ({
        id: row.id,
        name: row.business_name,
        specialty: row.service_category,
        location: row.base_location,
        image: row.profile_photo_key,
        rating: Number(row.rating),
        jobs: Number(row.jobs),
      })),
      recentServices: recent.rows.map((row) => ({
        id: row.id,
        service: row.service_name,
        serviceSlug: row.service_slug,
        date: row.completed_at || row.scheduled_start,
        provider: row.business_name,
        amount: Number(row.gross_amount),
        status: row.job_status,
      })),
      notifications: notifications.rows.map((row) => ({
        id: row.id,
        title: row.title,
        message: row.message,
        type: row.notification_type,
        isRead: row.is_read,
        createdAt: row.created_at,
      })),
    })
  } catch (error) { next(error) }
}

export async function toggleSavedProvider(req, res, next) {
  try {
    const result = await pool.query(
      `DELETE FROM cleanpro.customer_saved_providers
       WHERE customer_id=$1 AND provider_profile_id=$2 RETURNING id`,
      [req.user.id, req.params.providerProfileId],
    )
    if (result.rowCount > 0) return res.json({ saved: false })
    await pool.query(
      `INSERT INTO cleanpro.customer_saved_providers (customer_id, provider_profile_id)
       VALUES ($1,$2) ON CONFLICT DO NOTHING`,
      [req.user.id, req.params.providerProfileId],
    )
    res.json({ saved: true })
  } catch (error) { next(error) }
}

export async function toggleSavedProviderByName(req, res, next) {
  try {
    let provider = await pool.query(
      `SELECT p.id
       FROM cleanpro.provider_profiles p
       JOIN cleanpro.users u ON u.id=p.user_id
       WHERE p.business_name=$1 OR u.first_name || ' ' || u.last_name=$1
       LIMIT 1`,
      [decodeURIComponent(req.params.providerName)],
    )
    if (provider.rowCount === 0) {
      const name = decodeURIComponent(req.params.providerName)
      const email = `demo.${name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}@cleanhome.example`
      const created = await pool.query(
        `WITH inserted_user AS (
           INSERT INTO cleanpro.users
             (first_name, last_name, email, password_hash, role, email_verified_at)
           VALUES ($1, $2, $3, '$2b$12$demoaccountdoesnotrequireavalidbcryptvalue', 'provider', now())
           ON CONFLICT (email) DO UPDATE SET role='provider', is_active=TRUE, updated_at=now()
           RETURNING id
         )
         INSERT INTO cleanpro.provider_profiles
           (user_id, business_name, service_category, review_status,
            accepting_new_bookings, base_location, profile_completed_at)
         SELECT id, $4, 'general', 'approved', TRUE, 'Bengaluru, Karnataka', now()
         FROM inserted_user
         ON CONFLICT (user_id) DO UPDATE SET
           business_name=EXCLUDED.business_name,
           accepting_new_bookings=TRUE,
           review_status='approved',
           updated_at=now()
         RETURNING id`,
        [name.split(/\s+/)[0] || name, name.split(/\s+/).slice(1).join(' ') || 'Provider', email, name],
      )
      provider = { rowCount: created.rowCount, rows: created.rows }
    }

    req.params.providerProfileId = provider.rows[0].id
    return toggleSavedProvider(req, res, next)
  } catch (error) { next(error) }
}

export async function rescheduleBooking(req, res, next) {
  try {
    const result = await pool.query(
      `UPDATE cleanpro.bookings SET scheduled_start=$1, updated_at=now()
       WHERE id=$2 AND customer_id=$3
       RETURNING id, scheduled_start`,
      [req.validatedBody.scheduledStart, req.params.bookingId, req.user.id],
    )
    if (result.rowCount === 0) return res.status(404).json({ message: 'Booking not found' })
    res.json({ booking: result.rows[0] })
  } catch (error) { next(error) }
}

export async function cancelBooking(req, res, next) {
  try {
    const result = await pool.query(
      `UPDATE cleanpro.bookings
       SET job_status='cancelled', booking_status='cancelled', cancelled_at=now(), updated_at=now()
       WHERE id=$1 AND customer_id=$2
       RETURNING id, job_status`,
      [req.params.bookingId, req.user.id],
    )
    if (result.rowCount === 0) return res.status(404).json({ message: 'Booking not found' })
    res.json({ booking: result.rows[0] })
  } catch (error) { next(error) }
}

export async function trackBooking(req, res, next) {
  try {
    const result = await pool.query(
      `UPDATE cleanpro.bookings
       SET job_status='on_the_way', started_at=coalesce(started_at,now()), updated_at=now()
       WHERE id=$1 AND customer_id=$2
       RETURNING id, job_status`,
      [req.params.bookingId, req.user.id],
    )
    if (result.rowCount === 0) return res.status(404).json({ message: 'Booking not found' })
    res.json({ booking: result.rows[0] })
  } catch (error) { next(error) }
}

export async function markNotificationsRead(req, res, next) {
  try {
    await pool.query(
      'UPDATE cleanpro.customer_notifications SET is_read=TRUE WHERE customer_id=$1',
      [req.user.id],
    )
    res.json({ message: 'Notifications marked as read' })
  } catch (error) { next(error) }
}

export async function getFavoriteCleaningPackages(req, res, next) {
  try {
    const result = await pool.query(
      `SELECT package_id
       FROM cleanpro.customer_favorite_cleaning_packages
       WHERE customer_id=$1 AND is_deleted=FALSE`,
      [req.user.id],
    )
    res.json({ packageIds: result.rows.map((row) => row.package_id) })
  } catch (error) { next(error) }
}

export async function toggleFavoriteCleaningPackage(req, res, next) {
  try {
    const packageResult = await pool.query(
      `SELECT id FROM cleanpro.cleaning_packages WHERE id=$1 AND is_active=TRUE`,
      [req.params.packageId],
    )
    if (packageResult.rowCount === 0) {
      return res.status(404).json({ message: 'Cleaning package not found' })
    }

    const existing = await pool.query(
      `SELECT is_deleted
       FROM cleanpro.customer_favorite_cleaning_packages
       WHERE customer_id=$1 AND package_id=$2`,
      [req.user.id, req.params.packageId],
    )
    if (existing.rowCount === 0) {
      await pool.query(
        `INSERT INTO cleanpro.customer_favorite_cleaning_packages
         (customer_id,package_id,is_deleted)
         VALUES ($1,$2,FALSE)`,
        [req.user.id, req.params.packageId],
      )
      return res.json({ saved: true })
    }

    const shouldSave = existing.rows[0].is_deleted
    await pool.query(
      `UPDATE cleanpro.customer_favorite_cleaning_packages
       SET is_deleted=$1,updated_at=now()
       WHERE customer_id=$2 AND package_id=$3`,
      [!shouldSave, req.user.id, req.params.packageId],
    )
    res.json({ saved: shouldSave })
  } catch (error) { next(error) }
}

async function getOrCreateCleaningCart(userId) {
  const result = await pool.query(
    `INSERT INTO cleanpro.cleaning_carts (user_id)
     VALUES ($1)
     ON CONFLICT (user_id) DO UPDATE SET updated_at=now()
     RETURNING id`,
    [userId],
  )
  return result.rows[0].id
}

async function mapCleaningCart(userId) {
  const result = await pool.query(
    `SELECT ci.id,ci.quantity,pv.id AS variant_id,pv.property_size,pv.price,
            pv.original_price,pv.duration_minutes,
            p.id AS package_id,p.name AS package_name,p.description,p.image_url,
            cat.name AS category_name,cat.slug AS category_slug
     FROM cleanpro.cleaning_carts c
     JOIN cleanpro.cleaning_cart_items ci ON ci.cart_id=c.id
     JOIN cleanpro.cleaning_package_variants pv ON pv.id=ci.variant_id
     JOIN cleanpro.cleaning_packages p ON p.id=pv.package_id
     JOIN cleanpro.cleaning_categories cat ON cat.id=p.category_id
     WHERE c.user_id=$1 AND ci.is_deleted=FALSE
     ORDER BY ci.created_at`,
    [userId],
  )
  const variantItems = result.rows.map((row) => ({
    id: row.id,
    quantity: Number(row.quantity),
    variantId: row.variant_id,
    propertySize: row.property_size,
    price: Number(row.price),
    originalPrice: row.original_price == null ? null : Number(row.original_price),
    durationMinutes: row.duration_minutes,
    package: {
      id: row.package_id,
      name: row.package_name,
      description: row.description,
      image: row.image_url,
      categoryName: row.category_name,
      categorySlug: row.category_slug,
    },
  }))
  const providerResult = await pool.query(
    `SELECT ci.id,ci.quantity,ci.provider_profile_id,ci.category_slug,ci.property_size,ci.square_feet,
            ci.calculated_price,ci.provider_name,ci.provider_image,ci.duties,
            ci.property_type,ci.occupancy_status,ci.furnishing_status,ci.preferred_start_at,ci.customer_requirements
     FROM cleanpro.cleaning_carts c
     JOIN cleanpro.cleaning_provider_cart_items ci ON ci.cart_id=c.id
     WHERE c.user_id=$1 AND ci.is_deleted=FALSE
     ORDER BY ci.created_at`,
    [userId],
  )
  const providerItems = providerResult.rows.map((row) => ({
    id: row.id,
    quantity: Number(row.quantity),
    providerProfileId: row.provider_profile_id,
    variantId: `provider:${row.id}`,
    propertySize: `${row.property_size}${row.square_feet ? ` · ${row.square_feet} sq. ft.` : ''}`,
    price: Number(row.calculated_price),
    originalPrice: null,
    durationMinutes: null,
    propertyType: row.property_type,
    occupancyStatus: row.occupancy_status,
    furnishingStatus: row.furnishing_status,
    preferredStartAt: row.preferred_start_at,
    customerRequirements: row.customer_requirements,
    package: {
      id: row.id,
      name: row.provider_name,
      description: `${row.category_slug.replaceAll('-', ' ')} · ${row.property_size}`,
      image: row.provider_image,
      categoryName: row.category_slug.replaceAll('-', ' '),
      categorySlug: row.category_slug,
    },
  }))
  return [...variantItems, ...providerItems]
}

export async function getCleaningCart(req, res, next) {
  try {
    await getOrCreateCleaningCart(req.user.id)
    const items = await mapCleaningCart(req.user.id)
    res.json({ items })
  } catch (error) { next(error) }
}

export async function addCleaningCartItem(req, res, next) {
  try {
    const cartId = await getOrCreateCleaningCart(req.user.id)
    const variant = await pool.query(
      `SELECT pv.id
       FROM cleanpro.cleaning_package_variants pv
       JOIN cleanpro.cleaning_packages p ON p.id=pv.package_id
       JOIN cleanpro.cleaning_categories c ON c.id=p.category_id
       WHERE pv.id=$1 AND pv.is_active=TRUE AND p.is_active=TRUE AND c.is_active=TRUE`,
      [req.validatedBody.variantId],
    )
    if (variant.rowCount === 0) return res.status(404).json({ message: 'Cleaning package variant not found' })

    await pool.query(
      `INSERT INTO cleanpro.cleaning_cart_items (cart_id,variant_id,quantity)
       VALUES ($1,$2,$3)
       ON CONFLICT (cart_id,variant_id)
       DO UPDATE SET quantity=CASE
                         WHEN cleanpro.cleaning_cart_items.is_deleted=TRUE THEN EXCLUDED.quantity
                         ELSE LEAST(cleanpro.cleaning_cart_items.quantity + EXCLUDED.quantity,10)
                       END,
                     is_deleted=FALSE,
                     deleted_at=NULL,
                     updated_at=now()`,
      [cartId, req.validatedBody.variantId, req.validatedBody.quantity],
    )
    const items = await mapCleaningCart(req.user.id)
    res.status(201).json({ items })
  } catch (error) { next(error) }
}

export async function addProviderCleaningCartItem(req, res, next) {
  try {
    const cartId = await getOrCreateCleaningCart(req.user.id)
    const provider = await pool.query(
      `SELECT p.id,p.business_name,p.profile_photo_key
       FROM cleanpro.provider_profiles p
       JOIN cleanpro.users u ON u.id=p.user_id
       WHERE p.id=$1 AND u.is_active=TRUE AND p.review_status='approved'`,
      [req.validatedBody.providerProfileId],
    )
    if (provider.rowCount === 0) return res.status(404).json({ message: 'Cleaning provider not found' })

    await pool.query(
      `INSERT INTO cleanpro.cleaning_provider_cart_items
       (cart_id,provider_profile_id,category_slug,property_size,square_feet,
        calculated_price,provider_name,provider_image,duties,quantity,
        property_type,occupancy_status,furnishing_status,preferred_start_at,customer_requirements)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9::jsonb,$10,$11,$12,$13,$14,$15)
       ON CONFLICT (cart_id,provider_profile_id,category_slug,property_size,square_feet)
       DO UPDATE SET quantity=LEAST(cleanpro.cleaning_provider_cart_items.quantity + EXCLUDED.quantity,10),
                     calculated_price=EXCLUDED.calculated_price,
                     property_type=EXCLUDED.property_type,
                     occupancy_status=EXCLUDED.occupancy_status,
                     furnishing_status=EXCLUDED.furnishing_status,
                     preferred_start_at=EXCLUDED.preferred_start_at,
                     customer_requirements=EXCLUDED.customer_requirements,
                     is_deleted=FALSE,deleted_at=NULL,updated_at=now()`,
      [cartId, req.validatedBody.providerProfileId, req.validatedBody.categorySlug,
        req.validatedBody.propertySize, req.validatedBody.squareFeet,
        req.validatedBody.calculatedPrice, provider.rows[0].business_name,
        provider.rows[0].profile_photo_key, JSON.stringify(req.validatedBody.duties),
        req.validatedBody.quantity, req.validatedBody.propertyType || null,
        req.validatedBody.occupancyStatus || null, req.validatedBody.furnishingStatus || null,
        req.validatedBody.preferredStartAt || null, req.validatedBody.customerRequirements || null],
    )
    res.status(201).json({ items: await mapCleaningCart(req.user.id) })
  } catch (error) { next(error) }
}

export async function updateCleaningCartItem(req, res, next) {
  try {
    const cartId = await getOrCreateCleaningCart(req.user.id)
    const providerResult = await pool.query(
      `UPDATE cleanpro.cleaning_provider_cart_items
       SET quantity=$1,updated_at=now()
       WHERE id=$2 AND cart_id=$3 AND is_deleted=FALSE
       RETURNING id`,
      [req.validatedBody.quantity, req.params.itemId, cartId],
    )
    if (providerResult.rowCount > 0) return res.json({ items: await mapCleaningCart(req.user.id) })
    const result = await pool.query(
      `UPDATE cleanpro.cleaning_cart_items
       SET quantity=$1,updated_at=now()
       WHERE id=$2 AND cart_id=$3 AND is_deleted=FALSE
       RETURNING id`,
      [req.validatedBody.quantity, req.params.itemId, cartId],
    )
    if (result.rowCount === 0) return res.status(404).json({ message: 'Cart item not found' })
    res.json({ items: await mapCleaningCart(req.user.id) })
  } catch (error) { next(error) }
}

export async function deleteCleaningCartItem(req, res, next) {
  try {
    const cartId = await getOrCreateCleaningCart(req.user.id)
    const providerResult = await pool.query(
      `UPDATE cleanpro.cleaning_provider_cart_items
       SET is_deleted=TRUE,deleted_at=now(),updated_at=now()
       WHERE id=$1 AND cart_id=$2 AND is_deleted=FALSE
       RETURNING id`,
      [req.params.itemId, cartId],
    )
    if (providerResult.rowCount > 0) return res.json({ items: await mapCleaningCart(req.user.id) })
    const result = await pool.query(
      `UPDATE cleanpro.cleaning_cart_items
       SET is_deleted=TRUE,deleted_at=now(),updated_at=now()
       WHERE id=$1 AND cart_id=$2 AND is_deleted=FALSE
       RETURNING id`,
      [req.params.itemId, cartId],
    )
    if (result.rowCount === 0) return res.status(404).json({ message: 'Cart item not found' })
    res.json({ items: await mapCleaningCart(req.user.id) })
  } catch (error) { next(error) }
}

export async function submitCleaningQuoteRequests(req, res, next) {
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const cartId = await getOrCreateCleaningCart(req.user.id)
    const address = await client.query(
      `SELECT id, address_line, address_line_two, city, state, postal_code
       FROM cleanpro.customer_addresses WHERE id=$1 AND user_id=$2`,
      [req.validatedBody.addressId, req.user.id],
    )
    if (address.rowCount === 0) {
      await client.query('ROLLBACK')
      return res.status(404).json({ message: 'Service address not found' })
    }

    const cartItems = await client.query(
      `SELECT ci.*, sc.id AS service_id
       FROM cleanpro.cleaning_provider_cart_items ci
       LEFT JOIN cleanpro.service_catalog sc ON sc.slug=ci.category_slug
       WHERE ci.cart_id=$1 AND ci.is_deleted=FALSE`,
      [cartId],
    )
    if (cartItems.rowCount === 0) {
      await client.query('ROLLBACK')
      return res.status(400).json({ message: 'Add a cleaning provider to the cart first' })
    }

    const addressRow = address.rows[0]
    const serviceAddress = [addressRow.address_line, addressRow.address_line_two, addressRow.city, addressRow.state, addressRow.postal_code]
      .filter(Boolean).join(', ')
    const preferredStart = cartItems.rows.find((item) => item.preferred_start_at)?.preferred_start_at
    const scheduledStart = new Date(preferredStart || req.validatedBody.scheduledStart)
    const created = []

    for (const item of cartItems.rows) {
      if (!item.service_id) {
        await client.query('ROLLBACK')
        return res.status(400).json({ message: `Cleaning service "${item.category_slug}" is not configured` })
      }
      const bookingNumber = `CP-${Date.now().toString().slice(-8)}-${Math.floor(100 + Math.random() * 900)}`
      const requirements = [
        req.validatedBody.customerNote,
        item.property_type ? `Property: ${item.property_type}` : null,
        item.occupancy_status ? `Status: ${item.occupancy_status}` : null,
        item.furnishing_status ? `Furnishing: ${item.furnishing_status}` : null,
        item.customer_requirements,
      ].filter(Boolean).join('\n')
      const booking = await client.query(
        `INSERT INTO cleanpro.bookings
         (booking_number, customer_id, provider_profile_id, service_id, booking_status, job_status,
          scheduled_start, scheduled_end, customer_note, property_size, service_address,
          gross_amount, provider_payout)
         VALUES ($1,$2,$3,$4,'requested','scheduled',$5,$6,$7,$8,$9,0,0)
         RETURNING id, booking_number`,
        [bookingNumber, req.user.id, item.provider_profile_id, item.service_id,
         scheduledStart, new Date(scheduledStart.getTime() + 4 * 60 * 60 * 1000),
         requirements || null,
         `${item.property_size} · ${item.square_feet} sq. ft.`, serviceAddress],
      )
      await client.query(
        `INSERT INTO cleanpro.provider_quotes
         (booking_id, provider_profile_id, customer_id, status)
         VALUES ($1,$2,$3,'pending')`,
        [booking.rows[0].id, item.provider_profile_id, req.user.id],
      )
      created.push(booking.rows[0])
    }

    await client.query(
      `UPDATE cleanpro.cleaning_provider_cart_items SET is_deleted=TRUE, deleted_at=now(), updated_at=now()
       WHERE cart_id=$1 AND is_deleted=FALSE`,
      [cartId],
    )
    await client.query('COMMIT')
    res.status(201).json({ message: 'Quote requests sent to the cleaning partners', bookings: created })
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {})
    next(error)
  } finally { client.release() }
}

export async function getCleaningQuotes(req, res, next) {
  try {
    const result = await pool.query(
      `SELECT q.id,q.status,q.quoted_amount,q.quote_note,q.valid_until,q.quoted_at,
              b.id AS booking_id,b.booking_number,b.scheduled_start,b.scheduled_end,
              b.property_size,b.service_address, p.business_name,p.profile_photo_key
       FROM cleanpro.provider_quotes q
       JOIN cleanpro.bookings b ON b.id=q.booking_id
       JOIN cleanpro.provider_profiles p ON p.id=q.provider_profile_id
       WHERE q.customer_id=$1
       ORDER BY q.created_at DESC`,
      [req.user.id],
    )
    res.json({ quotes: result.rows.map((row) => ({
      id: row.id,
      status: row.status,
      quotedAmount: row.quoted_amount == null ? null : Number(row.quoted_amount),
      quoteNote: row.quote_note,
      validUntil: row.valid_until,
      quotedAt: row.quoted_at,
      bookingId: row.booking_id,
      bookingNumber: row.booking_number,
      scheduledStart: row.scheduled_start,
      scheduledEnd: row.scheduled_end,
      propertySize: row.property_size,
      serviceAddress: row.service_address,
      providerName: row.business_name,
      providerImage: row.profile_photo_key,
    })) })
  } catch (error) { next(error) }
}

export async function approveCleaningQuote(req, res, next) {
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const quote = await client.query(
      `SELECT q.id,q.booking_id,q.quoted_amount
       FROM cleanpro.provider_quotes q
       WHERE q.id=$1 AND q.customer_id=$2 AND q.status='quoted'
       FOR UPDATE`,
      [req.params.quoteId, req.user.id],
    )
    if (quote.rowCount === 0) {
      await client.query('ROLLBACK')
      return res.status(404).json({ message: 'Pending quote not found' })
    }
    await client.query(
      `UPDATE cleanpro.provider_quotes
       SET status='approved',approved_at=now(),updated_at=now()
       WHERE id=$1`,
      [req.params.quoteId],
    )
    await client.query(
      `UPDATE cleanpro.bookings
       SET booking_status='accepted',accepted_at=now(),gross_amount=$1,
           provider_payout=$1,updated_at=now()
       WHERE id=$2`,
      [quote.rows[0].quoted_amount, quote.rows[0].booking_id],
    )
    await client.query('COMMIT')
    res.json({ message: 'Quote approved. The provider booking is confirmed.' })
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {})
    next(error)
  } finally { client.release() }
}
