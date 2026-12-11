import { useEffect, useState, type FormEvent } from 'react'
import { Link, Outlet, useLocation, useNavigate, useSearchParams } from 'react-router-dom'

export default function MainLayout() {
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const [isLocationSearchOpen, setIsLocationSearchOpen] = useState(false)
  const [searchParams] = useSearchParams()
  const [location, setLocation] = useState(() => searchParams.get('location') || 'Bengaluru')
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const isLandingPage = pathname === '/' || pathname === '/home'
  const [activeSection, setActiveSection] = useState('')

  function handleLocationSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const query = location.trim()
    if (!query) return
    setLocation(query)
    setIsLocationSearchOpen(false)
    navigate(`/customer?location=${encodeURIComponent(query)}`)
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

  return (
    <div className="app-shell landing-app-shell">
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
              <label htmlFor="header-location-input">Search by city or area</label>
              <div>
                <input
                  id="header-location-input"
                  type="search"
                  required
                  value={location}
                  onChange={(event) => setLocation(event.target.value)}
                  placeholder="Enter a city or area"
                  autoFocus
                />
                <button type="submit">Search</button>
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
