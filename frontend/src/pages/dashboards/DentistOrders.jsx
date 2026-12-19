
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Plus,
  Search,
  RefreshCw,
  Eye,
  X,
  Package,
  Clock,
  CheckCircle,
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  MapPin,
  Phone,
  Mail,
  Check
} from 'lucide-react'

import {
  getDentistOrders,
  createDentistOrder,
  cancelDentistOrder,
  getDentistOrderDetails,
  getPatients,
  getAvailableMaterials,
  matchLabsByMaterials
} from '../../api/dentistApi'

import ToothSelector from '../../components/ToothSelector'
import api from '../../api/axios'

const statusStyles = {
  PENDING: 'bg-yellow-100 text-yellow-700',
  ACCEPTED: 'bg-blue-100 text-blue-700',
  IN_PROGRESS: 'bg-purple-100 text-purple-700',
  READY: 'bg-green-100 text-green-700',
  DELIVERED: 'bg-emerald-100 text-emerald-700',
  CANCELLED: 'bg-red-100 text-red-700'
}

const statusLabels = {
  PENDING: 'Pending',
  ACCEPTED: 'Accepted',
  IN_PROGRESS: 'In Progress',
  READY: 'Ready',
  DELIVERED: 'Delivered',
  CANCELLED: 'Cancelled'
}

const getErrorMessage = (error) => {
  const data = error.response?.data

  if (!data) return error.message || 'Something went wrong. Please try again.'
  if (typeof data.message === 'string') return data.message
  if (typeof data.detail === 'string') return data.detail

  if (typeof data === 'object') {
    return Object.entries(data)
      .map(([key, value]) => {
        const message = Array.isArray(value)
          ? value.join(', ')
          : String(value)
        return `${key}: ${message}`
      })
      .join(' | ')
  }

  return 'Something went wrong. Please try again.'
}

const formatMoney = (amount) =>
  Number(amount || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })

