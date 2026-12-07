import { useCallback, useEffect, useState } from 'react'
import apiClient from '../api/client'
import ProductModal from './ProductModal'

function formatDateTime(iso) {
  if (!iso) return '—'
  const d = new Date(iso)
  return d.toLocaleString('id-ID', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

/**
 * StockTransactionForm
 *
 * Used by StockInPage (mode="in") and StockOutPage (mode="out").
 * Layout:
 *   1. Top card: Quick single-row input (Pilih Barang + Stok Saat Ini + Jumlah + Keterangan (wajib) + Simpan)
 *      - On Stock In, includes "+ Barang Baru" button so new/untracked products can be added on the spot.
 *   2. Filter bar: Date filter + Filter / Reset
 *   3. Bottom table: Riwayat Pergerakan Stok (auto-refreshes after Simpan)
 */
export default function StockTransactionForm({ mode }) {
  const isOut = mode === 'out'
  const endpoint = isOut ? '/api/stock/out' : '/api/stock/in'
  const txType = isOut ? 'stock_out' : 'stock_in'

  // Product picker state
  const [search, setSearch] = useState('')
  const [results, setResults] = useState([])
  const [searching, setSearching] = useState(false)
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const [selectedProduct, setSelectedProduct] = useState(null)

  // Quick Add Product modal (for Stock In)
  const [productModalOpen, setProductModalOpen] = useState(false)

  // Form fields
  const [quantity, setQuantity] = useState('')
  const [notes, setNotes] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  // Log table state
  const [logs, setLogs] = useState([])
  const [logsLoading, setLogsLoading] = useState(true)
  const [filterDate, setFilterDate] = useState('')
  const [appliedDate, setAppliedDate] = useState('')

  // Fetch transaction logs
  const fetchLogs = useCallback(async () => {
    setLogsLoading(true)
    try {
      const params = { type: txType, limit: 50, offset: 0 }
      if (appliedDate) {
        params.from = appliedDate
        params.to = appliedDate
      }
      const res = await apiClient.get('/api/transactions', { params })
      setLogs(res.data?.data ?? [])
    } catch {
      setLogs([])
    } finally {
      setLogsLoading(false)
    }
  }, [txType, appliedDate])

  useEffect(() => {
    fetchLogs()
  }, [fetchLogs])

  // Debounced product search
  useEffect(() => {
    const q = search.trim()
    if (!q || (selectedProduct && q === selectedProduct.name)) {
      setResults([])
      return
    }
    const timer = setTimeout(async () => {
      setSearching(true)
      try {
        const res = await apiClient.get('/api/products', {
          params: { search: q, limit: 15, offset: 0 },
        })
        setResults(res.data?.data ?? [])
        setDropdownOpen(true)
      } catch {
        setResults([])
      } finally {
        setSearching(false)
      }
    }, 250)
    return () => clearTimeout(timer)
  }, [search, selectedProduct])

  const handleSelectProduct = (product) => {
    setSelectedProduct(product)
    setSearch(product.name)
    setDropdownOpen(false)
    setResults([])
    setError('')
    setSuccess('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')

    if (!selectedProduct) {
      setError('Pilih barang terlebih dahulu.')
      return
    }

    const qty = Number(quantity)
    if (!qty || qty <= 0) {
      setError('Jumlah harus lebih dari 0.')
      return
    }

    if (!notes.trim()) {
      setError(
        isOut
          ? 'Keterangan wajib diisi (contoh: Mau kirim ke Toko Abadi).'
          : 'Keterangan wajib diisi (contoh: Beli 100 pcs, masuk gudang 50 pcs).'
      )
      return
    }

    const payload = {
      notes: notes.trim(),
      items: [
        {
          product_id: selectedProduct.id,
          quantity: qty,
          unit_snapshot: selectedProduct.stock_unit || 'pcs',
        },
      ],
    }

    setSubmitting(true)
    try {
      await apiClient.post(endpoint, payload)
      setSuccess(
        isOut
          ? `Barang Keluar dicatat: ${selectedProduct.name} (-${qty} ${selectedProduct.stock_unit || 'pcs'})`
          : `Barang Masuk dicatat: ${selectedProduct.name} (+${qty} ${selectedProduct.stock_unit || 'pcs'})`
      )
      setSelectedProduct(null)
      setSearch('')
      setQuantity('')
      setNotes('')
      fetchLogs()
    } catch (err) {
      const msg =
        err.response?.data?.error ||
        err.response?.data?.message ||
        'Gagal menyimpan transaksi.'
      setError(msg)
    } finally {
      setSubmitting(false)
    }
  }

  const handleApplyFilter = (e) => {
    e.preventDefault()
    setAppliedDate(filterDate)
  }

  const handleResetFilter = () => {
    setFilterDate('')
    setAppliedDate('')
  }

  return (
    <div className="space-y-6">
      {/* Success & Error Banners */}
      {success && (
        <div className="bg-green-100 border-2 border-green-500 rounded-xl px-5 py-4">
          <p className="text-green-900 text-lg font-bold">{success}</p>
        </div>
      )}
      {error && (
        <div className="bg-red-100 border-2 border-red-500 rounded-xl px-5 py-4">
          <p className="text-red-900 text-lg font-bold">{error}</p>
        </div>
      )}

      {/* ── 1. Input Card (like Log Stok Barang) ───────────────────────────── */}
      <div className="bg-white rounded-xl border-2 border-gray-300 p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-xl font-bold text-gray-900">
            {isOut ? '- Input Pengeluaran Stok' : '+ Input Penambahan Stok'}
          </h2>
          {!isOut && (
            <button
              type="button"
              onClick={() => setProductModalOpen(true)}
              className="px-5 py-3 rounded-lg border-2 border-blue-700 text-blue-700 hover:bg-blue-50 text-base font-bold shrink-0"
            >
              + Barang Baru (Belum Ada di Daftar)
            </button>
          )}
        </div>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
          {/* Pilih Barang */}
          <div className="lg:col-span-4 relative">
            <label htmlFor="stock-product-search" className="block text-sm font-bold text-gray-700 uppercase mb-1.5">
              Pilih Barang
            </label>
            <input
              id="stock-product-search"
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setSelectedProduct(null)
              }}
              onFocus={() => {
                if (results.length > 0) setDropdownOpen(true)
              }}
              placeholder="Ketik nama barang..."
              className="w-full px-4 py-3.5 rounded-lg border-2 border-gray-400 text-lg text-gray-900 placeholder-gray-400 focus:outline-none focus:border-blue-600"
            />
            {searching && (
              <p className="text-sm text-gray-500 mt-1">Mencari...</p>
            )}
            {dropdownOpen && results.length > 0 && (
              <div className="absolute z-20 left-0 right-0 mt-1 bg-white border-2 border-gray-400 rounded-lg shadow-lg max-h-64 overflow-y-auto divide-y divide-gray-200">
                {results.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handleSelectProduct(p)}
                    className="w-full text-left px-4 py-3 hover:bg-blue-50 flex items-center justify-between gap-2"
                  >
                    <div>
                      <p className="text-base font-bold text-gray-900">{p.name}</p>
                      <p className="text-sm text-gray-500">
                        {p.brand ? `${p.brand} · ` : ''}{p.stock_unit || 'pcs'}
                      </p>
                    </div>
                    <span className="text-sm font-bold text-gray-700 shrink-0">
                      {p.is_stock_counted ? `Stok: ${p.current_stock ?? 0}` : 'Belum dihitung'}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Stok Saat Ini (read-only) */}
          <div className="lg:col-span-2">
            <label className="block text-sm font-bold text-gray-700 uppercase mb-1.5">
              Stok Saat Ini
            </label>
            <div className="px-4 py-3.5 rounded-lg border-2 border-gray-200 bg-gray-100 text-lg font-bold text-gray-700 truncate">
              {selectedProduct
                ? selectedProduct.is_stock_counted
                  ? `${selectedProduct.current_stock ?? 0} ${selectedProduct.stock_unit || 'pcs'}`
                  : 'Belum dihitung'
                : '—'}
            </div>
          </div>

          {/* Jumlah */}
          <div className="lg:col-span-2">
            <label htmlFor="stock-qty" className="block text-sm font-bold text-gray-700 uppercase mb-1.5">
              {isOut ? 'Jumlah Keluar' : 'Jumlah Tambah'}
            </label>
            <input
              id="stock-qty"
              type="number"
              min="0.01"
              step="any"
              value={quantity}
              onChange={(e) => {
                setQuantity(e.target.value)
                setError('')
              }}
              placeholder="0"
              className="w-full px-4 py-3.5 rounded-lg border-2 border-gray-400 text-lg font-bold text-gray-900 focus:outline-none focus:border-blue-600"
            />
          </div>

          {/* Keterangan (Wajib) */}
          <div className="lg:col-span-3">
            <label htmlFor="stock-notes" className="block text-sm font-bold text-gray-700 uppercase mb-1.5">
              Keterangan (Wajib)
            </label>
            <input
              id="stock-notes"
              type="text"
              value={notes}
              onChange={(e) => {
                setNotes(e.target.value)
                setError('')
              }}
              placeholder={isOut ? 'Contoh: Kirim ke Toko Abadi' : 'Contoh: Beli 100, gudang 50'}
              className="w-full px-4 py-3.5 rounded-lg border-2 border-gray-400 text-lg text-gray-900 placeholder-gray-400 focus:outline-none focus:border-blue-600"
            />
          </div>

          {/* Simpan */}
          <div className="lg:col-span-1">
            <button
              type="submit"
              disabled={submitting}
              className={`w-full py-3.5 px-4 rounded-lg text-white text-lg font-bold transition ${
                isOut
                  ? 'bg-red-700 hover:bg-red-800 disabled:bg-red-400'
                  : 'bg-green-700 hover:bg-green-800 disabled:bg-green-400'
              }`}
            >
              {submitting ? '...' : 'Simpan'}
            </button>
          </div>
        </form>
      </div>

      {/* ── 2. Filter Bar ──────────────────────────────────────────────────── */}
      <form
        onSubmit={handleApplyFilter}
        className="bg-white rounded-xl border-2 border-gray-300 p-5 flex flex-col sm:flex-row items-stretch sm:items-end gap-4"
      >
        <div className="sm:w-64">
          <label htmlFor="filter-date" className="block text-sm font-bold text-gray-700 uppercase mb-1.5">
            Tanggal
          </label>
          <input
            id="filter-date"
            type="date"
            value={filterDate}
            onChange={(e) => setFilterDate(e.target.value)}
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

      {/* ── 3. Riwayat Pergerakan Stok ─────────────────────────────────────── */}
      <div className="bg-white rounded-xl border-2 border-gray-300 overflow-hidden">
        <div className="px-6 py-4 border-b-2 border-gray-200 flex items-center justify-between">
          <h3 className="text-lg font-bold text-gray-900">
            Riwayat {isOut ? 'Barang Keluar' : 'Barang Masuk'}
          </h3>
          <span className="text-sm font-semibold text-gray-500">
            {logs.length} transaksi
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-100 border-b-2 border-gray-300 text-gray-800 text-sm font-bold uppercase">
                <th className="px-5 py-4">Tanggal & Waktu</th>
                <th className="px-4 py-4">Nama Barang</th>
                <th className="px-4 py-4">Tipe</th>
                <th className="px-4 py-4">Jumlah</th>
                <th className="px-4 py-4">Keterangan</th>
                <th className="px-5 py-4">Oleh</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 text-base">
              {logsLoading ? (
                <tr>
                  <td colSpan={6} className="px-6 py-10 text-center text-gray-500 font-medium">
                    Memuat riwayat...
                  </td>
                </tr>
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-10 text-center text-gray-500 font-medium">
                    Belum ada catatan {isOut ? 'barang keluar' : 'barang masuk'}.
                  </td>
                </tr>
              ) : (
                logs.flatMap((tx) =>
                  (tx.items && tx.items.length > 0 ? tx.items : [{}]).map((item, idx) => (
                    <tr key={`${tx.id}-${idx}`} className="hover:bg-gray-50">
                      <td className="px-5 py-4 text-gray-700 whitespace-nowrap">
                        {formatDateTime(tx.transaction_date || tx.created_at)}
                      </td>
                      <td className="px-4 py-4 font-bold text-gray-900">
                        {item.product_name || `Produk #${item.product_id ?? '—'}`}
                      </td>
                      <td className="px-4 py-4 whitespace-nowrap">
                        {isOut ? (
                          <span className="inline-block px-3 py-1 rounded-md bg-red-100 text-red-800 text-sm font-bold">
                            Keluar
                          </span>
                        ) : (
                          <span className="inline-block px-3 py-1 rounded-md bg-green-100 text-green-800 text-sm font-bold">
                            Masuk
                          </span>
                        )}
                      </td>
                      <td className={`px-4 py-4 font-bold whitespace-nowrap ${isOut ? 'text-red-700' : 'text-green-700'}`}>
                        {isOut ? '-' : '+'}{item.quantity ?? 0} {item.unit_snapshot || ''}
                      </td>
                      <td className="px-4 py-4 text-gray-700">
                        {tx.notes || '—'}
                      </td>
                      <td className="px-5 py-4 font-semibold text-gray-800 whitespace-nowrap">
                        {tx.user_full_name || '—'}
                      </td>
                    </tr>
                  ))
                )
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Quick Add Product Modal (for Stock In) */}
      {!isOut && (
        <ProductModal
          isOpen={productModalOpen}
          onClose={() => setProductModalOpen(false)}
          product={null}
          hideStockFields={true}
          onSaved={(createdProduct) => {
            if (createdProduct) {
              handleSelectProduct(createdProduct)
              setSuccess(`"${createdProduct.name}" ditambahkan & dipilih! Isi Jumlah Tambah dan Keterangan, lalu klik Simpan.`)
            } else {
              setSuccess('Barang baru berhasil ditambahkan! Cari namanya di kolom Pilih Barang.')
            }
          }}
        />
      )}
    </div>
  )
}
