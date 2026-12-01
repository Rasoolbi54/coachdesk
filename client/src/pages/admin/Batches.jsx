// Batches: a card per batch (teacher, timing, room, capacity, fee) with
// subject tabs and search, plus a side panel with totals, teachers and rooms.
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../../api/axios'
import useFetch from '../../hooks/useFetch'
import Modal from '../../components/Modal'
import Icon from '../../components/icons'
import { useToast } from '../../components/Toast'
import { Button, Card, EmptyState, ErrorBox, Field, Input, Loading, Select, StatusDot } from '../../components/ui'
import { downloadCsv } from '../../utils/csv'
import { errorMessage, formatMoney, todayISO } from '../../utils/format'

export default function Batches() {
  const batches = useFetch('/batches')
  const teachers = useFetch('/users?role=TEACHER')
  const [editing, setEditing] = useState(undefined) // undefined = closed, null = new
  const [subject, setSubject] = useState('')
  const [search, setSearch] = useState('')

  const list = useMemo(() => batches.data?.batches ?? [], [batches.data])
  const teacherList = teachers.data?.users ?? []

  // Tabs: one per subject, e.g. All (3) · Maths (1) · Science (1)
  const subjects = useMemo(() => {
    const counts = {}
    for (const b of list) if (b.subject) counts[b.subject] = (counts[b.subject] ?? 0) + 1
    return Object.entries(counts).sort(([a], [b]) => a.localeCompare(b))
  }, [list])

  const q = search.trim().toLowerCase()
  const shown = list.filter(
    (b) =>
      (!subject || b.subject === subject) &&
      (!q || [b.name, b.subject, b.teacher?.name, b.timing, b.room].some((v) => v?.toLowerCase().includes(q))),
  )

  const exportSchedule = () =>
    downloadCsv(`batch-schedule-${todayISO()}.csv`, [
      ['Batch', 'Subject', 'Teacher', 'Timing', 'Room', 'Enrolled', 'Capacity', 'Monthly fee'],
      ...shown.map((b) => [b.name, b.subject, b.teacher?.name, b.timing, b.room, b.studentCount, b.capacity, b.monthlyFee]),
    ])

  return (
    <>
      {/* Title row */}
      <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-wider text-neutral-400">
            Academic directory <span className="mx-1">·</span> <span className="text-neutral-600">{list.length} batches</span>
          </p>
          <h1 className="mt-1.5 text-2xl font-semibold tracking-tight text-neutral-900">Batches</h1>
          <p className="mt-1 text-sm text-neutral-500">Schedule, teachers and seat capacity for every batch</p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={exportSchedule} disabled={!shown.length}>
            <Icon name="download" size={14} /> Export schedule
          </Button>
          <Button onClick={() => setEditing(null)}>
            <Icon name="plus" size={14} strokeWidth={2.25} /> Create new batch
          </Button>
        </div>
      </div>

      {/* Subject tabs + search */}
      <div className="mb-4 flex flex-col gap-3 border-b border-neutral-200 pb-3 md:flex-row md:items-center md:justify-between">
        <div className="flex gap-1.5 overflow-x-auto">
          <Pill active={!subject} onClick={() => setSubject('')}>All batches ({list.length})</Pill>
          {subjects.map(([name, count]) => (
            <Pill key={name} active={subject === name} onClick={() => setSubject(name)}>
              {name} ({count})
            </Pill>
          ))}
        </div>
        <label className="relative">
          <Icon name="search" size={14} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-neutral-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search batch, teacher, room…"
            className="h-9 w-full rounded-md border border-neutral-200 bg-white pl-8 pr-3 text-[13px] placeholder:text-neutral-400 focus:border-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-900 md:w-64"
          />
        </label>
      </div>

      <ErrorBox>{batches.error}</ErrorBox>

      {batches.loading ? (
        <Loading />
      ) : list.length === 0 ? (
        <Card>
          <EmptyState
            title="No batches yet"
            text="A batch is a group of students with the same class, subject and timing."
            action={<Button onClick={() => setEditing(null)}>Create new batch</Button>}
          />
        </Card>
      ) : (
        <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
          {/* Batch cards */}
          <div className="space-y-3">
            {shown.length === 0 && (
              <Card>
                <EmptyState title="No batches match" text="Try another subject or search." />
              </Card>
            )}
            {shown.map((b) => (
              <BatchCard key={b.id} batch={b} onEdit={() => setEditing(b)} />
            ))}
          </div>

          {/* Side panel */}
          <div className="space-y-4">
            <Overview batches={list} />
            <Faculty teachers={teacherList} />
            <Rooms batches={list} />
          </div>
        </div>
      )}

      {editing !== undefined && (
        <BatchForm
          batch={editing}
          teachers={teacherList}
          onClose={() => setEditing(undefined)}
          onSaved={() => {
            setEditing(undefined)
            batches.reload()
            teachers.reload()
          }}
        />
      )}
    </>
  )
}

