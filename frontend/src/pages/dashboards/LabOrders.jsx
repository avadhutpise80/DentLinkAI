import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ClipboardList,
  RefreshCw,
  Search,
  CalendarDays,
  AlertCircle,
  Eye,
  X,
  CheckCircle,
  XCircle,
  Play,
  PackageCheck,
  Truck
} from 'lucide-react'
import { getLabOrders, updateLabOrderStatus } from '../../api/labApi'
import api from '../../api/axios'

const statusStyles = {
  PENDING: 'bg-amber-100 text-amber-700',
  ACCEPTED: 'bg-blue-100 text-blue-700',
  IN_PROGRESS: 'bg-purple-100 text-purple-700',
  READY: 'bg-cyan-100 text-cyan-700',
  DELIVERED: 'bg-green-100 text-green-700',
  CANCELLED: 'bg-red-100 text-red-700'
}

const statusLabels = {
  PENDING: 'Pending',
  ACCEPTED: 'Accepted',
  IN_PROGRESS: 'In Progress',
  READY: 'Ready for Delivery',
  DELIVERED: 'Delivered',
  CANCELLED: 'Cancelled'
}

const todayString = () => {
  const date = new Date()
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000)
  return local.toISOString().slice(0, 10)
}

const getErrorMessage = (err) => {
  const data = err.response?.data
  if (typeof data?.message === 'string') return data.message
  if (typeof data?.detail === 'string') return data.detail
  if (data && typeof data === 'object') {
    return Object.entries(data).map(([key, value]) =>
      `${key}: ${Array.isArray(value) ? value.join(', ') : String(value)}`
    ).join(' | ')
  }
  return err.message || 'Something went wrong. Please try again.'
}

const money = (value) => Number(value || 0).toLocaleString('en-IN', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2
})

const display = (value, fallback = '—') => {
  if (value === null || value === undefined || value === '') return fallback
  if (typeof value === 'object') return value.name || value.email || `#${value.id}` || fallback
  return value
}

