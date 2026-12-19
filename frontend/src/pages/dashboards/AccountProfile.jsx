import { useEffect, useState } from 'react'
import api from '../../api/axios'
import { useAuth } from '../../context/AuthContext'

const tokenConfig = () => ({ headers: { Authorization: `Bearer ${sessionStorage.getItem('accessToken')}` } })

export default function AccountProfile() {
  const { user } = useAuth()
  const [form, setForm] = useState({ name: '', mobile: '', address: '', city: '', state: '', clinic_name: '', lab_name: '' })
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    api.get('/auth/profile/', tokenConfig()).then(({ data }) => setForm((old) => ({ ...old, ...data }))).catch(() => setError('Could not load profile.'))
  }, [])

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value })
  const save = async (e) => {
    e.preventDefault(); setBusy(true); setMessage(''); setError('')
    try { const { data } = await api.patch('/auth/profile/', form, tokenConfig()); setForm((old) => ({ ...old, ...data })); setMessage('Profile updated successfully.') }
    catch (err) { setError(err.response?.data?.detail || 'Unable to update profile.') }
    finally { setBusy(false) }
  }
  const fields = [['name','Full name'],['mobile','Mobile'],['address','Address'],['city','City'],['state','State'], ...(user?.role === 'DENTIST' ? [['clinic_name','Clinic name']] : []), ...(user?.role === 'LAB' ? [['lab_name','Laboratory name']] : [])]
  return <section className="mx-auto max-w-3xl rounded-2xl bg-white p-7 shadow-sm"><h1 className="text-2xl font-bold text-slate-800">My Profile</h1><p className="mb-6 mt-1 text-sm text-slate-500">Manage your account and professional details.</p><div className="mb-5 rounded-lg bg-slate-50 p-4 text-sm"><b>Email:</b> {form.email || user?.email}<span className="ml-4"><b>Role:</b> {form.role || user?.role}</span></div><form onSubmit={save} className="grid gap-4 sm:grid-cols-2">{fields.map(([name,label]) => <label key={name} className="text-sm font-medium text-slate-700">{label}<input name={name} value={form[name] || ''} onChange={change} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-normal outline-none focus:border-teal-600" /></label>)}<div className="sm:col-span-2">{message && <p className="mb-3 text-green-700">{message}</p>}{error && <p className="mb-3 text-red-600">{error}</p>}<button disabled={busy} className="rounded-lg bg-teal-700 px-5 py-2.5 font-semibold text-white disabled:opacity-50">{busy ? 'Saving…' : 'Save Profile'}</button></div></form></section>
}
