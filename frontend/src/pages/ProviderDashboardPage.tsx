import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type ChangeEvent, type FormEvent, type ReactNode } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import {
  acceptBooking,
  completeInspectionWithoutQuote,
  completeService,
  demoProviderPortalApi,
  markAllNotificationsRead,
  markNotificationRead,
  proceedWithOriginalScope,
  rejectBooking,
  startInspection,
  startService,
  submitQuote,
  updateReviewResponse,
  updateService,
  type Booking,
  type BookingStatus,
  type EvidenceAttachment,
  type PaymentStatus,
  type PricingModel,
  type ProviderNotification,
  type ProviderPortalSnapshot,
  type ProviderReview,
  type ProviderService,
  type QuoteSubmission,
  type QuoteStatus,
} from '../data/providerPortalDemo'
import './ProviderDashboardPage.css'

type SectionId =
  | 'overview'
  | 'requests'
  | 'bookings'
  | 'quotes'
  | 'services'
  | 'availability'
  | 'location'
  | 'earnings'
  | 'reviews'
  | 'notifications'
  | 'profile'
  | 'settings'
  | 'support'

type IconName =
  | 'overview' | 'inbox' | 'calendar' | 'quote' | 'tools' | 'clock' | 'pin'
  | 'wallet' | 'star' | 'bell' | 'business' | 'settings' | 'help' | 'search'
  | 'chevron' | 'arrow' | 'close' | 'check' | 'plus' | 'edit' | 'eye'
  | 'trash' | 'upload' | 'download' | 'filter' | 'phone' | 'mail' | 'sparkle'

type ModalState =
  | { type: 'quote'; bookingId: string }
  | { type: 'reject'; bookingId: string }
  | { type: 'details'; bookingId: string }
  | { type: 'service'; service?: ProviderService }
  | null

type QuoteDraft = {
  actualAreaSqFt: string
  inspectionDate: string
  additionalServices: string
  workDescription: string
  siteCondition: string
  inspectionNotes: string
  measurementDetails: string
  reasons: string[]
  revisedServiceAmount: string
  additionalServiceCharges: string
  materialCharges: string
  labourCharges: string
  otherCharges: string
  validUntil: string
  evidence: EvidenceAttachment[]
}

type ServiceDraft = {
  category: string
  name: string
  description: string
  pricingModel: PricingModel
  basePrice: string
  minimumBooking: string
  durationHours: string
}

const navigation: { id: SectionId; label: string; icon: IconName; group: string }[] = [
  { id: 'overview', label: 'Overview', icon: 'overview', group: 'Workspace' },
  { id: 'requests', label: 'Booking Requests', icon: 'inbox', group: 'Workspace' },
  { id: 'bookings', label: 'My Bookings', icon: 'calendar', group: 'Workspace' },
  { id: 'quotes', label: 'Inspection & Quotes', icon: 'quote', group: 'Workspace' },
  { id: 'services', label: 'Services & Pricing', icon: 'tools', group: 'Manage business' },
  { id: 'availability', label: 'Availability', icon: 'clock', group: 'Manage business' },
  { id: 'location', label: 'Service Area', icon: 'pin', group: 'Manage business' },
  { id: 'earnings', label: 'Earnings & Payments', icon: 'wallet', group: 'Manage business' },
  { id: 'reviews', label: 'Reviews & Ratings', icon: 'star', group: 'Manage business' },
  { id: 'notifications', label: 'Notifications', icon: 'bell', group: 'Account' },
  { id: 'profile', label: 'Business Profile', icon: 'business', group: 'Account' },
  { id: 'settings', label: 'Settings', icon: 'settings', group: 'Account' },
  { id: 'support', label: 'Help & Support', icon: 'help', group: 'Account' },
]

const bookingFilters: (BookingStatus | 'All')[] = [
  'All', 'Accepted', 'Inspection', 'Quote approval pending', 'Approved', 'In progress', 'Completed', 'Cancelled',
]
const quoteFilters: ('All' | 'Draft' | 'Submitted' | QuoteStatus)[] = [
  'All', 'Draft', 'Submitted', 'Pending customer approval', 'Approved', 'Declined', 'Expired',
]
const revisionReasons = [
  'Actual square footage is higher than estimated.',
  'Additional services are required.',
  'Additional work was identified.',
  'Site condition requires additional effort.',
  'Other.',
]
const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const serviceCategories = ['Cleaning', 'Electrical', 'Plumbing', 'Painting', 'Carpentry', 'Appliance repair', 'Pest control', 'AC service']
const pricingModels: PricingModel[] = ['Per sq. ft.', 'Hourly', 'Per visit', 'Fixed price', 'Custom quote']
const supportTopics = [
  { question: 'When should I submit a revised quote?', answer: 'Submit a separate quote after inspection whenever the area, requested work, or site conditions change the agreed estimate. Additional work stays blocked until the customer explicitly approves.' },
  { question: 'Can I change the original estimate?', answer: 'No. The original amount is retained as a read-only record. A revised amount is stored as a new, numbered quotation revision.' },
  { question: 'When can I mark a job complete?', answer: 'Only after the booking is in progress. Payment status is not changed by this demo; a connected payment service must confirm settlement.' },
  { question: 'Where do customer addresses and phone numbers come from?', answer: 'The current workspace uses sample data. In production, the backend must return only the contact details permitted for an accepted booking.' },
]

function Icon({ name, size = 18 }: { name: IconName; size?: number }) {
  const paths: Record<IconName, ReactNode> = {
    overview: <><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /></>,
    inbox: <><path d="M4 4h16v16H4z" /><path d="M4 13h4l2 3h4l2-3h4" /></>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 10h18" /></>,
    quote: <><path d="M7 3h10l4 4v14H7z" /><path d="M17 3v5h5M10 13h8m-8 4h8" /></>,
    tools: <><path d="m14 7 3-3 4 4-3 3" /><path d="m5 19 9-9m-6 8 8-8" /><path d="m5 14-2 2 5 5 2-2" /></>,
    clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
    pin: <><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2.5" /></>,
    wallet: <><rect x="3" y="5" width="18" height="15" rx="2" /><path d="M3 9h18m-5 5h2" /></>,
    star: <path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9L12 3Z" />,
    bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" /><path d="M10 21h4" /></>,
    business: <><path d="M3 21h18M5 21V7l7-4 7 4v14M9 10h.01M15 10h.01M9 14h.01M15 14h.01M10 21v-3h4v3" /></>,
    settings: <><circle cx="12" cy="12" r="3" /><path d="m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.7-.7a8 8 0 0 1-1.7 1l-.3 1.8h-2.8l-.3-1.8a8 8 0 0 1-1.7-1l-1.7.7-1.4-2.4 1.4-1.1a8 8 0 0 1 0-2l-1.4-1.1 1.4-2.4 1.7.7a8 8 0 0 1 1.7-1l.3-1.8h2.8l.3 1.8a8 8 0 0 1 1.7 1l1.7-.7 1.4 2.4-1.4 1.1a8 8 0 0 1-.1 2Z" /></>,
    help: <><circle cx="12" cy="12" r="9" /><path d="M9.6 9a2.5 2.5 0 1 1 4.5 1.5c-1.2 1.2-2.1 1.5-2.1 3M12 17h.01" /></>,
    search: <><circle cx="10.8" cy="10.8" r="6.8" /><path d="m16 16 4.5 4.5" /></>,
    chevron: <path d="m6 9 6 6 6-6" />,
    arrow: <path d="M5 12h14m-6-6 6 6-6 6" />,
    close: <path d="m6 6 12 12M18 6 6 18" />,
    check: <path d="m5 12 4 4L19 6" />,
    plus: <path d="M12 5v14m-7-7h14" />,
    edit: <path d="m15 5 4 4M4 20l4-.8L19 8a2.1 2.1 0 0 0-3-3L5 16z" />,
    eye: <><path d="M2.5 12s3.2-7 9.5-7 9.5 7 9.5 7-3.2 7-9.5 7-9.5-7-9.5-7Z" /><circle cx="12" cy="12" r="2.5" /></>,
    trash: <path d="M3 6h18m-2 0-.9 14H5.9L5 6m4 0V4h6v2" />,
    upload: <><path d="M12 16V4m-4 4 4-4 4 4M4 16v4h16v-4" /></>,
    download: <><path d="M12 4v12m-4-4 4 4 4-4M4 18v2h16v-2" /></>,
    filter: <><path d="M4 6h16M7 12h10m-7 6h4" /><circle cx="8" cy="6" r="1.5" /><circle cx="15" cy="12" r="1.5" /></>,
    phone: <path d="M6 3h3l2 5-2 1.5a15 15 0 0 0 5.5 5.5L16 13l5 2v3c0 1.1-.9 2-2 2C10 20 4 14 4 5c0-1.1.9-2 2-2Z" />,
    mail: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m4 7 8 6 8-6" /></>,
    sparkle: <><path d="m12 3 1.5 6.5L20 11l-6.5 1.5L12 19l-1.5-6.5L4 11l6.5-1.5L12 3Z" /><path d="m19 16 .7 2.3L22 19l-2.3.7L19 22l-.7-2.3L16 19l2.3-.7L19 16Z" /></>,
  }
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>
}

function money(value: number | null | undefined) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(value ?? 0)
}

function dateLabel(value: string) {
  if (!value) return '—'
  return new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(`${value}T12:00:00`))
}

function dateTimeLabel(value: string) {
  return new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }).format(new Date(value))
}

function timeAgo(value: string) {
  const hours = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 3_600_000))
  if (hours < 1) return 'Just now'
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  return `${days}d ago`
}

function slug(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
}

function ErrorMessage({ children }: { children: ReactNode }) {
  return <p className="pp-error" role="alert">{children}</p>
}

function PageHeading({ section, description, action }: { section: string; description: string; action?: ReactNode }) {
  return (
    <div className="pp-page-heading">
      <div>
        <span className="section-kicker">PROVIDER WORKSPACE</span>
        <h1>{section}</h1>
        <p>{description}</p>
      </div>
      {action && <div className="pp-heading-action">{action}</div>}
    </div>
  )
}

function StatusBadge({ status }: { status: string }) {
  return <span className={`pp-status pp-status-${slug(status)}`}><i />{status}</span>
}

function EmptyState({ title, detail, action }: { title: string; detail: string; action?: ReactNode }) {
  return <div className="pp-empty"><span><Icon name="sparkle" size={21} /></span><strong>{title}</strong><p>{detail}</p>{action}</div>
}

function PortalButton({
  children,
  variant = 'secondary',
  onClick,
  type = 'button',
  disabled = false,
  autoFocus = false,
}: {
  children: ReactNode
  variant?: 'primary' | 'secondary' | 'quiet' | 'danger'
  onClick?: () => void
  type?: 'button' | 'submit'
  disabled?: boolean
  autoFocus?: boolean
}) {
  return <button className={`pp-button pp-button-${variant}`} type={type} onClick={onClick} disabled={disabled} autoFocus={autoFocus}>{children}</button>
}

