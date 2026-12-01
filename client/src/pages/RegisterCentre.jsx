// Sign-up for a new centre. The person who registers becomes its owner (Admin).
import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { homePath, useAuth } from '../context/AuthContext'
import { Button, ErrorBox, Field, Input } from '../components/ui'
import { errorMessage } from '../utils/format'
import AuthLayout from './AuthLayout'

const EMPTY = { centreName: '', city: '', ownerName: '', email: '', phone: '', password: '' }

export default function RegisterCentre() {
  const { user, registerCentre } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState(EMPTY)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  if (user) return <Navigate to={homePath(user.role)} replace />

  // One change handler for every input, using the input's name.
  const set = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  const onSubmit = async (e) => {
    e.preventDefault()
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
      subtitle="Free to start. You'll be the owner account."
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
          <Input name="city" value={form.city} onChange={set} />
        </Field>
        <Field label="Your name">
          <Input name="ownerName" required autoComplete="name" value={form.ownerName} onChange={set} />
        </Field>
        <Field label="Email">
          <Input name="email" type="email" required autoComplete="email" value={form.email} onChange={set} />
        </Field>
        <Field label="Phone">
          <Input name="phone" type="tel" autoComplete="tel" value={form.phone} onChange={set} />
        </Field>
        <Field label="Password" hint="At least 6 characters">
          <Input name="password" type="password" required minLength={6} autoComplete="new-password" value={form.password} onChange={set} />
        </Field>
        <Button type="submit" loading={loading} className="w-full">
          Create centre
        </Button>
      </form>
    </AuthLayout>
  )
}
