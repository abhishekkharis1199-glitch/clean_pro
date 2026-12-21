export type LocationSearchResult = {
  label: string
  detail: string
}

function addressLabel(address: Record<string, string>) {
  const area = address.neighbourhood
    || address.suburb
    || address.quarter
    || address.city_district
    || address.village
    || address.town
    || address.hamlet
  const city = address.city || address.town || address.village || address.municipality || address.county || ''
  const postcode = address.postcode || ''

  const primary = [area, city].filter((value, index, values) => value && values.indexOf(value) === index).join(', ')
  return {
    label: postcode ? `${primary || city || 'Current location'} - ${postcode}` : primary || city || 'Current location',
    detail: [area, city, address.state, address.country].filter((value, index, values) => value && values.indexOf(value) === index).join(', '),
  }
}

export async function reverseGeocodeLocation(latitude: number, longitude: number): Promise<LocationSearchResult> {
  const response = await fetch(
    `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${latitude}&lon=${longitude}&addressdetails=1&zoom=18`,
  )
  if (!response.ok) throw new Error('Could not identify this location')

  const data = await response.json()
  const address = (data.address || {}) as Record<string, string>
  return addressLabel(address)
}

export async function searchLocations(query: string): Promise<LocationSearchResult[]> {
  const response = await fetch(
    `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=6&countrycodes=in&q=${encodeURIComponent(query)}`,
  )
  if (!response.ok) throw new Error('Location search failed')

  const data = await response.json() as Array<{ address?: Record<string, string>; display_name?: string }>
  return data.map((item) => {
    const address = item.address || {}
    const formatted = addressLabel(address)
    return {
      label: formatted.label,
      detail: formatted.detail || item.display_name || '',
    }
  })
}
