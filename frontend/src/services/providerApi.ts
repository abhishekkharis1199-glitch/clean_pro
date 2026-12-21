const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000/api'

export type ProviderService = {
  serviceCatalogId: string
  name: string
  slug: string
  isActive: boolean
  startingPrice: number
  quoteRequired: boolean
  cleaning1BhkPrice: number
  cleaning2BhkPrice: number
  cleaning3BhkPrice: number
  cleaningSqftPrice: number
  cleaningDuties: string[]
  cleaning1BhkSqft: number
  cleaning1BhkExtraPerSqft: number
  cleaning2BhkSqft: number
  cleaning2BhkExtraPerSqft: number
  cleaning3BhkSqft: number
  cleaning3BhkExtraPerSqft: number
}

export type ProviderDashboard = {
  profile: Record<string, unknown>
  requestCount: number
  upcomingJobs: Array<Record<string, unknown>>
  earnings: { gross: number; completedJobs: number }
  reviews: { average: number; total: number }
}

export type ProviderRequest = {
  id: string
  bookingNumber: string
  serviceName: string
  scheduleStart: string
  scheduleEnd: string
  propertySize: string
  customerNote: string
  grossAmount: number
  estimatedPayout: number
}

export type ProviderJob = {
  id: string
  bookingNumber: string
  serviceName: string
  scheduleStart: string
  scheduleEnd: string
  grossAmount: number
  bookingStatus: string
  jobStatus: string
}

export type ProviderAvailability = {
  isAcceptingBookings: boolean
  workStartTime: string | null
  workEndTime: string | null
  timezone: string
  baseLocation: string
  serviceRadiusKm: number
  workingDays: number[]
}

export type ProviderProfile = {
  id: string
  business_name: string
  contact_person_name: string | null
  business_description: string | null
  base_location: string | null
  review_status: string
}

function accessToken() {
  return localStorage.getItem('cleanpro_access_token') || ''
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${accessToken()}`,
      ...(options.headers || {}),
    },
  })
  const data = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(data.message || 'The request failed')
  return data as T
}

export function fetchProviderServices() {
  return request<{ services: ProviderService[] }>('/provider/services')
}

export function updateProviderServices(services: ProviderService[]) {
  return request<{ message: string }>('/provider/services', {
    method: 'PUT',
    body: JSON.stringify({ services }),
  })
}

export const fetchProviderDashboard = () => request<{ profile: ProviderDashboard['profile']; requestCount: number; upcomingJobs: ProviderDashboard['upcomingJobs']; earnings: ProviderDashboard['earnings']; reviews: ProviderDashboard['reviews'] }>('/provider/dashboard')
export const fetchProviderRequests = () => request<{ requests: ProviderRequest[] }>('/provider/requests')
export const acceptProviderRequest = (bookingId: string) => request<{ message: string }>(`/provider/requests/${bookingId}/accept`, { method: 'POST' })
export const declineProviderRequest = (bookingId: string) => request<{ message: string }>(`/provider/requests/${bookingId}/decline`, { method: 'POST' })
export const fetchProviderJobs = (status = '') => request<{ jobs: ProviderJob[] }>(`/provider/jobs${status ? `?status=${status}` : ''}`)
export const updateProviderJobStatus = (bookingId: string, status: string, note?: string) => request<{ message: string }>(`/provider/jobs/${bookingId}/status`, { method: 'PATCH', body: JSON.stringify({ status, note }) })
export const fetchProviderAvailability = () => request<{ availability: ProviderAvailability }>('/provider/availability')
export const updateProviderAvailability = (availability: ProviderAvailability) => request<{ message: string }>('/provider/availability', { method: 'PUT', body: JSON.stringify(availability) })
export const fetchProviderEarnings = (period = 'month') => request<{ period: string; gross: number; payout: number; completedJobs: number; pendingRequests: number }>(`/provider/earnings?period=${period}`)
export const fetchProviderPayout = () => request<{ account: Record<string, unknown> | null; transactions: Array<Record<string, unknown>> }>('/provider/payouts')
export const updateProviderPayout = (accountType: 'bank' | 'upi', accountMask: string, encryptedAccountDetails: string) => request<{ message: string }>('/provider/payout-account', { method: 'PUT', body: JSON.stringify({ accountType, accountMask, encryptedAccountDetails, isDefault: true }) })
export const fetchProviderReviews = () => request<{ summary: { average: number; total: number; five_star: number }; reviews: Array<Record<string, unknown>> }>('/provider/reviews')
export const fetchProviderProfile = () => request<{ profile: ProviderProfile }>('/provider/profile')
export const updateProviderProfile = (profile: { contactPersonName: string; businessName: string; businessDescription?: string; baseLocation?: string }) => request<{ message: string }>('/provider/profile', { method: 'PUT', body: JSON.stringify(profile) })
export const fetchProviderNotifications = () => request<{ notifications: Array<Record<string, unknown>> }>('/provider/notifications')
export const markProviderNotificationRead = (notificationId: string) => request<{ message: string }>(`/provider/notifications/${notificationId}/read`, { method: 'PATCH' })
export const createProviderSupportTicket = (ticket: { category: 'Booking issue' | 'Payment / payout' | 'Verification' | 'Account issue'; subject: string; description: string }) => request<{ message: string }>('/provider/support-tickets', { method: 'POST', body: JSON.stringify(ticket) })
export const sendProviderQuote = (bookingId: string, quote: { amount: number; note: string; validUntil?: string; scheduledStart?: string; scheduledEnd?: string }) => request<{ message: string }>(`/provider/requests/${bookingId}/quote`, { method: 'POST', body: JSON.stringify(quote) })
