import { useEffect, useState, type FormEvent } from 'react'
import {
  createCustomerAddress,
  createCustomerPaymentMethod,
  deleteCustomerAddress,
  deleteCustomerPaymentMethod,
  fetchCustomerProfile,
  setDefaultCustomerPaymentMethod,
  updateCustomerAddress,
  updateCustomerProfile,
  type CustomerAddress,
  type CustomerPaymentMethod,
  type CustomerProfile,
} from '../services/customerApi'

type Props = {
  open: boolean
  target: 'profile' | 'addresses' | 'payments' | 'settings'
  onClose: () => void
}

export default function CustomerAccountDrawer({ open, target, onClose }: Props) {
  const [profile, setProfile] = useState<CustomerProfile | null>(null)
  const [addresses, setAddresses] = useState<CustomerAddress[]>([])
  const [payments, setPayments] = useState<CustomerPaymentMethod[]>([])
  const [editing, setEditing] = useState(false)
  const [addressForm, setAddressForm] = useState(false)
  const [editingAddress, setEditingAddress] = useState<CustomerAddress | null>(null)
  const [addressDraft, setAddressDraft] = useState({ label: '', addressLine: '', addressLineTwo: '', city: '', state: '', postalCode: '', isDefault: false })
  const [paymentForm, setPaymentForm] = useState(false)
  const [paymentDraft, setPaymentDraft] = useState({ cardBrand: 'Visa', cardholderName: '', lastFour: '', expiryMonth: '12', expiryYear: '2029', isDefault: false })
  const [notice, setNotice] = useState('')

  async function load() {
    const data = await fetchCustomerProfile()
    setProfile(data.profile)
    setAddresses(data.addresses)
    setPayments(data.paymentMethods)
  }

  useEffect(() => {
    if (open) load().catch((error) => setNotice(error instanceof Error ? error.message : 'Unable to load account details'))
  }, [open])

  useEffect(() => {
    if (!open) return
    const frame = window.requestAnimationFrame(() => {
      document.getElementById(`drawer-${target}`)?.scrollIntoView({ block: 'start', behavior: 'smooth' })
    })
    return () => window.cancelAnimationFrame(frame)
  }, [open, target])

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!profile) return
    const form = new FormData(event.currentTarget)
    const name = String(form.get('name') || '').trim().split(/\s+/)
    try {
      const data = await updateCustomerProfile({
        firstName: name.shift() || 'Customer',
        lastName: name.join(' ') || 'User',
        email: String(form.get('email') || ''),
        phone: String(form.get('phone') || ''),
      })
      setProfile(data.profile)
      setEditing(false)
      setNotice('Profile updated')
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Unable to update profile')
    }
  }

  function openAddress(address?: CustomerAddress) {
    setEditingAddress(address || null)
    setAddressDraft(address
      ? { label: address.label, addressLine: address.addressLine, addressLineTwo: address.addressLineTwo || '', city: address.city, state: address.state || '', postalCode: address.postalCode || '', isDefault: address.isDefault }
      : { label: '', addressLine: '', addressLineTwo: '', city: '', state: '', postalCode: '', isDefault: false })
    setAddressForm(true)
  }

  async function saveAddress(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    try {
      const payload = {
        label: addressDraft.label,
        addressLine: addressDraft.addressLine,
        addressLineTwo: addressDraft.addressLineTwo || null,
        city: addressDraft.city,
        state: addressDraft.state || null,
        postalCode: addressDraft.postalCode || null,
        country: 'India',
        isDefault: addressDraft.isDefault || addresses.length === 0,
      }
      if (editingAddress) {
        const data = await updateCustomerAddress({ ...payload, id: editingAddress.id })
        setAddresses((current) => current.map((item) => item.id === editingAddress.id ? data.address : payload.isDefault ? { ...item, isDefault: false } : item))
      } else {
        const data = await createCustomerAddress(payload)
        setAddresses((current) => [data.address, ...current.map((item) => payload.isDefault ? { ...item, isDefault: false } : item)])
      }
      setAddressForm(false)
      setNotice('Address saved')
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Unable to save address')
    }
  }

  async function savePayment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    try {
      const data = await createCustomerPaymentMethod({
        cardBrand: paymentDraft.cardBrand,
        cardholderName: paymentDraft.cardholderName,
        lastFour: paymentDraft.lastFour,
        expiryMonth: Number(paymentDraft.expiryMonth),
        expiryYear: Number(paymentDraft.expiryYear),
        isDefault: paymentDraft.isDefault || payments.length === 0,
      })
      setPayments((current) => [data.paymentMethod, ...current.map((item) => data.paymentMethod.isDefault ? { ...item, isDefault: false } : item)])
      setPaymentForm(false)
      setPaymentDraft({ cardBrand: 'Visa', cardholderName: profile ? `${profile.firstName} ${profile.lastName}` : '', lastFour: '', expiryMonth: '12', expiryYear: '2029', isDefault: false })
      setNotice('Payment method saved')
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Unable to save payment method')
    }
  }

  if (!open) return null

  const fullName = profile ? `${profile.firstName} ${profile.lastName}`.trim() : 'Customer'

  return (
    <div className="ch-profile-layer">
      <button className="ch-profile-backdrop" type="button" aria-label="Close account panel" onClick={onClose} />
      <aside className="ch-profile-drawer" role="dialog" aria-modal="true" aria-labelledby="customer-account-title">
        <div className="ch-drawer-heading">
          <div><span className="ch-eyebrow">YOUR ACCOUNT</span><h2 id="customer-account-title">Profile & settings</h2></div>
          <button className="ch-icon-button" type="button" aria-label="Close account panel" onClick={onClose}>×</button>
        </div>
        <div className="ch-drawer-scroll">
          {notice && <p className="ch-account-notice" role="status">{notice}</p>}
          <section className="ch-drawer-section" id="drawer-profile">
            <div className="ch-drawer-section-heading"><h3>Personal details</h3><button className="ch-add-button" type="button" onClick={() => setEditing((value) => !value)}>{editing ? 'Cancel' : 'Edit'}</button></div>
            {editing && profile ? (
              <form className="ch-address-form" onSubmit={saveProfile}>
                <label>Full name<input name="name" required defaultValue={fullName} /></label>
                <label>Email<input name="email" required type="email" defaultValue={profile.email} /></label>
                <label>Phone<input name="phone" required defaultValue={profile.phone || ''} /></label>
                <button className="ch-button ch-button-primary" type="submit">Save changes</button>
              </form>
            ) : (
              <dl className="ch-profile-fields">
                <div><dt>Full name</dt><dd>{fullName}</dd></div>
                <div><dt>Email</dt><dd>{profile?.email || 'Loading...'}</dd></div>
                <div><dt>Phone</dt><dd>{profile?.phone || 'Not provided'}</dd></div>
              </dl>
            )}
          </section>

          <section className="ch-drawer-section" id="drawer-addresses">
            <div className="ch-drawer-section-heading"><h3>Saved addresses</h3><button className="ch-add-button" type="button" onClick={() => openAddress()}>+ Add</button></div>
            <div className="ch-address-list">
              {addresses.map((address) => (
                <article className="ch-address-card" key={address.id}>
                  <span className="ch-address-icon">⌖</span>
                  <div className="ch-address-copy">
                    <div><strong>{address.label}</strong>{address.isDefault && <span className="ch-default-badge">Default</span>}</div>
                    <p>{address.addressLine}{address.addressLineTwo ? `, ${address.addressLineTwo}` : ''}<br />{address.city}{address.state ? `, ${address.state}` : ''}{address.postalCode ? ` ${address.postalCode}` : ''}</p>
                  </div>
                  <div className="ch-address-actions">
                    <button type="button" aria-label={`Edit ${address.label}`} onClick={() => openAddress(address)}>Edit</button>
                    <button type="button" aria-label={`Delete ${address.label}`} onClick={async () => {
                      await deleteCustomerAddress(address.id)
                      setAddresses((current) => current.filter((item) => item.id !== address.id))
                      setNotice('Address removed')
                    }}>Delete</button>
                  </div>
                </article>
              ))}
            </div>
            {addressForm && (
              <form className="ch-address-form" onSubmit={saveAddress}>
                <label>Label<input required value={addressDraft.label} onChange={(event) => setAddressDraft({ ...addressDraft, label: event.target.value })} /></label>
                <label>Address<input required value={addressDraft.addressLine} onChange={(event) => setAddressDraft({ ...addressDraft, addressLine: event.target.value })} /></label>
                <label>Address line 2<input value={addressDraft.addressLineTwo} onChange={(event) => setAddressDraft({ ...addressDraft, addressLineTwo: event.target.value })} /></label>
                <label>City<input required value={addressDraft.city} onChange={(event) => setAddressDraft({ ...addressDraft, city: event.target.value })} /></label>
                <label>State<input value={addressDraft.state} onChange={(event) => setAddressDraft({ ...addressDraft, state: event.target.value })} /></label>
                <label>Postal code<input value={addressDraft.postalCode} onChange={(event) => setAddressDraft({ ...addressDraft, postalCode: event.target.value })} /></label>
                <label className="ch-checkbox-label"><input type="checkbox" checked={addressDraft.isDefault} onChange={(event) => setAddressDraft({ ...addressDraft, isDefault: event.target.checked })} /> Set as default</label>
                <button className="ch-button ch-button-primary" type="submit">Save address</button>
              </form>
            )}
          </section>

          <section className="ch-drawer-section" id="drawer-payments">
            <div className="ch-drawer-section-heading"><h3>Payment methods</h3><button className="ch-add-button" type="button" onClick={() => {
              setPaymentDraft((draft) => ({ ...draft, cardholderName: profile ? `${profile.firstName} ${profile.lastName}` : '' }))
              setPaymentForm(true)
            }}>+ Add</button></div>
            {payments.map((payment) => (
              <div className="ch-payment-method" key={payment.id}>
                <span className="ch-payment-card-mark">{payment.cardBrand.toUpperCase()}</span>
                <span><strong>{payment.cardBrand} ending in {payment.lastFour}</strong><small>{payment.cardholderName} · {String(payment.expiryMonth).padStart(2, '0')}/{payment.expiryYear}{payment.isDefault ? ' · Default' : ''}</small></span>
                {!payment.isDefault && <button type="button" onClick={async () => {
                  await setDefaultCustomerPaymentMethod(payment.id)
                  setPayments((current) => current.map((item) => ({ ...item, isDefault: item.id === payment.id })))
                }}>Set default</button>}
                <button type="button" onClick={async () => {
                  await deleteCustomerPaymentMethod(payment.id)
                  setPayments((current) => current.filter((item) => item.id !== payment.id))
                }}>Delete</button>
              </div>
            ))}
            {paymentForm && (
              <form className="ch-address-form" onSubmit={savePayment}>
                <label>Card type<select value={paymentDraft.cardBrand} onChange={(event) => setPaymentDraft({ ...paymentDraft, cardBrand: event.target.value })}><option>Visa</option><option>Mastercard</option><option>RuPay</option><option>Amex</option></select></label>
                <label>Name on card<input required value={paymentDraft.cardholderName} onChange={(event) => setPaymentDraft({ ...paymentDraft, cardholderName: event.target.value })} /></label>
                <label>Last 4 digits<input required pattern="[0-9]{4}" maxLength={4} value={paymentDraft.lastFour} onChange={(event) => setPaymentDraft({ ...paymentDraft, lastFour: event.target.value.replace(/\D/g, '').slice(0, 4) })} /></label>
                <label>Expiry month<input required type="number" min="1" max="12" value={paymentDraft.expiryMonth} onChange={(event) => setPaymentDraft({ ...paymentDraft, expiryMonth: event.target.value })} /></label>
                <label>Expiry year<input required type="number" min="2026" max="2100" value={paymentDraft.expiryYear} onChange={(event) => setPaymentDraft({ ...paymentDraft, expiryYear: event.target.value })} /></label>
                <label className="ch-checkbox-label"><input type="checkbox" checked={paymentDraft.isDefault} onChange={(event) => setPaymentDraft({ ...paymentDraft, isDefault: event.target.checked })} /> Set as default</label>
                <button className="ch-button ch-button-primary" type="submit">Save payment method</button>
              </form>
            )}
          </section>

          <section className="ch-drawer-section" id="drawer-settings"><h3>Notification preferences</h3><p className="ch-security-copy">Booking and account notifications are managed for this account.</p></section>
        </div>
      </aside>
    </div>
  )
}
