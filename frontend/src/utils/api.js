import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL
    ? `${import.meta.env.VITE_API_URL}/api/v1`
    : '/api/v1',
  timeout: 30_000,
  headers: { 'Content-Type': 'application/json' },
})

// Re-attach token on every request (in case of tab refresh)
api.interceptors.request.use((config) => {
  const raw = localStorage.getItem('fleetforge-auth')
  if (raw) {
    try {
      const { state } = JSON.parse(raw)
      if (state?.token) {
        config.headers['Authorization'] = `Bearer ${state.token}`
      }
    } catch (_) {}
  }
  return config
})

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('fleetforge-auth')
      window.location.href = '/login'
    }
    return Promise.reject(err)
  }
)

export default api
