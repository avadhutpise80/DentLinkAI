
import { useState } from 'react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import SubscriptionSummary from '../components/SubscriptionSummary'
import {
  LayoutDashboard,
  ClipboardList,
  Package,
  IndianRupee,
  FileText,
  UserCircle,
  LogOut,
  Menu,
  X,
  Activity
} from 'lucide-react'

function LabLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  const menuItems = [
  { name: 'Dashboard', path: '/lab/dashboard', icon: LayoutDashboard },
  { name: 'Orders', path: '/lab/orders', icon: ClipboardList },
  { name: 'Materials & Pricing', path: '/lab/materials', icon: Package },
  { name: 'Billing', path: '/lab/billing', icon: FileText },
  { name: 'Subscription', path: '/subscription', icon: FileText },
  { name: 'Profile', path: '/lab/profile', icon: UserCircle },
  { name: 'Order Chat', path: '/lab/chat', icon: ClipboardList },
]

  const handleLogout = () => {
    logout()
    navigate('/login', { replace: true })
  }

  const closeMobileMenu = () => setMobileMenuOpen(false)

  return (
    <div className="min-h-screen bg-slate-100">

      {/* MOBILE OVERLAY */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/50 lg:hidden"
          onClick={closeMobileMenu}
        />
      )}

      {/* SIDEBAR */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col bg-[#102a43] text-white transition-transform duration-300 lg:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >

        {/* BRAND */}
        <div className="flex h-24 items-center justify-between border-b border-white/10 px-7">
          <div>
            <div className="flex items-center gap-2 text-2xl font-extrabold">
              DentLink<span className="text-teal-300">AI</span>
            </div>
            <p className="mt-1 text-xs text-slate-300">
              Dental Laboratory
            </p>
          </div>

          <button
            onClick={closeMobileMenu}
            className="text-slate-300 hover:text-white lg:hidden"
            aria-label="Close menu"
          >
            <X size={23} />
          </button>
        </div>

        {/* MENU */}
        <div className="px-4 pt-7">
          <p className="mb-4 px-3 text-[11px] font-bold tracking-[2px] text-slate-400">
            WORKSPACE
          </p>

          <nav className="space-y-2">
            {menuItems.map((item) => {
              const Icon = item.icon

              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  onClick={closeMobileMenu}
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium transition ${
                      isActive
                        ? 'bg-teal-700 text-white shadow-lg'
                        : 'text-slate-200 hover:bg-white/10 hover:text-white'
                    }`
                  }
                >
                  <Icon size={20} />
                  {item.name}
                </NavLink>
              )
            })}
          </nav>
        </div>

        {/* LOGOUT */}
        <div className="mt-auto border-t border-white/10 p-4">
          <button
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-sm font-semibold text-rose-300 transition hover:bg-rose-500/10 hover:text-rose-200"
          >
            <LogOut size={20} />
            Logout
          </button>
        </div>

      </aside>

      {/* MAIN CONTENT */}
      <div className="min-h-screen lg:ml-64">

        {/* TOP HEADER */}
        <header className="sticky top-0 z-30 flex h-[88px] items-center justify-between border-b border-slate-200 bg-white px-5 shadow-sm sm:px-8">

          <div className="flex items-center gap-4">

            <button
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
              aria-label="Open menu"
            >
              <Menu size={24} />
            </button>

            <div>
              <h2 className="text-lg font-bold text-[#102a43]">
                Lab Workspace
              </h2>
              <p className="hidden text-sm text-slate-500 sm:block">
                Manage your dental laboratory operations
              </p>
            </div>
          </div>

          {/* USER INFO */}
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-teal-100 font-bold text-teal-700">
              {user?.name?.charAt(0)?.toUpperCase() || 'L'}
            </div>

            <div className="hidden sm:block">
              <p className="text-sm font-bold text-slate-800">
                {user?.name || 'Lab User'}
              </p>
              <p className="text-xs text-slate-500">
                Dental Lab
              </p>
            </div>
          </div>

        </header>

        {/* PAGE CONTENT */}
        <main className="p-5 sm:p-8">
          <SubscriptionSummary />
          <Outlet />
        </main>

      </div>
    </div>
  )
}

export default LabLayout
