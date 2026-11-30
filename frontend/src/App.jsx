import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './contexts/AuthContext'
import ProtectedRoute from './components/ProtectedRoute'

// ── Placeholder pages (will be replaced phase by phase) ──────────────────────
function LoginPage() {
  return <div className="p-8 text-center"><h1 className="text-2xl font-bold">Login — Phase 2</h1></div>
}
function DashboardPage() {
  return <div className="p-8"><h1 className="text-2xl font-bold">Dashboard — Phase 6</h1></div>
}
function ProductsPage() {
  return <div className="p-8"><h1 className="text-2xl font-bold">Products — Phase 3</h1></div>
}
function StockInPage() {
  return <div className="p-8"><h1 className="text-2xl font-bold">Stock In — Phase 4</h1></div>
}
function StockOutPage() {
  return <div className="p-8"><h1 className="text-2xl font-bold">Stock Out — Phase 4</h1></div>
}
function TransactionsPage() {
  return <div className="p-8"><h1 className="text-2xl font-bold">History — Phase 5</h1></div>
}
function ReportsPage() {
  return <div className="p-8"><h1 className="text-2xl font-bold">Reports — Phase 7</h1></div>
}

// ─────────────────────────────────────────────────────────────────────────────
export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          {/* Public route */}
          <Route path="/login" element={<LoginPage />} />

          {/* Protected routes — all wrapped by ProtectedRoute */}
          <Route element={<ProtectedRoute />}>
            <Route path="/dashboard"       element={<DashboardPage />} />
            <Route path="/products"        element={<ProductsPage />} />
            <Route path="/stock/in"        element={<StockInPage />} />
            <Route path="/stock/out"       element={<StockOutPage />} />
            <Route path="/transactions"    element={<TransactionsPage />} />
            <Route path="/reports"         element={<ReportsPage />} />
          </Route>

          {/* Root redirect */}
          <Route path="/" element={<Navigate to="/dashboard" replace />} />

          {/* 404 fallback */}
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}
