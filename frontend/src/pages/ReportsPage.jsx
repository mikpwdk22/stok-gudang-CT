import { useEffect, useState } from 'react'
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

export default function ReportsPage() {
  const [reconciliations, setReconciliations] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [exporting, setExporting] = useState(false)

  useEffect(() => {
    let active = true
    apiClient
      .get('/api/stock/reconciliations')
      .then((res) => {
        if (active) setReconciliations(res.data?.data ?? res.data ?? [])
      })
      .catch((err) => {
        if (active) {
          setError(err.response?.data?.error || 'Gagal memuat riwayat stock opname.')
        }
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const handleExportExcel = async () => {
    setExporting(true)
    setError('')
    try {
      const res = await apiClient.get('/api/reports/export', {
        responseType: 'blob',
      })
      const blob = new Blob([res.data], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      })
      const now = new Date()
      const dd = String(now.getDate()).padStart(2, '0')
      const mm = String(now.getMonth() + 1).padStart(2, '0')
      const yyyy = now.getFullYear()
      const filename = `CTStock_Laporan_Stok_${dd}-${mm}-${yyyy}.xlsx`

      const url = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.setAttribute('download', filename)
      document.body.appendChild(link)
      link.click()
      link.remove()
      window.URL.revokeObjectURL(url)
    } catch (err) {
      setError(err.response?.data?.error || 'Gagal mengunduh laporan Excel.')
    } finally {
      setExporting(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-[#1d5fa7]">
          CTSTOCK / WAREHOUSE
        </p>
        <h2 className="text-2xl font-bold text-slate-900 mt-1">Laporan</h2>
        <p className="text-sm text-slate-500 mt-0.5">
          Unduh laporan stok Excel dan lihat riwayat stock opname.
        </p>
      </div>

      {/* Export to Excel Card */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-base font-bold text-slate-900">Laporan Stok Excel</h3>
          <p className="text-sm text-slate-500 mt-0.5">
            Unduh data stok terbaru dan riwayat hitung ke file Excel (.xlsx).
          </p>
        </div>
        <button
          type="button"
          onClick={handleExportExcel}
          disabled={exporting}
          className="px-5 py-2.5 rounded-lg bg-[#157347] hover:bg-[#115c39] disabled:opacity-50 text-white text-sm font-semibold shrink-0 transition-colors"
        >
          {exporting ? 'Mengunduh...' : 'Download Laporan Excel'}
        </button>
      </div>

      {error && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 text-sm font-medium text-amber-800">
          {error}
        </div>
      )}

      {/* Stock Opname Audit History */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <h3 className="text-base font-bold text-slate-900">Riwayat Stock Opname</h3>
          <span className="text-xs font-medium text-slate-400">
            {reconciliations.length} catatan
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 text-xs font-semibold uppercase">
                <th className="px-5 py-3">Tanggal</th>
                <th className="px-4 py-3">Nama Barang</th>
                <th className="px-4 py-3">Stok Sistem</th>
                <th className="px-4 py-3">Stok Fisik</th>
                <th className="px-4 py-3">Selisih</th>
                <th className="px-4 py-3">Alasan</th>
                <th className="px-5 py-3">Oleh</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-slate-400">
                    Memuat riwayat stock opname...
                  </td>
                </tr>
              ) : reconciliations.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-slate-400">
                    Belum ada catatan stock opname.
                  </td>
                </tr>
              ) : (
                reconciliations.map((rec) => {
                  const diff = rec.difference ?? ((rec.physical_stock ?? 0) - (rec.system_stock ?? 0))
                  return (
                    <tr key={rec.id} className="hover:bg-slate-50/70">
                      <td className="px-5 py-3.5 text-slate-600 whitespace-nowrap">
                        {formatDateTime(rec.reconciled_at || rec.created_at)}
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-slate-900">
                        {rec.product_name || `Produk #${rec.product_id}`}
                      </td>
                      <td className="px-4 py-3.5 text-slate-600">
                        {rec.system_stock ?? '—'}
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-slate-900">
                        {rec.physical_stock ?? '—'}
                      </td>
                      <td className={`px-4 py-3.5 font-semibold whitespace-nowrap ${
                        diff > 0 ? 'text-emerald-700' : diff < 0 ? 'text-red-600' : 'text-slate-600'
                      }`}>
                        {diff > 0 ? `+${diff}` : diff}
                      </td>
                      <td className="px-4 py-3.5 text-slate-600">
                        {rec.reason || '—'}
                      </td>
                      <td className="px-5 py-3.5 font-medium text-slate-800 whitespace-nowrap">
                        {rec.user_full_name || '—'}
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
