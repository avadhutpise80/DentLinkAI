
import { useEffect, useState } from 'react'

import {
  getLabMaterials,
  createLabMaterial,
  updateLabMaterial,
  deactivateLabMaterial,
  getLabPricing,
  createLabPrice,
  updateLabPrice
} from '../../api/labApi'

import {
  Package,
  Plus,
  Search,
  Pencil,
  X,
  RefreshCw,
  AlertCircle,
  CheckCircle,
  IndianRupee,
  Power
} from 'lucide-react'

function LabMaterials() {
  const [materials, setMaterials] = useState([])
  const [prices, setPrices] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [search, setSearch] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editingMaterial, setEditingMaterial] = useState(null)

  const [form, setForm] = useState({
    name: '',
    description: '',
    price: ''
  })

  // LOAD MATERIALS AND LAB PRICES
  const fetchData = async () => {
    setLoading(true)
    setError('')

    try {
      const [materialData, priceData] = await Promise.all([
        getLabMaterials(),
        getLabPricing()
      ])

      setMaterials(
        Array.isArray(materialData)
          ? materialData
          : materialData.results || []
      )

      setPrices(
        Array.isArray(priceData)
          ? priceData
          : priceData.results || []
      )
    } catch (err) {
      console.error('Fetch materials error:', err.response?.data || err)

      setError(
        err.response?.data?.detail ||
        err.response?.data?.message ||
        'Unable to load materials and prices.'
      )
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [])

  // CHECK MATERIAL OWNER
  const isGlobalMaterial = (material) => {
    return material?.lab == null
  }

  // FIND THIS LAB'S PRICE FOR A MATERIAL
  const getPriceRecord = (materialId) => {
    return prices.find((item) => {
      const priceMaterialId =
        typeof item.material === 'object'
          ? item.material?.id
          : item.material

      return Number(priceMaterialId) === Number(materialId)
    })
  }

  // RESET FORM
  const resetForm = () => {
    setForm({
      name: '',
      description: '',
      price: ''
    })

    setEditingMaterial(null)
    setShowForm(false)
  }

  // OPEN ADD FORM
  const openAddForm = () => {
    resetForm()
    setError('')
    setSuccess('')
    setShowForm(true)
  }

  // OPEN FORM FOR MATERIAL
  const openEditForm = (material) => {
    const priceRecord = getPriceRecord(material.id)
    const global = isGlobalMaterial(material)

    setEditingMaterial(material)

    setForm({
      name: material.name || '',
      description: material.description || '',
      price: priceRecord?.price ?? ''
    })

    setError('')
    setSuccess('')
    setShowForm(true)
  }

  // ADD OR UPDATE MATERIAL AND LAB PRICE
  const handleSubmit = async (e) => {
    e?.preventDefault()

    if (saving) return

    setError('')
    setSuccess('')

    const priceValue = Number(form.price)

    if (!editingMaterial && !form.name.trim()) {
      setError('Material name is required.')
      return
    }

    if (
      form.price === '' ||
      !Number.isFinite(priceValue) ||
      priceValue <= 0
    ) {
      setError('Enter a valid price greater than zero.')
      return
    }

    setSaving(true)

    try {
      if (editingMaterial) {
        const global = isGlobalMaterial(editingMaterial)

        // GLOBAL MATERIAL:
        // Only create or update this Lab's own price.
        // Never edit the shared catalogue material.

        // LAB-OWNED MATERIAL:
        // Update material details and its price.

        if (!global) {
          const ownerId =
            typeof editingMaterial.lab === 'object'
              ? editingMaterial.lab?.id
              : editingMaterial.lab

          const storedUser = JSON.parse(
            sessionStorage.getItem('user') || 'null'
          )

          const currentUserId = Number(storedUser?.id)

          if (
            Number.isFinite(currentUserId) &&
            currentUserId > 0 &&
            Number(ownerId) !== currentUserId
          ) {
            throw new Error(
              'You cannot edit another laboratory material.'
            )
          }

          await updateLabMaterial(editingMaterial.id, {
            name: form.name.trim(),
            description: form.description.trim()
          })
        }

        // UPDATE OR CREATE THIS LAB'S PRICE
        const existingPrice = getPriceRecord(editingMaterial.id)

        if (existingPrice) {
          await updateLabPrice(existingPrice.id, {
            price: priceValue
          })
        } else {
          await createLabPrice({
            material: editingMaterial.id,
            price: priceValue
          })
        }

        setSuccess(
          global
            ? 'Your laboratory price was saved successfully.'
            : 'Material and laboratory price updated successfully.'
        )

      } else {
        // CREATE NEW LAB MATERIAL
        const material = await createLabMaterial({
          name: form.name.trim(),
          description: form.description.trim()
        })

        // CREATE ITS LAB-SPECIFIC PRICE
        await createLabPrice({
          material: material.id,
          price: priceValue
        })

        setSuccess('Material and price added successfully.')
      }

      resetForm()
      await fetchData()

    } catch (err) {
      console.error('Save material error:', err.response?.data || err)

      const data = err.response?.data

      const firstError =
        data && typeof data === 'object'
          ? Object.values(data).flat()[0]
          : null

      setError(
        err.message ||
        (typeof firstError === 'string' ? firstError : null) ||
        data?.detail ||
        data?.message ||
        'Unable to save material or price.'
      )
    } finally {
      setSaving(false)
    }
  }

  // DEACTIVATE ONLY LAB-OWNED MATERIALS
  const handleDeactivate = async (material) => {
    if (isGlobalMaterial(material)) {
      setError(
        'Shared catalogue materials cannot be deactivated by a Lab.'
      )
      return
    }

    const confirmed = window.confirm(
      `Deactivate "${material.name}"? Existing orders will remain unchanged.`
    )

    if (!confirmed) return

    setError('')
    setSuccess('')

    try {
      await deactivateLabMaterial(material.id)

      setSuccess(`${material.name} has been deactivated.`)

      await fetchData()

    } catch (err) {
      console.error(
        'Deactivate material error:',
        err.response?.data || err
      )

      setError(
        err.response?.data?.detail ||
        err.response?.data?.message ||
        'Unable to deactivate material.'
      )
    }
  }

  // SEARCH
  const filteredMaterials = materials.filter((material) =>
    `${material.name} ${material.description || ''}`
      .toLowerCase()
      .includes(search.toLowerCase())
  )

  const activeCount = materials.filter(
    (material) => material.is_active
  ).length

  // FORMAT PRICE
  const formatPrice = (price) => {
    if (price === undefined || price === null || price === '') {
      return 'Not set'
    }

    return `₹${Number(price).toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })}`
  }

  return (
    <div className="space-y-7">

      {/* PAGE HEADER */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#102a43] sm:text-3xl">
            Materials & Pricing
          </h1>

          <p className="mt-2 text-sm text-slate-500">
            Manage your dental materials and laboratory prices.
          </p>
        </div>

        <button
          type="button"
          onClick={openAddForm}
          className="flex items-center gap-2 rounded-lg bg-teal-700 px-4 py-3 text-sm font-semibold text-white transition hover:bg-teal-800"
        >
          <Plus size={18} />
          Add Material
        </button>
      </div>

      {/* ERROR */}
      {error && (
        <div className="flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle size={19} className="mt-0.5 shrink-0" />
          {error}
        </div>
      )}

      {/* SUCCESS */}
      {success && (
        <div className="flex items-start gap-3 rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-700">
          <CheckCircle size={19} className="mt-0.5 shrink-0" />
          {success}
        </div>
      )}

      {/* SUMMARY CARDS */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">

        <div className="flex items-center gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-teal-100 text-teal-700">
            <Package size={24} />
          </div>

          <div>
            <p className="text-sm text-slate-500">
              Total Materials
            </p>
            <p className="mt-1 text-2xl font-bold text-[#102a43]">
              {loading ? '—' : materials.length}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-green-100 text-green-700">
            <CheckCircle size={24} />
          </div>

          <div>
            <p className="text-sm text-slate-500">
              Active Materials
            </p>
            <p className="mt-1 text-2xl font-bold text-[#102a43]">
              {loading ? '—' : activeCount}
            </p>
          </div>
        </div>

      </div>

      {/* ADD / EDIT / PRICE FORM */}
      {showForm && (
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">

          <div className="mb-6 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-[#102a43]">
                {!editingMaterial
                  ? 'Add New Material'
                  : isGlobalMaterial(editingMaterial)
                    ? 'Set / Update Your Lab Price'
                    : 'Edit Material & Price'}
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                {!editingMaterial
                  ? 'Enter material details and your laboratory price.'
                  : isGlobalMaterial(editingMaterial)
                    ? 'This is a shared catalogue material. Only your laboratory price can be changed.'
                    : 'Update your material details and laboratory price.'}
              </p>
            </div>

            <button
              type="button"
              onClick={resetForm}
              className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
              aria-label="Close form"
            >
              <X size={21} />
            </button>
          </div>

          <form
            onSubmit={handleSubmit}
            className="space-y-5"
            noValidate
          >

            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Material Name
              </label>

              <input
                type="text"
                placeholder="Example: Zirconia"
                value={form.name}
                onChange={(e) =>
                  setForm({
                    ...form,
                    name: e.target.value
                  })
                }
                required={!editingMaterial}
                readOnly={
                  !!editingMaterial &&
                  isGlobalMaterial(editingMaterial)
                }
                className="h-12 w-full rounded-lg border border-slate-300 px-4 text-sm outline-none focus:border-teal-600 focus:ring-4 focus:ring-teal-600/10 read-only:bg-slate-50"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Description
              </label>

              <textarea
                rows={3}
                placeholder="Describe the material..."
                value={form.description}
                onChange={(e) =>
                  setForm({
                    ...form,
                    description: e.target.value
                  })
                }
                readOnly={
                  !!editingMaterial &&
                  isGlobalMaterial(editingMaterial)
                }
                className="w-full rounded-lg border border-slate-300 p-4 text-sm outline-none focus:border-teal-600 focus:ring-4 focus:ring-teal-600/10 read-only:bg-slate-50"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">
                Lab Price (INR ₹)
              </label>

              <div className="flex h-12 items-center gap-3 rounded-lg border border-slate-300 px-4 focus-within:border-teal-600 focus-within:ring-4 focus-within:ring-teal-600/10">
                <IndianRupee size={19} className="text-slate-400" />

                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  placeholder="Enter price"
                  value={form.price}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      price: e.target.value
                    })
                  }
                  required
                  className="h-full w-full bg-transparent text-sm outline-none"
                />
              </div>

              <p className="mt-2 text-xs text-slate-400">
                This is the price your laboratory offers for this material.
              </p>
            </div>

            <div className="flex flex-wrap gap-3">

              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-teal-700 px-6 py-3 text-sm font-semibold text-white hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving
                  ? 'Saving...'
                  : !editingMaterial
                    ? 'Save Material & Price'
                    : isGlobalMaterial(editingMaterial)
                      ? 'Save Lab Price'
                      : 'Update Material & Price'}
              </button>

              <button
                type="button"
                onClick={resetForm}
                className="rounded-lg border border-slate-300 px-6 py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>

            </div>

          </form>
        </div>
      )}

      {/* SEARCH AND REFRESH */}
      <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm">

        <Search size={19} className="text-slate-400" />

        <input
          type="text"
          placeholder="Search materials..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full bg-transparent text-sm outline-none"
        />

        <button
          type="button"
          onClick={fetchData}
          disabled={loading}
          className="text-slate-500 hover:text-teal-700"
          aria-label="Refresh materials"
        >
          <RefreshCw
            size={18}
            className={loading ? 'animate-spin' : ''}
          />
        </button>

      </div>

      {/* MATERIALS TABLE */}
      {loading ? (
        <div className="rounded-xl border border-slate-200 bg-white p-12 text-center text-slate-500">
          Loading materials and prices...
        </div>
      ) : filteredMaterials.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white px-5 py-16 text-center shadow-sm">

          <Package size={42} className="mx-auto mb-4 text-slate-400" />

          <h3 className="text-lg font-bold text-[#102a43]">
            {materials.length === 0
              ? 'No materials added yet'
              : 'No matching materials found'}
          </h3>

          <p className="mt-2 text-sm text-slate-500">
            Add your first material with its laboratory price.
          </p>

        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">

          <div className="overflow-x-auto">

            <table className="w-full min-w-[750px] text-left">

              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-6 py-4">Material</th>
                  <th className="px-6 py-4">Description</th>
                  <th className="px-6 py-4">Lab Price</th>
                  <th className="px-6 py-4">Status</th>
                  <th className="px-6 py-4">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100 text-sm">

                {filteredMaterials.map((material) => {
                  const priceRecord = getPriceRecord(material.id)
                  const global = isGlobalMaterial(material)

                  return (
                    <tr
                      key={material.id}
                      className="transition hover:bg-slate-50"
                    >

                      <td className="px-6 py-4 font-semibold text-slate-800">
                        {material.name}

                        {global && (
                          <span className="ml-2 rounded-full bg-blue-50 px-2 py-1 text-[10px] font-semibold text-blue-700">
                            Shared Catalogue
                          </span>
                        )}
                      </td>

                      <td className="max-w-xs px-6 py-4 text-slate-500">
                        {material.description || '—'}
                      </td>

                      <td className="px-6 py-4 font-semibold text-slate-800">
                        {formatPrice(priceRecord?.price)}
                      </td>

                      <td className="px-6 py-4">
                        {material.is_active ? (
                          <span className="rounded-full bg-green-100 px-3 py-1.5 text-xs font-bold text-green-700">
                            Active
                          </span>
                        ) : (
                          <span className="rounded-full bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-600">
                            Inactive
                          </span>
                        )}
                      </td>

                      <td className="px-6 py-4">

                        <div className="flex items-center gap-2">

                          <button
                            type="button"
                            onClick={() => openEditForm(material)}
                            className="flex items-center gap-1 rounded-lg p-2 text-blue-600 hover:bg-blue-50"
                            title={
                              global
                                ? 'Set or update your lab price'
                                : 'Edit material and price'
                            }
                          >
                            {global ? (
                              <IndianRupee size={17} />
                            ) : (
                              <Pencil size={17} />
                            )}

                            <span className="text-xs font-medium">
                              {global ? 'Set Price' : 'Edit'}
                            </span>
                          </button>

                          {material.is_active && !global && (
                            <button
                              type="button"
                              onClick={() => handleDeactivate(material)}
                              className="rounded-lg p-2 text-red-600 hover:bg-red-50"
                              title="Deactivate material"
                            >
                              <Power size={17} />
                            </button>
                          )}

                        </div>

                      </td>

                    </tr>
                  )
                })}

              </tbody>

            </table>

          </div>

          <div className="border-t border-slate-100 px-6 py-4 text-xs text-slate-500">
            Showing {filteredMaterials.length} of {materials.length} materials
          </div>

        </div>
      )}

    </div>
  )
}

export default LabMaterials
