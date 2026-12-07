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
  stock_in: { label: 'Masuk', cls: 'bg-emerald-50 text-emerald-700 border border-emerald-200' },
  stock_out: { label: 'Keluar', cls: 'bg-red-50 text-red-700 border border-red-200' },
  opening_stock: { label: 'Stok Awal', cls: 'bg-blue-50 text-blue-700 border border-blue-200' },
  stock_adjustment: { label: 'Penyesuaian', cls: 'bg-amber-50 text-amber-700 border border-amber-200' },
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
      {/* Page Header */}
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-[#1d5fa7]">
          CTSTOCK / WAREHOUSE
        </p>
        <h2 className="text-2xl font-bold text-slate-900 mt-1">Ringkasan Gudang</h2>
        <p className="text-sm text-slate-500 mt-0.5">
          Pantau kondisi stok gudang hari ini.
        </p>
      </div>

      {error && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 text-sm font-medium text-amber-800">
          {error}
        </div>
      )}

      {loading ? (
        <div className="bg-white rounded-xl border border-slate-200 p-10 text-center text-sm text-slate-500">
          Memuat ringkasan gudang...
        </div>
      ) : (
        <>
          {/* 5 Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {/* 1. Total Barang */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-5">
              <div className="w-9 h-9 rounded-lg bg-blue-50 text-[#1d5fa7] flex items-center justify-center mb-3">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M21 7.5l-9-5.25L3 7.5m18 0l-9 5.25m9-5.25v9l-9 5.25M3 7.5l9 5.25M3 7.5v9l9 5.25m0-9v9" />
                </svg>
              </div>
              <p className="text-xs font-semibold text-slate-500">Total Barang</p>
              <p className="text-2xl font-bold text-slate-900 mt-1">
                {totalProducts.toLocaleString('id-ID')}
              </p>
              <p className="text-xs text-slate-400 mt-1">Barang di katalog</p>
            </div>

            {/* 2. Status Hitung */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-5">
              <div className="w-9 h-9 rounded-lg bg-blue-50 text-[#1d5fa7] flex items-center justify-center mb-3">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h3.75M9 15h3.75M9 18h3.75m3 .75H18a2.25 2.25 0 002.25-2.25V6.108c0-1.135-.845-2.098-1.976-2.192a48.424 48.424 0 00-1.123-.08m-5.801 0c-.065.21-.1.433-.1.664 0 .414.336.75.75.75h4.5a.75.75 0 00.75-.75 2.25 2.25 0 00-.1-.664m-5.8 0A2.251 2.251 0 0113.5 2.25H15c1.012 0 1.867.668 2.15 1.586m-5.8 0c-.376.023-.75.05-1.124.08C9.095 4.01 8.25 4.973 8.25 6.108V8.25m0 0H4.875c-.621 0-1.125.504-1.125 1.125v11.25c0 .621.504 1.125 1.125 1.125h9.75c.621 0 1.125-.504 1.125-1.125V9.375c0-.621-.504-1.125-1.125-1.125H8.25z" />
                </svg>
              </div>
              <p className="text-xs font-semibold text-slate-500">Sudah / Belum Dihitung</p>
              <p className="text-2xl font-bold text-slate-900 mt-1">
                {counted.toLocaleString('id-ID')}{' '}
                <span className="text-sm font-medium text-slate-400">
                  / {uncounted.toLocaleString('id-ID')}
                </span>
              </p>
              <p className="text-xs text-slate-400 mt-1">Progres hitung stok</p>
            </div>

            {/* 3. Stok Menipis */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-5">
              <div className={`w-9 h-9 rounded-lg flex items-center justify-center mb-3 ${
                lowStockCount > 0 ? 'bg-red-50 text-red-600' : 'bg-blue-50 text-[#1d5fa7]'
              }`}>
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
                </svg>
              </div>
              <p className="text-xs font-semibold text-slate-500">Stok Menipis</p>
              <p className={`text-2xl font-bold mt-1 ${lowStockCount > 0 ? 'text-red-600' : 'text-slate-900'}`}>
                {lowStockCount.toLocaleString('id-ID')}
              </p>
              <p className="text-xs text-slate-400 mt-1">Perlu segera restock</p>
            </div>

            {/* 4. Jenis Barang Masuk */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-5">
              <div className="w-9 h-9 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center mb-3">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 8.25H7.5a2.25 2.25 0 00-2.25 2.25v9a2.25 2.25 0 002.25 2.25h9a2.25 2.25 0 002.25-2.25v-9a2.25 2.25 0 00-2.25-2.25H15M9 12l3 3m0 0l3-3m-3 3V2.25" />
                </svg>
              </div>
              <p className="text-xs font-semibold text-slate-500">Jenis Barang Masuk</p>
              <p className="text-2xl font-bold text-emerald-700 mt-1">{todayInCount}</p>
              <p className="text-xs text-slate-400 mt-1">Jenis barang hari ini</p>
            </div>

            {/* 5. Jenis Barang Keluar */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-5">
              <div className="w-9 h-9 rounded-lg bg-red-50 text-red-600 flex items-center justify-center mb-3">
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 8.25H7.5a2.25 2.25 0 00-2.25 2.25v9a2.25 2.25 0 002.25 2.25h9a2.25 2.25 0 002.25-2.25v-9a2.25 2.25 0 00-2.25-2.25H15m0-3l-3-3m0 0L9 5.25M12 2.25v13.5" />
                </svg>
              </div>
              <p className="text-xs font-semibold text-slate-500">Jenis Barang Keluar</p>
              <p className="text-2xl font-bold text-red-600 mt-1">{todayOutCount}</p>
              <p className="text-xs text-slate-400 mt-1">Jenis barang hari ini</p>
            </div>
          </div>

          {/* 2-Column Bottom Section: Low-Stock Alerts & Recent Activity */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Low-Stock Alerts */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-base font-bold text-slate-900">
                  Stok Menipis ({lowStockAlerts.length})
                </h3>
                <Link
                  to="/stock/in"
                  className="text-xs font-semibold text-[#1d5fa7] hover:underline"
                >
                  + Barang Masuk
                </Link>
              </div>

              {lowStockAlerts.length === 0 ? (
                <p className="text-sm text-slate-400 py-4">
                  Tidak ada barang stok menipis.
                </p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {lowStockAlerts.map((item) => (
                    <div key={item.id} className="py-3 flex items-center justify-between gap-4">
                      <div>
                        <p className="text-sm font-semibold text-slate-900">{item.name}</p>
                        <p className="text-xs text-slate-400">{item.brand || '—'}</p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-sm font-bold text-red-600">
                          {item.current_stock ?? 0} {item.stock_unit || ''}
                        </p>
                        <p className="text-xs text-slate-400">
                          Min: {item.min_stock_alert} {item.stock_unit || ''}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Recent Activity */}
            <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-base font-bold text-slate-900">Aktivitas Terbaru</h3>
                <Link
                  to="/transactions"
                  className="text-xs font-semibold text-[#1d5fa7] hover:underline"
                >
                  Lihat Semua
                </Link>
              </div>

              {recentTx.length === 0 ? (
                <p className="text-sm text-slate-400 py-4">
                  Belum ada aktivitas terbaru.
                </p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {recentTx.map((tx) => {
                    const badge = TYPE_BADGE[tx.transaction_type] ?? {
                      label: tx.transaction_type || '—',
                      cls: 'bg-slate-100 text-slate-700',
                    }
                    const isOut = tx.transaction_type === 'stock_out'
                    return (
                      <div key={tx.id} className="py-3 flex items-start justify-between gap-3">
                        <div className="space-y-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className={`px-2 py-0.5 rounded text-xs font-semibold ${badge.cls}`}>
                              {badge.label}
                            </span>
                            <span className="text-sm font-semibold text-slate-900">
                              {tx.user_full_name || '—'}
                            </span>
                            <span className="text-xs text-slate-400">
                              {formatDateTime(tx.transaction_date || tx.created_at)}
                            </span>
                          </div>
                          <p className="text-xs text-slate-500 truncate">{tx.notes || '—'}</p>
                        </div>

                        <div className="text-xs font-semibold shrink-0 text-right">
                          {tx.items?.map((it, idx) => (
                            <span key={idx} className={`block ${isOut ? 'text-red-600' : 'text-emerald-700'}`}>
                              {it.product_name || `#${it.product_id}`}: {isOut ? '-' : '+'}{it.quantity} {it.unit_snapshot || ''}
                            </span>
                          ))}
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  )
}