function Pill({ active, children, ...props }) {
  return (
    <button
      className={`whitespace-nowrap rounded-md px-3 py-1.5 text-[13px] transition-colors ${
        active ? 'bg-neutral-900 font-medium text-white' : 'text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900'
      }`}
      {...props}
    >
      {children}
    </button>
  )
}

function BatchCard({ batch: b, onEdit }) {
  const pct = b.capacity ? Math.round((b.studentCount / b.capacity) * 100) : null
  const full = pct !== null && pct >= 100

  return (
    <Card className="p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <Link to={`/admin/batches/${b.id}`} className="font-semibold text-neutral-900 hover:underline">
              {b.name}
            </Link>
            {b.subject && (
              <span className="rounded border border-neutral-200 bg-neutral-50 px-1.5 py-0.5 text-[11px] font-medium text-neutral-600">{b.subject}</span>
            )}
            <span className="[&_*]:text-xs">
              {b.studentCount ? <StatusDot tone="green">Active</StatusDot> : <StatusDot>No students</StatusDot>}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-neutral-500">{b.teacher ? `Faculty: ${b.teacher.name}` : 'No teacher assigned'}</p>
        </div>
        <div className="shrink-0 text-right">
          <p className="font-semibold text-neutral-900">{formatMoney(b.monthlyFee)}</p>
          <p className="text-[11px] text-neutral-500">/ month</p>
        </div>
      </div>

      {(b.timing || b.room) && (
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 rounded-md border border-neutral-200 bg-neutral-50 px-3 py-2 text-xs text-neutral-700">
          {b.timing && (
            <span className="inline-flex items-center gap-1.5">
              <Icon name="clock" size={13} className="text-neutral-400" /> {b.timing}
            </span>
          )}
          {b.room && (
            <span className="inline-flex items-center gap-1.5">
              <Icon name="door" size={13} className="text-neutral-400" /> {b.room}
            </span>
          )}
        </div>
      )}

      <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="w-full sm:max-w-64">
          <div className="flex justify-between text-[11px]">
            <span className="text-neutral-500">Capacity</span>
            <span className={`font-medium ${full ? 'text-red-600' : 'text-neutral-900'}`}>
              {b.capacity ? `${b.studentCount} / ${b.capacity} enrolled (${pct}%)` : `${b.studentCount} enrolled · no limit set`}
            </span>
          </div>
          <div className="mt-1.5 h-1 rounded-full bg-neutral-100">
            {b.capacity && <div className={`h-1 rounded-full ${full ? 'bg-red-500' : 'bg-neutral-900'}`} style={{ width: `${Math.min(100, pct)}%` }} />}
          </div>
        </div>
        <div className="flex shrink-0 gap-2">
          <Link
            to={`/admin/attendance?batchId=${b.id}`}
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-neutral-300 bg-white px-3 text-xs font-medium text-neutral-800 hover:bg-neutral-50"
          >
            <Icon name="attendance" size={13} /> View attendance
          </Link>
          <button
            onClick={onEdit}
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-neutral-300 bg-white px-3 text-xs font-medium text-neutral-800 hover:bg-neutral-50"
          >
            <Icon name="edit" size={13} /> Edit batch
          </button>
        </div>
      </div>
    </Card>
  )
}

