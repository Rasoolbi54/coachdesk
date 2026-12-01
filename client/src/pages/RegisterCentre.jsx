// Sign-up for a new centre. The person who registers becomes its owner (Admin)
// and the centre gets a 14-day free trial.
import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { homePath, useAuth } from '../context/AuthContext'
import { Button, ErrorBox, Field, Input } from '../components/ui'
import { errorMessage } from '../utils/format'
import AuthLayout from './AuthLayout'

const EMPTY = { centreName: '', city: '', ownerName: '', email: '', phone: '', password: '', confirmPassword: '' }

export default function RegisterCentre() {
  const { user, registerCentre } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState(EMPTY)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  if (user) return <Navigate to={homePath(user.role)} replace />

  // One change handler for every input, using the input's name.
  const set = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  const mismatch = form.confirmPassword && form.password !== form.confirmPassword

  const onSubmit = async (e) => {
    e.preventDefault()
    if (form.password !== form.confirmPassword) {
      setError("Passwords don't match")
      return
    }
    setError('')
    setLoading(true)
    try {
      await registerCentre(form)
      navigate('/app/dashboard', { replace: true })
    } catch (err) {
      setError(errorMessage(err))
      setLoading(false)
    }
  }

  return (
    <AuthLayout
      title="Register your centre"
      subtitle="14-day free trial. No card needed. You'll be the owner account."
      footer={
        <>
          Already registered?{' '}
          <Link to="/login" className="font-medium text-neutral-900 hover:underline">
            Log in
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} className="space-y-4">
        <ErrorBox>{error}</ErrorBox>
        <Field label="Centre name">
          <Input name="centreName" required placeholder="Bright Future Academy" value={form.centreName} onChange={set} />
        </Field>
        <Field label="City">
          <Input name="city" placeholder="Bengaluru" value={form.city} onChange={set} />
        </Field>
        <Field label="Your name">
          <Input name="ownerName" required autoComplete="name" value={form.ownerName} onChange={set} />
        </Field>
        <Field label="Email" hint="You'll log in with this email.">
          <Input name="email" type="email" required autoComplete="email" value={form.email} onChange={set} />
        </Field>
        <Field label="Phone">
          <Input name="phone" type="tel" required placeholder="98765 43210" autoComplete="tel" value={form.phone} onChange={set} />
        </Field>
        <Field label="Password" hint="At least 6 characters">
          <Input name="password" type="password" required minLength={6} autoComplete="new-password" value={form.password} onChange={set} />
        </Field>
        <Field label="Confirm password">
          <Input
            name="confirmPassword"
            type="password"
            required
            autoComplete="new-password"
            value={form.confirmPassword}
            onChange={set}
            className={mismatch ? 'border-red-400 focus:border-red-500 focus:ring-red-500' : ''}
          />
          {mismatch && <span className="mt-1 block text-xs text-red-600">Passwords don't match</span>}
        </Field>
        <Button type="submit" loading={loading} className="w-full">
          Start free trial
        </Button>
      </form>
    </AuthLayout>
  )
}
