import { useEffect, useMemo, useState } from 'react'
import { useLocation } from 'react-router-dom'
import {
  createProviderSupportTicket,
  declineProviderRequest,
  fetchProviderAvailability,
  fetchProviderDashboard,
  fetchProviderEarnings,
  fetchProviderJobs,
  fetchProviderPayout,
  fetchProviderProfile,
  fetchProviderRequests,
  fetchProviderReviews,
  fetchProviderServices,
  sendProviderQuote,
  updateProviderAvailability,
  updateProviderJobStatus,
  updateProviderPayout,
  updateProviderProfile,
  updateProviderServices,
  type ProviderAvailability,
  type ProviderJob,
  type ProviderRequest,
  type ProviderService,
} from '../services/providerApi'

const navItems = [
  ['overview', 'Overview'],
  ['requests', 'Booking requests'],
  ['jobs', 'My jobs'],
  ['services', 'Services & pricing'],
  ['availability', 'Availability & area'],
  ['earnings', 'Earnings & payouts'],
  ['reviews', 'Reviews & ratings'],
  ['profile', 'Business profile'],
  ['support', 'Help & support'],
] as const

type Tab = (typeof navItems)[number][0]

const cleaningDutyOptions = [
  'Kitchen deep cleaning',
  'Bathroom and toilet cleaning',
  'Floor sweeping and mopping',
  'Dusting and vacuuming',
  'Cabinet and appliance exterior cleaning',
  'Bedroom and wardrobe cleaning',
  'Living room and ceiling wall cleaning',
  'Window and door cleaning',
  'Carpet and upholstery cleaning',
  'Stain and hard-water removal',
]

const initialRequests = [
  { id: 'CP-2051', title: 'Full home cleaning', distance: '4.2 km', schedule: 'Today, 2 PM–5 PM', details: '2 BHK · Kitchen and two bathrooms', payout: '₹1,250', note: 'Customer address and contact details are shared after acceptance.' },
  { id: 'CP-2052', title: 'Bathroom deep cleaning', distance: '2.5 km', schedule: 'Tomorrow, 9 AM–11 AM', details: '2 bathrooms · Hard-water stain removal', payout: '₹550', note: 'Customer address and contact details are shared after acceptance.' },
  { id: 'CP-2053', title: 'Sofa & upholstery', distance: '6 km', schedule: 'Friday, 1 PM–3 PM', details: '5-seater sofa', payout: '₹800', note: 'Customer address and contact details are shared after acceptance.' },
]