function BookingProgress({ booking }: { booking: Booking }) {
  const stages = ['Requested', 'Accepted', 'Inspection', 'Approved', 'In progress', 'Completed']
  const stageIndex = booking.status === 'Quote approval pending'
    ? 3
    : booking.status === 'Quote declined'
      ? 2
      : stages.indexOf(booking.status)
  return (
    <ol className="pp-progress" aria-label={`Booking progress: ${booking.status}`}>
      {stages.map((stage, index) => (
        <li className={index <= stageIndex ? 'is-reached' : ''} key={stage}>
          <span>{index < stageIndex ? <Icon name="check" size={11} /> : null}</span>
          <small>{stage}</small>
        </li>
      ))}
    </ol>
  )
}

function BookingCard({
  booking,
  onDetails,
  onAccept,
  onReject,
  onReview,
  onInspectionDone,
  onStart,
  onComplete,
  onOriginalScope,
  onQuoteDetails,
}: {
  booking: Booking
  onDetails: () => void
  onAccept?: () => void
  onReject?: () => void
  onReview?: () => void
  onInspectionDone?: () => void
  onStart?: () => void
  onComplete?: () => void
  onOriginalScope?: () => void
  onQuoteDetails?: () => void
}) {
  return (
    <article className="pp-booking-card">
      <div className="pp-booking-card-top">
        <div className="pp-booking-date"><strong>{dateLabel(booking.preferredDate).split(' ')[0]}</strong><span>{dateLabel(booking.preferredDate).split(' ').slice(1).join(' ')}</span></div>
        <div className="pp-booking-main">
          <div className="pp-booking-title">
            <div><small>{booking.id} · {booking.service}</small><h3>{booking.subService}</h3></div>
            <StatusBadge status={booking.status} />
          </div>
          <p>{booking.customerName} <span>·</span> {booking.preferredTime} <span>·</span> {booking.address}</p>
        </div>
        <strong className="pp-booking-price">{money(booking.approvedAmount ?? booking.originalQuote)}</strong>
      </div>
      <BookingProgress booking={booking} />
      <div className="pp-booking-card-actions">
        <PortalButton onClick={onDetails}><Icon name="eye" size={15} /> Details</PortalButton>
        {onAccept && <PortalButton variant="primary" onClick={onAccept}><Icon name="check" size={15} /> Accept</PortalButton>}
        {onReject && <PortalButton variant="danger" onClick={onReject}>Decline</PortalButton>}
        {onReview && <PortalButton variant="primary" onClick={onReview}><Icon name="quote" size={15} /> Review Request</PortalButton>}
        {onInspectionDone && <PortalButton onClick={onInspectionDone}>Inspection complete</PortalButton>}
        {onQuoteDetails && <PortalButton onClick={onQuoteDetails}>View quote</PortalButton>}
        {onOriginalScope && <PortalButton variant="primary" onClick={onOriginalScope}>Proceed with original scope</PortalButton>}
        {onStart && <PortalButton variant="primary" onClick={onStart}>Start service</PortalButton>}
        {onComplete && <PortalButton variant="primary" onClick={onComplete}>Mark complete</PortalButton>}
      </div>
    </article>
  )
}

function OverviewSection({
  snapshot,
  goTo,
  openDetails,
  openReview,
  accept,
  decline,
}: {
  snapshot: ProviderPortalSnapshot
  goTo: (section: SectionId) => void
  openDetails: (id: string) => void
  openReview: (id: string) => void
  accept: (id: string) => void
  decline: (id: string) => void
}) {
  const requested = snapshot.bookings.filter((booking) => booking.status === 'Requested')
  const accepted = snapshot.bookings.filter((booking) => booking.status === 'Accepted')
  const pendingQuotes = snapshot.bookings.filter((booking) => booking.status === 'Quote approval pending')
  const inProgress = snapshot.bookings.filter((booking) => booking.status === 'In progress')
  const completed = snapshot.bookings.filter((booking) => booking.status === 'Completed')
  const earnings = snapshot.transactions.filter((transaction) => transaction.status === 'Paid').reduce((total, transaction) => total + transaction.netAmount, 0)
  const metrics = [
    { title: 'Total bookings', value: snapshot.bookings.length, icon: 'calendar' as const, detail: 'All demo bookings' },
    { title: 'New requests', value: requested.length, icon: 'inbox' as const, detail: 'Need your response' },
    { title: 'Accepted', value: accepted.length, icon: 'check' as const, detail: 'Ready to schedule' },
    { title: 'Upcoming services', value: accepted.length + pendingQuotes.length, icon: 'clock' as const, detail: 'Next scheduled visits' },
    { title: 'Jobs in progress', value: inProgress.length, icon: 'tools' as const, detail: 'Active work' },
    { title: 'Completed jobs', value: completed.length, icon: 'sparkle' as const, detail: 'Finished in the demo' },
    { title: 'Customer approvals', value: pendingQuotes.length, icon: 'quote' as const, detail: 'Revised quotes pending' },
    { title: 'Net earnings', value: money(earnings), icon: 'wallet' as const, detail: 'Sample paid transactions' },
  ]
  const attentionBookings = snapshot.bookings.filter((booking) =>
    booking.status === 'Accepted' || booking.status === 'Inspection' || booking.status === 'Quote approval pending',
  )
  return (
    <>
      <PageHeading section="Overview" description="Your day at a glance—requests, visits, quote approvals, and earnings." action={<button className="pp-button pp-button-secondary" onClick={() => goTo('requests')}><Icon name="inbox" size={16} /> View requests</button>} />
      <div className="pp-metric-grid">
        {metrics.map((metric) => <article className="pp-metric-card" key={metric.title}><span className="pp-metric-icon"><Icon name={metric.icon} size={18} /></span><div><small>{metric.title}</small><strong>{metric.value}</strong><span>{metric.detail}</span></div></article>)}
      </div>
      <div className="pp-overview-grid">
        <section className="pp-panel">
          <div className="pp-panel-heading"><div><span className="section-kicker">LATEST OPPORTUNITIES</span><h2>Recent booking requests</h2></div><button className="pp-link-button" onClick={() => goTo('requests')}>All requests <Icon name="arrow" size={15} /></button></div>
          {requested.length ? requested.slice(0, 3).map((booking) => (
            <article className="pp-mini-booking" key={booking.id}>
              <span className="pp-mini-icon"><Icon name="inbox" size={17} /></span>
              <div><strong>{booking.subService}</strong><span>{booking.id} · {booking.customerName} · {dateLabel(booking.preferredDate)}</span></div>
              <strong>{money(booking.originalQuote)}</strong>
              <div className="pp-mini-actions"><button onClick={() => openDetails(booking.id)}>Details</button><button onClick={() => accept(booking.id)}>Accept</button><button onClick={() => decline(booking.id)}>Decline</button></div>
            </article>
          )) : <EmptyState title="No new booking requests" detail="New requests matched to your services and availability will appear here." />}
        </section>
        <section className="pp-panel pp-attention-panel">
          <div className="pp-panel-heading"><div><span className="section-kicker">NEXT STEPS</span><h2>Inspection & quote alerts</h2></div><button className="pp-link-button" onClick={() => goTo('quotes')}>Review all <Icon name="arrow" size={15} /></button></div>
          {pendingQuotes.length === 0 && !attentionBookings.length ? <EmptyState title="All caught up" detail="Bookings needing an inspection or customer decision will appear here." /> : attentionBookings.slice(0, 4).map((booking) => (
            <article className="pp-alert-row" key={booking.id}>
              <span className={`pp-alert-icon ${booking.status === 'Quote approval pending' ? 'is-waiting' : ''}`}><Icon name={booking.status === 'Quote approval pending' ? 'clock' : 'quote'} size={17} /></span>
              <div><strong>{booking.status === 'Quote approval pending' ? 'Waiting for customer approval' : booking.inspectionStatus === 'Not scheduled' ? 'Site inspection pending' : 'Inspection in progress'}</strong><span>{booking.id} · {booking.subService}</span></div>
              {booking.status === 'Quote approval pending'
                ? <button className="pp-link-button" onClick={() => goTo('quotes')}>View quote</button>
                : <button className="pp-link-button" onClick={() => openReview(booking.id)}>Review Request</button>}
            </article>
          ))}
          {snapshot.notifications.filter((item) => item.type === 'quote' && !item.read).length > 0 && <p className="pp-note">Customer approval is simulated in this browser demo; no message has been sent.</p>}
        </section>
      </div>
      <div className="pp-overview-grid pp-overview-grid-bottom">
        <section className="pp-panel">
          <div className="pp-panel-heading"><div><span className="section-kicker">YOUR SCHEDULE</span><h2>Upcoming bookings</h2></div><button className="pp-link-button" onClick={() => goTo('bookings')}>Open schedule <Icon name="arrow" size={15} /></button></div>
          {accepted.length ? accepted.slice(0, 3).map((booking) => <article className="pp-upcoming-row" key={booking.id}><span className="pp-date-chip"><Icon name="calendar" size={15} />{dateLabel(booking.preferredDate)}</span><div><strong>{booking.subService}</strong><span>{booking.preferredTime} · {booking.customerName}</span></div><StatusBadge status={booking.status} /></article>) : <EmptyState title="No upcoming bookings" detail="Accepted services will be listed here." />}
        </section>
        <section className="pp-panel">
          <div className="pp-panel-heading"><div><span className="section-kicker">RECENT ACTIVITY</span><h2>Business updates</h2></div></div>
          <div className="pp-activity-list">{snapshot.activities.slice(0, 5).map((activity) => <article key={activity.id}><span><Icon name="check" size={14} /></span><div><strong>{activity.message}</strong><small>{timeAgo(activity.createdAt)}</small></div></article>)}</div>
        </section>
      </div>
    </>
  )
}

