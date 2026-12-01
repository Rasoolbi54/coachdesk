// Keeps track of who is logged in, for the whole app.
// Any component can call useAuth() to get { user, login, logout, ... }.
import { createContext, useContext, useEffect, useState } from 'react'
import api from '../api/axios'
export { homePath } from '../utils/roles'

const AuthContext = createContext(null)


export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  // true while we check a saved token on page load
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('token')))

  // On page load: if a token is saved, ask the server who it belongs to.
  useEffect(() => {
    if (!localStorage.getItem('token')) return
    api
      .get('/auth/me')
      .then((res) => setUser(res.data.user))
      .catch(() => localStorage.removeItem('token'))
      .finally(() => setLoading(false))
  }, [])

  // Saves the token from a login/register reply and remembers the user.
  const saveSession = ({ token, user }) => {
    localStorage.setItem('token', token)
    setUser(user)
    return user
  }

  const login = async (email, password) => saveSession((await api.post('/auth/login', { email, password })).data)

  const registerCentre = async (form) => saveSession((await api.post('/auth/register-centre', form)).data)

  const logout = () => {
    localStorage.removeItem('token')
    setUser(null)
  }

  // Lets Settings update the centre name shown in the sidebar.
  const updateUser = (changes) => setUser((u) => ({ ...u, ...changes }))

  return (
    <AuthContext.Provider value={{ user, loading, login, registerCentre, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => useContext(AuthContext)
