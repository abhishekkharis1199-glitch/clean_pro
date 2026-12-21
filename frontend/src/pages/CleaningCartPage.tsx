import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import CustomerHeader from '../layouts/CustomerHeader'
import { getStoredUser } from '../services/authApi'
import {
  deleteCleaningCartItem,
  fetchCleaningCart,
  fetchCustomerProfile,
  fetchCleaningQuotes,
  submitCleaningQuoteRequests,
  approveCleaningQuote,
  type CleaningQuote,
  updateCleaningCartItem,
  type CleaningCartItem,
  type CustomerAddress,
} from '../services/customerApi'

export default function CleaningCartPage({ checkout = false }: { checkout?: boolean }) {
  const navigate = useNavigate()
  const [items, setItems] = useState<CleaningCartItem[]>([])
  const [addresses, setAddresses] = useState<CustomerAddress[]>([])
  const [selectedAddressId, setSelectedAddressId] = useState('')
  const [loading, setLoading] = useState(true)
  const [notice, setNotice] = useState('')
  const [scheduledDate, setScheduledDate] = useState('')
  const [scheduledTime, setScheduledTime] = useState('09:00')
  const [customerNote, setCustomerNote] = useState('')
  const [quotes, setQuotes] = useState<CleaningQuote[]>([])
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    const user = getStoredUser()
    if (!user || user.role !== 'customer') {
      navigate('/login', { replace: true, state: { from: checkout ? '/checkout' : '/cart' } })
      return
    }
    Promise.all([
      fetchCleaningCart(),
      checkout ? fetchCustomerProfile() : Promise.resolve(null),
    ])
      .then(([cart, profile]) => {
        setItems(cart.items)
        const preferred = cart.items.find((item) => item.preferredStartAt)?.preferredStartAt
        if (preferred) {
          const date = new Date(preferred)
          setScheduledDate(`${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`)
          setScheduledTime(`${String(date.getHours()).padStart(2,'0')}:${String(date.getMinutes()).padStart(2,'0')}`)
        }
        if (checkout) fetchCleaningQuotes().then((data) => setQuotes(data.quotes)).catch(() => setQuotes([]))
        if (profile) {
          setAddresses(profile.addresses)
          setSelectedAddressId(profile.addresses.find((address) => address.isDefault)?.id || profile.addresses[0]?.id || '')
        }
      })
      .catch((error) => setNotice(error instanceof Error ? error.message : 'Unable to load cart'))
      .finally(() => setLoading(false))
  }, [checkout, navigate])

  const subtotal = items.reduce((total, item) => total + item.price * item.quantity, 0)

  function changeQuantity(item: CleaningCartItem, quantity: number) {
    if (quantity < 1) {
      removeItem(item)
      return
    }
    updateCleaningCartItem(item.id, quantity)
      .then((data) => setItems(data.items))
      .catch((error) => setNotice(error instanceof Error ? error.message : 'Unable to update cart'))
  }

  function removeItem(item: CleaningCartItem) {
    deleteCleaningCartItem(item.id)
      .then((data) => setItems(data.items))
      .catch((error) => setNotice(error instanceof Error ? error.message : 'Unable to remove cart item'))
  }

  return (
    <main className="cleaning-cart-page">
      <CustomerHeader />
      <div className="cleaning-cart-wrap">
        <header className="cleaning-cart-heading">
          <span>{checkout ? 'CHECKOUT' : 'YOUR CART'}</span>
          <h1>{checkout ? 'Review your booking' : 'Cleaning cart'}</h1>
        </header>
        {loading ? (
          <div className="cleaning-cart-loading">Loading {checkout ? 'checkout' : 'cart'}…</div>
        ) : items.length === 0 ? (
          <div className="cleaning-cart-empty">
            <strong>Your cart is empty</strong>
            <p>Add a cleaning package before continuing to checkout.</p>
            <Link to="/customer/services/cleaning">Browse cleaning services</Link>
          </div>
        ) : (
          <div className="cleaning-cart-layout">
            <section className="cleaning-cart-items" aria-label="Cart items">
              {items.map((item) => (
                <article className="cleaning-cart-item" key={item.id}>
                  <img src={item.package.image} alt={item.package.name} />
                  <div className="cleaning-cart-item-copy">
                    <span>{item.package.categoryName}</span>
                    <h2>{item.package.name}</h2>
                    <p>{item.propertySize} · {item.durationMinutes ? `${Math.round(item.durationMinutes / 60 * 10) / 10} hrs` : 'Duration varies'}</p>
                    <strong>₹{item.price.toLocaleString('en-IN')}</strong>
                  </div>
                  <div className="cleaning-cart-item-actions">
                    <div className="cleaning-cart-quantity" aria-label="Quantity">
                      <button type="button" aria-label="Decrease quantity" onClick={() => changeQuantity(item, item.quantity - 1)} disabled={item.quantity <= 1}>−</button>
                      <span>{item.quantity}</span>
                      <button type="button" aria-label="Increase quantity" onClick={() => changeQuantity(item, item.quantity + 1)} disabled={item.quantity >= 10}>+</button>
                    </div>
                    <button type="button" className="cleaning-cart-remove" onClick={() => removeItem(item)}>Remove</button>
                  </div>
                </article>
              ))}
            </section>

            <aside className="cleaning-cart-summary">
              {checkout && (
                <div className="cleaning-checkout-address">
                  <h2>Service address</h2>
                  {addresses.length === 0 ? (
                    <p>No address saved. <Link to="/customer/dashboard">Add an address</Link></p>
                  ) : addresses.map((address) => (
                    <label key={address.id}>
                      <input
                        type="radio"
                        name="checkout-address"
                        checked={selectedAddressId === address.id}
                        onChange={() => setSelectedAddressId(address.id)}
                      />
                      <span><strong>{address.label}</strong>{address.addressLine}, {address.city}</span>
                    </label>
                  ))}
                </div>
              )}
              {checkout && (
                <div className="cleaning-checkout-address">
                  <h2>Preferred schedule</h2>
                  <label>
                    <span>Preferred date</span>
                    <input type="date" value={scheduledDate} min={new Date().toISOString().slice(0, 10)} onChange={(event) => setScheduledDate(event.target.value)} />
                  </label>
                  <label>
                    <span>Preferred time</span>
                    <input type="time" value={scheduledTime} onChange={(event) => setScheduledTime(event.target.value)} />
                  </label>
                  <label>
                    <span>Requirements / additional details</span>
                    <textarea value={customerNote} onChange={(event) => setCustomerNote(event.target.value)} placeholder="Mention rooms, stains, pets or site access" />
                  </label>
                </div>
              )}
              <div className="cleaning-cart-totals">
                <h2>Price details</h2>
                {checkout ? (
                  <div className="cleaning-cart-grand-total"><span>Payment</span><strong>Not required now</strong></div>
                ) : (
                  <>
                    <div><span>Estimated item total</span><strong>₹{subtotal.toLocaleString('en-IN')}</strong></div>
                    <div className="cleaning-cart-grand-total"><span>Final amount</span><strong>After provider quote</strong></div>
                  </>
                )}
              </div>
              {checkout ? (
                <button type="button" className="cleaning-cart-primary" disabled={!selectedAddressId || !scheduledDate || submitting} onClick={() => {
                  if (!scheduledDate) {
                    setNotice('Select your preferred date')
                    return
                  }
                  setSubmitting(true)
                  const scheduledStart = new Date(`${scheduledDate}T${scheduledTime}:00`).toISOString()
                  submitCleaningQuoteRequests({ addressId: selectedAddressId, scheduledStart, customerNote })
                    .then((data) => {
                      setNotice(data.message)
                      setItems([])
                      fetchCleaningQuotes().then((quotesData) => setQuotes(quotesData.quotes)).catch(() => {})
                    })
                    .catch((error) => setNotice(error instanceof Error ? error.message : 'Unable to send quote requests'))
                    .finally(() => setSubmitting(false))
                }}>
                  {submitting ? 'Sending request…' : 'Send request for quote'}
                </button>
              ) : (
                <Link className="cleaning-cart-primary" to="/checkout">Proceed to checkout</Link>
              )}
              {!checkout && <Link className="cleaning-cart-secondary" to="/customer/services/cleaning">Add more services</Link>}
            </aside>
          </div>
        )}
        {checkout && quotes.length > 0 && (
          <section className="cleaning-cart-items" aria-label="Provider quotes" style={{ marginTop: 24 }}>
            <h2>Provider quotes</h2>
            {quotes.map((quote) => (
              <article className="cleaning-cart-item" key={quote.id}>
                <div className="cleaning-cart-item-copy">
                  <span>{quote.status === 'pending' ? 'AWAITING QUOTE' : quote.status.toUpperCase()}</span>
                  <h2>{quote.providerName}</h2>
                  <p>{quote.bookingNumber} · {quote.propertySize}</p>
                  {quote.status === 'quoted' ? (
                    <>
                      <strong>₹{quote.quotedAmount?.toLocaleString('en-IN')}</strong>
                      {quote.quoteNote && <p>{quote.quoteNote}</p>}
                      <button type="button" className="cleaning-cart-primary" onClick={() => approveCleaningQuote(quote.id).then((data) => {
                        setNotice(data.message)
                        fetchCleaningQuotes().then((data) => setQuotes(data.quotes)).catch(() => {})
                      }).catch((error) => setNotice(error instanceof Error ? error.message : 'Unable to approve quote'))}>Approve quote</button>
                    </>
                  ) : (
                    <p>{quote.status === 'approved' ? 'Quote approved and booking confirmed.' : 'The provider will send a quote after reviewing your requirements.'}</p>
                  )}
                </div>
              </article>
            ))}
          </section>
        )}
        {notice && <div className="cleaning-cart-toast" role="status">{notice}</div>}
      </div>
    </main>
  )
}
