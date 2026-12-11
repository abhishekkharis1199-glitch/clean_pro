import { Router } from 'express'
import { z } from 'zod'
import { requireAuth } from '../middleware/auth.js'
import { requireProvider } from '../middleware/providerAuth.js'
import {
  acceptRequest,
  createSupportTicket,
  dashboard,
  declineRequest,
  earnings,
  jobs,
  notifications,
  profile,
  requests,
  reviews,
  services,
  updateAvailability,
  updateProfile,
  updateServices,
  updateJobStatus,
  payout,
  updatePayout,
} from '../controllers/providerController.js'

export const providerRoutes = Router()
providerRoutes.use(requireAuth, requireProvider)

function validate(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body)
    if (!result.success) {
      return res.status(400).json({ message: 'Validation failed', errors: result.error.flatten().fieldErrors })
    }
    req.validatedBody = result.data
    next()
  }
}

providerRoutes.get('/dashboard', dashboard)
providerRoutes.get('/requests', requests)
providerRoutes.post('/requests/:bookingId/accept', acceptRequest)
providerRoutes.post('/requests/:bookingId/decline', declineRequest)
providerRoutes.get('/jobs', jobs)

providerRoutes.patch('/jobs/:bookingId/status', validate(z.object({
  status: z.enum(['scheduled', 'on_the_way', 'arrived', 'in_progress', 'completed', 'cancelled']),
  note: z.string().trim().max(500).optional(),
})), updateJobStatus)

providerRoutes.get('/services', services)
providerRoutes.put('/services', validate(z.object({
  services: z.array(z.object({
    serviceCatalogId: z.string().uuid(),
    isActive: z.boolean(),
    startingPrice: z.coerce.number().min(0),
    quoteRequired: z.boolean().default(false),
  })).min(1),
})), updateServices)

providerRoutes.put('/availability', validate(z.object({
  isAcceptingBookings: z.boolean(),
  workStartTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).nullable(),
  workEndTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).nullable(),
  timezone: z.string().min(1).default('Asia/Kolkata'),
  baseLocation: z.string().trim().min(1).optional(),
  serviceRadiusKm: z.coerce.number().int().min(1).max(100).optional(),
  workingDays: z.array(z.number().int().min(1).max(7)).optional(),
})), updateAvailability)

providerRoutes.get('/earnings', earnings)
providerRoutes.get('/payouts', payout)
providerRoutes.put('/payout-account', validate(z.object({
  accountType: z.enum(['bank', 'upi']),
  accountMask: z.string().trim().min(3),
  encryptedAccountDetails: z.string().min(1),
  isDefault: z.boolean().default(true),
})), updatePayout)

providerRoutes.get('/reviews', reviews)
providerRoutes.get('/profile', profile)
providerRoutes.put('/profile', validate(z.object({
  contactPersonName: z.string().trim().min(1).max(150),
  businessName: z.string().trim().min(1).max(200),
  businessDescription: z.string().trim().max(1000).optional(),
  baseLocation: z.string().trim().max(200).optional(),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
})), updateProfile)

providerRoutes.get('/notifications', notifications)
providerRoutes.patch('/notifications/:notificationId/read', notifications)
providerRoutes.post('/support-tickets', validate(z.object({
  category: z.enum(['Booking issue', 'Payment / payout', 'Verification', 'Account issue']),
  subject: z.string().trim().min(3).max(200),
  description: z.string().trim().min(10).max(3000),
})), createSupportTicket)
