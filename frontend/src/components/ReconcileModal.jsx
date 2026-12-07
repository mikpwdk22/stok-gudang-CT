import { useEffect, useState } from 'react'
import apiClient from '../api/client'

/**
 * ReconcileModal
 *
 * Stock Opname / Reconciliation modal:
 * User enters physical_stock (actual count on shelf) and mandatory reason.
 * Calls POST /api/stock/reconcile with { product_id, physical_stock, reason }.
 */
export default function ReconcileModal({ isOpen, onClose, product, onSaved }) {
  const [physicalStock, setPhysicalStock] = useState('')
  const [reason, setReason] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!isOpen || !product) return
    setPhysicalStock(product.is_stock_counted ? String(product.current_stock ?? 0) : '')
    setReason('')
    setError('')
  }, [isOpen, product])

  if (!isOpen || !product) return null

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (physicalStock === '' || Number.isNaN(Number(physicalStock)) || Number(physicalStock) < 0) {
      setError('Jumlah stok fisik harus diisi (minimal 0).')
      return
    }
    if (!reason.trim()) {
      setError('Alasan opname wajib diisi (contoh: Hitung fisik bulanan).')
      return
    }

    setSaving(true)
    try {
      await apiClient.post('/api/stock/reconcile', {
        product_id: product.id,
        physical_stock: Number(physicalStock),
        reason: reason.trim(),
      })
      onSaved()
      onClose()
    } catch (err) {
      setError(err.response?.data?.error || 'Gagal menyimpan stock opname.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-lg bg-white rounded-xl border-2 border-gray-300 overflow-hidden">
        <div className="px-6 py-5 border-b-2 border-gray-200 flex items-center justify-between">
          <h2 className="text-xl font-bold text-gray-900">Stock Opname</h2>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg border-2 border-gray-300 text-base font-semibold text-gray-700 hover:bg-gray-100"
          >
            Tutup
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div className="bg-gray-50 border-2 border-gray-200 rounded-lg p-4">
            <p className="text-lg font-bold text-gray-900">{product.name}</p>
            <p className="text-sm text-gray-600 mt-1">
              Stok di sistem:{' '}
              <span className="font-bold text-gray-900">
                {product.is_stock_counted
                  ? `${product.current_stock ?? 0} ${product.stock_unit || ''}`
                  : 'Belum dihitung'}
              </span>
            </p>
          </div>

          <div>
            <label htmlFor="rec-physical" className="block text-base font-bold text-gray-800 mb-1.5">
              Stok Fisik di Gudang ({product.stock_unit || 'unit'}) *
            </label>
            <input
              id="rec-physical"
              type="number"
              min="0"
              step="any"
              autoFocus
              value={physicalStock}
              onChange={(e) => {
                setPhysicalStock(e.target.value)
                setError('')
              }}
              placeholder="0"
              className="w-full px-4 py-3.5 rounded-lg border-2 border-gray-400 text-xl font-bold text-gray-900 focus:outline-none focus:border-blue-600"
            />
          </div>

          <div>
            <label htmlFor="rec-reason" className="block text-base font-bold text-gray-800 mb-1.5">
              Alasan / Keterangan *
            </label>
            <input
              id="rec-reason"
              type="text"
              value={reason}
              onChange={(e) => {
                setReason(e.target.value)
                setError('')
              }}
              placeholder="Contoh: Hitung fisik bulanan"
              className="w-full px-4 py-3.5 rounded-lg border-2 border-gray-400 text-lg text-gray-900 focus:outline-none focus:border-blue-600"
            />
          </div>

          {error && (
            <div className="bg-red-100 border-2 border-red-400 rounded-lg px-4 py-3">
              <p className="text-red-800 text-base font-semibold">{error}</p>
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-3.5 rounded-lg border-2 border-gray-300 text-base font-bold text-gray-700 hover:bg-gray-100"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-8 py-3.5 rounded-lg bg-amber-600 hover:bg-amber-700 disabled:bg-amber-400 text-white text-base font-bold"
            >
              {saving ? 'Menyimpan...' : 'Simpan Opname'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
