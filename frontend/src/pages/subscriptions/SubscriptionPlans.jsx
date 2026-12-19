import { useCallback, useEffect, useState } from 'react'
import api from '../../api/axios'
import { useAuth } from '../../context/AuthContext'
import { useNavigate } from 'react-router-dom'

const authConfig = () => ({
  headers: { Authorization: `Bearer ${sessionStorage.getItem('accessToken')}` },
})

function loadRazorpayScript() {
  return new Promise((resolve) => {
    if (window.Razorpay) return resolve(true)
    const existing = document.querySelector('script[src="https://checkout.razorpay.com/v1/checkout.js"]')
    if (existing) {
      existing.addEventListener('load', () => resolve(true), { once: true })
      existing.addEventListener('error', () => resolve(false), { once: true })
      return
    }
    const script = document.createElement('script')
    script.src = 'https://checkout.razorpay.com/v1/checkout.js'
    script.async = true
    script.onload = () => resolve(true)
    script.onerror = () => resolve(false)
    document.body.appendChild(script)
  })
}

export default function SubscriptionPlans() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [plans, setPlans] = useState([])
  const [current, setCurrent] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(null)
  const [loading, setLoading] = useState(true)

  const loadData = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [plansResponse, subscriptionResponse] = await Promise.all([
        api.get('/subscriptions/plans/', authConfig()),
        api.get('/subscriptions/my/', authConfig()).catch(() => ({ data: null })),
      ])
      setPlans(Array.isArray(plansResponse.data) ? plansResponse.data : [])
      setCurrent(subscriptionResponse.data)
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load subscription plans.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { loadData() }, [loadData])

  const pay = async (plan) => {
    if (Number(plan.price) <= 0) return
    setError('')
    setBusy(plan.id)
    try {
      const { data: order } = await api.post(
        '/subscriptions/payments/create/',
        { plan_id: plan.id },
        authConfig()
      )
      const loaded = await loadRazorpayScript()
      if (!loaded) throw new Error('Unable to load Razorpay Checkout.')

      const checkout = new window.Razorpay({
        key: order.razorpay_key_id,
        amount: order.amount,
        currency: order.currency,
        name: 'DentLinkAI',
        description: `${plan.name} subscription`,
        order_id: order.razorpay_order_id,
        prefill: { name: user?.name || '', email: user?.email || '' },
        theme: { color: '#0f766e' },
        handler: async (response) => {
          try {
            await api.post('/subscriptions/payments/verify/', {
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            }, authConfig())
            await loadData()
            navigate(user?.role === 'LAB' ? '/lab/dashboard' : '/dentist/dashboard', { replace: true })
          } catch (err) {
            setError(err.response?.data?.message || 'Payment verification failed. Contact support if the amount was deducted.')
          } finally {
            setBusy(null)
          }
        },
        modal: { ondismiss: () => setBusy(null) },
      })
      checkout.on('payment.failed', (response) => {
        setError(response.error?.description || 'Payment failed. Please try again.')
        setBusy(null)
      })
      checkout.open()
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Unable to start payment.')
      setBusy(null)
    }
  }

  return (
    <main className="mx-auto max-w-6xl p-6">
      <div className="mb-7 flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wider text-teal-700">DentLinkAI Membership</p>
          <h1 className="mt-2 text-3xl font-bold text-slate-900">Choose your subscription</h1>
          <p className="mt-2 text-slate-600">Your subscription allowance is based on the number of orders.</p>
        </div>
        <button onClick={() => navigate(user?.role === 'LAB' ? '/lab/dashboard' : '/dentist/dashboard')} className="rounded-lg border px-4 py-2 text-sm font-semibold text-slate-700">
          Back to workspace
        </button>
      </div>

      {current && (
        <section className="mb-7 rounded-2xl border border-teal-200 bg-teal-50 p-5">
          <h2 className="font-bold text-teal-900">Current plan: {current.plan?.name}</h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-4">
            <div><p className="text-xs text-teal-700">Orders used</p><p className="text-xl font-bold">{current.orders_used} / {current.plan?.order_limit}</p></div>
            <div><p className="text-xs text-teal-700">Orders remaining</p><p className="text-xl font-bold">{current.orders_remaining}</p></div>
            <div><p className="text-xs text-teal-700">Valid until</p><p className="text-xl font-bold">{current.end_date || '—'}</p></div>
            <div><p className="text-xs text-teal-700">Status</p><p className="text-xl font-bold">{current.is_exhausted ? 'Limit reached' : 'Active'}</p></div>
          </div>
        </section>
      )}

      {error && <div className="mb-5 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>}
      {loading ? <p className="py-10 text-center text-slate-500">Loading plans...</p> : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {plans.map((plan) => {
            const isFree = Number(plan.price) === 0
            const isCurrent = current?.plan?.id === plan.id
            return (
              <section key={plan.id} className={`rounded-2xl border p-6 shadow-sm ${isCurrent ? 'border-teal-500 ring-2 ring-teal-100' : 'border-slate-200'}`}>
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-xl font-bold text-slate-900">{plan.name}</h2>
                  {isCurrent && <span className="rounded-full bg-teal-100 px-3 py-1 text-xs font-bold text-teal-800">Current plan</span>}
                </div>
                <p className="my-5 text-3xl font-extrabold text-teal-700">₹{Number(plan.price).toLocaleString('en-IN')}</p>
                <p className="text-sm text-slate-600">{plan.order_limit} orders included</p>
                <p className="mt-1 text-sm text-slate-600">{plan.duration_days} days validity</p>
                <button
                  disabled={isFree || isCurrent || busy !== null}
                  onClick={() => pay(plan)}
                  className="mt-6 w-full rounded-lg bg-teal-700 px-4 py-3 font-semibold text-white hover:bg-teal-800 disabled:cursor-not-allowed disabled:bg-slate-300"
                >
                  {isFree ? 'Free trial' : isCurrent ? 'Current plan' : busy === plan.id ? 'Opening checkout...' : 'Pay with Razorpay'}
                </button>
              </section>
            )
          })}
        </div>
      )}
      <p className="mt-6 text-xs text-slate-500">Subscription payments use Razorpay. Dentist–Lab invoice payments are handled separately between the Dentist and Lab.</p>
    </main>
  )
}
