
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard,
  Users,
  Building2,
  ClipboardList,
  CreditCard,
  UserCircle,
  LogOut
} from 'lucide-react'

import { useAuth } from '../context/AuthContext'
import SubscriptionSummary from '../components/SubscriptionSummary'

const menuItems = [
  { name: 'Dashboard', path: '/dentist/dashboard', icon: LayoutDashboard },
  { name: 'Patients', path: '/dentist/patients', icon: Users },
  { name: 'Browse Labs', path: '/dentist/labs', icon: Building2 },
  { name: 'Orders', path: '/dentist/orders', icon: ClipboardList },
  { name: 'Billing', path: '/dentist/billing', icon: CreditCard },
  { name: 'Subscription', path: '/subscription', icon: CreditCard },
  { name: 'Profile', path: '/dentist/profile', icon: UserCircle },
  { name: 'Order Chat', path: '/dentist/chat', icon: ClipboardList }
]

function DentistLayout() {
  const { logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => {
    const confirmed = window.confirm(
      'Are you sure you want to logout?'
    )

    if (!confirmed) return

    logout()
    navigate('/login', { replace: true })
  }

  return (
    <div className="flex min-h-screen bg-slate-50">

      {/* Sidebar */}
      <aside className="flex min-h-screen w-64 shrink-0 flex-col bg-[#102a43] p-5 text-white">

        <h2 className="mb-8 text-2xl font-bold">
          DentLinkAI
        </h2>

        <p className="mb-4 text-xs uppercase tracking-wider text-slate-400">
          Dentist Workspace
        </p>

        {/* Navigation */}
        <nav className="flex-1 space-y-2">
          {menuItems.map((item) => {
            const Icon = item.icon

            return (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-lg px-4 py-3 text-sm transition ${
                    isActive
                      ? 'bg-teal-600 text-white'
                      : 'text-slate-300 hover:bg-slate-700'
                  }`
                }
              >
                <Icon size={19} />
                {item.name}
              </NavLink>
            )
          })}
        </nav>

        {/* Logout */}
        <div className="mt-6 border-t border-slate-600 pt-5">
          <button
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-lg px-4 py-3 text-sm font-medium text-red-300 transition hover:bg-red-500/10 hover:text-red-200"
          >
            <LogOut size={19} />
            Logout
          </button>
        </div>

      </aside>

      {/* Main Content */}
      <main className="min-w-0 flex-1 p-6">
        <SubscriptionSummary />
        <Outlet />
      </main>

    </div>
  )
}

export default DentistLayout
