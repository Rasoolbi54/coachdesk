// One login page for everyone. After login, each role goes to its own home.
import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { homePath, useAuth } from '../context/AuthContext'
import { Button, ErrorBox, Field, Input } from '../components/ui'
import { errorMessage } from '../utils/format'
import AuthLayout from './AuthLayout'

export default function Login() {
  const { user, login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [form, setForm] = useState({ email: '', password: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  if (user) return <Navigate to={homePath(user.role)} replace />

  const onSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const loggedIn = await login(form.email, form.password)
      // Go back to the app page they tried to open, or to their home page.
      // (If that page isn't for their role, the app sends them home anyway.)
      const from = location.state?.from
      navigate(from?.startsWith('/app/') ? from : homePath(loggedIn.role), { replace: true })
    } catch (err) {
      setError(errorMessage(err))
      setLoading(false)
    }
  }

  return (
    <AuthLayout title="Log in" subtitle="For centre owners, teachers and parents">
      <form onSubmit={onSubmit} className="space-y-4">
        <ErrorBox>{error}</ErrorBox>
        <Field label="Email">
          <Input type="email" autoComplete="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        </Field>
        <Field label="Password">
          <Input
            type="password"
            autoComplete="current-password"
            required
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
          />
        </Field>
        <Button type="submit" loading={loading} className="w-full">
          Log in
        </Button>
        <p className="text-center text-sm text-neutral-500">
          New institute?{' '}
          <Link to="/register" className="font-medium text-neutral-900 hover:underline">
            Register your centre
          </Link>
        </p>
      </form>

      {/* Only shown while developing on your computer, never on the live site. */}
      {import.meta.env.DEV && (
        <p className="mt-5 rounded-md bg-neutral-50 px-3 py-2 text-xs text-neutral-500">
          Demo: admin@demo.com, teacher@demo.com or parent@demo.com, password Demo@1234
        </p>
      )}
    </AuthLayout>
  )
}
