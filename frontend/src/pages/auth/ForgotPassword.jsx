import { useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../../api/axios'
export default function ForgotPassword() {
  const [email,setEmail]=useState(''); const [message,setMessage]=useState(''); const [error,setError]=useState(''); const [busy,setBusy]=useState(false)
  const submit=async(e)=>{e.preventDefault();setBusy(true);setError('');setMessage('');try{const {data}=await api.post('/auth/forgot-password/',{email});setMessage(data.message)}catch(err){setError(err.response?.data?.message||'Unable to send reset email.')}finally{setBusy(false)}}
  return <main className="mx-auto mt-20 max-w-md rounded-2xl border p-8 shadow-sm"><h1 className="mb-2 text-2xl font-bold">Forgot password?</h1><p className="mb-6 text-sm text-slate-600">Enter your account email to receive a reset link.</p><form onSubmit={submit} className="space-y-4"><input className="w-full rounded-lg border p-3" type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="Email address" required/><button disabled={busy} className="w-full rounded-lg bg-teal-700 p-3 font-semibold text-white">{busy?'Sending…':'Send reset link'}</button></form>{message&&<p className="mt-4 text-sm text-teal-700">{message}</p>}{error&&<p className="mt-4 text-sm text-red-600">{error}</p>}<Link className="mt-6 inline-block text-sm text-teal-700" to="/login">Back to sign in</Link></main>
}
