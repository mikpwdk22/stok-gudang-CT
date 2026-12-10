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

export default function ProductModal({
  isOpen,
  onClose,
  product,
  onSaved,
  hideStockFields = false,
}) {
  const isEdit = Boolean(product)
  const [form, setForm] = useState(EMPTY_FORM)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  // Dropdown options for brands & units
  const [brands, setBrands] = useState([])
  const [units, setUnits] = useState([])

  // Quick-add popup state for new brand / new unit
  const [addingBrand, setAddingBrand] = useState(false)
  const [newBrandName, setNewBrandName] = useState('')
  const [brandOpen, setBrandOpen] = useState(false)
  const [addingUnit, setAddingUnit] = useState(false)
  const [newUnitName, setNewUnitName] = useState('')
  const [unitOpen, setUnitOpen] = useState(false)

  // Load brands & units when modal opens
  useEffect(() => {
    if (!isOpen) return
    let active = true

    async function loadOptions() {
      let brandList = []
      let unitList = []

      // Try dedicated endpoints first, fallback to extracting from products
      try {
        const [bRes, uRes] = await Promise.all([
          apiClient.get('/api/brands'),
          apiClient.get('/api/units'),
        ])
        brandList = (bRes.data?.data ?? bRes.data ?? [])
          .map((b) => (typeof b === 'string' ? b : b.name))
          .filter(Boolean)
        unitList = (uRes.data?.data ?? uRes.data ?? [])
          .map((u) => (typeof u === 'string' ? u : u.name))
          .filter(Boolean)
      } catch {
        try {
          const pRes = await apiClient.get('/api/products', {
            params: { limit: 5000, offset: 0 },
          })
          const rows = pRes.data?.data ?? []
          brandList = [...new Set(rows.map((r) => r.brand).filter(Boolean))].sort()
          unitList = [...new Set(rows.map((r) => r.stock_unit).filter(Boolean))].sort()
        } catch {
          // ignore
        }
      }

      if (active) {
        setBrands(brandList)
        setUnits(unitList)
      }
    }

    loadOptions()
    return () => {
      active = false
    }
  }, [isOpen])

  useEffect(() => {
    if (!isOpen) return
    setError('')
    setAddingBrand(false)
    setAddingUnit(false)
    setNewBrandName('')
    setNewUnitName('')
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

  const handleSaveNewBrand = async () => {
    const name = newBrandName.trim()
    if (!name) return
    try {
      await apiClient.post('/api/brands', { name })
    } catch {
      // Backend endpoint may not exist yet — still add locally
    }
    setBrands((prev) => (prev.includes(name) ? prev : [...prev, name].sort()))
    setForm((prev) => ({ ...prev, brand: name }))
    setNewBrandName('')
    setAddingBrand(false)
  }

  const handleSaveNewUnit = async () => {
    const name = newUnitName.trim()
    if (!name) return
    try {
      await apiClient.post('/api/units', { name })
    } catch {
      // Backend endpoint may not exist yet — still add locally
    }
    setUnits((prev) => (prev.includes(name) ? prev : [...prev, name].sort()))
    setForm((prev) => ({ ...prev, stock_unit: name }))
    setNewUnitName('')
    setAddingUnit(false)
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
      <div className="w-full max-w-2xl bg-white rounded-xl border border-slate-200 shadow-lg overflow-hidden max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-900">
            {isEdit ? 'Edit Barang' : 'Tambah Barang Baru'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 rounded-lg border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-100"
          >
            Tutup
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5 overflow-y-auto">
          {/* Nama Barang */}
          <div>
            <label htmlFor="prod-name" className="block text-sm font-semibold text-slate-700 mb-1.5">
              Nama Barang *
            </label>
            <input
              id="prod-name"
              name="name"
              type="text"
              value={form.name}
              onChange={handleChange}
              placeholder="Contoh: Semen Tiga Roda 50kg"
              className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-[#1d5fa7]"
            />
          </div>

          {/* Merk & Satuan (Dropdown + Quick Add) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Merk */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="prod-brand" className="block text-sm font-semibold text-slate-700">
                  Merk
                </label>
                <button
                  type="button"
                  onClick={() => setAddingBrand((v) => !v)}
                  className="text-xs font-semibold text-[#1d5fa7] hover:underline"
                >
                  {addingBrand ? 'Batal' : '+ Tambah Merk'}
                </button>
              </div>

              {addingBrand ? (
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newBrandName}
                    onChange={(e) => setNewBrandName(e.target.value)}
                    placeholder="Nama merk baru..."
                    className="flex-1 px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-[#1d5fa7]"
                  />
                  <button
                    type="button"
                    onClick={handleSaveNewBrand}
                    className="px-3.5 py-2 rounded-lg bg-[#1d5fa7] text-white text-xs font-semibold"
                  >
                    Simpan
                  </button>
                </div>
              ) : (
                <div className="relative">
                  <input
                    id="prod-brand"
                    name="brand"
                    type="text"
                    autoComplete="off"
                    value={form.brand}
                    onChange={(e) => {
                      handleChange(e)
                      setBrandOpen(true)
                    }}
                    onFocus={() => setBrandOpen(true)}
                    onBlur={() => setTimeout(() => setBrandOpen(false), 150)}
                    placeholder="Ketik atau pilih merk..."
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 bg-white focus:outline-none focus:border-[#1d5fa7]"
                  />
                  {brandOpen && (
                    <div className="absolute z-20 left-0 right-0 mt-1 bg-white border border-slate-200 rounded-lg shadow-lg max-h-48 overflow-y-auto divide-y divide-slate-100">
                      {brands
                        .filter((b) =>
                          b.toLowerCase().includes((form.brand || '').toLowerCase())
                        )
                        .slice(0, 50)
                        .map((b) => (
                          <button
                            key={b}
                            type="button"
                            onMouseDown={(e) => {
                              e.preventDefault()
                              setForm((prev) => ({ ...prev, brand: b }))
                              setBrandOpen(false)
                            }}
                            className="w-full text-left px-3.5 py-2 text-sm text-slate-800 hover:bg-slate-50"
                          >
                            {b}
                          </button>
                        ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Satuan */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="prod-unit" className="block text-sm font-semibold text-slate-700">
                  Satuan
                </label>
                <button
                  type="button"
                  onClick={() => setAddingUnit((v) => !v)}
                  className="text-xs font-semibold text-[#1d5fa7] hover:underline"
                >
                  {addingUnit ? 'Batal' : '+ Tambah Satuan'}
                </button>
              </div>

              {addingUnit ? (
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newUnitName}
                    onChange={(e) => setNewUnitName(e.target.value)}
                    placeholder="Nama satuan baru (pcs, dus)..."
                    className="flex-1 px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-[#1d5fa7]"
                  />
                  <button
                    type="button"
                    onClick={handleSaveNewUnit}
                    className="px-3.5 py-2 rounded-lg bg-[#1d5fa7] text-white text-xs font-semibold"
                  >
                    Simpan
                  </button>
                </div>
              ) : (
                <div className="relative">
                  <input
                    id="prod-unit"
                    name="stock_unit"
                    type="text"
                    autoComplete="off"
                    value={form.stock_unit}
                    onChange={(e) => {
                      handleChange(e)
                      setUnitOpen(true)
                    }}
                    onFocus={() => setUnitOpen(true)}
                    onBlur={() => setTimeout(() => setUnitOpen(false), 150)}
                    placeholder="Ketik atau pilih satuan..."
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 bg-white focus:outline-none focus:border-[#1d5fa7]"
                  />
                  {unitOpen && (
                    <div className="absolute z-20 left-0 right-0 mt-1 bg-white border border-slate-200 rounded-lg shadow-lg max-h-48 overflow-y-auto divide-y divide-slate-100">
                      {units
                        .filter((u) =>
                          u.toLowerCase().includes((form.stock_unit || '').toLowerCase())
                        )
                        .slice(0, 50)
                        .map((u) => (
                          <button
                            key={u}
                            type="button"
                            onMouseDown={(e) => {
                              e.preventDefault()
                              setForm((prev) => ({ ...prev, stock_unit: u }))
                              setUnitOpen(false)
                            }}
                            className="w-full text-left px-3.5 py-2 text-sm text-slate-800 hover:bg-slate-50"
                          >
                            {u}
                          </button>
                        ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* 3 Harga */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="prod-p1" className="block text-sm font-semibold text-slate-700 mb-1.5">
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
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-[#1d5fa7]"
              />
            </div>
            <div>
              <label htmlFor="prod-p2" className="block text-sm font-semibold text-slate-700 mb-1.5">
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
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-[#1d5fa7]"
              />
            </div>
            <div>
              <label htmlFor="prod-pcash" className="block text-sm font-semibold text-slate-700 mb-1.5">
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
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-[#1d5fa7]"
              />
            </div>
          </div>

          {/* Stok */}
          {!hideStockFields && (
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-3">
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  name="is_stock_counted"
                  checked={form.is_stock_counted}
                  onChange={handleChange}
                  className="w-4 h-4 rounded border-slate-300 text-[#1d5fa7]"
                />
                <span className="text-sm font-semibold text-slate-900">
                  Stok sudah dihitung
                </span>
              </label>

              {form.is_stock_counted && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                  <div>
                    <label htmlFor="prod-stock" className="block text-xs font-semibold text-slate-600 mb-1.5">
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
                      className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 bg-white focus:outline-none focus:border-[#1d5fa7]"
                    />
                  </div>
                  <div>
                    <label htmlFor="prod-min" className="block text-xs font-semibold text-slate-600 mb-1.5">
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
                      className="w-full px-3.5 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 bg-white focus:outline-none focus:border-[#1d5fa7]"
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {error && (
            <div className="bg-amber-50 border border-amber-200 rounded-lg px-4 py-3">
              <p className="text-amber-800 text-sm font-semibold">{error}</p>
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-lg border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 rounded-lg bg-[#1d5fa7] hover:bg-[#174d8a] disabled:opacity-50 text-white text-sm font-semibold"
            >
              {saving ? 'Menyimpan...' : isEdit ? 'Simpan Perubahan' : 'Simpan Barang'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
