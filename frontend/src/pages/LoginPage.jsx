import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import apiClient from '../api/client'

export default function LoginPage() {
  const navigate = useNavigate()
  const { login } = useAuth()

  const [form, setForm]     = useState({ username: '', password: '' })
  const [error, setError]   = useState('')
  const [loading, setLoading] = useState(false)

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }))
    setError('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.username || !form.password) {
      setError('Username dan password harus diisi.')
      return
    }
    setLoading(true)
    try {
      const res = await apiClient.post('/api/auth/login', {
        username: form.username,
        password: form.password,
      })
      const { token, user } = res.data
      login(token, user)
      navigate('/dashboard', { replace: true })
    } catch (err) {
      const msg =
        err.response?.data?.error ||
        'Login gagal. Periksa username dan password kamu.'
      setError(msg)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100 px-4">
      <div className="w-full max-w-md">

        {/* Header */}
        <div className="text-center mb-8">
          <p className="text-4xl font-bold text-gray-900 tracking-tight">CTStock</p>
          <p className="text-lg text-gray-600 mt-2">Sistem Stok Gudang Toko CT</p>
        </div>

        {/* Form card */}
        <div className="bg-white rounded-xl border border-gray-300 p-8">
          <form onSubmit={handleSubmit} className="space-y-6">

            {/* Username */}
            <div>
              <label
                htmlFor="username"
                className="block text-lg font-semibold text-gray-800 mb-2"
              >
                Username
              </label>
              <input
                id="username"
                name="username"
                type="text"
                autoComplete="username"
                autoFocus
                value={form.username}
                onChange={handleChange}
                placeholder="Ketik username kamu"
                className="w-full px-4 py-4 rounded-lg border-2 border-gray-400 text-xl text-gray-900 placeholder-gray-400 focus:outline-none focus:border-blue-600 transition"
              />
            </div>

            {/* Password */}
            <div>
              <label
                htmlFor="password"
                className="block text-lg font-semibold text-gray-800 mb-2"
              >
                Password
              </label>
              <input
                id="password"
                name="password"
                type="password"
                autoComplete="current-password"
                value={form.password}
                onChange={handleChange}
                placeholder="Ketik password kamu"
                className="w-full px-4 py-4 rounded-lg border-2 border-gray-400 text-xl text-gray-900 placeholder-gray-400 focus:outline-none focus:border-blue-600 transition"
              />
            </div>

            {/* Error */}
            {error && (
              <div className="bg-red-100 border-2 border-red-400 rounded-lg px-4 py-3">
                <p className="text-red-800 text-base font-semibold">{error}</p>
              </div>
            )}

            {/* Submit */}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-5 rounded-lg bg-blue-700 hover:bg-blue-800 disabled:bg-blue-400 text-white text-xl font-bold transition focus:outline-none focus:ring-4 focus:ring-blue-300"
            >
              {loading ? 'Memproses...' : 'MASUK'}
            </button>
          </form>
        </div>

        <p className="text-center text-sm text-gray-400 mt-6">CTStock — Toko CT</p>
      </div>
    </div>
  )
}
