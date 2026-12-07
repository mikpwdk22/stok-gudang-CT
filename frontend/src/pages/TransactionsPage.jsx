import { useCallback, useEffect, useState } from 'react'
import apiClient from '../api/client'

const PAGE_SIZE = 50

const TYPE_OPTIONS = [
  { value: '', label: 'Semua Tipe' },
  { value: 'stock_in', label: 'Barang Masuk' },
  { value: 'stock_out', label: 'Barang Keluar' },
  { value: 'opening_stock', label: 'Stok Awal' },
  { value: 'stock_adjustment', label: 'Penyesuaian (Opname)' },
]

const TYPE_BADGE = {
  stock_in: { label: 'Masuk', cls: 'bg-emerald-50 text-emerald-700 border border-emerald-200' },
  stock_out: { label: 'Keluar', cls: 'bg-red-50 text-red-700 border border-red-200' },
  opening_stock: { label: 'Stok Awal', cls: 'bg-blue-50 text-blue-700 border border-blue-200' },
  stock_adjustment: { label: 'Penyesuaian', cls: 'bg-amber-50 text-amber-700 border border-amber-200' },
}

function formatDateTime(iso) {
  if (!iso) return '—'
  return new Date(iso).toLocaleString('id-ID', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export default function TransactionsPage() {
  const [transactions, setTransactions] = useState([])
  const [totalCount, setTotalCount] = useState(0)
  const [offset, setOffset] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [typeInput, setTypeInput] = useState('')
  const [fromInput, setFromInput] = useState('')
  const [toInput, setToInput] = useState('')
  const [filters, setFilters] = useState({ type: '', from: '', to: '' })

  const fetchTransactions = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const params = { limit: PAGE_SIZE, offset }
      if (filters.type) params.type = filters.type
      if (filters.from) params.from = filters.from
      if (filters.to) params.to = filters.to

      const res = await apiClient.get('/api/transactions', { params })
      setTransactions(res.data?.data ?? [])
      setTotalCount(res.data?.total_count ?? 0)
    } catch (err) {
      setError(err.response?.data?.error || 'Gagal memuat riwayat transaksi.')
    } finally {
      setLoading(false)
    }
  }, [filters, offset])

  useEffect(() => {
    fetchTransactions()
  }, [fetchTransactions])

  const handleApplyFilter = (e) => {
    e.preventDefault()
    setOffset(0)
    setFilters({ type: typeInput, from: fromInput, to: toInput })
  }

  const handleResetFilter = () => {
    setTypeInput('')
    setFromInput('')
    setToInput('')
    setOffset(0)
    setFilters({ type: '', from: '', to: '' })
  }

  const hasPrev = offset > 0
  const hasNext = offset + PAGE_SIZE < totalCount
  const startItem = totalCount === 0 ? 0 : offset + 1
  const endItem = Math.min(offset + PAGE_SIZE, totalCount)

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-[#1d5fa7]">
          CTSTOCK / WAREHOUSE
        </p>
        <h2 className="text-2xl font-bold text-slate-900 mt-1">Riwayat Transaksi</h2>
        <p className="text-sm text-slate-500 mt-0.5">
          Lihat siapa yang memindahkan stok, kapan, dan alasannya.
        </p>
      </div>

      {error && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 text-sm font-medium text-amber-800">
          {error}
        </div>
      )}

      {/* Main Card */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        {/* Filters */}
        <form
          onSubmit={handleApplyFilter}
          className="p-5 border-b border-slate-100 grid grid-cols-1 sm:grid-cols-12 gap-4 items-end"
        >
          <div className="sm:col-span-4">
            <label htmlFor="tx-type" className="block text-xs font-semibold text-slate-600 mb-1.5">
              Tipe
            </label>
            <select
              id="tx-type"
              value={typeInput}
              onChange={(e) => setTypeInput(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 bg-white focus:outline-none focus:border-[#1d5fa7]"
            >
              {TYPE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-3">
            <label htmlFor="tx-from" className="block text-xs font-semibold text-slate-600 mb-1.5">
              Dari
            </label>
            <input
              id="tx-from"
              type="date"
              value={fromInput}
              onChange={(e) => setFromInput(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-[#1d5fa7]"
            />
          </div>

          <div className="sm:col-span-3">
            <label htmlFor="tx-to" className="block text-xs font-semibold text-slate-600 mb-1.5">
              Sampai
            </label>
            <input
              id="tx-to"
              type="date"
              value={toInput}
              onChange={(e) => setToInput(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-[#1d5fa7]"
            />
          </div>

          <div className="sm:col-span-2 flex gap-2">
            <button
              type="submit"
              className="flex-1 py-2.5 px-4 rounded-lg bg-[#1d5fa7] hover:bg-[#174d8a] text-white text-sm font-semibold transition-colors"
            >
              Filter
            </button>
            <button
              type="button"
              onClick={handleResetFilter}
              className="py-2.5 px-3 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-sm font-semibold"
            >
              Reset
            </button>
          </div>
        </form>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 text-xs font-semibold">
                <th className="px-5 py-3">Tanggal & Waktu</th>
                <th className="px-4 py-3">Tipe</th>
                <th className="px-4 py-3">Oleh</th>
                <th className="px-4 py-3">Keterangan</th>
                <th className="px-5 py-3">Barang & Jumlah</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-5 py-10 text-center text-slate-400">
                    Memuat riwayat transaksi...
                  </td>
                </tr>
              ) : transactions.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-10 text-center text-slate-400">
                    Tidak ada transaksi untuk ditampilkan.
                  </td>
                </tr>
              ) : (
                transactions.map((tx) => {
                  const badge = TYPE_BADGE[tx.transaction_type] ?? {
                    label: tx.transaction_type || '—',
                    cls: 'bg-slate-100 text-slate-700',
                  }
                  const isOut = tx.transaction_type === 'stock_out'
                  return (
                    <tr key={tx.id} className="hover:bg-slate-50/70 align-top">
                      <td className="px-5 py-3.5 text-slate-600 whitespace-nowrap">
                        {formatDateTime(tx.transaction_date || tx.created_at)}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span className={`inline-block px-2.5 py-0.5 rounded text-xs font-semibold ${badge.cls}`}>
                          {badge.label}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-slate-900 whitespace-nowrap">
                        {tx.user_full_name || '—'}
                      </td>
                      <td className="px-4 py-3.5 text-slate-600">
                        {tx.notes || '—'}
                      </td>
                      <td className="px-5 py-3.5">
                        {tx.items && tx.items.length > 0 ? (
                          <ul className="space-y-1">
                            {tx.items.map((item, idx) => (
                              <li key={idx} className="text-slate-900">
                                <span className="font-semibold">
                                  {item.product_name || `Produk #${item.product_id}`}
                                </span>{' '}
                                <span className={`font-semibold ${isOut ? 'text-red-600' : 'text-emerald-700'}`}>
                                  ({isOut ? '-' : '+'}{item.quantity} {item.unit_snapshot || ''})
                                </span>
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="px-5 py-3.5 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
          <span>
            Menampilkan {startItem}–{endItem} dari {totalCount.toLocaleString('id-ID')}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={!hasPrev}
              onClick={() => setOffset((prev) => Math.max(0, prev - PAGE_SIZE))}
              className="px-3.5 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 font-semibold hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Sebelumnya
            </button>
            <button
              type="button"
              disabled={!hasNext}
              onClick={() => setOffset((prev) => prev + PAGE_SIZE)}
              className="px-3.5 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 font-semibold hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Berikutnya
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