function RequestsSection({
  bookings,
  openDetails,
  accept,
  decline,
}: {
  bookings: Booking[]
  openDetails: (id: string) => void
  accept: (id: string) => void
  decline: (id: string) => void
}) {
  const [query, setQuery] = useState('')
  const requests = bookings.filter((booking) => booking.status === 'Requested')
    .filter((booking) => `${booking.id} ${booking.customerName} ${booking.subService} ${booking.address}`.toLowerCase().includes(query.toLowerCase()))
  return (
    <>
      <PageHeading section="Booking requests" description="Review details carefully, then accept or decline each request." />
      <div className="pp-toolbar">
        <label className="pp-search"><Icon name="search" size={17} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search by booking, customer, or service" aria-label="Search booking requests" /></label>
        <span className="pp-result-count">{requests.length} request{requests.length === 1 ? '' : 's'} awaiting response</span>
      </div>
      <div className="pp-stack">
        {requests.length ? requests.map((booking) => (
          <article className="pp-request-card" key={booking.id}>
            <div className="pp-request-card-header"><div><span className="pp-eyebrow">{booking.id} · Received {timeAgo(booking.createdAt)}</span><h2>{booking.subService}</h2><p>{booking.customerName} · {booking.phone}</p></div><StatusBadge status={booking.status} /></div>
            <div className="pp-request-details">
              <div><small>Preferred visit</small><strong>{dateLabel(booking.preferredDate)} · {booking.preferredTime}</strong></div>
              <div><small>Customer location</small><strong>{booking.address}</strong></div>
              <div><small>Estimated area</small><strong>{booking.areaSqFt ? `${booking.areaSqFt.toLocaleString('en-IN')} sq. ft.` : 'Not specified'}</strong></div>
              <div><small>Initial estimate</small><strong>{money(booking.originalQuote)}</strong></div>
            </div>
            <p className="pp-request-description">{booking.description}</p>
            <div className="pp-request-actions"><PortalButton onClick={() => openDetails(booking.id)}><Icon name="eye" size={15} /> View details</PortalButton><span className="pp-action-spacer" /><PortalButton variant="danger" onClick={() => decline(booking.id)}>Decline</PortalButton><PortalButton variant="primary" onClick={() => accept(booking.id)}><Icon name="check" size={15} /> Accept request</PortalButton></div>
          </article>
        )) : <EmptyState title="No requests match" detail={query ? 'Try another search term.' : 'Matched customer requests will appear here when available.'} />}
      </div>
    </>
  )
}

function BookingsSection({
  snapshot,
  openDetails,
  openReview,
  openQuotes,
  accept,
  decline,
  inspectionDone,
  start,
  complete,
  originalScope,
}: {
  snapshot: ProviderPortalSnapshot
  openDetails: (id: string) => void
  openReview: (id: string) => void
  openQuotes: () => void
  accept: (id: string) => void
  decline: (id: string) => void
  inspectionDone: (id: string) => void
  start: (id: string) => void
  complete: (id: string) => void
  originalScope: (id: string) => void
}) {
  const [filter, setFilter] = useState<(typeof bookingFilters)[number]>('All')
  const bookings = snapshot.bookings.filter((booking) => booking.status !== 'Requested' && booking.status !== 'Declined')
    .filter((booking) => filter === 'All' || booking.status === filter)
  return (
    <>
      <PageHeading section="My bookings" description="Manage accepted work from inspection through completion." />
      <div className="pp-filter-row" role="group" aria-label="Filter bookings">
        {bookingFilters.map((item) => <button className={filter === item ? 'is-selected' : ''} key={item} type="button" aria-pressed={filter === item} onClick={() => setFilter(item)}>{item === 'Inspection' ? 'Inspection pending' : item === 'Quote approval pending' ? 'Quote approval' : item}</button>)}
      </div>
      <div className="pp-stack">
        {bookings.length ? bookings.map((booking) => (
          <BookingCard
            booking={booking}
            key={booking.id}
            onDetails={() => openDetails(booking.id)}
            onReview={booking.status === 'Accepted' || booking.status === 'Inspection' || booking.status === 'Quote declined' ? () => openReview(booking.id) : undefined}
            onAccept={booking.status === 'Requested' ? () => accept(booking.id) : undefined}
            onReject={booking.status === 'Requested' ? () => decline(booking.id) : undefined}
            onInspectionDone={booking.status === 'Inspection' ? () => inspectionDone(booking.id) : undefined}
            onStart={booking.status === 'Approved' || (booking.status === 'Accepted' && booking.inspectionStatus === 'Completed') ? () => start(booking.id) : undefined}
            onComplete={booking.status === 'In progress' ? () => complete(booking.id) : undefined}
            onOriginalScope={booking.status === 'Quote declined' ? () => originalScope(booking.id) : undefined}
            onQuoteDetails={booking.status === 'Quote approval pending' ? openQuotes : undefined}
          />
        )) : <EmptyState title="No bookings in this view" detail="Change the filter or accept a customer request to see it here." action={<button className="pp-link-button" onClick={() => setFilter('All')}>Show all bookings</button>} />}
      </div>
      <p className="pp-note">Starting a service is blocked while a revised quote is pending or declined. Payment status is controlled by a payment provider, not this demo.</p>
    </>
  )
}

function QuotesSection({
  snapshot,
  openReview,
  openDetails,
}: {
  snapshot: ProviderPortalSnapshot
  openReview: (id: string) => void
  openDetails: (id: string) => void
}) {
  const [filter, setFilter] = useState<(typeof quoteFilters)[number]>('All')
  const eligibleDrafts = snapshot.bookings.filter((booking) =>
    (booking.status === 'Inspection' || (booking.status === 'Accepted' && booking.inspectionStatus === 'Completed') || booking.status === 'Quote declined')
    && !snapshot.quotes.some((quote) => quote.bookingId === booking.id && quote.status === 'Pending customer approval'),
  )
  const filteredQuotes = snapshot.quotes.filter((quote) => {
    if (filter === 'All' || filter === 'Submitted') return true
    return quote.status === filter
  })
  return (
    <>
      <PageHeading section="Inspection & quote reviews" description="Keep each inspection and quotation revision separate from the original estimate." />
      <div className="pp-filter-row pp-filter-scroll" role="group" aria-label="Filter quote revisions">
        {quoteFilters.map((item) => <button className={filter === item ? 'is-selected' : ''} key={item} type="button" aria-pressed={filter === item} onClick={() => setFilter(item)}>{item}</button>)}
      </div>
      {filter === 'Draft' ? (
        <div className="pp-stack">{eligibleDrafts.length ? eligibleDrafts.map((booking) => <article className="pp-quote-row" key={booking.id}><div><small>{booking.id} · {booking.customerName}</small><h3>{booking.subService}</h3><span>Original quote {money(booking.originalQuote)} · Inspection {booking.inspectionStatus.toLowerCase()}</span></div><PortalButton variant="primary" onClick={() => openReview(booking.id)}>Edit draft</PortalButton></article>) : <EmptyState title="No quote drafts" detail="Complete an inspection, then use Review Request to prepare a revised quotation." />}</div>
      ) : (
        <div className="pp-panel pp-table-panel">
          {filteredQuotes.length ? (
            <div className="pp-table-wrap"><table className="pp-table"><thead><tr><th>Booking</th><th>Customer & service</th><th>Original</th><th>Revised</th><th>Additional</th><th>Submitted</th><th>Approval</th><th>Actions</th></tr></thead><tbody>
              {filteredQuotes.map((quote) => {
                const booking = snapshot.bookings.find((item) => item.id === quote.bookingId)
                return <tr key={quote.id}><td><strong>{quote.bookingId}</strong><small>Revision {quote.revision}</small></td><td>{booking?.customerName ?? 'Customer'}<small>{booking?.subService ?? 'Service'}</small></td><td>{money(quote.originalQuote)}</td><td>{money(quote.revisedTotal)}</td><td className="pp-money-positive">+{money(quote.additionalAmount)}</td><td>{dateTimeLabel(quote.submittedAt)}</td><td><StatusBadge status={quote.status} /></td><td><button className="pp-table-link" onClick={() => openDetails(quote.bookingId)}>View details</button></td></tr>
              })}
            </tbody></table></div>
          ) : <EmptyState title="No quotation revisions yet" detail="Use Review Request from an eligible booking to prepare a separate revised quote." />}
        </div>
      )}
      {filter !== 'Draft' && eligibleDrafts.length > 0 && <section className="pp-panel pp-draft-callout"><div><span className="section-kicker">INSPECTION READY</span><h2>Quotes to prepare</h2><p>{eligibleDrafts.length} inspected booking{eligibleDrafts.length === 1 ? '' : 's'} can be reviewed.</p></div><div className="pp-inline-bookings">{eligibleDrafts.slice(0, 2).map((booking) => <button key={booking.id} onClick={() => openReview(booking.id)}>{booking.id} · {booking.subService} <Icon name="arrow" size={14} /></button>)}</div></section>}
    </>
  )
}

function ServicesSection({ snapshot, editService, toggleService }: { snapshot: ProviderPortalSnapshot; editService: (service?: ProviderService) => void; toggleService: (service: ProviderService) => void }) {
  return (
    <>
      <PageHeading section="Services & pricing" description="Choose the work you offer and set a clear starting price for each service." action={<PortalButton variant="primary" onClick={() => editService()}><Icon name="plus" size={16} /> Add service</PortalButton>} />
      <div className="pp-category-strip">{serviceCategories.map((category) => <span key={category}>{category}<small>{snapshot.services.filter((service) => service.category === category && service.active).length}</small></span>)}</div>
      <div className="pp-panel pp-table-panel">
        {snapshot.services.length ? <div className="pp-table-wrap"><table className="pp-table"><thead><tr><th>Service</th><th>Pricing model</th><th>Base price</th><th>Minimum</th><th>Duration</th><th>Status</th><th>Manage</th></tr></thead><tbody>
          {snapshot.services.map((service) => <tr key={service.id}><td><strong>{service.name}</strong><small>{service.category} · {service.description}</small></td><td>{service.pricingModel}</td><td>{service.basePrice ? money(service.basePrice) : 'Custom'}</td><td>{money(service.minimumBooking)}</td><td>{service.durationHours} hrs</td><td><StatusBadge status={service.active ? 'Active' : 'Inactive'} /></td><td><div className="pp-table-actions"><button className="pp-table-link" onClick={() => editService(service)}>Edit</button><button className="pp-table-link" onClick={() => toggleService({ ...service, active: !service.active })}>{service.active ? 'Deactivate' : 'Activate'}</button></div></td></tr>)}
        </tbody></table></div> : <EmptyState title="No services added" detail="Add the services you offer to receive relevant customer requests." />}
      </div>
      <p className="pp-note">Service categories are sample data. In production they should be returned from the administrator-managed service catalogue.</p>
    </>
  )
}

