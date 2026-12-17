import { useEffect, useState, useSyncExternalStore, type FormEvent, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { allHomeServices, featuredServices } from '../data/serviceCatalog'
import { decideQuote, demoProviderPortalApi } from '../data/providerPortalDemo'

type IconName = 'home' | 'calendar' | 'heart' | 'pin' | 'card' | 'bell' | 'settings' | 'search' | 'arrow' | 'clock' | 'check' | 'plus' | 'star' | 'truck' | 'edit' | 'trash' | 'close' | 'chevron'
type BookingStatus = 'Confirmed' | 'Pending' | 'On The Way' | 'Completed' | 'Cancelled'

function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  const contents: Record<IconName, ReactNode> = {
    home: <path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z" />,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 10h18" /></>,
    heart: <path d="M20.8 8.6c0 4.2-8.8 10-8.8 10S3.2 12.8 3.2 8.6A4.6 4.6 0 0 1 12 6.4a4.6 4.6 0 0 1 8.8 2.2Z" />,
    pin: <><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2.5" /></>,
    card: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 10h18m-14 5h4" /></>,
    bell: <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9m-8 12h4" />,
    settings: <><circle cx="12" cy="12" r="3" /><path d="m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.7-.7a8 8 0 0 1-1.7 1l-.3 1.8h-2.8l-.3-1.8a8 8 0 0 1-1.7-1l-1.7.7-1.4-2.4 1.4-1.1a8 8 0 0 1 0-2l-1.4-1.1 1.4-2.4 1.7.7a8 8 0 0 1 1.7-1l.3-1.8h2.8l.3 1.8a8 8 0 0 1 1.7 1l1.7-.7 1.4 2.4-1.4 1.1a8 8 0 0 1-.1 2Z" /></>,
    search: <><circle cx="10.8" cy="10.8" r="6.8" /><path d="m16 16 4.5 4.5" /></>,
    arrow: <path d="M5 12h14m-6-6 6 6-6 6" />,
    clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
    check: <path d="m5 12 4 4L19 6" />,
    plus: <path d="M12 5v14m-7-7h14" />,
    star: <path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9L12 3Z" />,
    truck: <><path d="M3 6h11v11H3zM14 10h4l3 3v4h-7z" /><circle cx="7.5" cy="19" r="1.5" /><circle cx="17.5" cy="19" r="1.5" /></>,
    edit: <path d="m15 5 4 4M4 20l4-.8L19 8a2.1 2.1 0 0 0-3-3L5 16z" />,
    trash: <path d="M3 6h18m-2 0-.9 14H5.9L5 6m4 0V4h6v2m-5 4v6m4-6v6" />,
    close: <path d="m6 6 12 12M18 6 6 18" />,
    chevron: <path d="m6 9 6 6 6-6" />,
  }

  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {contents[name]}
    </svg>
  )
}

const quickServices = [
  { label: 'Cleaning', value: 'cleaning' },
  { label: 'Electrician', value: 'electricians' },
  { label: 'Plumbing', value: 'plumbers' },
  { label: 'Painting', value: 'painters' },
  { label: 'Carpentry', value: 'carpentry' },
  { label: 'Appliance Repair', value: 'appliance-repair' },
]

const providerCards = [
  {
    name: 'Sparkle Cleaners',
    specialty: 'Home cleaning',
    rating: '4.9',
    jobs: '128 jobs',
    location: 'Indiranagar, Bengaluru',
    image: 'https://images.unsplash.com/photo-1551836022-d5d88e9218df?auto=format&fit=crop&w=240&h=240&q=82',
    service: 'cleaning',
    providerId: 'cleaning-1',
  },
  {
    name: 'BrightWire Electric',
    specialty: 'Electrical services',
    rating: '4.8',
    jobs: '96 jobs',
    location: 'Koramangala, Bengaluru',
    image: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=240&h=240&q=82',
    service: 'electricians',
    providerId: 'electricians-1',
  },
  {
    name: 'FlowFix Plumbing',
    specialty: 'Plumbing',
    rating: '4.9',
    jobs: '84 jobs',
    location: 'Jayanagar, Bengaluru',
    image: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=240&h=240&q=82',
    service: 'plumbers',
    providerId: 'plumbers-1',
  },
]

const initialNotifications = [
  { title: 'Your cleaning visit is tomorrow', detail: 'Sparkle Cleaners · 10:00 AM', time: '1 hour ago', unread: true, icon: 'calendar' as const },
  { title: 'Your provider is on the way', detail: 'BrightWire Electric · 8 min away', time: 'Yesterday', unread: true, icon: 'truck' as const },
  { title: 'Payment successful', detail: '₹499 · Home cleaning', time: '2 days ago', unread: false, icon: 'check' as const },
]

const initialAddresses = [
  { id: 1, label: 'Home', line: 'Green Valley Apartments', city: 'Bengaluru', isDefault: true },
  { id: 2, label: 'Work', line: 'Brigade Tech Gardens', city: 'Bengaluru', isDefault: false },
]

type Address = (typeof initialAddresses)[number]

