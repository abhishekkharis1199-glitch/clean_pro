import { useMemo, useState } from 'react'
import { useLocation } from 'react-router-dom'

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
  const [accepting, setAccepting] = useState(true)
  const [earningsPeriod, setEarningsPeriod] = useState('This month')

  const greeting = useMemo(() => {
    const hour = new Date().getHours()
    return hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'
  }, [])

  const selectTab = (tab: Tab) => {
    setActiveTab(tab)
    window.history.replaceState({}, '', tab === 'overview' ? '/provider' : `/provider/${tab}`)
  }

  const acceptRequest = (id: string) => {
    setRequests((current) => current.map((request) => request.id === id ? { ...request, title: `${request.title} — Accepted` } : request))
  }

  const declineRequest = (id: string) => {
    setRequests((current) => current.filter((request) => request.id !== id))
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
                {tab === 'requests' && <b>{requests.length}</b>}
              </button>
            ))}
          </nav>
        </aside>

        <section className="provider-content">
          {activeTab === 'overview' && (
            <>
              <header className="provider-page-heading">
                <div><span className="provider-kicker">SERVICE PROVIDER PORTAL</span><h1>{greeting}, BrightNest Team</h1><p>Manage your services, bookings, schedule and earnings in one place.</p></div>
                <button className="provider-primary" type="button" onClick={() => selectTab('requests')}>View new requests</button>
              </header>

              <div className="provider-stats">
                <article><span>Today's earnings</span><strong>₹2,450</strong><small>Illustrative demo</small></article>
                <article><span>Jobs this month</span><strong>28</strong><small>6 completed this week</small></article>
                <article><span>New requests</span><strong>{requests.length}</strong><small>Awaiting your response</small></article>
                <article><span>Average rating</span><strong>4.8 ★</strong><small>126 customer reviews</small></article>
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
              <div className="provider-page-heading"><div><h1>Booking requests</h1><p>Review each request and accept or decline based on your schedule.</p></div><span className="provider-count">{requests.length} awaiting response</span></div>
              {requests.length === 0 ? <div className="provider-empty">No pending booking requests.</div> : requests.map((request) => (
                <article className="provider-request" key={request.id}><div className="provider-request-head"><h2>{request.title} <small>New</small></h2><b>{request.payout} estimated payout</b></div><p className="provider-muted">{request.id} · {request.schedule} · {request.details} · {request.distance} away</p><div className="provider-notice">{request.note}</div><div className="provider-actions"><button type="button" className="provider-primary" onClick={() => acceptRequest(request.id)}>Accept booking</button><button type="button" onClick={() => declineRequest(request.id)}>Decline</button></div></article>
              ))}
            </>
          )}

          {activeTab === 'jobs' && (
            <><div className="provider-page-heading"><div><h1>My jobs</h1><p>Track accepted bookings and update their progress.</p></div><select value={jobFilter} onChange={(event) => setJobFilter(event.target.value)}><option value="all">All jobs</option><option value="upcoming">Upcoming</option><option value="active">In progress</option><option value="completed">Completed</option></select></div>
              <div className="provider-card provider-table-wrap"><table><thead><tr><th>Booking</th><th>Schedule</th><th>Amount</th><th>Status</th><th>Action</th></tr></thead><tbody>{visibleJobs.map((job) => <tr key={job.id}><td><b>{job.id}</b><br /><small>{job.service}</small></td><td>{job.schedule}</td><td>{job.amount}</td><td><span className="provider-status">{job.status}</span></td><td><button type="button">Update</button></td></tr>)}</tbody></table></div>
              <div className="provider-notice">Typical job stages: Accepted → On the way → Arrived → Service in progress → Completed.</div>
            </>
          )}

          {activeTab === 'services' && (
            <><div className="provider-page-heading"><div><h1>Services & pricing</h1><p>Choose which services your business offers and set starting prices.</p></div><button type="button" className="provider-primary" onClick={() => alert('Demo: service changes saved.')}>Save changes</button></div>
              <div className="provider-card">
                {[['Full home cleaning','1499',true],['Bathroom deep cleaning','499',true],['Kitchen cleaning','699',true],['Sofa & upholstery','799',true],['Office cleaning','0',false]].map(([name, price, offered]) => (
                  <div className="provider-switch-row" key={String(name)}><div><b>{name}</b><small>{offered ? 'Starting price' : 'Quote required'}</small></div><div><input type="number" defaultValue={String(price)} aria-label={`${name} price`} /><label><input type="checkbox" defaultChecked={Boolean(offered)} /> Offer</label></div></div>
                ))}
              </div>
            </>
          )}

          {activeTab === 'availability' && (
            <><div className="provider-page-heading"><div><h1>Availability & service area</h1><p>Control when and where customers can send requests.</p></div></div>
              <div className="provider-grid-two"><section className="provider-card"><h2>Availability status</h2><label className="provider-switch-row"><b>Accepting new bookings</b><input type="checkbox" checked={accepting} onChange={(event) => setAccepting(event.target.checked)} /></label><h2>Working days</h2><select multiple size={7} defaultValue={['Monday','Tuesday','Wednesday','Thursday','Friday']}><option>Monday</option><option>Tuesday</option><option>Wednesday</option><option>Thursday</option><option>Friday</option><option>Saturday</option><option>Sunday</option></select><div className="provider-time-row"><label>From<input type="time" defaultValue="09:00" /></label><label>To<input type="time" defaultValue="18:00" /></label></div></section>
                <section className="provider-card"><h2>Service area</h2><label>Base location<input defaultValue="Ernakulam, Kerala" /></label><label>Maximum travel radius<select defaultValue="10 km"><option>5 km</option><option>10 km</option><option>15 km</option><option>20 km</option><option>25 km</option></select></label><div className="provider-notice">Only show customer requests that fall within your selected service area.</div><button type="button" className="provider-primary" onClick={() => alert('Demo: availability saved.')}>Save availability</button></section></div>
            </>
          )}

          {activeTab === 'earnings' && (
            <><div className="provider-page-heading"><div><h1>Earnings & payouts</h1><p>Understand earnings, fees and payout status.</p></div><button type="button" onClick={() => alert('Demo payout statement downloaded.')}>Download statement</button></div>
              <div className="provider-period"><button type="button" className={earningsPeriod === 'Today' ? 'is-active' : ''} onClick={() => setEarningsPeriod('Today')}>Today</button><button type="button" className={earningsPeriod === 'This week' ? 'is-active' : ''} onClick={() => setEarningsPeriod('This week')}>This week</button><button type="button" className={earningsPeriod === 'This month' ? 'is-active' : ''} onClick={() => setEarningsPeriod('This month')}>This month</button></div>
              <div className="provider-stats"><article><span>Available balance</span><strong>₹8,450</strong></article><article><span>This month</span><strong>₹24,800</strong></article><article><span>Pending payout</span><strong>₹2,100</strong></article><article><span>Platform fee</span><strong>10%</strong></article></div>
              <div className="provider-card provider-table-wrap"><h2>Recent transactions</h2><table><thead><tr><th>Date</th><th>Booking</th><th>Gross</th><th>Fee</th><th>Your payout</th></tr></thead><tbody><tr><td>Today</td><td>CP-2041</td><td>₹1,400</td><td>₹140</td><td><b>₹1,260</b></td></tr><tr><td>Yesterday</td><td>CP-2032</td><td>₹610</td><td>₹61</td><td><b>₹549</b></td></tr></tbody></table></div>
              <div className="provider-card"><h2>Payout method</h2><label>Bank account or UPI ID<input placeholder="Enter bank details or UPI ID" /></label><button type="button" className="provider-primary" onClick={() => alert('Demo: payout details saved.')}>Save payout details</button></div>
            </>
          )}

          {activeTab === 'reviews' && (
            <><div className="provider-page-heading"><div><h1>Reviews & ratings</h1><p>Feedback customers have left about your service.</p></div><strong className="provider-rating">4.8 ★</strong></div><div className="provider-stats"><article><strong>4.8/5</strong><span>Average rating</span></article><article><strong>126</strong><span>Total reviews</span></article><article><strong>92%</strong><span>5-star ratings</span></article></div><div className="provider-card"><div className="provider-review"><b>★★★★★ Anjali K.</b><p>“The team arrived on time and did a thorough job. Very professional.”</p><small>Full home cleaning · 3 Dec</small></div><div className="provider-review"><b>★★★★☆ Rahul M.</b><p>“Good service and friendly staff. Kitchen was spotless.”</p><small>Kitchen cleaning · 1 Dec</small></div></div></>
          )}

          {activeTab === 'profile' && (
            <><div className="provider-page-heading"><div><h1>Business profile & verification</h1><p>Maintain your business information and documents.</p></div><span className="provider-count">Verification pending</span></div><div className="provider-grid-two"><div className="provider-card"><h2>Business information</h2><label>Business / provider name<input defaultValue="BrightNest Cleaning" /></label><label>Contact person<input defaultValue="Arun Kumar" /></label><label>Phone number<input defaultValue="+91 98XXX XXXXX" /></label><label>Email<input defaultValue="brightnest@example.com" /></label><label>Business description<textarea defaultValue="Professional home and deep cleaning services." /></label><button type="button" className="provider-primary" onClick={() => alert('Demo: profile saved.')}>Save profile</button></div><div className="provider-card"><h2>Verification checklist</h2>{[['Mobile number','Verified'],['Email address','Verified'],['Identity proof','Upload required'],['Business address proof','Upload required'],['Bank details','Pending']].map(([label, status]) => <div className="provider-switch-row" key={label}><b>{label}</b><span>{status}</span></div>)}<div className="provider-notice">Provider verification should be completed before accepting live bookings.</div><button type="button" onClick={() => alert('Demo document upload.')}>Upload documents</button></div></div></>
          )}

          {activeTab === 'support' && (
            <><div className="provider-page-heading"><div><h1>Help & support</h1><p>Get help with bookings, payments, verification or your account.</p></div></div><div className="provider-grid-two"><div className="provider-card"><h2>Common help topics</h2><p>How booking requests work</p><p>Updating job status</p><p>Payout timelines and platform fees</p><p>Verification and document requirements</p><p>Cancellation and dispute handling</p></div><div className="provider-card"><h2>Raise a support request</h2><label>Issue category<select><option>Booking issue</option><option>Payment / payout</option><option>Verification</option><option>Account issue</option></select></label><label>Describe the issue<textarea placeholder="Tell us how we can help" /></label><button type="button" className="provider-primary" onClick={() => alert('Demo support ticket submitted.')}>Submit ticket</button></div></div></>
          )}
        </section>
      </div>
    </main>
  )
}
