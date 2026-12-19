
import { useEffect, useMemo, useState } from 'react'
import {
  Search,
  Plus,
  Pencil,
  Trash2,
  Users,
  X,
  RefreshCw,
  AlertCircle
} from 'lucide-react'

import {
  getPatients,
  createPatient,
  updatePatient,
  deletePatient
} from '../../api/dentistApi'

const emptyForm = {
  name: '',
  age: '',
  gender: '',
  mobile: ''
}

function DentistPatients() {
  const [patients, setPatients] = useState([])
  const [search, setSearch] = useState('')
  const [form, setForm] = useState(emptyForm)
  const [editingId, setEditingId] = useState(null)
  const [showForm, setShowForm] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const loadPatients = async () => {
    try {
      setLoading(true)
      setError('')
      const data = await getPatients()
      setPatients(Array.isArray(data) ? data : data.results || [])
    } catch (err) {
      console.error(err)
      setError(
        err.response?.data?.detail ||
        'Unable to load patients. Please check your login.'
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadPatients()
  }, [])

  const filteredPatients = useMemo(() => {
    const term = search.toLowerCase().trim()

    return patients.filter(patient =>
      patient.name.toLowerCase().includes(term) ||
      patient.mobile.includes(term)
    )
  }, [patients, search])

  const openAddForm = () => {
    setForm(emptyForm)
    setEditingId(null)
    setError('')
    setMessage('')
    setShowForm(true)
  }

  const openEditForm = (patient) => {
    setForm({
      name: patient.name,
      age: String(patient.age),
      gender: patient.gender,
      mobile: patient.mobile
    })
    setEditingId(patient.id)
    setError('')
    setMessage('')
    setShowForm(true)
  }

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value
    })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setMessage('')

    if (!form.name.trim()) {
      setError('Patient name is required.')
      return
    }

    if (!form.age || Number(form.age) < 1 || Number(form.age) > 120) {
      setError('Age must be between 1 and 120.')
      return
    }

    if (!['Male', 'Female', 'Other'].includes(form.gender)) {
      setError('Please select a valid gender.')
      return
    }

    if (!/^\d{10}$/.test(form.mobile)) {
      setError('Enter a valid 10-digit mobile number.')
      return
    }

    const patientData = {
      name: form.name.trim(),
      age: Number(form.age),
      gender: form.gender,
      mobile: form.mobile
    }

    try {
      setSaving(true)

      if (editingId) {
        await updatePatient(editingId, patientData)
        setMessage('Patient updated successfully.')
      } else {
        await createPatient(patientData)
        setMessage('Patient added successfully.')
      }

      setShowForm(false)
      setForm(emptyForm)
      setEditingId(null)
      await loadPatients()
    } catch (err) {
      console.error(err)

      const data = err.response?.data
      const validationMessage = data
        ? Object.entries(data)
            .map(([field, errors]) =>
              `${field}: ${Array.isArray(errors) ? errors.join(', ') : errors}`
            )
            .join(' | ')
        : 'Unable to save patient.'

      setError(validationMessage)
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (patient) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete ${patient.name}?`
    )

    if (!confirmed) return

    try {
      setError('')
      await deletePatient(patient.id)
      setMessage('Patient deleted successfully.')
      await loadPatients()
    } catch (err) {
      console.error(err)
      setError(
        err.response?.data?.message ||
        'Unable to delete patient.'
      )
    }
  }

  return (
    <div className="space-y-6">

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#102a43]">
            Patient Management
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage your dental clinic patients.
          </p>
        </div>

        <button
          onClick={openAddForm}
          className="flex items-center gap-2 rounded-lg bg-teal-600 px-4 py-3 text-sm font-semibold text-white hover:bg-teal-700"
        >
          <Plus size={18} />
          Add Patient
        </button>
      </div>

      {/* Messages */}
      {message && (
        <div className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
          {message}
        </div>
      )}

      {error && (
        <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          <AlertCircle size={18} className="mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Summary and Search */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="rounded-lg bg-blue-100 p-3 text-blue-700">
              <Users size={24} />
            </div>
            <div>
              <p className="text-sm text-slate-500">Total Patients</p>
              <p className="text-2xl font-bold text-[#102a43]">
                {patients.length}
              </p>
            </div>
          </div>

          <div className="relative w-full sm:max-w-sm">
            <Search
              size={18}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="text"
              placeholder="Search name or mobile..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-lg border border-slate-300 py-3 pl-10 pr-4 text-sm outline-none focus:border-teal-500"
            />
          </div>
        </div>
      </div>

      {/* Patient Form */}
      {showForm && (
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-[#102a43]">
              {editingId ? 'Edit Patient' : 'Add New Patient'}
            </h2>

            <button
              onClick={() => setShowForm(false)}
              className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
            >
              <X size={20} />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Patient Name *
                </label>
                <input
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  placeholder="Enter patient name"
                  maxLength={150}
                  required
                  className="w-full rounded-lg border border-slate-300 px-3 py-3 text-sm outline-none focus:border-teal-500"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Age *
                </label>
                <input
                  type="number"
                  name="age"
                  value={form.age}
                  onChange={handleChange}
                  placeholder="Enter age"
                  min="1"
                  max="120"
                  required
                  className="w-full rounded-lg border border-slate-300 px-3 py-3 text-sm outline-none focus:border-teal-500"
                />
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Gender *
                </label>
                <select
                  name="gender"
                  value={form.gender}
                  onChange={handleChange}
                  required
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-3 text-sm outline-none focus:border-teal-500"
                >
                  <option value="">Select gender</option>
                  <option value="Male">Male</option>
                  <option value="Female">Female</option>
                  <option value="Other">Other</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Mobile Number *
                </label>
                <input
                  type="tel"
                  name="mobile"
                  value={form.mobile}
                  onChange={handleChange}
                  placeholder="10-digit mobile number"
                  maxLength={10}
                  required
                  className="w-full rounded-lg border border-slate-300 px-3 py-3 text-sm outline-none focus:border-teal-500"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-[#102a43] px-5 py-3 text-sm font-semibold text-white disabled:opacity-60"
              >
                {saving
                  ? 'Saving...'
                  : editingId
                    ? 'Update Patient'
                    : 'Save Patient'}
              </button>

              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="rounded-lg border border-slate-300 px-5 py-3 text-sm font-medium text-slate-700"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Patient Table */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-200 p-5">
          <h2 className="font-semibold text-[#102a43]">
            Patient Records
          </h2>

          <button
            onClick={loadPatients}
            className="flex items-center gap-2 text-sm text-slate-600 hover:text-teal-700"
          >
            <RefreshCw size={16} />
            Refresh
          </button>
        </div>

        {loading ? (
          <div className="flex items-center justify-center gap-2 p-12 text-slate-500">
            <RefreshCw className="animate-spin" size={18} />
            Loading patients...
          </div>
        ) : filteredPatients.length === 0 ? (
          <div className="p-12 text-center">
            <Users className="mx-auto mb-3 text-slate-300" size={40} />
            <p className="font-medium text-slate-700">
              {search ? 'No matching patients found.' : 'No patients added yet.'}
            </p>
            <p className="mt-1 text-sm text-slate-500">
              Add a patient to get started.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-slate-500">
                <tr>
                  <th className="p-4">ID</th>
                  <th className="p-4">Patient Name</th>
                  <th className="p-4">Age</th>
                  <th className="p-4">Gender</th>
                  <th className="p-4">Mobile</th>
                  <th className="p-4">Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredPatients.map((patient) => (
                  <tr
                    key={patient.id}
                    className="border-t border-slate-100 hover:bg-slate-50"
                  >
                    <td className="p-4">#{patient.id}</td>
                    <td className="p-4 font-medium text-[#102a43]">
                      {patient.name}
                    </td>
                    <td className="p-4">{patient.age}</td>
                    <td className="p-4">{patient.gender}</td>
                    <td className="p-4">{patient.mobile}</td>
                    <td className="p-4">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => openEditForm(patient)}
                          title="Edit patient"
                          className="rounded-lg bg-blue-50 p-2 text-blue-700 hover:bg-blue-100"
                        >
                          <Pencil size={16} />
                        </button>

                        <button
                          onClick={() => handleDelete(patient)}
                          title="Delete patient"
                          className="rounded-lg bg-red-50 p-2 text-red-700 hover:bg-red-100"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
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

export default DentistPatients
