import { useEffect, useState, type FormEvent } from 'react'
import { Link, Outlet, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { reverseGeocodeLocation, searchLocations, type LocationSearchResult } from '../locationUtils'
import { clearSession, getStoredUser } from '../services/authApi'
import { fetchCleaningCart } from '../services/customerApi'

export default function MainLayout() {
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const [isLocationDropdownOpen, setIsLocationDropdownOpen] = useState(false)
  const [locationQuery, setLocationQuery] = useState('')
  const [locationSuggestions, setLocationSuggestions] = useState<LocationSearchResult[]>([])
  const [isLocating, setIsLocating] = useState(false)
  const [locationError, setLocationError] = useState('')
  const [storedUser, setStoredUser] = useState(() => getStoredUser())
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false)
  const [isProfileDropdownOpen, setIsProfileDropdownOpen] = useState(false)
  const [notificationUnread, setNotificationUnread] = useState(true)
  const [headerCartCount, setHeaderCartCount] = useState(0)
  const [searchParams] = useSearchParams()
  const [location, setLocation] = useState(
    () => searchParams.get('location') || localStorage.getItem('cleanpro_location') || 'Bengaluru',
  )
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const isLandingPage = pathname === '/' || pathname === '/home'
  const [activeSection, setActiveSection] = useState('')

  function toggleLocationDropdown() {
    setIsLocationDropdownOpen((open) => !open)
    setLocationError('')
  }

  function handleLogout() {
    clearSession()
    setStoredUser(null)
    setIsNotificationsOpen(false)
    setIsProfileDropdownOpen(false)
    navigate('/login')
  }


  function applyHeaderLocation(value: string) {
    const cleanLocation = value.trim()
    if (!cleanLocation) return
    localStorage.setItem('cleanpro_location', cleanLocation)
    setLocation(cleanLocation)
    setIsLocationDropdownOpen(false)
    setLocationQuery('')
    setLocationSuggestions([])
    window.dispatchEvent(new CustomEvent('cleanpro-location-changed', { detail: cleanLocation }))
  }

  async function handleHeaderLocationSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const query = locationQuery.trim()
    if (!query) return

    try {
      const results = await searchLocations(query)
      if (results.length > 0) applyHeaderLocation(results[0].label)
      else setLocationError('No matching location found.')
    } catch {
      setLocationError('Location search is unavailable. Try again.')
    }
  }

  function useHeaderCurrentLocation() {
    if (!navigator.geolocation) {
      setLocationError('Location services are not supported by this browser.')
      return
    }

    setLocationError('')
    setIsLocating(true)
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const result = await reverseGeocodeLocation(position.coords.latitude, position.coords.longitude)
          applyHeaderLocation(result.label)
        } catch {
          setLocationError('We could not determine your exact area.')
        } finally {
          setIsLocating(false)
        }
      },
      (error) => {
        setIsLocating(false)
        setLocationError(
          error.code === error.PERMISSION_DENIED
            ? 'Location permission was denied. Enable it or search manually.'
            : 'Could not access your current location.',
        )
      },
      { enableHighAccuracy: true, timeout: 12_000, maximumAge: 60_000 },
    )
  }

  useEffect(() => {
    const handleLocationChange = (event: Event) => {
      setLocation((event as CustomEvent<string>).detail)
    }
    window.addEventListener('cleanpro-location-changed', handleLocationChange)
    return () => window.removeEventListener('cleanpro-location-changed', handleLocationChange)
  }, [])

  useEffect(() => {
    const queryLocation = searchParams.get('location')
    if (queryLocation) setLocation(queryLocation)
  }, [searchParams])

  useEffect(() => {
    setStoredUser(getStoredUser())
  }, [pathname])

  useEffect(() => {
    const user = getStoredUser()
    if (!user || user.role !== 'customer') {
      setHeaderCartCount(0)
      return
    }
    fetchCleaningCart()
      .then((data) => setHeaderCartCount(data.items.reduce((total, item) => total + item.quantity, 0)))
      .catch(() => setHeaderCartCount(0))
  }, [pathname])

  useEffect(() => {
    const handleCartUpdate = (event: Event) => {
      const items = (event as CustomEvent<{ quantity: number }[]>).detail || []
      setHeaderCartCount(items.reduce((total, item) => total + item.quantity, 0))
    }
    window.addEventListener('cleanpro-cart-updated', handleCartUpdate)
    return () => window.removeEventListener('cleanpro-cart-updated', handleCartUpdate)
  }, [])

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setIsLocationDropdownOpen(false)
        setIsNotificationsOpen(false)
        setIsProfileDropdownOpen(false)
      }
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [])

  useEffect(() => {
    const query = locationQuery.trim()
    if (!isLocationDropdownOpen || query.length < 2) {
      setLocationSuggestions([])
      return
    }

    const timeout = window.setTimeout(async () => {
      try {
        setLocationSuggestions(await searchLocations(query))
      } catch {
        setLocationSuggestions([])
      }
    }, 350)

    return () => window.clearTimeout(timeout)
  }, [isLocationDropdownOpen, locationQuery])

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
  const isCustomerPage = pathname === '/customer/home'
    || pathname === '/customer/dashboard'
    || pathname.startsWith('/customer/services/')
    || pathname === '/cart'
    || pathname === '/checkout'
  const isCustomerArea = pathname.startsWith('/customer/') || pathname.startsWith('/services/') || pathname === '/cart' || pathname === '/checkout'
  const isPublicLandingRoute = pathname === '/' || pathname === '/home' || pathname === '/location'

  return (
    <div className="app-shell landing-app-shell">
      {!isCustomerPage && <header className="site-header landing-site-header">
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
            aria-label="Search by location"
            onClick={toggleLocationDropdown}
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
            aria-expanded={isLocationDropdownOpen}
            onClick={toggleLocationDropdown}
            title={location}
          >
            <span>{location || 'Choose location'}</span>
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <path d="m4 6 4 4 4-4" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
            </svg>
          </button>
          {isLocationDropdownOpen && (
            <div className="header-location-dropdown" id="header-location-search">
              <button
                className="header-current-location"
                type="button"
                onClick={useHeaderCurrentLocation}
                disabled={isLocating}
              >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <circle cx="12" cy="12" r="7" fill="none" stroke="currentColor" strokeWidth="1.8" />
                  <circle cx="12" cy="12" r="2" fill="currentColor" />
                  <path d="M12 2v3M12 19v3M2 12h3M19 12h3" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" />
                </svg>
                {isLocating ? 'Finding exact area...' : 'Use current location'}
              </button>
              {locationError && <span className="header-location-error" role="alert">{locationError}</span>}
              <form className="header-location-search" onSubmit={handleHeaderLocationSearch}>
                <label htmlFor="header-location-input">Search by area, city or postal code</label>
                <div>
                  <input
                    id="header-location-input"
                    type="search"
                    value={locationQuery}
                    onChange={(event) => setLocationQuery(event.target.value)}
                    placeholder="Area, city or PIN code"
                    autoFocus
                  />
                  <button type="submit">Apply</button>
                </div>
              </form>
              {locationSuggestions.length > 0 && (
                <div className="header-location-suggestions">
                  {locationSuggestions.map((result) => (
                    <button type="button" key={`${result.label}-${result.detail}`} onClick={() => applyHeaderLocation(result.label)}>
                      <span>{result.label}</span>
                      <small>{result.detail}</small>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
          {storedUser?.role === 'customer' && (
            <Link className="header-cart-link" to="/cart" aria-label={`Cart with ${headerCartCount} items`}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M3 4h2l2.4 11.2a2 2 0 0 0 2 1.6h7.8a2 2 0 0 0 2-1.6L21 8H6m5 12h.01M18 20h.01" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
              </svg>
              {headerCartCount > 0 && <span>{headerCartCount}</span>}
            </Link>
          )}
          {isCustomerArea ? (
            storedUser?.role === 'customer' ? (
              <div className="authenticated-header-actions">
                <div className="header-notifications-area">
                  <button className="header-notification-button" type="button" aria-label={notificationUnread ? 'Notifications, 2 unread' : 'Notifications'} aria-expanded={isNotificationsOpen} onClick={() => { setIsProfileDropdownOpen(false); setIsNotificationsOpen((open) => !open) }}>
                    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9m-8 12h4" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" /></svg>
                    {notificationUnread && <span>2</span>}
                  </button>
                  {isNotificationsOpen && (
                    <div className="header-notifications-popover" role="dialog" aria-label="Notifications">
                      <div className="header-notifications-heading"><strong>Notifications</strong><button type="button" onClick={() => setNotificationUnread(false)}>Mark all read</button></div>
                      <div className="header-notification-row"><span>Cleaning visit tomorrow</span><small>Sparkle Cleaners · 10:00 AM</small></div>
                      <div className="header-notification-row"><span>Payment successful</span><small>₹499 · Home cleaning</small></div>
                    </div>
                  )}
                </div>
                <div className="header-profile-area">
                  <button className="header-profile-trigger" type="button" aria-expanded={isProfileDropdownOpen} onClick={() => { setIsNotificationsOpen(false); setIsProfileDropdownOpen((open) => !open) }}>
                    <span className="header-profile-avatar">{(storedUser.firstName || storedUser.email || 'C').charAt(0).toUpperCase()}</span>
                    <span className="header-profile-name">{storedUser.firstName || 'Customer'}</span>
                    <svg viewBox="0 0 16 16" aria-hidden="true"><path d="m4 6 4 4 4-4" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" /></svg>
                  </button>
                  {isProfileDropdownOpen && (
                    <div className="header-profile-dropdown">
                      <div className="header-profile-summary"><span className="header-profile-avatar">{(storedUser.firstName || storedUser.email || 'C').charAt(0).toUpperCase()}</span><span><strong>{`${storedUser.firstName || ''} ${storedUser.lastName || ''}`.trim() || 'Customer'}</strong><small>{storedUser.email}</small></span></div>
                      <Link to="/customer/dashboard" onClick={() => setIsProfileDropdownOpen(false)}>My Dashboard</Link>
                      <button className="header-profile-logout" type="button" onClick={handleLogout}>Logout</button>
                    </div>
                  )}
                </div>
              </div>
            ) : null
          ) : isPublicLandingRoute ? (
            <div className="landing-auth-links">
              <Link className="landing-sign-in" to="/login">Log In</Link>
              <Link className="get-started-btn" to="/register">Sign Up</Link>
            </div>
          ) : null}
        </div>
      </header>}
      <div className="layout-content">
        <Outlet />
      </div>
      {!isAuthPage && !isCustomerPage && (
        <footer className="landing-footer">
          <div className="footer-main">
            <div className="footer-brand-column">
              <Link className="footer-brand" to="/home">CleanHome</Link>
              <p>A little help. A happier home.</p>
            </div>

            <nav className="footer-column" aria-label="Marketplace links">
              <h2>Marketplace</h2>
              <Link to="/home#services">Home services</Link>
              <Link to="/customer/dashboard">Customer dashboard</Link>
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
