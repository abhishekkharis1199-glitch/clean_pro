const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000/api'

export type CustomerProfile = {
  id: string
  firstName: string
  lastName: string
  email: string
  phone: string | null
  role: 'customer'
}

export type CustomerAddress = {
  id: string
  label: string
  addressLine: string
  addressLineTwo: string | null
  city: string
  state: string | null
  postalCode: string | null
  country: string
  isDefault: boolean
}

export type CustomerPaymentMethod = {
  id: string
  cardBrand: string
  cardholderName: string
  lastFour: string
  expiryMonth: number
  expiryYear: number
  isDefault: boolean
}

export type CustomerDashboard = {
  summary: { rewardPoints: number; completedServices: number; savedProviders: number }
  upcomingBooking: {
    id: string
    bookingNumber: string
    scheduledStart: string
    jobStatus: 'scheduled' | 'on_the_way' | 'arrived' | 'in_progress' | 'completed' | 'cancelled'
    bookingStatus: 'requested' | 'accepted' | 'declined' | 'cancelled' | 'expired'
    grossAmount: number
    serviceAddress: string
    serviceName: string
    serviceSlug: string
    provider: { id: string; name: string; location: string | null; image: string | null; rating: number }
  } | null
  repeatServices: { id: string; title: string; serviceSlug: string; description: string }[]
  recommendedServices: { name: string; slug: string; description: string; image: string | null; alt: string | null; startingPrice: number }[]
  favoriteProviders: { id: string; name: string; specialty: string; location: string | null; image: string | null; rating: number; jobs: number }[]
  recentServices: { id: string; service: string; serviceSlug: string; date: string; provider: string; amount: number; status: string }[]
  notifications: { id: string; title: string; message: string; type: string; isRead: boolean; createdAt: string }[]
}

function accessToken() {
  return localStorage.getItem('cleanpro_access_token') || ''
}

async function customerRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  async function sendRequest(token: string) {
    return fetch(`${API_URL}/customer${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
        ...options.headers,
      },
    })
  }

  let response = await sendRequest(accessToken())
  if (response.status === 401) {
    const refreshToken = localStorage.getItem('cleanpro_refresh_token')
    if (refreshToken) {
      const refreshResponse = await fetch(`${API_URL}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken }),
      })
      if (refreshResponse.ok) {
        const refreshed = await refreshResponse.json()
        localStorage.setItem('cleanpro_access_token', refreshed.accessToken)
        localStorage.setItem('cleanpro_refresh_token', refreshed.refreshToken)
        response = await sendRequest(refreshed.accessToken)
      }
    }
  }

  const data = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(data.message || 'The request failed')
  return data as T
}

export function fetchCustomerProfile() {
  return customerRequest<{ profile: CustomerProfile; addresses: CustomerAddress[]; paymentMethods: CustomerPaymentMethod[] }>('/profile')
}

export function updateCustomerProfile(profile: { firstName: string; lastName: string; email: string; phone: string }) {
  return customerRequest<{ profile: CustomerProfile }>('/profile', {
    method: 'PUT',
    body: JSON.stringify(profile),
  })
}

export function createCustomerAddress(address: Omit<CustomerAddress, 'id'>) {
  return customerRequest<{ address: CustomerAddress }>('/addresses', {
    method: 'POST',
    body: JSON.stringify({
      label: address.label,
      addressLine: address.addressLine,
      addressLineTwo: address.addressLineTwo || undefined,
      city: address.city,
      state: address.state || undefined,
      postalCode: address.postalCode || undefined,
      country: address.country,
      isDefault: address.isDefault,
    }),
  })
}

export function updateCustomerAddress(address: CustomerAddress) {
  return customerRequest<{ address: CustomerAddress }>(`/addresses/${address.id}`, {
    method: 'PUT',
    body: JSON.stringify({
      label: address.label,
      addressLine: address.addressLine,
      addressLineTwo: address.addressLineTwo || undefined,
      city: address.city,
      state: address.state || undefined,
      postalCode: address.postalCode || undefined,
      country: address.country,
      isDefault: address.isDefault,
    }),
  })
}

export function deleteCustomerAddress(addressId: string) {
  return customerRequest<{ message: string }>(`/addresses/${addressId}`, { method: 'DELETE' })
}

export function createCustomerPaymentMethod(payment: Omit<CustomerPaymentMethod, 'id'>) {
  return customerRequest<{ paymentMethod: CustomerPaymentMethod }>('/payment-methods', {
    method: 'POST',
    body: JSON.stringify({
      cardBrand: payment.cardBrand,
      cardholderName: payment.cardholderName,
      lastFour: payment.lastFour,
      expiryMonth: payment.expiryMonth,
      expiryYear: payment.expiryYear,
      isDefault: payment.isDefault,
    }),
  })
}

export function deleteCustomerPaymentMethod(paymentMethodId: string) {
  return customerRequest<{ message: string }>(`/payment-methods/${paymentMethodId}`, { method: 'DELETE' })
}

