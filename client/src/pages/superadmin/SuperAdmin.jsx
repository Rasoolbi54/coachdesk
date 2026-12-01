// The CoachDesk owner's panel (/superadmin). Not linked anywhere in the app.
// Shows every centre with its plan and status, totals at the top, and the
// actions to manage subscriptions by hand: extend trial, mark paid, change
// plan, cancel, and create a centre for a new client.
// Only emails in SUPER_ADMIN_EMAILS (server/.env) get data; everyone else
// gets a 404 from the server, so this page shows "Page not found".
import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import api from '../../api/axios'
import useFetch from '../../hooks/useFetch'
import { useAuth } from '../../context/AuthContext'
import { Logo } from '../../components/AppLayout'
import Modal from '../../components/Modal'
import RowMenu from '../../components/RowMenu'
import StatCard from '../../components/StatCard'
import Icon from '../../components/icons'
import { useToast } from '../../components/Toast'
import { Button, Card, EmptyState, ErrorBox, Field, Input, Loading, Select, StatusDot } from '../../components/ui'
import NotFound from '../NotFound'
import { errorMessage, formatDate, formatMoney } from '../../utils/format'

const PLAN_NAMES = { STARTER: 'Starter', GROWTH: 'Growth' }

// "2 h ago", "3 days ago", "Never"
function timeAgo(date) {
  if (!date) return 'Never'
  const minutes = Math.round((Date.now() - new Date(date)) / 60000)
  if (minutes < 60) return 'Just now'
  if (minutes < 24 * 60) return `${Math.round(minutes / 60)} h ago`
  const days = Math.round(minutes / (24 * 60))
  return days === 1 ? 'Yesterday' : `${days} days ago`
}

// Status as a dot + words, e.g. "Trial · 9 days left" or "Trial expired".
function statusOf(c) {
  if (c.status === 'CANCELLED') return { tone: 'grey', label: 'Cancelled', group: 'CANCELLED' }
  if (c.status === 'PAST_DUE') return { tone: 'red', label: 'Payment due', group: 'EXPIRED' }
  if (c.status === 'TRIALING')
    return c.active
      ? { tone: 'amber', label: `Trial · ${c.daysLeft}d left`, group: 'TRIALING' }
      : { tone: 'red', label: 'Trial expired', group: 'EXPIRED' }
  return c.active
    ? { tone: 'green', label: `Paid · ${c.daysLeft}d left`, group: 'ACTIVE' }
    : { tone: 'red', label: 'Paid month ended', group: 'EXPIRED' }
}

const phoneDigits = (p) => {
  const d = (p || '').replace(/\D/g, '')
  return d.length === 10 ? `91${d}` : d
}

