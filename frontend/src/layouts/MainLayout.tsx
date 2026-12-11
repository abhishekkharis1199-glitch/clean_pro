import { useEffect, useState, type FormEvent } from 'react'
import { Link, Outlet, useLocation, useNavigate, useSearchParams } from 'react-router-dom'

export default function MainLayout() {
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const [isLocationSearchOpen, setIsLocationSearchOpen] = useState(false)
  const [searchParams] = useSearchParams()
  const [location, setLocation] = useState(() =>
    searchParams.get('location') ||
    localStorage.getItem('cleanpro_location') ||
    'Bengaluru'
  )
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const isLandingPage = pathname === '/' || pathname === '/home'
  const [activeSection, setActiveSection] = useState('')
  const [locationStatus, setLocationStatus] = useState<'idle' | 'detecting' | 'error'>('idle')
  const [locationModalOpen, setLocationModalOpen] = useState(() => {
    const savedLocation = localStorage.getItem('cleanpro_location')
    const currentPath = window.location.pathname
    return currentPath === '/location' || ((currentPath === '/' || currentPath === '/home') && !savedLocation)
  })
  const [locationQuery, setLocationQuery] = useState('')
  const [locationSuggestions, setLocationSuggestions] = useState<Array<{ label: string; pin: string }>>([])

  async function handleLocationSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const query = (locationQuery || location).trim()
    if (!query) return

    setLocationStatus('detecting')
    try {
      const response = await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&q=${encodeURIComponent(query)}&countrycodes=in&addressdetails=1&limit=5`)
      const results = await response.json()
      if (!results.length) {
        setLocationStatus('error')
        return
      }
      const address = results[0]?.address || {}
      const area = address.suburb || address.neighbourhood || address.city_district
      const city = address.city || address.town || address.village || address.county
      const state = address.state
      const pin = address.postcode
      const resolved = [area, city, state].filter((part, index, parts) => part && parts.indexOf(part) === index).join(', ')
      saveLocation(pin ? `${resolved || query} — ${pin}` : resolved || query)
    } catch {
      setLocationStatus('error')
    }
  }

  useEffect(() => {
    if (!isLandingPage) {
      setActiveSection('')
      return
    }

    const sectionIds = ['services', 'how-it-works', 'about-us']
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0]
        if (visible) setActiveSection(visible.target.id)
      },
      { rootMargin: '-20% 0px -55% 0px', threshold: [0.05, 0.25, 0.5] },
    )

    sectionIds.forEach((id) => {
      const section = document.getElementById(id)
      if (section) observer.observe(section)
    })

    return () => observer.disconnect()
  }, [isLandingPage, pathname])

  useEffect(() => {
    const initialSection = window.location.hash.slice(1)
    if (['services', 'how-it-works', 'about-us'].includes(initialSection)) {
      setActiveSection(initialSection)
      window.setTimeout(() => {
        document.getElementById(initialSection)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      }, 120)
    }
  }, [])

  function handleSectionNavigation(sectionId: string) {
    setIsMenuOpen(false)
    setActiveSection(sectionId)

    if (!isLandingPage) {
      navigate(`/home#${sectionId}`)
      window.setTimeout(() => {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      }, 150)
      return
    }

    window.history.replaceState(null, '', `/home#${sectionId}`)
    document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const isAuthPage = pathname === '/login' || pathname === '/register' || pathname === '/forgot-password' || pathname === '/reset-password'

  function saveLocation(nextLocation: string) {
    const cleanLocation = nextLocation.trim()
    if (!cleanLocation) return
    setLocation(cleanLocation)
    localStorage.setItem('cleanpro_location', cleanLocation)
    window.dispatchEvent(new CustomEvent('cleanpro-location-changed', { detail: cleanLocation }))
    setLocationModalOpen(false)
    setIsLocationSearchOpen(false)
    setLocationStatus('idle')
    if (window.location.pathname === '/location') {
      navigate('/home', { replace: true })
    }
  }

  async function useCurrentLocation() {
    if (!navigator.geolocation) {
      setLocationStatus('error')
      return
    }

    setLocationStatus('detecting')
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        try {
          const response = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${coords.latitude}&lon=${coords.longitude}`)
          const data = await response.json()
          const detected = data.address?.city || data.address?.town || data.address?.village || data.address?.county
          const area = data.address?.suburb || data.address?.neighbourhood
          saveLocation(area && detected ? `${area}, ${detected}` : detected || 'My Current Location')
        } catch {
          saveLocation('My Current Location')
        }
      },
      () => setLocationStatus('error'),
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 300000 },
    )
  }

  useEffect(() => {
    const query = locationQuery.trim()
    if (query.length < 2) {
      setLocationSuggestions([])
      return
    }

    const timeout = window.setTimeout(async () => {
      try {
        const response = await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&q=${encodeURIComponent(query)}&countrycodes=in&addressdetails=1&limit=5`)
        const results = await response.json()
        const suggestions = results.map((result: { display_name: string; address?: Record<string, string> }) => {
          const address = result.address || {}
          const area = address.suburb || address.neighbourhood || address.city_district
          const city = address.city || address.town || address.village || address.county
          const pin = address.postcode || ''
          const labelParts = [area, city, address.state].filter((part, index, parts) => part && parts.indexOf(part) === index)
          return { label: labelParts.join(', ') || result.display_name, pin }
        })
        setLocationSuggestions(suggestions.filter((item: { label: string }) => item.label))
      } catch {
        setLocationSuggestions([])
      }
    }, 350)

    return () => window.clearTimeout(timeout)
  }, [locationQuery])

  return (
    <div className="app-shell landing-app-shell">
      {locationModalOpen && (
        <div className="location-modal-backdrop" role="presentation">
          <section className="location-modal" role="dialog" aria-modal="true" aria-labelledby="location-modal-title">
            <button className="location-modal-close" type="button" aria-label="Close location selection" onClick={() => setLocationModalOpen(false)}>×</button>
            <span className="location-modal-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24"><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" fill="none" stroke="currentColor" strokeWidth="1.8"/><circle cx="12" cy="10" r="2.5" fill="none" stroke="currentColor" strokeWidth="1.8"/></svg>
            </span>
            <span className="location-modal-kicker">YOUR LOCATION</span>
            <h2 id="location-modal-title">Where should we find services?</h2>
            <p>Set your location to discover nearby professionals and available services.</p>
            <button className="location-current-button" type="button" onClick={useCurrentLocation} disabled={locationStatus === 'detecting'}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" strokeWidth="1.8"/><circle cx="12" cy="12" r="7" fill="none" stroke="currentColor" strokeWidth="1.8"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3" fill="none" stroke="currentColor" strokeWidth="1.8"/></svg>
              {locationStatus === 'detecting' ? 'Detecting location...' : 'Use current location'}
            </button>
            {locationStatus === 'error' && <span className="location-modal-error">No matching location found. Try a city, area, or 6-digit PIN code.</span>}
            <div className="location-modal-divider"><span>or search manually</span></div>
            <form className="location-modal-form" onSubmit={handleLocationSearch}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.8" fill="none" stroke="currentColor" strokeWidth="2"/><path d="m16 16 4.5 4.5" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="2"/></svg>
              <input type="search" required inputMode="text" value={locationQuery} onChange={(event) => setLocationQuery(event.target.value)} placeholder="City, area or PIN code" aria-label="Search city, area or PIN code" />
              <button type="submit">Continue</button>
              {locationSuggestions.length > 0 && (
                <div className="location-suggestions" role="listbox">
                  {locationSuggestions.map((suggestion, index) => (
                    <button
                      type="button"
                      role="option"
                      key={`${suggestion.label}-${index}`}
                      onClick={() => {
                        setLocationQuery(suggestion.label)
                        saveLocation(suggestion.pin ? `${suggestion.label} — ${suggestion.pin}` : suggestion.label)
                      }}
                    >
                      <span>{suggestion.label}</span>
                      {suggestion.pin && <small>{suggestion.pin}</small>}
                    </button>
                  ))}
                </div>
              )}
            </form>
          </section>
        </div>
      )}

      <header className="site-header landing-site-header">
        <Link className="brand" to="/home" aria-label="CleanHome home">
          <svg className="brand-mark" viewBox="0 0 32 32" aria-hidden="true">
            <path d="M3 15 16 4l13 11M7 13v14h18V13M13 27v-9h6v9M11 14l5-4 5 4" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" />
          </svg>
          <span>CleanHome</span>
        </Link>

        <button
          className="menu-toggle"
          type="button"
          aria-label={isMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={isMenuOpen}
          aria-controls="primary-navigation"
          onClick={() => setIsMenuOpen((open) => !open)}
        >
          <span />
          <span />
          <span />
        </button>

        <nav
          className={`main-nav${isMenuOpen ? ' is-open' : ''}`}
          id="primary-navigation"
          aria-label="Main navigation"
        >
          <button className={activeSection === 'services' ? 'is-active' : ''} type="button" aria-current={activeSection === 'services' ? 'location' : undefined} onClick={() => handleSectionNavigation('services')}>Services</button>
          <button className={activeSection === 'about-us' ? 'is-active' : ''} type="button" aria-current={activeSection === 'about-us' ? 'location' : undefined} onClick={() => handleSectionNavigation('about-us')}>About Us</button>
          <button className={activeSection === 'how-it-works' ? 'is-active' : ''} type="button" aria-current={activeSection === 'how-it-works' ? 'location' : undefined} onClick={() => handleSectionNavigation('how-it-works')}>What We Do</button>
        </nav>

        <div className="header-actions">
          <button
            className="landing-search-link"
            type="button"
            aria-label={isLocationSearchOpen ? 'Close location search' : 'Search by location'}
            aria-expanded={isLocationSearchOpen}
            aria-controls="header-location-search"
            onClick={() => setIsLocationSearchOpen((open) => !open)}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="10.8" cy="10.8" r="6.8" fill="none" stroke="currentColor" strokeWidth="2" />
              <path d="m16 16 4.5 4.5" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="2" />
            </svg>
          </button>
          <button
            className="header-location-trigger"
            type="button"
            aria-label={`Change location, currently ${location}`}
            aria-expanded={isLocationSearchOpen}
            aria-controls="header-location-search"
            onClick={() => setIsLocationSearchOpen((open) => !open)}
            title={location}
          >
            <span>{location || 'Choose location'}</span>
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <path d="m4 6 4 4 4-4" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
            </svg>
          </button>
          {isLocationSearchOpen && (
            <form
              className="header-location-search"
              id="header-location-search"
              onSubmit={handleLocationSearch}
            >
              <label htmlFor="header-location-input">Search by city, area or PIN code</label>
              <div>
                <input
                  id="header-location-input"
                  type="search"
                  required
                  value={locationQuery}
                  onChange={(event) => setLocationQuery(event.target.value)}
                  placeholder="City, area or PIN code"
                  autoFocus
                />
                <button type="submit">Search</button>
              </div>
              <div>
                <button type="button" className="header-current-location" onClick={useCurrentLocation} disabled={locationStatus === 'detecting'}>
                  {locationStatus === 'detecting' ? 'Detecting...' : 'Use current location'}
                </button>
              </div>
              <div>
                {locationSuggestions.length > 0 && (
                  <div className="header-location-suggestions" role="listbox">
                    {locationSuggestions.map((suggestion, index) => (
                      <button type="button" role="option" key={`${suggestion.label}-${index}`} onClick={() => saveLocation(suggestion.pin ? `${suggestion.label} — ${suggestion.pin}` : suggestion.label)}>
                        <span>{suggestion.label}</span>{suggestion.pin && <small>{suggestion.pin}</small>}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </form>
          )}
          <div className="landing-auth-links">
            <Link className="landing-sign-in" to="/login">Log In</Link>
            <Link className="get-started-btn" to="/register">Sign Up</Link>
          </div>
        </div>
      </header>
      <div className="layout-content">
        <Outlet />
      </div>
      {!isAuthPage && (
        <footer className="landing-footer">
          <div className="footer-main">
            <div className="footer-brand-column">
              <Link className="footer-brand" to="/home">CleanHome</Link>
              <p>A little help. A happier home.</p>
            </div>

            <nav className="footer-column" aria-label="Marketplace links">
              <h2>Marketplace</h2>
              <Link to="/home#services">Home services</Link>
              <Link to="/customer">Customer dashboard</Link>
              <Link to="/provider">Provider portal</Link>
              <Link to="/provider/signup">Become a provider</Link>
            </nav>

            <nav className="footer-column" aria-label="Company links">
              <h2>CleanHome</h2>
              <Link to="/home#about-us">About us</Link>
              <Link to="/home#how-it-works">How it works</Link>
              <Link to="/login">Sign in</Link>
              <Link to="/register">Create account</Link>
            </nav>

            <nav className="footer-column" aria-label="Support links">
              <h2>Support</h2>
              <Link to="/forgot-password">Reset password</Link>
              <Link to="/provider/support">Help & support</Link>
              <span>hello@cleanhome.com</span>
              <span>Available 24/7</span>
            </nav>
          </div>

          <div className="footer-bottom">
            <span>© 2026 CleanHome. All rights reserved.</span>
            <div>
              <Link to="/privacy">Privacy</Link>
              <Link to="/terms">Terms</Link>
              <button type="button" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>Back to top ↑</button>
            </div>
          </div>
        </footer>
      )}
    </div>
  )
}
