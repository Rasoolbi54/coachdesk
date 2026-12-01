// One login page for everyone. After login, each role goes to its own home.
import { useEffect, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { homePath, useAuth } from '../context/AuthContext'
import { Button, ErrorBox, Field, Input } from '../components/ui'
import { errorMessage } from '../utils/format'
import AuthLayout from './AuthLayout'

// Demo logins are shown while developing, and on the live site only when
// VITE_SHOW_DEMO_LOGINS=true (e.g. so recruiters can try the app).
const SHOW_DEMO = import.meta.env.DEV || import.meta.env.VITE_SHOW_DEMO_LOGINS === 'true'

const DEMO_ACCOUNTS = [
  { label: 'Owner', email: 'admin@demo.com' },
  { label: 'Teacher', email: 'teacher@demo.com' },
  { label: 'Parent', email: 'parent@demo.com' },
]
const DEMO_PASSWORD = 'Demo@1234'

export default function Login() {
  const { user, login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [form, setForm] = useState({ email: '', password: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [slow, setSlow] = useState(false)

  // The free server sleeps when nobody uses it; the first request can take
  // up to a minute. After 4 seconds, say so instead of looking stuck.
  useEffect(() => {
    if (!loading) return
    const timer = setTimeout(() => setSlow(true), 4000)
    return () => {
      clearTimeout(timer)
      setSlow(false)
    }
  }, [loading])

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
        {slow && (
          <p className="text-center text-xs text-neutral-500">Waking up the server. The first login can take up to a minute…</p>
        )}
        <p className="text-center text-sm text-neutral-500">
          New institute?{' '}
          <Link to="/register" className="font-medium text-neutral-900 hover:underline">
            Register your centre
          </Link>
        </p>
      </form>

      {SHOW_DEMO && (
        <div className="mt-6 border-t border-neutral-200 pt-4">
          <p className="text-xs font-medium text-neutral-500">Try the demo (password {DEMO_PASSWORD})</p>
          <div className="mt-2 grid grid-cols-3 gap-2">
            {DEMO_ACCOUNTS.map((a) => (
              <button
                key={a.email}
                type="button"
                onClick={() => setForm({ email: a.email, password: DEMO_PASSWORD })}
                className="rounded-md border border-neutral-200 px-2 py-1.5 text-xs text-neutral-700 hover:bg-neutral-50"
              >
                {a.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </AuthLayout>
  )
}
