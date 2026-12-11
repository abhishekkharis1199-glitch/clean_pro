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
