import { useEffect, useState } from 'react'
import apiClient from '../api/client'

const EMPTY_FORM = {
  name: '',
  brand: '',
  stock_unit: '',
  price_1: '',
  price_2: '',
  price_cash: '',
  current_stock: '',
  is_stock_counted: false,
  min_stock_alert: '5',
}

function toNullableFloat(val) {
  if (val === '' || val === null || val === undefined) return null
  const num = Number(val)
  return Number.isNaN(num) ? null : num
}

function toNullableString(val) {
  const trimmed = (val ?? '').trim()
  return trimmed === '' ? null : trimmed
}

export default function ProductModal({ isOpen, onClose, product, onSaved, hideStockFields = false }) {
  const isEdit = Boolean(product)
  const [form, setForm] = useState(EMPTY_FORM)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!isOpen) return
    setError('')
    if (product) {
      setForm({
        name: product.name ?? '',
        brand: product.brand ?? '',
        stock_unit: product.stock_unit ?? '',
        price_1: product.price_1 ?? '',
        price_2: product.price_2 ?? '',
        price_cash: product.price_cash ?? '',
        current_stock: product.current_stock ?? '',
        is_stock_counted: Boolean(product.is_stock_counted),
        min_stock_alert: product.min_stock_alert ?? '5',
      })
    } else {
      setForm(EMPTY_FORM)
    }
  }, [isOpen, product])

  if (!isOpen) return null

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target
    setForm((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }))
    setError('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.name.trim()) {
      setError('Nama barang wajib diisi.')
      return
    }

    const payload = {
      name: form.name.trim(),
      brand: toNullableString(form.brand),
      stock_unit: toNullableString(form.stock_unit),
      price_1: toNullableFloat(form.price_1),
      price_2: toNullableFloat(form.price_2),
      price_cash: toNullableFloat(form.price_cash),
      current_stock: hideStockFields
        ? 0
        : form.is_stock_counted
        ? toNullableFloat(form.current_stock)
        : null,
      is_stock_counted: hideStockFields ? true : form.is_stock_counted,
      min_stock_alert: Number(form.min_stock_alert) || 0,
      is_active: true,
    }

    setSaving(true)
    try {
      let res
      if (isEdit) {
        res = await apiClient.put(`/api/products/${product.id}`, payload)
      } else {
        res = await apiClient.post('/api/products', payload)
      }
      onSaved(res.data)
      onClose()
    } catch (err) {
      setError(err.response?.data?.error || 'Gagal menyimpan barang. Coba lagi.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-2xl bg-white rounded-xl border-2 border-gray-300 overflow-hidden max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="px-6 py-5 border-b-2 border-gray-200 flex items-center justify-between">
          <h2 className="text-xl font-bold text-gray-900">
            {isEdit ? 'Edit Barang' : 'Tambah Barang Baru'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg border-2 border-gray-300 text-base font-semibold text-gray-700 hover:bg-gray-100"
          >
            Tutup
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5 overflow-y-auto">
          {/* Nama Barang */}
          <div>
            <label htmlFor="prod-name" className="block text-base font-bold text-gray-800 mb-1.5">
              Nama Barang *
            </label>
            <input
              id="prod-name"
              name="name"
              type="text"
              value={form.name}
              onChange={handleChange}
              placeholder="Contoh: Semen Tiga Roda 50kg"
              className="w-full px-4 py-3 rounded-lg border-2 border-gray-400 text-lg text-gray-900 focus:outline-none focus:border-blue-600"
            />
          </div>

          {/* Merk & Satuan */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="prod-brand" className="block text-base font-bold text-gray-800 mb-1.5">
                Merk
              </label>
              <input
                id="prod-brand"
                name="brand"
                type="text"
                value={form.brand}
                onChange={handleChange}
                placeholder="Contoh: Tiga Roda"
                className="w-full px-4 py-3 rounded-lg border-2 border-gray-400 text-lg text-gray-900 focus:outline-none focus:border-blue-600"
              />
            </div>
            <div>
              <label htmlFor="prod-unit" className="block text-base font-bold text-gray-800 mb-1.5">
                Satuan
              </label>
              <input
                id="prod-unit"
                name="stock_unit"
                type="text"
                value={form.stock_unit}
                onChange={handleChange}
                placeholder="Contoh: sak, pcs, dus"
                className="w-full px-4 py-3 rounded-lg border-2 border-gray-400 text-lg text-gray-900 focus:outline-none focus:border-blue-600"
              />
            </div>
          </div>

          {/* 3 Harga */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="prod-p1" className="block text-base font-bold text-gray-800 mb-1.5">
                Harga 1 (Normal)
              </label>
              <input
                id="prod-p1"
                name="price_1"
                type="number"
                min="0"
                step="any"
                value={form.price_1}
                onChange={handleChange}
                placeholder="0"
                className="w-full px-4 py-3 rounded-lg border-2 border-gray-400 text-lg text-gray-900 focus:outline-none focus:border-blue-600"
              />
            </div>
            <div>
              <label htmlFor="prod-p2" className="block text-base font-bold text-gray-800 mb-1.5">
                Harga 2 (Nego)
              </label>
              <input
                id="prod-p2"
                name="price_2"
                type="number"
                min="0"
                step="any"
                value={form.price_2}
                onChange={handleChange}
                placeholder="0"
                className="w-full px-4 py-3 rounded-lg border-2 border-gray-400 text-lg text-gray-900 focus:outline-none focus:border-blue-600"
              />
            </div>
            <div>
              <label htmlFor="prod-pcash" className="block text-base font-bold text-gray-800 mb-1.5">
                Harga Cash
              </label>
              <input
                id="prod-pcash"
                name="price_cash"
                type="number"
                min="0"
                step="any"
                value={form.price_cash}
                onChange={handleChange}
                placeholder="0"
                className="w-full px-4 py-3 rounded-lg border-2 border-gray-400 text-lg text-gray-900 focus:outline-none focus:border-blue-600"
              />
            </div>
          </div>

          {/* Stok */}
          {!hideStockFields && (
          <div className="bg-gray-50 border-2 border-gray-200 rounded-lg p-4 space-y-3">
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                name="is_stock_counted"
                checked={form.is_stock_counted}
                onChange={handleChange}
                className="w-6 h-6 rounded border-gray-400 text-blue-700"
              />
              <span className="text-base font-bold text-gray-900">
                Stok sudah dihitung
              </span>
            </label>

            {form.is_stock_counted && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <div>
                  <label htmlFor="prod-stock" className="block text-base font-bold text-gray-800 mb-1.5">
                    Jumlah Stok Sekarang
                  </label>
                  <input
                    id="prod-stock"
                    name="current_stock"
                    type="number"
                    step="any"
                    value={form.current_stock}
                    onChange={handleChange}
                    placeholder="0"
                    className="w-full px-4 py-3 rounded-lg border-2 border-gray-400 text-lg text-gray-900 bg-white focus:outline-none focus:border-blue-600"
                  />
                </div>
                <div>
                  <label htmlFor="prod-min" className="block text-base font-bold text-gray-800 mb-1.5">
                    Batas Stok Menipis
                  </label>
                  <input
                    id="prod-min"
                    name="min_stock_alert"
                    type="number"
                    min="0"
                    step="any"
                    value={form.min_stock_alert}
                    onChange={handleChange}
                    placeholder="5"
                    className="w-full px-4 py-3 rounded-lg border-2 border-gray-400 text-lg text-gray-900 bg-white focus:outline-none focus:border-blue-600"
                  />
                </div>
              </div>
            )}
          </div>
          )}

          {error && (
            <div className="bg-red-100 border-2 border-red-400 rounded-lg px-4 py-3">
              <p className="text-red-800 text-base font-semibold">{error}</p>
            </div>
          )}

          {/* Actions */}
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
              className="px-8 py-3.5 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:bg-blue-400 text-white text-base font-bold"
            >
              {saving ? 'Menyimpan...' : isEdit ? 'Simpan Perubahan' : 'Simpan Barang'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
