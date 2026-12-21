import type { HomeService } from '../data/serviceCatalog'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000/api'

export type CatalogService = HomeService

export async function fetchCatalogServices(location?: string): Promise<CatalogService[]> {
  const params = location ? `?location=${encodeURIComponent(location)}` : ''
  const response = await fetch(`${API_URL}/catalog/services${params}`)
  if (!response.ok) throw new Error('Unable to load services')
  const data = await response.json()
  return (data.services || []).map((service: any) => ({
    name: service.name,
    value: service.value,
    image: service.image,
    alt: service.alt,
    description: service.description,
    rate: service.rate || 'Ask for price',
    providers: [],
    offeredServices: [],
  }))
}

export type CatalogProvider = {
  id: string
  name: string
  specialty: string
  location: string | null
  image: string | null
  rating: number
  reviews: number
  completedJobs: number
  cleaning1BhkPrice: number | null
  cleaning2BhkPrice: number | null
  cleaning3BhkPrice: number | null
  cleaningSqftPrice: number | null
  cleaningDuties: string[]
  cleaning1BhkSqft: number
  cleaning1BhkExtraPerSqft: number
  cleaning2BhkSqft: number
  cleaning2BhkExtraPerSqft: number
  cleaning3BhkSqft: number
  cleaning3BhkExtraPerSqft: number
  cleaning1BhkCalculatedPrice: number | null
  cleaning2BhkCalculatedPrice: number | null
  cleaning3BhkCalculatedPrice: number | null
  cleaning4BhkCalculatedPrice: number | null
  isAcceptingBookings: boolean
  workStartTime: string
  workEndTime: string
  workingDays: number[]
}

export async function fetchCatalogProviders(serviceSlug: string, sqft = 0): Promise<CatalogProvider[]> {
  const params = new URLSearchParams({ service: serviceSlug })
  if (sqft > 0) params.set('sqft', String(sqft))
  const response = await fetch(`${API_URL}/catalog/providers?${params.toString()}`)
  if (!response.ok) throw new Error('Unable to load providers')
  const data = await response.json()
  return data.providers || []
}

export type CleaningCategory = {
  id: string
  name: string
  slug: string
  description: string
  image: string
}

export type CleaningVariant = {
  id: string
  propertySize: string
  propertySort: number
  price: number
  originalPrice: number | null
  durationMinutes: number | null
}

export type CleaningPackage = {
  id: string
  categoryId: string
  name: string
  description: string
  image: string
  durationMinutes: number | null
  rating: number
  reviewCount: number
  inclusions: string[]
  variants: CleaningVariant[]
}

export async function fetchCleaningPackages() {
  const response = await fetch(`${API_URL}/catalog/cleaning-packages`)
  if (!response.ok) throw new Error('Unable to load cleaning packages')
  return await response.json() as { categories: CleaningCategory[]; packages: CleaningPackage[] }
}
