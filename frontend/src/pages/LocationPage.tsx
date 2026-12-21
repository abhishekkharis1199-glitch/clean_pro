import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { reverseGeocodeLocation, searchLocations } from '../locationUtils'

export default function LocationPage() {
  const navigate = useNavigate()
  const [manualLocation, setManualLocation] = useState(
    () => localStorage.getItem('cleanpro_location') || '',
  )
  const [isLocating, setIsLocating] = useState(false)
  const [error, setError] = useState('')

  function applyLocation(location: string) {
    const cleanLocation = location.trim()
    if (!cleanLocation) return

    localStorage.setItem('cleanpro_location', cleanLocation)
    window.dispatchEvent(new CustomEvent('cleanpro-location-changed', { detail: cleanLocation }))
    navigate(`/home?location=${encodeURIComponent(cleanLocation)}`)
  }

  function useCurrentLocation() {
    if (!navigator.geolocation) {
      setError('Location services are not supported by this browser.')
      return
    }

    setError('')
    setIsLocating(true)
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const result = await reverseGeocodeLocation(
            position.coords.latitude,
            position.coords.longitude,
          )
          applyLocation(result.label)
        } catch {
          setError('We could not determine your location name. Please enter it manually.')
          setIsLocating(false)
        }
      },
      (geolocationError) => {
        setIsLocating(false)
        if (geolocationError.code === geolocationError.PERMISSION_DENIED) {
          setError('Location permission was denied. Enable it in your browser or enter a location.')
        } else {
          setError('We could not access your current location. Please try again.')
        }
      },
      { enableHighAccuracy: true, timeout: 12_000, maximumAge: 300_000 },
    )
  }

  async function handleManualSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const query = manualLocation.trim()
    if (!query) return

    try {
      const results = await searchLocations(query)
      if (results.length > 0) applyLocation(results[0].label)
      else setError('No matching location found.')
    } catch {
      setError('Location search is unavailable. Try again.')
    }
  }

  function closeLocationModal() {
    navigate('/home')
  }

  return (
    <div
      className="location-modal-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) closeLocationModal()
      }}
    >
      <section className="location-modal" role="dialog" aria-modal="true" aria-labelledby="location-modal-title">
        <button
          className="location-modal-close"
          type="button"
          aria-label="Close location selection"
          onClick={closeLocationModal}
        >
          x
        </button>
        <div className="location-modal-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24">
            <path d="M12 21s6-5.2 6-12A6 6 0 1 0 6 9c0 6.8 6 12 6 12Z" fill="none" stroke="currentColor" strokeWidth="1.8" />
            <circle cx="12" cy="9" r="2.2" fill="none" stroke="currentColor" strokeWidth="1.8" />
          </svg>
        </div>
        <span className="location-modal-kicker">YOUR LOCATION</span>
        <h2 id="location-modal-title">Where should we look?</h2>
        <p>Use your current location or enter a city, area or postal code to find available services nearby.</p>

        <button
          className="location-current-button"
          type="button"
          onClick={useCurrentLocation}
          disabled={isLocating}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="12" cy="12" r="7" fill="none" stroke="currentColor" strokeWidth="1.8" />
            <circle cx="12" cy="12" r="2" fill="currentColor" />
            <path d="M12 2v3M12 19v3M2 12h3M19 12h3" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" />
          </svg>
          {isLocating ? 'Finding your location...' : 'Use current location'}
        </button>
        {error && <span className="location-modal-error" role="alert">{error}</span>}

        <div className="location-modal-divider">or enter manually</div>
        <form className="location-modal-form" onSubmit={handleManualSubmit}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" strokeWidth="1.8" />
            <path d="m15.5 15.5 5 5" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" />
          </svg>
          <input
            type="search"
            aria-label="City or area"
            value={manualLocation}
            onChange={(event) => setManualLocation(event.target.value)}
            placeholder="Enter city, area or postal code"
            required
            autoFocus
          />
          <button type="submit">Apply</button>
        </form>
      </section>
    </div>
  )
}