export default function CustomerDashboardPage() {
  const navigate = useNavigate()
  const providerDemoSnapshot = useSyncExternalStore(demoProviderPortalApi.subscribe, demoProviderPortalApi.getSnapshot, demoProviderPortalApi.getSnapshot)
  const [activeSection, setActiveSection] = useState('dashboard-top')
  const [isProfileOpen, setIsProfileOpen] = useState(false)
  const [isProfileDrawerOpen, setIsProfileDrawerOpen] = useState(false)
  const [profileDrawerTarget, setProfileDrawerTarget] = useState('profile')
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [profileName, setProfileName] = useState('Abhishek')
  const [profileEmail, setProfileEmail] = useState('abhishek@example.com')
  const [profilePhone, setProfilePhone] = useState('+91 98765 43210')
  const [profileDraft, setProfileDraft] = useState({ name: 'Abhishek', email: 'abhishek@example.com', phone: '+91 98765 43210' })
  const [isProfileEditing, setIsProfileEditing] = useState(false)
  const [bookingStatus, setBookingStatus] = useState<BookingStatus>('Confirmed')
  const [bookingDate, setBookingDate] = useState('Tomorrow')
  const [nextBookingDate] = useState(() => {
    const date = new Date()
    date.setDate(date.getDate() + 2)
    return new Intl.DateTimeFormat('en-IN', { weekday: 'short', month: 'short', day: 'numeric' }).format(date)
  })
  const [isRescheduling, setIsRescheduling] = useState(false)
  const [notice, setNotice] = useState('')
  const [notifications, setNotifications] = useState(initialNotifications)
  const [addresses, setAddresses] = useState<Address[]>(initialAddresses)
  const [addressFormOpen, setAddressFormOpen] = useState(false)
  const [editingAddressId, setEditingAddressId] = useState<number | null>(null)
  const [addressDraft, setAddressDraft] = useState({ label: '', line: '', city: '' })
  const [savedProviderIds, setSavedProviderIds] = useState<string[]>(providerCards.map((provider) => provider.providerId))
  const [emailNotifications, setEmailNotifications] = useState(true)
  const [smsNotifications, setSmsNotifications] = useState(false)
  const [quoteDecisionDialog, setQuoteDecisionDialog] = useState<{ quoteId: string; decision: 'Approved' | 'Declined' } | null>(null)
  const unreadNotifications = notifications.filter((notification) => notification.unread).length
  const customerQuotes = providerDemoSnapshot.quotes.filter((quote) => quote.customerId === 'customer-abhishek')
  const customerPendingQuotes = customerQuotes.filter((quote) => quote.status === 'Pending customer approval')
  const progressIndex = bookingStatus === 'Completed' ? 3 : bookingStatus === 'On The Way' ? 2 : bookingStatus === 'Confirmed' ? 1 : bookingStatus === 'Pending' ? 0 : -1

  const matchingServices = search.trim()
    ? allHomeServices.filter((service) => service.name.toLowerCase().includes(search.trim().toLowerCase()))
    : []

  function showNotice(message: string) {
    setNotice(message)
    window.setTimeout(() => setNotice(''), 3500)
  }

  function confirmDemoQuoteDecision() {
    if (!quoteDecisionDialog) return
    try {
      demoProviderPortalApi.update((current) => decideQuote(current, quoteDecisionDialog.quoteId, quoteDecisionDialog.decision))
      showNotice(`Revised quote ${quoteDecisionDialog.decision.toLowerCase()} in this browser demo.`)
      setQuoteDecisionDialog(null)
    } catch (error) {
      showNotice(error instanceof Error ? error.message : 'The quote decision could not be completed.')
      setQuoteDecisionDialog(null)
    }
  }

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (matchingServices[0]) {
      navigate(`/services/${matchingServices[0].value}`)
    } else if (search.trim()) {
      showNotice('No services found. Try cleaning, plumbing, or repair.')
    }
  }

  function scrollToSection(target: string) {
    setActiveSection(target)
    document.getElementById(target)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  function openProfileDrawer(target = 'profile') {
    setProfileDrawerTarget(target)
    setIsProfileDrawerOpen(true)
    setIsProfileOpen(false)
  }

  useEffect(() => {
    if (!isProfileDrawerOpen || profileDrawerTarget === 'profile') return
    const frame = window.requestAnimationFrame(() => {
      document.getElementById(`drawer-${profileDrawerTarget}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    })
    return () => window.cancelAnimationFrame(frame)
  }, [isProfileDrawerOpen, profileDrawerTarget])

  function openAddressForm(address?: Address) {
    setEditingAddressId(address?.id ?? null)
    setAddressDraft(address
      ? { label: address.label, line: address.line, city: address.city }
      : { label: '', line: '', city: '' })
    setAddressFormOpen(true)
  }

  function handleAddressSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (editingAddressId !== null) {
      setAddresses((current) => current.map((address) => address.id === editingAddressId
        ? { ...address, ...addressDraft }
        : address))
      showNotice('Address updated.')
    } else {
      setAddresses((current) => [...current, {
        id: Date.now(),
        ...addressDraft,
        isDefault: current.length === 0,
      }])
      showNotice('Address added.')
    }
    setAddressFormOpen(false)
  }

  function toggleSavedProvider(providerId: string) {
    setSavedProviderIds((current) => current.includes(providerId)
      ? current.filter((id) => id !== providerId)
      : [...current, providerId])
  }

  function renderProfileMenu(id: string) {
    return (
      <div className="ch-profile-menu" id={id} hidden={!isProfileOpen}>
        <div className="ch-profile-menu-heading">
          <span className="ch-avatar">{profileName.charAt(0).toUpperCase()}</span>
          <span><strong>{profileName}</strong><small>Premium Member</small></span>
        </div>
        <button type="button" onClick={() => openProfileDrawer('profile')}>My Profile</button>
        <button type="button" onClick={() => openProfileDrawer('addresses')}>Addresses</button>
        <button type="button" onClick={() => openProfileDrawer('payments')}>Payments</button>
        <button type="button" onClick={() => openProfileDrawer('settings')}>Settings</button>
        <Link className="ch-profile-logout" to="/login" onClick={() => setIsProfileOpen(false)}>Logout</Link>
      </div>
    )
  }

  return (
    <main
      className="ch-dashboard"
      id="dashboard-top"
      onClick={(event) => {
        if (!(event.target instanceof Element)) return
        if (!event.target.closest('.ch-header-profile')) setIsProfileOpen(false)
        if (!event.target.closest('.ch-notifications-area')) setIsNotificationsOpen(false)
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          setIsProfileOpen(false)
          setIsNotificationsOpen(false)
          setIsProfileDrawerOpen(false)
          setQuoteDecisionDialog(null)
        }
      }}
    >
      <style>{dashboardStyles}</style>
      <header className="ch-dashboard-header">
        <Link className="ch-dashboard-brand" to="/" aria-label="CleanHome home">
          <svg viewBox="0 0 32 32" aria-hidden="true">
            <path d="M3 15 16 4l13 11M7 13v14h18V13M13 27v-9h6v9M11 14l5-4 5 4" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" />
          </svg>
          <span>CleanHome</span>
        </Link>
        <nav className="ch-header-nav" aria-label="Customer navigation">
          <button className={activeSection === 'dashboard-top' ? 'is-active' : ''} type="button" aria-current={activeSection === 'dashboard-top' ? 'page' : undefined} onClick={() => scrollToSection('dashboard-top')}>Dashboard</button>
          <button className={activeSection === 'upcoming-bookings' ? 'is-active' : ''} type="button" aria-current={activeSection === 'upcoming-bookings' ? 'page' : undefined} onClick={() => scrollToSection('upcoming-bookings')}>Bookings</button>
          <button className={activeSection === 'saved-providers' ? 'is-active' : ''} type="button" aria-current={activeSection === 'saved-providers' ? 'page' : undefined} onClick={() => scrollToSection('saved-providers')}>Saved Providers</button>
          <a href="mailto:support@cleanhome.example">Support</a>
        </nav>
        <div className="ch-dashboard-header-actions">
          <div className="ch-notifications-area">
            <button
              className="ch-header-notifications"
              type="button"
              aria-label={`Notifications, ${unreadNotifications} unread`}
              aria-expanded={isNotificationsOpen}
              aria-controls="customer-notifications"
              onClick={() => {
                setIsProfileOpen(false)
                setIsNotificationsOpen((open) => !open)
              }}
            >
              <Icon name="bell" size={20} />
              {unreadNotifications > 0 && <span className="ch-header-badge">{unreadNotifications > 9 ? '9+' : unreadNotifications}</span>}
            </button>
            <div className="ch-notifications-popover" id="customer-notifications" hidden={!isNotificationsOpen}>
              <div className="ch-notifications-heading"><strong>Notifications</strong><button type="button" onClick={() => setNotifications((current) => current.map((notification) => ({ ...notification, unread: false })))}>Mark all read</button></div>
              {notifications.map((notification) => (
                <article className={`ch-notification${notification.unread ? ' is-unread' : ''}`} key={notification.title}>
                  <span className="ch-notification-icon"><Icon name={notification.icon} size={17} /></span>
                  <div><strong>{notification.title}</strong><p>{notification.detail}</p><small>{notification.time}</small></div>
                  {notification.unread && <span className="ch-unread-dot" aria-label="Unread" />}
                </article>
              ))}
            </div>
          </div>
          <div className="ch-header-profile">
            <button
              className="ch-header-profile-trigger"
              type="button"
              aria-expanded={isProfileOpen}
              aria-controls="desktop-profile-menu"
              onClick={() => {
                setIsNotificationsOpen(false)
                setIsProfileOpen((open) => !open)
              }}
            >
              <span className="ch-avatar">{profileName.charAt(0).toUpperCase()}</span>
              <span className="ch-header-profile-name">{profileName}</span>
              <Icon name="chevron" size={15} />
            </button>
            {renderProfileMenu('desktop-profile-menu')}
          </div>
        </div>
      </header>

      <div className="ch-main">
        <section className="ch-welcome" aria-labelledby="ch-welcome-title">
          <div className="ch-welcome-copy">
            <h1 id="ch-welcome-title">Good Morning, {profileName} <span aria-hidden="true">👋</span></h1>
            <p className="ch-welcome-back">Welcome back.</p>
            <p className="ch-search-prompt">What service do you need today?</p>
            <form className="ch-search" onSubmit={handleSearch} role="search">
              <Icon name="search" size={21} />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search for cleaning, plumbing, electrician..."
                aria-label="Search home services"
                list="ch-service-options"
              />
              <datalist id="ch-service-options">
                {allHomeServices.map((service) => <option key={service.value} value={service.name} />)}
              </datalist>
              <button type="submit" aria-label="Find a service"><Icon name="arrow" size={19} /></button>
              {matchingServices.length > 0 && (
                <div className="ch-search-suggestions" role="listbox" aria-label="Matching services">
                  {matchingServices.slice(0, 4).map((service) => (
                    <Link key={service.value} to={`/services/${service.value}`} role="option">
                      <span>{service.name}</span><Icon name="arrow" size={15} />
                    </Link>
                  ))}
                </div>
              )}
            </form>
            <div className="ch-quick-links" aria-label="Popular services">
              <span>Popular:</span>
              {quickServices.map((service) => (
                <Link key={service.value} to={`/services/${service.value}`}>{service.label}</Link>
              ))}
            </div>
          </div>
        </section>

        <section className="ch-quick-stats" aria-label="Your CleanHome overview">
          <button className="ch-quick-stat ch-quick-stat-booking" type="button" onClick={() => scrollToSection('upcoming-bookings')}>
            <span className="ch-quick-stat-icon"><Icon name="calendar" size={18} /></span>
            <span><small>UPCOMING BOOKING</small><strong>{bookingStatus === 'Cancelled' ? 'Not scheduled' : bookingDate}</strong><span>{bookingStatus === 'Cancelled' ? 'Choose a service to book' : 'Deep cleaning · 10:00 AM'}</span></span>
            <Icon name="arrow" size={16} />
          </button>
          <article className="ch-quick-stat">
            <span className="ch-quick-stat-icon"><Icon name="star" size={18} /></span>
            <span><small>REWARD POINTS</small><strong>1,250</strong><span>Ready for your next visit</span></span>
          </article>
          <article className="ch-quick-stat">
            <span className="ch-quick-stat-icon"><Icon name="check" size={18} /></span>
            <span><small>COMPLETED SERVICES</small><strong>24</strong><span>Home care made easier</span></span>
          </article>
          <button className="ch-quick-stat" type="button" onClick={() => scrollToSection('saved-providers')}>
            <span className="ch-quick-stat-icon"><Icon name="heart" size={18} /></span>
            <span><small>SAVED PROVIDERS</small><strong>12</strong><span>Your trusted local pros</span></span>
            <Icon name="arrow" size={16} />
          </button>
        </section>

        {customerQuotes.length > 0 && (
          <section className="ch-demo-quotes ch-section" aria-labelledby="ch-demo-quote-heading">
            <div className="ch-section-heading">
              <div>
                <span className="ch-eyebrow">INSPECTION UPDATES · DEMO</span>
                <h2 id="ch-demo-quote-heading">Quote history</h2>
              </div>
              <span className="ch-demo-quote-count">{customerPendingQuotes.length ? `${customerPendingQuotes.length} awaiting your decision` : 'All quote decisions recorded'}</span>
            </div>
            {customerQuotes.map((quote) => (
              <article className="ch-demo-quote-card" key={quote.id}>
                <div className="ch-demo-quote-intro">
                  <div>
                    <span>{quote.bookingId} · Revision {quote.revision}</span>
                    <h3>Revised service quotation <span className={`ch-demo-quote-status is-${quote.status.toLowerCase().replaceAll(' ', '-')}`}>{quote.status}</span></h3>
                    <p>{quote.inspectionNotes}</p>
                  </div>
                  <span className="ch-demo-quote-validity">Valid until {new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(`${quote.validUntil}T12:00:00`))}</span>
                </div>
                <div className="ch-demo-quote-values">
                  <div><small>Original quotation</small><strong>{new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(quote.originalQuote)}</strong></div>
                  <div><small>Revised total</small><strong>{new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(quote.revisedTotal)}</strong></div>
                  <div><small>Additional amount</small><strong>+{new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(quote.additionalAmount)}</strong></div>
                  <div><small>Inspected area</small><strong>{quote.actualAreaSqFt.toLocaleString('en-IN')} sq. ft.</strong></div>
                </div>
                <div className="ch-demo-quote-reasons">
                  <strong>Reason for revision</strong>
                  <ul>{quote.reasons.map((reason) => <li key={reason}>{reason}</li>)}</ul>
                  {quote.additionalServices.length > 0 && <p><strong>Additional work:</strong> {quote.additionalServices.join(', ')}</p>}
                  {quote.workDescription && <p>{quote.workDescription}</p>}
                </div>
                {quote.evidence.length > 0 && (
                  <div className="ch-demo-quote-evidence" aria-label="Inspection photographs">
                    {quote.evidence.map((file) => <figure key={file.id}><img src={file.previewUrl} alt={`Provider inspection evidence: ${file.name}`} /><figcaption>{file.name}</figcaption></figure>)}
                  </div>
                )}
                <div className="ch-demo-quote-actions">
                  {quote.status === 'Pending customer approval'
                    ? <>
                      <span>Demo only: your decision stays in this browser and is not sent to a live provider.</span>
                      <button type="button" onClick={() => setQuoteDecisionDialog({ quoteId: quote.id, decision: 'Declined' })}>Decline quote</button>
                      <button type="button" onClick={() => setQuoteDecisionDialog({ quoteId: quote.id, decision: 'Approved' })}>Approve revised quote</button>
                    </>
                    : <span>Decision recorded{quote.decisionAt ? ` · ${new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }).format(new Date(quote.decisionAt))}` : ''}. This record is part of the browser demo only.</span>}
                </div>
              </article>
            ))}
          </section>
        )}

        <section className="ch-section" id="upcoming-bookings" aria-labelledby="ch-booking-title">
          <div className="ch-section-heading">
            <div>
              <span className="ch-eyebrow">PLAN AHEAD</span>
              <h2 id="ch-booking-title">Upcoming booking</h2>
            </div>
            <button className="ch-text-link" type="button" onClick={() => showNotice('You’re viewing your upcoming bookings.')}>
              View all <Icon name="arrow" size={16} />
            </button>
          </div>
          <article className="ch-booking-card">
            <img
              className="ch-booking-image"
              src={featuredServices[0].image}
              alt="Professional home cleaning service"
            />
            <div className="ch-booking-details">
              <div className="ch-booking-title-row">
                <div>
                  <span className="ch-booking-kicker">HOME CLEANING</span>
                  <h3>Deep home cleaning</h3>
                </div>
                <span className={`ch-status ch-status-${bookingStatus.toLowerCase().replaceAll(' ', '-')}`}>
                  <span />{bookingStatus}
                </span>
              </div>
              <div className="ch-provider-line">
                <img src={providerCards[0].image} alt="" />
                <span><strong>Sparkle Cleaners</strong><small><Icon name="star" size={13} /> 4.9 · Verified provider</small></span>
              </div>
              <div className="ch-booking-meta">
                <span><Icon name="calendar" size={16} />{bookingDate}</span>
                <span><Icon name="clock" size={16} />10:00 AM</span>
                <span><Icon name="pin" size={16} />Indiranagar</span>
              </div>
              {bookingStatus !== 'Cancelled' && (
                <ol className="ch-booking-progress" aria-label="Appointment progress">
                  {['Booked', 'Confirmed', 'On The Way', 'Completed'].map((step, index) => (
                    <li className={index <= progressIndex ? 'is-complete' : ''} key={step}>
                      <span className="ch-progress-dot">{index < progressIndex ? <Icon name="check" size={11} /> : null}</span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>
              )}
              <div className="ch-booking-actions">
                {bookingStatus !== 'Cancelled' && (
                  <>
                    <button className="ch-button ch-button-primary" type="button" onClick={() => {
                      setBookingStatus('On The Way')
                      showNotice('Your provider is on the way. We’ll keep you posted.')
                    }}>
                      <Icon name="truck" size={16} /> Track provider
                    </button>
                    <button className="ch-button ch-button-secondary" type="button" onClick={() => setIsRescheduling((open) => !open)}>
                      Reschedule
                    </button>
                    <button className="ch-button ch-button-quiet" type="button" onClick={() => {
                      setBookingStatus('Cancelled')
                      setIsRescheduling(false)
                      showNotice('Booking cancelled. You can book another service anytime.')
                    }}>
                      Cancel
                    </button>
                  </>
                )}
                {bookingStatus === 'Cancelled' && (
                  <Link className="ch-button ch-button-primary" to={`/services/${featuredServices[0].value}`}>Book again</Link>
                )}
              </div>
              {isRescheduling && (
                <div className="ch-reschedule" aria-label="Choose a new appointment time">
                  <span>Choose a new date</span>
                  <button type="button" onClick={() => {
                    setBookingDate(nextBookingDate)
                    setIsRescheduling(false)
                    showNotice('Your appointment has been rescheduled.')
                  }}>{nextBookingDate} · 2:00 PM</button>
                  <button className="ch-icon-button" type="button" aria-label="Close reschedule options" onClick={() => setIsRescheduling(false)}>
                    <Icon name="close" size={16} />
                  </button>
                </div>
              )}
            </div>
          </article>
        </section>

        <section className="ch-section" id="book-again" aria-labelledby="ch-book-again-title">
          <div className="ch-section-heading">
            <div>
              <span className="ch-eyebrow">YOUR FAMILIAR FAVORITES</span>
              <h2 id="ch-book-again-title">Book again</h2>
            </div>
            <span className="ch-recommend-reason">A quick repeat for your home</span>
          </div>
          <div className="ch-repeat-grid">
            {[
              { title: 'Deep cleaning', lastBooked: 'Last booked 2 weeks ago', service: featuredServices[0] },
              { title: 'Tap & pipe repair', lastBooked: 'Last booked 3 weeks ago', service: featuredServices[2] },
              { title: 'Electrical check', lastBooked: 'Last booked 1 month ago', service: featuredServices[1] },
            ].map((item) => (
              <article className="ch-repeat-card" key={item.title}>
                <img src={item.service.image} alt={item.service.alt} loading="lazy" />
                <div><strong>{item.title}</strong><span>{item.lastBooked}</span></div>
                <Link to={`/services/${item.service.value}`}>Book again <Icon name="arrow" size={14} /></Link>
              </article>
            ))}
          </div>
        </section>

        <section className="ch-section ch-recommendations" id="recommended-services" aria-labelledby="ch-recommend-title">
          <div className="ch-section-heading">
            <div>
              <span className="ch-eyebrow">PICKED FOR YOUR HOME</span>
              <h2 id="ch-recommend-title">Recommended services</h2>
            </div>
            <span className="ch-recommend-reason">Based on your previous bookings</span>
          </div>
          <div className="ch-recommend-grid">
            {[
              allHomeServices.find((service) => service.value === 'heating-ac')!,
              featuredServices[0],
              allHomeServices.find((service) => service.value === 'pest-control')!,
            ].map((service) => (
              <Link className="ch-recommend-card" to={`/services/${service.value}`} key={service.value}>
                <img src={service.image} alt={service.alt} loading="lazy" />
                <span><small>JUST FOR YOU</small><strong>{service.name.replace(/ Services?$/, '')}</strong><span>From {service.rate}</span></span>
                <span className="ch-service-arrow"><Icon name="arrow" size={17} /></span>
              </Link>
            ))}
          </div>
        </section>

        <section className="ch-section" id="saved-providers" aria-labelledby="ch-providers-title">
          <div className="ch-section-heading">
            <div>
              <span className="ch-eyebrow">YOUR TRUSTED PEOPLE</span>
              <h2 id="ch-providers-title">Favorite providers</h2>
            </div>
            <button className="ch-text-link" type="button" onClick={() => showNotice('You’re viewing your saved providers.')}>
              See all <Icon name="arrow" size={16} />
            </button>
          </div>
          <div className="ch-provider-scroller" aria-label="Saved service providers">
            {providerCards.filter((provider) => savedProviderIds.includes(provider.providerId)).map((provider) => (
              <article className="ch-provider-card" key={provider.providerId}>
                <button
                  type="button"
                  className="ch-favorite-button"
                  aria-label={`Remove ${provider.name} from saved providers`}
                  onClick={() => toggleSavedProvider(provider.providerId)}
                >
                  <Icon name="heart" size={18} />
                </button>
                <img className="ch-provider-photo" src={provider.image} alt={`${provider.name} team member`} loading="lazy" />
                <div className="ch-provider-info">
                  <span className="ch-provider-specialty">{provider.specialty}</span>
                  <h3>{provider.name}</h3>
                  <div className="ch-provider-rating"><Icon name="star" size={14} /> <strong>{provider.rating}</strong><span>· {provider.jobs}</span></div>
                  <p><Icon name="pin" size={14} />{provider.location}</p>
                  <div className="ch-provider-actions">
                    <Link to={`/services/${provider.service}/${provider.providerId}`}>View profile</Link>
                    <Link to={`/services/${provider.service}`}>Book again</Link>
                  </div>
                </div>
              </article>
            ))}
            {savedProviderIds.length === 0 && (
              <div className="ch-empty-state">
                <Icon name="heart" size={24} />
                <strong>No saved providers yet</strong>
                <span>Save a trusted pro to find them here next time.</span>
              </div>
            )}
          </div>
        </section>

        <section className="ch-section" id="recent-services" aria-labelledby="ch-history-title">
          <div className="ch-section-heading">
            <div>
              <span className="ch-eyebrow">THE GOOD YOU’VE DONE FOR HOME</span>
              <h2 id="ch-history-title">Recent services</h2>
            </div>
            <button className="ch-text-link" type="button" onClick={() => showNotice('Showing your latest services.')}>
              Full history <Icon name="arrow" size={16} />
            </button>
          </div>
          <div className="ch-history-card">
            {[
              { service: 'Home cleaning', date: 'Nov 28, 2026', provider: 'Sparkle Cleaners', amount: '₹499', status: 'Completed', value: 'cleaning' },
              { service: 'Tap & pipe repair', date: 'Nov 19, 2026', provider: 'FlowFix Plumbing', amount: '₹349', status: 'Completed', value: 'plumbers' },
              { service: 'Electrical safety check', date: 'Nov 06, 2026', provider: 'BrightWire Electric', amount: '₹599', status: 'Completed', value: 'electricians' },
            ].map((item, index) => (
              <article className="ch-history-row" key={item.service}>
                <span className="ch-timeline-marker"><Icon name={index === 0 ? 'home' : index === 1 ? 'pin' : 'check'} size={16} /></span>
                <div className="ch-history-main">
                  <div className="ch-history-title">
                    <h3>{item.service}</h3>
                    <span className="ch-history-status"><Icon name="check" size={13} />{item.status}</span>
                  </div>
                  <p>{item.date} <span>·</span> {item.provider}</p>
                </div>
                <strong className="ch-history-amount">{item.amount}</strong>
                <div className="ch-history-actions">
                  <button type="button" onClick={() => showNotice('Thanks! Rating this service will be available soon.')}>Rate service</button>
                  <Link to={`/services/${item.value}`}>Book again</Link>
                </div>
              </article>
            ))}
          </div>
        </section>

      </div>

        {quoteDecisionDialog && (
          <div className="ch-demo-quote-confirm-layer">
            <button className="ch-demo-quote-confirm-backdrop" type="button" aria-label="Cancel quotation decision" onClick={() => setQuoteDecisionDialog(null)} />
            <section className="ch-demo-quote-confirm" role="dialog" aria-modal="true" aria-labelledby="ch-demo-quote-confirm-title">
              <span className="ch-eyebrow">CUSTOMER DECISION · DEMO</span>
              <h2 id="ch-demo-quote-confirm-title">{quoteDecisionDialog.decision === 'Approved' ? 'Approve revised quotation?' : 'Decline revised quotation?'}</h2>
              <p>{quoteDecisionDialog.decision === 'Approved'
                ? 'The approved revised total will be shown in the provider demo. This does not authorize or process a real payment.'
                : 'The provider will see the quote as declined in this browser demo. Additional work remains excluded unless you both agree to a new scope.'}</p>
              <div>
                <button type="button" onClick={() => setQuoteDecisionDialog(null)}>Go back</button>
                <button className={quoteDecisionDialog.decision === 'Approved' ? 'is-approve' : 'is-decline'} type="button" onClick={confirmDemoQuoteDecision}>Confirm {quoteDecisionDialog.decision.toLowerCase()}</button>
              </div>
            </section>
          </div>
        )}

        {isProfileDrawerOpen && (
          <div className="ch-profile-layer">
            <button className="ch-profile-backdrop" type="button" aria-label="Close profile panel" onClick={() => setIsProfileDrawerOpen(false)} />
            <aside className="ch-profile-drawer" role="dialog" aria-modal="true" aria-labelledby="ch-drawer-title">
              <div className="ch-drawer-heading">
                <div><span className="ch-eyebrow">YOUR ACCOUNT</span><h2 id="ch-drawer-title">Profile & settings</h2></div>
                <button className="ch-icon-button" type="button" autoFocus aria-label="Close profile panel" onClick={() => setIsProfileDrawerOpen(false)}><Icon name="close" size={18} /></button>
              </div>
              <div className="ch-drawer-scroll">
                <section className="ch-drawer-section" id="drawer-profile" aria-labelledby="ch-drawer-profile-title">
                  <div className="ch-drawer-profile-summary">
                    <img src="https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=160&h=160&q=82" alt={`${profileName} profile`} />
                    <div><strong>{profileName}</strong><span>Premium CleanHome member</span></div>
                    {!isProfileEditing && <button className="ch-icon-button" type="button" aria-label="Edit profile details" onClick={() => {
                      setProfileDraft({ name: profileName, email: profileEmail, phone: profilePhone })
                      setIsProfileEditing(true)
                    }}><Icon name="edit" size={16} /></button>}
                  </div>
                  {isProfileEditing ? (
                    <form className="ch-profile-edit-form" onSubmit={(event) => {
                      event.preventDefault()
                      setProfileName(profileDraft.name)
                      setProfileEmail(profileDraft.email)
                      setProfilePhone(profileDraft.phone)
                      setIsProfileEditing(false)
                      showNotice('Your profile has been updated.')
                    }}>
                      <label>Full name<input required value={profileDraft.name} onChange={(event) => setProfileDraft({ ...profileDraft, name: event.target.value })} /></label>
                      <label>Email<input required type="email" value={profileDraft.email} onChange={(event) => setProfileDraft({ ...profileDraft, email: event.target.value })} /></label>
                      <label>Phone<input required type="tel" value={profileDraft.phone} onChange={(event) => setProfileDraft({ ...profileDraft, phone: event.target.value })} /></label>
                      <div className="ch-profile-form-actions">
                        <button className="ch-button ch-button-primary" type="submit">Save changes</button>
                        <button className="ch-button ch-button-quiet" type="button" onClick={() => {
                          setProfileDraft({ name: profileName, email: profileEmail, phone: profilePhone })
                          setIsProfileEditing(false)
                        }}>Cancel</button>
                      </div>
                    </form>
                  ) : (
                    <dl className="ch-profile-fields">
                      <div><dt>Full name</dt><dd>{profileName}</dd></div>
                      <div><dt>Email</dt><dd>{profileEmail}</dd></div>
                      <div><dt>Phone</dt><dd>{profilePhone}</dd></div>
                    </dl>
                  )}
                </section>

                <section className="ch-drawer-section" id="drawer-addresses" aria-labelledby="ch-drawer-addresses-title">
                  <div className="ch-drawer-section-heading">
                    <h3 id="ch-drawer-addresses-title">Saved addresses</h3>
                    <button className="ch-add-button" type="button" onClick={() => openAddressForm()}><Icon name="plus" size={15} /> Add</button>
                  </div>
                  <div className="ch-address-list">
                    {addresses.map((address) => (
                      <article className="ch-address-card" key={address.id}>
                        <span className="ch-address-icon"><Icon name="pin" size={18} /></span>
                        <div className="ch-address-copy">
                          <div><strong>{address.label}</strong>{address.isDefault && <span className="ch-default-badge">Default</span>}</div>
                          <p>{address.line}<br />{address.city}</p>
                        </div>
                        <div className="ch-address-actions">
                          <button type="button" aria-label={`Edit ${address.label} address`} onClick={() => openAddressForm(address)}><Icon name="edit" size={15} /></button>
                          <button type="button" aria-label={`Delete ${address.label} address`} onClick={() => {
                            setAddresses((current) => {
                              const remaining = current.filter((item) => item.id !== address.id)
                              return address.isDefault
                                ? remaining.map((item, index) => ({ ...item, isDefault: index === 0 }))
                                : remaining
                            })
                            showNotice('Address removed.')
                          }}><Icon name="trash" size={15} /></button>
                        </div>
                      </article>
                    ))}
                    {addresses.length === 0 && <p className="ch-address-empty">Add an address to make booking easier.</p>}
                  </div>
                  {addressFormOpen && (
                    <form className="ch-address-form" onSubmit={handleAddressSubmit}>
                      <div className="ch-form-heading">
                        <strong>{editingAddressId === null ? 'Add an address' : 'Edit address'}</strong>
                        <button className="ch-icon-button" type="button" aria-label="Close address form" onClick={() => setAddressFormOpen(false)}><Icon name="close" size={17} /></button>
                      </div>
                      <label>Label<input required value={addressDraft.label} onChange={(event) => setAddressDraft({ ...addressDraft, label: event.target.value })} placeholder="Home, work..." /></label>
                      <label>Address<input required value={addressDraft.line} onChange={(event) => setAddressDraft({ ...addressDraft, line: event.target.value })} placeholder="Apartment, street, area" /></label>
                      <label>City<input required value={addressDraft.city} onChange={(event) => setAddressDraft({ ...addressDraft, city: event.target.value })} placeholder="City" /></label>
                      <button className="ch-button ch-button-primary" type="submit">Save address</button>
                    </form>
                  )}
                </section>

                <section className="ch-drawer-section" id="drawer-payments" aria-labelledby="ch-drawer-payments-title">
                  <h3 id="ch-drawer-payments-title">Payment methods</h3>
                  <div className="ch-payment-method">
                    <span className="ch-payment-card-mark">VISA</span>
                    <span><strong>Visa ending in 4242</strong><small>Default payment method</small></span>
                    <Icon name="check" size={16} />
                  </div>
                  <button className="ch-inline-action" type="button" onClick={() => showNotice('Payment methods are managed securely with your bookings.')}>Manage payments <Icon name="arrow" size={14} /></button>
                </section>

                <section className="ch-drawer-section" id="drawer-settings" aria-labelledby="ch-drawer-settings-title">
                  <h3 id="ch-drawer-settings-title">Notification preferences</h3>
                  <div className="ch-preference-card">
                    <div><strong>Booking updates by email</strong><span>Appointment and booking updates.</span></div>
                    <button className={`ch-switch${emailNotifications ? ' is-on' : ''}`} type="button" role="switch" aria-checked={emailNotifications} aria-label="Booking updates by email" onClick={() => setEmailNotifications((enabled) => !enabled)}><span /></button>
                    <div><strong>Booking updates by SMS</strong><span>Know when your provider is on the way.</span></div>
                    <button className={`ch-switch${smsNotifications ? ' is-on' : ''}`} type="button" role="switch" aria-checked={smsNotifications} aria-label="Booking updates by SMS" onClick={() => setSmsNotifications((enabled) => !enabled)}><span /></button>
                  </div>
                </section>

                <section className="ch-drawer-section" id="drawer-security" aria-labelledby="ch-drawer-security-title">
                  <h3 id="ch-drawer-security-title">Security</h3>
                  <p className="ch-security-copy">Your password and account details are protected.</p>
                  <button className="ch-inline-action" type="button" onClick={() => showNotice('Password changes are handled through the secure account recovery flow.')}>Change password <Icon name="arrow" size={14} /></button>
                </section>
              </div>
            </aside>
          </div>
        )}

      <nav className="ch-bottom-nav" aria-label="Quick navigation">
        <button type="button" onClick={() => scrollToSection('dashboard-top')}><Icon name="home" size={19} /><span>Home</span></button>
        <button type="button" onClick={() => scrollToSection('upcoming-bookings')}><Icon name="calendar" size={19} /><span>Bookings</span></button>
          <button className="ch-bottom-book" type="button" onClick={() => scrollToSection('dashboard-top')} aria-label="Book a service"><Icon name="plus" size={21} /><span>Book</span></button>
        <button type="button" onClick={() => scrollToSection('saved-providers')}><Icon name="heart" size={19} /><span>Saved</span></button>
          <button type="button" onClick={() => openProfileDrawer()}><Icon name="settings" size={19} /><span>Profile</span></button>
      </nav>

      {notice && (
        <div className="ch-toast" role="status" aria-live="polite">
          <Icon name="check" size={17} />{notice}
          <button type="button" aria-label="Dismiss notification" onClick={() => setNotice('')}><Icon name="close" size={15} /></button>
        </div>
      )}
    </main>
  )
}

const dashboardStyles = `
.app-shell:has(.ch-dashboard) { background: #f8faf8; }
.app-shell:has(.ch-dashboard) > .site-header { display: none !important; }
.app-shell:has(.ch-dashboard) > .layout-content {
  width: min(100%, 1440px);
  max-width: 1440px;
  margin: 0 auto;
  padding-inline: 32px;
}
.ch-dashboard-header {
  min-width: 0; height: 76px; margin: 0 0 28px; padding: 0 22px; position: sticky; z-index: 20; top: 0;
  display: grid; grid-template-columns: 185px minmax(0, 1fr) auto; align-items: center; gap: 20px;
  border: 1px solid #e4ebe2; border-top: 0; border-radius: 0 0 18px 18px; background: rgba(255,255,255,.97);
  box-shadow: 0 4px 16px rgba(28,73,58,.045); backdrop-filter: blur(14px);
}
.ch-dashboard-brand { display: inline-flex; align-items: center; gap: 9px; color: #187653; font-size: 1.08rem; font-weight: 750; letter-spacing: -.04em; text-decoration: none; }
.ch-dashboard-brand svg { width: 30px; height: 30px; }
.ch-header-nav { min-width: 0; display: flex; align-items: center; justify-content: center; gap: 5px; }
.ch-header-nav button, .ch-header-nav a { min-height: 40px; padding: 0 14px; display: inline-flex; align-items: center; justify-content: center; border: 0; border-radius: 999px; background: transparent; color: #53675a; font: inherit; font-size: .78rem; font-weight: 600; text-decoration: none; white-space: nowrap; cursor: pointer; transition: background 160ms ease, color 160ms ease, transform 160ms ease; }
.ch-header-nav button:hover, .ch-header-nav a:hover { background: #f1f6ef; color: #187653; transform: translateY(-1px); }
.ch-header-nav button.is-active { background: #eaf3e7; color: #176844; }
.ch-dashboard-header-actions { display: flex; align-items: center; gap: 4px; }
.ch-header-notifications {
  width: 40px; height: 40px; position: relative; display: grid; place-items: center;
  border: 1px solid transparent; border-radius: 12px; background: transparent; color: #355a43;
  cursor: pointer; transition: background 160ms ease, color 160ms ease;
}
.ch-header-notifications:hover { background: #edf5eb; color: #187653; }
.ch-header-badge, .ch-notification-count {
  min-width: 17px; height: 17px; padding: 0 4px; position: absolute; top: 1px; right: 0;
  display: grid; place-items: center; border: 2px solid #fffefa; border-radius: 99px;
  background: #d76651; color: #fff; font-size: .56rem; font-weight: 750; line-height: 1;
  animation: ch-badge-pulse 2.8s ease-in-out infinite;
}
.ch-notifications-area { position: relative; }
.ch-notifications-popover { width: 350px; max-height: min(460px, calc(100vh - 100px)); padding: 12px; position: absolute; z-index: 25; top: calc(100% + 10px); right: -46px; overflow-y: auto; border: 1px solid #e1e9df; border-radius: 16px; background: #fff; box-shadow: 0 16px 38px rgba(28,73,58,.14); animation: ch-menu-in 160ms ease both; }
.ch-notifications-popover[hidden] { display: none; }
.ch-notifications-heading { padding: 3px 4px 10px; display: flex; align-items: center; justify-content: space-between; color: #304b3a; font-size: .82rem; }
.ch-notifications-heading button { padding: 5px 0; border: 0; background: transparent; color: #287452; font: inherit; font-size: .66rem; font-weight: 650; cursor: pointer; }
.ch-notifications-popover .ch-notification { padding: 10px 5px; }
.ch-notifications-popover .ch-notification:last-child { border-bottom: 0; }
.ch-notifications-popover .ch-notification strong { font-size: .7rem; }
.ch-notifications-popover .ch-notification p { font-size: .63rem; }
.ch-header-profile { position: relative; }
.ch-header-profile-trigger {
  min-height: 44px; padding: 4px 10px 4px 5px; display: inline-flex; align-items: center; gap: 9px;
  border: 1px solid transparent; border-radius: 999px; background: transparent; color: #304b3a;
  font: inherit; font-size: .8rem; font-weight: 650; cursor: pointer; transition: background 160ms ease, border-color 160ms ease;
}
.ch-header-profile-trigger:hover, .ch-header-profile-trigger[aria-expanded="true"] { border-color: #e2ebe0; background: #f0f5ed; }
.ch-header-profile-trigger > svg { color: #6d8070; transition: transform 160ms ease; }
.ch-header-profile-trigger[aria-expanded="true"] > svg { transform: rotate(180deg); }
.ch-avatar { width: 34px; height: 34px; display: grid; flex: 0 0 auto; place-items: center; border: 2px solid #fff; border-radius: 50%; background: #dcebdd; color: #236744; font-size: .8rem; font-weight: 750; box-shadow: 0 0 0 1px #dce8dd; }
.ch-profile-menu {
  width: 238px; padding: 8px; position: absolute; z-index: 30; top: calc(100% + 9px); right: 0;
  display: grid; border: 1px solid #e1e9df; border-radius: 16px; background: #fffefa;
  box-shadow: 0 16px 38px rgba(28, 73, 58, .15); animation: ch-menu-in 160ms ease both;
}
.ch-profile-menu[hidden] { display: none; }
.ch-profile-menu-heading { padding: 9px 9px 12px; display: flex; align-items: center; gap: 10px; border-bottom: 1px solid #edf0ea; }
.ch-profile-menu-heading > span:last-child { display: flex; flex-direction: column; gap: 2px; }
.ch-profile-menu-heading strong { color: #2f4b39; font-size: .79rem; }
.ch-profile-menu-heading small { color: #7d897e; font-size: .67rem; }
.ch-profile-menu > a, .ch-profile-menu > button { min-height: 38px; padding: 0 10px; display: flex; align-items: center; border: 0; border-radius: 9px; background: transparent; color: #4a6250; font: inherit; font-size: .76rem; text-align: left; text-decoration: none; cursor: pointer; transition: background 140ms ease, color 140ms ease; }
.ch-profile-menu > a:first-of-type, .ch-profile-menu > button:first-of-type { margin-top: 5px; }
.ch-profile-menu > a:hover, .ch-profile-menu > button:hover { background: #eff5ed; color: #187653; }
.ch-profile-menu > a.ch-profile-logout { margin-top: 5px; border-top: 1px solid #edf0ea; border-radius: 0 0 9px 9px; color: #9b5147; }
.ch-profile-menu > a.ch-profile-logout:hover { background: #fbefed; color: #94483f; }
.ch-profile-layer { position: fixed; z-index: 50; inset: 0; display: flex; justify-content: flex-end; }
.ch-profile-backdrop { position: absolute; inset: 0; border: 0; background: rgba(23,43,32,.34); cursor: default; animation: ch-backdrop-in 180ms ease both; }
.ch-profile-drawer { width: min(480px, 100%); height: 100%; padding: 22px 22px 0; position: relative; display: flex; flex-direction: column; border-left: 1px solid #e1e9df; background: #fffefa; box-shadow: -16px 0 44px rgba(28,73,58,.15); animation: ch-drawer-in 220ms ease both; }
.ch-drawer-heading { min-height: 62px; display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.ch-drawer-heading h2 { margin: 4px 0 0; color: #203d31; font-size: 1.35rem; letter-spacing: -.04em; }
.ch-drawer-scroll { min-height: 0; padding: 8px 2px 30px 0; overflow-y: auto; overscroll-behavior: contain; scroll-behavior: smooth; }
.ch-drawer-section { padding: 19px 0; border-bottom: 1px solid #e9eee6; scroll-margin-top: 12px; }
.ch-drawer-section:last-child { border-bottom: 0; }
.ch-drawer-section h3 { margin: 0 0 12px; color: #304b3a; font-size: .9rem; }
.ch-drawer-section-heading { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
.ch-drawer-section-heading h3 { margin-bottom: 10px; }
.ch-drawer-profile-summary { margin: 0 0 16px; display: flex; align-items: center; gap: 12px; }
.ch-drawer-profile-summary img { width: 54px; height: 54px; border: 2px solid #e2eae0; border-radius: 50%; object-fit: cover; }
.ch-drawer-profile-summary > div { min-width: 0; flex: 1; display: flex; flex-direction: column; gap: 4px; }
.ch-drawer-profile-summary strong { color: #2a4736; font-size: .94rem; }
.ch-drawer-profile-summary span { color: #748176; font-size: .69rem; }
.ch-profile-fields { margin: 0; display: grid; gap: 12px; }
.ch-profile-fields > div { padding-bottom: 10px; border-bottom: 1px solid #edf0ea; }
.ch-profile-fields > div:last-child { padding-bottom: 0; border-bottom: 0; }
.ch-profile-fields dt { margin-bottom: 4px; color: #778579; font-size: .65rem; }
.ch-profile-fields dd { margin: 0; overflow-wrap: anywhere; color: #304b3a; font-size: .78rem; font-weight: 600; }
.ch-profile-edit-form { display: grid; gap: 10px; }
.ch-profile-edit-form label { display: grid; gap: 5px; color: #536a59; font-size: .69rem; font-weight: 650; }
.ch-profile-edit-form input { width: 100%; min-height: 39px; padding: 0 10px; border: 1px solid #dce8dd; border-radius: 9px; background: white; color: #304b3a; font-size: .77rem; }
.ch-profile-form-actions { display: flex; gap: 8px; padding-top: 3px; }
.ch-security-copy { margin: 0 0 7px; color: #748176; font-size: .72rem; line-height: 1.5; }
.ch-dashboard {
  --ch-green: #187653;
  --ch-green-dark: #174332;
  --ch-ink: #203d31;
  --ch-muted: #637468;
  --ch-line: #e4ebe2;
  --ch-paper: #fffefa;
  --ch-soft: #f3f6ef;
  min-height: calc(100vh - 72px);
  max-width: none;
  padding: 0 0 42px;
  display: block;
  color: var(--ch-ink);
  font: inherit;
}
.ch-dashboard * { box-sizing: border-box; }
.ch-dashboard button, .ch-dashboard input { font: inherit; }
.ch-dashboard button, .ch-dashboard a { -webkit-tap-highlight-color: transparent; }
.ch-dashboard button:focus-visible, .ch-dashboard a:focus-visible, .ch-dashboard input:focus-visible {
  outline: 3px solid rgba(24, 118, 83, .3);
  outline-offset: 3px;
}
.ch-eyebrow { color: #63816d; font-size: .67rem; font-weight: 750; letter-spacing: .14em; }
.ch-icon-button {
  width: 34px; height: 34px; display: inline-grid; place-items: center;
  border: 1px solid var(--ch-line); border-radius: 10px; background: #fff; color: #476253;
  cursor: pointer; transition: background 160ms ease, color 160ms ease, transform 160ms ease;
}
.ch-icon-button:hover { background: #eef5eb; color: var(--ch-green); transform: translateY(-1px); }
.ch-main { width: 100%; min-width: 0; margin: 0 auto; display: flex; flex-direction: column; animation: ch-fade-up 420ms ease both; }
.ch-welcome {
  min-height: 284px; margin-bottom: 20px; padding: 34px clamp(22px, 5vw, 64px);
  position: relative; display: flex; align-items: center; overflow: hidden; isolation: isolate;
  border: 1px solid #dfeadd; border-radius: 24px;
  background: linear-gradient(112deg, #f3f8f1 0%, #edf5ec 55%, #f5f4e9 100%);
}
.ch-welcome::before, .ch-welcome::after {
  width: 210px; height: 210px; position: absolute; z-index: -1; border-radius: 50%; content: '';
  background: rgba(190, 219, 191, .28); filter: blur(1px); animation: ch-float 8s ease-in-out infinite;
}
.ch-welcome::before { top: -110px; right: 12%; }
.ch-welcome::after { width: 150px; height: 150px; right: 30%; bottom: -96px; background: rgba(223, 229, 187, .34); animation-delay: -3s; }
.ch-welcome-copy { width: 100%; max-width: 880px; min-width: 0; position: relative; z-index: 1; }
.ch-welcome h1 { margin: 0 0 5px; color: #173a30; font-size: clamp(2rem, 4vw, 3rem); font-weight: 700; letter-spacing: -.055em; line-height: 1.16; }
.ch-welcome h1 span { display: inline-block; font-size: .88em; animation: ch-wave 2.6s ease-in-out infinite; transform-origin: 70% 70%; }
.ch-welcome-copy > p { margin: 0; color: #52685a; font-size: .98rem; }
.ch-welcome-copy > .ch-search-prompt { margin-top: 21px; color: #294536; font-size: .91rem; font-weight: 650; }
.ch-search {
  width: min(100%, 740px); min-height: 64px; margin-top: 10px; padding: 7px 8px 7px 19px;
  position: relative; display: flex; align-items: center; gap: 11px; border: 1px solid #dce8dd;
  border-radius: 17px; background: rgba(255, 255, 255, .94); color: #65806c;
  box-shadow: 0 10px 24px rgba(36, 76, 52, .09);
}
.ch-search:focus-within { border-color: #89b695; box-shadow: 0 0 0 4px rgba(24,118,83,.09), 0 9px 24px rgba(36,76,52,.1); }
.ch-search input { width: 100%; min-width: 0; height: 46px; border: 0; outline: 0; background: transparent; color: #264537; font-size: .97rem; }
.ch-search input::placeholder { color: #87958a; }
.ch-search > button { width: 48px; height: 48px; flex: 0 0 auto; display: grid; place-items: center; border: 0; border-radius: 12px; background: var(--ch-green); color: #fff; cursor: pointer; transition: transform 160ms ease, background 160ms ease; }
.ch-search > button:hover { transform: translateX(2px); background: #105f42; }
.ch-search-suggestions { position: absolute; z-index: 5; top: calc(100% + 7px); right: 0; left: 0; padding: 6px; border: 1px solid var(--ch-line); border-radius: 12px; background: #fffefa; box-shadow: 0 12px 26px rgba(28, 73, 58, .12); }
.ch-search-suggestions a { padding: 10px 11px; display: flex; justify-content: space-between; border-radius: 8px; color: #294b39; font-size: .85rem; text-decoration: none; }
.ch-search-suggestions a:hover { background: #eef5eb; }
.ch-quick-links { margin-top: 10px; display: flex; flex-wrap: wrap; align-items: center; gap: 7px; }
.ch-quick-links > span { margin-right: 2px; color: #728176; font-size: .74rem; }
.ch-quick-links a { padding: 5px 10px; border: 1px solid rgba(211, 226, 211, .9); border-radius: 999px; background: rgba(255, 255, 255, .55); color: #42624e; font-size: .71rem; text-decoration: none; transition: color 150ms ease, background 150ms ease, border-color 150ms ease; }
.ch-quick-links a:hover { border-color: #9dc5a6; background: #fff; color: var(--ch-green); }
.ch-quick-stats { margin-bottom: 32px; display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 14px; }
.ch-quick-stat { min-width: 0; min-height: 108px; padding: 15px 16px; display: flex; align-items: center; gap: 12px; border: 1px solid #e2eae0; border-radius: 18px; background: var(--ch-paper); color: inherit; text-align: left; box-shadow: 0 5px 16px rgba(28,73,58,.035); transition: transform 170ms ease, box-shadow 170ms ease, border-color 170ms ease; }
button.ch-quick-stat { cursor: pointer; }
.ch-quick-stat:hover { transform: translateY(-3px); border-color: #c8ddc8; box-shadow: 0 12px 25px rgba(28,73,58,.08); }
.ch-quick-stat > span:nth-child(2) { min-width: 0; flex: 1; display: flex; flex-direction: column; gap: 3px; }
.ch-quick-stat small { color: #728176; font-size: .59rem; font-weight: 750; letter-spacing: .09em; }
.ch-quick-stat strong { color: #294536; font-size: 1.2rem; font-weight: 750; letter-spacing: -.035em; }
.ch-quick-stat > span > span { overflow: hidden; color: #788579; font-size: .66rem; text-overflow: ellipsis; white-space: nowrap; }
.ch-quick-stat > svg { flex: 0 0 auto; color: #75917a; }
.ch-quick-stat-icon { width: 38px; height: 38px; display: grid; flex: 0 0 auto; place-items: center; border-radius: 12px; background: #edf5eb; color: #34794f; }
.ch-quick-stat-booking { border-color: #d6e5d6; background: linear-gradient(120deg,#fff 0%,#f4f8f1 100%); }
.ch-section { min-width: 0; margin: 0 0 24px; scroll-margin-top: 92px; }
.ch-section-heading { margin-bottom: 16px; display: flex; align-items: flex-end; justify-content: space-between; gap: 16px; }
.ch-section-heading h2 { margin: 5px 0 0; color: #203d31; font-size: clamp(1.27rem, 2vw, 1.65rem); font-weight: 700; letter-spacing: -.04em; line-height: 1.2; }
.ch-text-link { padding: 5px 0; display: inline-flex; align-items: center; gap: 6px; border: 0; background: transparent; color: #287452; font-size: .82rem; font-weight: 650; text-decoration: none; white-space: nowrap; cursor: pointer; }
.ch-text-link:hover { color: #174e34; }
.ch-booking-card { padding: 15px; display: grid; grid-template-columns: 190px minmax(0, 1fr); gap: 22px; border: 1px solid #e2eae0; border-radius: 24px; background: var(--ch-paper); box-shadow: 0 5px 18px rgba(28, 73, 58, .035); transition: transform 180ms ease, box-shadow 180ms ease; }
.ch-booking-card:hover { transform: translateY(-2px); box-shadow: 0 13px 30px rgba(28, 73, 58, .09); }
.ch-booking-image { width: 100%; height: 100%; min-height: 225px; border-radius: 13px; background: #eaf1e7; object-fit: cover; }
.ch-booking-details { min-width: 0; padding: 5px 5px 4px 0; }
.ch-booking-title-row { display: flex; align-items: flex-start; justify-content: space-between; gap: 14px; }
.ch-booking-kicker { color: #6d8573; font-size: .65rem; font-weight: 750; letter-spacing: .12em; }
.ch-booking-title-row h3 { margin: 4px 0 0; color: #203d31; font-size: 1.19rem; letter-spacing: -.025em; }
.ch-status { min-height: 27px; padding: 0 10px; display: inline-flex; flex: 0 0 auto; align-items: center; gap: 6px; border-radius: 999px; background: #e8f4e9; color: #26734e; font-size: .69rem; font-weight: 700; transition: background 180ms ease, color 180ms ease; }
.ch-status > span { width: 6px; height: 6px; border-radius: 50%; background: currentColor; }
.ch-status-pending { background: #fff4dc; color: #8d6420; }
.ch-status-on-the-way { background: #eaf1fb; color: #476da5; }
.ch-status-completed { background: #e8f4e9; color: #26734e; }
.ch-status-cancelled { background: #fbeceb; color: #a64c46; }
.ch-provider-line { margin-top: 15px; display: flex; align-items: center; gap: 9px; }
.ch-provider-line img { width: 36px; height: 36px; border: 2px solid #e3ece1; border-radius: 50%; object-fit: cover; }
.ch-provider-line > span { display: flex; flex-direction: column; gap: 2px; }
.ch-provider-line strong { color: #304b3b; font-size: .8rem; }
.ch-provider-line small { display: inline-flex; align-items: center; gap: 3px; color: #758378; font-size: .69rem; }
.ch-provider-line small svg, .ch-provider-rating svg { color: #c49335; fill: #e3b448; }
.ch-booking-meta { margin-top: 14px; display: flex; flex-wrap: wrap; gap: 8px 18px; }
.ch-booking-meta span { display: inline-flex; align-items: center; gap: 6px; color: #5a7061; font-size: .75rem; }
.ch-booking-meta svg { color: #64856c; }
.ch-booking-progress { margin: 15px 0 0; padding: 0; display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); list-style: none; }
.ch-booking-progress li { min-width: 0; position: relative; display: flex; flex-direction: column; align-items: flex-start; gap: 6px; color: #96a097; font-size: .61rem; white-space: nowrap; }
.ch-booking-progress li:not(:last-child)::after { height: 2px; position: absolute; top: 6px; right: 3px; left: 16px; background: #e6ece4; content: ''; }
.ch-booking-progress li.is-complete:not(:last-child)::after { background: #8fbd98; }
.ch-progress-dot { width: 14px; height: 14px; z-index: 1; display: grid; place-items: center; border: 2px solid #dfe7dd; border-radius: 50%; background: #fff; color: #fff; }
.ch-booking-progress li.is-complete { color: #477354; }
.ch-booking-progress li.is-complete .ch-progress-dot { border-color: #4a9363; background: #4a9363; }
.ch-booking-actions { margin-top: 17px; display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.ch-button { min-height: 37px; padding: 0 12px; display: inline-flex; align-items: center; justify-content: center; gap: 7px; border: 1px solid transparent; border-radius: 9px; font-size: .74rem !important; font-weight: 650; text-decoration: none; cursor: pointer; transition: transform 150ms ease, background 150ms ease, border-color 150ms ease; }
.ch-button:active { transform: scale(.98); }
.ch-button-primary { border-color: var(--ch-green); background: var(--ch-green); color: white; }
.ch-button-primary:hover { background: #105f42; }
.ch-button-secondary { border-color: #dce8dd; background: white; color: #3d6149; }
.ch-button-secondary:hover { border-color: #b7cfba; background: #f5f8f3; }
.ch-button-quiet { background: transparent; color: #78847b; }
.ch-button-quiet:hover { background: #f7efed; color: #a64c46; }
.ch-reschedule { margin-top: 12px; padding: 10px 12px; display: flex; align-items: center; gap: 10px; border-radius: 10px; background: #f1f6ef; color: #46634e; font-size: .76rem; }
.ch-reschedule > span { font-weight: 650; }
.ch-reschedule > button:not(.ch-icon-button) { padding: 7px 10px; border: 1px solid #cfe0cf; border-radius: 8px; background: white; color: #286d4b; cursor: pointer; }
.ch-reschedule .ch-icon-button { width: 30px; height: 30px; margin-left: auto; }
.ch-service-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 16px; }
.ch-service-card { min-width: 0; overflow: hidden; border: 1px solid #e5ebe2; border-radius: 15px; background: var(--ch-paper); box-shadow: 0 5px 16px rgba(28, 73, 58, .035); transition: transform 180ms ease, box-shadow 180ms ease, border-color 180ms ease; }
.ch-service-card:hover { transform: translateY(-4px); border-color: #c8ddc8; box-shadow: 0 14px 28px rgba(28, 73, 58, .1); }
.ch-service-image-link { height: 132px; position: relative; display: block; overflow: hidden; background: #e8eee4; }
.ch-service-image { width: 100%; height: 100%; object-fit: cover; transition: transform 300ms ease; }
.ch-service-card:hover .ch-service-image, .ch-recommend-card:hover img { transform: scale(1.045); }
.ch-service-image-overlay { position: absolute; inset: 45% 0 0; background: linear-gradient(transparent, rgba(20, 45, 31, .12)); pointer-events: none; }
.ch-service-arrow { width: 32px; height: 32px; position: absolute; right: 10px; bottom: 10px; display: grid; place-items: center; border-radius: 50%; background: rgba(255,255,255,.94); color: var(--ch-green); box-shadow: 0 3px 9px rgba(0,0,0,.1); transition: transform 160ms ease; }
.ch-service-card:hover .ch-service-arrow, .ch-recommend-card:hover .ch-service-arrow { transform: translateX(2px); }
.ch-service-card-copy { min-height: 68px; padding: 10px 11px 11px; display: flex; align-items: center; justify-content: space-between; gap: 6px; }
.ch-service-card-copy h3 { margin: 0 0 3px; overflow: hidden; color: #294536; font-size: .88rem; font-weight: 700; text-overflow: ellipsis; white-space: nowrap; }
.ch-service-card-copy span { color: #788579; font-size: .69rem; }
.ch-service-card-copy span strong { color: #365845; font-size: .74rem; }
.ch-book-now { padding: 7px 9px; flex: 0 0 auto; border-radius: 8px; background: #eaf3e7; color: #286d4b; font-size: .68rem; font-weight: 700; text-decoration: none; transition: background 150ms ease, color 150ms ease; }
.ch-book-now:hover { background: var(--ch-green); color: white; }
.ch-history-card { padding: 2px 20px; border: 1px solid #e4ebe2; border-radius: 16px; background: var(--ch-paper); box-shadow: 0 5px 18px rgba(28, 73, 58, .035); }
.ch-history-row { min-height: 88px; display: grid; grid-template-columns: 34px minmax(0, 1fr) auto auto; align-items: center; gap: 15px; border-bottom: 1px solid #edf0ea; animation: ch-slide-in 380ms ease both; }
.ch-history-row:last-child { border-bottom: 0; }
.ch-history-row:nth-child(2) { animation-delay: 60ms; }
.ch-history-row:nth-child(3) { animation-delay: 120ms; }
.ch-timeline-marker { width: 32px; height: 32px; display: grid; place-items: center; border: 1px solid #d9e8d8; border-radius: 50%; background: #eff6ed; color: #47805a; }
.ch-history-title { display: flex; align-items: center; flex-wrap: wrap; gap: 9px; }
.ch-history-title h3 { margin: 0; color: #2a4736; font-size: .85rem; }
.ch-history-status { display: inline-flex; align-items: center; gap: 3px; color: #56805d; font-size: .66rem; font-weight: 650; }
.ch-history-main p { margin: 4px 0 0; color: #768278; font-size: .72rem; }
.ch-history-main p span { padding: 0 3px; }
.ch-history-amount { color: #304c39; font-size: .85rem; white-space: nowrap; }
.ch-history-actions { display: flex; align-items: center; gap: 10px; }
.ch-history-actions button, .ch-history-actions a { padding: 5px 0; border: 0; background: none; color: #317451; font-size: .69rem; font-weight: 650; text-decoration: none; white-space: nowrap; cursor: pointer; }
.ch-history-actions button:hover, .ch-history-actions a:hover { text-decoration: underline; text-underline-offset: 3px; }
.ch-provider-scroller { padding: 2px 2px 10px; display: grid; grid-auto-columns: minmax(250px, 1fr); grid-auto-flow: column; gap: 14px; overflow-x: auto; overscroll-behavior-inline: contain; scroll-snap-type: x mandatory; scrollbar-color: #cbdcca transparent; scrollbar-width: thin; }
.ch-provider-card { min-width: 0; min-height: 154px; padding: 15px; position: relative; display: flex; align-items: flex-start; gap: 13px; border: 1px solid #e2eae0; border-radius: 16px; background: var(--ch-paper); box-shadow: 0 5px 16px rgba(28,73,58,.04); scroll-snap-align: start; transition: transform 180ms ease, box-shadow 180ms ease; }
.ch-provider-card:hover { transform: translateY(-3px); box-shadow: 0 12px 26px rgba(28,73,58,.09); }
.ch-provider-photo { width: 66px; height: 66px; flex: 0 0 auto; border: 2px solid #e8efe5; border-radius: 15px; background: #e9eee7; object-fit: cover; }
.ch-provider-info { min-width: 0; padding-right: 12px; }
.ch-provider-specialty { color: #748276; font-size: .65rem; }
.ch-provider-info h3 { margin: 2px 0 5px; color: #2a4736; font-size: .9rem; }
.ch-provider-rating { display: flex; align-items: center; gap: 4px; color: #385943; font-size: .72rem; }
.ch-provider-rating span { color: #77847a; }
.ch-provider-info p { margin: 6px 0 9px; display: flex; align-items: center; gap: 4px; color: #748176; font-size: .66rem; }
.ch-favorite-button { width: 31px; height: 31px; position: absolute; top: 10px; right: 10px; display: grid; place-items: center; border: 1px solid #e9eee7; border-radius: 50%; background: white; color: #c56a6a; cursor: pointer; transition: transform 150ms ease, background 150ms ease; }
.ch-favorite-button:hover { transform: scale(1.08); background: #fff4f3; }
.ch-favorite-button svg { fill: currentColor; }
.ch-provider-actions { display: flex; gap: 7px; }
.ch-provider-actions a { padding: 6px 8px; border: 1px solid #dce8dd; border-radius: 7px; color: #326e4b; font-size: .66rem; font-weight: 650; text-decoration: none; white-space: nowrap; }
.ch-provider-actions a:last-child { border-color: #187653; background: #187653; color: white; }
.ch-provider-actions a:hover { filter: brightness(.96); }
.ch-empty-state { min-height: 140px; padding: 20px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px; border: 1px dashed #cbdcca; border-radius: 15px; color: #647968; text-align: center; }
.ch-empty-state strong { color: #365845; font-size: .88rem; }
.ch-empty-state span { font-size: .75rem; }
.ch-two-column { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: clamp(18px, 2.4vw, 30px); }
.ch-two-column .ch-section { min-width: 0; }
.ch-notification-list { overflow: hidden; border: 1px solid #e4ebe2; border-radius: 15px; background: var(--ch-paper); }
.ch-notification { min-height: 78px; padding: 12px 13px; position: relative; display: flex; align-items: flex-start; gap: 10px; border-bottom: 1px solid #edf0ea; }
.ch-notification:last-child { border-bottom: 0; }
.ch-notification.is-unread { background: linear-gradient(90deg, #f3f8f1, #fffefa 75%); }
.ch-notification-icon { width: 34px; height: 34px; flex: 0 0 auto; display: grid; place-items: center; border-radius: 11px; background: #eaf3e7; color: #397c54; }
.ch-notification > div { min-width: 0; padding-right: 12px; }
.ch-notification strong { display: block; color: #2e4938; font-size: .76rem; line-height: 1.4; }
.ch-notification p { margin: 3px 0 2px; color: #748176; font-size: .67rem; }
.ch-notification small { color: #99a197; font-size: .61rem; }
.ch-unread-dot { width: 7px; height: 7px; position: absolute; top: 17px; right: 14px; border-radius: 50%; background: #38a169; box-shadow: 0 0 0 4px rgba(56,161,105,.1); }
.ch-add-button { min-height: 34px; padding: 0 10px; display: inline-flex; align-items: center; gap: 5px; border: 1px solid #dce8dd; border-radius: 9px; background: white; color: #317451; font-size: .75rem; font-weight: 650; cursor: pointer; }
.ch-add-button:hover { border-color: #b7cfba; background: #f4f8f1; }
.ch-address-list { display: grid; gap: 9px; }
.ch-address-card { min-width: 0; padding: 12px; display: flex; align-items: flex-start; gap: 10px; border: 1px solid #e4ebe2; border-radius: 13px; background: var(--ch-paper); }
.ch-address-icon { width: 32px; height: 32px; flex: 0 0 auto; display: grid; place-items: center; border-radius: 10px; background: #eef5eb; color: #397c54; }
.ch-address-copy { min-width: 0; flex: 1; }
.ch-address-copy > div { display: flex; align-items: center; gap: 7px; }
.ch-address-copy strong { color: #304b3a; font-size: .78rem; }
.ch-default-badge { padding: 3px 6px; border-radius: 99px; background: #eaf3e7; color: #36734b; font-size: .58rem; font-weight: 700; }
.ch-address-copy p { margin: 4px 0 0; color: #748176; font-size: .68rem; line-height: 1.45; }
.ch-address-actions { display: flex; gap: 3px; }
.ch-address-actions button { width: 29px; height: 29px; display: grid; place-items: center; border: 0; border-radius: 7px; background: transparent; color: #738276; cursor: pointer; }
.ch-address-actions button:hover { background: #eef5eb; color: #287452; }
.ch-address-actions button:last-child:hover { background: #fbeceb; color: #a64c46; }
.ch-address-empty { margin: 0; padding: 15px; border: 1px dashed #cbdcca; border-radius: 12px; color: #6d7f70; font-size: .78rem; }
.ch-address-form { margin-top: 12px; padding: 13px; display: grid; gap: 9px; border: 1px solid #dce8dd; border-radius: 13px; background: #f7faf5; }
.ch-form-heading { display: flex; align-items: center; justify-content: space-between; color: #304b3a; font-size: .84rem; }
.ch-form-heading .ch-icon-button { width: 28px; height: 28px; }
.ch-address-form label { display: grid; gap: 4px; color: #536a59; font-size: .68rem; font-weight: 650; }
.ch-address-form input { width: 100%; min-height: 36px; padding: 0 9px; border: 1px solid #dce8dd; border-radius: 8px; background: white; color: #304b3a; font-size: .75rem; }
.ch-address-form .ch-button { justify-self: start; margin-top: 2px; }
.ch-summary-card { padding: 22px; display: grid; grid-template-columns: 1.1fr .9fr; gap: 22px; border: 1px solid #e2eae0; border-radius: 17px; background: var(--ch-paper); box-shadow: 0 6px 20px rgba(28,73,58,.04); }
.ch-summary-stats { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); align-content: center; gap: 12px; }
.ch-summary-stats article { min-width: 0; padding-right: 10px; display: flex; flex-direction: column; gap: 6px; border-right: 1px solid #edf0ea; }
.ch-summary-stats article:last-child { padding-right: 0; border-right: 0; }
.ch-summary-stats article > span { color: #6c7d70; font-size: .67rem; }
.ch-summary-stats article > strong { color: #234331; font-size: clamp(1.2rem, 2vw, 1.75rem); font-weight: 700; letter-spacing: -.045em; white-space: nowrap; }
.ch-summary-stats em { color: #63806b; font-size: .72rem; font-style: normal; letter-spacing: 0; }
.ch-summary-stats small { display: inline-flex; align-items: center; gap: 3px; color: #6c836f; font-size: .6rem; line-height: 1.35; }
.ch-spending-trend { min-width: 0; padding: 2px 0 0 16px; border-left: 1px solid #edf0ea; }
.ch-spending-trend > div:first-child { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; }
.ch-spending-trend > div:first-child span { color: #385640; font-size: .72rem; font-weight: 700; }
.ch-spending-trend > div:first-child small { color: #859087; font-size: .59rem; white-space: nowrap; }
.ch-spending-trend svg { width: 100%; height: 70px; margin-top: 7px; overflow: visible; }
.ch-chart-labels { display: flex; justify-content: space-between; color: #929b91; font-size: .58rem; }
.ch-recommend-reason { color: #758579; font-size: .71rem; }
.ch-recommend-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 14px; }
.ch-recommend-card { min-width: 0; min-height: 125px; padding: 9px; position: relative; display: flex; align-items: center; gap: 11px; overflow: hidden; border: 1px solid #e4ebe2; border-radius: 14px; background: var(--ch-paper); color: inherit; text-decoration: none; transition: transform 170ms ease, box-shadow 170ms ease; }
.ch-recommend-card:hover { transform: translateY(-3px); box-shadow: 0 11px 25px rgba(28,73,58,.08); }
.ch-recommend-card > img { width: 88px; height: 105px; flex: 0 0 auto; border-radius: 10px; background: #e9eee7; object-fit: cover; transition: transform 250ms ease; }
.ch-recommend-card > span:nth-of-type(1) { min-width: 0; padding-right: 22px; display: flex; flex-direction: column; gap: 5px; }
.ch-recommend-card small { color: #79907d; font-size: .55rem; font-weight: 750; letter-spacing: .1em; }
.ch-recommend-card strong { color: #2c4938; font-size: .85rem; }
.ch-recommend-card > span > span { color: #718174; font-size: .7rem; }
.ch-recommend-card .ch-service-arrow { width: 28px; height: 28px; right: 8px; bottom: 8px; }
.ch-repeat-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 14px; }
.ch-repeat-card { min-width: 0; padding: 10px; display: grid; grid-template-columns: 62px minmax(0, 1fr); align-items: center; gap: 4px 11px; border: 1px solid #e2eae0; border-radius: 17px; background: var(--ch-paper); box-shadow: 0 5px 16px rgba(28,73,58,.035); transition: transform 170ms ease, box-shadow 170ms ease; }
.ch-repeat-card:hover { transform: translateY(-3px); box-shadow: 0 12px 25px rgba(28,73,58,.08); }
.ch-repeat-card img { width: 62px; height: 62px; grid-row: span 2; border-radius: 12px; object-fit: cover; }
.ch-repeat-card > div { min-width: 0; display: flex; flex-direction: column; gap: 4px; }
.ch-repeat-card > div strong { overflow: hidden; color: #2c4938; font-size: .77rem; text-overflow: ellipsis; white-space: nowrap; }
.ch-repeat-card > div span { color: #7a877c; font-size: .63rem; }
.ch-repeat-card > a { display: inline-flex; align-items: center; gap: 5px; color: #287452; font-size: .67rem; font-weight: 700; text-decoration: none; }
.ch-repeat-card > a:hover { color: #174e34; }
.ch-profile-grid { display: grid; grid-template-columns: minmax(0, .88fr) minmax(0, 1.12fr); align-items: start; gap: 16px; }
.ch-profile-card { min-width: 0; padding: 16px; border: 1px solid #e2eae0; border-radius: 18px; background: var(--ch-paper); box-shadow: 0 5px 16px rgba(28,73,58,.035); }
.ch-profile-personal { padding: 20px; }
.ch-profile-card-heading { margin-bottom: 16px; display: flex; align-items: center; gap: 12px; }
.ch-profile-card-heading img { width: 52px; height: 52px; border: 2px solid #e2eae0; border-radius: 50%; object-fit: cover; }
.ch-profile-card-heading > div { display: flex; flex-direction: column; gap: 4px; }
.ch-profile-card-heading strong { color: #2a4736; font-size: .95rem; }
.ch-profile-card-heading span { color: #748176; font-size: .69rem; }
.ch-profile-fields { margin: 0; display: grid; gap: 12px; }
.ch-profile-fields > div { padding-bottom: 10px; border-bottom: 1px solid #edf0ea; }
.ch-profile-fields > div:last-child { padding-bottom: 0; border-bottom: 0; }
.ch-profile-fields dt { margin-bottom: 4px; color: #778579; font-size: .65rem; }
.ch-profile-fields dd { margin: 0; overflow-wrap: anywhere; color: #304b3a; font-size: .78rem; font-weight: 600; }
.ch-profile-stack { display: grid; gap: 10px; }
.ch-profile-card-title { margin-bottom: 10px; display: flex; align-items: center; gap: 9px; color: #304b3a; font-size: .79rem; }
.ch-profile-card-title .ch-address-icon { width: 30px; height: 30px; }
.ch-profile-card > p { margin: 0 0 9px; color: #748176; font-size: .7rem; line-height: 1.5; }
.ch-inline-action { padding: 4px 0; display: inline-flex; align-items: center; gap: 5px; border: 0; background: transparent; color: #287452; font-size: .68rem; font-weight: 700; cursor: pointer; }
.ch-inline-action:hover { color: #174e34; }
.ch-payment-method { margin: 0 0 6px; padding: 8px 0; display: flex; align-items: center; gap: 9px; border-top: 1px solid #edf0ea; }
.ch-payment-card-mark { padding: 5px 6px; border: 1px solid #dfe7e0; border-radius: 5px; color: #315a82; font-size: .55rem; font-weight: 800; }
.ch-payment-method > span:nth-child(2) { flex: 1; display: flex; flex-direction: column; gap: 2px; }
.ch-payment-method strong { color: #3a5543; font-size: .67rem; }
.ch-payment-method small { color: #829084; font-size: .59rem; }
.ch-payment-method > svg { color: #42865a; }
.ch-settings { margin-bottom: 28px; }
.ch-preference-card { padding: 5px 17px; display: grid; grid-template-columns: 1fr auto; align-items: center; column-gap: 18px; border: 1px solid #e4ebe2; border-radius: 15px; background: var(--ch-paper); }
.ch-preference-card > div { padding: 12px 0; display: flex; flex-direction: column; gap: 3px; border-bottom: 1px solid #edf0ea; }
.ch-preference-card > div:nth-last-of-type(1) { border-bottom: 0; }
.ch-preference-card strong { color: #304b3a; font-size: .77rem; }
.ch-preference-card span { color: #7a877c; font-size: .68rem; }
.ch-switch { width: 38px; height: 22px; padding: 2px; display: flex; align-items: center; border: 0; border-radius: 99px; background: #cdd6cd; cursor: pointer; transition: background 160ms ease; }
.ch-switch span { width: 18px; height: 18px; border-radius: 50%; background: white; box-shadow: 0 1px 3px rgba(0,0,0,.18); transition: transform 160ms ease; }
.ch-switch.is-on { background: var(--ch-green); }
.ch-switch.is-on span { transform: translateX(16px); }
.ch-bottom-nav { display: none; }
.ch-toast { max-width: min(460px, calc(100vw - 32px)); padding: 12px 13px; position: fixed; z-index: 20; right: 24px; bottom: 24px; display: flex; align-items: center; gap: 9px; border: 1px solid #dce8dd; border-radius: 12px; background: #fffefa; color: #315940; box-shadow: 0 10px 28px rgba(28,73,58,.15); font-size: .8rem; animation: ch-fade-up 180ms ease both; }
.ch-toast > svg { flex: 0 0 auto; color: #288255; }
.ch-toast button { width: 25px; height: 25px; margin-left: auto; display: grid; flex: 0 0 auto; place-items: center; border: 0; border-radius: 6px; background: transparent; color: #68796b; cursor: pointer; }
.ch-toast button:hover { background: #eef5eb; }
@keyframes ch-fade-up { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
@keyframes ch-slide-in { from { opacity: 0; transform: translateX(8px); } to { opacity: 1; transform: translateX(0); } }
@keyframes ch-float { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-8px); } }
@keyframes ch-wave { 0%, 60%, 100% { transform: rotate(0); } 65% { transform: rotate(14deg); } 75% { transform: rotate(-7deg); } 85% { transform: rotate(12deg); } }
@keyframes ch-menu-in { from { opacity: 0; transform: translateY(-5px) scale(.98); } to { opacity: 1; transform: translateY(0) scale(1); } }
@keyframes ch-badge-pulse { 0%, 100% { box-shadow: 0 0 0 0 rgba(215,102,81,0); } 50% { box-shadow: 0 0 0 4px rgba(215,102,81,.12); } }
@keyframes ch-backdrop-in { from { opacity: 0; } to { opacity: 1; } }
@keyframes ch-drawer-in { from { opacity: .8; transform: translateX(24px); } to { opacity: 1; transform: translateX(0); } }
@media (max-width: 1180px) {
  .ch-dashboard-header { grid-template-columns: 165px minmax(200px, 1fr) auto; gap: 14px; padding-inline: 16px; }
}
@media (max-width: 900px) {
  .ch-dashboard-header { grid-template-columns: 145px minmax(170px, 1fr) auto; gap: 10px; padding-inline: 12px; }
  .ch-dashboard-brand { font-size: .96rem; }
  .ch-welcome { min-height: 250px; padding: 28px; }
  .ch-booking-card { grid-template-columns: 150px minmax(0, 1fr); gap: 16px; border-radius: 20px; }
  .ch-history-row { grid-template-columns: 34px minmax(0, 1fr) auto; gap: 10px; }
  .ch-history-actions { grid-column: 2 / -1; margin: -13px 0 10px; }
  .ch-repeat-grid { grid-template-columns: 1fr; gap: 9px; }
}
@media (max-width: 640px) {
  .app-shell:has(.ch-dashboard) > .layout-content { padding-inline: 16px; }
  .ch-dashboard { min-height: auto; padding: 0 0 calc(88px + env(safe-area-inset-bottom)); display: block; }
  .ch-dashboard-header { width: calc(100% + 32px); height: auto; min-height: 110px; margin: 0 -16px 14px; padding: 9px 14px 11px; position: sticky; top: 0; grid-template-columns: minmax(0, 1fr) auto; grid-template-rows: 40px 42px; gap: 7px 10px; border-radius: 0 0 15px 15px; }
  .ch-dashboard-brand { gap: 7px; font-size: 1rem; }
  .ch-dashboard-brand svg { width: 27px; height: 27px; }
  .ch-dashboard-header-actions { gap: 1px; }
  .ch-header-notifications { width: 36px; height: 36px; }
  .ch-header-profile-trigger { min-height: 38px; padding: 2px 4px; gap: 3px; }
  .ch-header-profile-trigger .ch-avatar { width: 31px; height: 31px; }
  .ch-header-profile-trigger > svg { width: 13px; }
  .ch-main { animation-duration: 300ms; }
  .ch-booking-card { padding: 10px; grid-template-columns: 82px minmax(0, 1fr); gap: 11px; border-radius: 15px; }
  .ch-booking-image { min-height: 112px; max-height: 124px; border-radius: 10px; }
  .ch-booking-details { padding: 0; }
  .ch-booking-title-row { display: block; }
  .ch-booking-title-row h3 { max-width: 100%; margin-top: 3px; font-size: .9rem; }
  .ch-booking-kicker { font-size: .54rem; }
  .ch-status { min-height: 22px; margin-top: 6px; padding: 0 7px; font-size: .58rem; }
  .ch-status > span { width: 5px; height: 5px; }
  .ch-provider-line { margin-top: 8px; gap: 6px; }
  .ch-provider-line img { width: 27px; height: 27px; }
  .ch-provider-line strong { font-size: .67rem; }
  .ch-provider-line small { font-size: .58rem; }
  .ch-booking-meta { margin-top: 9px; display: grid; gap: 5px; }
  .ch-booking-meta span { gap: 5px; font-size: .64rem; }
  .ch-booking-meta svg { width: 13px; height: 13px; }
  .ch-booking-progress { margin-top: 9px; }
  .ch-booking-progress li { gap: 4px; font-size: .49rem; }
  .ch-booking-progress li:not(:last-child)::after { right: 2px; left: 12px; }
  .ch-progress-dot { width: 12px; height: 12px; }
  .ch-booking-actions { grid-column: 1 / -1; margin-top: 12px; gap: 6px; }
  .ch-button { min-height: 34px; padding: 0 9px; font-size: .66rem !important; }
  .ch-reschedule { grid-column: 1 / -1; flex-wrap: wrap; font-size: .68rem; }
  .ch-history-card { padding: 0 12px; }
  .ch-history-row { min-height: 78px; grid-template-columns: 29px minmax(0, 1fr) auto; gap: 8px; }
  .ch-timeline-marker { width: 28px; height: 28px; }
  .ch-timeline-marker svg { width: 14px; height: 14px; }
  .ch-history-title { gap: 5px; }
  .ch-history-title h3 { font-size: .75rem; }
  .ch-history-status { font-size: .58rem; }
  .ch-history-main p { font-size: .63rem; }
  .ch-history-amount { font-size: .71rem; }
  .ch-history-actions { gap: 11px; margin: -9px 0 8px; }
  .ch-history-actions button, .ch-history-actions a { font-size: .63rem; }
  .ch-provider-scroller { grid-auto-columns: minmax(250px, 82%); gap: 10px; }
  .ch-repeat-card { grid-template-columns: 56px minmax(0, 1fr); padding: 9px; }
  .ch-repeat-card img { width: 56px; height: 56px; }
  .ch-repeat-card > div strong { font-size: .74rem; }
  .ch-repeat-card > div span, .ch-repeat-card > a { font-size: .61rem; }
  .ch-provider-card { min-height: 145px; padding: 12px; }
  .ch-notification { min-height: 72px; }
  .ch-recommend-reason { max-width: 120px; font-size: .62rem; text-align: right; }
  .ch-recommend-grid { grid-template-columns: 1fr; gap: 9px; }
  .ch-recommend-card { min-height: 90px; }
  .ch-recommend-card > img { width: 76px; height: 72px; }
  .ch-recommend-card > span:nth-of-type(1) { gap: 3px; }
  .ch-profile-fields { gap: 10px; }
  .ch-preference-card { padding: 3px 12px; }
  .ch-preference-card > div { padding: 10px 0; }
  .ch-preference-card strong { font-size: .7rem; }
  .ch-preference-card span { font-size: .61rem; }
  .ch-bottom-nav { padding: 8px 10px calc(8px + env(safe-area-inset-bottom)); position: fixed; z-index: 15; right: 0; bottom: 0; left: 0; display: flex; align-items: center; justify-content: space-around; border-top: 1px solid #e2eae0; background: rgba(255,254,250,.96); box-shadow: 0 -7px 22px rgba(28,73,58,.07); backdrop-filter: blur(14px); }
  .ch-bottom-nav button { min-width: 48px; min-height: 48px; padding: 3px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px; border: 0; background: transparent; color: #718075; font-size: .57rem; cursor: pointer; }
  .ch-bottom-nav button:hover { color: var(--ch-green); }
  .ch-bottom-nav .ch-bottom-book { width: 48px; height: 48px; min-width: 48px; margin-top: -19px; border: 4px solid #f3f6ef; border-radius: 50%; background: var(--ch-green); color: white; box-shadow: 0 4px 12px rgba(24,118,83,.25); }
  .ch-bottom-nav .ch-bottom-book span { position: absolute; top: 50px; color: #52665a; font-size: .57rem; }
  .ch-toast { right: 12px; bottom: calc(72px + env(safe-area-inset-bottom)); left: 12px; width: auto; max-width: none; font-size: .73rem; }
}
@media (min-width: 641px) and (max-width: 1024px) {
  .app-shell:has(.ch-dashboard) > .layout-content { padding-inline: 24px; }
  .ch-dashboard-header { grid-template-columns: 150px minmax(180px, 1fr) auto; gap: 10px; padding-inline: 12px; }
}
@media (min-width: 641px) and (max-width: 760px) {
  .ch-dashboard-header { grid-template-columns: 125px minmax(140px, 1fr) auto; gap: 7px; padding-inline: 9px; }
  .ch-dashboard-brand { font-size: .88rem; }
  .ch-welcome { grid-template-columns: minmax(0, 1fr); }
}
@media (max-width: 900px) {
  .ch-dashboard-header { grid-template-columns: 132px minmax(0, 1fr) auto; gap: 7px; padding-inline: 10px; }
  .ch-header-nav { gap: 1px; }
  .ch-header-nav button, .ch-header-nav a { min-height: 36px; padding-inline: 8px; font-size: .68rem; }
  .ch-dashboard-brand { font-size: .92rem; }
  .ch-dashboard-header-actions { gap: 0; }
  .ch-header-profile-trigger { gap: 5px; padding-right: 5px; }
}
@media (max-width: 640px) {
  .app-shell:has(.ch-dashboard) > .layout-content { padding-inline: 16px; }
  .ch-dashboard { min-height: auto; padding-bottom: calc(88px + env(safe-area-inset-bottom)); }
  .ch-dashboard-header { width: calc(100% + 32px); height: 66px; min-height: 66px; margin: 0 -16px 16px; padding: 7px 14px; grid-template-columns: minmax(0, 1fr) auto; grid-template-rows: 1fr; gap: 8px; border-radius: 0 0 15px 15px; }
  .ch-dashboard-brand { gap: 7px; font-size: 1rem; }
  .ch-dashboard-brand svg { width: 27px; height: 27px; }
  .ch-header-nav { display: none; }
  .ch-dashboard-header-actions { gap: 2px; }
  .ch-header-notifications { width: 36px; height: 36px; }
  .ch-header-profile-trigger { min-height: 38px; padding: 2px 4px; gap: 3px; }
  .ch-header-profile-trigger .ch-avatar { width: 31px; height: 31px; }
  .ch-header-profile-trigger > svg { width: 13px; }
  .ch-header-profile-name { display: none; }
  .ch-notifications-popover { width: min(350px, calc(100vw - 32px)); right: -70px; }
  .ch-welcome { min-height: 0; margin-bottom: 14px; padding: 27px 19px 21px; border-radius: 20px; }
  .ch-welcome h1 { max-width: 310px; margin-top: 0; font-size: clamp(1.7rem, 7vw, 2.2rem); }
  .ch-welcome-copy > p { max-width: 290px; font-size: .84rem; }
  .ch-welcome-copy > .ch-search-prompt { margin-top: 18px; font-size: .82rem; }
  .ch-search { min-height: 54px; margin-top: 8px; padding: 5px 6px 5px 12px; gap: 8px; border-radius: 13px; }
  .ch-search input { height: 40px; font-size: .78rem; }
  .ch-search > button { width: 40px; height: 40px; }
  .ch-quick-links { gap: 6px; }
  .ch-quick-links > span { display: none; }
  .ch-quick-links a { padding: 5px 8px; font-size: .65rem; }
  .ch-quick-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 9px; margin-bottom: 26px; }
  .ch-quick-stat { min-height: 96px; padding: 11px 9px; gap: 8px; border-radius: 15px; }
  .ch-quick-stat-icon { width: 32px; height: 32px; border-radius: 10px; }
  .ch-quick-stat-icon svg { width: 16px; height: 16px; }
  .ch-quick-stat small { font-size: .48rem; letter-spacing: .06em; }
  .ch-quick-stat strong { font-size: 1.03rem; }
  .ch-quick-stat > span > span { font-size: .57rem; }
  .ch-quick-stat > svg { width: 13px; }
  .ch-section { margin-bottom: 24px; scroll-margin-top: 80px; }
  .ch-section-heading { margin-bottom: 13px; align-items: flex-end; }
  .ch-section-heading h2 { font-size: 1.26rem; }
  .ch-eyebrow { font-size: .58rem; }
  .ch-text-link { font-size: .72rem; }
  .ch-booking-card { padding: 10px; grid-template-columns: 82px minmax(0, 1fr); gap: 11px; border-radius: 15px; }
  .ch-booking-image { min-height: 112px; max-height: 124px; border-radius: 10px; }
  .ch-booking-details { padding: 0; }
  .ch-booking-title-row { display: block; }
  .ch-booking-title-row h3 { max-width: 100%; margin-top: 3px; font-size: .9rem; }
  .ch-booking-kicker { font-size: .54rem; }
  .ch-status { min-height: 22px; margin-top: 6px; padding: 0 7px; font-size: .58rem; }
  .ch-status > span { width: 5px; height: 5px; }
  .ch-provider-line { margin-top: 8px; gap: 6px; }
  .ch-provider-line img { width: 27px; height: 27px; }
  .ch-provider-line strong { font-size: .67rem; }
  .ch-provider-line small { font-size: .58rem; }
  .ch-booking-meta { margin-top: 9px; display: grid; gap: 5px; }
  .ch-booking-meta span { gap: 5px; font-size: .64rem; }
  .ch-booking-meta svg { width: 13px; height: 13px; }
  .ch-booking-progress { margin-top: 9px; }
  .ch-booking-progress li { gap: 4px; font-size: .49rem; }
  .ch-booking-progress li:not(:last-child)::after { right: 2px; left: 12px; }
  .ch-progress-dot { width: 12px; height: 12px; }
  .ch-booking-actions { grid-column: 1 / -1; margin-top: 12px; gap: 6px; }
  .ch-button { min-height: 34px; padding: 0 9px; font-size: .66rem !important; }
  .ch-reschedule { grid-column: 1 / -1; flex-wrap: wrap; font-size: .68rem; }
  .ch-history-card { padding: 0 12px; }
  .ch-history-row { min-height: 78px; grid-template-columns: 29px minmax(0, 1fr) auto; gap: 8px; }
  .ch-timeline-marker { width: 28px; height: 28px; }
  .ch-timeline-marker svg { width: 14px; height: 14px; }
  .ch-history-title { gap: 5px; }
  .ch-history-title h3 { font-size: .75rem; }
  .ch-history-status { font-size: .58rem; }
  .ch-history-main p { font-size: .63rem; }
  .ch-history-amount { font-size: .71rem; }
  .ch-history-actions { gap: 11px; margin: -9px 0 8px; }
  .ch-history-actions button, .ch-history-actions a { font-size: .63rem; }
  .ch-provider-scroller { grid-auto-columns: minmax(250px, 82%); gap: 10px; }
  .ch-provider-card { min-height: 145px; padding: 12px; }
  .ch-repeat-grid { grid-template-columns: 1fr; gap: 9px; }
  .ch-repeat-card { grid-template-columns: 56px minmax(0, 1fr); padding: 9px; }
  .ch-repeat-card img { width: 56px; height: 56px; }
  .ch-repeat-card > div strong { font-size: .74rem; }
  .ch-repeat-card > div span, .ch-repeat-card > a { font-size: .61rem; }
  .ch-recommend-reason { max-width: 120px; font-size: .62rem; text-align: right; }
  .ch-recommend-grid { grid-template-columns: 1fr; gap: 9px; }
  .ch-recommend-card { min-height: 90px; }
  .ch-recommend-card > img { width: 76px; height: 72px; }
  .ch-recommend-card > span:nth-of-type(1) { gap: 3px; }
  .ch-profile-drawer { padding: 15px 16px 0; }
  .ch-drawer-heading { min-height: 58px; }
  .ch-drawer-heading h2 { font-size: 1.2rem; }
  .ch-drawer-section { padding: 16px 0; }
  .ch-notifications-popover .ch-notification { gap: 8px; }
  .ch-bottom-nav { padding: 8px 10px calc(8px + env(safe-area-inset-bottom)); position: fixed; z-index: 15; right: 0; bottom: 0; left: 0; display: flex; align-items: center; justify-content: space-around; border-top: 1px solid #e2eae0; background: rgba(255,254,250,.96); box-shadow: 0 -7px 22px rgba(28,73,58,.07); backdrop-filter: blur(14px); }
  .ch-bottom-nav button { min-width: 48px; min-height: 48px; padding: 3px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px; border: 0; background: transparent; color: #718075; font-size: .57rem; cursor: pointer; }
  .ch-bottom-nav button:hover { color: var(--ch-green); }
  .ch-bottom-nav .ch-bottom-book { width: 48px; height: 48px; min-width: 48px; margin-top: -19px; border: 4px solid #f3f6ef; border-radius: 50%; background: var(--ch-green); color: white; box-shadow: 0 4px 12px rgba(24,118,83,.25); }
  .ch-bottom-nav .ch-bottom-book span { position: absolute; top: 50px; color: #52665a; font-size: .57rem; }
  .ch-toast { right: 12px; bottom: calc(72px + env(safe-area-inset-bottom)); left: 12px; width: auto; max-width: none; font-size: .73rem; }
}
.ch-demo-quotes { margin-top: 24px; }
.ch-demo-quote-count { padding: 6px 9px; border-radius: 99px; background: #fff3dc; color: #87600e; font-size: .68rem; font-weight: 650; }
.ch-demo-quote-card { margin-top: 12px; padding: 18px; border: 1px solid #e2eae0; border-radius: 18px; background: #fff; box-shadow: 0 6px 18px rgba(28,73,58,.045); }
.ch-demo-quote-intro { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; }
.ch-demo-quote-intro > div > span { color: #758579; font-size: .68rem; font-weight: 650; }
.ch-demo-quote-intro h3 { margin: 4px 0 5px; color: #2b4937; font-size: 1rem; }
.ch-demo-quote-status { margin-left: 7px; padding: 3px 7px; display: inline-flex; vertical-align: middle; border-radius: 99px; background: #fff3dc; color: #87600e; font-size: .58rem; font-weight: 700; }
.ch-demo-quote-status.is-approved { background: #e8f4eb; color: #267345; }
.ch-demo-quote-status.is-declined { background: #fbefed; color: #a64c46; }
.ch-demo-quote-status.is-expired { background: #eff1ef; color: #667068; }
.ch-demo-quote-intro p { max-width: 700px; margin: 0; color: #67776b; font-size: .76rem; line-height: 1.55; }
.ch-demo-quote-validity { flex: 0 0 auto; color: #7d897f; font-size: .66rem; }
.ch-demo-quote-values { margin-top: 15px; padding: 13px; display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px; border: 1px solid #e8eee6; border-radius: 12px; background: #f8faf7; }
.ch-demo-quote-values > div { display: flex; flex-direction: column; gap: 4px; }
.ch-demo-quote-values small { color: #7e8a80; font-size: .63rem; }
.ch-demo-quote-values strong { color: #2c4937; font-size: .9rem; }
.ch-demo-quote-values > div:nth-child(3) strong { color: #287348; }
.ch-demo-quote-reasons { margin-top: 13px; color: #596c5d; font-size: .73rem; }
.ch-demo-quote-reasons > strong { color: #354e3c; }
.ch-demo-quote-reasons ul { margin: 5px 0; padding-left: 19px; line-height: 1.55; }
.ch-demo-quote-reasons p { margin: 5px 0 0; line-height: 1.5; }
.ch-demo-quote-evidence { margin-top: 12px; display: flex; flex-wrap: wrap; gap: 8px; }
.ch-demo-quote-evidence figure { width: 100px; margin: 0; overflow: hidden; border: 1px solid #e3e9e2; border-radius: 9px; }
.ch-demo-quote-evidence img { width: 100%; height: 74px; object-fit: cover; }
.ch-demo-quote-evidence figcaption { padding: 5px; overflow-wrap: anywhere; color: #758176; font-size: .58rem; }
.ch-demo-quote-actions { margin-top: 15px; padding-top: 12px; display: flex; align-items: center; justify-content: flex-end; flex-wrap: wrap; gap: 8px; border-top: 1px solid #edf0ea; }
.ch-demo-quote-actions > span { margin-right: auto; color: #8a958b; font-size: .62rem; }
.ch-demo-quote-actions button { min-height: 36px; padding: 0 12px; border: 1px solid #dfe8df; border-radius: 9px; background: #fff; color: #49624d; font: inherit; font-size: .7rem; font-weight: 650; cursor: pointer; transition: background 150ms ease, transform 150ms ease; }
.ch-demo-quote-actions button:hover { transform: translateY(-1px); background: #f5f8f3; }
.ch-demo-quote-actions button:last-child { border-color: #15803d; background: #15803d; color: #fff; }
.ch-demo-quote-actions button:last-child:hover { background: #116b34; }
.ch-demo-quote-confirm-layer { padding: 18px; position: fixed; z-index: 90; inset: 0; display: grid; place-items: center; }
.ch-demo-quote-confirm-backdrop { position: absolute; inset: 0; border: 0; background: rgba(18,34,25,.45); backdrop-filter: blur(3px); }
.ch-demo-quote-confirm { width: min(100%, 430px); padding: 23px; position: relative; z-index: 1; border: 1px solid #e4ebe2; border-radius: 18px; background: #fff; box-shadow: 0 20px 60px rgba(16,38,24,.2); animation: ch-fade-up 180ms ease both; }
.ch-demo-quote-confirm h2 { margin: 6px 0 8px; color: #294735; font-size: 1.16rem; }
.ch-demo-quote-confirm p { margin: 0; color: #68776a; font-size: .78rem; line-height: 1.6; }
.ch-demo-quote-confirm > div { margin-top: 18px; display: flex; justify-content: flex-end; gap: 8px; }
.ch-demo-quote-confirm > div button { min-height: 38px; padding: 0 13px; border: 1px solid #dfe8df; border-radius: 9px; background: #fff; color: #49624d; font: inherit; font-size: .73rem; font-weight: 650; cursor: pointer; }
.ch-demo-quote-confirm > div button.is-approve { border-color: #15803d; background: #15803d; color: #fff; }
.ch-demo-quote-confirm > div button.is-decline { border-color: #f1d8d5; background: #fff; color: #a64c46; }
@media (max-width: 640px) {
  .ch-demo-quote-card { padding: 13px; border-radius: 14px; }
  .ch-demo-quote-intro { flex-direction: column; gap: 7px; }
  .ch-demo-quote-values { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .ch-demo-quote-actions { align-items: stretch; flex-direction: column; }
  .ch-demo-quote-actions > span { margin: 0 0 3px; }
  .ch-demo-quote-actions button { width: 100%; }
  .ch-demo-quote-confirm { padding: 18px; }
}
@media (prefers-reduced-motion: reduce) {
  .ch-dashboard *, .ch-dashboard *::before, .ch-dashboard *::after { scroll-behavior: auto !important; animation-duration: .01ms !important; animation-iteration-count: 1 !important; transition-duration: .01ms !important; }
}
`
