import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../api/axios'

export default function SubscriptionSummary() {
  const [subscription, setSubscription] = useState(null)

  useEffect(() => {
    let active = true
    api.get('/subscriptions/my/', {
      headers: { Authorization: `Bearer ${sessionStorage.getItem('accessToken')}` },
    }).then(({ data }) => {
      if (active) setSubscription(data)
    }).catch(() => {
      if (active) setSubscription(null)
    })
    return () => { active = false }
  }, [])

  if (!subscription) {
    return (
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4">
        <div><p className="font-semibold text-amber-900">Subscription required</p><p className="text-sm text-amber-800">Choose a plan to continue using your workspace.</p></div>
        <Link to="/subscription" className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white">View plans</Link>
      </div>
    )
  }

  const used = Number(subscription.orders_used || 0)
  const remaining = Number(subscription.orders_remaining || 0)
  const limit = Number(subscription.plan?.order_limit || 0)
  const percent = limit ? Math.min(100, (used / limit) * 100) : 0

  return (
    <div className="mb-5 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Current subscription</p>
          <p className="mt-1 font-bold text-slate-900">{subscription.plan?.name || '—'} plan <span className="font-normal text-slate-500">· {used}/{limit} orders used</span></p>
          <p className="text-sm text-slate-600">{remaining} orders remaining · Valid until {subscription.end_date || '—'}</p>
        </div>
        <Link to="/subscription" className="rounded-lg border border-teal-700 px-4 py-2 text-sm font-semibold text-teal-700 hover:bg-teal-50">Manage plan</Link>
      </div>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-teal-600" style={{ width: `${percent}%` }} /></div>
    </div>
  )
}
