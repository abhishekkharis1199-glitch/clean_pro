import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { getStoredUser } from '../services/authApi'
import { fetchCatalogServices } from '../services/catalogApi'
import { allHomeServices } from '../data/serviceCatalog'

export default function CustomerHomePage() {
  const navigate = useNavigate()
  const storedUser = getStoredUser()
  const [catalogServices, setCatalogServices] = useState<typeof allHomeServices>([])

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
    const location = localStorage.getItem('cleanpro_location') || undefined
    loadServices(location)
    const handleLocationChange = (event: Event) => loadServices((event as CustomEvent<string>).detail)
    window.addEventListener('cleanpro-location-changed', handleLocationChange)
    return () => window.removeEventListener('cleanpro-location-changed', handleLocationChange)
  }, [])

  const customerName = storedUser
    ? `${storedUser.firstName || ''} ${storedUser.lastName || ''}`.trim() || 'Customer'
    : 'Customer'

  return (
    <main className="customer-home-page">
      <section className="customer-home-hero" aria-labelledby="customer-home-title">
        <div className="customer-home-copy">
          <span className="customer-home-kicker">CLEANHOME CUSTOMER SPACE</span>
          <h1 id="customer-home-title">Welcome, <span>{customerName}</span></h1>
          <p>What would make your home feel better today? Explore trusted professionals, book a service, or manage your next appointment.</p>
          <div className="customer-home-actions">
            <Link className="customer-home-actions-primary" to="/customer">Open My Dashboard</Link>
            <Link className="customer-home-actions-secondary" to="/customer#browse-services">Explore Services</Link>
          </div>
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
          <Link to="/customer">View dashboard →</Link>
        </div>
        {catalogServices.length > 0 ? (
          <div className="customer-home-services">
            {catalogServices.map((service) => (
              <Link className="customer-home-service-card" to={`/services/${service.value}`} key={service.value}>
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