function PanelHead({ title, right }) {
  return (
    <div className="flex items-center justify-between border-b border-neutral-200 px-4 py-2.5">
      <h2 className="text-[11px] font-medium uppercase tracking-wider text-neutral-500">{title}</h2>
      {right && <span className="text-[11px] text-neutral-500">{right}</span>}
    </div>
  )
}

function Overview({ batches }) {
  const active = batches.filter((b) => b.studentCount > 0).length
  const limited = batches.filter((b) => b.capacity)
  const seats = limited.reduce((s, b) => s + b.capacity, 0)
  const filled = limited.reduce((s, b) => s + Math.min(b.studentCount, b.capacity), 0)
  const occupancy = seats ? Math.round((filled / seats) * 100) : null
  const faculty = new Set(batches.map((b) => b.teacher?.id).filter(Boolean)).size

  return (
    <Card>
      <PanelHead title="Overview" />
      <div className="divide-y divide-neutral-100">
        <div className="flex items-center justify-between px-4 py-3">
          <div>
            <p className="text-[13px] text-neutral-700">Active batches</p>
            <p className="text-[11px] text-neutral-500">With at least one student</p>
          </div>
          <p className="text-2xl font-semibold text-neutral-900">{active}</p>
        </div>
        <div className="px-4 py-3">
          <div className="flex items-center justify-between">
            <p className="text-[13px] text-neutral-700">Total capacity</p>
            <p className="font-semibold text-neutral-900">{seats ? `${filled} / ${seats}` : '—'}</p>
          </div>
          {seats > 0 ? (
            <>
              <div className="mt-2 h-1.5 rounded-full bg-neutral-100">
                <div className="h-1.5 rounded-full bg-neutral-900" style={{ width: `${Math.min(100, occupancy)}%` }} />
              </div>
              <div className="mt-1.5 flex justify-between text-[11px] text-neutral-500">
                <span>{occupancy}% occupancy</span>
                <span>{seats - filled} vacant seats</span>
              </div>
            </>
          ) : (
            <p className="mt-1 text-[11px] text-neutral-500">Set a capacity on batches to track seats.</p>
          )}
        </div>
        <div className="flex items-center justify-between px-4 py-3">
          <div>
            <p className="text-[13px] text-neutral-700">Active faculty</p>
            <p className="text-[11px] text-neutral-500">Teachers with a batch</p>
          </div>
          <p className="text-2xl font-semibold text-neutral-900">{faculty}</p>
        </div>
      </div>
    </Card>
  )
}