export default function SuperAdmin() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const toast = useToast()
  const { data, loading, error, reload, setData } = useFetch('/superadmin/centres')
  const [search, setSearch] = useState('')
  const [group, setGroup] = useState('')
  const [creating, setCreating] = useState(false)
  const [created, setCreated] = useState(null) // login details, shown once
  const [planFor, setPlanFor] = useState(null)

  const centres = useMemo(() => data?.centres ?? [], [data])
  const q = search.trim().toLowerCase()
  const shown = centres.filter(
    (c) =>
      (!group || statusOf(c).group === group) &&
      (!q || [c.name, c.city, c.owner?.name, c.owner?.email, c.owner?.phone, c.phone].some((v) => v?.toLowerCase().includes(q))),
  )

  // The server answers 404 to anyone who is not a super-admin.
  if (error === 'Route not found') return <NotFound />

  // Runs an action on one centre and puts the updated row in the table.
  const act = async (centre, path, doneMessage, confirmText) => {
    if (confirmText && !confirm(confirmText)) return
    try {
      const res = await api.post(`/superadmin/centres/${centre.id}/${path}`)
      toast(doneMessage(res.data.centre))
      reload()
    } catch (err) {
      toast(errorMessage(err), 'error')
    }
  }

  const t = data?.totals

  return (
    <div className="min-h-screen">
      {/* Top bar */}
      <header className="sticky top-0 z-30 border-b border-neutral-200 bg-white/90 backdrop-blur">
        <div className="flex h-14 items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <Logo />
            <span className="rounded border border-neutral-200 bg-neutral-50 px-1.5 py-0.5 text-[11px] font-medium text-neutral-600">Super admin</span>
          </div>
          <div className="flex items-center gap-3 text-[13px]">
            <span className="hidden text-neutral-500 sm:inline">{user.email}</span>
            <Link to="/app" className="text-neutral-600 hover:text-neutral-900">My centre</Link>
            <button
              onClick={() => {
                logout()
                navigate('/login')
              }}
              className="text-neutral-600 hover:text-neutral-900"
            >
              Log out
            </button>
          </div>
        </div>
      </header>

      <main className="px-4 py-6 sm:px-6">
        <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-neutral-900">Centres</h1>
            <p className="mt-1 text-sm text-neutral-500">Every centre using CoachDesk. Your own centre (“You”) and the demo centre (“Demo”) are left out of the totals.</p>
          </div>
          <Button onClick={() => setCreating(true)}>
            <Icon name="plus" size={14} strokeWidth={2.25} /> Create centre
          </Button>
        </div>

        <ErrorBox>{error}</ErrorBox>

        {t && (
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
            <StatCard label="Total centres" value={t.centres} />
            <StatCard label="Paying" value={t.active} tag={<StatusDot tone="green">Active</StatusDot>} />
            <StatCard label="On trial" value={t.trialing} tag={<StatusDot tone="amber">Trial</StatusDot>} />
            <StatCard label="Expired" value={t.expired} tag={<StatusDot tone="red">Read-only</StatusDot>} />
            <StatCard label="Monthly revenue" value={formatMoney(t.monthlyRevenue)} note="From paying centres" />
          </div>
        )}

        {/* Search + filter */}
        <div className="mt-5 flex flex-col gap-2 sm:flex-row">
          <label className="relative flex-1">
            <Icon name="search" size={14} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-neutral-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search centre, city, owner, email or phone…"
              className="h-9 w-full rounded-md border border-neutral-200 bg-white pl-8 pr-3 text-[13px] placeholder:text-neutral-400 focus:border-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900"
            />
          </label>
          <Select value={group} onChange={(e) => setGroup(e.target.value)} className="text-[13px] sm:w-48">
            <option value="">All statuses</option>
            <option value="TRIALING">On trial</option>
            <option value="ACTIVE">Paying</option>
            <option value="EXPIRED">Expired / due</option>
            <option value="CANCELLED">Cancelled</option>
          </Select>
        </div>

        <Card className="mt-3">
          {loading && !data ? (
            <Loading />
          ) : shown.length === 0 ? (
            <EmptyState title={centres.length ? 'No centres match' : 'No centres yet'} />
          ) : (
            <div className="overflow-x-auto xl:overflow-visible">
              <table className="w-full text-left text-[13px]">
                <thead>
                  <tr className="border-b border-neutral-200 text-[11px] uppercase tracking-wider text-neutral-500">
                    <th className="px-4 py-3 font-medium">Centre</th>
                    <th className="px-4 py-3 font-medium">Owner</th>
                    <th className="px-4 py-3 text-right font-medium">Students</th>
                    <th className="px-4 py-3 font-medium">Plan</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium">Activity</th>
                    <th className="px-4 py-3 text-right font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {shown.map((c) => {
                    const s = statusOf(c)
                    const ends = c.status === 'ACTIVE' ? c.currentPeriodEnd : c.trialEndsAt
                    const ownerPhone = c.owner?.phone || c.phone
                    return (
                      <tr key={c.id} className="border-b border-neutral-100 last:border-0 hover:bg-neutral-50">
                        <td className="px-4 py-3">
                          <p className="font-semibold text-neutral-900">
                            {c.name}
                            {c.internal && <span className="ml-2 rounded bg-neutral-100 px-1.5 py-0.5 text-[10px] font-medium text-neutral-600">You</span>}
                            {c.demo && !c.internal && <span className="ml-2 rounded bg-neutral-100 px-1.5 py-0.5 text-[10px] font-medium text-neutral-600">Demo</span>}
                          </p>
                          <p className="text-[11px] text-neutral-500">{c.city || '—'}</p>
                        </td>
                        <td className="px-4 py-3">
                          <p className="text-neutral-900">{c.owner?.name ?? '—'}</p>
                          <p className="text-[11px] text-neutral-500">{c.owner?.email}</p>
                          {ownerPhone && <p className="text-[11px] text-neutral-500">{ownerPhone}</p>}
                        </td>
                        <td className="px-4 py-3 text-right font-medium text-neutral-900">{c.students}</td>
                        <td className="px-4 py-3 text-neutral-700">{PLAN_NAMES[c.plan]}</td>
                        <td className="whitespace-nowrap px-4 py-3">
                          <span className="[&_*]:text-[13px]"><StatusDot tone={s.tone}>{s.label}</StatusDot></span>
                          <p className="text-[11px] text-neutral-500">
                            {c.status === 'ACTIVE' ? 'Paid until' : c.status === 'TRIALING' ? 'Trial ends' : 'Ended'} {formatDate(ends)}
                          </p>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3">
                          <p className="text-neutral-700">{c.lastActiveAt ? `Active ${timeAgo(c.lastActiveAt).toLowerCase()}` : 'Not used yet'}</p>
                          <p className="text-[11px] text-neutral-500">Joined {formatDate(c.createdAt)}</p>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <RowMenu
                            items={[
                              {
                                label: 'Mark paid (1 month)',
                                icon: 'checkCircle',
                                onClick: () =>
                                  act(c, 'mark-paid', (r) => `${c.name}: paid until ${formatDate(r.currentPeriodEnd)}`, `Mark ${c.name} as paid for 1 month (${PLAN_NAMES[c.plan]})?`),
                              },
                              {
                                label: 'Extend trial (+7 days)',
                                icon: 'clock',
                                onClick: () => act(c, 'extend-trial', (r) => `${c.name}: trial until ${formatDate(r.trialEndsAt)}`),
                              },
                              { label: 'Change plan', icon: 'edit', onClick: () => setPlanFor(c) },
                              ownerPhone && { label: 'Call owner', icon: 'phone', href: `tel:${phoneDigits(ownerPhone)}` },
                              ownerPhone && { label: 'WhatsApp owner', icon: 'smartphone', href: `https://wa.me/${phoneDigits(ownerPhone)}` },
                              c.status !== 'CANCELLED' && {
                                label: 'Cancel',
                                icon: 'alert',
                                onClick: () =>
                                  act(c, 'cancel', () => `${c.name} cancelled (read-only, data kept)`, `Cancel ${c.name}? The centre becomes read-only. No data is deleted.`),
                              },
                            ]}
                          />
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </main>

      {creating && (
        <CreateCentre
          onClose={() => setCreating(false)}
          onCreated={(result) => {
            setCreating(false)
            setCreated(result)
            setData((d) => d && { ...d, centres: [result.centre, ...d.centres] })
            reload()
          }}
        />
      )}
      {created && <LoginDetails result={created} onClose={() => setCreated(null)} />}
      {planFor && (
        <ChangePlan
          centre={planFor}
          onClose={() => setPlanFor(null)}
          onSaved={() => {
            setPlanFor(null)
            reload()
          }}
        />
      )}
    </div>
  )
}

// Create a centre + owner login for a client (e.g. after an in-person demo).
function CreateCentre({ onClose, onCreated }) {
  const [form, setForm] = useState({ centreName: '', city: '', phone: '', ownerName: '', email: '', plan: 'STARTER', password: '' })
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const set = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  const save = async (e) => {
    e.preventDefault()
    setSaving(true)
    setError('')
    try {
      const res = await api.post('/superadmin/centres', form)
      onCreated(res.data)
    } catch (err) {
      setError(errorMessage(err))
      setSaving(false)
    }
  }

  return (
    <Modal
      open
      title="Create centre"
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" form="create-centre" loading={saving}>Create</Button>
        </>
      }
    >
      <form id="create-centre" onSubmit={save} className="space-y-4">
        <ErrorBox>{error}</ErrorBox>
        <Field label="Centre name">
          <Input name="centreName" required value={form.centreName} onChange={set} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="City">
            <Input name="city" value={form.city} onChange={set} />
          </Field>
          <Field label="Plan">
            <Select name="plan" value={form.plan} onChange={set}>
              <option value="STARTER">Starter · ₹299</option>
              <option value="GROWTH">Growth · ₹499</option>
            </Select>
          </Field>
        </div>
        <Field label="Owner name">
          <Input name="ownerName" required value={form.ownerName} onChange={set} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Owner email">
            <Input name="email" type="email" required value={form.email} onChange={set} />
          </Field>
          <Field label="Owner phone">
            <Input name="phone" type="tel" value={form.phone} onChange={set} />
          </Field>
        </div>
        <Field label="Password" hint="Leave empty to create a temporary one.">
          <Input name="password" type="text" minLength={6} autoComplete="off" value={form.password} onChange={set} />
        </Field>
        <p className="text-xs text-neutral-500">The centre starts with a 14-day free trial. Use “Mark paid” once they pay.</p>
      </form>
    </Modal>
  )
}

// Shows the new login ONCE, with copy and WhatsApp buttons.
function LoginDetails({ result, onClose }) {
  const toast = useToast()
  const { centre, login } = result
  const url = `${window.location.origin}/login`
  const text = `Your CoachDesk account for ${centre.name} is ready.\nLogin: ${url}\nEmail: ${login.email}\nPassword: ${login.password}\nPlease change your password after logging in.`
  const phone = phoneDigits(centre.owner?.phone || centre.phone)

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text)
      toast('Login details copied')
    } catch {
      toast('Could not copy. Please select the text by hand.', 'error')
    }
  }

  return (
    <Modal open title="Centre created" onClose={onClose} footer={<Button onClick={onClose}>Done</Button>}>
      <p className="text-sm text-neutral-600">
        Share these login details with the owner of <span className="font-medium text-neutral-900">{centre.name}</span>.
      </p>
      <dl className="mt-4 space-y-2 rounded-md border border-neutral-200 bg-neutral-50 p-4 text-sm">
        <div className="flex justify-between gap-3"><dt className="text-neutral-500">Login</dt><dd className="truncate text-neutral-900">{url}</dd></div>
        <div className="flex justify-between gap-3"><dt className="text-neutral-500">Email</dt><dd className="truncate text-neutral-900">{login.email}</dd></div>
        <div className="flex justify-between gap-3"><dt className="text-neutral-500">Password</dt><dd className="font-mono text-neutral-900">{login.password}</dd></div>
      </dl>
      <p className="mt-3 flex items-center gap-2 text-xs text-amber-700">
        <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
        This password is shown only once. Copy it now.
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button variant="secondary" onClick={copy}>Copy details</Button>
        {phone && (
          <a
            href={`https://wa.me/${phone}?text=${encodeURIComponent(text)}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-9 items-center gap-2 rounded-md border border-neutral-300 bg-white px-4 text-sm font-medium text-neutral-800 hover:bg-neutral-50"
          >
            <Icon name="smartphone" size={14} /> Send on WhatsApp
          </a>
        )}
      </div>
    </Modal>
  )
}

function ChangePlan({ centre, onClose, onSaved }) {
  const toast = useToast()
  const [plan, setPlan] = useState(centre.plan)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const save = async () => {
    setSaving(true)
    try {
      await api.patch(`/superadmin/centres/${centre.id}/plan`, { plan })
      toast(`${centre.name} is now on ${PLAN_NAMES[plan]}`)
      onSaved()
    } catch (err) {
      setError(errorMessage(err))
      setSaving(false)
    }
  }

  const tooSmall = plan === 'STARTER' && centre.students > 100
  return (
    <Modal
      open
      title={`Change plan · ${centre.name}`}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button onClick={save} loading={saving} disabled={plan === centre.plan}>Save</Button>
        </>
      }
    >
      <ErrorBox>{error}</ErrorBox>
      <Field label="Plan">
        <Select value={plan} onChange={(e) => setPlan(e.target.value)}>
          <option value="STARTER">Starter · ₹299 · up to 100 students</option>
          <option value="GROWTH">Growth · ₹499 · up to 300 students</option>
        </Select>
      </Field>
      {tooSmall && (
        <p className="mt-3 text-xs text-amber-700">
          This centre has {centre.students} active students. On Starter they won’t be able to add more until they are under 100.
        </p>
      )}
    </Modal>
  )
}
