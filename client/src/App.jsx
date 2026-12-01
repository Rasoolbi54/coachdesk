// The map of the app: which page shows for which address, and who may see it.
//
//   /            landing page (public)
//   /login       login for everyone
//   /register    register a new centre
//   /app/...     the app itself, only after login. Each page also lists
//                which roles may open it; others are sent to their own home.
import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import AppLayout from './components/AppLayout'
import ProtectedRoute from './components/ProtectedRoute'
import { Loading } from './components/ui'
import { homePath, useAuth } from './context/AuthContext'

import Landing from './pages/Landing'
import Login from './pages/Login'
import RegisterCentre from './pages/RegisterCentre'
import NotFound from './pages/NotFound'

// Pages after login are loaded only when first opened, so the landing and
// login pages stay small and fast on phones. (AppLayout shows a spinner meanwhile.)
const Dashboard = lazy(() => import('./pages/admin/Dashboard'))
const Students = lazy(() => import('./pages/admin/Students'))
const StudentDetail = lazy(() => import('./pages/admin/StudentDetail'))
const Batches = lazy(() => import('./pages/admin/Batches'))
const BatchDetail = lazy(() => import('./pages/admin/BatchDetail'))
const Users = lazy(() => import('./pages/admin/Users'))
const Fees = lazy(() => import('./pages/admin/Fees'))
const Settings = lazy(() => import('./pages/admin/Settings'))
const Billing = lazy(() => import('./pages/admin/Billing'))

const Attendance = lazy(() => import('./pages/shared/Attendance'))
const Tests = lazy(() => import('./pages/shared/Tests'))
const TestMarks = lazy(() => import('./pages/shared/TestMarks'))

const MyBatches = lazy(() => import('./pages/teacher/MyBatches'))
const ChildOverview = lazy(() => import('./pages/parent/ChildOverview'))
const SuperAdmin = lazy(() => import('./pages/superadmin/SuperAdmin'))

const ADMIN = ['ADMIN']
const STAFF = ['ADMIN', 'TEACHER'] // owner and teachers share some pages

// "/app" on its own: go to the logged-in user's home page.
function AppHome() {
  const { user } = useAuth()
  return <Navigate to={homePath(user.role)} replace />
}

// Old addresses from before /app existed (e.g. bookmarks):
// /admin/students -> /app/students, /teacher -> /app/my-batches, /admin -> /app/dashboard
function OldAddress() {
  const { pathname, search } = useLocation()
  const rest = pathname.replace(/^\/(admin|teacher|parent)\/?/, '')
  const home = { admin: '/app/dashboard', teacher: '/app/my-batches', parent: '/app/parent' }[pathname.split('/')[1]]
  return <Navigate to={(rest ? `/app/${rest}` : home) + search} replace />
}

export default function App() {
  return (
    <Routes>
      {/* Public */}
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<RegisterCentre />} />

      {/* The app: login required */}
      <Route path="/app" element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route index element={<AppHome />} />

          {/* Owner only */}
          <Route element={<ProtectedRoute roles={ADMIN} />}>
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="students" element={<Students />} />
            <Route path="students/:id" element={<StudentDetail />} />
            <Route path="batches" element={<Batches />} />
            <Route path="batches/:id" element={<BatchDetail />} />
            <Route path="users" element={<Users />} />
            <Route path="fees" element={<Fees />} />
            <Route path="settings" element={<Settings />} />
            <Route path="billing" element={<Billing />} />
          </Route>

          {/* Owner and teachers */}
          <Route element={<ProtectedRoute roles={STAFF} />}>
            <Route path="attendance" element={<Attendance />} />
            <Route path="tests" element={<Tests />} />
            <Route path="tests/:id" element={<TestMarks />} />
          </Route>

          {/* Teachers only */}
          <Route element={<ProtectedRoute roles={['TEACHER']} />}>
            <Route path="my-batches" element={<MyBatches />} />
          </Route>

          {/* Parents only */}
          <Route element={<ProtectedRoute roles={['PARENT']} />}>
            <Route path="parent" element={<ChildOverview />} />
          </Route>

          <Route path="*" element={<NotFound />} />
        </Route>
      </Route>

      {/* CoachDesk owner panel (not linked anywhere; the server decides who may see it) */}
      <Route element={<ProtectedRoute />}>
        <Route
          path="/superadmin"
          element={
            <Suspense fallback={<Loading />}>
              <SuperAdmin />
            </Suspense>
          }
        />
      </Route>

      {/* Old addresses keep working */}
      <Route path="/admin/*" element={<OldAddress />} />
      <Route path="/teacher/*" element={<OldAddress />} />
      <Route path="/parent/*" element={<OldAddress />} />

      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}
