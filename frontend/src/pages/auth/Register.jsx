
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { registerUser } from '../../api/authApi'
import {
  Activity,
  UserRound,
  Mail,
  Lock,
  Phone,
  MapPin,
  Building2,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck
} from 'lucide-react'

function Register() {
  const navigate = useNavigate()

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirm_password: '',
    role: 'DENTIST',
    mobile: '',
    address: '',
    city: '',
    state: '',
    clinic_name: '',
    lab_name: ''
  })

  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const handleChange = (e) => {
    const { name, value } = e.target

    setForm((previous) => ({
      ...previous,
      [name]: value
    }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')

    if (form.password !== form.confirm_password) {
      setError('Passwords do not match.')
      return
    }

    if (form.role === 'DENTIST' && !form.clinic_name.trim()) {
      setError('Clinic name is required.')
      return
    }

    if (form.role === 'LAB' && !form.lab_name.trim()) {
      setError('Laboratory name is required.')
      return
    }

    setLoading(true)

    try {
      const payload = {
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        role: form.role,
        mobile: form.mobile,
        address: form.address,
        city: form.city,
        state: form.state
      }

      if (form.role === 'DENTIST') {
        payload.clinic_name = form.clinic_name.trim()
      }

      if (form.role === 'LAB') {
        payload.lab_name = form.lab_name.trim()
      }

      await registerUser(payload)

      setSuccess('Registration successful! Redirecting to login...')

      setTimeout(() => {
        navigate('/login', { replace: true })
      }, 1500)

    } catch (err) {
      const data = err.response?.data

      if (data && typeof data === 'object') {
        const firstError = Object.values(data).flat()[0]
        setError(
          typeof firstError === 'string'
            ? firstError
            : 'Registration failed. Please check your details.'
        )
      } else {
        setError('Registration failed. Please try again.')
      }
    } finally {
      setLoading(false)
    }
  }

  const inputClass = "h-12 w-full rounded-lg border border-slate-300 bg-white px-4 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-teal-600 focus:ring-4 focus:ring-teal-600/10"

  const iconInputClass = "flex h-12 items-center gap-3 rounded-lg border border-slate-300 px-4 transition focus-within:border-teal-600 focus-within:ring-4 focus-within:ring-teal-600/10"

  const labelClass = "mb-2 block text-sm font-semibold text-slate-700"

  return (
    <div className="grid min-h-screen grid-cols-1 bg-white lg:grid-cols-2">

      {/* BRAND PANEL */}
      <section className="sticky top-0 hidden h-screen min-h-0 self-start flex-col justify-between bg-gradient-to-br from-[#102a43] to-[#0f766e] px-16 py-12 text-white lg:flex">"

        <div className="flex items-center gap-3 text-2xl font-extrabold">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/15">
            <Activity size={27} />
          </div>
          <span>
            DentLink<span className="text-teal-300">AI</span>
          </span>
        </div>

        <div className="my-auto max-w-lg py-12">
          <p className="mb-5 text-xs font-bold tracking-[3px] text-teal-200">
            JOIN DENTLINKAI
          </p>

          <h1 className="mb-6 text-5xl font-bold leading-tight text-white">
            Connect your dental world.
          </h1>

          <p className="max-w-md text-base leading-8 text-slate-200">
            Create your account and bring your dental practice
            or laboratory operations into one connected workspace.
          </p>

          <div className="mt-9 flex items-center gap-3 text-sm text-teal-100">
            <ShieldCheck size={21} />
            Secure account registration
          </div>
        </div>

        <p className="text-xs text-slate-300">
          © 2026 DentLinkAI. All rights reserved.
        </p>
      </section>

      {/* REGISTRATION FORM */}
      <section className="flex min-h-screen items-center justify-center px-6 py-10 sm:px-12">

        <div className="w-full max-w-lg">

          {/* MOBILE BRAND */}
          <div className="mb-10 flex items-center gap-3 text-2xl font-extrabold text-teal-700 lg:hidden">
            <Activity size={27} />
            DentLinkAI
          </div>

          <div className="mb-8">
            <p className="mb-3 text-xs font-bold tracking-[2px] text-teal-700">
              GET STARTED
            </p>

            <h2 className="mb-3 text-3xl font-bold text-slate-900">
              Create your account
            </h2>

            <p className="text-sm text-slate-500">
              Enter your details to join DentLinkAI.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">

            {/* ACCOUNT TYPE */}
            <div>
              <label htmlFor="role" className={labelClass}>
                Account type
              </label>

              <select
                id="role"
                name="role"
                value={form.role}
                onChange={handleChange}
                className={inputClass}
                required
              >
                <option value="DENTIST">Dentist</option>
                <option value="LAB">Dental Laboratory</option>
              </select>
            </div>

            {/* FULL NAME */}
            <div>
              <label htmlFor="name" className={labelClass}>
                Full name
              </label>

              <div className={iconInputClass}>
                <UserRound size={19} className="shrink-0 text-slate-400" />
                <input
                  id="name"
                  name="name"
                  type="text"
                  placeholder="Enter your full name"
                  value={form.name}
                  onChange={handleChange}
                  autoComplete="name"
                  required
                  className="h-full w-full bg-transparent text-sm outline-none"
                />
              </div>
            </div>

            {/* EMAIL */}
            <div>
              <label htmlFor="email" className={labelClass}>
                Email address
              </label>

              <div className={iconInputClass}>
                <Mail size={19} className="shrink-0 text-slate-400" />
                <input
                  id="email"
                  name="email"
                  type="email"
                  placeholder="Enter your email"
                  value={form.email}
                  onChange={handleChange}
                  autoComplete="email"
                  required
                  className="h-full w-full bg-transparent text-sm outline-none"
                />
              </div>
            </div>

            {/* MOBILE */}
            <div>
              <label htmlFor="mobile" className={labelClass}>
                Mobile number
              </label>

              <div className={iconInputClass}>
                <Phone size={19} className="shrink-0 text-slate-400" />
                <input
                  id="mobile"
                  name="mobile"
                  type="tel"
                  placeholder="Enter mobile number"
                  value={form.mobile}
                  onChange={handleChange}
                  autoComplete="tel"
                  required
                  className="h-full w-full bg-transparent text-sm outline-none"
                />
              </div>
            </div>

            {/* CLINIC NAME */}
            {form.role === 'DENTIST' && (
              <div>
                <label htmlFor="clinic_name" className={labelClass}>
                  Clinic name
                </label>

                <div className={iconInputClass}>
                  <Building2 size={19} className="shrink-0 text-slate-400" />
                  <input
                    id="clinic_name"
                    name="clinic_name"
                    type="text"
                    placeholder="Enter clinic name"
                    value={form.clinic_name}
                    onChange={handleChange}
                    required
                    className="h-full w-full bg-transparent text-sm outline-none"
                  />
                </div>
              </div>
            )}

            {/* LAB NAME */}
            {form.role === 'LAB' && (
              <div>
                <label htmlFor="lab_name" className={labelClass}>
                  Laboratory name
                </label>

                <div className={iconInputClass}>
                  <Building2 size={19} className="shrink-0 text-slate-400" />
                  <input
                    id="lab_name"
                    name="lab_name"
                    type="text"
                    placeholder="Enter laboratory name"
                    value={form.lab_name}
                    onChange={handleChange}
                    required
                    className="h-full w-full bg-transparent text-sm outline-none"
                  />
                </div>
              </div>
            )}

            {/* ADDRESS */}
            <div>
              <label htmlFor="address" className={labelClass}>
                Address
              </label>

              <div className={iconInputClass}>
                <MapPin size={19} className="shrink-0 text-slate-400" />
                <input
                  id="address"
                  name="address"
                  type="text"
                  placeholder="Enter your address"
                  value={form.address}
                  onChange={handleChange}
                  required
                  className="h-full w-full bg-transparent text-sm outline-none"
                />
              </div>
            </div>

            {/* CITY AND STATE */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">

              <div>
                <label htmlFor="city" className={labelClass}>
                  City
                </label>

                <input
                  id="city"
                  name="city"
                  className={inputClass}
                  placeholder="City"
                  value={form.city}
                  onChange={handleChange}
                  required
                />
              </div>

              <div>
                <label htmlFor="state" className={labelClass}>
                  State
                </label>

                <input
                  id="state"
                  name="state"
                  className={inputClass}
                  placeholder="State"
                  value={form.state}
                  onChange={handleChange}
                  required
                />
              </div>

            </div>

            {/* PASSWORD */}
            <div>
              <label htmlFor="password" className={labelClass}>
                Password
              </label>

              <div className={iconInputClass}>
                <Lock size={19} className="shrink-0 text-slate-400" />

                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Create a password"
                  value={form.password}
                  onChange={handleChange}
                  autoComplete="new-password"
                  required
                  className="h-full w-full bg-transparent text-sm outline-none"
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="shrink-0 text-slate-500 hover:text-teal-700"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                </button>
              </div>
            </div>

            {/* CONFIRM PASSWORD */}
            <div>
              <label htmlFor="confirm_password" className={labelClass}>
                Confirm password
              </label>

              <div className={iconInputClass}>
                <Lock size={19} className="shrink-0 text-slate-400" />

                <input
                  id="confirm_password"
                  name="confirm_password"
                  type={showConfirmPassword ? 'text' : 'password'}
                  placeholder="Confirm your password"
                  value={form.confirm_password}
                  onChange={handleChange}
                  autoComplete="new-password"
                  required
                  className="h-full w-full bg-transparent text-sm outline-none"
                />

                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="shrink-0 text-slate-500 hover:text-teal-700"
                  aria-label="Toggle confirm password visibility"
                >
                  {showConfirmPassword
                    ? <EyeOff size={19} />
                    : <Eye size={19} />
                  }
                </button>
              </div>
            </div>

            {/* ERROR */}
            {error && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                {error}
              </div>
            )}

            {/* SUCCESS */}
            {success && (
              <div className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
                {success}
              </div>
            )}

            {/* SUBMIT */}
            <button
              type="submit"
              disabled={loading}
              className="flex h-13 w-full items-center justify-center gap-3 rounded-lg bg-teal-700 font-bold text-white transition hover:-translate-y-0.5 hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? 'Creating account...' : 'Create Account'}
              {!loading && <ArrowRight size={19} />}
            </button>

          </form>

          {/* LOGIN LINK */}
          <p className="mt-8 text-center text-sm text-slate-500">
            Already have an account?{' '}
            <Link
              to="/login"
              className="font-bold text-teal-700 hover:underline"
            >
              Sign in
            </Link>
          </p>

          <div className="mt-8 flex items-center justify-center gap-2 text-xs text-slate-500">
            <ShieldCheck size={16} />
            Your account information is protected.
          </div>

        </div>
      </section>

    </div>
  )
}

export default Register