function AvailabilitySection({
  snapshot,
  update,
  notify,
}: {
  snapshot: ProviderPortalSnapshot
  update: (updater: (current: ProviderPortalSnapshot) => ProviderPortalSnapshot, message: string) => void
  notify: (message: string) => void
}) {
  const [newBlockedDate, setNewBlockedDate] = useState('')
  function addBlockedDate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!newBlockedDate) return
    if (newBlockedDate < new Date().toISOString().slice(0, 10)) {
      notify('Choose today or a future date to block.')
      return
    }
    if (snapshot.blockedDates.includes(newBlockedDate)) {
      notify('That date is already blocked.')
      return
    }
    const conflictingBooking = snapshot.bookings.find((booking) =>
      booking.preferredDate === newBlockedDate && !['Cancelled', 'Declined', 'Completed'].includes(booking.status),
    )
    if (conflictingBooking) {
      notify(`Cannot block this day: booking ${conflictingBooking.id} is already scheduled.`)
      return
    }
    update((current) => ({ ...current, blockedDates: [...new Set([...current.blockedDates, newBlockedDate])].sort() }), 'Unavailable date added to this demo schedule.')
    setNewBlockedDate('')
  }
  return (
    <>
      <PageHeading section="Availability" description="Set your working pattern and block days when you cannot take new requests." />
      <div className="pp-two-column">
        <section className="pp-panel">
          <div className="pp-panel-heading"><div><span className="section-kicker">REGULAR HOURS</span><h2>Working days</h2></div></div>
          <div className="pp-weekday-grid">{weekdays.map((day) => <button className={snapshot.workingDays.includes(day) ? 'is-active' : ''} type="button" aria-pressed={snapshot.workingDays.includes(day)} key={day} onClick={() => update((current) => ({ ...current, workingDays: current.workingDays.includes(day) ? current.workingDays.filter((item) => item !== day) : [...current.workingDays, day] }), `${day} availability updated.`)}>{day}<span>{snapshot.workingDays.includes(day) ? 'Available' : 'Off'}</span></button>)}</div>
          <div className="pp-form-grid pp-hours-form"><label>Start time<input type="time" value={snapshot.workingHours.start} onChange={(event) => update((current) => ({ ...current, workingHours: { ...current.workingHours, start: event.target.value } }), 'Working hours updated.')} /></label><label>End time<input type="time" value={snapshot.workingHours.end} onChange={(event) => update((current) => ({ ...current, workingHours: { ...current.workingHours, end: event.target.value } }), 'Working hours updated.')} /></label></div>
          <p className="pp-note">Bookings that overlap an existing accepted visit are not available in the live platform; server-side schedule validation is not connected in this demo.</p>
        </section>
        <section className="pp-panel">
          <div className="pp-panel-heading"><div><span className="section-kicker">TIME OFF</span><h2>Blocked dates</h2></div></div>
          <form className="pp-inline-form" onSubmit={addBlockedDate}><label className="pp-visually-hidden" htmlFor="pp-blocked-date">Choose a date to block</label><input id="pp-blocked-date" type="date" value={newBlockedDate} onChange={(event) => setNewBlockedDate(event.target.value)} required /><PortalButton type="submit" variant="primary"><Icon name="plus" size={15} /> Add date</PortalButton></form>
          <div className="pp-blocked-list">{snapshot.blockedDates.length ? snapshot.blockedDates.map((date) => <div key={date}><span><Icon name="calendar" size={15} />{dateLabel(date)}</span><button aria-label={`Remove blocked date ${date}`} onClick={() => update((current) => ({ ...current, blockedDates: current.blockedDates.filter((item) => item !== date) }), 'Blocked date removed.')}><Icon name="close" size={15} /></button></div>) : <p className="pp-soft-empty">No blocked dates added.</p>}</div>
        </section>
      </div>
    </>
  )
}

function LocationSection({ snapshot, update }: { snapshot: ProviderPortalSnapshot; update: (updater: (current: ProviderPortalSnapshot) => ProviderPortalSnapshot, message: string) => void }) {
  const [newArea, setNewArea] = useState('')
  const [areaError, setAreaError] = useState('')
  const hasActiveBooking = snapshot.bookings.some((booking) => booking.status === 'In progress')
  function addArea(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const value = newArea.trim()
    if (!value) return
    if (snapshot.serviceAreas.some((area) => area.toLowerCase() === value.toLowerCase())) {
      setAreaError('That area is already on your service list.')
      return
    }
    update((current) => ({ ...current, serviceAreas: [...current.serviceAreas, value] }), 'Service area added.')
    setNewArea('')
    setAreaError('')
  }
  return (
    <>
      <PageHeading section="Location & service area" description="Keep your work address and travel area up to date for better request matching." />
      <div className="pp-two-column">
        <section className="pp-panel"><div className="pp-panel-heading"><div><span className="section-kicker">BUSINESS LOCATION</span><h2>Service base</h2></div></div><div className="pp-location-card"><span><Icon name="pin" size={21} /></span><div><strong>{snapshot.profile.address}</strong><small>{snapshot.profile.serviceLocation}</small></div></div><div className="pp-map-placeholder"><Icon name="pin" size={25} /><strong>Map integration not configured</strong><span>Connect a maps provider to show a verified service location.</span></div><label className="pp-range-label">Maximum service radius <strong>{snapshot.serviceRadiusKm} km</strong><input type="range" min="2" max="50" value={snapshot.serviceRadiusKm} onChange={(event) => update((current) => ({ ...current, serviceRadiusKm: Number(event.target.value) }), 'Service radius updated.')} /></label><p className="pp-note">Customer/provider distance matching must be confirmed by a backend service before a request is assigned.</p></section>
        <section className="pp-panel"><div className="pp-panel-heading"><div><span className="section-kicker">LOCAL COVERAGE</span><h2>Serviceable areas</h2></div></div><form className="pp-inline-form" onSubmit={addArea}><label className="pp-visually-hidden" htmlFor="pp-area-input">Add a neighborhood</label><input id="pp-area-input" value={newArea} onChange={(event) => setNewArea(event.target.value)} placeholder="Add a neighborhood" maxLength={70} required /><PortalButton variant="primary" type="submit"><Icon name="plus" size={15} /> Add area</PortalButton></form>{areaError && <ErrorMessage>{areaError}</ErrorMessage>}<div className="pp-area-list">{snapshot.serviceAreas.map((area) => <span key={area}>{area}<button aria-label={`Remove ${area}`} onClick={() => update((current) => ({ ...current, serviceAreas: current.serviceAreas.filter((item) => item !== area) }), `${area} removed.`)}><Icon name="close" size={13} /></button></span>)}</div><div className="pp-live-location"><span className={hasActiveBooking ? 'is-live' : ''}><Icon name="pin" size={17} /></span><div><strong>Live location sharing</strong><small>{hasActiveBooking ? 'Available only for an active accepted service.' : 'Available only while an eligible booking is in progress.'}</small></div><button type="button" disabled={!hasActiveBooking} aria-label="Live location sharing is not connected" title="Live location sharing requires a connected location service." aria-pressed={false}>Unavailable</button></div></section>
      </div>
    </>
  )
}

function EarningsSection({ snapshot }: { snapshot: ProviderPortalSnapshot }) {
  const [statusFilter, setStatusFilter] = useState<'All' | PaymentStatus>('All')
  const [error, setError] = useState('')
  const paid = snapshot.transactions.filter((item) => item.status === 'Paid')
  const pending = snapshot.transactions.filter((item) => item.status === 'Pending' || item.status === 'Processing')
  const gross = paid.reduce((total, item) => total + (item.approvedAmount ?? item.originalAmount), 0)
  const commission = paid.reduce((total, item) => total + item.commission, 0)
  const rows = snapshot.transactions.filter((item) => statusFilter === 'All' || item.status === statusFilter)
  function downloadCsv() {
    const header = ['Transaction ID', 'Booking ID', 'Customer', 'Service', 'Original amount', 'Approved amount', 'Commission', 'Provider net', 'Status']
    const content = [header, ...rows.map((row) => [row.id, row.bookingId, row.customer, row.service, row.originalAmount, row.approvedAmount ?? '', row.commission, row.netAmount, row.status])]
      .map((row) => row.map((field) => `"${String(field).replaceAll('"', '""')}"`).join(',')).join('\r\n')
    try {
      const url = URL.createObjectURL(new Blob([content], { type: 'text/csv;charset=utf-8' }))
      const anchor = document.createElement('a')
      anchor.href = url
      anchor.download = 'cleanpro-demo-transactions.csv'
      anchor.click()
      URL.revokeObjectURL(url)
      setError('')
    } catch (downloadError) {
      setError(downloadError instanceof Error ? downloadError.message : 'Could not create the demo report.')
    }
  }
  return (
    <>
      <PageHeading section="Earnings & payments" description="Review sample transaction records. Actual payouts and payment confirmation are not connected." action={<PortalButton onClick={downloadCsv}><Icon name="download" size={16} /> Download CSV</PortalButton>} />
      <div className="pp-money-metrics"><article><small>Paid gross</small><strong>{money(gross)}</strong><span>For sample transactions marked paid</span></article><article><small>Platform commission</small><strong>{money(commission)}</strong><span>Sample 10% calculation</span></article><article><small>Provider net</small><strong>{money(gross - commission)}</strong><span>Net after sample commission</span></article><article><small>Awaiting confirmation</small><strong>{money(pending.reduce((total, item) => total + item.netAmount, 0))}</strong><span>Pending or processing</span></article></div>
      {error && <ErrorMessage>{error}</ErrorMessage>}
      <section className="pp-panel pp-table-panel"><div className="pp-panel-heading"><div><span className="section-kicker">LEDGER</span><h2>Transaction history</h2></div><label className="pp-select-filter"><Icon name="filter" size={15} /><select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as 'All' | PaymentStatus)}><option>All</option><option>Pending</option><option>Processing</option><option>Paid</option><option>Failed</option></select></label></div>
        {rows.length ? <div className="pp-table-wrap"><table className="pp-table"><thead><tr><th>Transaction</th><th>Booking / customer</th><th>Service</th><th>Original</th><th>Approved total</th><th>Commission</th><th>Provider net</th><th>Status</th></tr></thead><tbody>{rows.map((item) => <tr key={item.id}><td><strong>{item.id}</strong><small>{item.paidAt ? dateTimeLabel(item.paidAt) : 'Awaiting platform confirmation'}</small></td><td>{item.bookingId}<small>{item.customer}</small></td><td>{item.service}</td><td>{money(item.originalAmount)}</td><td>{money(item.approvedAmount)}</td><td>{money(item.commission)}</td><td><strong>{money(item.netAmount)}</strong></td><td><StatusBadge status={item.status} /></td></tr>)}</tbody></table></div> : <EmptyState title="No transactions for this filter" detail="Completed payments will appear after the payment service reports success." />}
      </section>
      <p className="pp-note">No control here can mark a transaction as paid. Only a verified payment confirmation from the connected platform should do that.</p>
    </>
  )
}

