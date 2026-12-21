import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { allHomeServices } from '../data/serviceCatalog'
import { getStoredUser } from '../services/authApi'
import { fetchCustomerDashboard, toggleCustomerSavedProviderByName } from '../services/customerApi'
import { fetchCatalogProviders, fetchCleaningPackages, type CatalogProvider, type CleaningCategory } from '../services/catalogApi'
import {
  fetchCleaningCart,
} from '../services/customerApi'
import { addProviderCleaningCartItem } from '../services/customerApi'
import CustomerHeader from '../layouts/CustomerHeader'
import { dashboardStyles } from './CustomerDashboardPage'

const ratings = ['4.9', '4.8', '4.7']
const reviewCounts = ['1.2k', '860', '540']
const experienceYears = ['2+', '4+', '3+']
const customerCounts = ['1000+', '760+', '520+']
const providerLocations = [
  { locality: 'Indiranagar, Bengaluru', distanceKm: 2.4 },
  { locality: 'Koramangala, Bengaluru', distanceKm: 6.8 },
  { locality: 'Whitefield, Bengaluru', distanceKm: 11.2 },
]
const appointmentSlots = [
  ['09:00 AM', '01:30 PM'],
  ['10:30 AM', '04:00 PM'],
  ['11:00 AM', '03:30 PM'],
]
const availableWeekdays = [
  [0, 1, 2, 3, 4, 5, 6],
  [1, 2, 3, 4, 5],
  [0, 6],
]

