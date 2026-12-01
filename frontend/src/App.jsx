import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './contexts/AuthContext'
import ProtectedRoute from './components/ProtectedRoute'
import AppLayout from './components/AppLayout'

// Pages
import LoginPage       from './pages/LoginPage'
import DashboardPage   from './pages/DashboardPage'
import ProductsPage    from './pages/ProductsPage'
import StockInPage     from './pages/StockInPage'
import StockOutPage    from './pages/StockOutPage'
import TransactionsPage from './pages/TransactionsPage'
import ReportsPage     from './pages/ReportsPage'

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          {/* ── Public ─────────────────────────────────────────────── */}
          <Route path="/login" element={<LoginPage />} />

          {/* ── Protected: wrapped in sidebar layout ───────────────── */}
          <Route element={<ProtectedRoute />}>
            <Route element={<AppLayout />}>
              <Route path="/dashboard"        element={<DashboardPage />} />
              <Route path="/products"         element={<ProductsPage />} />
              <Route path="/stock/in"         element={<StockInPage />} />
              <Route path="/stock/out"        element={<StockOutPage />} />
              <Route path="/transactions"     element={<TransactionsPage />} />
              <Route path="/reports"          element={<ReportsPage />} />
            </Route>
          </Route>

          {/* ── Fallbacks ──────────────────────────────────────────── */}
          <Route path="/"  element={<Navigate to="/dashboard" replace />} />
          <Route path="*"  element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}
