// One shared Axios instance for every API call in the app.
import axios from 'axios'

const api = axios.create({
  // In development this is "/api" (Vite forwards it to localhost:5000).
  // In production we set VITE_API_URL to the Render server address.
  baseURL: import.meta.env.VITE_API_URL || '/api',
})

// Before every request, attach the login token if we have one.
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// If the server says our token is no longer valid (401), log out and go to
// the login page. (Not for the login request itself: there a 401 just means
// "wrong password", which the login form shows.)
api.interceptors.response.use(
  (res) => res,
  (err) => {
    const isLogin = err.config?.url?.includes('/auth/login')
    if (err.response?.status === 401 && !isLogin && localStorage.getItem('token')) {
      localStorage.removeItem('token')
      window.location.href = '/login'
    }
    // 402 = the centre's plan has expired: tell the banner to refresh.
    if (err.response?.status === 402) {
      window.dispatchEvent(new Event('coachdesk:billing-changed'))
    }
    return Promise.reject(err)
  },
)

export default api
