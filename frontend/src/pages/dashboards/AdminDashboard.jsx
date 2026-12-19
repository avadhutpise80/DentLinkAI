
import { useCallback, useEffect, useState } from 'react'
import {
  Users,
  UserRound,
  Building2,
  ShoppingCart,
  CreditCard,
  Receipt,
  RefreshCw,
  Search,
  ShieldCheck,
  ShieldOff,
  AlertCircle,
  Activity,
  LogOut,
} from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import api from '../../api/axios'
import { useAuth } from '../../context/AuthContext'

function AdminDashboard() {
  const { token, user, logout } = useAuth()
  const navigate = useNavigate()

  const [stats, setStats] = useState(null)
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState('ALL')
  const [updatingId, setUpdatingId] = useState(null)

  const authConfig = {
    headers: { Authorization: `Bearer ${token}` },
  }

  const loadDashboard = useCallback(async () => {
    setLoading(true)
    setError('')

    try {
      const [dashboardResponse, usersResponse] = await Promise.all([
        api.get('/auth/admin/dashboard/', authConfig),
        api.get('/auth/admin/users/', authConfig),
      ])

      setStats(dashboardResponse.data)
      setUsers(usersResponse.data)
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        err.response?.data?.message ||
        'Unable to load Admin Dashboard.'
      )
    } finally {
      setLoading(false)
    }
  }, [token])

  useEffect(() => {
    loadDashboard()
  }, [loadDashboard])

  const handleLogout = () => {
    logout()
    navigate('/login', { replace: true })
  }

  const toggleUserStatus = async (selectedUser) => {
    const nextStatus = !selectedUser.is_active

    const confirmed = window.confirm(
      `Are you sure you want to ${nextStatus ? 'activate' : 'deactivate'} ${selectedUser.name || selectedUser.email}?`
    )

    if (!confirmed) return

    setUpdatingId(selectedUser.id)
    setError('')

    try {
      await api.patch(
        `/auth/admin/users/${selectedUser.id}/status/`,
        { is_active: nextStatus },
        authConfig
      )

      setUsers((previous) =>
        previous.map((item) =>
          item.id === selectedUser.id
            ? { ...item, is_active: nextStatus }
            : item
        )
      )
    } catch (err) {
      setError(
        err.response?.data?.message ||
        'Unable to update user status.'
      )
    } finally {
      setUpdatingId(null)
    }
  }

  const filteredUsers = users.filter((item) => {
    const matchesSearch =
      `${item.name || ''} ${item.email || ''} ${item.city || ''}`
        .toLowerCase()
        .includes(search.toLowerCase())

    const matchesRole =
      roleFilter === 'ALL' || item.role === roleFilter

    return matchesSearch && matchesRole
  })

  const cards = [
    {
      label: 'Total Users',
      value: stats?.users?.total,
      icon: Users,
      color: 'bg-blue-50 text-blue-700',
    },
    {
      label: 'Dentists',
      value: stats?.users?.dentists,
      icon: UserRound,
      color: 'bg-teal-50 text-teal-700',
    },
    {
      label: 'Dental Labs',
      value: stats?.users?.labs,
      icon: Building2,
      color: 'bg-purple-50 text-purple-700',
    },
    {
      label: 'Total Orders',
      value: stats?.orders?.total,
      icon: ShoppingCart,
      color: 'bg-amber-50 text-amber-700',
    },
    {
      label: 'Active Subscriptions',
      value: stats?.subscriptions?.active,
      icon: CreditCard,
      color: 'bg-green-50 text-green-700',
    },
    {
      label: 'Invoice Revenue',
      value: `₹${stats?.invoices?.revenue ?? 0}`,
      icon: Receipt,
      color: 'bg-orange-50 text-orange-700',
    },
  ]

  return (
    <div className="min-h-screen space-y-7 bg-slate-50 p-4 sm:p-6 lg:p-8">

      {/* HEADER */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#102a43] sm:text-3xl">
            Admin Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Welcome, {user?.name || 'Admin'}! Manage your DentLinkAI platform.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={loadDashboard}
            disabled={loading}
            className="flex items-center gap-2 rounded-lg bg-[#102a43] px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-700 disabled:opacity-60"
          >
            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
            Refresh
          </button>

          <button
            onClick={handleLogout}
            className="flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700"
          >
            <LogOut size={16} />
            Logout
          </button>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle size={19} />
          {error}
        </div>
      )}

      {/* PLATFORM OVERVIEW */}
      <section>
        <h2 className="mb-4 text-lg font-semibold text-[#102a43]">
          Platform Overview
        </h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {cards.map((card) => {
            const Icon = card.icon

            return (
              <div
                key={card.label}
                className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-slate-500">{card.label}</p>
                    <p className="mt-2 text-2xl font-bold text-[#102a43]">
                      {loading ? '—' : card.value ?? 0}
                    </p>
                  </div>
                  <div className={`rounded-xl p-3 ${card.color}`}>
                    <Icon size={24} />
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </section>

      {/* PLATFORM DETAILS */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-3">

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center gap-2 text-slate-500">
            <Activity size={19} />
            <span className="text-sm">Order Status</span>
          </div>

          <div className="mt-4 space-y-3 text-sm">
            {[
              ['Pending', stats?.orders?.pending],
              ['Accepted', stats?.orders?.accepted],
              ['In Progress', stats?.orders?.in_progress],
              ['Ready', stats?.orders?.ready],
              ['Delivered', stats?.orders?.delivered],
              ['Cancelled', stats?.orders?.cancelled],
            ].map(([label, value]) => (
              <div key={label} className="flex justify-between">
                <span className="text-slate-600">{label}</span>
                <strong className="text-[#102a43]">
                  {loading ? '—' : value ?? 0}
                </strong>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h3 className="font-semibold text-[#102a43]">User Accounts</h3>

          <div className="mt-4 space-y-4">
            <div className="flex justify-between text-sm">
              <span className="text-slate-500">Active</span>
              <strong className="text-green-700">
                {loading ? '—' : stats?.users?.active ?? 0}
              </strong>
            </div>

            <div className="flex justify-between text-sm">
              <span className="text-slate-500">Inactive</span>
              <strong className="text-red-700">
                {loading ? '—' : stats?.users?.inactive ?? 0}
              </strong>
            </div>

            <div className="flex justify-between text-sm">
              <span className="text-slate-500">Administrators</span>
              <strong>{loading ? '—' : stats?.users?.admins ?? 0}</strong>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h3 className="font-semibold text-[#102a43]">
            Invoices & Subscriptions
          </h3>

          <div className="mt-4 space-y-4 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-500">Paid invoices</span>
              <strong>{loading ? '—' : stats?.invoices?.paid ?? 0}</strong>
            </div>

            <div className="flex justify-between">
              <span className="text-slate-500">Pending invoices</span>
              <strong>{loading ? '—' : stats?.invoices?.pending ?? 0}</strong>
            </div>

            <div className="flex justify-between">
              <span className="text-slate-500">Total subscriptions</span>
              <strong>{loading ? '—' : stats?.subscriptions?.total ?? 0}</strong>
            </div>
          </div>
        </div>

      </section>

      {/* USER MANAGEMENT */}
      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 p-5">
          <h2 className="text-lg font-bold text-[#102a43]">
            User Management
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            View and manage Dentist, Lab and Admin accounts.
          </p>

          <div className="mt-4 flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search
                size={18}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search name, email or city..."
                className="w-full rounded-lg border border-slate-300 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-teal-600"
              />
            </div>

            <select
              value={roleFilter}
              onChange={(event) => setRoleFilter(event.target.value)}
              className="rounded-lg border border-slate-300 px-3 py-2.5 text-sm outline-none focus:border-teal-600"
            >
              <option value="ALL">All Roles</option>
              <option value="DENTIST">Dentists</option>
              <option value="LAB">Labs</option>
              <option value="ADMIN">Admins</option>
            </select>
          </div>
        </div>

        {loading ? (
          <p className="p-8 text-center text-sm text-slate-500">
            Loading users...
          </p>
        ) : filteredUsers.length === 0 ? (
          <p className="p-8 text-center text-sm text-slate-500">
            No users found.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[750px] text-left text-sm">
              <thead className="bg-slate-50 text-slate-500">
                <tr>
                  <th className="p-4">Name</th>
                  <th className="p-4">Email</th>
                  <th className="p-4">Role</th>
                  <th className="p-4">City</th>
                  <th className="p-4">Status</th>
                  <th className="p-4">Action</th>
                </tr>
              </thead>

              <tbody>
                {filteredUsers.map((item) => (
                  <tr key={item.id} className="border-t border-slate-100">
                    <td className="p-4 font-medium text-[#102a43]">
                      {item.name || '—'}
                    </td>

                    <td className="p-4 text-slate-600">{item.email}</td>
                    <td className="p-4">{item.role}</td>
                    <td className="p-4">{item.city || '—'}</td>

                    <td className="p-4">
                      <span className={`rounded-full px-3 py-1 text-xs font-semibold ${
                        item.is_active
                          ? 'bg-green-100 text-green-700'
                          : 'bg-red-100 text-red-700'
                      }`}>
                        {item.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </td>

                    <td className="p-4">
                      {item.role === 'ADMIN' ? (
                        <span className="text-xs text-slate-400">
                          Admin account
                        </span>
                      ) : (
                        <button
                          onClick={() => toggleUserStatus(item)}
                          disabled={updatingId === item.id}
                          className={`inline-flex items-center gap-1 rounded-lg px-3 py-2 text-xs font-semibold disabled:opacity-50 ${
                            item.is_active
                              ? 'bg-red-50 text-red-700 hover:bg-red-100'
                              : 'bg-green-50 text-green-700 hover:bg-green-100'
                          }`}
                        >
                          {item.is_active
                            ? <><ShieldOff size={14} /> Deactivate</>
                            : <><ShieldCheck size={14} /> Activate</>}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="border-t border-slate-200 px-5 py-3 text-xs text-slate-500">
          Showing {filteredUsers.length} of {users.length} users
        </div>
      </section>

    </div>
  )
}

export default AdminDashboard
