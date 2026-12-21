import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { getStoredUser } from '../services/authApi'
import { fetchCatalogServices, type CatalogService } from '../services/catalogApi'
import { dashboardStyles } from './CustomerDashboardPage'
import CustomerHeader from '../layouts/CustomerHeader'

export default function CustomerHomePage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const storedUser = getStoredUser()
  const [catalogServices, setCatalogServices] = useState<CatalogService[]>([])
  const [showAdditionalServices, setShowAdditionalServices] = useState(false)
  const [serviceSearch, setServiceSearch] = useState('')

  useEffect(() => {
    if (!storedUser || storedUser.role !== 'customer') {
      navigate('/login', { replace: true })
    } 
  }, [navigate, storedUser])

  useEffect(() => {
    const loadServices = async (location?: string) => {
      try {
        const services = await fetchCatalogServices(location)
        setCatalogServices(services)
      } catch {
        setCatalogServices([])
      }
    }
    const location = searchParams.get('location')
      || localStorage.getItem('cleanpro_location')
      || undefined
    loadServices(location)
    const handleLocationChange = (event: Event) => loadServices((event as CustomEvent<string>).detail)
    window.addEventListener('cleanpro-location-changed', handleLocationChange)
    return () => window.removeEventListener('cleanpro-location-changed', handleLocationChange)
  }, [searchParams])

  const visibleServices = catalogServices.slice(0, 6)
  const additionalServices = catalogServices.slice(6)
  const matchingServices = serviceSearch.trim()
    ? catalogServices.filter((service) => service.name.toLowerCase().includes(serviceSearch.trim().toLowerCase()))
    : []

  function handleServiceSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (matchingServices[0]) {
      navigate(`/customer/services/${matchingServices[0].value}`)
    }
  }

  function exploreServices() {
    document.getElementById('customer-home-services-title')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <main className="customer-home-page" onClick={(event) => {
      if (!(event.target instanceof Element)) return
    }}>
      <style>{dashboardStyles}</style>
      <CustomerHeader />
      <section className="customer-home-hero" aria-labelledby="customer-home-title">
        <div className="customer-home-copy">
          <span className="customer-home-kicker">CLEANHOME CUSTOMER SPACE</span>
          <h1 id="customer-home-title">What would make your home feel better today?</h1>
          <p>What would make your home feel better today? Explore trusted professionals, book a service, or manage your next appointment.</p>
          <div className="customer-home-actions">
            <Link className="customer-home-actions-primary" to="/customer/dashboard">Open My Dashboard</Link>
            <button className="customer-home-actions-secondary" type="button" onClick={exploreServices}>Explore Services</button>
          </div>
          <form className="customer-home-service-search" role="search" onSubmit={handleServiceSearch}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.8" fill="none" stroke="currentColor" strokeWidth="1.8" /><path d="m16 16 4.5 4.5" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="1.8" /></svg>
            <input
              type="search"
              value={serviceSearch}
              onChange={(event) => setServiceSearch(event.target.value)}
              placeholder="Search for cleaning, plumbing, electrician..."
              aria-label="Search home services"
            />
            <button type="submit" aria-label="Find a service">→</button>
            {matchingServices.length > 0 && (
              <div className="customer-home-search-suggestions">
                {matchingServices.slice(0, 5).map((service) => (
                  <Link key={service.value} to={`/customer/services/${service.value}`}>
                    <span>{service.name}</span><small>Starting from {service.rate}</small>
                  </Link>
                ))}
              </div>
            )}
          </form>
        </div>
        <div className="customer-home-hero-card">
          <img
            src="https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=900&h=700&q=85"
            alt="A calm, professionally maintained home"
          />
          <div className="customer-home-hero-card-copy">
            <strong>A happier home starts here</strong>
            <span>Verified help, simple booking, clear pricing</span>
          </div>
        </div>
      </section>

      <section className="customer-home-section" aria-labelledby="customer-home-services-title">
        <div className="customer-home-section-heading">
          <div>
            <span className="customer-home-section-kicker">CHOOSE A SERVICE</span>
            <h2 id="customer-home-services-title">How can we help your home?</h2>
          </div>
          {catalogServices.length > 6 ? (
            <button
              className="customer-home-see-all"
              type="button"
              aria-expanded={showAdditionalServices}
              onClick={() => setShowAdditionalServices((show) => !show)}
            >
              {showAdditionalServices ? 'Show less' : 'See all'}
            </button>
          ) : (
            <Link to="/customer/dashboard">View dashboard →</Link>
          )}
        </div>
        {catalogServices.length > 0 ? (
          <div className="customer-home-services">
            {[...visibleServices, ...(showAdditionalServices ? additionalServices : [])].map((service) => (
              <Link className="customer-home-service-card" to={`/customer/services/${service.value}`} key={service.value}>
                <img src={service.image} alt={service.alt} loading="lazy" />
                <span className="customer-home-service-card-copy">
                  <strong>{service.name}</strong>
                  <span>{service.description}</span>
                  <small>Starting from {service.rate}</small>
                </span>
              </Link>
            ))}
          </div>
        ) : (
          <div className="customer-home-no-services">
            <h3>Sorry, we are not available in this location yet.</h3>
            <p>Try another city, area, or PIN code.</p>
          </div>
        )}
      </section>

      <section className="customer-home-highlights" aria-label="CleanHome customer benefits">
        <article className="customer-home-highlight">
          <strong>One place for every job</strong>
          <span>From routine cleaning to urgent repairs, find the right help for your home.</span>
        </article>
        <article className="customer-home-highlight">
          <strong>Trusted local professionals</strong>
          <span>Compare providers, ratings, availability, and transparent starting prices.</span>
        </article>
        <article className="customer-home-highlight">
          <strong>Appointments made simple</strong>
          <span>Review upcoming visits and open the full dashboard whenever you need it.</span>
        </article>
      </section>

    </main>
  )
}