export function setDefaultCustomerPaymentMethod(paymentMethodId: string) {
  return customerRequest<{ message: string }>(`/payment-methods/${paymentMethodId}/default`, { method: 'PATCH' })
}

export function fetchCustomerDashboard() {
  return customerRequest<CustomerDashboard>('/dashboard')
}

export function toggleCustomerSavedProvider(providerProfileId: string) {
  return customerRequest<{ saved: boolean }>(`/saved-providers/${providerProfileId}`, { method: 'POST' })
}

export function toggleCustomerSavedProviderByName(providerName: string) {
  return customerRequest<{ saved: boolean }>(`/saved-providers/by-name/${encodeURIComponent(providerName)}`, { method: 'POST' })
}

export function rescheduleCustomerBooking(bookingId: string, scheduledStart: string) {
  return customerRequest<{ booking: { id: string; scheduled_start: string } }>(`/bookings/${bookingId}/reschedule`, {
    method: 'PATCH',
    body: JSON.stringify({ scheduledStart }),
  })
}

export function cancelCustomerBooking(bookingId: string) {
  return customerRequest<{ booking: { id: string; job_status: string } }>(`/bookings/${bookingId}/cancel`, { method: 'PATCH' })
}

export function trackCustomerBooking(bookingId: string) {
  return customerRequest<{ booking: { id: string; job_status: string } }>(`/bookings/${bookingId}/track`, { method: 'PATCH' })
}

export function markCustomerNotificationsRead() {
  return customerRequest<{ message: string }>('/notifications/read', { method: 'PATCH' })
}

export function fetchFavoriteCleaningPackages() {
  return customerRequest<{ packageIds: string[] }>('/favorite-cleaning-packages')
}

export function toggleFavoriteCleaningPackage(packageId: string) {
  return customerRequest<{ saved: boolean }>(`/favorite-cleaning-packages/${packageId}`, {
    method: 'POST',
  })
}

export type CleaningCartPackage = {
  id: string
  name: string
  description: string
  image: string
  categoryName: string
  categorySlug: string
}

export type CleaningCartItem = {
  id: string
  quantity: number
  variantId: string
  providerProfileId?: string
  propertySize: string
  price: number
  originalPrice: number | null
  durationMinutes: number | null
  package: CleaningCartPackage
  propertyType?: string
  occupancyStatus?: string
  furnishingStatus?: string
  preferredStartAt?: string
  customerRequirements?: string
}

export function fetchCleaningCart() {
  return customerRequest<{ items: CleaningCartItem[] }>('/cleaning-cart')
}

export function addCleaningCartItem(variantId: string, quantity = 1) {
  return customerRequest<{ items: CleaningCartItem[] }>('/cleaning-cart/items', {
    method: 'POST',
    body: JSON.stringify({ variantId, quantity }),
  })
}

export function addProviderCleaningCartItem(payload: {
  providerProfileId: string
  categorySlug: string
  propertySize: string
  squareFeet: number
  calculatedPrice: number
  duties: string[]
  propertyType?: 'Apartment' | 'Villa'
  occupancyStatus?: 'Occupied' | 'Empty'
  furnishingStatus?: 'Furnished' | 'Not furnished'
  preferredStartAt?: string
  customerRequirements?: string
  quantity?: number
}) {
  return customerRequest<{ items: CleaningCartItem[] }>('/cleaning-cart/provider-items', {
    method: 'POST',
    body: JSON.stringify({ ...payload, quantity: payload.quantity || 1 }),
  })
}

export function updateCleaningCartItem(itemId: string, quantity: number) {
  return customerRequest<{ items: CleaningCartItem[] }>(`/cleaning-cart/items/${itemId}`, {
    method: 'PATCH',
    body: JSON.stringify({ quantity }),
  })
}

export function deleteCleaningCartItem(itemId: string) {
  return customerRequest<{ items: CleaningCartItem[] }>(`/cleaning-cart/items/${itemId}`, {
    method: 'DELETE',
  })
}

export type CleaningQuote = {
  id: string
  status: 'pending' | 'quoted' | 'approved' | 'declined' | 'expired'
  quotedAmount: number | null
  quoteNote: string | null
  validUntil: string | null
  quotedAt: string | null
  bookingId: string
  bookingNumber: string
  scheduledStart: string
  scheduledEnd: string
  propertySize: string
  serviceAddress: string
  providerName: string
  providerImage: string | null
}

export function submitCleaningQuoteRequests(payload: {
  addressId: string
  scheduledStart: string
  customerNote?: string
}) {
  return customerRequest<{ message: string; bookings: Array<{ id: string; booking_number: string }> }>(
    '/cleaning-quotes/request',
    { method: 'POST', body: JSON.stringify(payload) },
  )
}

export function fetchCleaningQuotes() {
  return customerRequest<{ quotes: CleaningQuote[] }>('/cleaning-quotes')
}

export function approveCleaningQuote(quoteId: string) {
  return customerRequest<{ message: string }>(`/cleaning-quotes/${quoteId}/approve`, { method: 'POST' })
}
