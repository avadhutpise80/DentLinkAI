
import { useEffect, useState } from 'react'
import {
  Users,
  ClipboardList,
  Clock,
  CheckCircle,
  Activity,
  RefreshCw,
  AlertCircle
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { getDentistDashboardStats } from '../../api/dentistApi'

function DentistDashboard() {
  const [dashboard, setDashboard] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadDashboard = async () => {
    try {
      setLoading(true)
      setError('')
      const data = await getDentistDashboardStats()
      setDashboard(data)
    } catch (err) {
      console.error(err)
      setError(
        err.response?.data?.detail ||
        err.response?.data?.message ||
        'Unable to load dashboard. Please check your login and backend.'
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadDashboard()
  }, [])

  const stats = dashboard?.stats || {}

  const cards = [
    { title: 'Total Patients', value: stats.total_patients ?? 0, icon: Users, color: 'bg-blue-100 text-blue-700' },
    { title: 'Total Orders', value: stats.total_orders ?? 0, icon: ClipboardList, color: 'bg-purple-100 text-purple-700' },
    { title: 'Pending Orders', value: stats.pending_orders ?? 0, icon: Clock, color: 'bg-amber-100 text-amber-700' },
    { title: 'Delivered Orders', value: stats.delivered_orders ?? 0, icon: CheckCircle, color: 'bg-emerald-100 text-emerald-700' }
  ]

  if (loading) {
    return (
      <div className="flex min-h-64 items-center justify-center gap-3 text-slate-500">
        <RefreshCw className="animate-spin" />
        Loading dashboard...
      </div>
    )
  }

  if (error) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-6">
        <div className="flex items-center gap-2 font-semibold text-red-700">
          <AlertCircle size={20} />
          Dashboard Error
        </div>
        <p className="mt-2 text-sm text-red-600">{error}</p>
        <button
          onClick={loadDashboard}
          className="mt-4 rounded-lg bg-red-600 px-4 py-2 text-sm text-white"
        >
          Try Again
        </button>
      </div>
    )
  }

  const recentOrders = dashboard?.recent_orders || []

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-[#102a43]">Dashboard</h1>
          <p className="mt-1 text-sm text-slate-500">
            Welcome to DentLinkAI! Manage your dental clinic operations.
          </p>
        </div>
        <button
          onClick={loadDashboard}
          className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          <RefreshCw size={16} /> Refresh
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => {
          const Icon = card.icon
          return (
            <div key={card.title} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-sm text-slate-500">{card.title}</p>
                <div className={`rounded-lg p-3 ${card.color}`}>
                  <Icon size={21} />
                </div>
              </div>
              <p className="mt-4 text-3xl font-bold text-[#102a43]">
                {card.value}
              </p>
            </div>
          )
        })}
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="mb-4 text-lg font-semibold text-[#102a43]">
          Quick Actions
        </h2>
        <div className="flex flex-wrap gap-3">
          <Link to="/dentist/patients" className="rounded-lg bg-[#102a43] px-4 py-3 text-sm font-medium text-white">
            Manage Patients
          </Link>
          <Link to="/dentist/labs" className="rounded-lg bg-teal-600 px-4 py-3 text-sm font-medium text-white">
            Browse Laboratories
          </Link>
          <Link to="/dentist/orders" className="rounded-lg border border-slate-300 px-4 py-3 text-sm font-medium text-slate-700">
            View Orders
          </Link>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="mb-4 text-lg font-semibold text-[#102a43]">
          Order Status Overview
        </h2>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {[
            ['Accepted', stats.accepted_orders],
            ['In Progress', stats.in_progress_orders],
            ['Ready', stats.ready_orders],
            ['Cancelled', stats.cancelled_orders]
          ].map(([label, value]) => (
            <div key={label} className="rounded-lg bg-slate-50 p-4">
              <p className="text-sm text-slate-500">{label}</p>
              <p className="mt-2 text-2xl font-bold text-[#102a43]">{value ?? 0}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 p-5">
          <h2 className="text-lg font-semibold text-[#102a43]">Recent Orders</h2>
        </div>
        {recentOrders.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-500">
            No orders available yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-slate-500">
                <tr>
                  <th className="p-4">Order ID</th>
                  <th className="p-4">Patient</th>
                  <th className="p-4">Laboratory</th>
                  <th className="p-4">Amount</th>
                  <th className="p-4">Status</th>
                </tr>
              </thead>
              <tbody>
                {recentOrders.map((order) => (
                  <tr key={order.id} className="border-t border-slate-100">
                    <td className="p-4 font-medium">#{order.id}</td>
                    <td className="p-4">
                      {order.patient_name || order.patient?.name || 'Patient'}
                    </td>
                    <td className="p-4">
                      {order.lab_name || order.lab?.name || 'Laboratory'}
                    </td>
                    <td className="p-4">₹{order.total_amount ?? 0}</td>
                    <td className="p-4">
                      <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
                        {(order.status || 'PENDING').replace('_', ' ')}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}

export default DentistDashboard
