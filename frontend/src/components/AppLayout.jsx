import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'

// Nav items — label must be crystal clear for a non-tech user
const NAV_ITEMS = [
  {
    to: '/dashboard',
    label: 'Beranda',
    icon: (
      <svg className="w-6 h-6 shrink-0" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6A2.25 2.25 0 016 3.75h2.25A2.25 2.25 0 0110.5 6v2.25a2.25 2.25 0 01-2.25 2.25H6a2.25 2.25 0 01-2.25-2.25V6zM3.75 15.75A2.25 2.25 0 016 13.5h2.25a2.25 2.25 0 012.25 2.25V18a2.25 2.25 0 01-2.25 2.25H6A2.25 2.25 0 013.75 18v-2.25zM13.5 6a2.25 2.25 0 012.25-2.25H18A2.25 2.25 0 0120.25 6v2.25A2.25 2.25 0 0118 10.5h-2.25A2.25 2.25 0 0113.5 8.25V6zM13.5 15.75a2.25 2.25 0 012.25-2.25H18a2.25 2.25 0 012.25 2.25V18A2.25 2.25 0 0118 20.25h-2.25A2.25 2.25 0 0113.5 18v-2.25z" />
      </svg>
    ),
  },
  {
    to: '/products',
    label: 'Daftar Barang',
    icon: (
      <svg className="w-6 h-6 shrink-0" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
      </svg>
    ),
  },
  {
    to: '/stock/in',
    label: 'Barang Masuk',
    icon: (
      <svg className="w-6 h-6 shrink-0" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 8.25H7.5a2.25 2.25 0 00-2.25 2.25v9a2.25 2.25 0 002.25 2.25h9a2.25 2.25 0 002.25-2.25v-9a2.25 2.25 0 00-2.25-2.25H15M9 12l3 3m0 0l3-3m-3 3V2.25" />
      </svg>
    ),
  },
  {
    to: '/stock/out',
    label: 'Barang Keluar',
    icon: (
      <svg className="w-6 h-6 shrink-0" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 8.25H7.5a2.25 2.25 0 00-2.25 2.25v9a2.25 2.25 0 002.25 2.25h9a2.25 2.25 0 002.25-2.25v-9a2.25 2.25 0 00-2.25-2.25H15m0-3l-3-3m0 0L9 5.25M12 2.25v13.5" />
      </svg>
    ),
  },
  {
    to: '/transactions',
    label: 'Riwayat',
    icon: (
      <svg className="w-6 h-6 shrink-0" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    ),
  },
  {
    to: '/reports',
    label: 'Laporan',
    icon: (
      <svg className="w-6 h-6 shrink-0" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" />
      </svg>
    ),
  },
]

// Active = solid blue bg + white text. Inactive = plain dark text, blue bg on hover.
const linkClass = ({ isActive }) =>
  [
    'flex items-center gap-4 px-4 py-4 rounded-lg text-base font-semibold transition-colors',
    isActive
      ? 'bg-blue-700 text-white'
      : 'text-gray-800 hover:bg-blue-50 hover:text-blue-800',
  ].join(' ')

export default function AppLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/login', { replace: true })
  }

  return (
    <div className="flex min-h-screen bg-gray-100">

      {/* ── Sidebar ───────────────────────────────────────────────────────── */}
      <aside className="w-72 shrink-0 flex flex-col bg-white border-r-2 border-gray-300">

        {/* Brand */}
        <div className="px-6 py-6 border-b-2 border-gray-200">
          <p className="text-2xl font-bold text-gray-900 leading-tight">CTStock</p>
          <p className="text-sm text-gray-500 mt-0.5">Stok Gudang Toko CT</p>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-4 py-5 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={linkClass}
              end={item.to === '/dashboard'}
            >
              {item.icon}
              {item.label}
            </NavLink>
          ))}
        </nav>

        {/* User + Logout */}
        <div className="border-t-2 border-gray-200 px-4 py-5 space-y-3">
          {/* Who's logged in */}
          <div className="px-2">
            <p className="text-xs text-gray-500 uppercase tracking-wide font-semibold">
              Login sebagai
            </p>
            <p className="text-lg font-bold text-gray-900 mt-0.5">
              {user?.full_name ?? '—'}
            </p>
          </div>

          {/* Logout */}
          <button
            onClick={handleLogout}
            className="flex items-center gap-3 w-full px-4 py-4 rounded-lg border-2 border-red-400 text-red-700 text-base font-bold hover:bg-red-50 transition-colors focus:outline-none focus:ring-4 focus:ring-red-200"
          >
            <svg className="w-6 h-6 shrink-0" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15M12 9l-3 3m0 0l3 3m-3-3h12.75" />
            </svg>
            Keluar
          </button>
        </div>
      </aside>

      {/* ── Main area ─────────────────────────────────────────────────────── */}
      <div className="flex-1 flex flex-col min-w-0">

        {/* Top bar */}
        <header className="bg-white border-b-2 border-gray-300 px-8 py-4 flex items-center justify-between">
          <PageTitle />
          <p className="text-sm text-gray-500">
            {new Date().toLocaleDateString('id-ID', {
              weekday: 'long',
              day: 'numeric',
              month: 'long',
              year: 'numeric',
            })}
          </p>
        </header>

        {/* Page content */}
        <main className="flex-1 p-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

function PageTitle() {
  const TITLES = {
    '/dashboard':    'Beranda',
    '/products':     'Daftar Barang',
    '/stock/in':     'Barang Masuk',
    '/stock/out':    'Barang Keluar',
    '/transactions': 'Riwayat Transaksi',
    '/reports':      'Laporan',
  }
  const path = window.location.pathname
  const title = Object.entries(TITLES).find(([key]) => path.startsWith(key))?.[1] ?? 'CTStock'
  return <h1 className="text-xl font-bold text-gray-900">{title}</h1>
}
