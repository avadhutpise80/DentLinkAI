
import { useEffect, useState } from 'react'
import api from '../../api/axios'
import { useAuth } from '../../context/AuthContext'

const config = () => ({
  headers: {
    Authorization: `Bearer ${sessionStorage.getItem('accessToken')}`,
  },
})

const money = (value) =>
  `₹${Number(value || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`

const safe = (value) =>
  String(value ?? '—').replace(/[&<>"']/g, (char) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[char])

const date = (value) =>
  value ? new Date(value).toLocaleDateString('en-IN') : '—'

export default function Billing() {
  const { user } = useAuth()
  const [orders, setOrders] = useState([])
  const [invoices, setInvoices] = useState({})
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [paymentMethods, setPaymentMethods] = useState({})

  useEffect(() => {
    let active = true

    const loadBilling = async () => {
      try {
        setError('')

        const url = user?.role === 'LAB' ? '/orders/lab/' : '/orders/'
        const { data } = await api.get(url, config())

        const rows = Array.isArray(data) ? data : data.results || []

        if (!active) return
        setOrders(rows)

        const delivered = rows.filter(
          (order) => order.status === 'DELIVERED'
        )

        const results = await Promise.all(
          delivered.map(async (order) => {
            try {
              const response = await api.get(`/billing/${order.id}/`, config())
              return [order.id, response.data]
            } catch {
              return [order.id, null]
            }
          })
        )

        if (active) {
          setInvoices(Object.fromEntries(results.filter((item) => item[1])))
        }
      } catch {
        if (active) setError('Unable to load billing records.')
      }
    }

    if (user?.role) loadBilling()

    return () => {
      active = false
    }
  }, [user?.role])

  const generate = async (id) => {
    setBusy(true)
    setError('')

    try {
      const { data } = await api.get(`/billing/${id}/`, config())
      setInvoices((old) => ({ ...old, [id]: data }))
    } catch (e) {
      setError(
        e.response?.data?.message || 'Invoice could not be generated.'
      )
    } finally {
      setBusy(false)
    }
  }



  const markPaid = async (invoice) => {
    const payment_method = paymentMethods[invoice.id] || 'CASH'
    setBusy(true)
    setError('')
    try {
      const { data } = await api.patch(
        `/billing/${invoice.id}/status/`,
        { status: 'PAID', payment_method },
        config()
      )
      setInvoices((old) => ({ ...old, [invoice.order]: data }))
    } catch (e) {
      setError(e.response?.data?.message || 'Unable to update invoice payment status.')
    } finally {
      setBusy(false)
    }
  }

  const download = (invoice, order) => {
    if (invoice.status !== 'PAID') {
      setError('The invoice can be downloaded only after the Lab marks it as Paid.')
      return
    }
    const w = window.open('', '_blank', 'width=950,height=800')

    if (!w) {
      setError('Please allow pop-ups to print the invoice.')
      return
    }

    const items = Array.isArray(order.items) ? order.items : []

    const invoiceTotal = Number(
      invoice.total_amount ?? order.total_amount ?? 0
    )

    const itemRows = items.length
      ? items.map((item, index) => {
          const quantity = Number(item.quantity || 0)
          const price = Number(item.price || 0)
          const lineTotal = quantity * price

          return `
            <tr>
              <td>${index + 1}</td>
              <td>${safe(item.tooth_number)}</td>
              <td>${safe(item.material_name)}</td>
              <td class="number">${quantity}</td>
              <td class="number">${money(price)}</td>
              <td class="number">${money(lineTotal)}</td>
            </tr>
          `
        }).join('')
      : `
        <tr>
          <td colspan="6" class="empty">
            No dental items found for this order.
          </td>
        </tr>
      `

    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8" />
        <title>${safe(invoice.invoice_number)}</title>

        <style>
          * { box-sizing: border-box; }

          body {
            font-family: Arial, sans-serif;
            color: #1e293b;
            margin: 0;
            padding: 35px;
            background: #fff;
            font-size: 13px;
          }

          .invoice {
            max-width: 850px;
            margin: auto;
          }

          .header {
            display: flex;
            justify-content: space-between;
            align-items: flex-start;
            border-bottom: 3px solid #0f766e;
            padding-bottom: 20px;
          }

          h1 {
            color: #0f766e;
            margin: 0 0 6px;
            font-size: 28px;
          }

          h2 {
            margin: 0 0 8px;
            font-size: 20px;
          }

          h3 {
            color: #0f766e;
            font-size: 14px;
            margin: 0 0 12px;
            text-transform: uppercase;
          }

          .muted {
            color: #64748b;
            line-height: 1.7;
          }

          .invoice-number {
            text-align: right;
          }

          .section {
            margin-top: 26px;
          }

          .details {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 20px;
          }

          .detail-card {
            border: 1px solid #e2e8f0;
            padding: 16px;
            border-radius: 7px;
          }

          .detail-card p {
            margin: 5px 0;
            line-height: 1.5;
          }

          table {
            width: 100%;
            border-collapse: collapse;
            margin-top: 12px;
          }

          th {
            background: #0f766e;
            color: white;
            text-align: left;
            padding: 11px 9px;
          }

          td {
            padding: 11px 9px;
            border-bottom: 1px solid #e2e8f0;
          }

          .number { text-align: right; }
          .empty { text-align: center; color: #64748b; }

          .summary {
            width: 330px;
            margin: 20px 0 0 auto;
          }

          .summary td {
            padding: 9px;
          }

          .grand-total {
            font-size: 17px;
            font-weight: bold;
            color: #0f766e;
          }

          .status {
            display: inline-block;
            padding: 6px 12px;
            border-radius: 20px;
            background: #fef3c7;
            color: #92400e;
            font-weight: bold;
          }

          .footer {
            border-top: 1px solid #e2e8f0;
            margin-top: 35px;
            padding-top: 18px;
            text-align: center;
            color: #64748b;
            line-height: 1.7;
          }

          @media print {
            body { padding: 15px; }
            @page { size: A4; margin: 12mm; }
          }
        </style>
      </head>

      <body>
        <div class="invoice">

          <div class="header">
            <div>
              <h1>DentLinkAI</h1>
              <p class="muted">
                Dental Laboratory Management Platform
              </p>
            </div>

            <div class="invoice-number">
              <h2>INVOICE</h2>
              <strong>${safe(invoice.invoice_number)}</strong>
              <p class="muted">
                Generated: ${safe(new Date(
                  invoice.generated_at || Date.now()
                ).toLocaleString('en-IN'))}
              </p>
            </div>
          </div>

          <div class="section details">

            <div class="detail-card">
              <h3>Dentist Details</h3>
              <p><strong>Name:</strong> ${safe(order.dentist_name)}</p>
              <p><strong>Email:</strong> ${safe(order.dentist_email)}</p>
              <p><strong>Dentist ID:</strong> ${safe(order.dentist)}</p>
            </div>

            <div class="detail-card">
              <h3>Laboratory Details</h3>
              <p><strong>Lab Name:</strong> ${safe(order.lab_name)}</p>
              <p><strong>Email:</strong> ${safe(order.lab_email)}</p>
              <p><strong>Lab ID:</strong> ${safe(order.lab)}</p>
            </div>

          </div>

          <div class="section detail-card">
            <h3>Patient & Order Details</h3>

            <div class="details">
              <div>
                <p><strong>Patient:</strong> ${safe(order.patient_name)}</p>
                <p><strong>Patient ID:</strong> ${safe(order.patient)}</p>
                <p><strong>Order Number:</strong> #${safe(order.id)}</p>
              </div>

              <div>
                <p><strong>Order Date:</strong> ${safe(date(order.created_at))}</p>
                <p><strong>Delivery Date:</strong> ${safe(date(order.delivered_at))}</p>
                <p><strong>Order Status:</strong> ${safe(order.status)}</p>
              </div>
            </div>
          </div>

          <div class="section">
            <h3>Dental Work & Material Details</h3>

            <table>
              <thead>
                <tr>
                  <th>#</th>
                  <th>Tooth No.</th>
                  <th>Material / Work</th>
                  <th class="number">Qty</th>
                  <th class="number">Unit Price</th>
                  <th class="number">Total</th>
                </tr>
              </thead>

              <tbody>
                ${itemRows}
              </tbody>
            </table>
          </div>

          ${order.note ? `
            <div class="section detail-card">
              <h3>Order Notes</h3>
              <p>${safe(order.note)}</p>
            </div>
          ` : ''}

          <table class="summary">
            <tr>
              <td>Subtotal</td>
              <td class="number">${money(invoiceTotal)}</td>
            </tr>
            <tr>
              <td>Tax</td>
              <td class="number">Not specified</td>
            </tr>
            <tr>
              <td class="grand-total">Grand Total</td>
              <td class="number grand-total">${money(invoiceTotal)}</td>
            </tr>
          </table>

          <div class="section">
            <strong>Payment Status:</strong>
            <span class="status">${safe(invoice.status)}</span>
            <p>Payment method: ${safe(invoice.payment_method || '—')}</p>
            <p>Paid date: ${safe(invoice.paid_at ? new Date(invoice.paid_at).toLocaleString('en-IN') : '—')}</p>
          </div>

          <div class="footer">
            <strong>Thank you for using DentLinkAI!</strong>
            <br />
            This invoice is generated electronically.
            <br />
            Payment status is recorded by the assigned laboratory.
          </div>

        </div>

        <script>
          window.onload = function () {
            window.print();
          };
        </script>
      </body>
      </html>
    `

    w.document.open()
    w.document.write(html)
    w.document.close()
  }

  return (
    <section className="rounded-2xl bg-white p-7 shadow-sm">
      <h1 className="text-2xl font-bold text-slate-800">
        Billing & Invoices
      </h1>

      <p className="mb-6 mt-1 text-sm text-slate-500">
        The Lab records offline payments (Cash, UPI or bank transfer). Download is enabled only after the Lab marks an invoice Paid.
      </p>

      {error && (
        <p className="mb-4 text-red-600">{error}</p>
      )}

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-slate-50 text-slate-600">
            <tr>
              {['Order', 'Patient', 'Amount', 'Invoice', 'Payment', 'Action'].map(
                (heading) => (
                  <th className="p-3" key={heading}>{heading}</th>
                )
              )}
            </tr>
          </thead>

          <tbody>
            {orders.map((order) => {
              const invoice = invoices[order.id]

              return (
                <tr className="border-b" key={order.id}>
                  <td className="p-3">
                    #{order.id} · {order.status}
                  </td>

                  <td className="p-3">
                    {order.patient_name || '—'}
                  </td>

                  <td className="p-3">
                    {money(order.total_amount)}
                  </td>

                  <td className="p-3">
                    {invoice?.invoice_number ||
                      (order.status === 'DELIVERED'
                        ? 'Not generated'
                        : 'Available after delivery')}
                  </td>

                  <td className="p-3">
                    <div className={invoice?.status === 'PAID' ? 'font-semibold text-green-700' : 'text-amber-700'}>
                      {invoice?.status || '—'}
                    </div>
                    {invoice?.paid_at && <div className="mt-1 text-xs text-slate-500">{date(invoice.paid_at)} · {invoice.payment_method || '—'}</div>}
                  </td>

                  <td className="p-3">
                    {order.status !== 'DELIVERED' ? '—' : !invoice ? (
                      <button
                        disabled={busy}
                        onClick={() => generate(order.id)}
                        className="rounded bg-teal-700 px-3 py-2 text-white disabled:opacity-50"
                      >
                        Generate invoice
                      </button>
                    ) : (
                      <div className="flex min-w-[190px] flex-col gap-2">
                        {user?.role === 'LAB' && invoice.status !== 'PAID' && (
                          <>
                            <select
                              value={paymentMethods[invoice.id] || 'CASH'}
                              onChange={(e) => setPaymentMethods((old) => ({ ...old, [invoice.id]: e.target.value }))}
                              className="rounded border border-slate-300 px-2 py-2 text-xs"
                            >
                              <option value="CASH">Cash</option>
                              <option value="UPI">UPI</option>
                              <option value="BANK_TRANSFER">Bank transfer</option>
                              <option value="OTHER">Other</option>
                            </select>
                            <button
                              disabled={busy}
                              onClick={() => markPaid(invoice)}
                              className="rounded bg-green-700 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50"
                            >
                              {busy ? 'Saving...' : 'Mark as Paid'}
                            </button>
                          </>
                        )}
                        {invoice.status === 'PAID' ? (
                          <button
                            onClick={() => download(invoice, order)}
                            className="rounded bg-teal-700 px-3 py-2 text-white"
                          >
                            Print / PDF
                          </button>
                        ) : (
                          <span className="text-xs text-amber-700">Download after payment</span>
                        )}
                      </div>
                    )}
                  </td>
                </tr>
              )
            })}

            {!orders.length && (
              <tr>
                <td className="p-4 text-slate-500" colSpan="6">
                  No orders found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <p className="mt-4 text-xs text-slate-500">
        Print / PDF opens your browser's print dialog. Choose Save as PDF.
      </p>
    </section>
  )
}