function ReviewsSection({ reviews, saveResponse }: { reviews: ProviderReview[]; saveResponse: (id: string, value: string) => void }) {
  const average = reviews.length ? reviews.reduce((total, review) => total + review.rating, 0) / reviews.length : 0
  const [drafts, setDrafts] = useState<Record<string, string>>({})
  return (
    <>
      <PageHeading section="Reviews & ratings" description="Read customer feedback and respond professionally. Customer reviews cannot be edited or deleted here." />
      <div className="pp-review-summary"><div className="pp-rating-big"><strong>{average.toFixed(1)}</strong><span aria-label={`${average.toFixed(1)} out of 5 stars`}>★★★★★</span><small>{reviews.length} demo reviews</small></div><div className="pp-rating-breakdown">{[5, 4, 3, 2, 1].map((rating) => { const count = reviews.filter((review) => review.rating === rating).length; const percent = reviews.length ? (count / reviews.length) * 100 : 0; return <div key={rating}><span>{rating} star</span><i><b style={{ width: `${percent}%` }} /></i><small>{count}</small></div> })}</div></div>
      <div className="pp-stack">{reviews.map((review) => <article className="pp-review-card" key={review.id}><div className="pp-review-avatar">{review.customer.split(' ').map((part) => part[0]).join('').replace('.', '').slice(0, 2).toUpperCase()}</div><div className="pp-review-content"><div className="pp-review-head"><div><strong>{review.customer}</strong><span>{review.service} · {review.bookingId}</span></div><div className="pp-review-stars" aria-label={`${review.rating} out of 5 stars`}>{'★'.repeat(review.rating)}{'☆'.repeat(5 - review.rating)}</div></div><p>“{review.comment}”</p><small>{dateTimeLabel(review.createdAt)}</small>{review.response ? <div className="pp-review-response"><strong>Your response</strong><p>{review.response}</p></div> : <form className="pp-reply-form" onSubmit={(event) => { event.preventDefault(); saveResponse(review.id, drafts[review.id] ?? '') }}><label htmlFor={`reply-${review.id}`}>Write a public response</label><textarea id={`reply-${review.id}`} value={drafts[review.id] ?? ''} maxLength={500} onChange={(event) => setDrafts((current) => ({ ...current, [review.id]: event.target.value }))} placeholder="Thank the customer and respond constructively." required /><PortalButton variant="secondary" type="submit">Save response</PortalButton></form>}</div></article>)}</div>
    </>
  )
}

function NotificationsSection({ notifications, markRead, markAll, openBooking }: { notifications: ProviderNotification[]; markRead: (id: string) => void; markAll: () => void; openBooking: (id: string) => void }) {
  const unread = notifications.filter((notification) => !notification.read).length
  return (
    <>
      <PageHeading section="Notifications" description="Booking and account updates generated by the local demo." action={<PortalButton onClick={markAll} disabled={unread === 0}>Mark all read</PortalButton>} />
      <div className="pp-panel pp-notifications-panel">{notifications.length ? notifications.map((item) => <article className={`pp-notification ${item.read ? '' : 'is-unread'}`} key={item.id}><span className={`pp-notification-icon pp-notification-${item.type}`}><Icon name={item.type === 'booking' ? 'inbox' : item.type === 'quote' ? 'quote' : item.type === 'payment' ? 'wallet' : item.type === 'review' ? 'star' : 'business'} size={17} /></span><div className="pp-notification-copy"><strong>{item.title}</strong><p>{item.detail}</p><small>{dateTimeLabel(item.createdAt)}</small></div><div className="pp-notification-actions">{item.bookingId && <button className="pp-table-link" onClick={() => openBooking(item.bookingId!)}>Open booking</button>}{!item.read && <button className="pp-icon-action" aria-label={`Mark ${item.title} as read`} onClick={() => markRead(item.id)}><Icon name="check" size={16} /></button>}</div></article>) : <EmptyState title="You're all caught up" detail="New requests and customer decisions will appear here." />}</div>
      <p className="pp-note">Notifications are kept in this tab's in-memory demo store and are not delivered to a device or customer.</p>
    </>
  )
}

function ProfileSection({ snapshot, saveProfile }: { snapshot: ProviderPortalSnapshot; saveProfile: (profile: ProviderPortalSnapshot['profile']) => void }) {
  const [draft, setDraft] = useState(snapshot.profile)
  const [documentName, setDocumentName] = useState('')
  const [message, setMessage] = useState('')
  const completedFields = [draft.fullName, draft.email, draft.phone, draft.businessName, draft.description, draft.address, draft.serviceLocation].filter((value) => value.trim()).length
  const completion = Math.round((completedFields / 7) * 100)
  function setField<K extends keyof ProviderPortalSnapshot['profile']>(key: K, value: ProviderPortalSnapshot['profile'][K]) {
    setDraft((current) => ({ ...current, [key]: value }))
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draft.email.trim())) {
      setMessage('Enter a valid email address.')
      return
    }
    saveProfile(draft)
    setMessage('Profile changes saved in this browser demo.')
  }
  function chooseDocument(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file) return
    if (!/\.(pdf|jpe?g|png)$/i.test(file.name) || file.size > 10 * 1024 * 1024) {
      setMessage('Choose a PDF, JPG, or PNG smaller than 10 MB.')
      event.target.value = ''
      return
    }
    setDocumentName(file.name)
    setMessage('Document selected locally only; it was not uploaded.')
    event.target.value = ''
  }
  return (
    <>
      <PageHeading section="Business profile" description="Maintain the information customers see and check your verification progress." />
      <div className="pp-profile-progress pp-panel"><div><span className="section-kicker">PROFILE COMPLETION</span><strong>{completion}%</strong></div><div className="pp-progress-track"><span style={{ width: `${completion}%` }} /></div><p>{completion === 100 ? 'Your demo profile has all required details.' : 'Complete the missing fields to improve your profile.'}</p></div>
      <form className="pp-panel pp-profile-form" onSubmit={submit}>
        <div className="pp-panel-heading"><div><span className="section-kicker">PUBLIC BUSINESS DETAILS</span><h2>Provider information</h2></div><StatusBadge status={draft.verificationStatus} /></div>
        <div className="pp-form-grid">
          <label>Full name<input value={draft.fullName} onChange={(event) => setField('fullName', event.target.value)} required maxLength={100} /></label>
          <label>Business name<input value={draft.businessName} onChange={(event) => setField('businessName', event.target.value)} required maxLength={120} /></label>
          <label>Email address<input type="email" value={draft.email} onChange={(event) => setField('email', event.target.value)} required /></label>
          <label>Phone number<input type="tel" value={draft.phone} onChange={(event) => setField('phone', event.target.value)} required maxLength={24} /></label>
          <label>Business type<select value={draft.businessType} onChange={(event) => setField('businessType', event.target.value)}><option>Independent provider</option><option>Registered business</option><option>Partnership</option><option>Private limited company</option></select></label>
          <label>Years of experience<input type="number" min="0" max="80" value={draft.yearsExperience} onChange={(event) => setField('yearsExperience', Number(event.target.value))} /></label>
          <label className="pp-form-span">Business description<textarea value={draft.description} onChange={(event) => setField('description', event.target.value)} maxLength={500} rows={3} /></label>
          <label className="pp-form-span">Business address<input value={draft.address} onChange={(event) => setField('address', event.target.value)} required /></label>
          <label>Service location<input value={draft.serviceLocation} onChange={(event) => setField('serviceLocation', event.target.value)} required /></label>
        </div>
        <div className="pp-verification-grid"><article><span><Icon name="check" size={16} /></span><div><strong>Identity verification</strong><small>{draft.verificationStatus} · not connected to verification service</small></div><StatusBadge status={draft.verificationStatus} /></article><article><span><Icon name="business" size={16} /></span><div><strong>Business verification</strong><small>{draft.businessVerificationStatus} · documents are not uploaded</small></div><StatusBadge status={draft.businessVerificationStatus} /></article></div>
        <label className="pp-upload-control"><Icon name="upload" size={18} /><span><strong>{documentName || 'Choose a verification document'}</strong><small>PDF, JPG or PNG · max 10 MB · selected locally only</small></span><input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={chooseDocument} /></label>
        {message && <p className={message.startsWith('Enter') || message.startsWith('Choose') ? 'pp-form-error' : 'pp-form-success'} role="status">{message}</p>}
        <div className="pp-form-actions"><PortalButton type="submit" variant="primary">Save profile</PortalButton></div>
      </form>
      <p className="pp-note">Identity documents, bank details, and portfolio photos must be handled by secure backend storage before this profile can be published.</p>
    </>
  )
}

function SettingsSection({ snapshot, update, signOut, notify }: { snapshot: ProviderPortalSnapshot; update: (updater: (current: ProviderPortalSnapshot) => ProviderPortalSnapshot, message: string) => void; signOut: () => void; notify: (message: string) => void }) {
  const preferences = [
    { key: 'booking' as const, title: 'Booking requests', detail: 'New requests and changes to your schedule.' },
    { key: 'quote' as const, title: 'Quote decisions', detail: 'Customer approvals or declines.' },
    { key: 'payment' as const, title: 'Payment updates', detail: 'Payment status from the platform.' },
    { key: 'review' as const, title: 'New reviews', detail: 'Customer feedback on completed work.' },
  ]
  return (
    <>
      <PageHeading section="Settings" description="Manage demo notification preferences and account options." />
      <section className="pp-panel"><div className="pp-panel-heading"><div><span className="section-kicker">COMMUNICATIONS</span><h2>Notification preferences</h2></div></div><div className="pp-settings-list">{preferences.map((item) => <label className="pp-setting-row" key={item.key}><span><strong>{item.title}</strong><small>{item.detail}</small></span><input type="checkbox" checked={snapshot.notificationPreferences[item.key]} onChange={(event) => update((current) => ({ ...current, notificationPreferences: { ...current.notificationPreferences, [item.key]: event.target.checked } }), 'Notification preference updated.')} /></label>)}</div></section>
      <div className="pp-two-column"><section className="pp-panel"><div className="pp-panel-heading"><div><span className="section-kicker">PRIVACY</span><h2>Account security</h2></div></div><p className="pp-body-copy">Password changes, sessions, and privacy controls require the platform authentication service, which is not available in this repository.</p><PortalButton onClick={() => notify('Account security is not connected in this demo.')}>View security options</PortalButton></section><section className="pp-panel"><div className="pp-panel-heading"><div><span className="section-kicker">DEMO ACCOUNT</span><h2>Sign out</h2></div></div><p className="pp-body-copy">There is no authenticated session to end. This action returns to the demo sign-in screen.</p><PortalButton variant="danger" onClick={signOut}>Return to sign in</PortalButton></section></div>
    </>
  )
}

