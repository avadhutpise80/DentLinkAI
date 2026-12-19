
import { useEffect, useMemo, useState } from 'react'
import {
  Search,
  MapPin,
  Phone,
  Mail,
  Building2,
  Package,
  X,
  Loader2
} from 'lucide-react'

import { getLabs, getLabPrices } from '../../api/labApi'

function DentistBrowseLabs() {
  const [labs, setLabs] = useState([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selectedLab, setSelectedLab] = useState(null)
  const [prices, setPrices] = useState([])
  const [pricesLoading, setPricesLoading] = useState(false)
  const [pricesError, setPricesError] = useState('')

  useEffect(() => {
    loadLabs()
  }, [])

  const loadLabs = async () => {
    try {
      setLoading(true)
      setError('')
      const data = await getLabs()
      setLabs(Array.isArray(data) ? data : [])
    } catch (err) {
      setError(
        err.response?.data?.message || 'Unable to load laboratories.'
      )
    } finally {
      setLoading(false)
    }
  }

  const filteredLabs = useMemo(() => {
    const query = search.toLowerCase().trim()

    return labs.filter((lab) =>
      [
        lab.lab_name,
        lab.contact_name,
        lab.city,
        lab.state
      ]
        .filter(Boolean)
        .some((value) => value.toLowerCase().includes(query))
    )
  }, [labs, search])

  const openPrices = async (lab) => {
    setSelectedLab(lab)
    setPrices([])
    setPricesError('')

    try {
      setPricesLoading(true)
      const data = await getLabPrices(lab.id)
      setPrices(Array.isArray(data) ? data : [])
    } catch (err) {
      setPricesError(
        err.response?.data?.message ||
        'Unable to load this laboratory’s prices.'
      )
    } finally {
      setPricesLoading(false)
    }
  }

  const closePrices = () => {
    setSelectedLab(null)
    setPrices([])
    setPricesError('')
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm font-medium text-teal-600">
          DENTIST WORKSPACE
        </p>
        <h1 className="mt-1 text-3xl font-bold text-slate-800">
          Browse Laboratories
        </h1>
        <p className="mt-2 text-slate-500">
          Find dental laboratories and compare their material prices.
        </p>
      </div>

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-md">
          <Search
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            size={19}
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search lab name or city..."
            className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-10 pr-4 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
          />
        </div>

        <div className="text-sm text-slate-500">
          {labs.length} laboratories available
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-16 text-teal-600">
          <Loader2 className="animate-spin" size={30} />
        </div>
      ) : error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-red-700">
          {error}
          <button
            onClick={loadLabs}
            className="ml-3 font-semibold underline"
          >
            Retry
          </button>
        </div>
      ) : filteredLabs.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white py-16 text-center">
          <Building2 className="mx-auto text-slate-300" size={42} />
          <h3 className="mt-3 font-semibold text-slate-700">
            No laboratories found
          </h3>
          <p className="mt-1 text-sm text-slate-500">
            Try another search.
          </p>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filteredLabs.map((lab) => (
            <div
              key={lab.id}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
            >
              <div className="flex items-start gap-3">
                <div className="rounded-xl bg-teal-50 p-3 text-teal-700">
                  <Building2 size={25} />
                </div>

                <div className="min-w-0">
                  <h2 className="font-bold text-slate-800">
                    {lab.lab_name}
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Contact: {lab.contact_name}
                  </p>
                </div>
              </div>

              <div className="mt-5 space-y-3 text-sm text-slate-600">
                <p className="flex items-start gap-2">
                  <MapPin size={17} className="mt-0.5 shrink-0 text-teal-600" />
                  <span>
                    {[lab.address, lab.city, lab.state]
                      .filter(Boolean)
                      .join(', ') || 'Location not provided'}
                  </span>
                </p>

                <p className="flex items-center gap-2 break-all">
                  <Mail size={17} className="shrink-0 text-teal-600" />
                  {lab.email}
                </p>

                <p className="flex items-center gap-2">
                  <Phone size={17} className="shrink-0 text-teal-600" />
                  {lab.mobile || 'Mobile not provided'}
                </p>
              </div>

              <button
                onClick={() => openPrices(lab)}
                className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-teal-600 px-4 py-3 font-semibold text-white transition hover:bg-teal-700"
              >
                <Package size={18} />
                View Materials & Prices
              </button>
            </div>
          ))}
        </div>
      )}

      {selectedLab && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-xl">
            <div className="sticky top-0 flex items-center justify-between border-b bg-white p-5">
              <div>
                <h2 className="text-xl font-bold text-slate-800">
                  {selectedLab.lab_name}
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Material catalogue and prices
                </p>
              </div>

              <button
                onClick={closePrices}
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
              >
                <X size={22} />
              </button>
            </div>

            <div className="p-5">
              {pricesLoading ? (
                <div className="flex justify-center py-12 text-teal-600">
                  <Loader2 className="animate-spin" size={28} />
                </div>
              ) : pricesError ? (
                <p className="rounded-lg bg-red-50 p-4 text-red-700">
                  {pricesError}
                </p>
              ) : prices.length === 0 ? (
                <div className="py-10 text-center">
                  <Package className="mx-auto text-slate-300" size={38} />
                  <p className="mt-3 font-semibold text-slate-700">
                    No material prices available
                  </p>
                  <p className="mt-1 text-sm text-slate-500">
                    This laboratory has not published any prices yet.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b bg-slate-50 text-slate-600">
                        <th className="p-3">Material</th>
                        <th className="p-3 text-right">Price</th>
                      </tr>
                    </thead>
                    <tbody>
                      {prices.map((item) => (
                        <tr
                          key={item.id}
                          className="border-b last:border-0"
                        >
                          <td className="p-3 font-medium text-slate-700">
                            {item.material_name ||
                              item.material?.name ||
                              item.material}
                          </td>
                          <td className="p-3 text-right font-semibold text-teal-700">
                            ₹{item.price}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default DentistBrowseLabs
