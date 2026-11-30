import { createContext, useContext, useEffect, useState } from 'react'
import apiClient from '../api/client'

// ─── Context Creation ─────────────────────────────────────────────────────────
const AuthContext = createContext(null)

// ─── Provider ─────────────────────────────────────────────────────────────────
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [token, setToken] = useState(() => localStorage.getItem('ctstock_token'))
  const [loading, setLoading] = useState(true) // true while we verify token on refresh

  // On first mount (or token change): if a token exists, verify it with GET /api/auth/me
  useEffect(() => {
    if (!token) {
      setLoading(false)
      return
    }

    apiClient
      .get('/api/auth/me')
      .then((res) => {
        // res.data is UserResponse: { id, username, full_name }
        setUser(res.data)
      })
      .catch(() => {
        // Token is invalid / expired — clean up
        logout()
      })
      .finally(() => {
        setLoading(false)
      })
  }, []) // only run once on mount

  // ── login() ────────────────────────────────────────────────────────────────
  // Called by the Login page after POST /api/auth/login succeeds.
  // Receives the token string and user object from the API response.
  const login = (newToken, newUser) => {
    localStorage.setItem('ctstock_token', newToken)
    localStorage.setItem('ctstock_user', JSON.stringify(newUser))
    setToken(newToken)
    setUser(newUser)
  }

  // ── logout() ───────────────────────────────────────────────────────────────
  const logout = () => {
    localStorage.removeItem('ctstock_token')
    localStorage.removeItem('ctstock_user')
    setToken(null)
    setUser(null)
  }

  const value = {
    user,       // { id, username, full_name } or null
    token,      // JWT string or null
    loading,    // true while verifying token on page refresh
    login,
    logout,
    isAuthenticated: !!user,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// ─── Custom Hook ──────────────────────────────────────────────────────────────
// Usage: const { user, login, logout, isAuthenticated } = useAuth()
export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used inside an <AuthProvider>')
  }
  return context
}

export default AuthContext