function SupportSection({ notify }: { notify: (message: string) => void }) {
  const [openQuestion, setOpenQuestion] = useState(0)
  const [issue, setIssue] = useState('')
  const [submitted, setSubmitted] = useState(false)
  return (
    <>
      <PageHeading section="Help & support" description="Quick guidance for common provider tasks. Support actions are local demo interactions." />
      <div className="pp-two-column">
        <section className="pp-panel"><div className="pp-panel-heading"><div><span className="section-kicker">HELP CENTER</span><h2>Frequently asked questions</h2></div></div><div className="pp-faq-list">{supportTopics.map((topic, index) => <article key={topic.question}><button aria-expanded={openQuestion === index} onClick={() => setOpenQuestion(openQuestion === index ? -1 : index)}>{topic.question}<Icon name="chevron" size={16} /></button>{openQuestion === index && <p>{topic.answer}</p>}</article>)}</div></section>
        <section className="pp-panel"><div className="pp-panel-heading"><div><span className="section-kicker">CONTACT SUPPORT</span><h2>Report a problem</h2></div></div>{submitted ? <div className="pp-success-box"><Icon name="check" size={18} /><span>Your report was recorded in this browser demo only. It was not sent to support.</span></div> : <form className="pp-form-stack" onSubmit={(event) => { event.preventDefault(); if (!issue.trim()) return; setSubmitted(true); notify('Support report recorded locally in the demo.'); setIssue('') }}><label>What do you need help with?<select><option>Booking issue</option><option>Quote or inspection</option><option>Payment question</option><option>Profile verification</option><option>Something else</option></select></label><label>Describe the issue<textarea value={issue} onChange={(event) => setIssue(event.target.value)} rows={5} maxLength={1000} required placeholder="Include a booking ID if it is relevant." /></label><PortalButton variant="primary" type="submit">Submit demo report</PortalButton></form>}</section>
      </div>
      <p className="pp-note">Contact email, dispute resolution, and support ticket delivery are not configured in the current project.</p>
    </>
  )
}

function QuoteModal({
  booking,
  draft,
  setDraft,
  close,
  submit,
  completeWithoutQuote,
  error,
}: {
  booking: Booking
  draft: QuoteDraft
  setDraft: (updater: (current: QuoteDraft) => QuoteDraft) => void
  close: () => void
  submit: () => boolean
  completeWithoutQuote: () => void
  error: string
}) {
  const [confirming, setConfirming] = useState(false)
  const evidenceRef = useRef(draft.evidence)
  const keepEvidenceRef = useRef(false)
  useEffect(() => {
    evidenceRef.current = draft.evidence
  }, [draft.evidence])
  useEffect(() => () => {
    if (!keepEvidenceRef.current) evidenceRef.current.forEach((file) => URL.revokeObjectURL(file.previewUrl))
  }, [])
  const total = ['revisedServiceAmount', 'additionalServiceCharges', 'materialCharges', 'labourCharges', 'otherCharges']
    .reduce((sum, key) => sum + Math.max(0, Number(draft[key as keyof QuoteDraft]) || 0), 0)
  const additional = total - booking.originalQuote
  const [fileError, setFileError] = useState('')
  function setField<K extends keyof QuoteDraft>(key: K, value: QuoteDraft[K]) {
    setDraft((current) => ({ ...current, [key]: value }))
  }
  function toggleReason(reason: string) {
    setDraft((current) => ({ ...current, reasons: current.reasons.includes(reason) ? current.reasons.filter((item) => item !== reason) : [...current.reasons, reason] }))
  }
  function addEvidence(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? [])
    const accepted = files.filter((file) => file.type.startsWith('image/') && file.size <= 5 * 1024 * 1024)
    const rejected = files.length - accepted.length
    const availableSlots = Math.max(0, 5 - draft.evidence.length)
    if (rejected || accepted.length > availableSlots) {
      setFileError('Only image files up to 5 MB are accepted, with a maximum of five photographs.')
    } else {
      setFileError('')
    }
    setDraft((current) => ({
      ...current,
      evidence: [...current.evidence, ...accepted.slice(0, availableSlots).map((file) => ({
        id: `${Date.now()}-${file.name}`,
        name: file.name,
        previewUrl: URL.createObjectURL(file),
        contentType: file.type,
      }))],
    }))
    event.target.value = ''
  }
  return (
    <div className="pp-modal-backdrop" role="presentation">
      <section className="pp-modal pp-quote-modal" role="dialog" aria-modal="true" aria-labelledby="pp-quote-title">
        <header className="pp-modal-header"><div><span className="section-kicker">INSPECTION & REVISED QUOTE</span><h2 id="pp-quote-title">{booking.id} · {booking.subService}</h2><p>{booking.customerName} · original estimate {booking.areaSqFt ? `${booking.areaSqFt.toLocaleString('en-IN')} sq. ft.` : 'area not provided'} · {money(booking.originalQuote)}</p></div><button className="pp-icon-action" autoFocus aria-label="Close quote editor" onClick={close}><Icon name="close" size={18} /></button></header>
        <form onSubmit={(event) => { event.preventDefault(); setConfirming(true) }}>
          {confirming ? <div className="pp-quote-submit-confirmation">
            <span className="section-kicker">CUSTOMER APPROVAL REQUIRED</span>
            <h3>Send this revised quote to {booking.customerName}?</h3>
            <p>The original quotation of <strong>{money(booking.originalQuote)}</strong> will remain unchanged. The revised total is <strong>{money(total)}</strong>, an additional <strong>{money(additional)}</strong>.</p>
            <p>Additional work cannot begin until the customer explicitly approves this quote.</p>
            {error && <ErrorMessage>{error}</ErrorMessage>}
          </div> : <div className="pp-modal-scroll">
            <div className="pp-quote-original"><span><small>Original quotation (read only)</small><strong>{money(booking.originalQuote)}</strong></span><span><small>Revised quotation</small><strong>{money(total)}</strong></span><span className={additional > 0 ? 'is-additional' : ''}><small>Additional amount</small><strong>{money(additional)}</strong></span></div>
            <section className="pp-form-section"><h3>Inspection information</h3><div className="pp-form-grid"><label>Actual inspected area (sq. ft.)<input type="number" min="1" value={draft.actualAreaSqFt} onChange={(event) => setField('actualAreaSqFt', event.target.value)} required /></label><label>Inspection date<input type="date" value={draft.inspectionDate} onChange={(event) => setField('inspectionDate', event.target.value)} required /></label><label>Site condition<select value={draft.siteCondition} onChange={(event) => setField('siteCondition', event.target.value)} required><option value="">Select a site condition</option><option>Good condition</option><option>Needs extra preparation</option><option>Heavy buildup</option><option>Access or safety concern</option><option>Other</option></select></label><label>Measurement details<input value={draft.measurementDetails} onChange={(event) => setField('measurementDetails', event.target.value)} placeholder="e.g. 3 rooms + kitchen" required /></label><label className="pp-form-span">Inspection notes<textarea rows={3} value={draft.inspectionNotes} onChange={(event) => setField('inspectionNotes', event.target.value)} maxLength={1000} required placeholder="Explain what you found in clear language for the customer." /></label><label className="pp-form-span">Additional services / work<textarea rows={2} value={draft.additionalServices} onChange={(event) => setField('additionalServices', event.target.value)} maxLength={500} placeholder="List additional work separately from the original scope." /></label><label className="pp-form-span">Work description<textarea rows={2} value={draft.workDescription} onChange={(event) => setField('workDescription', event.target.value)} maxLength={500} placeholder="Describe the scope included in this revised quote." /></label></div></section>
            <section className="pp-form-section"><h3>Reason for revision</h3><div className="pp-reason-grid">{revisionReasons.map((reason) => <label key={reason}><input type="checkbox" checked={draft.reasons.includes(reason)} onChange={() => toggleReason(reason)} /><span>{reason}</span></label>)}</div></section>
            <section className="pp-form-section"><h3>Quotation breakdown</h3><div className="pp-form-grid"><label>Revised service amount (₹)<input type="number" min="0" step="1" value={draft.revisedServiceAmount} onChange={(event) => setField('revisedServiceAmount', event.target.value)} required /></label><label>Additional service charges (₹)<input type="number" min="0" step="1" value={draft.additionalServiceCharges} onChange={(event) => setField('additionalServiceCharges', event.target.value)} /></label><label>Materials (₹)<input type="number" min="0" step="1" value={draft.materialCharges} onChange={(event) => setField('materialCharges', event.target.value)} /></label><label>Labour (₹)<input type="number" min="0" step="1" value={draft.labourCharges} onChange={(event) => setField('labourCharges', event.target.value)} /></label><label>Other charges (₹)<input type="number" min="0" step="1" value={draft.otherCharges} onChange={(event) => setField('otherCharges', event.target.value)} /></label><label>Quote valid until<input type="date" value={draft.validUntil} onChange={(event) => setField('validUntil', event.target.value)} required /></label></div><p className="pp-note">The revised total and difference are calculated automatically. The customer's original quotation remains unchanged.</p></section>
            <section className="pp-form-section"><h3>Inspection evidence <span className="pp-muted">(optional, up to 5 images)</span></h3><label className="pp-evidence-picker"><Icon name="upload" size={18} /><span>Add site or measurement photographs <small>Images only · max 5 MB each</small></span><input type="file" accept="image/*" multiple onChange={addEvidence} /></label>{fileError && <ErrorMessage>{fileError}</ErrorMessage>}{draft.evidence.length > 0 && <div className="pp-evidence-grid">{draft.evidence.map((file) => <figure key={file.id}><img src={file.previewUrl} alt={`Inspection evidence: ${file.name}`} /><figcaption>{file.name}<button type="button" aria-label={`Remove ${file.name}`} onClick={() => { URL.revokeObjectURL(file.previewUrl); setField('evidence', draft.evidence.filter((item) => item.id !== file.id)) }}><Icon name="close" size={13} /></button></figcaption></figure>)}</div>}</section>
            {error && <ErrorMessage>{error}</ErrorMessage>}
          </div>}
          <footer className="pp-modal-footer">{confirming
            ? <><PortalButton autoFocus onClick={() => setConfirming(false)}>Back to quote</PortalButton><span className="pp-action-spacer" /><PortalButton onClick={close}>Cancel</PortalButton><PortalButton variant="primary" onClick={() => { if (submit()) keepEvidenceRef.current = true }}><Icon name="quote" size={15} /> Confirm & submit</PortalButton></>
            : <>{booking.status !== 'Quote declined' && <PortalButton onClick={completeWithoutQuote}>Complete inspection, no revision</PortalButton>}<span className="pp-action-spacer" /><PortalButton onClick={close}>Cancel</PortalButton><PortalButton type="submit" variant="primary"><Icon name="quote" size={15} /> Submit revised quote</PortalButton></>}
          </footer>
        </form>
      </section>
    </div>
  )
}

