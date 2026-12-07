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

  // Modal state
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

  const currentPage = Math.floor(offset / PAGE_SIZE) + 1
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE))
  const hasPrev = offset > 0
  const hasNext = offset + PAGE_SIZE < totalCount

  return (
    <div className="space-y-6">
      {/* Top Controls: Search, Brand Filter, Add Button */}
      <div className="bg-white rounded-xl border-2 border-gray-300 p-5 flex flex-col lg:flex-row gap-4 items-stretch lg:items-end justify-between">
        <div className="flex flex-col sm:flex-row gap-4 flex-1">
          <div className="flex-1">
            <label htmlFor="search-product" className="block text-base font-bold text-gray-800 mb-1.5">
              Cari Barang
            </label>
            <input
              id="search-product"
              type="text"
              value={search}
              onChange={handleSearchChange}
              placeholder="Ketik nama barang atau merk..."
              className="w-full px-4 py-3 rounded-lg border-2 border-gray-400 text-lg text-gray-900 placeholder-gray-400 focus:outline-none focus:border-blue-600"
            />
          </div>

          <div className="sm:w-64">
            <label htmlFor="filter-brand" className="block text-base font-bold text-gray-800 mb-1.5">
              Filter Merk
            </label>
            <input
              id="filter-brand"
              type="text"
              value={brand}
              onChange={handleBrandChange}
              placeholder="Semua merk"
              className="w-full px-4 py-3 rounded-lg border-2 border-gray-400 text-lg text-gray-900 placeholder-gray-400 focus:outline-none focus:border-blue-600"
            />
          </div>
        </div>

        <button
          type="button"
          onClick={handleAdd}
          className="px-6 py-3.5 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-lg font-bold shrink-0"
        >
          + Tambah Barang
        </button>
      </div>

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
              <tr className="bg-gray-100 border-b-2 border-gray-300 text-gray-800 text-base font-bold">
                <th className="px-5 py-4">Nama Barang</th>
                <th className="px-4 py-4">Merk</th>
                <th className="px-4 py-4">Satuan</th>
                <th className="px-4 py-4">Harga 1</th>
                <th className="px-4 py-4">Harga 2</th>
                <th className="px-4 py-4">Cash</th>
                <th className="px-4 py-4">Stok</th>
                <th className="px-5 py-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 text-base">
              {loading ? (
                <tr>
                  <td colSpan={8} className="px-6 py-12 text-center text-lg text-gray-500 font-medium">
                    Memuat daftar barang...
                  </td>
                </tr>
              ) : products.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-6 py-12 text-center text-lg text-gray-500 font-medium">
                    Tidak ada barang yang cocok.
                  </td>
                </tr>
              ) : (
                products.map((p) => (
                  <tr key={p.id} className="hover:bg-blue-50/40">
                    <td className="px-5 py-4 font-bold text-gray-900">{p.name}</td>
                    <td className="px-4 py-4 text-gray-700">{p.brand || '—'}</td>
                    <td className="px-4 py-4 text-gray-700">{p.stock_unit || '—'}</td>
                    <td className="px-4 py-4 font-semibold text-gray-900 whitespace-nowrap">
                      {formatRupiah(p.price_1)}
                    </td>
                    <td className="px-4 py-4 text-gray-700 whitespace-nowrap">
                      {formatRupiah(p.price_2)}
                    </td>
                    <td className="px-4 py-4 text-gray-700 whitespace-nowrap">
                      {formatRupiah(p.price_cash)}
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap">
                      {!p.is_stock_counted ? (
                        <span className="inline-block px-3 py-1 rounded-md bg-gray-200 text-gray-700 text-sm font-bold">
                          Belum dihitung
                        </span>
                      ) : (
                        <span className="font-bold text-gray-900 text-lg">
                          {p.current_stock ?? 0}
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-4 text-right whitespace-nowrap space-x-2">
                      <button
                        type="button"
                        onClick={() => setReconcileProduct(p)}
                        className="px-4 py-2 rounded-lg border-2 border-amber-500 text-amber-800 text-sm font-bold hover:bg-amber-50"
                      >
                        Opname
                      </button>
                      <button
                        type="button"
                        onClick={() => handleEdit(p)}
                        className="px-4 py-2 rounded-lg border-2 border-blue-600 text-blue-700 text-sm font-bold hover:bg-blue-50"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(p)}
                        className="px-4 py-2 rounded-lg border-2 border-red-400 text-red-700 text-sm font-bold hover:bg-red-50"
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
        <div className="px-6 py-4 bg-gray-50 border-t-2 border-gray-200 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-base font-medium text-gray-700">
            Menampilkan halaman <span className="font-bold">{currentPage}</span> dari{' '}
            <span className="font-bold">{totalPages}</span> ({totalCount.toLocaleString('id-ID')} barang)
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
