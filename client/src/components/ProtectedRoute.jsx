// Guards pages that need a login.
//   <Route element={<ProtectedRoute roles={['ADMIN']} />}> ...admin pages... </Route>
// Not logged in -> go to /login. Wrong role -> go to your own home page.
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { homePath, useAuth } from '../context/AuthContext'
import { Loading } from './ui'

export default function ProtectedRoute({ roles }) {
  const { user, loading } = useAuth()
  const location = useLocation()

  if (loading) return <Loading />
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />
  if (roles && !roles.includes(user.role)) return <Navigate to={homePath(user.role)} replace />

  return <Outlet />
}
