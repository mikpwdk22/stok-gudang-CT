import { useCallback, useEffect, useState } from 'react'
import apiClient from '../api/client'
import ProductModal from '../components/ProductModal'
import ReconcileModal from '../components/ReconcileModal'

const PAGE_SIZE = 50

function formatRupiah(value) {
  if (value === null || value === undefined || value === '') return '—'
  return 'Rp ' + Number(value).toLocaleString('id-ID')
}

export default function ProductsPage() {
  const [products, setProducts] = useState([])
  const [totalCount, setTotalCount] = useState(0)
  const [search, setSearch] = useState('')
  const [brand, setBrand] = useState('')
  const [offset, setOffset] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [modalOpen, setModalOpen] = useState(false)
  const [editingProduct, setEditingProduct] = useState(null)
  const [reconcileProduct, setReconcileProduct] = useState(null)

  const fetchProducts = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const res = await apiClient.get('/api/products', {
        params: {
          search: search.trim(),
          brand: brand.trim(),
          limit: PAGE_SIZE,
          offset,
        },
      })
      setProducts(res.data?.data ?? [])
      setTotalCount(res.data?.total_count ?? 0)
    } catch (err) {
      setError(err.response?.data?.error || 'Gagal memuat daftar barang.')
    } finally {
      setLoading(false)
    }
  }, [search, brand, offset])

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchProducts()
    }, 250)
    return () => clearTimeout(timer)
  }, [fetchProducts])

  const handleSearchChange = (e) => {
    setSearch(e.target.value)
    setOffset(0)
  }

  const handleBrandChange = (e) => {
    setBrand(e.target.value)
    setOffset(0)
  }

  const handleAdd = () => {
    setEditingProduct(null)
    setModalOpen(true)
  }

  const handleEdit = (product) => {
    setEditingProduct(product)
    setModalOpen(true)
  }

  const handleDelete = async (product) => {
    const ok = window.confirm(`Hapus barang "${product.name}"?`)
    if (!ok) return
    try {
      await apiClient.delete(`/api/products/${product.id}`)
      fetchProducts()
    } catch (err) {
      alert(err.response?.data?.error || 'Gagal menghapus barang.')
    }
  }

  const hasPrev = offset > 0
  const hasNext = offset + PAGE_SIZE < totalCount
  const startItem = totalCount === 0 ? 0 : offset + 1
  const endItem = Math.min(offset + PAGE_SIZE, totalCount)

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#1d5fa7]">
            CTSTOCK / WAREHOUSE
          </p>
          <h2 className="text-2xl font-bold text-slate-900 mt-1">Daftar Barang</h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Cari barang, cek harga, dan hitung stok gudang.
          </p>
        </div>

        <button
          type="button"
          onClick={handleAdd}
          className="px-5 py-2.5 rounded-lg bg-[#1d5fa7] hover:bg-[#174d8a] text-white text-sm font-semibold shrink-0 transition-colors"
        >
          + Tambah Barang
        </button>
      </div>

      {error && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 text-sm font-medium text-amber-800">
          {error}
        </div>
      )}

      {/* Main Card: Search + Table + Pagination */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        {/* Search & Brand Filter */}
        <div className="p-5 border-b border-slate-100 grid grid-cols-1 sm:grid-cols-12 gap-4 items-end">
          <div className="sm:col-span-6">
            <label htmlFor="search-product" className="block text-xs font-semibold text-slate-600 mb-1.5">
              Cari nama atau merk
            </label>
            <input
              id="search-product"
              type="text"
              value={search}
              onChange={handleSearchChange}
              placeholder="Cari barang..."
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#1d5fa7]"
            />
          </div>

          <div className="sm:col-span-4">
            <label htmlFor="filter-brand" className="block text-xs font-semibold text-slate-600 mb-1.5">
              Filter merk
            </label>
            <input
              id="filter-brand"
              type="text"
              value={brand}
              onChange={handleBrandChange}
              placeholder="Semua merk"
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-[#1d5fa7]"
            />
          </div>

          <div className="sm:col-span-2">
            <button
              type="button"
              onClick={fetchProducts}
              className="w-full py-2.5 px-4 rounded-lg bg-[#1d5fa7] hover:bg-[#174d8a] text-white text-sm font-semibold transition-colors"
            >
              Cari
            </button>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 text-xs font-semibold">
                <th className="px-5 py-3">Nama Barang</th>
                <th className="px-4 py-3">Merk</th>
                <th className="px-4 py-3">Satuan</th>
                <th className="px-4 py-3">Harga 1</th>
                <th className="px-4 py-3">Harga 2</th>
                <th className="px-4 py-3">Cash</th>
                <th className="px-4 py-3">Stok</th>
                <th className="px-5 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {loading ? (
                <tr>
                  <td colSpan={8} className="px-5 py-10 text-center text-slate-400">
                    Memuat daftar barang...
                  </td>
                </tr>
              ) : products.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-5 py-10 text-center text-slate-400">
                    Tidak ada barang untuk ditampilkan.
                  </td>
                </tr>
              ) : (
                products.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5 font-semibold text-slate-900">{p.name}</td>
                    <td className="px-4 py-3.5 text-slate-600">{p.brand || '—'}</td>
                    <td className="px-4 py-3.5 text-slate-600">{p.stock_unit || '—'}</td>
                    <td className="px-4 py-3.5 font-medium text-slate-900 whitespace-nowrap">
                      {formatRupiah(p.price_1)}
                    </td>
                    <td className="px-4 py-3.5 text-slate-600 whitespace-nowrap">
                      {formatRupiah(p.price_2)}
                    </td>
                    <td className="px-4 py-3.5 text-slate-600 whitespace-nowrap">
                      {formatRupiah(p.price_cash)}
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      {!p.is_stock_counted ? (
                        <span className="inline-block px-2.5 py-0.5 rounded bg-slate-100 text-slate-600 text-xs font-medium">
                          Belum dihitung
                        </span>
                      ) : (
                        <span className="font-semibold text-slate-900">
                          {p.current_stock ?? 0}
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-right whitespace-nowrap space-x-1.5">
                      <button
                        type="button"
                        onClick={() => setReconcileProduct(p)}
                        className="px-2.5 py-1 rounded border border-amber-300 text-amber-700 text-xs font-semibold hover:bg-amber-50"
                      >
                        Opname
                      </button>
                      <button
                        type="button"
                        onClick={() => handleEdit(p)}
                        className="px-2.5 py-1 rounded border border-slate-300 text-slate-700 text-xs font-semibold hover:bg-slate-100"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(p)}
                        className="px-2.5 py-1 rounded border border-red-200 text-red-600 text-xs font-semibold hover:bg-red-50"
                      >
                        Hapus
                      </button>
                    </td>
                  </tr>
                ))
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

      {/* Add / Edit Modal */}
      <ProductModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        product={editingProduct}
        onSaved={fetchProducts}
      />

      {/* Stock Opname Modal */}
      <ReconcileModal
        isOpen={Boolean(reconcileProduct)}
        onClose={() => setReconcileProduct(null)}
        product={reconcileProduct}
        onSaved={fetchProducts}
      />
    </div>
  )
}
