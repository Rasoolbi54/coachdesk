// The map of the app: which page shows for which address, and who may see it.
import { lazy } from 'react'
import { Route, Routes } from 'react-router-dom'
import AppLayout from './components/AppLayout'
import ProtectedRoute from './components/ProtectedRoute'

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

const Attendance = lazy(() => import('./pages/shared/Attendance'))
const Tests = lazy(() => import('./pages/shared/Tests'))
const TestMarks = lazy(() => import('./pages/shared/TestMarks'))

const MyBatches = lazy(() => import('./pages/teacher/MyBatches'))
const ChildOverview = lazy(() => import('./pages/parent/ChildOverview'))

export default function App() {
  return (
    <Routes>
      {/* Public */}
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<RegisterCentre />} />

      {/* Owner (Admin) */}
      <Route element={<ProtectedRoute roles={['ADMIN']} />}>
        <Route path="/admin" element={<AppLayout />}>
          <Route index element={<Dashboard />} />
          <Route path="students" element={<Students />} />
          <Route path="students/:id" element={<StudentDetail />} />
          <Route path="batches" element={<Batches />} />
          <Route path="batches/:id" element={<BatchDetail />} />
          <Route path="users" element={<Users />} />
          <Route path="attendance" element={<Attendance />} />
          <Route path="fees" element={<Fees />} />
          <Route path="tests" element={<Tests />} />
          <Route path="tests/:id" element={<TestMarks />} />
          <Route path="settings" element={<Settings />} />
        </Route>
      </Route>

      {/* Teacher */}
      <Route element={<ProtectedRoute roles={['TEACHER']} />}>
        <Route path="/teacher" element={<AppLayout />}>
          <Route index element={<MyBatches />} />
          <Route path="attendance" element={<Attendance />} />
          <Route path="tests" element={<Tests />} />
          <Route path="tests/:id" element={<TestMarks />} />
        </Route>
      </Route>

      {/* Parent */}
      <Route element={<ProtectedRoute roles={['PARENT']} />}>
        <Route path="/parent" element={<AppLayout />}>
          <Route index element={<ChildOverview />} />
        </Route>
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}
