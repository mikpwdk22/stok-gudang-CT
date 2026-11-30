import axios from 'axios'

// ─── Base Axios Instance ───────────────────────────────────────────────────────
const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080',
  headers: {
    'Content-Type': 'application/json',
  },
})

// ─── Request Interceptor ──────────────────────────────────────────────────────
// Automatically attach "Authorization: Bearer <token>" from localStorage
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('ctstock_token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error)
)

// ─── Response Interceptor ─────────────────────────────────────────────────────
// If backend sends 401 Unauthorized → wipe local storage and go to /login
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('ctstock_token')
      localStorage.removeItem('ctstock_user')
      window.location.href = '/login'
    }
    return Promise.reject(error)
  }
)

export default apiClient