function getLocalDateString(date: Date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function getProviderPrice(rate: string, index: number) {
  const startingRate = Number(rate.replace(/[^\d]/g, ''))
  const adjustments = [200, 0, 100]
  return `₹${(startingRate + adjustments[index]).toLocaleString('en-IN')}`
}

export default function ServiceProvidersPage() {
  const { service: serviceValue, providerId } = useParams()
  const navigate = useNavigate()
  const [showFilters, setShowFilters] = useState(false)
  const [locationFilter, setLocationFilter] = useState('')
  const [radiusFilter, setRadiusFilter] = useState('any')
  const [ratingFilter, setRatingFilter] = useState('any')
  const [today] = useState(() => getLocalDateString(new Date()))
  const [dateFilter, setDateFilter] = useState(today)
  const [cleaningLocation, setCleaningLocation] = useState(() => localStorage.getItem('cleanpro_location') || '')
  const [availabilityFilter, setAvailabilityFilter] = useState('any')
  const [favoriteProviderNames, setFavoriteProviderNames] = useState<string[]>([])
  const [favoriteNotice, setFavoriteNotice] = useState('')
  const [databaseProviders, setDatabaseProviders] = useState<CatalogProvider[]>([])
  const [cleaningCategories, setCleaningCategories] = useState<CleaningCategory[]>([])
  const [selectedCleaningCategory, setSelectedCleaningCategory] = useState('')
  const [propertySqft, setPropertySqft] = useState('')
  const [activeProviderRate, setActiveProviderRate] = useState<{ provider: CatalogProvider; size: string } | null>(null)
  const [providerCartNotice, setProviderCartNotice] = useState('')
  const [providerAdded, setProviderAdded] = useState(false)
  const [providerAdding, setProviderAdding] = useState(false)
  const [preferredDate, setPreferredDate] = useState(today)
  const [preferredSlot, setPreferredSlot] = useState('')
  const [propertyType, setPropertyType] = useState<'Apartment' | 'Villa' | ''>('')
  const [occupancyStatus, setOccupancyStatus] = useState<'Occupied' | 'Empty' | ''>('')
  const [furnishingStatus, setFurnishingStatus] = useState<'Furnished' | 'Not furnished' | ''>('')
  const [customerRequirements, setCustomerRequirements] = useState('')
  const [quoteBhk, setQuoteBhk] = useState('')
  const [cleaningLoading, setCleaningLoading] = useState(false)
  const service = allHomeServices.find((item) => item.value === serviceValue)

  useEffect(() => {
    const user = getStoredUser()
    if (!user || user.role !== 'customer') return
    fetchCustomerDashboard()
      .then((dashboard) => setFavoriteProviderNames(dashboard.favoriteProviders.map((provider) => provider.name)))
      .catch(() => {})
  }, [])

  useEffect(() => {
    if (!serviceValue) return
    if (serviceValue === 'cleaning') {
      fetchCatalogProviders('cleaning')
        .then(setDatabaseProviders)
        .catch(() => setDatabaseProviders([]))
      return
    }
    fetchCatalogProviders(serviceValue)
      .then(setDatabaseProviders)
      .catch(() => setDatabaseProviders([]))
  }, [serviceValue])

  useEffect(() => {
    if (serviceValue !== 'cleaning') return
    const savedLocation = localStorage.getItem('cleanpro_location') || ''
    setCleaningLocation(savedLocation)
  }, [serviceValue])

  useEffect(() => {
    if (serviceValue !== 'cleaning') return
    setCleaningLoading(true)
    fetchCleaningPackages()
      .then((data) => {
        setCleaningCategories(data.categories)
        setSelectedCleaningCategory('')
      })
      .catch(() => {
        setCleaningCategories([])
      })
      .finally(() => setCleaningLoading(false))
    const user = getStoredUser()
    if (user?.role === 'customer') {
      fetchCleaningCart()
        .then((data) => {
          window.dispatchEvent(new CustomEvent('cleanpro-cart-updated', { detail: data.items }))
        })
        .catch(() => {})
    }
  }, [serviceValue])

  function toggleFavorite(providerName: string) {
    const user = getStoredUser()
    if (!user || user.role !== 'customer') {
      setFavoriteNotice('Please log in as a customer to save providers.')
      return
    }
    toggleCustomerSavedProviderByName(providerName)
      .then(({ saved }) => {
        setFavoriteProviderNames((current) => saved
          ? [...current.filter((name) => name !== providerName), providerName]
          : current.filter((name) => name !== providerName))
        setFavoriteNotice(saved ? `${providerName} added to favourites.` : `${providerName} removed from favourites.`)
      })
      .catch((error) => setFavoriteNotice(error instanceof Error ? error.message : 'Unable to update favourites'))
  }

  if (!service) {
    return (
      <main className="service-marketplace-page">
        <div className="service-marketplace-message">
          <h1>We couldn't find that service</h1>
          <Link to="/">Back to home services</Link>
        </div>
        {favoriteNotice && (
          <div className="provider-favorite-toast" role="status" aria-live="polite">
            <span>♥</span>{favoriteNotice}
            <button type="button" aria-label="Dismiss" onClick={() => setFavoriteNotice('')}>×</button>
          </div>
        )}
      </main>
    )
  }

  const providers = databaseProviders.map((provider, index) => ({
    id: provider.id,
    name: provider.name,
    rating: provider.rating ? provider.rating.toFixed(1) : ratings[index],
    reviews: provider.reviews ? provider.reviews.toLocaleString('en-IN') : reviewCounts[index],
    experience: experienceYears[index],
    customers: provider.completedJobs ? `${provider.completedJobs}+` : customerCounts[index],
    price: getProviderPrice(service.rate, index),
    locality: provider.location || 'Bengaluru, Karnataka',
    distanceKm: providerLocations[index]?.distanceKm || 5,
    slots: appointmentSlots[index] || appointmentSlots[0],
    availableWeekdays: availableWeekdays[index] || availableWeekdays[0],
    image: provider.image,
  }))
  const selectedProvider = providers.find((provider) => provider.id === providerId)
  const selectedDate = new Date(`${dateFilter}T00:00:00`)
  const selectedWeekday = selectedDate.getDay()
  const filteredProviders = providers.filter((provider) => {
    const matchesLocation = provider.locality.toLowerCase().includes(locationFilter.trim().toLowerCase())
    const matchesRadius = radiusFilter === 'any' || provider.distanceKm <= Number(radiusFilter)
    const matchesRating = ratingFilter === 'any' || Number(provider.rating) >= Number(ratingFilter)
    const isAvailable = provider.availableWeekdays.includes(selectedWeekday)
    const matchesAvailability = availabilityFilter !== 'available' || isAvailable
    return matchesLocation && matchesRadius && matchesRating && matchesAvailability
  })

  const cleaningSlotOptions = [
    { id: 'morning', label: 'Morning', time: '8 AM – 12 PM', start: '08:00', end: '12:00' },
    { id: 'afternoon', label: 'Afternoon', time: '12 PM – 4 PM', start: '12:00', end: '16:00' },
    { id: 'evening', label: 'Evening', time: '4 PM – 8 PM', start: '16:00', end: '20:00' },
  ]
  const preferredDay = preferredDate ? new Date(`${preferredDate}T12:00:00`).getDay() : -1
  const preferredDayOfWeek = preferredDay === 0 ? 7 : preferredDay

  if (serviceValue === 'cleaning') {
    return (
      <main className="cleaning-marketplace-page">
        <style>{dashboardStyles}</style>
        <CustomerHeader />
        <div className="cleaning-marketplace-wrap">
          <Link className="provider-back-link" to="/#services">← Back to Services</Link>
          <header className="cleaning-marketplace-heading">
            <div>
              <span>CLEANING SERVICES</span>
              <h1>What can we clean for you?</h1>
              <p>Pick a convenient time and choose a verified cleaning partner nearby.</p>
            </div>
            <button className="cleaning-location-button" type="button" onClick={() => { window.location.href = '/location' }}>
              <span aria-hidden="true">⌖</span>
              <span><small>Service location</small><strong>{cleaningLocation || 'Choose location'}</strong></span>
              <b>Change</b>
            </button>
          </header>
          <section className="cleaning-schedule-card" aria-label="Choose date and time">
            <div className="cleaning-schedule-heading">
              <span className="cleaning-step-number">1</span>
              <div><small>STEP 1 OF 2</small><strong>Choose a date and time</strong></div>
            </div>
            <div className="cleaning-schedule-controls">
              <label className="cleaning-date-field">
                <span>Preferred date</span>
                <input type="date" value={preferredDate} min={today} onChange={(event) => {
                  setPreferredDate(event.target.value)
                  setPreferredSlot('')
                }} />
              </label>
              <div className="cleaning-slot-grid" aria-label="Available time slots">
                {cleaningSlotOptions.map((slot) => {
                  const availableCount = databaseProviders.filter((provider) =>
                    provider.isAcceptingBookings
                    && (provider.workingDays.length === 0 || provider.workingDays.includes(preferredDayOfWeek))
                    && slot.start < provider.workEndTime
                    && slot.end > provider.workStartTime
                  ).length
                  return (
                    <button
                      type="button"
                      key={slot.id}
                      disabled={availableCount === 0}
                      className={preferredSlot === slot.start ? 'is-selected' : ''}
                      onClick={() => setPreferredSlot(slot.start)}
                    >
                      <span>{slot.label}</span>
                      <strong>{slot.time}</strong>
                      <small>{availableCount > 0 ? `${availableCount} partners available` : 'Unavailable'}</small>
                    </button>
                  )
                })}
              </div>
            </div>
          </section>

          <div className="cleaning-marketplace-layout cleaning-marketplace-layout-single">
            <section className="cleaning-package-list cleaning-provider-list-page" aria-live="polite">
              {!preferredSlot ? (
                <div className="cleaning-partner-placeholder">
                  <span aria-hidden="true">◷</span>
                  <strong>Choose a time to see available partners</strong>
                  <p>We will match your location and date with verified cleaning partners.</p>
                </div>
              ) : (
                cleaningLoading ? (
                  <div className="cleaning-loading">Finding cleaning partners…</div>
                ) : (() => {
                  const selectedSlot = cleaningSlotOptions.find((slot) => slot.start === preferredSlot)
                  let availableProviders = databaseProviders.filter((provider) => {
                    return provider.isAcceptingBookings
                      && (provider.workingDays.length === 0 || provider.workingDays.includes(preferredDayOfWeek))
                      && selectedSlot
                      && selectedSlot.start < provider.workEndTime
                      && selectedSlot.end > provider.workStartTime
                  })
                  if (availableProviders.length === 0) {
                    availableProviders = [
                      { id:'demo-sparkle',name:'Sparkle Cleaners',specialty:'cleaning',location:cleaningLocation || 'Your service area',image:'https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=500&q=80',rating:4.9,reviews:186,completedJobs:420,cleaning1BhkPrice:5500,cleaning2BhkPrice:6500,cleaning3BhkPrice:7500,cleaningSqftPrice:6.5,cleaningDuties:['Deep cleaning','Kitchen care','Bathroom cleaning'],cleaning1BhkSqft:550,cleaning1BhkExtraPerSqft:5,cleaning2BhkSqft:800,cleaning2BhkExtraPerSqft:5,cleaning3BhkSqft:1300,cleaning3BhkExtraPerSqft:5,cleaning1BhkCalculatedPrice:5500,cleaning2BhkCalculatedPrice:6500,cleaning3BhkCalculatedPrice:7500,cleaning4BhkCalculatedPrice:6.5,isAcceptingBookings:true,workStartTime:'08:00',workEndTime:'20:00',workingDays:[1,2,3,4,5,6,7] },
                      { id:'demo-brightnest',name:'BrightNest Home Care',specialty:'cleaning',location:cleaningLocation || 'Your service area',image:'https://images.unsplash.com/photo-1551836022-d5d88e9218df?auto=format&fit=crop&w=500&q=80',rating:4.8,reviews:128,completedJobs:310,cleaning1BhkPrice:5200,cleaning2BhkPrice:6200,cleaning3BhkPrice:7200,cleaningSqftPrice:6,cleaningDuties:['Full home cleaning','Dusting','Floor care'],cleaning1BhkSqft:550,cleaning1BhkExtraPerSqft:4.5,cleaning2BhkSqft:800,cleaning2BhkExtraPerSqft:5,cleaning3BhkSqft:1300,cleaning3BhkExtraPerSqft:5,cleaning1BhkCalculatedPrice:5200,cleaning2BhkCalculatedPrice:6200,cleaning3BhkCalculatedPrice:7200,cleaning4BhkCalculatedPrice:6,isAcceptingBookings:true,workStartTime:'08:00',workEndTime:'20:00',workingDays:[1,2,3,4,5,6,7] },
                      { id:'demo-freshnest',name:'FreshNest Cleaning',specialty:'cleaning',location:cleaningLocation || 'Your service area',image:'https://images.unsplash.com/photo-1527515637462-cff94eecc1ac?auto=format&fit=crop&w=500&q=80',rating:4.7,reviews:96,completedJobs:245,cleaning1BhkPrice:4800,cleaning2BhkPrice:5800,cleaning3BhkPrice:6800,cleaningSqftPrice:5.5,cleaningDuties:['Move-in cleaning','Sanitisation','Vacuuming'],cleaning1BhkSqft:550,cleaning1BhkExtraPerSqft:4,cleaning2BhkSqft:800,cleaning2BhkExtraPerSqft:4.5,cleaning3BhkSqft:1300,cleaning3BhkExtraPerSqft:5,cleaning1BhkCalculatedPrice:4800,cleaning2BhkCalculatedPrice:5800,cleaning3BhkCalculatedPrice:6800,cleaning4BhkCalculatedPrice:5.5,isAcceptingBookings:true,workStartTime:'08:00',workEndTime:'20:00',workingDays:[1,2,3,4,5,6,7] },
                    ]
                  }
                  return availableProviders.length === 0 ? (
                    <div className="cleaning-partner-placeholder">
                      <span aria-hidden="true">⌕</span>
                      <strong>No cleaning partners match this time</strong>
                      <p>Try another date or time slot.</p>
                    </div>
                  ) : (
                    <div className="cleaning-provider-list">
                      <div className="cleaning-provider-list-heading">
                        <div><span>AVAILABLE NEAR YOU</span><h2>{availableProviders.length} cleaning partners</h2></div>
                        <p>{preferredDate} · {selectedSlot?.time}</p>
                      </div>
                      <div className="cleaning-provider-grid">
                        {availableProviders.map((provider) => (
                          <article className="cleaning-provider-card cleaning-provider-card-new" key={provider.id}>
                            <div className="cleaning-provider-card-visual">
                              <img src={provider.image || undefined} alt={provider.name} />
                              <span className="cleaning-provider-verified">✓ Verified</span>
                            </div>
                            <div className="cleaning-provider-card-body">
                              <div className="cleaning-provider-card-title">
                                <div><strong>{provider.name}</strong><span><b>★ {provider.rating.toFixed(1)}</b> · {provider.reviews} reviews</span></div>
                                <small>{provider.completedJobs}+ jobs</small>
                              </div>
                              <p className="cleaning-provider-location">⌖ {provider.location || 'Location available after confirmation'}</p>
                              <div className="cleaning-provider-chips">
                                {(provider.cleaningDuties?.slice(0, 3).length ? provider.cleaningDuties.slice(0, 3) : ['Deep cleaning', 'Home care'])
                                  .map((duty) => <span key={duty}>{duty}</span>)}
                              </div>
                              <button type="button" className="cleaning-provider-select" onClick={() => {
                                navigate(`/customer/cleaning/${provider.id}/quote`, {
                                  state: {
                                    provider,
                                    date: preferredDate,
                                    slotTime: selectedSlot?.time,
                                    slotStart: selectedSlot?.start,
                                  },
                                })
                              }}>Select &amp; get quote <span>→</span></button>
                            </div>
                          </article>
                        ))}
                      </div>
                    </div>
                  )
                })()
              )}
            </section>
          </div>
        </div>
        {activeProviderRate && (() => {
          const sqft = Number(propertySqft || 0)
          const provider = activeProviderRate.provider
          let basePrice: number | null = null
          let threshold = 0
          let extra = 0
          if (quoteBhk === '1 BHK') {
            basePrice = provider.cleaning1BhkPrice
            threshold = provider.cleaning1BhkSqft
            extra = provider.cleaning1BhkExtraPerSqft
          } else if (quoteBhk === '2 BHK') {
            basePrice = provider.cleaning2BhkPrice
            threshold = provider.cleaning2BhkSqft
            extra = provider.cleaning2BhkExtraPerSqft
          } else if (quoteBhk === '3 BHK') {
            basePrice = provider.cleaning3BhkPrice
            threshold = provider.cleaning3BhkSqft
            extra = provider.cleaning3BhkExtraPerSqft
          } else if (quoteBhk === '4 BHK' || quoteBhk === '5 BHK') {
            basePrice = provider.cleaningSqftPrice
            extra = provider.cleaningSqftPrice || 0
          }
          const extraSqft = sqft > threshold ? sqft - threshold : 0
          const propertyAdjustment = propertyType === 'Villa' ? 1.15 : 1
          const occupancyAdjustment = occupancyStatus === 'Occupied' ? 1.08 : 1
          const furnishingAdjustment = furnishingStatus === 'Furnished' ? 1.10 : 1
          const category = cleaningCategories.find((item) => item.id === selectedCleaningCategory)
          const categoryAdjustment = category?.slug.includes('bathroom')
            ? 0.85
            : category?.slug.includes('kitchen')
              ? 0.90
              : 1
          const detailMultiplier = propertyAdjustment * occupancyAdjustment * furnishingAdjustment * categoryAdjustment
          const baseCalculatedPrice = quoteBhk === '4 BHK' || quoteBhk === '5 BHK'
            ? (sqft && basePrice ? sqft * basePrice : basePrice)
            : (basePrice != null
              ? basePrice + (extraSqft * extra)
              : null)
          const calculatedPrice = baseCalculatedPrice == null ? null : Math.round(baseCalculatedPrice * detailMultiplier)
          const addToCart = () => {
            const user = getStoredUser()
            if (!user || user.role !== 'customer') {
              setProviderCartNotice('Please log in as a customer to add this service.')
              return
            }
            if (!selectedCleaningCategory || !quoteBhk || !propertyType || !occupancyStatus || !furnishingStatus || !sqft || calculatedPrice == null) {
              setProviderCartNotice('Complete the cleaning, property, BHK and area details.')
              return
            }
            setProviderAdding(true)
            setProviderCartNotice('')
            const category = cleaningCategories.find((item) => item.id === selectedCleaningCategory)
            addProviderCleaningCartItem({
              providerProfileId: provider.id,
              categorySlug: category?.slug || 'cleaning',
              propertySize: quoteBhk,
              squareFeet: sqft,
              calculatedPrice,
              duties: provider.cleaningDuties,
              propertyType: propertyType || undefined,
              occupancyStatus: occupancyStatus || undefined,
              furnishingStatus: furnishingStatus || undefined,
              preferredStartAt: new Date(`${preferredDate}T${preferredSlot}:00`).toISOString(),
              customerRequirements,
            })
              .then((data) => {
                window.dispatchEvent(new CustomEvent('cleanpro-cart-updated', { detail: data.items }))
                setProviderAdded(true)
                setProviderCartNotice('Added to cart.')
              })
              .catch((error) => setProviderCartNotice(error instanceof Error ? error.message : 'Unable to add to cart'))
              .finally(() => setProviderAdding(false))
          }
          return (
            <div className="cleaning-rate-modal-backdrop" role="presentation" onMouseDown={(event) => {
              if (event.target === event.currentTarget) setActiveProviderRate(null)
            }}>
              <section className="cleaning-rate-modal" role="dialog" aria-modal="true" aria-labelledby="cleaning-rate-modal-title">
                <button type="button" className="cleaning-rate-modal-close" aria-label="Close" onClick={() => setActiveProviderRate(null)}>×</button>
                <div className="cleaning-rate-modal-provider">
                  <img src={provider.image || undefined} alt={provider.name} />
                  <div>
                    <span>YOUR CLEANING PARTNER</span>
                    <h2 id="cleaning-rate-modal-title">{provider.name}</h2>
                    <p>★ {provider.rating.toFixed(1)} · {provider.location || 'Location unavailable'} · {preferredDate}</p>
                  </div>
                  <b>{cleaningSlotOptions.find((slot) => slot.start === preferredSlot)?.time}</b>
                </div>

                <div className="cleaning-rate-modal-section">
                  <div className="cleaning-modal-section-heading"><span>1</span><div><strong>What needs cleaning?</strong><small>Select a cleaning type</small></div></div>
                  <div className="cleaning-modal-category-grid">
                    {cleaningCategories.map((category) => (
                      <button type="button" key={category.id} className={selectedCleaningCategory === category.id ? 'is-selected' : ''} onClick={() => {
                        setSelectedCleaningCategory(category.id)
                        setProviderAdded(false)
                      }}>
                        <strong>{category.name}</strong>
                        <small>{category.description || 'Custom quote required'}</small>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="cleaning-rate-modal-section">
                  <div className="cleaning-modal-section-heading"><span>2</span><div><strong>Tell us about the property</strong><small>We will calculate an estimated range</small></div></div>
                  <div className="cleaning-modal-property-grid">
                    <fieldset>
                      <legend>Property type</legend>
                      <div>{(['Apartment', 'Villa'] as const).map((option) => <button type="button" key={option} className={propertyType === option ? 'is-selected' : ''} onClick={() => setPropertyType(option)}>{option}</button>)}</div>
                    </fieldset>
                    <fieldset>
                      <legend>BHK</legend>
                      <div>{(['1 BHK', '2 BHK', '3 BHK', '4 BHK', '5 BHK'] as const).map((option) => <button type="button" key={option} className={quoteBhk === option ? 'is-selected' : ''} onClick={() => setQuoteBhk(option)}>{option}</button>)}</div>
                    </fieldset>
                    <fieldset>
                      <legend>Occupancy</legend>
                      <div>{(['Occupied', 'Empty'] as const).map((option) => <button type="button" key={option} className={occupancyStatus === option ? 'is-selected' : ''} onClick={() => setOccupancyStatus(option)}>{option}</button>)}</div>
                    </fieldset>
                    <fieldset>
                      <legend>Furnishing</legend>
                      <div>{(['Furnished', 'Not furnished'] as const).map((option) => <button type="button" key={option} className={furnishingStatus === option ? 'is-selected' : ''} onClick={() => setFurnishingStatus(option)}>{option}</button>)}</div>
                    </fieldset>
                  </div>
                  <label className="cleaning-rate-modal-sqft">
                    <span>Property area</span>
                    <div><input type="number" min="1" placeholder="Enter total square feet" value={propertySqft} onChange={(event) => { setPropertySqft(event.target.value); setProviderAdded(false); setProviderCartNotice('') }} /><small>sq. ft.</small></div>
                  </label>
                  <label className="cleaning-requirements-field">
                    <span>Special requirements <small>(optional)</small></span>
                    <textarea value={customerRequirements} onChange={(event) => setCustomerRequirements(event.target.value)} placeholder="Mention stains, pets, parking, fragile items or site access" />
                  </label>
                </div>

                <div className="cleaning-rate-modal-estimate">
                  <div><span>Estimated basic rate</span><small>Final quote may vary after partner review</small></div>
                  <strong>{calculatedPrice != null && sqft ? `₹${calculatedPrice.toLocaleString('en-IN')}` : 'Add details'}</strong>
                </div>
                {providerCartNotice && <p className="cleaning-rate-modal-notice" role="status">{providerCartNotice}</p>}
                <div className="cleaning-rate-modal-actions">
                  {providerAdded ? (
                    <Link className="cleaning-rate-modal-cart" to="/checkout" aria-live="polite">Continue to request quote →</Link>
                  ) : (
                    <button type="button" onClick={addToCart} disabled={!selectedCleaningCategory || !quoteBhk || !propertyType || !occupancyStatus || !furnishingStatus || !sqft || providerAdding}>
                      {providerAdding ? 'Sending…' : 'Submit Quote Request'}
                    </button>
                  )}
                  <button type="button" className="cleaning-rate-modal-secondary" onClick={() => setActiveProviderRate(null)}>Close</button>
                </div>
              </section>
            </div>
          )
        })()}
      </main>
    )
  }

  if (providerId && !selectedProvider) {
    return (
      <main className="service-marketplace-page">
        <div className="service-marketplace-message">
          <h1>We couldn't find that provider</h1>
          <Link to={`/customer/services/${service.value}`}>Back to {service.name} providers</Link>
        </div>
      </main>
    )
  }

  if (selectedProvider) {
    return (
      <main className="service-marketplace-page">
        <div className="service-marketplace-wrap">
          <Link className="provider-back-link" to={`/customer/services/${service.value}`}>
            ← Back to Results
          </Link>
          <article className="provider-detail-card">
            <div className="provider-detail-main">
              <img className="provider-detail-photo" src={selectedProvider.image || undefined} alt={`${selectedProvider.name} profile`} />
              <div className="provider-detail-copy">
                <span className="provider-service-label">{service.name}</span>
                <div className="provider-name-row">
                  <h1>{selectedProvider.name}</h1>
                  <span className="provider-verified">✓ Verified</span>
                </div>
                <p className="provider-rating">
                  <span aria-hidden="true">★</span> <strong>{selectedProvider.rating}</strong>
                  <span>({selectedProvider.reviews} reviews)</span>
                </p>
                <p className="provider-description">
                  Trusted {service.name.toLowerCase()} with professional care and reliable service.
                </p>
                <div className="provider-stats">
                  <div><strong>{selectedProvider.experience}</strong><span>Years Experience</span></div>
                  <div><strong>{selectedProvider.customers}</strong><span>Happy Customers</span></div>
                  <div><strong>Flexible</strong><span>Appointment Slots</span></div>
                </div>
                <section className="provider-offerings" aria-labelledby="provider-offerings-title">
                  <h2 id="provider-offerings-title">Services Offered</h2>
                  <ul>
                    {service.offeredServices.map((offering) => (
                      <li key={offering}><span aria-hidden="true">✓</span>{offering}</li>
                    ))}
                  </ul>
                </section>
              </div>
              <aside className="provider-booking-panel">
                <span>Starting Price</span>
                <strong>{selectedProvider.price}<small> / visit</small></strong>
                <button
                  className={`provider-favorite-button ${favoriteProviderNames.includes(selectedProvider.name) ? 'is-favorite' : ''}`}
                  type="button"
                  onClick={() => toggleFavorite(selectedProvider.name)}
                  aria-label={`${favoriteProviderNames.includes(selectedProvider.name) ? 'Remove' : 'Add'} ${selectedProvider.name} ${favoriteProviderNames.includes(selectedProvider.name) ? 'from' : 'to'} favourites`}
                >
                  <span aria-hidden="true">♥</span>
                  {favoriteProviderNames.includes(selectedProvider.name) ? 'Saved to favourites' : 'Add to favourites'}
                </button>
                <Link className="provider-book-button" to="/register">Book Now</Link>
                <Link className="provider-message-button" to="/login">Message Provider</Link>
              </aside>
            </div>
            <section className="provider-about">
              <h2>About Us</h2>
              <p>
                {selectedProvider.name} is committed to delivering high-quality {service.name.toLowerCase()}.
                Their experienced team takes care of every visit with attention, clear communication,
                and a focus on your home.
              </p>
              <Link to={`/customer/services/${service.value}`}>View other {service.name.toLowerCase()} providers</Link>
            </section>
          </article>
        </div>
      </main>
    )
  }

  return (
    <main className="service-marketplace-page">
      <div className="service-marketplace-wrap">
        <Link className="provider-back-link" to="/#services">← Back to Services</Link>
        <header className="provider-results-heading">
          <img className="provider-results-image" src={service.image} alt={service.alt} />
          <div>
            <span className="provider-results-kicker">TRUSTED LOCAL PROFESSIONALS</span>
            <h1>{service.name}</h1>
            <p>Choose a verified provider for your home. Compare ratings, services, and starting prices.</p>
          </div>
        </header>
        <div className="provider-filter-toolbar">
          <button
            className="provider-filter-toggle"
            type="button"
            aria-expanded={showFilters}
            aria-controls="provider-filters"
            onClick={() => setShowFilters((show) => !show)}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M4 5h16l-6.2 7.1v5.1l-3.6 1.8v-6.9L4 5Z" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
            </svg>
            {showFilters ? 'Hide Filters' : 'Filter By'}
          </button>
        </div>
        <section
          className="provider-filters"
          id="provider-filters"
          aria-label="Filter providers"
          hidden={!showFilters}
        >
          <div className="provider-filter-heading">
            <div>
              <h2>Find the right provider</h2>
              <p>Adjust these demo filters to explore sample providers and appointment times.</p>
            </div>
            <span>{filteredProviders.length} of {providers.length} providers</span>
          </div>
          <div className="provider-filter-controls">
            <label>
              Location
              <input
                type="search"
                value={locationFilter}
                onChange={(event) => setLocationFilter(event.target.value)}
                placeholder="Area or city"
              />
            </label>
            <label>
              Nearby radius
              <select value={radiusFilter} onChange={(event) => setRadiusFilter(event.target.value)}>
                <option value="any">Any distance</option>
                <option value="5">Within 5 km</option>
                <option value="10">Within 10 km</option>
                <option value="25">Within 25 km</option>
              </select>
            </label>
            <label>
              Minimum rating
              <select value={ratingFilter} onChange={(event) => setRatingFilter(event.target.value)}>
                <option value="any">Any rating</option>
                <option value="4.5">4.5 and above</option>
                <option value="4.8">4.8 and above</option>
              </select>
            </label>
            <label>
              Appointment date
              <input
                type="date"
                min={today}
                value={dateFilter}
                onChange={(event) => setDateFilter(event.target.value || today)}
              />
            </label>
            <label>
              Availability
              <select value={availabilityFilter} onChange={(event) => setAvailabilityFilter(event.target.value)}>
                <option value="any">Show all providers</option>
                <option value="available">Available on this date</option>
              </select>
            </label>
          </div>
          <p className="provider-filter-note">Demo locations and provider schedules are sample data and can be connected to live availability later.</p>
        </section>
        {filteredProviders.length > 0 ? (
          <div className="provider-results-list">
            {filteredProviders.map((provider) => {
              const isAvailable = provider.availableWeekdays.includes(selectedWeekday)
              return (
                <Link
                  className="provider-result-card"
                  key={provider.id}
                  to={`/customer/services/${service.value}/${provider.id}`}
                >
                  <img className="provider-result-photo" src={provider.image || undefined} alt={`${provider.name} profile`} />
                  <div className="provider-result-copy">
                    <span className="provider-result-service">{service.name}</span>
                    <h2>{provider.name}<span className="provider-verified">✓ Verified</span></h2>
                    <p className="provider-rating">
                      <span aria-hidden="true">★</span> <strong>{provider.rating}</strong>
                      <span>({provider.reviews} reviews)</span>
                    </p>
                    <p className="provider-result-description">
                      Professional {service.name.toLowerCase()} with care and trust.
                    </p>
                    <p className="provider-location">
                      <span aria-hidden="true">⌖</span> {provider.locality}
                      <span>About {provider.distanceKm} km away</span>
                    </p>
                    <div className="provider-result-offerings">
                      {service.offeredServices.slice(0, 2).map((offering) => (
                        <span key={offering}>{offering}</span>
                      ))}
                    </div>
                    <div className="provider-available-slots">
                      <strong>{isAvailable ? 'Available slots' : 'No slots on this date'}</strong>
                      {isAvailable && provider.slots.map((slot) => <span key={slot}>{slot}</span>)}
                    </div>
                  </div>
                  <div className="provider-result-price">
                    <span>Starting from</span>
                    <strong>{provider.price}</strong>
                    <span className="provider-view-details">View details ↗</span>
                    <button
                      className={`provider-result-favorite ${favoriteProviderNames.includes(provider.name) ? 'is-favorite' : ''}`}
                      type="button"
                      onClick={(event) => {
                        event.preventDefault()
                        event.stopPropagation()
                        toggleFavorite(provider.name)
                      }}
                      aria-label={`${favoriteProviderNames.includes(provider.name) ? 'Remove' : 'Add'} ${provider.name} ${favoriteProviderNames.includes(provider.name) ? 'from' : 'to'} favourites`}
                    >
                      <span aria-hidden="true">♥</span>
                    </button>
                  </div>
                </Link>
              )
            })}
          </div>
        ) : (
          <div className="provider-empty-state">
            <h2>No providers match these filters</h2>
            <p>Try a wider nearby radius, another rating, or a different date or location.</p>
            <button
              type="button"
              onClick={() => {
                setLocationFilter('')
                setRadiusFilter('any')
                setRatingFilter('any')
                setDateFilter(today)
                setAvailabilityFilter('any')
              }}
            >
              Clear filters
            </button>
          </div>
        )}
      </div>
    </main>
  )
}
