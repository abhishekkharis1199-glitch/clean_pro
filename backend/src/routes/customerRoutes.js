import { Router } from 'express'
import { z } from 'zod'
import { requireAuth } from '../middleware/auth.js'
import {
  getCustomerProfile,
  updateCustomerProfile,
  listAddresses,
  createAddress,
  updateAddress,
  deleteAddress,
  listPaymentMethods,
  createPaymentMethod,
  deletePaymentMethod,
  setDefaultPaymentMethod,
  getCustomerDashboard,
  toggleSavedProvider,
  toggleSavedProviderByName,
  rescheduleBooking,
  cancelBooking,
  trackBooking,
  markNotificationsRead,
  getCleaningCart,
  addCleaningCartItem,
  addProviderCleaningCartItem,
  updateCleaningCartItem,
  deleteCleaningCartItem,
  getFavoriteCleaningPackages,
  toggleFavoriteCleaningPackage,
  submitCleaningQuoteRequests,
  getCleaningQuotes,
  approveCleaningQuote,
} from '../controllers/customerController.js'

export const customerRoutes = Router()
customerRoutes.use(requireAuth)

function validate(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body)
    if (!result.success) {
      return res.status(400).json({
        message: 'Validation failed',
        errors: result.error.flatten().fieldErrors,
      })
    }
    req.validatedBody = result.data
    next()
  }
}

const addressSchema = z.object({
  label: z.string().trim().min(1).max(50),
  addressLine: z.string().trim().min(1).max(200),
  addressLineTwo: z.string().trim().max(200).optional(),
  city: z.string().trim().min(1).max(100),
  state: z.string().trim().max(100).optional(),
  postalCode: z.string().trim().max(20).optional(),
  country: z.string().trim().min(1).max(100).default('India'),
  isDefault: z.boolean().default(false),
})

customerRoutes.get('/profile', getCustomerProfile)
customerRoutes.put('/profile', validate(z.object({
  firstName: z.string().trim().min(1).max(100),
  lastName: z.string().trim().min(1).max(100),
  email: z.string().trim().email().max(254),
  phone: z.string().trim().min(8).max(18),
})), updateCustomerProfile)

customerRoutes.get('/addresses', listAddresses)
customerRoutes.post('/addresses', validate(addressSchema), createAddress)
customerRoutes.put('/addresses/:addressId', validate(addressSchema), updateAddress)
customerRoutes.delete('/addresses/:addressId', deleteAddress)

customerRoutes.get('/payment-methods', listPaymentMethods)
customerRoutes.post('/payment-methods', validate(z.object({
  cardBrand: z.string().trim().min(1).max(30),
  cardholderName: z.string().trim().min(1).max(150),
  lastFour: z.string().regex(/^\d{4}$/),
  expiryMonth: z.coerce.number().int().min(1).max(12),
  expiryYear: z.coerce.number().int().min(2026).max(2100),
  isDefault: z.boolean().default(false),
})), createPaymentMethod)
customerRoutes.patch('/payment-methods/:paymentMethodId/default', setDefaultPaymentMethod)
customerRoutes.delete('/payment-methods/:paymentMethodId', deletePaymentMethod)

customerRoutes.get('/dashboard', getCustomerDashboard)
customerRoutes.post('/saved-providers/by-name/:providerName', toggleSavedProviderByName)
customerRoutes.post('/saved-providers/:providerProfileId', toggleSavedProvider)
customerRoutes.patch('/bookings/:bookingId/reschedule', validate(z.object({
  scheduledStart: z.string().datetime(),
})), rescheduleBooking)
customerRoutes.patch('/bookings/:bookingId/cancel', cancelBooking)
customerRoutes.patch('/bookings/:bookingId/track', trackBooking)
customerRoutes.patch('/notifications/read', markNotificationsRead)
customerRoutes.get('/cleaning-cart', getCleaningCart)
customerRoutes.post('/cleaning-cart/items', validate(z.object({
  variantId: z.string().uuid(),
  quantity: z.coerce.number().int().min(1).max(10).default(1),
})), addCleaningCartItem)
customerRoutes.post('/cleaning-cart/provider-items', validate(z.object({
  providerProfileId: z.string().uuid(),
  categorySlug: z.string().trim().min(1),
  propertySize: z.string().trim().min(1),
  squareFeet: z.coerce.number().int().min(1),
  calculatedPrice: z.coerce.number().min(0),
  duties: z.array(z.string()).default([]),
  propertyType: z.enum(['Apartment', 'Villa']).optional(),
  occupancyStatus: z.enum(['Occupied', 'Empty']).optional(),
  furnishingStatus: z.enum(['Furnished', 'Not furnished']).optional(),
  preferredStartAt: z.string().datetime().optional(),
  customerRequirements: z.string().trim().max(1000).optional(),
  quantity: z.coerce.number().int().min(1).max(10).default(1),
})), addProviderCleaningCartItem)
customerRoutes.patch('/cleaning-cart/items/:itemId', validate(z.object({
  quantity: z.coerce.number().int().min(1).max(10),
})), updateCleaningCartItem)
customerRoutes.delete('/cleaning-cart/items/:itemId', deleteCleaningCartItem)
customerRoutes.post('/cleaning-quotes/request', validate(z.object({
  addressId: z.string().uuid(),
  scheduledStart: z.string().datetime(),
  customerNote: z.string().trim().max(1000).optional(),
})), submitCleaningQuoteRequests)
customerRoutes.get('/cleaning-quotes', getCleaningQuotes)
customerRoutes.post('/cleaning-quotes/:quoteId/approve', approveCleaningQuote)
customerRoutes.get('/favorite-cleaning-packages', getFavoriteCleaningPackages)
customerRoutes.post('/favorite-cleaning-packages/:packageId', toggleFavoriteCleaningPackage)