function DetailsModal({ booking, quote, close, openReview }: { booking: Booking; quote?: ProviderPortalSnapshot['quotes'][number]; close: () => void; openReview: () => void }) {
  return (
    <div className="pp-modal-backdrop" role="presentation"><section className="pp-modal pp-detail-modal" role="dialog" aria-modal="true" aria-labelledby="pp-detail-title"><header className="pp-modal-header"><div><span className="section-kicker">BOOKING DETAILS · {booking.id}</span><h2 id="pp-detail-title">{booking.subService}</h2><p>{booking.customerName} · {booking.phone}</p></div><button className="pp-icon-action" aria-label="Close booking details" onClick={close}><Icon name="close" size={18} /></button></header><div className="pp-modal-scroll"><BookingProgress booking={booking} /><div className="pp-detail-grid"><div><small>Customer address</small><strong>{booking.address}</strong></div><div><small>Preferred visit</small><strong>{dateLabel(booking.preferredDate)} · {booking.preferredTime}</strong></div><div><small>Area</small><strong>{booking.areaSqFt ? `${booking.areaSqFt.toLocaleString('en-IN')} sq. ft.` : 'Not provided'}</strong></div><div><small>Original quote</small><strong>{money(booking.originalQuote)}</strong></div>{booking.approvedAmount !== undefined && <div><small>Approved total</small><strong>{money(booking.approvedAmount)}</strong></div>}<div><small>Inspection status</small><strong>{booking.inspectionStatus}{booking.inspectionCompletedAt ? ` · ${dateTimeLabel(booking.inspectionCompletedAt)}` : ''}</strong></div><div><small>Payment status</small><strong>{booking.status === 'Completed' ? 'Awaiting platform confirmation' : 'Not due'}</strong></div></div><section className="pp-detail-description"><small>Customer request</small><p>{booking.description}</p></section>{quote && <section className="pp-detail-quote"><div className="pp-panel-heading"><h3>Latest quote · Revision {quote.revision}</h3><StatusBadge status={quote.status} /></div><div className="pp-quote-original"><span><small>Original</small><strong>{money(quote.originalQuote)}</strong></span><span><small>Revised</small><strong>{money(quote.revisedTotal)}</strong></span><span className="is-additional"><small>Difference</small><strong>{money(quote.additionalAmount)}</strong></span></div><p>{quote.inspectionNotes}</p><ul>{quote.reasons.map((reason) => <li key={reason}>{reason}</li>)}</ul>{quote.evidence.length > 0 && <div className="pp-evidence-grid">{quote.evidence.map((file) => <figure key={file.id}><img src={file.previewUrl} alt={`Inspection evidence: ${file.name}`} /><figcaption>{file.name}</figcaption></figure>)}</div>}</section>}</div><footer className="pp-modal-footer"><span className="pp-action-spacer" />{(booking.status === 'Accepted' || booking.status === 'Inspection' || booking.status === 'Quote declined') && <PortalButton variant="primary" onClick={openReview}>Review Request</PortalButton>}<PortalButton onClick={close}>Close</PortalButton></footer></section></div>
  )
}

function RejectModal({ booking, close, confirm, error }: { booking: Booking; close: () => void; confirm: (reason: string) => void; error: string }) {
  const [reason, setReason] = useState('')
  return <div className="pp-modal-backdrop" role="presentation"><section className="pp-modal pp-confirm-modal" role="dialog" aria-modal="true" aria-labelledby="pp-reject-title"><header className="pp-modal-header"><div><span className="section-kicker">DECLINE REQUEST</span><h2 id="pp-reject-title">{booking.id} · {booking.subService}</h2><p>This request will be marked declined in the local demo.</p></div><button className="pp-icon-action" aria-label="Close decline dialog" onClick={close}><Icon name="close" size={18} /></button></header><form onSubmit={(event) => { event.preventDefault(); confirm(reason) }}><label className="pp-form-stack">Reason for declining<select value={reason} onChange={(event) => setReason(event.target.value)} required><option value="">Choose a reason</option><option>Unavailable at requested time</option><option>Outside my service area</option><option>Service not offered</option><option>Insufficient information</option><option>Other</option></select></label>{error && <ErrorMessage>{error}</ErrorMessage>}<footer className="pp-modal-footer"><span className="pp-action-spacer" /><PortalButton onClick={close}>Keep request</PortalButton><PortalButton type="submit" variant="danger">Confirm decline</PortalButton></footer></form></section></div>
}

function ServiceModal({ service, close, save, error }: { service?: ProviderService; close: () => void; save: (draft: ServiceDraft) => void; error: string }) {
  const [draft, setDraft] = useState<ServiceDraft>(() => service
    ? { category: service.category, name: service.name, description: service.description, pricingModel: service.pricingModel, basePrice: String(service.basePrice), minimumBooking: String(service.minimumBooking), durationHours: String(service.durationHours) }
    : { category: 'Cleaning', name: '', description: '', pricingModel: 'Per visit', basePrice: '', minimumBooking: '', durationHours: '1' })
  function setField<K extends keyof ServiceDraft>(key: K, value: ServiceDraft[K]) {
    setDraft((current) => ({ ...current, [key]: value }))
  }
  return <div className="pp-modal-backdrop" role="presentation"><section className="pp-modal pp-confirm-modal" role="dialog" aria-modal="true" aria-labelledby="pp-service-title"><header className="pp-modal-header"><div><span className="section-kicker">SERVICE CATALOGUE</span><h2 id="pp-service-title">{service ? 'Edit service' : 'Add service'}</h2><p>Changes apply to this browser demo only.</p></div><button className="pp-icon-action" aria-label="Close service form" onClick={close}><Icon name="close" size={18} /></button></header><form onSubmit={(event) => { event.preventDefault(); save(draft) }}><div className="pp-modal-scroll"><div className="pp-form-grid"><label>Category<select value={draft.category} onChange={(event) => setField('category', event.target.value)}>{serviceCategories.map((category) => <option key={category}>{category}</option>)}</select></label><label>Service name<input value={draft.name} onChange={(event) => setField('name', event.target.value)} required maxLength={100} /></label><label className="pp-form-span">Description<textarea rows={2} value={draft.description} onChange={(event) => setField('description', event.target.value)} maxLength={300} required /></label><label>Pricing model<select value={draft.pricingModel} onChange={(event) => setField('pricingModel', event.target.value as PricingModel)}>{pricingModels.map((model) => <option key={model}>{model}</option>)}</select></label><label>Base price (₹)<input type="number" min="0" step="1" value={draft.basePrice} onChange={(event) => setField('basePrice', event.target.value)} required /></label><label>Minimum booking (₹)<input type="number" min="0" step="1" value={draft.minimumBooking} onChange={(event) => setField('minimumBooking', event.target.value)} required /></label><label>Estimated duration (hours)<input type="number" min="0.5" max="48" step="0.5" value={draft.durationHours} onChange={(event) => setField('durationHours', event.target.value)} required /></label></div>{error && <ErrorMessage>{error}</ErrorMessage>}</div><footer className="pp-modal-footer"><span className="pp-action-spacer" /><PortalButton onClick={close}>Cancel</PortalButton><PortalButton type="submit" variant="primary">Save service</PortalButton></footer></form></section></div>
}

function defaultQuoteDraft(booking: Booking): QuoteDraft {
  const tomorrow = new Date()
  tomorrow.setDate(tomorrow.getDate() + 1)
  return {
    actualAreaSqFt: String(booking.areaSqFt ?? ''),
    inspectionDate: new Date().toISOString().slice(0, 10),
    additionalServices: '',
    workDescription: '',
    siteCondition: '',
    inspectionNotes: '',
    measurementDetails: '',
    reasons: [],
    revisedServiceAmount: String(booking.originalQuote),
    additionalServiceCharges: '0',
    materialCharges: '0',
    labourCharges: '0',
    otherCharges: '0',
    validUntil: tomorrow.toISOString().slice(0, 10),
    evidence: [],
  }
}

