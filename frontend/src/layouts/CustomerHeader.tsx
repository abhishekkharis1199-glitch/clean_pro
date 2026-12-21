import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { clearSession, getStoredUser } from '../services/authApi'
import CustomerAccountDrawer from './CustomerAccountDrawer'
import { fetchCleaningCart } from '../services/customerApi'

type HeaderNotification = { id: string; title: string; message: string; isRead: boolean }

export default function CustomerHeader({ notifications = [], onMarkAllRead }: {
  notifications?: HeaderNotification[]
  onMarkAllRead?: () => void
}) {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false)
  const [isProfileOpen, setIsProfileOpen] = useState(false)
  const [notificationsRead, setNotificationsRead] = useState(notifications.every((notification) => notification.isRead))
  const [accountDrawerOpen, setAccountDrawerOpen] = useState(false)
  const [accountTarget, setAccountTarget] = useState<'profile' | 'addresses' | 'payments' | 'settings'>('profile')
  const [cartCount, setCartCount] = useState(0)
  const storedUser = getStoredUser()
  const customerName = `${storedUser?.firstName || ''} ${storedUser?.lastName || ''}`.trim() || 'Customer'

  function handleLogout() {
    clearSession()
    setIsNotificationsOpen(false)
    setIsProfileOpen(false)
    navigate('/login')
  }

  useEffect(() => {
    setAccountDrawerOpen(false)
  }, [pathname])

  useEffect(() => {
    setNotificationsRead(notifications.every((notification) => notification.isRead))
  }, [notifications])

  useEffect(() => {
    if (storedUser?.role !== 'customer') {
      setCartCount(0)
      return
    }
    fetchCleaningCart()
      .then((data) => setCartCount(data.items.reduce((total, item) => total + item.quantity, 0)))
      .catch(() => setCartCount(0))
  }, [pathname, storedUser?.role])

  useEffect(() => {
    const handleCartUpdate = (event: Event) => {
      const items = (event as CustomEvent<{ quantity: number }[]>).detail || []
      setCartCount(items.reduce((total, item) => total + item.quantity, 0))
    }
    window.addEventListener('cleanpro-cart-updated', handleCartUpdate)
    return () => window.removeEventListener('cleanpro-cart-updated', handleCartUpdate)
  }, [])

  function openAccount(target: 'profile' | 'addresses' | 'payments' | 'settings') {
    setIsProfileOpen(false)
    setAccountTarget(target)
    setAccountDrawerOpen(true)
  }

  return (
    <header className="customer-dashboard-header">
      <Link className="customer-dashboard-brand" to="/customer/home" aria-label="CleanHome customer home">
        <svg viewBox="0 0 32 32" aria-hidden="true">
          <path d="M3 15 16 4l13 11M7 13v14h18V13M13 27v-9h6v9M11 14l5-4 5 4" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" />
        </svg>
        <span>CleanHome</span>
      </Link>

      <nav className="customer-dashboard-nav" aria-label="Customer navigation">
        <Link className={pathname === '/customer/dashboard' ? 'is-active' : ''} to="/customer/dashboard">Dashboard</Link>
        <Link to="/customer/dashboard#upcoming-bookings">Bookings</Link>
        <Link to="/customer/dashboard#saved-providers">Saved Providers</Link>
        <a href="mailto:support@cleanhome.example">Support</a>
      </nav>

      <div className="customer-dashboard-actions">
        <Link
          className="customer-header-cart"
          to="/cart"
          aria-label={`Cart with ${cartCount} items`}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M3 4h2l2.4 11.2a2 2 0 0 0 2 1.6h7.8a2 2 0 0 0 2-1.6L21 8H6m5 12h.01M18 20h.01" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
          </svg>
          {cartCount > 0 && <span>{cartCount}</span>}
        </Link>
        <div className="customer-header-notifications">
          <button
            type="button"
            aria-label={notificationsRead ? 'Notifications' : `Notifications, ${notifications.filter((notification) => !notification.isRead).length} unread`}
            aria-expanded={isNotificationsOpen}
            onClick={() => {
              setIsProfileOpen(false)
              setIsNotificationsOpen((open) => !open)
            }}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9m-8 12h4" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" />
            </svg>
            {!notificationsRead && <span>{notifications.filter((notification) => !notification.isRead).length}</span>}
          </button>
          {isNotificationsOpen && (
            <div className="customer-notifications-popover">
              <div>
                <strong>Notifications</strong>
                <button type="button" onClick={() => {
                  setNotificationsRead(true)
                  onMarkAllRead?.()
                }}>Mark all read</button>
              </div>
              {notifications.length === 0 ? (
                <article><strong>No notifications</strong><p>You’re all caught up.</p></article>
              ) : notifications.map((notification) => (
                <article key={notification.id}><strong>{notification.title}</strong><p>{notification.message}</p></article>
              ))}
            </div>
          )}
        </div>

        <div className="customer-header-profile">
          <button
            type="button"
            aria-expanded={isProfileOpen}
            onClick={() => {
              setIsNotificationsOpen(false)
              setIsProfileOpen((open) => !open)
            }}
          >
            <span className="customer-header-avatar">{customerName.charAt(0).toUpperCase()}</span>
            <span>{storedUser?.firstName || 'Customer'}</span>
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <path d="m4 6 4 4 4-4" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
            </svg>
          </button>
          {isProfileOpen && (
            <div className="customer-profile-popover">
              <div>
                <span className="customer-header-avatar">{customerName.charAt(0).toUpperCase()}</span>
                <span><strong>{customerName}</strong><small>Premium Member</small></span>
              </div>
              <button type="button" onClick={() => openAccount('profile')}>My Profile</button>
              <button type="button" onClick={() => openAccount('addresses')}>Addresses</button>
              <button type="button" onClick={() => openAccount('payments')}>Payments</button>
              <button type="button" onClick={() => openAccount('settings')}>Settings</button>
              <button type="button" onClick={handleLogout}>Logout</button>
            </div>
          )}
        </div>
      </div>
      <CustomerAccountDrawer open={accountDrawerOpen} target={accountTarget} onClose={() => setAccountDrawerOpen(false)} />
    </header>
  )
}