function Faculty({ teachers }) {
  return (
    <Card>
      <PanelHead title="Faculty deployment" right={`${teachers.length} teachers`} />
      {teachers.length === 0 ? (
        <p className="px-4 py-3 text-xs text-neutral-500">
          No teachers yet. <Link to="/admin/users" className="underline">Add teachers</Link>
        </p>
      ) : (
        <ul className="divide-y divide-neutral-100">
          {teachers.map((t) => (
            <li key={t.id} className="flex items-center justify-between gap-3 px-4 py-2.5">
              <div className="min-w-0">
                <p className="truncate text-[13px] font-medium text-neutral-900">{t.name}</p>
                <p className="truncate text-[11px] text-neutral-500">{t.batches.map((b) => b.name).join(', ') || 'No batch yet'}</p>
              </div>
              <span className="shrink-0 rounded border border-neutral-200 bg-neutral-50 px-1.5 py-0.5 text-[11px] text-neutral-600">
                {t.batches.length} {t.batches.length === 1 ? 'batch' : 'batches'}
              </span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}

function Rooms({ batches }) {
  // One row per room: how many batches use it and the largest batch size.
  const rooms = {}
  for (const b of batches) {
    if (!b.room) continue
    rooms[b.room] ??= { batches: 0, seats: 0 }
    rooms[b.room].batches += 1
    rooms[b.room].seats = Math.max(rooms[b.room].seats, b.capacity ?? 0)
  }
  const list = Object.entries(rooms).sort(([a], [b]) => a.localeCompare(b))
  if (!list.length) return null

  return (
    <Card>
      <PanelHead title="Rooms" right={`${list.length} rooms`} />
      <ul className="divide-y divide-neutral-100">
        {list.map(([name, r]) => (
          <li key={name} className="flex items-center justify-between gap-3 px-4 py-2.5 text-[13px]">
            <div>
              <p className="text-neutral-900">{name}</p>
              <p className="text-[11px] text-neutral-500">{r.batches} {r.batches === 1 ? 'batch' : 'batches'}</p>
            </div>
            {r.seats > 0 && <span className="text-xs font-medium text-neutral-700">{r.seats} seats max</span>}
          </li>
        ))}
      </ul>
    </Card>
  )
}

// Add / Edit batch pop-up. Also used on the batch detail page.
export function BatchForm({ batch, teachers, onClose, onSaved }) {
  const toast = useToast()
  const [form, setForm] = useState({
    name: batch?.name ?? '',
    subject: batch?.subject ?? '',
    timing: batch?.timing ?? '',
    room: batch?.room ?? '',
    capacity: batch?.capacity ?? '',
    monthlyFee: batch?.monthlyFee ?? '',
    teacherId: batch?.teacherId ? String(batch.teacherId) : '',
  })
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const set = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  const save = async (e) => {
    e.preventDefault()
    setSaving(true)
    setError('')
    try {
      if (batch) await api.put(`/batches/${batch.id}`, form)
      else await api.post('/batches', form)
      toast(batch ? 'Batch updated' : 'Batch created')
      onSaved()
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  const remove = async () => {
    if (!confirm(`Delete the batch "${batch.name}"?`)) return
    try {
      await api.delete(`/batches/${batch.id}`)
      toast('Batch deleted')
      onSaved(true)
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  return (
    <Modal
      open
      title={batch ? 'Edit batch' : 'Create new batch'}
      onClose={onClose}
      footer={
        <>
          {batch && <Button variant="danger" className="mr-auto" onClick={remove}>Delete</Button>}
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" form="batch-form" loading={saving}>Save</Button>
        </>
      }
    >
      <form id="batch-form" onSubmit={save} className="space-y-4">
        <ErrorBox>{error}</ErrorBox>
        <Field label="Batch name">
          <Input name="name" required placeholder="Class 10 Maths – Evening" value={form.name} onChange={set} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Subject">
            <Input name="subject" placeholder="Maths" value={form.subject} onChange={set} />
          </Field>
          <Field label="Room">
            <Input name="room" placeholder="Room 1" value={form.room} onChange={set} />
          </Field>
        </div>
        <Field label="Days & timing">
          <Input name="timing" placeholder="Mon, Wed, Fri · 5:00 – 6:30 PM" value={form.timing} onChange={set} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Monthly fee (₹)">
            <Input name="monthlyFee" type="number" min="0" step="1" required value={form.monthlyFee} onChange={set} />
          </Field>
          <Field label="Capacity" hint="Max students. Empty = no limit.">
            <Input name="capacity" type="number" min="1" step="1" value={form.capacity} onChange={set} />
          </Field>
        </div>
        <Field label="Teacher" hint={teachers.length ? null : 'Add teachers under Teachers & parents.'}>
          <Select name="teacherId" value={form.teacherId} onChange={set}>
            <option value="">No teacher yet</option>
            {teachers.map((t) => (
              <option key={t.id} value={t.id}>{t.name}</option>
            ))}
          </Select>
        </Field>
      </form>
    </Modal>
  )
}