function DentistOrders() {
  const navigate = useNavigate()
  const [orders, setOrders] = useState([])
  const [patients, setPatients] = useState([])
  const [materials, setMaterials] = useState([])

  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [loadingFormData, setLoadingFormData] = useState(false)
  const [matchingLabs, setMatchingLabs] = useState(false)

  const [search, setSearch] = useState('')
  const [showCreate, setShowCreate] = useState(false)
  const [selectedOrder, setSelectedOrder] = useState(null)

  const [step, setStep] = useState(1)
  const [patientId, setPatientId] = useState('')
  const [selectedTeeth, setSelectedTeeth] = useState([])
  const [assignments, setAssignments] = useState({})
  const [note, setNote] = useState('')

  const [matchedLabs, setMatchedLabs] = useState([])
  const [selectedLabId, setSelectedLabId] = useState('')

  const [cancelOrderId, setCancelOrderId] = useState(null)
  const [cancelReason, setCancelReason] = useState('')

  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const loadOrders = async () => {
    try {
      setLoading(true)
      const data = await getDentistOrders()
      setOrders(Array.isArray(data) ? data : [])
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  const loadFormData = async () => {
    try {
      setLoadingFormData(true)

      const [patientData, materialData] = await Promise.all([
        getPatients(),
        getAvailableMaterials()
      ])

      setPatients(Array.isArray(patientData) ? patientData : [])
      setMaterials(Array.isArray(materialData) ? materialData : [])
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setLoadingFormData(false)
    }
  }

  useEffect(() => {
    loadOrders()
    loadFormData()
  }, [])

  const resetForm = () => {
    setStep(1)
    setPatientId('')
    setSelectedTeeth([])
    setAssignments({})
    setNote('')
    setMatchedLabs([])
    setSelectedLabId('')
    setError('')
  }

  const openCreateForm = () => {
    resetForm()
    setShowCreate(true)
  }

  const closeCreateForm = () => {
    setShowCreate(false)
    resetForm()
  }

  const handleTeethChange = (teeth) => {
    setSelectedTeeth(teeth)

    setAssignments((previous) => {
      const updated = {}

      teeth.forEach((tooth) => {
        updated[tooth] = previous[tooth] || ''
      })

      return updated
    })

    setMatchedLabs([])
    setSelectedLabId('')
  }

  const updateToothMaterial = (tooth, materialId) => {
    setAssignments((previous) => ({
      ...previous,
      [tooth]: materialId
    }))

    setMatchedLabs([])
    setSelectedLabId('')
  }

  const goToMaterialStep = () => {
    setError('')

    if (!patientId) {
      setError('Please select a patient.')
      return
    }

    if (!selectedTeeth.length) {
      setError('Please select at least one tooth.')
      return
    }

    setStep(2)
  }

  const findMatchingLabs = async () => {
    setError('')

    const incomplete = selectedTeeth.filter(
      (tooth) => !assignments[tooth]
    )

    if (incomplete.length) {
      setError(
        `Please select a material for tooth ${incomplete.join(', ')}.`
      )
      return
    }

    const items = selectedTeeth.map((tooth) => ({
      material: Number(assignments[tooth]),
      quantity: 1
    }))

    try {
      setMatchingLabs(true)

      const response = await matchLabsByMaterials(items)

      setMatchedLabs(response.labs || [])
      setSelectedLabId('')

      if (!response.labs?.length) {
        setError(
          'No laboratory offers all selected materials. Try different materials.'
        )
        return
      }

      setStep(3)
    } catch (err) {
      setError(getErrorMessage(err))
    } finally {
      setMatchingLabs(false)
    }
  }

  const selectedLab = matchedLabs.find(
    (lab) => String(lab.lab_id) === String(selectedLabId)
  )

  const handleCreateOrder = async () => {
    setError('')
    setSuccess('')

    if (!patientId || !selectedLabId || !selectedLab) {
      setError('Please select a patient and a matching laboratory.')
      return
    }

    const payload = {
      patient: Number(patientId),
      lab: Number(selectedLabId),
      note,
      items: selectedTeeth.map((tooth) => ({
        material: Number(assignments[tooth]),
        tooth_number: String(tooth),
        quantity: 1
      }))
    }

    try {
      setSubmitting(true)

      await createDentistOrder(payload)

      setSuccess('Order created successfully.')
      setShowCreate(false)
      resetForm()
      await loadOrders()

      const subscriptionResponse = await api.get('/subscriptions/my/', {
        headers: { Authorization: `Bearer ${sessionStorage.getItem('accessToken')}` },
      })
      if (Number(subscriptionResponse.data.orders_remaining) <= 0) {
        navigate('/subscription')
      }
    } catch (err) {
      const responseData = err.response?.data || {}
      const errorText = String(
        responseData.message || responseData.detail || ''
      ).toLowerCase()

      const isQuotaError =
        responseData.code === 'SUBSCRIPTION_QUOTA_EXHAUSTED' ||
        (
          err.response?.status === 403 &&
          (
            errorText.includes('subscription') ||
            errorText.includes('order limit') ||
            errorText.includes('quota')
          )
        )

      if (isQuotaError) {
        setShowCreate(false)
        setError('')
        navigate('/subscription', { replace: true })
        return
      }

      setError(getErrorMessage(err))
    } finally {
      setSubmitting(false)
    }
  }

  const handleViewOrder = async (id) => {
    setError('')

    try {
      const data = await getDentistOrderDetails(id)
      setSelectedOrder(data)
    } catch (err) {
      setError(getErrorMessage(err))
    }
  }

  const handleCancelOrder = async (event) => {
    event.preventDefault()
    setError('')

    if (!cancelReason.trim()) {
      setError('Please enter a cancellation reason.')
      return
    }

    try {
      await cancelDentistOrder(cancelOrderId, cancelReason)

      setCancelOrderId(null)
      setCancelReason('')
      setSuccess('Order cancelled successfully.')

      await loadOrders()
    } catch (err) {
      setError(getErrorMessage(err))
    }
  }

  const filteredOrders = orders.filter((order) => {
    const patient = patients.find(
      (item) => item.id === order.patient
    )

    const text = [
      order.id,
      patient?.name,
      order.status
    ].join(' ').toLowerCase()

    return text.includes(search.toLowerCase())
  })

  const formatDate = (date) => {
    if (!date) return 'Not set'
    return new Date(date).toLocaleDateString('en-IN')
  }

  const getPatientName = (id) => {
    return patients.find(
      (patient) => patient.id === id
    )?.name || `Patient #${id}`
  }

  const getMaterialName = (id) => {
    return materials.find(
      (material) => material.id === Number(id)
    )?.name || `Material #${id}`
  }

  const selectedPatient = patients.find(
    (patient) => String(patient.id) === String(patientId)
  )

  return (
    <div className="space-y-6">

      {/* PAGE HEADER */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">
            Orders
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Create and track your dental laboratory orders.
          </p>
        </div>

        <button
          onClick={openCreateForm}
          className="flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
        >
          <Plus size={18} />
          Create Order
        </button>
      </div>

      {/* MESSAGES */}
      {error && !showCreate && (
        <div className="flex items-start justify-between gap-3 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          <span>{error}</span>
          <button onClick={() => setError('')}>
            <X size={18} />
          </button>
        </div>
      )}

      {success && (
        <div className="flex items-center justify-between rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
          <span>{success}</span>
          <button onClick={() => setSuccess('')}>
            <X size={18} />
          </button>
        </div>
      )}

      {/* STATISTICS */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-gray-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-gray-500">Total Orders</p>
            <Package className="text-blue-600" size={21} />
          </div>
          <p className="mt-3 text-2xl font-bold text-gray-800">
            {orders.length}
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-gray-500">Pending Orders</p>
            <Clock className="text-yellow-600" size={21} />
          </div>
          <p className="mt-3 text-2xl font-bold text-gray-800">
            {orders.filter(
              (order) => order.status === 'PENDING'
            ).length}
          </p>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <p className="text-sm text-gray-500">Delivered Orders</p>
            <CheckCircle className="text-green-600" size={21} />
          </div>
          <p className="mt-3 text-2xl font-bold text-gray-800">
            {orders.filter(
              (order) => order.status === 'DELIVERED'
            ).length}
          </p>
        </div>
      </div>

      {/* ORDERS TABLE */}
      <div className="rounded-xl border border-gray-200 bg-white">
        <div className="flex flex-col gap-3 border-b border-gray-100 p-4 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="font-semibold text-gray-800">
            All Orders
          </h2>

          <div className="flex gap-2">
            <div className="relative flex-1 sm:w-64">
              <Search
                className="absolute left-3 top-2.5 text-gray-400"
                size={17}
              />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search orders..."
                className="w-full rounded-lg border border-gray-200 py-2 pl-9 pr-3 text-sm outline-none focus:border-blue-500"
              />
            </div>

            <button
              onClick={loadOrders}
              className="rounded-lg border border-gray-200 p-2 text-gray-600 hover:bg-gray-50"
              title="Refresh orders"
            >
              <RefreshCw size={18} />
            </button>
          </div>
        </div>

        {loading ? (
          <div className="p-10 text-center text-sm text-gray-500">
            Loading orders...
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="p-10 text-center">
            <Package
              className="mx-auto mb-3 text-gray-300"
              size={40}
            />
            <p className="font-medium text-gray-700">
              No orders found
            </p>
            <p className="mt-1 text-sm text-gray-500">
              Create your first order to get started.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[750px] text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                <tr>
                  <th className="px-5 py-3">Order</th>
                  <th className="px-5 py-3">Patient</th>
                  <th className="px-5 py-3">Laboratory</th>
                  <th className="px-5 py-3">Date</th>
                  <th className="px-5 py-3">Amount</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100">
                {filteredOrders.map((order) => (
                  <tr key={order.id} className="hover:bg-gray-50">
                    <td className="px-5 py-4 font-semibold text-gray-800">
                      #{order.id}
                    </td>

                    <td className="px-5 py-4 text-gray-700">
                      {getPatientName(order.patient)}
                    </td>

                    <td className="px-5 py-4 text-gray-700">
                      {order.lab_name || order.lab?.lab_profile?.lab_name || `Lab #${order.lab}`}
                    </td>

                    <td className="px-5 py-4 text-gray-600">
                      {formatDate(order.created_at)}
                    </td>

                    <td className="px-5 py-4 font-medium text-gray-800">
                      ₹{formatMoney(order.total_amount)}
                    </td>

                    <td className="px-5 py-4">
                      <span className={`rounded-full px-3 py-1 text-xs font-semibold ${statusStyles[order.status] || 'bg-gray-100 text-gray-600'}`}>
                        {statusLabels[order.status] || order.status}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <button
                          onClick={() => handleViewOrder(order.id)}
                          className="text-blue-600 hover:text-blue-800"
                          title="View details"
                        >
                          <Eye size={18} />
                        </button>

                        {order.status === 'PENDING' && (
                          <button
                            onClick={() => {
                              setCancelOrderId(order.id)
                              setCancelReason('')
                              setError('')
                            }}
                            className="text-red-600 hover:text-red-800"
                            title="Cancel order"
                          >
                            <X size={18} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* CREATE ORDER WIZARD */}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-3">
          <div className="flex max-h-[95vh] w-full max-w-5xl flex-col overflow-hidden rounded-xl bg-white shadow-xl">

            {/* WIZARD HEADER */}
            <div className="flex items-center justify-between border-b p-5">
              <div>
                <h2 className="text-lg font-bold text-gray-800">
                  Create Dental Order
                </h2>
                <p className="text-sm text-gray-500">
                  Select teeth, assign materials and compare laboratories.
                </p>
              </div>

              <button
                onClick={closeCreateForm}
                className="text-gray-500 hover:text-gray-800"
              >
                <X size={22} />
              </button>
            </div>

            {/* PROGRESS */}
            <div className="grid grid-cols-4 gap-2 border-b px-5 py-4">
              {[
                'Patient & Teeth',
                'Materials',
                'Choose Lab',
                'Review'
              ].map((label, index) => {
                const number = index + 1
                const active = step === number
                const completed = step > number

                return (
                  <div key={label} className="space-y-2">
                    <div className={`h-1.5 rounded-full ${
                      completed || active
                        ? 'bg-blue-600'
                        : 'bg-gray-200'
                    }`} />
                    <p className={`text-center text-xs ${
                      active
                        ? 'font-bold text-blue-700'
                        : 'text-gray-500'
                    }`}>
                      {number}. {label}
                    </p>
                  </div>
                )
              })}
            </div>

            {/* ERROR MESSAGE INSIDE ORDER MODAL */}
            {error && (
              <div className="mx-5 mt-3 flex items-start justify-between gap-3 rounded-lg border border-red-300 bg-red-50 p-4 text-sm font-medium text-red-800">
                <div className="flex items-start gap-2">
                  <AlertCircle size={20} className="shrink-0 text-red-600" />
                  <span>{error}</span>
                </div>

                <button
                  type="button"
                  onClick={() => setError('')}
                  className="shrink-0 text-red-600 hover:text-red-900"
                >
                  <X size={18} />
                </button>
              </div>
            )}

            <div className="flex-1 space-y-5 overflow-y-auto p-5">

              {/* STEP 1: PATIENT AND TEETH */}
              {step === 1 && (
                <>
                  <div>
                    <h3 className="font-semibold text-gray-800">
                      1. Select Patient
                    </h3>

                    <select
                      value={patientId}
                      onChange={(event) => setPatientId(event.target.value)}
                      className="mt-2 w-full rounded-lg border border-gray-300 p-3 text-sm"
                    >
                      <option value="">Choose patient</option>
                      {patients.map((patient) => (
                        <option key={patient.id} value={patient.id}>
                          {patient.name} - {patient.mobile}
                        </option>
                      ))}
                    </select>

                    {patients.length === 0 && (
                      <p className="mt-2 text-sm text-red-500">
                        Add a patient before creating an order.
                      </p>
                    )}
                  </div>

                  <div className="border-t pt-5">
                    <h3 className="font-semibold text-gray-800">
                      2. Select Teeth
                    </h3>

                    <p className="mt-1 text-sm text-gray-500">
                      Select one or multiple teeth using the FDI numbering system.
                    </p>

                    <div className="mt-4">
                      <ToothSelector
                        selectedTeeth={selectedTeeth}
                        onChange={handleTeethChange}
                      />
                    </div>

                    <p className="mt-3 text-sm font-medium text-blue-700">
                      {selectedTeeth.length} teeth selected
                    </p>
                  </div>
                </>
              )}

              {/* STEP 2: MATERIAL ASSIGNMENT */}
              {step === 2 && (
                <>
                  <div>
                    <h3 className="font-semibold text-gray-800">
                      Assign Material to Each Tooth
                    </h3>
                    <p className="mt-1 text-sm text-gray-500">
                      Each tooth can have a different material.
                    </p>
                  </div>

                  <div className="overflow-x-auto rounded-lg border">
                    <table className="w-full min-w-[500px] text-left text-sm">
                      <thead className="bg-gray-50 text-gray-600">
                        <tr>
                          <th className="px-4 py-3">Tooth</th>
                          <th className="px-4 py-3">Material</th>
                        </tr>
                      </thead>

                      <tbody className="divide-y">
                        {selectedTeeth.map((tooth) => (
                          <tr key={tooth}>
                            <td className="px-4 py-3 font-semibold text-gray-800">
                              Tooth {tooth}
                            </td>

                            <td className="px-4 py-3">
                              <select
                                value={assignments[tooth] || ''}
                                onChange={(event) =>
                                  updateToothMaterial(
                                    tooth,
                                    event.target.value
                                  )
                                }
                                className="w-full rounded-lg border border-gray-300 p-2.5"
                              >
                                <option value="">Choose material</option>

                                {materials.map((material) => (
                                  <option
                                    key={material.id}
                                    value={material.id}
                                  >
                                    {material.name}
                                  </option>
                                ))}
                              </select>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {materials.length === 0 && (
                    <p className="rounded-lg bg-yellow-50 p-3 text-sm text-yellow-800">
                      No active materials are available.
                    </p>
                  )}
                </>
              )}

              {/* STEP 3: LAB COMPARISON */}
              {step === 3 && (
                <>
                  <div>
                    <h3 className="font-semibold text-gray-800">
                      Matching Laboratories
                    </h3>
                    <p className="mt-1 text-sm text-gray-500">
                      Only labs offering every selected material are displayed.
                    </p>
                  </div>

                  {matchedLabs.length === 0 ? (
                    <p className="rounded-lg bg-yellow-50 p-4 text-sm text-yellow-800">
                      No matching laboratories found.
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                      {matchedLabs.map((lab) => {
                        const selected =
                          String(selectedLabId) === String(lab.lab_id)

                        return (
                          <button
                            type="button"
                            key={lab.lab_id}
                            onClick={() => setSelectedLabId(String(lab.lab_id))}
                            className={`rounded-xl border p-4 text-left transition ${
                              selected
                                ? 'border-blue-600 bg-blue-50 ring-2 ring-blue-100'
                                : 'border-gray-200 hover:border-blue-300'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-3">
                              <div>
                                <h4 className="font-bold text-gray-800">
                                  {lab.lab_name}
                                </h4>
                                <p className="mt-1 text-sm text-gray-500">
                                  {lab.contact_name}
                                </p>
                              </div>

                              {selected && (
                                <CheckCircle
                                  className="text-blue-600"
                                  size={22}
                                />
                              )}
                            </div>

                            <div className="mt-3 space-y-1 text-xs text-gray-500">
                              <p className="flex items-center gap-2">
                                <MapPin size={14} />
                                {[lab.address, lab.city, lab.state]
                                  .filter(Boolean)
                                  .join(', ')}
                              </p>
                              <p className="flex items-center gap-2">
                                <Phone size={14} />
                                {lab.mobile || 'Not provided'}
                              </p>
                              <p className="flex items-center gap-2">
                                <Mail size={14} />
                                {lab.email}
                              </p>
                            </div>

                            <div className="mt-4 border-t pt-3">
                              <p className="mb-2 text-xs font-semibold uppercase text-gray-500">
                                Material Price Breakdown
                              </p>

                              {lab.items.map((item) => (
                                <div
                                  key={item.material_id}
                                  className="flex justify-between gap-3 py-1 text-sm"
                                >
                                  <span className="text-gray-600">
                                    {item.material_name} × {item.quantity}
                                  </span>
                                  <span className="font-medium text-gray-800">
                                    ₹{formatMoney(item.line_total)}
                                  </span>
                                </div>
                              ))}

                              <div className="mt-3 flex justify-between border-t pt-3">
                                <span className="font-semibold text-gray-700">
                                  Total
                                </span>
                                <span className="text-lg font-bold text-blue-700">
                                  ₹{formatMoney(lab.total_price)}
                                </span>
                              </div>
                            </div>

                            {selected && (
                              <div className="mt-3 flex items-center justify-center gap-2 rounded-lg bg-blue-600 py-2 text-sm font-semibold text-white">
                                <Check size={16} />
                                Selected Laboratory
                              </div>
                            )}
                          </button>
                        )
                      })}
                    </div>
                  )}
                </>
              )}

              {/* STEP 4: REVIEW */}
              {step === 4 && (
                <>
                  <div>
                    <h3 className="font-semibold text-gray-800">
                      Review Your Order
                    </h3>
                    <p className="mt-1 text-sm text-gray-500">
                      Check the details before submitting.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="rounded-lg bg-gray-50 p-4">
                      <p className="text-xs text-gray-500">Patient</p>
                      <p className="mt-1 font-semibold text-gray-800">
                        {selectedPatient?.name}
                      </p>
                    </div>

                    <div className="rounded-lg bg-gray-50 p-4">
                      <p className="text-xs text-gray-500">Laboratory</p>
                      <p className="mt-1 font-semibold text-gray-800">
                        {selectedLab?.lab_name}
                      </p>
                    </div>
                  </div>

                  <div className="overflow-x-auto rounded-lg border">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-4 py-3">Tooth</th>
                          <th className="px-4 py-3">Material</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y">
                        {selectedTeeth.map((tooth) => (
                          <tr key={tooth}>
                            <td className="px-4 py-3 font-medium">
                              {tooth}
                            </td>
                            <td className="px-4 py-3">
                              {getMaterialName(assignments[tooth])}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {selectedLab && (
                    <div className="rounded-xl border border-blue-200 bg-blue-50 p-4">
                      <p className="text-sm font-semibold text-gray-700">
                        Selected Lab Total
                      </p>
                      <p className="mt-1 text-2xl font-bold text-blue-700">
                        ₹{formatMoney(selectedLab.total_price)}
                      </p>
                    </div>
                  )}

                  <div>
                    <label className="mb-1 block text-sm font-medium text-gray-700">
                      Note for Laboratory
                    </label>
                    <textarea
                      value={note}
                      onChange={(event) => setNote(event.target.value)}
                      rows={3}
                      placeholder="Add instructions for the laboratory..."
                      className="w-full rounded-lg border border-gray-300 p-3 text-sm"
                    />
                  </div>
                </>
              )}
            </div>

            {/* WIZARD FOOTER */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t bg-gray-50 p-4">
              <button
                type="button"
                onClick={() => {
                  if (step === 1) {
                    closeCreateForm()
                  } else {
                    setError('')
                    setStep((previous) => previous - 1)
                  }
                }}
                className="flex items-center gap-2 rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-white"
              >
                <ArrowLeft size={16} />
                {step === 1 ? 'Cancel' : 'Back'}
              </button>

              {step === 1 && (
                <button
                  type="button"
                  disabled={loadingFormData || patients.length === 0}
                  onClick={goToMaterialStep}
                  className="flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  Next: Materials
                  <ArrowRight size={16} />
                </button>
              )}

              {step === 2 && (
                <button
                  type="button"
                  disabled={matchingLabs || materials.length === 0}
                  onClick={findMatchingLabs}
                  className="flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  {matchingLabs ? 'Finding Labs...' : 'Find Matching Labs'}
                  <ArrowRight size={16} />
                </button>
              )}

              {step === 3 && (
                <button
                  type="button"
                  disabled={!selectedLabId}
                  onClick={() => {
                    setError('')
                    setStep(4)
                  }}
                  className="flex items-center gap-2 rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  Review Order
                  <ArrowRight size={16} />
                </button>
              )}

              {step === 4 && (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleCreateOrder}
                  className="rounded-lg bg-green-600 px-5 py-2 text-sm font-semibold text-white hover:bg-green-700 disabled:opacity-50"
                >
                  {submitting ? 'Submitting...' : 'Confirm & Create Order'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ORDER DETAILS */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b p-5">
              <h2 className="text-lg font-bold text-gray-800">
                Order #{selectedOrder.id}
              </h2>
              <button onClick={() => setSelectedOrder(null)}>
                <X size={22} />
              </button>
            </div>

            <div className="space-y-4 p-5">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-gray-500">Patient</p>
                  <p className="mt-1 font-semibold text-gray-800">
                    {getPatientName(selectedOrder.patient)}
                  </p>
                </div>

                <div>
                  <p className="text-gray-500">Laboratory</p>
                  <p className="mt-1 font-semibold text-gray-800">
                    Lab #{selectedOrder.lab}
                  </p>
                </div>

                <div>
                  <p className="text-gray-500">Status</p>
                  <span className={`mt-1 inline-block rounded-full px-3 py-1 text-xs font-semibold ${statusStyles[selectedOrder.status] || 'bg-gray-100 text-gray-600'}`}>
                    {statusLabels[selectedOrder.status] || selectedOrder.status}
                  </span>
                </div>

                <div>
                  <p className="text-gray-500">Expected Delivery</p>
                  <p className="mt-1 font-semibold text-gray-800">
                    {formatDate(selectedOrder.expected_delivery)}
                  </p>
                </div>
              </div>

              <div className="border-t pt-4">
                <h3 className="mb-3 font-semibold text-gray-800">
                  Order Items
                </h3>

                <div className="space-y-2">
                  {(selectedOrder.items || []).map((item) => (
                    <div
                      key={item.id}
                      className="flex justify-between rounded-lg bg-gray-50 p-3 text-sm"
                    >
                      <div>
                        <p className="font-medium text-gray-800">
                          {item.material_name || `Material #${item.material}`}
                        </p>
                        <p className="text-gray-500">
                          Tooth: {item.tooth_number} · Qty: {item.quantity}
                        </p>
                      </div>

                      <p className="font-semibold text-gray-800">
                        ₹{formatMoney(item.price)}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {selectedOrder.note && (
                <div>
                  <p className="text-sm text-gray-500">Note</p>
                  <p className="mt-1 text-sm text-gray-800">
                    {selectedOrder.note}
                  </p>
                </div>
              )}

              {selectedOrder.delay_reason && (
                <div className="rounded-lg bg-yellow-50 p-3 text-sm text-yellow-800">
                  <div className="mb-1 flex items-center gap-2 font-semibold">
                    <AlertCircle size={16} />
                    Delivery Delay
                  </div>
                  {selectedOrder.delay_reason}
                </div>
              )}

              <div className="flex justify-between border-t pt-4">
                <span className="font-semibold text-gray-700">
                  Total Amount
                </span>
                <span className="text-lg font-bold text-gray-900">
                  ₹{formatMoney(selectedOrder.total_amount)}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CANCEL ORDER */}
      {cancelOrderId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form
            onSubmit={handleCancelOrder}
            className="w-full max-w-md space-y-4 rounded-xl bg-white p-5 shadow-xl"
          >
            <h2 className="text-lg font-bold text-gray-800">
              Cancel Order #{cancelOrderId}
            </h2>

            <p className="text-sm text-gray-500">
              Please provide a reason for cancelling this order.
            </p>

            <textarea
              required
              value={cancelReason}
              onChange={(event) => setCancelReason(event.target.value)}
              rows={3}
              placeholder="Enter cancellation reason..."
              className="w-full rounded-lg border border-gray-300 p-3 text-sm"
            />

            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setCancelOrderId(null)}
                className="rounded-lg border border-gray-300 px-4 py-2 text-sm"
              >
                Close
              </button>

              <button
                type="submit"
                className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700"
              >
                Confirm Cancellation
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  )
}

export default DentistOrders