function ProviderDashboardPage() {
  const snapshot = useSyncExternalStore(demoProviderPortalApi.subscribe, demoProviderPortalApi.getSnapshot, demoProviderPortalApi.getSnapshot)
  const [searchParams, setSearchParams] = useSearchParams()
  const navigate = useNavigate()
  const currentSection = (navigation.some((item) => item.id === searchParams.get('section')) ? searchParams.get('section') : 'overview') as SectionId
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const [modal, setModal] = useState<ModalState>(null)
  const [quoteDraft, setQuoteDraft] = useState<QuoteDraft | null>(null)
  const [actionError, setActionError] = useState('')
  const [feedback, setFeedback] = useState('')

  const pendingCount = snapshot.bookings.filter((booking) => booking.status === 'Requested').length
  const unreadCount = snapshot.notifications.filter((notification) => !notification.read).length
  const currentBooking = modal && 'bookingId' in modal ? snapshot.bookings.find((booking) => booking.id === modal.bookingId) : undefined
  const currentQuote = currentBooking ? snapshot.quotes.find((quote) => quote.id === currentBooking.latestQuoteId) : undefined
  const sectionName = navigation.find((item) => item.id === currentSection)?.label ?? 'Overview'

  function goTo(section: SectionId) {
    const params = new URLSearchParams(searchParams)
    params.set('section', section)
    setSearchParams(params)
    setMobileNavOpen(false)
    setFeedback('')
    setActionError('')
  }

  function announce(message: string) {
    setFeedback(message)
    setActionError('')
    window.setTimeout(() => setFeedback(''), 4500)
  }

  function perform(updater: (current: ProviderPortalSnapshot) => ProviderPortalSnapshot, successMessage: string) {
    try {
      demoProviderPortalApi.update(updater)
      announce(successMessage)
      return true
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'This action could not be completed.')
      setFeedback('')
      return false
    }
  }

  function accept(id: string) {
    perform((current) => acceptBooking(current, id), `Booking ${id} accepted in the local demo.`)
  }

  function openReject(id: string) {
    setActionError('')
    setModal({ type: 'reject', bookingId: id })
  }

  function confirmReject(reason: string) {
    if (!modal || modal.type !== 'reject') return
    if (perform((current) => rejectBooking(current, modal.bookingId, reason), `Booking ${modal.bookingId} declined in the local demo.`)) setModal(null)
  }

  function openDetails(id: string) {
    setActionError('')
    setModal({ type: 'details', bookingId: id })
  }

  function openReview(id: string) {
    const booking = snapshot.bookings.find((item) => item.id === id)
    if (!booking) {
      setActionError('That booking could not be found.')
      return
    }
    if (booking.status === 'Accepted' && !perform((current) => startInspection(current, id), `Inspection started for ${id}.`)) return
    setQuoteDraft(defaultQuoteDraft(booking))
    setActionError('')
    setModal({ type: 'quote', bookingId: id })
  }

  function finishInspectionWithoutQuote() {
    if (!modal || modal.type !== 'quote') return
    if (perform((current) => completeInspectionWithoutQuote(current, modal.bookingId), 'Inspection completed without a revised quote.')) setModal(null)
  }

  function submitRevisedQuote() {
    if (!modal || modal.type !== 'quote' || !quoteDraft) return false
    const submission: QuoteSubmission = {
      actualAreaSqFt: Number(quoteDraft.actualAreaSqFt),
      inspectionDate: quoteDraft.inspectionDate,
      additionalServices: quoteDraft.additionalServices.split('\n').map((item) => item.trim()).filter(Boolean),
      workDescription: quoteDraft.workDescription.trim(),
      siteCondition: quoteDraft.siteCondition,
      inspectionNotes: quoteDraft.inspectionNotes.trim(),
      measurementDetails: quoteDraft.measurementDetails.trim(),
      reasons: quoteDraft.reasons,
      revisedServiceAmount: Number(quoteDraft.revisedServiceAmount),
      additionalServiceCharges: Number(quoteDraft.additionalServiceCharges || 0),
      materialCharges: Number(quoteDraft.materialCharges || 0),
      labourCharges: Number(quoteDraft.labourCharges || 0),
      otherCharges: Number(quoteDraft.otherCharges || 0),
      validUntil: quoteDraft.validUntil,
      evidence: quoteDraft.evidence,
    }
    if (!perform((current) => submitQuote(current, modal.bookingId, submission), `Revised quote sent to the customer in this browser demo.`)) return false
    setModal(null)
    return true
  }

  function updateSection(updater: (current: ProviderPortalSnapshot) => ProviderPortalSnapshot, message: string) {
    perform(updater, message)
  }

  function serviceAction(service?: ProviderService) {
    setActionError('')
    setModal({ type: 'service', service })
  }

  function saveService(draft: ServiceDraft) {
    const existing = modal?.type === 'service' ? modal.service : undefined
    const basePrice = Number(draft.basePrice)
    const minimumBooking = Number(draft.minimumBooking)
    const durationHours = Number(draft.durationHours)
    if (!draft.name.trim() || !draft.description.trim() || !Number.isFinite(basePrice) || basePrice < 0 || !Number.isFinite(minimumBooking) || minimumBooking < 0 || !Number.isFinite(durationHours) || durationHours <= 0) {
      setActionError('Complete the service fields with valid prices and duration.')
      return
    }
    const service: ProviderService = {
      id: existing?.id ?? '',
      category: draft.category,
      name: draft.name.trim(),
      description: draft.description.trim(),
      pricingModel: draft.pricingModel,
      basePrice,
      minimumBooking,
      durationHours,
      active: existing?.active ?? true,
    }
    if (perform((current) => updateService(current, service), existing ? 'Service updated in the demo.' : 'Service added in the demo.')) setModal(null)
  }

  function closeModal() {
    setModal(null)
    setActionError('')
  }

  function markRead(id: string) {
    updateSection((current) => markNotificationRead(current, id), 'Notification marked as read.')
  }

  function navigateToNotification(bookingId: string) {
    closeModal()
    goTo('bookings')
    openDetails(bookingId)
  }

  const visibleNavGroups = useMemo(() => [...new Set(navigation.map((item) => item.group))], [])

  useEffect(() => {
    if (!modal) return
    const dialog = document.querySelector<HTMLElement>('.provider-portal [role="dialog"][aria-modal="true"]')
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const getFocusable = () => dialog
      ? Array.from(dialog.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), a[href], [tabindex]:not([tabindex="-1"])'))
      : []
    getFocusable()[0]?.focus()

    function handleModalKeys(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        event.preventDefault()
        setModal(null)
        setActionError('')
        return
      }
      const focusable = getFocusable()
      if (event.key !== 'Tab' || focusable.length === 0) return
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }

    window.addEventListener('keydown', handleModalKeys)
    return () => {
      window.removeEventListener('keydown', handleModalKeys)
      previousFocus?.focus()
    }
  }, [modal])

  return (
    <div className="provider-portal">
      <header className="pp-topbar">
        <button className="pp-mobile-menu" type="button" aria-label={mobileNavOpen ? 'Close provider navigation' : 'Open provider navigation'} aria-expanded={mobileNavOpen} aria-controls="provider-sidebar" onClick={() => setMobileNavOpen((open) => !open)}><span /><span /><span /></button>
        <Link className="pp-brand" to="/"><span className="pp-brand-mark"><Icon name="business" size={19} /></span><span>Clean<span>Pro</span><small>PROVIDER</small></span></Link>
        <div className="pp-topbar-context"><span className="pp-online-dot" /> Provider workspace <span className="pp-context-divider">/</span> {sectionName}</div>
        <div className="pp-topbar-actions"><Link to="/customer" className="pp-customer-link">Customer view</Link><button className="pp-notification-trigger" type="button" aria-label={`Notifications, ${unreadCount} unread`} onClick={() => goTo('notifications')}><Icon name="bell" size={19} />{unreadCount > 0 && <i>{unreadCount > 9 ? '9+' : unreadCount}</i>}</button><button className="pp-topbar-avatar" type="button" aria-label="Open provider profile" onClick={() => goTo('profile')}>{snapshot.profile.fullName.split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase()}</button></div>
      </header>
      <div className="pp-shell">
        <aside className={`pp-sidebar${mobileNavOpen ? ' is-open' : ''}`} id="provider-sidebar">
          <div className="pp-sidebar-profile"><span className="pp-sidebar-avatar">{snapshot.profile.fullName.split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase()}</span><div><strong>{snapshot.profile.fullName}</strong><small>{snapshot.profile.businessName}</small></div></div>
          <nav aria-label="Provider portal sections">{visibleNavGroups.map((group) => <div className="pp-nav-group" key={group}><span className="pp-nav-heading">{group}</span>{navigation.filter((item) => item.group === group).map((item) => <button className={`pp-nav-item${currentSection === item.id ? ' is-active' : ''}`} type="button" key={item.id} aria-current={currentSection === item.id ? 'page' : undefined} onClick={() => goTo(item.id)}><Icon name={item.icon} size={17} /><span>{item.label}</span>{item.id === 'requests' && pendingCount > 0 && <i>{pendingCount}</i>}{item.id === 'notifications' && unreadCount > 0 && <i>{unreadCount}</i>}</button>)}</div>)}</nav>
          <div className="pp-sidebar-help"><span><Icon name="help" size={17} /></span><div><strong>Need a hand?</strong><small>Get help with your provider workspace.</small><button onClick={() => goTo('support')}>Visit help center <Icon name="arrow" size={13} /></button></div></div>
          <p className="pp-sidebar-footnote">CleanPro Provider · Demo workspace</p>
          <Link className="pp-sidebar-customer-link" to="/customer" onClick={() => setMobileNavOpen(false)}><Icon name="overview" size={16} /> Switch to customer view</Link>
        </aside>
        {mobileNavOpen && <button className="pp-mobile-backdrop" aria-label="Close navigation" onClick={() => setMobileNavOpen(false)} />}
        <main className="pp-main">
          <div className="pp-demo-banner" role="status"><Icon name="sparkle" size={17} /><span><strong>Demo workspace</strong> — sample records and in-browser workflow only. Nothing here contacts customers, verifies identity, uploads files, or processes money.</span></div>
          {feedback && <div className="pp-feedback" role="status"><Icon name="check" size={16} />{feedback}<button aria-label="Dismiss message" onClick={() => setFeedback('')}><Icon name="close" size={14} /></button></div>}
          {actionError && !modal && <div className="pp-feedback pp-feedback-error" role="alert">{actionError}<button aria-label="Dismiss error" onClick={() => setActionError('')}><Icon name="close" size={14} /></button></div>}
          {currentSection === 'overview' && <OverviewSection snapshot={snapshot} goTo={goTo} openDetails={openDetails} openReview={openReview} accept={accept} decline={openReject} />}
          {currentSection === 'requests' && <RequestsSection bookings={snapshot.bookings} openDetails={openDetails} accept={accept} decline={openReject} />}
          {currentSection === 'bookings' && <BookingsSection snapshot={snapshot} openDetails={openDetails} openReview={openReview} openQuotes={() => goTo('quotes')} accept={accept} decline={openReject} inspectionDone={(id) => perform((current) => completeInspectionWithoutQuote(current, id), `Inspection completed for ${id}; no revision needed.`)} start={(id) => perform((current) => startService(current, id), `Service started for ${id}.`)} complete={(id) => perform((current) => completeService(current, id), `Service ${id} marked complete. Payment remains pending confirmation.`)} originalScope={(id) => perform((current) => proceedWithOriginalScope(current, id), `Original scope confirmed for ${id}; additional work stays excluded.`)} />}
          {currentSection === 'quotes' && <QuotesSection snapshot={snapshot} openReview={openReview} openDetails={openDetails} />}
          {currentSection === 'services' && <ServicesSection snapshot={snapshot} editService={serviceAction} toggleService={(service) => updateSection((current) => updateService(current, service), `${service.name} ${service.active ? 'activated' : 'deactivated'} in the demo.`)} />}
          {currentSection === 'availability' && <AvailabilitySection snapshot={snapshot} update={updateSection} notify={announce} />}
          {currentSection === 'location' && <LocationSection snapshot={snapshot} update={updateSection} />}
          {currentSection === 'earnings' && <EarningsSection snapshot={snapshot} />}
          {currentSection === 'reviews' && <ReviewsSection reviews={snapshot.reviews} saveResponse={(id, value) => perform((current) => updateReviewResponse(current, id, value), 'Your response was saved in the demo.')} />}
          {currentSection === 'notifications' && <NotificationsSection notifications={snapshot.notifications} markRead={markRead} markAll={() => updateSection(markAllNotificationsRead, 'All notifications marked as read.')} openBooking={navigateToNotification} />}
          {currentSection === 'profile' && <ProfileSection snapshot={snapshot} saveProfile={(profile) => updateSection((current) => ({ ...current, profile }), 'Business profile saved in the demo.')} />}
          {currentSection === 'settings' && <SettingsSection snapshot={snapshot} update={updateSection} signOut={() => navigate('/login')} notify={announce} />}
          {currentSection === 'support' && <SupportSection notify={announce} />}
        </main>
      </div>
      {modal?.type === 'quote' && currentBooking && quoteDraft && <QuoteModal booking={currentBooking} draft={quoteDraft} setDraft={(updater) => setQuoteDraft((current) => current ? updater(current) : current)} close={closeModal} submit={submitRevisedQuote} completeWithoutQuote={finishInspectionWithoutQuote} error={actionError} />}
      {modal?.type === 'details' && currentBooking && <DetailsModal booking={currentBooking} quote={currentQuote} close={closeModal} openReview={() => openReview(currentBooking.id)} />}
      {modal?.type === 'reject' && currentBooking && <RejectModal booking={currentBooking} close={closeModal} confirm={confirmReject} error={actionError} />}
      {modal?.type === 'service' && <ServiceModal service={modal.service} close={closeModal} save={saveService} error={actionError} />}
    </div>
  )
}

export default ProviderDashboardPage
