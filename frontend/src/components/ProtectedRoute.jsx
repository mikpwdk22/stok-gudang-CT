import { Navigate, Outlet } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'

/**
 * ProtectedRoute
 *
 * Wraps all private pages. If the user is not authenticated, redirects to /login.
 * Shows nothing while the token is being verified on page refresh (loading state).
 *
 * Usage in App.jsx:
 *   <Route element={<ProtectedRoute />}>
 *     <Route path="/dashboard" element={<Dashboard />} />
 *     <Route path="/products"  element={<Products />} />
 *     ...
 *   </Route>
 */
export default function ProtectedRoute() {
  const { isAuthenticated, loading } = useAuth()

  // Still verifying token from localStorage — show nothing (or a spinner)
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p className="text-gray-500">Memuat...</p>
      </div>
    )
  }

  // Not logged in → redirect to /login, preserving the page they tried to visit
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />
  }

  // Logged in → render the matched child route
  return <Outlet />
}
