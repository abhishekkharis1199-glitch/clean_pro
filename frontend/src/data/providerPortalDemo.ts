export type BookingStatus =
  | 'Requested'
  | 'Accepted'
  | 'Inspection'
  | 'Quote approval pending'
  | 'Approved'
  | 'In progress'
  | 'Completed'
  | 'Cancelled'
  | 'Declined'
  | 'Quote declined'

export type QuoteStatus = 'Pending customer approval' | 'Approved' | 'Declined' | 'Expired'
export type InspectionStatus = 'Not scheduled' | 'In progress' | 'Completed'
export type PricingModel = 'Per sq. ft.' | 'Hourly' | 'Per visit' | 'Fixed price' | 'Custom quote'
export type PaymentStatus = 'Pending' | 'Processing' | 'Paid' | 'Failed'

export type EvidenceAttachment = {
  id: string
  name: string
  previewUrl: string
  contentType: string
}

export type Booking = {
  id: string
  customerId: string
  customerName: string
  phone: string
  service: string
  subService: string
  address: string
  areaSqFt: number | null
  description: string
  preferredDate: string
  preferredTime: string
  originalQuote: number
  status: BookingStatus
  inspectionStatus: InspectionStatus
  createdAt: string
  acceptedAt?: string
  inspectionCompletedAt?: string
  latestQuoteId?: string
  approvedAmount?: number
  originalScopeConfirmed?: boolean
  rejectionReason?: string
}

export type QuoteRevision = {
  id: string
  bookingId: string
  revision: number
  customerId: string
  originalQuote: number
  actualAreaSqFt: number
  inspectionDate: string
  additionalServices: string[]
  workDescription: string
  siteCondition: string
  inspectionNotes: string
  measurementDetails: string
  reasons: string[]
  revisedServiceAmount: number
  additionalServiceCharges: number
  materialCharges: number
  labourCharges: number
  otherCharges: number
  revisedTotal: number
  additionalAmount: number
  validUntil: string
  status: QuoteStatus
  submittedAt: string
  decisionAt?: string
  evidence: EvidenceAttachment[]
}

export type ProviderService = {
  id: string
  category: string
  name: string
  description: string
  pricingModel: PricingModel
  basePrice: number
  minimumBooking: number
  durationHours: number
  active: boolean
}

export type ProviderNotification = {
  id: string
  title: string
  detail: string
  createdAt: string
  read: boolean
  bookingId?: string
  type: 'booking' | 'quote' | 'payment' | 'review' | 'profile'
}

export type ProviderActivity = {
  id: string
  message: string
  createdAt: string
  bookingId?: string
}

export type ProviderTransaction = {
  id: string
  bookingId: string
  customer: string
  service: string
  originalAmount: number
  approvedAmount: number | null
  commission: number
  netAmount: number
  paidAt: string | null
  status: PaymentStatus
}

export type ProviderReview = {
  id: string
  customer: string
  service: string
  bookingId: string
  rating: number
  comment: string
  createdAt: string
  response: string
}

export type ProviderProfile = {
  fullName: string
  email: string
  phone: string
  businessName: string
  description: string
  businessType: string
  yearsExperience: number
  address: string
  serviceLocation: string
  verificationStatus: 'Pending' | 'Verified' | 'Needs attention'
  businessVerificationStatus: 'Pending' | 'Verified' | 'Needs attention'
}

export type ProviderPortalSnapshot = {
  bookings: Booking[]
  quotes: QuoteRevision[]
  services: ProviderService[]
  notifications: ProviderNotification[]
  activities: ProviderActivity[]
  transactions: ProviderTransaction[]
  reviews: ProviderReview[]
  profile: ProviderProfile
  workingDays: string[]
  workingHours: { start: string; end: string }
  blockedDates: string[]
  serviceRadiusKm: number
  serviceAreas: string[]
  notificationPreferences: { booking: boolean; quote: boolean; payment: boolean; review: boolean }
}

