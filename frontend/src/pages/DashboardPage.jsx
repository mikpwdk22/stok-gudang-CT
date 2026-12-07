import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import apiClient from '../api/client'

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

const TYPE_BADGE = {
  stock_in: { label: 'Masuk', cls: 'bg-green-100 text-green-800' },
  stock_out: { label: 'Keluar', cls: 'bg-red-100 text-red-800' },
  opening_stock: { label: 'Stok Awal', cls: 'bg-blue-100 text-blue-800' },
  stock_adjustment: { label: 'Penyesuaian', cls: 'bg-amber-100 text-amber-800' },
}

export default function DashboardPage() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    apiClient
      .get('/api/dashboard')
      .then((res) => {
        if (active) setData(res.data)
      })
      .catch((err) => {
        if (active) {
          setError(err.response?.data?.error || 'Gagal memuat data beranda.')
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  if (loading) {
    return (
      <div className="bg-white rounded-xl border-2 border-gray-300 p-12 text-center">
        <p className="text-xl font-bold text-gray-500">Memuat ringkasan gudang...</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="bg-red-100 border-2 border-red-400 rounded-xl px-6 py-5">
        <p className="text-red-900 text-lg font-bold">{error}</p>
      </div>
    )
  }

  const totalProducts = data?.total_catalog_products ?? 0
  const counted = data?.counted_products ?? 0
  const uncounted = data?.uncounted_products ?? 0
  const lowStockCount = data?.low_stock_count ?? 0
  const todayInCount = data?.today_movements?.stock_in_count ?? 0
  const todayOutCount = data?.today_movements?.stock_out_count ?? 0
  const lowStockAlerts = data?.low_stock_alerts ?? []
  const recentTx = data?.recent_transactions ?? []

  return (
    <div className="space-y-6">
      {/* ── 5 Summary Cards ────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-5">
        {/* 1. Total Products */}
        <div className="bg-white rounded-xl border-2 border-gray-300 p-6">
          <p className="text-sm font-bold text-gray-500 uppercase">Total Barang</p>
          <p className="text-4xl font-bold text-gray-900 mt-2">
            {totalProducts.toLocaleString('id-ID')}
          </p>
          <p className="text-sm text-gray-600 mt-1">Barang di katalog</p>
        </div>

        {/* 2. Counted vs Uncounted */}
        <div className="bg-white rounded-xl border-2 border-gray-300 p-6">
          <p className="text-sm font-bold text-gray-500 uppercase">Status Hitung Stok</p>
          <p className="text-3xl font-bold text-gray-900 mt-2">
            {counted.toLocaleString('id-ID')}{' '}
            <span className="text-lg font-semibold text-gray-500">
              / {uncounted.toLocaleString('id-ID')} belum
            </span>
          </p>
          <p className="text-sm text-gray-600 mt-1">Sudah dihitung vs belum</p>
        </div>

        {/* 3. Low-Stock Alerts */}
        <div className={`rounded-xl border-2 p-6 ${lowStockCount > 0 ? 'bg-red-50 border-red-400' : 'bg-white border-gray-300'}`}>
          <p className={`text-sm font-bold uppercase ${lowStockCount > 0 ? 'text-red-700' : 'text-gray-500'}`}>
            Stok Menipis
          </p>
          <p className={`text-4xl font-bold mt-2 ${lowStockCount > 0 ? 'text-red-800' : 'text-gray-900'}`}>
            {lowStockCount.toLocaleString('id-ID')}
          </p>
          <p className={`text-sm mt-1 ${lowStockCount > 0 ? 'text-red-700 font-semibold' : 'text-gray-600'}`}>
            Perlu segera restock
          </p>
        </div>

        {/* 4. Today's Stock In (product types) */}
        <div className="bg-white rounded-xl border-2 border-gray-300 p-6">
          <p className="text-sm font-bold text-gray-500 uppercase">Jenis Barang Masuk</p>
          <p className="text-4xl font-bold text-green-700 mt-2">{todayInCount}</p>
          <p className="text-sm text-gray-600 mt-1">Jenis barang masuk hari ini</p>
        </div>

        {/* 5. Today's Stock Out (product types) */}
        <div className="bg-white rounded-xl border-2 border-gray-300 p-6">
          <p className="text-sm font-bold text-gray-500 uppercase">Jenis Barang Keluar</p>
          <p className="text-4xl font-bold text-red-700 mt-2">{todayOutCount}</p>
          <p className="text-sm text-gray-600 mt-1">Jenis barang keluar hari ini</p>
        </div>
      </div>

      {/* ── Low-Stock Table ────────────────────────────────────────────────── */}
      <div className="bg-white rounded-xl border-2 border-gray-300 overflow-hidden">
        <div className="px-6 py-4 border-b-2 border-gray-200 flex items-center justify-between">
          <h2 className="text-lg font-bold text-gray-900">
            Barang Stok Menipis ({lowStockAlerts.length})
          </h2>
          <Link
            to="/stock/in"
            className="px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-bold"
          >
            + Catat Barang Masuk
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-100 border-b-2 border-gray-300 text-gray-800 text-sm font-bold uppercase">
                <th className="px-5 py-3.5">Nama Barang</th>
                <th className="px-4 py-3.5">Merk</th>
                <th className="px-4 py-3.5">Stok Sekarang</th>
                <th className="px-5 py-3.5">Batas Minimum</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 text-base">
              {lowStockAlerts.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-6 py-8 text-center text-gray-500 font-medium">
                    Semua stok yang sudah dihitung masih aman.
                  </td>
                </tr>
              ) : (
                lowStockAlerts.map((item) => (
                  <tr key={item.id} className="hover:bg-red-50/40">
                    <td className="px-5 py-3.5 font-bold text-gray-900">{item.name}</td>
                    <td className="px-4 py-3.5 text-gray-700">{item.brand || '—'}</td>
                    <td className="px-4 py-3.5 font-bold text-red-700">
                      {item.current_stock ?? 0} {item.stock_unit || ''}
                    </td>
                    <td className="px-5 py-3.5 text-gray-700">
                      {item.min_stock_alert} {item.stock_unit || ''}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── Recent Activity ────────────────────────────────────────────────── */}
      <div className="bg-white rounded-xl border-2 border-gray-300 overflow-hidden">
        <div className="px-6 py-4 border-b-2 border-gray-200 flex items-center justify-between">
          <h2 className="text-lg font-bold text-gray-900">Aktivitas Terbaru</h2>
          <Link
            to="/transactions"
            className="text-base font-bold text-blue-700 hover:underline"
          >
            Lihat Semua Riwayat
          </Link>
        </div>

        <div className="divide-y divide-gray-200">
          {recentTx.length === 0 ? (
            <p className="px-6 py-8 text-center text-gray-500 font-medium">
              Belum ada aktivitas transaksi.
            </p>
          ) : (
            recentTx.map((tx) => {
              const badge = TYPE_BADGE[tx.transaction_type] ?? {
                label: tx.transaction_type || '—',
                cls: 'bg-gray-200 text-gray-800',
              }
              const isOut = tx.transaction_type === 'stock_out'
              return (
                <div key={tx.id} className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex items-center gap-3">
                      <span className={`inline-block px-3 py-1 rounded-md text-sm font-bold ${badge.cls}`}>
                        {badge.label}
                      </span>
                      <span className="font-bold text-gray-900">{tx.user_full_name || '—'}</span>
                      <span className="text-sm text-gray-500">
                        {formatDateTime(tx.transaction_date || tx.created_at)}
                      </span>
                    </div>
                    <p className="text-base text-gray-700">
                      {tx.notes || '—'}
                    </p>
                  </div>

                  <div className="text-base font-bold shrink-0">
                    {tx.items && tx.items.length > 0
                      ? tx.items.map((it, idx) => (
                          <span key={idx} className={`block sm:text-right ${isOut ? 'text-red-700' : 'text-green-700'}`}>
                            {it.product_name || `Produk #${it.product_id}`}: {isOut ? '-' : '+'}{it.quantity} {it.unit_snapshot || ''}
                          </span>
                        ))
                      : null}
                  </div>
                </div>
              )
            })
          )}
        </div>
      </div>
    </div>
  )
}