function LabOrders() {
  const navigate = useNavigate()
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [search, setSearch] = useState('')
  const [selectedOrder, setSelectedOrder] = useState(null)
  const [actionOrder, setActionOrder] = useState(null)
  const [actionType, setActionType] = useState('')
  const [expectedDelivery, setExpectedDelivery] = useState('')
  const [cancellationReason, setCancellationReason] = useState('')

  const fetchOrders = async () => {
    setLoading(true)
    setError('')
    try {
      const data = await getLabOrders()
      setOrders(Array.isArray(data) ? data : (data.results || []))
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchOrders()
  }, [])

  const filteredOrders = useMemo(() => {
    const query = search.trim().toLowerCase()
    if (!query) return orders
    return orders.filter((order) => [
      order.id,
      order.patient_name,
      order.dentist_name,
      order.dentist_email,
      order.status
    ].join(' ').toLowerCase().includes(query))
  }, [orders, search])

  const openAction = (order, type) => {
    setError('')
    setSuccess('')
    setActionOrder(order)
    setActionType(type)
    setExpectedDelivery('')
    setCancellationReason('')
  }

  const closeAction = () => {
    if (busy) return
    setActionOrder(null)
    setActionType('')
  }

  const submitAction = async (event) => {
    event.preventDefault()
    if (!actionOrder || busy) return
    setError('')

    let payload = {}
    if (actionType === 'accept') {
      if (!expectedDelivery) {
        setError('Please select an expected delivery date.')
        return
      }
      if (expectedDelivery < todayString()) {
        setError('Expected delivery date cannot be in the past.')
        return
      }
      payload = { status: 'ACCEPTED', expected_delivery: expectedDelivery }
    } else if (actionType === 'cancel') {
      if (!cancellationReason.trim()) {
        setError('Please enter a reason for rejecting this order.')
        return
      }
      payload = {
        status: 'CANCELLED',
        cancellation_reason: cancellationReason.trim()
      }
    } else {
      const nextStatus = {
        start: 'IN_PROGRESS',
        ready: 'READY',
        deliver: 'DELIVERED'
      }[actionType]
      if (!nextStatus) return
      payload = { status: nextStatus }
    }

    try {
      setBusy(true)
      await updateLabOrderStatus(actionOrder.id, payload)
      const completedMessage = {
        accept: 'Order accepted successfully.',
        cancel: 'Order rejected successfully.',
        start: 'Order marked In Progress.',
        ready: 'Order marked Ready for Delivery.',
        deliver: 'Order marked Delivered.'
      }[actionType]
      setSuccess(completedMessage)
      setActionOrder(null)
      setActionType('')
      setSelectedOrder(null)
      await fetchOrders()

      if (actionType === 'accept') {
        const subscriptionResponse = await api.get('/subscriptions/my/', {
          headers: { Authorization: `Bearer ${sessionStorage.getItem('accessToken')}` },
        })
        if (Number(subscriptionResponse.data.orders_remaining) <= 0) {
          navigate('/subscription')
        }
      }
    } catch (err) {
      if (['SUBSCRIPTION_REQUIRED', 'SUBSCRIPTION_QUOTA_EXHAUSTED'].includes(err.response?.data?.code)) {
        navigate('/subscription')
        return
      }
      setError(getErrorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  const actionButton = (order) => {
    if (order.status === 'PENDING') {
      return (
        <div className="flex flex-wrap gap-2">
          <button onClick={() => openAction(order, 'accept')} className="inline-flex items-center gap-1 rounded-lg bg-green-600 px-3 py-2 text-xs font-semibold text-white hover:bg-green-700">
            <CheckCircle size={15} /> Accept
          </button>
          <button onClick={() => openAction(order, 'cancel')} className="inline-flex items-center gap-1 rounded-lg bg-red-600 px-3 py-2 text-xs font-semibold text-white hover:bg-red-700">
            <XCircle size={15} /> Reject
          </button>
        </div>
      )
    }
    if (order.status === 'ACCEPTED') {
      return <button onClick={() => openAction(order, 'start')} className="inline-flex items-center gap-1 rounded-lg bg-purple-600 px-3 py-2 text-xs font-semibold text-white hover:bg-purple-700"><Play size={14} /> Start Processing</button>
    }
    if (order.status === 'IN_PROGRESS') {
      return <button onClick={() => openAction(order, 'ready')} className="inline-flex items-center gap-1 rounded-lg bg-cyan-700 px-3 py-2 text-xs font-semibold text-white hover:bg-cyan-800"><PackageCheck size={14} /> Mark Ready</button>
    }
    if (order.status === 'READY') {
      return <button onClick={() => openAction(order, 'deliver')} className="inline-flex items-center gap-1 rounded-lg bg-green-700 px-3 py-2 text-xs font-semibold text-white hover:bg-green-800"><Truck size={14} /> Mark Delivered</button>
    }
    return <span className="text-xs text-slate-400">No actions available</span>
  }

  return (
    <div className="space-y-7">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#102a43] sm:text-3xl">Orders Management</h1>
          <p className="mt-2 text-sm text-slate-500">Review dentist orders, accept or reject requests, and manage production through delivery.</p>
        </div>
        <button onClick={fetchOrders} disabled={loading || busy} className="flex items-center gap-2 rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60">
          <RefreshCw size={17} className={loading ? 'animate-spin' : ''} /> Refresh
        </button>
      </div>

      <div className="flex w-full items-center gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm sm:w-64">
        <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-100 text-blue-600"><ClipboardList size={23} /></div>
        <div><p className="text-sm text-slate-500">Total Orders</p><p className="text-2xl font-bold text-[#102a43]">{loading ? '—' : orders.length}</p></div>
      </div>

      <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
        <Search size={19} className="text-slate-400" />
        <input type="text" placeholder="Search by order, patient, dentist or status..." value={search} onChange={(e) => setSearch(e.target.value)} className="w-full bg-transparent text-sm outline-none placeholder:text-slate-400" />
      </div>

      {error && <div className="flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700"><AlertCircle size={19} className="mt-0.5 shrink-0" /> <span>{error}</span></div>}
      {success && <div className="flex items-center justify-between rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-700"><span>{success}</span><button onClick={() => setSuccess('')}><X size={17} /></button></div>}

      {loading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-12 text-center text-slate-500">Loading orders...</div>
      ) : filteredOrders.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white px-5 py-16 text-center shadow-sm">
          <ClipboardList size={42} className="mx-auto mb-4 text-slate-400" />
          <h3 className="text-lg font-bold text-[#102a43]">{orders.length === 0 ? 'No orders received yet' : 'No matching orders found'}</h3>
          <p className="mt-2 text-sm text-slate-500">{orders.length === 0 ? 'New orders from dentists will appear here.' : 'Try another search term.'}</p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1100px] text-left">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-4">Order ID</th><th className="px-5 py-4">Patient</th><th className="px-5 py-4">Dentist</th><th className="px-5 py-4">Status</th><th className="px-5 py-4">Amount</th><th className="px-5 py-4">Expected Delivery</th><th className="px-5 py-4">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredOrders.map((order) => (
                  <tr key={order.id} className="hover:bg-slate-50">
                    <td className="px-5 py-4"><button onClick={() => setSelectedOrder(order)} className="font-semibold text-teal-700 underline-offset-2 hover:underline">#{order.id}</button></td>
                    <td className="px-5 py-4 font-medium text-slate-800">{display(order.patient_name, `Patient #${order.patient}`)}</td>
                    <td className="px-5 py-4 text-slate-600">{display(order.dentist_name)}<div className="text-xs text-slate-400">{order.dentist_email || ''}</div></td>
                    <td className="px-5 py-4"><span className={`rounded-full px-3 py-1.5 text-xs font-bold ${statusStyles[order.status] || 'bg-slate-100 text-slate-600'}`}>{statusLabels[order.status] || order.status}</span></td>
                    <td className="px-5 py-4 font-semibold text-slate-800">₹{money(order.total_amount)}</td>
                    <td className="px-5 py-4 text-slate-600"><span className="flex items-center gap-2"><CalendarDays size={16} className="text-slate-400" />{order.expected_delivery || 'Not scheduled'}</span></td>
                    <td className="px-5 py-4"><div className="flex min-w-[250px] flex-wrap items-center gap-2"><button onClick={() => setSelectedOrder(order)} className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"><Eye size={14} /> View</button>{actionButton(order)}</div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="border-t border-slate-100 px-6 py-4 text-xs text-slate-500">Showing {filteredOrders.length} of {orders.length} orders</div>
        </div>
      )}

      {selectedOrder && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/50 p-4" onMouseDown={(e) => { if (e.target === e.currentTarget) setSelectedOrder(null) }}>
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b p-5"><div><h2 className="text-lg font-bold text-slate-800">Order #{selectedOrder.id}</h2><p className="text-sm text-slate-500">Order details and production information</p></div><button onClick={() => setSelectedOrder(null)} className="text-slate-500 hover:text-slate-800"><X size={21} /></button></div>
            <div className="space-y-5 p-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div><p className="text-xs text-slate-500">Patient</p><p className="font-semibold text-slate-800">{display(selectedOrder.patient_name, `Patient #${selectedOrder.patient}`)}</p></div>
                <div><p className="text-xs text-slate-500">Dentist</p><p className="font-semibold text-slate-800">{display(selectedOrder.dentist_name)}</p><p className="text-xs text-slate-500">{selectedOrder.dentist_email}</p></div>
                <div><p className="text-xs text-slate-500">Status</p><span className={`mt-1 inline-flex rounded-full px-3 py-1 text-xs font-bold ${statusStyles[selectedOrder.status]}`}>{statusLabels[selectedOrder.status] || selectedOrder.status}</span></div>
                <div><p className="text-xs text-slate-500">Expected delivery</p><p className="font-semibold text-slate-800">{selectedOrder.expected_delivery || 'Not scheduled'}</p></div>
                <div><p className="text-xs text-slate-500">Order created</p><p className="font-semibold text-slate-800">{selectedOrder.created_at ? new Date(selectedOrder.created_at).toLocaleString('en-IN') : '—'}</p></div>
                <div><p className="text-xs text-slate-500">Total amount</p><p className="font-semibold text-slate-800">₹{money(selectedOrder.total_amount)}</p></div>
              </div>
              <div className="border-t pt-4">
                <h3 className="mb-3 font-semibold text-slate-800">Teeth and materials</h3>
                <div className="overflow-x-auto rounded-lg border"><table className="w-full text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="px-4 py-3">Tooth</th><th className="px-4 py-3">Material</th><th className="px-4 py-3">Quantity</th><th className="px-4 py-3">Unit Price</th></tr></thead><tbody className="divide-y">{(selectedOrder.items || []).map((item) => <tr key={item.id}><td className="px-4 py-3 font-medium">{item.tooth_number}</td><td className="px-4 py-3">{display(item.material_name, `Material #${item.material}`)}</td><td className="px-4 py-3">{item.quantity}</td><td className="px-4 py-3">₹{money(item.price)}</td></tr>)}</tbody></table></div>
              </div>
              {selectedOrder.note && <div><p className="text-xs text-slate-500">Dentist note</p><p className="mt-1 whitespace-pre-wrap text-sm text-slate-700">{selectedOrder.note}</p></div>}
              {selectedOrder.cancellation_reason && <div className="rounded-lg bg-red-50 p-3"><p className="text-xs font-semibold text-red-700">Cancellation reason</p><p className="mt-1 text-sm text-red-700">{selectedOrder.cancellation_reason}</p></div>}
              {selectedOrder.delay_reason && <div className="rounded-lg bg-amber-50 p-3"><p className="text-xs font-semibold text-amber-700">Delivery delay reason</p><p className="mt-1 text-sm text-amber-700">{selectedOrder.delay_reason}</p></div>}
              <div className="flex flex-wrap justify-end gap-2 border-t pt-4"><button onClick={() => setSelectedOrder(null)} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700">Close</button>{actionButton(selectedOrder)}</div>
            </div>
          </div>
        </div>
      )}

      {actionOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form onSubmit={submitAction} className="w-full max-w-md space-y-4 rounded-xl bg-white p-5 shadow-xl">
            <div className="flex items-center justify-between"><h2 className="text-lg font-bold text-slate-800">{actionType === 'accept' ? 'Accept Order' : actionType === 'cancel' ? 'Reject Order' : actionType === 'start' ? 'Start Processing' : actionType === 'ready' ? 'Mark Order Ready' : 'Mark Delivered'}</h2><button type="button" disabled={busy} onClick={closeAction}><X size={20} /></button></div>
            <p className="text-sm text-slate-600">Order #{actionOrder.id} · {display(actionOrder.patient_name, `Patient #${actionOrder.patient}`)}</p>
            {actionType === 'accept' && <div><label className="mb-1 block text-sm font-medium text-slate-700">Expected delivery date *</label><input type="date" min={todayString()} required value={expectedDelivery} onChange={(e) => setExpectedDelivery(e.target.value)} className="w-full rounded-lg border border-slate-300 p-3 text-sm" /><p className="mt-1 text-xs text-slate-500">The order will be accepted only after you provide a valid delivery date.</p></div>}
            {actionType === 'cancel' && <div><label className="mb-1 block text-sm font-medium text-slate-700">Reason for rejection *</label><textarea required rows={3} value={cancellationReason} onChange={(e) => setCancellationReason(e.target.value)} placeholder="Explain why the lab cannot accept this order..." className="w-full rounded-lg border border-slate-300 p-3 text-sm" /></div>}
            {actionType !== 'accept' && actionType !== 'cancel' && <p className="rounded-lg bg-slate-50 p-3 text-sm text-slate-600">Confirm this status update for order #{actionOrder.id}.</p>}
            {error && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
            <div className="flex justify-end gap-3"><button type="button" disabled={busy} onClick={closeAction} className="rounded-lg border border-slate-300 px-4 py-2 text-sm">Back</button><button type="submit" disabled={busy} className="rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">{busy ? 'Saving...' : 'Confirm'}</button></div>
          </form>
        </div>
      )}
    </div>
  )
}

export default LabOrders