function dateOffset(days: number) {
  const date = new Date()
  date.setDate(date.getDate() + days)
  return date.toISOString().slice(0, 10)
}

function timestampOffset(minutes: number) {
  return new Date(Date.now() - minutes * 60_000).toISOString()
}

function makeId(prefix: string) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`
}

function initialSnapshot(): ProviderPortalSnapshot {
  return {
    bookings: [
      {
        id: 'CP-2048',
        customerId: 'customer-abhishek',
        customerName: 'Abhishek Sharma',
        phone: '+91 98••• 43210',
        service: 'Cleaning',
        subService: 'Deep home cleaning',
        address: 'Green Valley Apartments, Indiranagar, Bengaluru',
        areaSqFt: 1000,
        description: 'Two-bedroom apartment; please focus on the kitchen and bathrooms.',
        preferredDate: dateOffset(1),
        preferredTime: '10:00 AM',
        originalQuote: 3000,
        status: 'Accepted',
        inspectionStatus: 'Not scheduled',
        createdAt: timestampOffset(70),
        acceptedAt: timestampOffset(55),
      },
      {
        id: 'CP-2051',
        customerId: 'customer-priya',
        customerName: 'Priya Shah',
        phone: '+91 98••• 10042',
        service: 'Electrical',
        subService: 'Electrical safety check',
        address: 'Lake View Residency, HSR Layout, Bengaluru',
        areaSqFt: null,
        description: 'Check two flickering lights and inspect the main switchboard.',
        preferredDate: dateOffset(3),
        preferredTime: '2:30 PM',
        originalQuote: 850,
        status: 'Requested',
        inspectionStatus: 'Not scheduled',
        createdAt: timestampOffset(12),
      },
      {
        id: 'CP-2052',
        customerId: 'customer-rohan',
        customerName: 'Rohan Iyer',
        phone: '+91 97••• 77321',
        service: 'Plumbing',
        subService: 'Tap & pipe repair',
        address: 'Orchid Enclave, Koramangala, Bengaluru',
        areaSqFt: null,
        description: 'Kitchen tap is leaking under the sink.',
        preferredDate: dateOffset(4),
        preferredTime: '9:30 AM',
        originalQuote: 650,
        status: 'Requested',
        inspectionStatus: 'Not scheduled',
        createdAt: timestampOffset(36),
      },
      {
        id: 'CP-2031',
        customerId: 'customer-meera',
        customerName: 'Meera Nair',
        phone: '+91 96••• 72819',
        service: 'Cleaning',
        subService: 'Bathroom cleaning',
        address: 'Palm Grove, Jayanagar, Bengaluru',
        areaSqFt: 850,
        description: 'Bathroom and balcony cleaning.',
        preferredDate: dateOffset(-2),
        preferredTime: '11:00 AM',
        originalQuote: 1200,
        status: 'Completed',
        inspectionStatus: 'Completed',
        createdAt: timestampOffset(60 * 24 * 5),
        acceptedAt: timestampOffset(60 * 24 * 4),
        inspectionCompletedAt: timestampOffset(60 * 24 * 3),
        approvedAmount: 1200,
      },
    ],
    quotes: [],
    services: [
      { id: 'svc-clean-1', category: 'Cleaning', name: 'Deep home cleaning', description: 'Detailed room-by-room home cleaning.', pricingModel: 'Per sq. ft.', basePrice: 3, minimumBooking: 1500, durationHours: 4, active: true },
      { id: 'svc-clean-2', category: 'Cleaning', name: 'Bathroom cleaning', description: 'Sanitizing and descaling for bathrooms.', pricingModel: 'Per visit', basePrice: 650, minimumBooking: 650, durationHours: 1.5, active: true },
      { id: 'svc-elec-1', category: 'Electrical', name: 'Electrical safety check', description: 'Inspection of switches, wiring, and fixtures.', pricingModel: 'Per visit', basePrice: 850, minimumBooking: 850, durationHours: 1, active: true },
      { id: 'svc-plumb-1', category: 'Plumbing', name: 'Tap & pipe repair', description: 'Common leak and fixture repairs.', pricingModel: 'Hourly', basePrice: 450, minimumBooking: 650, durationHours: 1.5, active: true },
      { id: 'svc-paint-1', category: 'Painting', name: 'Interior painting', description: 'Interior wall preparation and painting.', pricingModel: 'Custom quote', basePrice: 0, minimumBooking: 2500, durationHours: 6, active: false },
    ],
    notifications: [
      { id: 'ntf-1', title: 'New booking request', detail: 'Priya requested an electrical safety check.', createdAt: timestampOffset(12), read: false, bookingId: 'CP-2051', type: 'booking' },
      { id: 'ntf-2', title: 'Inspection requested', detail: 'CP-2048 is ready for a site inspection.', createdAt: timestampOffset(70), read: false, bookingId: 'CP-2048', type: 'quote' },
      { id: 'ntf-3', title: 'Payout processed', detail: 'A sample payment was recorded for CP-2031.', createdAt: timestampOffset(60 * 24 * 2), read: true, bookingId: 'CP-2031', type: 'payment' },
    ],
    activities: [
      { id: 'act-1', message: 'A new electrical safety check request arrived.', createdAt: timestampOffset(12), bookingId: 'CP-2051' },
      { id: 'act-2', message: 'Booking CP-2048 was accepted.', createdAt: timestampOffset(55), bookingId: 'CP-2048' },
      { id: 'act-3', message: 'Bathroom cleaning was completed for CP-2031.', createdAt: timestampOffset(60 * 24 * 3), bookingId: 'CP-2031' },
    ],
    transactions: [
      { id: 'TX-9031', bookingId: 'CP-2031', customer: 'Meera Nair', service: 'Bathroom cleaning', originalAmount: 1200, approvedAmount: 1200, commission: 120, netAmount: 1080, paidAt: timestampOffset(60 * 24 * 2), status: 'Paid' },
      { id: 'TX-9018', bookingId: 'CP-2027', customer: 'Kavya Rao', service: 'Regular home cleaning', originalAmount: 1800, approvedAmount: 2100, commission: 210, netAmount: 1890, paidAt: null, status: 'Processing' },
    ],
    reviews: [
      { id: 'rev-1', customer: 'Meera N.', service: 'Bathroom cleaning', bookingId: 'CP-2031', rating: 5, comment: 'Very thorough and right on time. The bathroom looks wonderful.', createdAt: timestampOffset(60 * 24 * 2), response: '' },
      { id: 'rev-2', customer: 'Kavya R.', service: 'Regular home cleaning', bookingId: 'CP-2027', rating: 4, comment: 'Friendly team and a good result. One small area needed a second pass.', createdAt: timestampOffset(60 * 24 * 8), response: 'Thank you for the helpful feedback. We will take extra care next time.' },
      { id: 'rev-3', customer: 'Arjun P.', service: 'Electrical safety check', bookingId: 'CP-2012', rating: 5, comment: 'Explained the safety check clearly and finished on schedule.', createdAt: timestampOffset(60 * 24 * 14), response: '' },
    ],
    profile: {
      fullName: 'Jordan Taylor',
      email: 'jordan@greennest.example',
      phone: '+91 98765 43210',
      businessName: 'GreenNest Home Services',
      description: 'Local home care with careful, reliable service.',
      businessType: 'Independent provider',
      yearsExperience: 5,
      address: '12 5th Cross Road, Indiranagar, Bengaluru',
      serviceLocation: 'Bengaluru, Karnataka',
      verificationStatus: 'Pending',
      businessVerificationStatus: 'Pending',
    },
    workingDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    workingHours: { start: '09:00', end: '18:00' },
    blockedDates: [],
    serviceRadiusKm: 15,
    serviceAreas: ['Indiranagar', 'Koramangala', 'HSR Layout', 'Jayanagar'],
    notificationPreferences: { booking: true, quote: true, payment: true, review: true },
  }
}

let snapshot = initialSnapshot()
const listeners = new Set<() => void>()

function getBooking(current: ProviderPortalSnapshot, bookingId: string) {
  const booking = current.bookings.find((item) => item.id === bookingId)
  if (!booking) throw new Error('That booking could not be found in the demo data.')
  return booking
}

function addActivity(
  current: ProviderPortalSnapshot,
  message: string,
  bookingId?: string,
  notificationType?: ProviderNotification['type'],
): ProviderPortalSnapshot {
  const createdAt = new Date().toISOString()
  const id = makeId('evt')
  const notification: ProviderNotification | null = notificationType
    ? { id, title: message, detail: bookingId ? `Booking ${bookingId}` : 'Provider workspace update', createdAt, read: false, bookingId, type: notificationType }
    : null
  return {
    ...current,
    activities: [{ id, message, createdAt, bookingId }, ...current.activities],
    notifications: notification ? [notification, ...current.notifications] : current.notifications,
  }
}

export const demoProviderPortalApi = {
  getSnapshot: () => snapshot,
  subscribe(listener: () => void) {
    listeners.add(listener)
    return () => listeners.delete(listener)
  },
  update(updater: (current: ProviderPortalSnapshot) => ProviderPortalSnapshot) {
    snapshot = updater(snapshot)
    listeners.forEach((listener) => listener())
    return snapshot
  },
}

export function acceptBooking(current: ProviderPortalSnapshot, bookingId: string) {
  const booking = getBooking(current, bookingId)
  if (booking.status !== 'Requested') throw new Error('This request has already been handled.')
  const updated = {
    ...current,
    bookings: current.bookings.map((item) => item.id === bookingId
      ? { ...item, status: 'Accepted' as const, acceptedAt: new Date().toISOString() }
      : item),
  }
  return addActivity(updated, `Booking ${bookingId} accepted.`, bookingId, 'booking')
}

export function rejectBooking(current: ProviderPortalSnapshot, bookingId: string, reason: string) {
  const booking = getBooking(current, bookingId)
  if (booking.status !== 'Requested') throw new Error('This request has already been handled.')
  if (!reason.trim()) throw new Error('Choose a reason before declining the request.')
  const updated = {
    ...current,
    bookings: current.bookings.map((item) => item.id === bookingId
      ? { ...item, status: 'Declined' as const, rejectionReason: reason.trim() }
      : item),
  }
  return addActivity(updated, `Booking ${bookingId} declined.`, bookingId, 'booking')
}

export function startInspection(current: ProviderPortalSnapshot, bookingId: string) {
  const booking = getBooking(current, bookingId)
  if (booking.status !== 'Accepted') throw new Error('Only accepted bookings can be inspected.')
  const updated = {
    ...current,
    bookings: current.bookings.map((item) => item.id === bookingId
      ? { ...item, status: 'Inspection' as const, inspectionStatus: 'In progress' as const }
      : item),
  }
  return addActivity(updated, `Site inspection started for ${bookingId}.`, bookingId)
}

export function completeInspectionWithoutQuote(current: ProviderPortalSnapshot, bookingId: string) {
  const booking = getBooking(current, bookingId)
  if (booking.status !== 'Inspection') throw new Error('Start an inspection before completing it.')
  const updated = {
    ...current,
    bookings: current.bookings.map((item) => item.id === bookingId
      ? { ...item, status: 'Accepted' as const, inspectionStatus: 'Completed' as const, inspectionCompletedAt: new Date().toISOString() }
      : item),
  }
  return addActivity(updated, `Inspection completed for ${bookingId}; no revised quote was needed.`, bookingId)
}

export type QuoteSubmission = Pick<
  QuoteRevision,
  | 'actualAreaSqFt'
  | 'inspectionDate'
  | 'additionalServices'
  | 'workDescription'
  | 'siteCondition'
  | 'inspectionNotes'
  | 'measurementDetails'
  | 'reasons'
  | 'revisedServiceAmount'
  | 'additionalServiceCharges'
  | 'materialCharges'
  | 'labourCharges'
  | 'otherCharges'
  | 'validUntil'
  | 'evidence'
>

export function submitQuote(current: ProviderPortalSnapshot, bookingId: string, submission: QuoteSubmission) {
  const booking = getBooking(current, bookingId)
  const latestQuote = current.quotes.find((quote) => quote.id === booking.latestQuoteId)
  const canSubmit = booking.status === 'Inspection'
    || booking.status === 'Quote declined'
  if (!canSubmit) throw new Error('A revised quote can only be sent after an inspection.')
  if (latestQuote?.status === 'Pending customer approval') {
    throw new Error('This booking already has a quote awaiting customer approval.')
  }
  if (!Number.isFinite(submission.actualAreaSqFt) || submission.actualAreaSqFt <= 0) {
    throw new Error('Enter a valid inspected area.')
  }
  if (submission.reasons.length === 0) throw new Error('Select at least one reason for the revised quote.')
  if (!submission.inspectionNotes.trim()) throw new Error('Add inspection notes for the customer.')
  if (!submission.inspectionDate || submission.inspectionDate > new Date().toISOString().slice(0, 10)) {
    throw new Error('The inspection date must be today or earlier.')
  }
  if (!submission.validUntil || submission.validUntil < new Date().toISOString().slice(0, 10)) {
    throw new Error('Set a quotation validity date that is today or later.')
  }
  const amounts = [
    submission.revisedServiceAmount,
    submission.additionalServiceCharges,
    submission.materialCharges,
    submission.labourCharges,
    submission.otherCharges,
  ]
  if (amounts.some((amount) => !Number.isFinite(amount) || amount < 0)) {
    throw new Error('Quotation line items must be valid non-negative amounts.')
  }
  const revisedTotal = submission.revisedServiceAmount
    + submission.additionalServiceCharges
    + submission.materialCharges
    + submission.labourCharges
    + submission.otherCharges
  if (revisedTotal <= booking.originalQuote) {
    throw new Error('A revised quotation must be higher than the original. If no additional work is required, complete the inspection without a revised quote.')
  }
  const quote: QuoteRevision = {
    ...submission,
    id: makeId('quote'),
    bookingId,
    customerId: booking.customerId,
    revision: current.quotes.filter((item) => item.bookingId === bookingId).length + 1,
    originalQuote: booking.originalQuote,
    revisedTotal,
    additionalAmount: revisedTotal - booking.originalQuote,
    status: 'Pending customer approval',
    submittedAt: new Date().toISOString(),
  }
  const updated = {
    ...current,
    quotes: [quote, ...current.quotes],
    bookings: current.bookings.map((item) => item.id === bookingId
      ? { ...item, status: 'Quote approval pending' as const, inspectionStatus: 'Completed' as const, inspectionCompletedAt: new Date().toISOString(), latestQuoteId: quote.id }
      : item),
  }
  return addActivity(updated, `Revised quote ${quote.id} sent to the customer for ${bookingId}.`, bookingId, 'quote')
}

export function decideQuote(current: ProviderPortalSnapshot, quoteId: string, decision: 'Approved' | 'Declined') {
  const quote = current.quotes.find((item) => item.id === quoteId)
  if (!quote) throw new Error('That quotation could not be found.')
  if (quote.status !== 'Pending customer approval') throw new Error('This quotation has already received a customer decision.')
  const updated = {
    ...current,
    quotes: current.quotes.map((item) => item.id === quoteId
      ? { ...item, status: decision, decisionAt: new Date().toISOString() }
      : item),
    bookings: current.bookings.map((item) => item.id === quote.bookingId
      ? decision === 'Approved'
        ? { ...item, status: 'Approved' as const, approvedAmount: quote.revisedTotal, originalScopeConfirmed: false }
        : { ...item, status: 'Quote declined' as const, approvedAmount: undefined, originalScopeConfirmed: false }
      : item),
  }
  return addActivity(
    updated,
    `Customer ${decision.toLowerCase()} revised quote ${quote.id} for ${quote.bookingId}.`,
    quote.bookingId,
    'quote',
  )
}

export function proceedWithOriginalScope(current: ProviderPortalSnapshot, bookingId: string) {
  const booking = getBooking(current, bookingId)
  const latestQuote = current.quotes.find((quote) => quote.id === booking.latestQuoteId)
  if (booking.status !== 'Quote declined' || latestQuote?.status !== 'Declined') {
    throw new Error('The original scope can only be confirmed after a revised quote is declined.')
  }
  const updated = {
    ...current,
    bookings: current.bookings.map((item) => item.id === bookingId
      ? { ...item, status: 'Approved' as const, approvedAmount: item.originalQuote, originalScopeConfirmed: true }
      : item),
  }
  return addActivity(updated, `Original scope confirmed for ${bookingId}; declined additional work remains excluded.`, bookingId)
}

export function startService(current: ProviderPortalSnapshot, bookingId: string) {
  const booking = getBooking(current, bookingId)
  const latestQuote = current.quotes.find((quote) => quote.id === booking.latestQuoteId)
  const canStart = booking.status === 'Approved'
    || (booking.status === 'Accepted' && booking.inspectionStatus === 'Completed' && !latestQuote)
  if (!canStart) throw new Error('The service cannot start until inspection is complete and any revised quote is approved.')
  const updated = {
    ...current,
    bookings: current.bookings.map((item) => item.id === bookingId
      ? { ...item, status: 'In progress' as const }
      : item),
  }
  return addActivity(updated, `Service started for ${bookingId}.`, bookingId)
}

export function completeService(current: ProviderPortalSnapshot, bookingId: string) {
  const booking = getBooking(current, bookingId)
  if (booking.status !== 'In progress') throw new Error('Only an in-progress service can be completed.')
  const amount = booking.approvedAmount ?? booking.originalQuote
  const updated = {
    ...current,
    bookings: current.bookings.map((item) => item.id === bookingId
      ? { ...item, status: 'Completed' as const }
      : item),
    transactions: [
      {
        id: makeId('TX'),
        bookingId,
        customer: booking.customerName,
        service: booking.subService,
        originalAmount: booking.originalQuote,
        approvedAmount: amount,
        commission: Math.round(amount * 0.1),
        netAmount: amount - Math.round(amount * 0.1),
        paidAt: null,
        status: 'Pending' as const,
      },
      ...current.transactions,
    ],
  }
  return addActivity(updated, `Service ${bookingId} marked complete; payment confirmation is still pending.`, bookingId, 'payment')
}

export function markNotificationRead(current: ProviderPortalSnapshot, notificationId: string) {
  return {
    ...current,
    notifications: current.notifications.map((item) => item.id === notificationId ? { ...item, read: true } : item),
  }
}

export function markAllNotificationsRead(current: ProviderPortalSnapshot) {
  return { ...current, notifications: current.notifications.map((item) => ({ ...item, read: true })) }
}

export function updateService(current: ProviderPortalSnapshot, service: ProviderService) {
  if (!service.name.trim() || !service.description.trim()) throw new Error('A service name and description are required.')
  if (!Number.isFinite(service.basePrice) || service.basePrice < 0 || !Number.isFinite(service.minimumBooking) || service.minimumBooking < 0) {
    throw new Error('Service prices must be valid non-negative amounts.')
  }
  if (!Number.isFinite(service.durationHours) || service.durationHours <= 0) {
    throw new Error('Estimated service duration must be greater than zero.')
  }
  const exists = current.services.some((item) => item.id === service.id)
  return {
    ...current,
    services: exists
      ? current.services.map((item) => item.id === service.id ? service : item)
      : [...current.services, { ...service, id: makeId('svc') }],
  }
}

export function updateReviewResponse(current: ProviderPortalSnapshot, reviewId: string, response: string) {
  if (!response.trim()) throw new Error('Write a response before saving.')
  return {
    ...current,
    reviews: current.reviews.map((item) => item.id === reviewId ? { ...item, response: response.trim() } : item),
  }
}

