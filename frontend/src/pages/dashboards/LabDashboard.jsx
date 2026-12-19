
import { useEffect, useState } from 'react'
import { getLabDashboardStats } from '../../api/labApi'
import {
  ClipboardList,
  Clock,
  CircleCheck,
  Activity,
  Package,
  Truck,
  RefreshCw,
  AlertCircle
} from 'lucide-react'

const dashboardCards = [
  {
    key: 'total_orders',
    title: 'Total Orders',
    icon: ClipboardList,
    iconStyle: 'bg-blue-100 text-blue-600',
    description: 'All received orders'
  },
  {
    key: 'pending_orders',
    title: 'Pending Orders',
    icon: Clock,
    iconStyle: 'bg-amber-100 text-amber-600',
    description: 'Awaiting acceptance'
  },
  {
    key: 'accepted_orders',
    title: 'Accepted Orders',
    icon: CircleCheck,
    iconStyle: 'bg-teal-100 text-teal-600',
    description: 'Accepted by your lab'
  },
  {
    key: 'in_progress_orders',
    title: 'In Progress',
    icon: Activity,
    iconStyle: 'bg-purple-100 text-purple-600',
    description: 'Currently processing'
  },
  {
    key: 'ready_orders',
    title: 'Ready for Delivery',
    icon: Package,
    iconStyle: 'bg-cyan-100 text-cyan-600',
    description: 'Completed orders'
  },
  {
    key: 'delivered_orders',
    title: 'Delivered Orders',
    icon: Truck,
    iconStyle: 'bg-green-100 text-green-600',
    description: 'Successfully delivered'
  }
]

function LabDashboard() {
  const [stats, setStats] = useState({
    total_orders: 0,
    pending_orders: 0,
    accepted_orders: 0,
    in_progress_orders: 0,
    ready_orders: 0,
    delivered_orders: 0,
    cancelled_orders: 0
  })

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const fetchDashboardStats = async () => {
    setLoading(true)
    setError('')

    try {
      const data = await getLabDashboardStats()
      setStats((previous) => ({ ...previous, ...data }))
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        err.response?.data?.message ||
        'Unable to load dashboard statistics.'
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchDashboardStats()
  }, [])

  return (
    <div className="space-y-8">

      {/* PAGE HEADING */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#102a43] sm:text-3xl">
            Dashboard Overview
          </h1>
          <p className="mt-2 text-sm text-slate-500 sm:text-base">
            Monitor your dental laboratory performance.
          </p>
        </div>

        <button
          onClick={fetchDashboardStats}
          disabled={loading}
          className="flex items-center gap-2 rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-800 disabled:opacity-60"
        >
          <RefreshCw
            size={17}
            className={loading ? 'animate-spin' : ''}
          />
          Refresh
        </button>
      </div>

      {/* ERROR */}
      {error && (
        <div className="flex items-center gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle size={20} />
          {error}
        </div>
      )}

      {/* STATISTICS CARDS */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">

        {dashboardCards.map((card) => {
          const Icon = card.icon

          return (
            <div
              key={card.key}
              className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
            >
              <div className="flex items-center justify-between">

                <div>
                  <p className="text-sm font-medium text-slate-500">
                    {card.title}
                  </p>

                  <h2 className="mt-3 text-3xl font-bold text-[#102a43]">
                    {loading ? '—' : stats[card.key] ?? 0}
                  </h2>

                  <p className="mt-2 text-xs text-slate-400">
                    {card.description}
                  </p>
                </div>

                <div className={`flex h-14 w-14 items-center justify-center rounded-xl ${card.iconStyle}`}>
                  <Icon size={25} />
                </div>

              </div>
            </div>
          )
        })}

      </div>

      {/* ORDER SUMMARY */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm sm:p-7">

        <div className="mb-5">
          <h2 className="text-lg font-bold text-[#102a43]">
            Order Summary
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Overview of your laboratory orders.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">

          <div className="rounded-lg bg-slate-50 p-4">
            <p className="text-sm text-slate-500">Total Orders</p>
            <p className="mt-2 text-2xl font-bold text-[#102a43]">
              {loading ? '—' : stats.total_orders}
            </p>
          </div>

          <div className="rounded-lg bg-amber-50 p-4">
            <p className="text-sm text-amber-700">Pending Orders</p>
            <p className="mt-2 text-2xl font-bold text-amber-800">
              {loading ? '—' : stats.pending_orders}
            </p>
          </div>

          <div className="rounded-lg bg-red-50 p-4">
            <p className="text-sm text-red-700">Cancelled Orders</p>
            <p className="mt-2 text-2xl font-bold text-red-800">
              {loading ? '—' : stats.cancelled_orders}
            </p>
          </div>

        </div>

        <p className="mt-5 text-sm text-slate-500">
          {loading
            ? 'Loading order summary...'
            : `You currently have ${stats.total_orders} total orders and ${stats.cancelled_orders} cancelled orders.`
          }
        </p>

      </div>

    </div>
  )
}

export default LabDashboard
