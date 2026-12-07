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
      {/* ── Export to Excel Card ───────────────────────────────────────────── */}
      <div className="bg-white rounded-xl border-2 border-gray-300 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-gray-900">Laporan Stok Gudang (Excel)</h2>
          <p className="text-base text-gray-600 mt-1">
            Unduh semua data barang, harga, dan stok terbaru ke file Excel (.xlsx).
          </p>
        </div>
        <button
          type="button"
          onClick={handleExportExcel}
          disabled={exporting}
          className="px-7 py-4 rounded-xl bg-green-700 hover:bg-green-800 disabled:bg-green-400 text-white text-lg font-bold shrink-0"
        >
          {exporting ? 'Mengunduh...' : 'Download Laporan Excel'}
        </button>
      </div>

      {/* Error */}
      {error && (
        <div className="bg-red-100 border-2 border-red-400 rounded-xl px-5 py-4">
          <p className="text-red-800 text-base font-bold">{error}</p>
        </div>
      )}

      {/* ── Stock Opname Audit History ─────────────────────────────────────── */}
      <div className="bg-white rounded-xl border-2 border-gray-300 overflow-hidden">
        <div className="px-6 py-4 border-b-2 border-gray-200 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-gray-900">Riwayat Stock Opname</h2>
            <p className="text-sm text-gray-500">
              Catatan penyesuaian stok fisik (untuk melakukan opname, klik tombol Opname di Daftar Barang).
            </p>
          </div>
          <span className="text-sm font-semibold text-gray-500 shrink-0">
            {reconciliations.length} catatan
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-100 border-b-2 border-gray-300 text-gray-800 text-sm font-bold uppercase">
                <th className="px-5 py-4">Tanggal</th>
                <th className="px-4 py-4">Nama Barang</th>
                <th className="px-4 py-4">Stok Sistem</th>
                <th className="px-4 py-4">Stok Fisik</th>
                <th className="px-4 py-4">Selisih</th>
                <th className="px-4 py-4">Alasan</th>
                <th className="px-5 py-4">Oleh</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 text-base">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-lg text-gray-500 font-medium">
                    Memuat riwayat stock opname...
                  </td>
                </tr>
              ) : reconciliations.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-lg text-gray-500 font-medium">
                    Belum ada catatan stock opname.
                  </td>
                </tr>
              ) : (
                reconciliations.map((rec) => {
                  const diff = rec.difference ?? ((rec.physical_stock ?? 0) - (rec.system_stock ?? 0))
                  return (
                    <tr key={rec.id} className="hover:bg-gray-50">
                      <td className="px-5 py-4 text-gray-700 whitespace-nowrap">
                        {formatDateTime(rec.reconciled_at || rec.created_at)}
                      </td>
                      <td className="px-4 py-4 font-bold text-gray-900">
                        {rec.product_name || `Produk #${rec.product_id}`}
                      </td>
                      <td className="px-4 py-4 text-gray-700">
                        {rec.system_stock ?? '—'}
                      </td>
                      <td className="px-4 py-4 font-bold text-gray-900">
                        {rec.physical_stock ?? '—'}
                      </td>
                      <td className={`px-4 py-4 font-bold whitespace-nowrap ${
                        diff > 0 ? 'text-green-700' : diff < 0 ? 'text-red-700' : 'text-gray-700'
                      }`}>
                        {diff > 0 ? `+${diff}` : diff}
                      </td>
                      <td className="px-4 py-4 text-gray-700">
                        {rec.reason || '—'}
                      </td>
                      <td className="px-5 py-4 font-semibold text-gray-800 whitespace-nowrap">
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