export default function ProviderPortalPage() {
  const location = useLocation()
  const routeTab = location.pathname.split('/provider/')[1] as Tab | undefined
  const [activeTab, setActiveTab] = useState<Tab>(routeTab || 'overview')
  const [requests, setRequests] = useState(initialRequests)
  const [jobFilter, setJobFilter] = useState('all')
  const [earningsPeriod, setEarningsPeriod] = useState('This month')
  const [providerServices, setProviderServices] = useState<ProviderService[]>([])
  const [serviceSaveNotice, setServiceSaveNotice] = useState('')
  const [dashboard, setDashboard] = useState<{ requestCount: number; upcomingJobs: Array<Record<string, unknown>>; earnings: { gross: number; completedJobs: number }; reviews: { average: number; total: number }; profile: Record<string, unknown> } | null>(null)
  const [apiRequests, setApiRequests] = useState<ProviderRequest[]>([])
  const [apiJobs, setApiJobs] = useState<ProviderJob[]>([])
  const [availability, setAvailability] = useState<ProviderAvailability>({
    isAcceptingBookings: true,
    workStartTime: '09:00',
    workEndTime: '18:00',
    timezone: 'Asia/Kolkata',
    baseLocation: '',
    serviceRadiusKm: 10,
    workingDays: [1, 2, 3, 4, 5],
  })
  const [earnings, setEarnings] = useState<{ gross: number; payout: number; completedJobs: number; pendingRequests: number } | null>(null)
  const [payout, setPayout] = useState<{ account: Record<string, unknown> | null; transactions: Array<Record<string, unknown>> }>({ account: null, transactions: [] })
  const [reviewData, setReviewData] = useState<{ summary: { average: number; total: number; five_star: number }; reviews: Array<Record<string, unknown>> } | null>(null)
  const [profile, setProfile] = useState<{ business_name: string; contact_person_name: string | null; business_description: string | null; base_location: string | null; review_status: string } | null>(null)
  const [portalNotice, setPortalNotice] = useState('')
  const [quoteDraft, setQuoteDraft] = useState<Record<string, { amount: string; note: string }>>({})

  useEffect(() => {
    Promise.all([
      fetchProviderDashboard(),
      fetchProviderRequests(),
      fetchProviderJobs(),
      fetchProviderServices(),
      fetchProviderAvailability(),
      fetchProviderProfile(),
    ]).then(([dashboardData, requestsData, jobsData, servicesData, availabilityData, profileData]) => {
      setDashboard(dashboardData)
      setApiRequests(requestsData.requests)
      setApiJobs(jobsData.jobs)
      setProviderServices(servicesData.services)
      setAvailability(availabilityData.availability)
      setProfile(profileData.profile)
    }).catch((error) => setPortalNotice(error instanceof Error ? error.message : 'Unable to load provider data'))
  }, [])

  useEffect(() => {
    const nextTab = location.pathname.split('/provider/')[1] as Tab | undefined
    if (nextTab && navItems.some(([tab]) => tab === nextTab)) setActiveTab(nextTab)
  }, [location.pathname])

  useEffect(() => {
    if (activeTab === 'earnings') {
      fetchProviderEarnings(earningsPeriod === 'Today' ? 'today' : earningsPeriod === 'This week' ? 'week' : 'month')
        .then(setEarnings)
        .catch((error) => setPortalNotice(error instanceof Error ? error.message : 'Unable to load earnings'))
      fetchProviderPayout().then(setPayout).catch(() => setPayout({ account: null, transactions: [] }))
    }
    if (activeTab === 'reviews') {
      fetchProviderReviews().then(setReviewData).catch((error) => setPortalNotice(error instanceof Error ? error.message : 'Unable to load reviews'))
    }
  }, [activeTab, earningsPeriod])

  function updateProviderService(serviceCatalogId: string, patch: Partial<ProviderService>) {
    setProviderServices((current) => current.map((service) => (
      service.serviceCatalogId === serviceCatalogId ? { ...service, ...patch } : service
    )))
  }

  function saveProviderServices() {
    updateProviderServices(providerServices)
      .then((data) => setServiceSaveNotice(data.message))
      .catch((error) => setServiceSaveNotice(error instanceof Error ? error.message : 'Unable to save services'))
  }

  const greeting = useMemo(() => {
    const hour = new Date().getHours()
    return hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'
  }, [])

  const selectTab = (tab: Tab) => {
    setActiveTab(tab)
    window.history.replaceState({}, '', tab === 'overview' ? '/provider' : `/provider/${tab}`)
  }

  const declineRequest = (id: string) => {
    declineProviderRequest(id)
      .then(() => {
        setApiRequests((current) => current.filter((request) => request.id !== id))
        setRequests((current) => current.filter((request) => request.id !== id))
        setPortalNotice('Booking declined')
      })
      .catch((error) => setPortalNotice(error instanceof Error ? error.message : 'Unable to decline booking'))
  }

  const jobs = [
    { id: 'CP-2041', service: 'Full home cleaning', schedule: 'Today, 2 PM', amount: '₹1,250', status: 'Accepted', kind: 'upcoming' },
    { id: 'CP-2038', service: 'Kitchen cleaning', schedule: 'Today, 11 AM', amount: '₹700', status: 'In progress', kind: 'active' },
    { id: 'CP-2032', service: 'Bathroom cleaning', schedule: 'Yesterday', amount: '₹550', status: 'Completed', kind: 'completed' },
  ]

  const visibleJobs = jobFilter === 'all' ? jobs : jobs.filter((job) => job.kind === jobFilter)

  return (
    <main className="provider-portal-page">
      <div className="provider-portal-shell">
        <aside className="provider-sidebar">
          <div className="provider-sidebar-brand">
            <span>CLEAN<span>PRO</span></span>
            <small>PROVIDER PORTAL</small>
          </div>
          <nav aria-label="Provider dashboard navigation">
            {navItems.map(([tab, label]) => (
              <button
                type="button"
                key={tab}
                className={activeTab === tab ? 'is-active' : ''}
                onClick={() => selectTab(tab)}
              >
                <span aria-hidden="true">
                  {tab === 'overview' ? '▦' : tab === 'requests' ? '✉' : tab === 'jobs' ? '▣' : tab === 'services' ? '⌂' : tab === 'availability' ? '◷' : tab === 'earnings' ? '₹' : tab === 'reviews' ? '★' : tab === 'profile' ? '♙' : '?'}
                </span>
                {label}
                {tab === 'requests' && <b>{apiRequests.length + (apiRequests.length === 0 ? requests.length : 0)}</b>}
              </button>
            ))}
          </nav>
        </aside>

        <section className="provider-content">
          {activeTab === 'overview' && (
            <>
              <header className="provider-page-heading">
                <div><span className="provider-kicker">SERVICE PROVIDER PORTAL</span><h1>{greeting}, {profile?.business_name || 'Provider Team'}</h1><p>Manage your services, bookings, schedule and earnings in one place.</p></div>
                <button className="provider-primary" type="button" onClick={() => selectTab('requests')}>View new requests</button>
              </header>

              <div className="provider-stats">
                <article><span>Monthly earnings</span><strong>₹{(dashboard?.earnings.gross || 0).toLocaleString('en-IN')}</strong><small>{dashboard?.earnings.completedJobs || 0} completed jobs</small></article>
                <article><span>Upcoming jobs</span><strong>{dashboard?.upcomingJobs.length || 0}</strong><small>Scheduled or requested</small></article>
                <article><span>New requests</span><strong>{dashboard?.requestCount ?? apiRequests.length}</strong><small>Awaiting your response</small></article>
                <article><span>Average rating</span><strong>{dashboard?.reviews.average || 0} ★</strong><small>{dashboard?.reviews.total || 0} customer reviews</small></article>
              </div>

              <div className="provider-grid-two">
                <section className="provider-card"><div className="provider-section-title"><h2>Upcoming bookings</h2><button type="button" onClick={() => selectTab('jobs')}>All jobs</button></div>
                  <div className="provider-booking-row"><div><b>Full home cleaning · CP-2041</b><p>Today · 2:00 PM–5:00 PM · 2 BHK</p></div><span>Accepted</span></div>
                  <div className="provider-booking-row"><div><b>Bathroom cleaning · CP-2045</b><p>Tomorrow · 10:00 AM · 2 bathrooms</p></div><span>Scheduled</span></div>
                </section>
                <section className="provider-card"><h2>Quick actions</h2><div className="provider-actions"><button type="button" className="provider-primary" onClick={() => selectTab('requests')}>Review requests →</button><button type="button" onClick={() => selectTab('availability')}>Update availability →</button><button type="button" onClick={() => selectTab('services')}>Edit services & prices →</button><button type="button" onClick={() => selectTab('earnings')}>View payout details →</button></div><div className="provider-notice">Keep your availability and service area up to date to receive relevant booking requests.</div></section>
              </div>
            </>
          )}

          {activeTab === 'requests' && (
            <>
              <div className="provider-page-heading"><div><h1>Booking requests</h1><p>Review each request and accept or decline based on your schedule.</p></div><span className="provider-count">{apiRequests.length + (apiRequests.length === 0 ? requests.length : 0)} awaiting response</span></div>
              {portalNotice && <div className="provider-notice" role="status">{portalNotice}</div>}
              {(apiRequests.length + requests.length) === 0 ? <div className="provider-empty">No pending booking requests.</div> : <>
                {apiRequests.map((request) => (
                  <article className="provider-request" key={request.id}>
                    <div className="provider-request-head"><h2>{request.serviceName} <small>New</small></h2><b>₹{request.estimatedPayout.toLocaleString('en-IN')} estimated payout</b></div>
                    <p className="provider-muted">{request.bookingNumber} · {new Date(request.scheduleStart).toLocaleString()} · {request.propertySize || 'Property size not provided'}</p>
                    {request.customerNote && <div className="provider-notice">{request.customerNote}</div>}
                    <div className="provider-card" style={{ marginTop: 12 }}>
                      <h2>Send quote</h2>
                      <label>Quote amount
                        <input type="number" min="1" value={quoteDraft[request.id]?.amount || ''} onChange={(event) => setQuoteDraft((current) => ({ ...current, [request.id]: { amount: event.target.value, note: current[request.id]?.note || '' } }))} />
                      </label>
                      <label>Scope / work details
                        <textarea value={quoteDraft[request.id]?.note || ''} onChange={(event) => setQuoteDraft((current) => ({ ...current, [request.id]: { amount: current[request.id]?.amount || '', note: event.target.value } }))} placeholder="Describe the work, inclusions and any site-inspection requirement" />
                      </label>
                      <div className="provider-actions">
                        <button type="button" className="provider-primary" onClick={() => {
                          const draft = quoteDraft[request.id]
                          if (!draft?.amount || !draft.note) {
                            setPortalNotice('Enter the quote amount and work details')
                            return
                          }
                          sendProviderQuote(request.id, { amount: Number(draft.amount), note: draft.note }).then((data) => {
                            setPortalNotice(data.message)
                            setApiRequests((current) => current.filter((item) => item.id !== request.id))
                          }).catch((error) => setPortalNotice(error instanceof Error ? error.message : 'Unable to send quote'))
                        }}>Send quote</button>
                        <button type="button" onClick={() => declineRequest(request.id)}>Decline request</button>
                      </div>
                    </div>
                  </article>
                ))}
              </>}
              {apiRequests.length === 0 && requests.map((request) => (
                <article className="provider-request" key={request.id}><div className="provider-request-head"><h2>{request.title} <small>Demo</small></h2><b>{request.payout} estimated payout</b></div><p className="provider-muted">{request.id} · {request.schedule} · {request.details}</p><div className="provider-notice">{request.note}</div></article>
              ))}
            </>
          )}

          {activeTab === 'jobs' && (
            <><div className="provider-page-heading"><div><h1>My jobs</h1><p>Track accepted bookings and update their progress.</p></div><select value={jobFilter} onChange={(event) => {
              setJobFilter(event.target.value)
              const status = event.target.value === 'all' ? '' : event.target.value
              fetchProviderJobs(status).then((data) => setApiJobs(data.jobs)).catch((error) => setPortalNotice(error instanceof Error ? error.message : 'Unable to load jobs'))
            }}><option value="all">All jobs</option><option value="upcoming">Upcoming</option><option value="active">Active</option><option value="completed">Completed</option></select></div>
              {portalNotice && <div className="provider-notice" role="status">{portalNotice}</div>}
              <div className="provider-card provider-table-wrap"><table><thead><tr><th>Booking</th><th>Schedule</th><th>Amount</th><th>Status</th><th>Action</th></tr></thead><tbody>
                {apiJobs.map((job) => <tr key={job.id}><td><b>{job.bookingNumber}</b><br /><small>{job.serviceName}</small></td><td>{new Date(job.scheduleStart).toLocaleString()}</td><td>₹{job.grossAmount.toLocaleString('en-IN')}</td><td><span className="provider-status">{job.jobStatus}</span></td><td><select aria-label={`Update ${job.bookingNumber}`} defaultValue={job.jobStatus} onChange={(event) => updateProviderJobStatus(job.id, event.target.value).then(() => fetchProviderJobs().then((data) => setApiJobs(data.jobs))).catch((error) => setPortalNotice(error instanceof Error ? error.message : 'Unable to update job'))}>
                  {['scheduled','on_the_way','arrived','in_progress','completed','cancelled'].map((status) => <option key={status} value={status}>{status.replaceAll('_',' ')}</option>)}
                </select></td></tr>)}
                {apiJobs.length === 0 && visibleJobs.map((job) => <tr key={job.id}><td><b>{job.id}</b><br /><small>{job.service}</small></td><td>{job.schedule}</td><td>{job.amount}</td><td><span className="provider-status">{job.status}</span></td><td><button type="button" disabled>Demo</button></td></tr>)}
              </tbody></table></div>
              <div className="provider-notice">Typical job stages: Accepted → On the way → Arrived → Service in progress → Completed.</div>
            </>
          )}

          {activeTab === 'services' && (
            <>
              <div className="provider-page-heading">
                <div><h1>Services & pricing</h1><p>Choose the cleaning packages you offer and set your exact customer-facing rates.</p></div>
                <button type="button" className="provider-primary" onClick={saveProviderServices}>Save changes</button>
              </div>
              {serviceSaveNotice && <div className="provider-notice" role="status">{serviceSaveNotice}</div>}
              {providerServices.map((service) => {
                const cleaning = service.slug.includes('clean')
                return (
                  <div className="provider-card provider-pricing-card" key={service.serviceCatalogId}>
                    <div className="provider-pricing-head">
                      <div>
                        <b>{service.name}</b>
                        <small>{cleaning ? 'BHK and area-based cleaning pricing' : service.quoteRequired ? 'Quote required' : 'Starting price'}</small>
                      </div>
                      <label className="provider-offer-toggle">
                        <input
                          type="checkbox"
                          checked={service.isActive}
                          onChange={(event) => updateProviderService(service.serviceCatalogId, { isActive: event.target.checked })}
                        />
                        Offer
                      </label>
                    </div>
                    <div className="provider-area-config">
                      <div><strong>Square-feet increase rules</strong><small>Set the standard area and extra charge for each BHK type.</small></div>
                      {[
                        ['1 BHK', 'cleaning1BhkSqft', 'cleaning1BhkExtraPerSqft'],
                        ['2 BHK', 'cleaning2BhkSqft', 'cleaning2BhkExtraPerSqft'],
                        ['3 BHK', 'cleaning3BhkSqft', 'cleaning3BhkExtraPerSqft'],
                      ].map(([label, sqftField, extraField]) => (
                        <div className="provider-area-rule" key={label}>
                          <strong>{label}</strong>
                          <label>
                            <span>Standard area</span>
                            <div className="provider-rate-input"><input
                              type="number"
                              min="1"
                              value={service[sqftField as 'cleaning1BhkSqft' | 'cleaning2BhkSqft' | 'cleaning3BhkSqft']}
                              onChange={(event) => updateProviderService(service.serviceCatalogId, { [sqftField]: Number(event.target.value) })}
                            /><small>sq. ft.</small></div>
                          </label>
                          <label>
                            <span>Additional charge</span>
                            <div className="provider-rate-input"><span>₹</span><input
                              type="number"
                              min="0"
                              step="0.01"
                              value={service[extraField as 'cleaning1BhkExtraPerSqft' | 'cleaning2BhkExtraPerSqft' | 'cleaning3BhkExtraPerSqft']}
                              onChange={(event) => updateProviderService(service.serviceCatalogId, { [extraField]: Number(event.target.value) })}
                            /><small>/ sq. ft.</small></div>
                          </label>
                        </div>
                      ))}
                    </div>
                    {cleaning ? (
                      <>
                      <div className="provider-bhk-grid">
                        {[
                          ['1 BHK', 'cleaning1BhkPrice'],
                          ['2 BHK', 'cleaning2BhkPrice'],
                          ['3 BHK', 'cleaning3BhkPrice'],
                        ].map(([label, field]) => (
                          <label key={label}>
                            <span>{label}</span>
                            <div className="provider-rate-input"><span>₹</span><input
                              type="number"
                              min="0"
                              value={service[field as 'cleaning1BhkPrice' | 'cleaning2BhkPrice' | 'cleaning3BhkPrice']}
                              onChange={(event) => updateProviderService(service.serviceCatalogId, { [field]: Number(event.target.value) })}
                            /></div>
                          </label>
                        ))}
                        <label>
                          <span>4 BHK &amp; 5 BHK</span>
                          <div className="provider-rate-input"><span>₹</span><input
                            type="number"
                            min="0"
                            step="0.01"
                            value={service.cleaningSqftPrice}
                            onChange={(event) => updateProviderService(service.serviceCatalogId, { cleaningSqftPrice: Number(event.target.value) })}
                          /><small>/ sq. ft.</small></div>
                        </label>
                      </div>
                      <div className="provider-duties-editor">
                        <div><strong>Cleaning duties included</strong><small>Select everything your team will provide.</small></div>
                        <div className="provider-duty-options">
                          {cleaningDutyOptions.map((duty) => {
                            const selected = (service.cleaningDuties || []).includes(duty)
                            return (
                              <button
                                type="button"
                                key={duty}
                                className={selected ? 'is-selected' : ''}
                                aria-pressed={selected}
                                onClick={() => updateProviderService(service.serviceCatalogId, {
                                  cleaningDuties: selected
                                    ? (service.cleaningDuties || []).filter((item) => item !== duty)
                                    : [...(service.cleaningDuties || []), duty],
                                })}
                              >
                                <span>{selected ? '✓' : '+'}</span>{duty}
                              </button>
                            )
                          })}
                        </div>
                      </div>
                      </>
                    ) : (
                      <div className="provider-simple-rate">
                        <label>
                          <span>Starting price</span>
                          <div className="provider-rate-input"><span>₹</span><input
                            type="number"
                            min="0"
                            value={service.startingPrice}
                            onChange={(event) => updateProviderService(service.serviceCatalogId, { startingPrice: Number(event.target.value) })}
                          /></div>
                        </label>
                        <label className="provider-offer-toggle">
                          <input
                            type="checkbox"
                            checked={service.quoteRequired}
                            onChange={(event) => updateProviderService(service.serviceCatalogId, { quoteRequired: event.target.checked })}
                          />
                          Quote required
                        </label>
                      </div>
                    )}
                  </div>
                )
              })}
              {providerServices.length === 0 && <div className="provider-empty">Loading services and pricing…</div>}
            </>
          )}

          {activeTab === 'availability' && (
            <><div className="provider-page-heading"><div><h1>Availability & service area</h1><p>Control when and where customers can send requests.</p></div></div>
              {portalNotice && <div className="provider-notice" role="status">{portalNotice}</div>}
              <div className="provider-grid-two"><section className="provider-card"><h2>Availability status</h2><label className="provider-switch-row"><b>Accepting new bookings</b><input type="checkbox" checked={availability.isAcceptingBookings} onChange={(event) => setAvailability((current) => ({ ...current, isAcceptingBookings: event.target.checked }))} /></label><h2>Working days</h2><select multiple size={7} value={availability.workingDays.map(String)} onChange={(event) => setAvailability((current) => ({ ...current, workingDays: Array.from(event.currentTarget.selectedOptions).map((option) => Number(option.value)) }))}>{['1','2','3','4','5','6','7'].map((day, index) => <option key={day} value={day}>{['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'][index]}</option>)}</select><div className="provider-time-row"><label>From<input type="time" value={availability.workStartTime || '09:00'} onChange={(event) => setAvailability((current) => ({ ...current, workStartTime: event.target.value }))} /></label><label>To<input type="time" value={availability.workEndTime || '18:00'} onChange={(event) => setAvailability((current) => ({ ...current, workEndTime: event.target.value }))} /></label></div></section>
                <section className="provider-card"><h2>Service area</h2><label>Base location<input value={availability.baseLocation} onChange={(event) => setAvailability((current) => ({ ...current, baseLocation: event.target.value }))} /></label><label>Maximum travel radius<select value={availability.serviceRadiusKm} onChange={(event) => setAvailability((current) => ({ ...current, serviceRadiusKm: Number(event.target.value) }))}>{[5,10,15,20,25].map((radius) => <option key={radius} value={radius}>{radius} km</option>)}</select></label><div className="provider-notice">Only show customer requests that fall within your selected service area.</div><button type="button" className="provider-primary" onClick={() => updateProviderAvailability(availability).then((data) => setPortalNotice(data.message)).catch((error) => setPortalNotice(error instanceof Error ? error.message : 'Unable to save availability'))}>Save availability</button></section></div>
            </>
          )}

          {activeTab === 'earnings' && (
            <><div className="provider-page-heading"><div><h1>Earnings & payouts</h1><p>Understand earnings, fees and payout status.</p></div></div>
              <div className="provider-period"><button type="button" className={earningsPeriod === 'Today' ? 'is-active' : ''} onClick={() => setEarningsPeriod('Today')}>Today</button><button type="button" className={earningsPeriod === 'This week' ? 'is-active' : ''} onClick={() => setEarningsPeriod('This week')}>This week</button><button type="button" className={earningsPeriod === 'This month' ? 'is-active' : ''} onClick={() => setEarningsPeriod('This month')}>This month</button></div>
              {portalNotice && <div className="provider-notice" role="status">{portalNotice}</div>}
              <div className="provider-stats"><article><span>Gross earnings</span><strong>₹{(earnings?.gross || 0).toLocaleString('en-IN')}</strong></article><article><span>Provider payout</span><strong>₹{(earnings?.payout || 0).toLocaleString('en-IN')}</strong></article><article><span>Completed jobs</span><strong>{earnings?.completedJobs || 0}</strong></article><article><span>Pending requests</span><strong>{earnings?.pendingRequests || 0}</strong></article></div>
              <div className="provider-card provider-table-wrap"><h2>Recent transactions</h2><table><thead><tr><th>Date</th><th>Status</th><th>Gross</th><th>Fee</th><th>Your payout</th></tr></thead><tbody>{payout.transactions.map((transaction: Record<string, unknown>) => <tr key={String(transaction.id)}><td>{transaction.created_at ? new Date(String(transaction.created_at)).toLocaleDateString() : '-'}</td><td>{String(transaction.status)}</td><td>₹{Number(transaction.gross_amount || 0).toLocaleString('en-IN')}</td><td>₹{Number(transaction.platform_fee || 0).toLocaleString('en-IN')}</td><td><b>₹{Number(transaction.payout_amount || 0).toLocaleString('en-IN')}</b></td></tr>)}</tbody></table>{payout.transactions.length === 0 && <div className="provider-empty">No payout transactions yet.</div>}</div>
              <div className="provider-card"><h2>Payout method</h2>{payout.account ? <p>{String(payout.account.account_type).toUpperCase()} · {String(payout.account.account_mask)}</p> : <p>No payout account saved.</p>}<label>Bank account or UPI ID<input id="payout-account-value" placeholder="Bank account / UPI ID" /></label><button type="button" className="provider-primary" onClick={() => {
                const input = document.getElementById('payout-account-value') as HTMLInputElement | null
                const value = input?.value.trim() || ''
                if (!value) return setPortalNotice('Enter a bank account or UPI ID')
                const accountType = value.includes('@') ? 'upi' : 'bank'
                updateProviderPayout(accountType, value.slice(-4), value).then((data) => setPortalNotice(data.message)).catch((error) => setPortalNotice(error instanceof Error ? error.message : 'Unable to save payout method'))
              }}>Save payout details</button></div>
            </>
          )}

          {activeTab === 'reviews' && (
            <><div className="provider-page-heading"><div><h1>Reviews & ratings</h1><p>Feedback customers have left about your service.</p></div><strong className="provider-rating">{reviewData?.summary.average || 0} ★</strong></div><div className="provider-stats"><article><strong>{reviewData?.summary.average || 0}/5</strong><span>Average rating</span></article><article><strong>{reviewData?.summary.total || 0}</strong><span>Total reviews</span></article><article><strong>{reviewData?.summary.five_star || 0}</strong><span>5-star ratings</span></article></div><div className="provider-card">{reviewData?.reviews.map((review: Record<string, unknown>) => <div className="provider-review" key={String(review.id)}><b>{'★'.repeat(Number(review.rating))}{'☆'.repeat(5 - Number(review.rating))} {String(review.first_name || '')} {String(review.last_name || '')}</b><p>{String(review.comment || 'No written comment.')}</p><small>{String(review.service_name || 'Cleaning service')} · {review.created_at ? new Date(String(review.created_at)).toLocaleDateString() : ''}</small></div>)}{(!reviewData || reviewData.reviews.length === 0) && <div className="provider-empty">No customer reviews yet.</div>}</div></>
          )}

          {activeTab === 'profile' && (
            <><div className="provider-page-heading"><div><h1>Business profile & verification</h1><p>Maintain your business information and documents.</p></div><span className="provider-count">{profile?.review_status === 'approved' ? 'Verified' : 'Verification pending'}</span></div><div className="provider-grid-two"><div className="provider-card"><h2>Business information</h2><label>Business / provider name<input id="provider-business-name" defaultValue={profile?.business_name || ''} /></label><label>Contact person<input id="provider-contact-name" defaultValue={profile?.contact_person_name || ''} /></label><label>Base location<input id="provider-base-location" defaultValue={profile?.base_location || ''} /></label><label>Business description<textarea id="provider-description" defaultValue={profile?.business_description || ''} /></label><button type="button" className="provider-primary" onClick={() => {
              const businessName = (document.getElementById('provider-business-name') as HTMLInputElement)?.value.trim() || ''
              const contactPersonName = (document.getElementById('provider-contact-name') as HTMLInputElement)?.value.trim() || ''
              const baseLocation = (document.getElementById('provider-base-location') as HTMLInputElement)?.value.trim() || ''
              const businessDescription = (document.getElementById('provider-description') as HTMLTextAreaElement)?.value.trim() || ''
              updateProviderProfile({ businessName, contactPersonName, baseLocation, businessDescription }).then((data) => {
                setPortalNotice(data.message)
                setProfile((current) => current ? { ...current, business_name: businessName, contact_person_name: contactPersonName, base_location: baseLocation, business_description: businessDescription } : current)
              }).catch((error) => setPortalNotice(error instanceof Error ? error.message : 'Unable to save profile'))
            }}>Save profile</button></div><div className="provider-card"><h2>Verification checklist</h2>{[['Identity proof','Upload required'],['Business address proof','Upload required'],['Bank details','Pending']].map(([label, status]) => <div className="provider-switch-row" key={label}><b>{label}</b><span>{status}</span></div>)}<div className="provider-notice">Provider verification should be completed before accepting live bookings.</div></div></div></>
          )}

          {activeTab === 'support' && (
            <><div className="provider-page-heading"><div><h1>Help & support</h1><p>Get help with bookings, payments, verification or your account.</p></div></div>{portalNotice && <div className="provider-notice" role="status">{portalNotice}</div>}<div className="provider-grid-two"><div className="provider-card"><h2>Common help topics</h2><p>How booking requests work</p><p>Updating job status</p><p>Payout timelines and platform fees</p><p>Verification and document requirements</p><p>Cancellation and dispute handling</p></div><div className="provider-card"><h2>Raise a support request</h2><label>Issue category<select id="support-category"><option>Booking issue</option><option>Payment / payout</option><option>Verification</option><option>Account issue</option></select></label><label>Subject<input id="support-subject" placeholder="Brief summary" /></label><label>Describe the issue<textarea id="support-description" placeholder="Tell us how we can help" /></label><button type="button" className="provider-primary" onClick={() => {
              const category = (document.getElementById('support-category') as HTMLSelectElement)?.value as 'Booking issue' | 'Payment / payout' | 'Verification' | 'Account issue'
              const subject = (document.getElementById('support-subject') as HTMLInputElement)?.value.trim() || ''
              const description = (document.getElementById('support-description') as HTMLTextAreaElement)?.value.trim() || ''
              createProviderSupportTicket({ category, subject, description }).then((data) => setPortalNotice(data.message)).catch((error) => setPortalNotice(error instanceof Error ? error.message : 'Unable to submit ticket'))
            }}>Submit ticket</button></div></div></>
          )}
        </section>
      </div>
    </main>
  )
}
