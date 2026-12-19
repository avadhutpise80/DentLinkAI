
import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import api from '../../api/axios'

export default function ResetPassword() {
  const [searchParams] = useSearchParams()

  const uid = searchParams.get('uid')?.trim()
  const token = searchParams.get('token')?.trim()

  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault()

    setError('')
    setMessage('')

    if (!uid || !token) {
      setError('Invalid or incomplete password reset link.')
      return
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    setBusy(true)

    try {
      const { data } = await api.post('/auth/reset-password/', {
        uid,
        token,
        new_password: password,
      })

      setMessage(data.message)
      setPassword('')
      setConfirmPassword('')

    } catch (err) {
      const data = err.response?.data

      setError(
        data?.password?.join(' ') ||
        data?.message ||
        'Password reset failed. Please try again.'
      )

    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="mx-auto mt-20 max-w-md rounded-2xl border bg-white p-8 shadow-sm">

      <h1 className="mb-2 text-2xl font-bold">
        Set a new password
      </h1>

      <p className="mb-6 text-sm text-slate-600">
        Enter and confirm your new password.
      </p>

      <form onSubmit={submit} className="space-y-4">

        <input
          className="w-full rounded-lg border p-3"
          type="password"
          autoComplete="new-password"
          minLength={8}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="New password"
          required
        />

        <input
          className="w-full rounded-lg border p-3"
          type="password"
          autoComplete="new-password"
          minLength={8}
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          placeholder="Confirm new password"
          required
        />

        <button
          type="submit"
          disabled={busy || !uid || !token}
          className="w-full rounded-lg bg-teal-700 p-3 font-semibold text-white disabled:opacity-50"
        >
          {busy ? 'Resetting...' : 'Reset password'}
        </button>

      </form>

      {message && (
        <p className="mt-4 text-sm text-teal-700">
          {message}
        </p>
      )}

      {error && (
        <p className="mt-4 text-sm text-red-600">
          {error}
        </p>
      )}

      <Link
        className="mt-6 inline-block text-sm text-teal-700"
        to="/login"
      >
        Go to sign in
      </Link>

    </main>
  )
}
