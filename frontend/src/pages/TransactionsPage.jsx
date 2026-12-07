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
  stock_in: { label: 'Masuk', cls: 'bg-green-100 text-green-800' },
  stock_out: { label: 'Keluar', cls: 'bg-red-100 text-red-800' },
  opening_stock: { label: 'Stok Awal', cls: 'bg-blue-100 text-blue-800' },
  stock_adjustment: { label: 'Penyesuaian', cls: 'bg-amber-100 text-amber-800' },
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

  // Filter inputs
  const [typeInput, setTypeInput] = useState('')
  const [fromInput, setFromInput] = useState('')
  const [toInput, setToInput] = useState('')

  // Applied filters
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

  const currentPage = Math.floor(offset / PAGE_SIZE) + 1
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE))
  const hasPrev = offset > 0
  const hasNext = offset + PAGE_SIZE < totalCount

  return (
    <div className="space-y-6">
      {/* Filter Bar */}
      <form
        onSubmit={handleApplyFilter}
        className="bg-white rounded-xl border-2 border-gray-300 p-5 flex flex-col lg:flex-row items-stretch lg:items-end gap-4"
      >
        <div className="flex-1">
          <label htmlFor="tx-type" className="block text-sm font-bold text-gray-700 uppercase mb-1.5">
            Tipe Transaksi
          </label>
          <select
            id="tx-type"
            value={typeInput}
            onChange={(e) => setTypeInput(e.target.value)}
            className="w-full px-4 py-3 rounded-lg border-2 border-gray-400 text-base font-medium text-gray-900 bg-white focus:outline-none focus:border-blue-600"
          >
            {TYPE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div className="sm:w-52">
          <label htmlFor="tx-from" className="block text-sm font-bold text-gray-700 uppercase mb-1.5">
            Dari Tanggal
          </label>
          <input
            id="tx-from"
            type="date"
            value={fromInput}
            onChange={(e) => setFromInput(e.target.value)}
            className="w-full px-4 py-3 rounded-lg border-2 border-gray-400 text-base text-gray-900 focus:outline-none focus:border-blue-600"
          />
        </div>

        <div className="sm:w-52">
          <label htmlFor="tx-to" className="block text-sm font-bold text-gray-700 uppercase mb-1.5">
            Sampai Tanggal
          </label>
          <input
            id="tx-to"
            type="date"
            value={toInput}
            onChange={(e) => setToInput(e.target.value)}
            className="w-full px-4 py-3 rounded-lg border-2 border-gray-400 text-base text-gray-900 focus:outline-none focus:border-blue-600"
          />
        </div>

        <div className="flex gap-3">
          <button
            type="submit"
            className="px-6 py-3 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-base font-bold"
          >
            Filter
          </button>
          <button
            type="button"
            onClick={handleResetFilter}
            className="px-6 py-3 rounded-lg border-2 border-gray-400 bg-white hover:bg-gray-100 text-gray-800 text-base font-bold"
          >
            Reset
          </button>
        </div>
      </form>

      {/* Error */}
      {error && (
        <div className="bg-red-100 border-2 border-red-400 rounded-xl px-5 py-4">
          <p className="text-red-800 text-base font-bold">{error}</p>
        </div>
      )}

      {/* Table */}
      <div className="bg-white rounded-xl border-2 border-gray-300 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-100 border-b-2 border-gray-300 text-gray-800 text-sm font-bold uppercase">
                <th className="px-5 py-4">Tanggal & Waktu</th>
                <th className="px-4 py-4">Tipe</th>
                <th className="px-4 py-4">Oleh</th>
                <th className="px-4 py-4">Keterangan</th>
                <th className="px-5 py-4">Barang & Jumlah</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 text-base">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-lg text-gray-500 font-medium">
                    Memuat riwayat transaksi...
                  </td>
                </tr>
              ) : transactions.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-lg text-gray-500 font-medium">
                    Tidak ada transaksi yang cocok.
                  </td>
                </tr>
              ) : (
                transactions.map((tx) => {
                  const badge = TYPE_BADGE[tx.transaction_type] ?? {
                    label: tx.transaction_type || '—',
                    cls: 'bg-gray-200 text-gray-800',
                  }
                  const isOut = tx.transaction_type === 'stock_out'
                  return (
                    <tr key={tx.id} className="hover:bg-gray-50 align-top">
                      <td className="px-5 py-4 text-gray-700 whitespace-nowrap">
                        {formatDateTime(tx.transaction_date || tx.created_at)}
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap">
                        <span className={`inline-block px-3 py-1 rounded-md text-sm font-bold ${badge.cls}`}>
                          {badge.label}
                        </span>
                      </td>
                      <td className="px-4 py-4 font-bold text-gray-900 whitespace-nowrap">
                        {tx.user_full_name || '—'}
                      </td>
                      <td className="px-4 py-4 text-gray-700">
                        {tx.notes || '—'}
                      </td>
                      <td className="px-5 py-4">
                        {tx.items && tx.items.length > 0 ? (
                          <ul className="space-y-1">
                            {tx.items.map((item, idx) => (
                              <li key={idx} className="text-gray-900">
                                <span className="font-bold">
                                  {item.product_name || `Produk #${item.product_id}`}
                                </span>{' '}
                                <span className={`font-bold ${isOut ? 'text-red-700' : 'text-green-700'}`}>
                                  ({isOut ? '-' : '+'}{item.quantity} {item.unit_snapshot || ''})
                                </span>
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <span className="text-gray-400">—</span>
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
        <div className="px-6 py-4 bg-gray-50 border-t-2 border-gray-200 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-base font-medium text-gray-700">
            Menampilkan halaman <span className="font-bold">{currentPage}</span> dari{' '}
            <span className="font-bold">{totalPages}</span> ({totalCount.toLocaleString('id-ID')} transaksi)
          </p>
          <div className="flex items-center gap-3">
            <button
              type="button"
              disabled={!hasPrev}
              onClick={() => setOffset((prev) => Math.max(0, prev - PAGE_SIZE))}
              className="px-5 py-3 rounded-lg border-2 border-gray-400 bg-white text-base font-bold text-gray-800 hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Sebelumnya
            </button>
            <button
              type="button"
              disabled={!hasNext}
              onClick={() => setOffset((prev) => prev + PAGE_SIZE)}
              className="px-5 py-3 rounded-lg border-2 border-gray-400 bg-white text-base font-bold text-gray-800 hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Berikutnya
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
