import { useCallback, useEffect, useState } from 'react'
import apiClient from '../api/client'
import ProductModal from './ProductModal'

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

export default function StockTransactionForm({ mode }) {
  const isOut = mode === 'out'
  const endpoint = isOut ? '/api/stock/out' : '/api/stock/in'
  const txType = isOut ? 'stock_out' : 'stock_in'

  const [search, setSearch] = useState('')
  const [results, setResults] = useState([])
  const [searching, setSearching] = useState(false)
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const [selectedProduct, setSelectedProduct] = useState(null)

  const [productModalOpen, setProductModalOpen] = useState(false)

  const [quantity, setQuantity] = useState('')
  const [notes, setNotes] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const [logs, setLogs] = useState([])
  const [logsLoading, setLogsLoading] = useState(true)
  const [filterDate, setFilterDate] = useState('')
  const [appliedDate, setAppliedDate] = useState('')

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
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#1d5fa7]">
            CTSTOCK / WAREHOUSE
          </p>
          <h2 className="text-2xl font-bold text-slate-900 mt-1">
            {isOut ? 'Catat Barang Keluar' : 'Catat Barang Masuk'}
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            {isOut
              ? 'Catat barang yang keluar dari gudang beserta alasannya.'
              : 'Catat barang yang masuk ke gudang dalam satu kali input.'}
          </p>
        </div>

        {!isOut && (
          <button
            type="button"
            onClick={() => setProductModalOpen(true)}
            className="px-4 py-2.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-sm font-semibold shrink-0 transition-colors"
          >
            + Barang Baru (Belum Ada di Daftar)
          </button>
        )}
      </div>

      {/* Banners */}
      {success && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3 text-sm font-semibold text-emerald-800">
          {success}
        </div>
      )}
      {error && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 text-sm font-semibold text-amber-800">
          {error}
        </div>
      )}

      {/* Input Card */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-6">
        <h3 className="text-base font-bold text-slate-900 mb-4">
          {isOut ? 'Input Barang Keluar' : 'Input Barang Masuk'}
        </h3>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-end">
          {/* Pilih Barang */}
          <div className="lg:col-span-4 relative">
            <label htmlFor="stock-product-search" className="block text-xs font-semibold text-slate-600 mb-1.5">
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
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#1d5fa7]"
            />
            {searching && (
              <p className="text-xs text-slate-400 mt-1">Mencari...</p>
            )}
            {dropdownOpen && results.length > 0 && (
              <div className="absolute z-20 left-0 right-0 mt-1 bg-white border border-slate-200 rounded-lg shadow-lg max-h-60 overflow-y-auto divide-y divide-slate-100">
                {results.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handleSelectProduct(p)}
                    className="w-full text-left px-3.5 py-2.5 hover:bg-slate-50 flex items-center justify-between gap-2"
                  >
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{p.name}</p>
                      <p className="text-xs text-slate-400">
                        {p.brand ? `${p.brand} · ` : ''}{p.stock_unit || 'pcs'}
                      </p>
                    </div>
                    <span className="text-xs font-semibold text-slate-600 shrink-0">
                      {p.is_stock_counted ? `Stok: ${p.current_stock ?? 0}` : 'Belum dihitung'}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Stok Saat Ini */}
          <div className="lg:col-span-2">
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">
              Stok Saat Ini
            </label>
            <div className="px-3.5 py-2.5 rounded-lg border border-slate-200 bg-slate-50 text-sm font-semibold text-slate-700 truncate">
              {selectedProduct
                ? selectedProduct.is_stock_counted
                  ? `${selectedProduct.current_stock ?? 0} ${selectedProduct.stock_unit || 'pcs'}`
                  : 'Belum dihitung'
                : '—'}
            </div>
          </div>

          {/* Jumlah */}
          <div className="lg:col-span-2">
            <label htmlFor="stock-qty" className="block text-xs font-semibold text-slate-600 mb-1.5">
              {isOut ? 'Jumlah Keluar' : 'Jumlah Masuk'}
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
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm font-semibold text-slate-900 focus:outline-none focus:border-[#1d5fa7]"
            />
          </div>

          {/* Keterangan (Wajib) */}
          <div className="lg:col-span-3">
            <label htmlFor="stock-notes" className="block text-xs font-semibold text-slate-600 mb-1.5">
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
              placeholder={isOut ? 'Mau kirim ke Toko Abadi' : 'Supplier PT Sumber'}
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#1d5fa7]"
            />
          </div>

          {/* Submit */}
          <div className="lg:col-span-1">
            <button
              type="submit"
              disabled={submitting}
              className={`w-full py-2.5 px-4 rounded-lg text-white text-sm font-semibold transition-colors ${
                isOut
                  ? 'bg-[#1d5fa7] hover:bg-[#174d8a] disabled:opacity-50'
                  : 'bg-[#157347] hover:bg-[#115c39] disabled:opacity-50'
              }`}
            >
              {submitting ? '...' : 'Simpan'}
            </button>
          </div>
        </form>
      </div>

      {/* Log Card */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <h3 className="text-base font-bold text-slate-900">
              Riwayat {isOut ? 'Barang Keluar' : 'Barang Masuk'}
            </h3>
            <span className="text-xs font-medium text-slate-400">
              {logs.length} transaksi
            </span>
          </div>

          <form onSubmit={handleApplyFilter} className="flex items-center gap-2">
            <input
              type="date"
              value={filterDate}
              onChange={(e) => setFilterDate(e.target.value)}
              className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs text-slate-900 focus:outline-none focus:border-[#1d5fa7]"
            />
            <button
              type="submit"
              className="px-3.5 py-1.5 rounded-lg bg-[#1d5fa7] hover:bg-[#174d8a] text-white text-xs font-semibold"
            >
              Filter
            </button>
            <button
              type="button"
              onClick={handleResetFilter}
              className="px-3.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold"
            >
              Reset
            </button>
          </form>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 text-xs font-semibold">
                <th className="px-5 py-3">Tanggal & Waktu</th>
                <th className="px-4 py-3">Nama Barang</th>
                <th className="px-4 py-3">Tipe</th>
                <th className="px-4 py-3">Jumlah</th>
                <th className="px-4 py-3">Keterangan</th>
                <th className="px-5 py-3">Oleh</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {logsLoading ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-slate-400">
                    Memuat riwayat...
                  </td>
                </tr>
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-slate-400">
                    Belum ada catatan {isOut ? 'barang keluar' : 'barang masuk'}.
                  </td>
                </tr>
              ) : (
                logs.flatMap((tx) =>
                  (tx.items && tx.items.length > 0 ? tx.items : [{}]).map((item, idx) => (
                    <tr key={`${tx.id}-${idx}`} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5 text-slate-600 whitespace-nowrap">
                        {formatDateTime(tx.transaction_date || tx.created_at)}
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-slate-900">
                        {item.product_name || `Produk #${item.product_id ?? '—'}`}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        {isOut ? (
                          <span className="inline-block px-2.5 py-0.5 rounded bg-red-50 text-red-700 border border-red-200 text-xs font-semibold">
                            Keluar
                          </span>
                        ) : (
                          <span className="inline-block px-2.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-semibold">
                            Masuk
                          </span>
                        )}
                      </td>
                      <td className={`px-4 py-3.5 font-semibold whitespace-nowrap ${isOut ? 'text-red-600' : 'text-emerald-700'}`}>
                        {isOut ? '-' : '+'}{item.quantity ?? 0} {item.unit_snapshot || ''}
                      </td>
                      <td className="px-4 py-3.5 text-slate-600">
                        {tx.notes || '—'}
                      </td>
                      <td className="px-5 py-3.5 font-medium text-slate-800 whitespace-nowrap">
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
              setSuccess(`"${createdProduct.name}" ditambahkan & dipilih! Isi Jumlah Masuk dan Keterangan, lalu klik Simpan.`)
            } else {
              setSuccess('Barang baru berhasil ditambahkan! Cari namanya di kolom Pilih Barang.')
            }
          }}
        />
      )}
    </div>
  )
}
