import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import CustomerHeader from '../layouts/CustomerHeader'
import { fetchCatalogProviders, fetchCleaningPackages, type CatalogProvider, type CleaningCategory } from '../services/catalogApi'
import { addProviderCleaningCartItem } from '../services/customerApi'

type QuoteLocationState = {
  provider?: CatalogProvider
  date?: string
  slotTime?: string
  slotStart?: string
}

export default function CleaningQuotePage() {
  const { providerId } = useParams()
  const location = useLocation()
  const navigate = useNavigate()
  const state = (location.state || {}) as QuoteLocationState
  const [provider, setProvider] = useState<CatalogProvider | null>(state.provider || null)
  const [categories, setCategories] = useState<CleaningCategory[]>([])
  const [cleaningType, setCleaningType] = useState('')
  const [propertyType, setPropertyType] = useState('')
  const [bhk, setBhk] = useState('')
  const [squareFeet, setSquareFeet] = useState('')
  const [occupancy, setOccupancy] = useState('')
  const [furnishing, setFurnishing] = useState('')
  const [requirements, setRequirements] = useState('')
  const [notice, setNotice] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    fetchCleaningPackages()
      .then((data) => setCategories(data.categories))
      .catch(() => setCategories([]))
    if (!provider && providerId) {
      fetchCatalogProviders('cleaning')
        .then((providers) => setProvider(providers.find((item) => item.id === providerId) || null))
        .catch(() => setProvider(null))
    }
  }, [provider, providerId])

  const estimate = useMemo(() => {
    if (!provider || !bhk || !squareFeet) return null
    const sqft = Number(squareFeet)
    let base = 0
    let threshold = 0
    let extra = 0
    if (bhk === '1 BHK') { base = provider.cleaning1BhkPrice || 0; threshold = provider.cleaning1BhkSqft; extra = provider.cleaning1BhkExtraPerSqft }
    if (bhk === '2 BHK') { base = provider.cleaning2BhkPrice || 0; threshold = provider.cleaning2BhkSqft; extra = provider.cleaning2BhkExtraPerSqft }
    if (bhk === '3 BHK') { base = provider.cleaning3BhkPrice || 0; threshold = provider.cleaning3BhkSqft; extra = provider.cleaning3BhkExtraPerSqft }
    if (bhk === '4 BHK' || bhk === '5 BHK') {
      let amount = sqft * (provider.cleaningSqftPrice || 0)
      if (propertyType === 'Villa') amount *= 1.15
      if (occupancy === 'Occupied') amount *= 1.08
      if (furnishing === 'Furnished') amount *= 1.10
      const category = categories.find((item) => item.id === cleaningType)
      if (category?.slug.includes('bathroom')) amount *= 0.85
      if (category?.slug.includes('kitchen')) amount *= 0.90
      return Math.round(amount)
    }
    const extraSqft = Math.max(0, sqft - threshold)
    let amount = base + extraSqft * extra
    if (propertyType === 'Villa') amount *= 1.15
    if (occupancy === 'Occupied') amount *= 1.08
    if (furnishing === 'Furnished') amount *= 1.10
    const category = categories.find((item) => item.id === cleaningType)
    if (category?.slug.includes('bathroom')) amount *= 0.85
    if (category?.slug.includes('kitchen')) amount *= 0.90
    return Math.round(amount)
  }, [provider, bhk, squareFeet, propertyType, occupancy, furnishing, cleaningType, categories])

  const priceDetails = useMemo(() => {
    if (!provider) return null
    const sqft = Number(squareFeet)
    let base = 0
    let threshold = 0
    let extraPerSqft = 0

    if (bhk === '1 BHK') {
      base = provider.cleaning1BhkPrice || 0
      threshold = provider.cleaning1BhkSqft
      extraPerSqft = provider.cleaning1BhkExtraPerSqft
    } else if (bhk === '2 BHK') {
      base = provider.cleaning2BhkPrice || 0
      threshold = provider.cleaning2BhkSqft
      extraPerSqft = provider.cleaning2BhkExtraPerSqft
    } else if (bhk === '3 BHK') {
      base = provider.cleaning3BhkPrice || 0
      threshold = provider.cleaning3BhkSqft
      extraPerSqft = provider.cleaning3BhkExtraPerSqft
    } else if (bhk === '4 BHK' || bhk === '5 BHK') {
      const baseAmount = sqft ? sqft * (provider.cleaningSqftPrice || 0) : 0
      let adjustedAmount = baseAmount
      if (propertyType === 'Villa') adjustedAmount *= 1.15
      if (occupancy === 'Occupied') adjustedAmount *= 1.08
      if (furnishing === 'Furnished') adjustedAmount *= 1.10
      const category = categories.find((item) => item.id === cleaningType)
      if (category?.slug.includes('bathroom')) adjustedAmount *= 0.85
      if (category?.slug.includes('kitchen')) adjustedAmount *= 0.90
      return {
        baseAmount,
        areaCharge: 0,
        adjustments: Math.round(adjustedAmount - baseAmount),
        extraSqft: 0,
        extraPerSqft: provider.cleaningSqftPrice || 0,
      }
    }

    const extraSqft = sqft > threshold ? sqft - threshold : 0
    const areaCharge = extraSqft * extraPerSqft
    let adjustments = 0
    let adjustedAmount = base + areaCharge
    if (propertyType === 'Villa') adjustedAmount *= 1.15
    if (occupancy === 'Occupied') adjustedAmount *= 1.08
    if (furnishing === 'Furnished') adjustedAmount *= 1.10
    const category = categories.find((item) => item.id === cleaningType)
    if (category?.slug.includes('bathroom')) adjustedAmount *= 0.85
    if (category?.slug.includes('kitchen')) adjustedAmount *= 0.90
    adjustments = Math.round(adjustedAmount - (base + areaCharge))

    return { baseAmount: base, areaCharge, adjustments, extraSqft, extraPerSqft }
  }, [provider, bhk, squareFeet, propertyType, occupancy, furnishing, cleaningType, categories])

  function submitQuote() {
    if (!provider || !cleaningType || !propertyType || !bhk || !squareFeet || !occupancy || !furnishing) {
      setNotice('Please complete all required details.')
      return
    }
    if (provider.id.startsWith('demo-')) {
      setNotice('Demo quote request submitted successfully.')
      window.setTimeout(() => navigate('/customer/dashboard'), 700)
      return
    }
    const category = categories.find((item) => item.id === cleaningType)
    setSubmitting(true)
    addProviderCleaningCartItem({
      providerProfileId: provider.id,
      categorySlug: category?.slug || 'cleaning',
      propertySize: bhk,
      squareFeet: Number(squareFeet),
      calculatedPrice: estimate || 0,
      duties: provider.cleaningDuties,
      propertyType: propertyType as 'Apartment' | 'Villa',
      occupancyStatus: occupancy as 'Occupied' | 'Empty',
      furnishingStatus: furnishing as 'Furnished' | 'Not furnished',
      preferredStartAt: state.date && state.slotStart
        ? new Date(`${state.date}T${state.slotStart}:00`).toISOString()
        : undefined,
      customerRequirements: requirements,
    })
      .then((data) => {
        window.dispatchEvent(new CustomEvent('cleanpro-cart-updated', { detail: data.items }))
        navigate('/checkout')
      })
      .catch((error) => setNotice(error instanceof Error ? error.message : 'Unable to submit request'))
      .finally(() => setSubmitting(false))
  }

  if (!provider) {
    return (
      <main className="cleaning-quote-page">
        <CustomerHeader />
        <div className="cleaning-quote-loading">Loading cleaning partner…</div>
      </main>
    )
  }

  return (
    <main className="cleaning-quote-page">
      <CustomerHeader />
      <div className="cleaning-quote-wrap">
        <Link className="cleaning-quote-back" to="/customer/services/cleaning">← Back to available partners</Link>
        <div className="cleaning-quote-layout">
          <section className="cleaning-quote-form-card">
            <header className="cleaning-quote-heading">
              <span>REQUEST A QUOTE</span>
              <h1>Tell us about your cleaning</h1>
              <p>Share the property details below. The cleaning partner will review and send a final quote.</p>
            </header>

            <div className="cleaning-quote-section">
              <div className="cleaning-quote-section-title"><span>1</span><div><strong>Cleaning type</strong><small>What would you like cleaned?</small></div></div>
              <div className="cleaning-quote-option-grid cleaning-quote-service-grid">
                {categories.map((category) => (
                  <button type="button" key={category.id} className={cleaningType === category.id ? 'is-selected' : ''} onClick={() => setCleaningType(category.id)}>
                    <span>{category.slug.includes('kitchen') ? '◫' : category.slug.includes('bathroom') ? '◉' : '⌂'}</span>
                    <strong>{category.name}</strong>
                    <small>{category.description || 'Custom quote'}</small>
                  </button>
                ))}
              </div>
            </div>

            <div className="cleaning-quote-section">
              <div className="cleaning-quote-section-title"><span>2</span><div><strong>Property details</strong><small>Help us estimate the work accurately</small></div></div>
              <div className="cleaning-quote-property-grid">
                <fieldset><legend>Property type</legend><div>{['Apartment', 'Villa'].map((option) => <button type="button" key={option} className={propertyType === option ? 'is-selected' : ''} onClick={() => setPropertyType(option)}>{option}</button>)}</div></fieldset>
                <fieldset><legend>Bedrooms</legend><div>{['1 BHK', '2 BHK', '3 BHK', '4 BHK', '5 BHK'].map((option) => <button type="button" key={option} className={bhk === option ? 'is-selected' : ''} onClick={() => setBhk(option)}>{option}</button>)}</div></fieldset>
                <fieldset><legend>Occupancy</legend><div>{['Occupied', 'Empty'].map((option) => <button type="button" key={option} className={occupancy === option ? 'is-selected' : ''} onClick={() => setOccupancy(option)}>{option}</button>)}</div></fieldset>
                <fieldset><legend>Furnishing</legend><div>{['Furnished', 'Not furnished'].map((option) => <button type="button" key={option} className={furnishing === option ? 'is-selected' : ''} onClick={() => setFurnishing(option)}>{option}</button>)}</div></fieldset>
              </div>
              <label className="cleaning-quote-area">
                <span>Total property area</span>
                <div><input type="number" min="1" value={squareFeet} onChange={(event) => setSquareFeet(event.target.value)} placeholder="Enter square feet" /><small>sq. ft.</small></div>
              </label>
              <label className="cleaning-quote-requirements">
                <span>Additional requirements <small>Optional</small></span>
                <textarea value={requirements} onChange={(event) => setRequirements(event.target.value)} placeholder="Mention stains, pets, parking, fragile items or site access" />
              </label>
            </div>
          </section>

          <aside className="cleaning-quote-summary">
            <div className="cleaning-quote-provider">
              <img src={provider.image || undefined} alt={provider.name} />
              <div><span>SELECTED PARTNER</span><strong>{provider.name}</strong><small>★ {provider.rating.toFixed(1)} · {provider.reviews} reviews</small></div>
            </div>
            <div className="cleaning-quote-schedule">
              <span>Preferred time</span>
              <strong>{state.date || 'Not selected'} · {state.slotTime || 'Time not selected'}</strong>
            </div>
            <div className="cleaning-quote-estimate">
              <div className="cleaning-quote-estimate-heading">
                <span>Price details</span>
                <strong>{estimate ? `₹${estimate.toLocaleString('en-IN')}` : '₹0'}</strong>
              </div>
              <div className="cleaning-quote-price-row">
                <span>Base cleaning rate</span>
                <b>₹{(priceDetails?.baseAmount || 0).toLocaleString('en-IN')}</b>
              </div>
              {priceDetails && priceDetails.extraSqft > 0 && (
                <div className="cleaning-quote-price-row">
                  <span>Extra area ({priceDetails.extraSqft} sq. ft. × ₹{priceDetails.extraPerSqft}/sq. ft.)</span>
                  <b>₹{priceDetails.areaCharge.toLocaleString('en-IN')}</b>
                </div>
              )}
              {priceDetails && priceDetails.adjustments !== 0 && (
                <div className="cleaning-quote-price-row">
                  <span>Property adjustments</span>
                  <b>{priceDetails.adjustments > 0 ? '+' : ''}₹{priceDetails.adjustments.toLocaleString('en-IN')}</b>
                </div>
              )}
              <div className="cleaning-quote-price-total">
                <span>Estimated total</span>
                <strong>{estimate ? `₹${estimate.toLocaleString('en-IN')}` : 'Select details'}</strong>
              </div>
              <small>This is an estimate. The partner confirms the final quote.</small>
            </div>
            {notice && <p className="cleaning-quote-notice" role="status">{notice}</p>}
            <button type="button" className="cleaning-quote-submit" disabled={submitting} onClick={submitQuote}>
              {submitting ? 'Submitting…' : 'Send quote request'} <span>→</span>
            </button>
            <p className="cleaning-quote-no-payment">No payment required at this stage</p>
          </aside>
        </div>
      </div>
    </main>
  )
}
