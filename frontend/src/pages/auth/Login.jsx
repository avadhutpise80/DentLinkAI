
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import api from '../../api/axios'
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
  Activity
} from 'lucide-react'

function Login() {
  const { login, loading } = useAuth()
  const navigate = useNavigate()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    try {
      const user = await login({ email, password })

      // Admin goes directly to Admin Dashboard
      if (user.role === 'ADMIN') {
        navigate('/admin/dashboard', { replace: true })
        return
      }

      // Check subscription for Dentist and Lab
      if (user.role === 'DENTIST' || user.role === 'LAB') {
        try {
          const response = await api.get('/subscriptions/my/', {
            headers: {
              Authorization: `Bearer ${sessionStorage.getItem('accessToken')}`,
            },
          })

          const subscription = response.data

          // Redirect exhausted subscription users to plans
          if (
            subscription.is_exhausted ||
            Number(subscription.orders_remaining) <= 0
          ) {
            navigate('/subscription', { replace: true })
            return
          }
        } catch (subscriptionError) {
          // No active subscription: show subscription plans
          if (subscriptionError.response?.status === 404) {
            navigate('/subscription', { replace: true })
            return
          }

          setError('Unable to verify subscription. Please try again.')
          return
        }

        // Active subscription: open correct dashboard
        navigate(
          user.role === 'LAB'
            ? '/lab/dashboard'
            : '/dentist/dashboard',
          { replace: true }
        )
        return
      }

      setError('Invalid user role.')
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        err.response?.data?.message ||
        err.response?.data?.non_field_errors?.[0] ||
        'Login failed. Please check your credentials.'
      )
    }
  }

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-2 bg-white">

      {/* BRAND PANEL */}
      <section className="hidden lg:flex min-h-screen flex-col justify-between bg-gradient-to-br from-[#102a43] to-[#0f766e] px-16 py-12 text-white">

        <div className="flex items-center gap-3 text-2xl font-extrabold">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/15">
            <Activity size={27} />
          </div>
          <span>
            DentLink<span className="text-teal-300">AI</span>
          </span>
        </div>

        <div className="my-auto max-w-lg">
          <p className="mb-5 text-xs font-bold tracking-[3px] text-teal-200">
            SMART DENTAL MANAGEMENT
          </p>

          <h1 className="mb-6 text-5xl font-bold leading-tight text-white">
            Better connections.
            <br />
            Better dental care.
          </h1>

          <p className="max-w-md text-base leading-8 text-slate-200">
            One connected workspace for dentists and dental
            laboratories to manage patients, orders and operations.
          </p>

          <div className="mt-9 flex items-center gap-3 text-sm text-teal-100">
            <ShieldCheck size={21} />
            Secure role-based access
          </div>
        </div>

        <p className="text-xs text-slate-300">
          © 2026 DentLinkAI. All rights reserved.
        </p>
      </section>

      {/* LOGIN FORM */}
      <section className="flex min-h-screen items-center justify-center px-6 py-12 sm:px-12">

        <div className="w-full max-w-md">

          {/* MOBILE BRAND */}
          <div className="mb-12 flex items-center gap-3 text-2xl font-extrabold text-teal-700 lg:hidden">
            <Activity size={27} />
            DentLinkAI
          </div>

          <div className="mb-9">
            <p className="mb-3 text-xs font-bold tracking-[2px] text-teal-700">
              WELCOME BACK
            </p>

            <h2 className="mb-3 text-3xl font-bold text-slate-900">
              Sign in to your account
            </h2>

            <p className="text-sm leading-6 text-slate-500">
              Enter your credentials to access your workspace.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">

            {/* EMAIL */}
            <div>
              <label
                htmlFor="email"
                className="mb-2 block text-sm font-semibold text-slate-700"
              >
                Email address
              </label>

              <div className="flex h-13 items-center gap-3 rounded-lg border border-slate-300 px-4 transition focus-within:border-teal-600 focus-within:ring-4 focus-within:ring-teal-600/10">
                <Mail size={19} className="shrink-0 text-slate-400" />

                <input
                  id="email"
                  type="email"
                  placeholder="Enter your email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                  required
                  className="h-full w-full bg-transparent text-sm text-slate-800 outline-none placeholder:text-slate-400"
                />
              </div>
            </div>

            {/* PASSWORD */}
            <div>
              <label
                htmlFor="password"
                className="mb-2 block text-sm font-semibold text-slate-700"
              >
                Password
              </label>

              <div className="flex h-13 items-center gap-3 rounded-lg border border-slate-300 px-4 transition focus-within:border-teal-600 focus-within:ring-4 focus-within:ring-teal-600/10">
                <Lock size={19} className="shrink-0 text-slate-400" />

                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  required
                  className="h-full w-full bg-transparent text-sm text-slate-800 outline-none placeholder:text-slate-400"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="shrink-0 text-slate-500 hover:text-teal-700"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                </button>
              </div>

              {/* FORGOT PASSWORD */}
              <div className="mt-3 flex justify-end">
                <Link
                  to="/forgot-password"
                  className="text-sm font-semibold text-teal-700 hover:underline"
                >
                  Forgot Password?
                </Link>
              </div>
            </div>

            {/* ERROR */}
            {error && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                {error}
              </div>
            )}

            {/* SUBMIT */}
            <button
              type="submit"
              disabled={loading}
              className="flex h-13 w-full items-center justify-center gap-3 rounded-lg bg-teal-700 font-bold text-white transition hover:-translate-y-0.5 hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? 'Signing in...' : 'Sign In'}
              {!loading && <ArrowRight size={19} />}
            </button>

          </form>

          {/* REGISTER LINK */}
          <p className="mt-8 text-center text-sm text-slate-500">
            Don't have an account?{' '}
            <Link
              to="/register"
              className="font-bold text-teal-700 hover:underline"
            >
              Create an account
            </Link>
          </p>

          {/* SECURITY */}
          <div className="mt-9 flex items-center justify-center gap-2 text-xs text-slate-500">
            <ShieldCheck size={16} />
            Your account information is protected.
          </div>

        </div>
      </section>

    </div>
  )
}

export default Login
