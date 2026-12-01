// Mark attendance: choose batch + date, tap Present / Absent, save.
// Used by the owner (all batches) and teachers (their own batches).
// Changes stay as a "draft" until Save; Cancel puts back what was saved.
import { useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import api from '../../api/axios'
import useFetch from '../../hooks/useFetch'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../components/Toast'
import Icon from '../../components/icons'
import { Button, Card, EmptyState, ErrorBox, Loading, Select, StatusDot } from '../../components/ui'
import { errorMessage, rollNo, todayISO } from '../../utils/format'

// "2026-11-30" -> "Today, Monday 30 Nov 2026"
function dateLabel(iso) {
  const text = new Date(`${iso}T00:00:00`).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' })
  return iso === todayISO() ? `Today, ${text.replace(',', '')}` : text.replace(',', '')
}

// "Aarav Sharma" -> "AS"
const initials = (name) => name.split(' ').filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('')

export default function Attendance() {
  const { user } = useAuth()
  const toast = useToast()
  const [params, setParams] = useSearchParams()
  const batches = useFetch('/batches')
  const batchList = useMemo(() => batches.data?.batches ?? [], [batches.data])

  const batchId = params.get('batchId') || ''
  const date = params.get('date') || todayISO()
  const setFilter = (changes) => setParams({ batchId, date, ...changes })

  // If there is only one batch, choose it automatically.
  useEffect(() => {
    if (!batchId && batchList.length === 1) setParams({ batchId: String(batchList[0].id), date })
  }, [batchId, batchList, date, setParams])

  const list = useFetch(batchId ? `/attendance?batchId=${batchId}&date=${date}` : null)
  const students = useMemo(() => list.data?.students ?? [], [list.data])

  // What is saved in the database, and what is on screen now (the draft).
  const saved = useMemo(() => Object.fromEntries(students.filter((s) => s.status).map((s) => [s.id, s.status])), [students])
  const [marks, setMarks] = useState({})
  useEffect(() => setMarks(saved), [saved])

  const [search, setSearch] = useState('')
  const [saving, setSaving] = useState(false)

  const present = students.filter((s) => marks[s.id] === 'PRESENT').length
  const absent = students.filter((s) => marks[s.id] === 'ABSENT').length
  const unmarked = students.length - present - absent
  const changed = students.filter((s) => (marks[s.id] ?? null) !== (saved[s.id] ?? null)).length
  const rate = present + absent ? Math.round((present / (present + absent)) * 100) : null

  const q = search.trim().toLowerCase()
  const shown = students.filter((s) => !q || s.name.toLowerCase().includes(q) || rollNo(user.centreName, s.id).toLowerCase().includes(q))

  const markAll = () => setMarks(Object.fromEntries(students.map((s) => [s.id, 'PRESENT'])))
  const toggle = (id, status) => setMarks((m) => ({ ...m, [id]: status }))

  const save = async () => {
    setSaving(true)
    try {
      const records = Object.entries(marks).map(([studentId, status]) => ({ studentId: Number(studentId), status }))
      const res = await api.post('/attendance', { batchId: Number(batchId), date, records })
      toast(res.data.message)
      list.reload()
    } catch (err) {
      toast(errorMessage(err), 'error')
    } finally {
      setSaving(false)
    }
  }

  const batch = list.data?.batch
  const ready = batchId && list.data && students.length > 0

  return (
    <div className={ready ? 'pb-20' : ''}>
      {/* Title row */}
      <div className="mb-5 flex flex-col gap-4 xl:flex-row xl:items-start xl:justify-between">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-wider text-neutral-400">
            Session attendance <span className="mx-1">·</span> <span className="text-neutral-600">{user.centreName}</span>
          </p>
          <h1 className="mt-1.5 text-2xl font-semibold tracking-tight text-neutral-900">Mark attendance</h1>
          <p className="mt-1 text-sm text-neutral-500">Record daily batch attendance. Parents see it on their phone.</p>
        </div>

        <div className="flex flex-col gap-2 sm:items-end">
          <div className="flex flex-col gap-2 sm:flex-row">
            <Select value={batchId} onChange={(e) => setFilter({ batchId: e.target.value })} className="text-[13px] sm:w-72">
              <option value="">Choose a batch</option>
              {batchList.map((b) => (
                <option key={b.id} value={b.id}>{b.name}</option>
              ))}
            </Select>
            {/* Shows a friendly date; the real date picker sits invisibly on top. */}
            <label className="relative inline-flex h-9 cursor-pointer items-center gap-2 rounded-md border border-neutral-300 bg-white px-3 text-[13px] text-neutral-800 hover:bg-neutral-50">
              <Icon name="calendar" size={14} className="text-neutral-500" />
              {dateLabel(date)}
              <input
                type="date"
                max={todayISO()}
                value={date}
                onChange={(e) => e.target.value && setFilter({ date: e.target.value })}
                className="absolute inset-0 cursor-pointer opacity-0"
                aria-label="Date"
              />
            </label>
          </div>
          {batch && (batch.timing || batch.teacher) && (
            <p className="inline-flex items-center gap-2 rounded-md border border-neutral-200 bg-neutral-50 px-2.5 py-1 text-xs text-neutral-600">
              {batch.timing && (
                <span className="inline-flex items-center gap-1">
                  <Icon name="clock" size={12} /> {batch.timing}
                </span>
              )}
              {batch.timing && batch.teacher && <span className="text-neutral-300">·</span>}
              {batch.teacher && (
                <span>
                  Faculty: <span className="font-medium text-neutral-900">{batch.teacher}</span>
                </span>
              )}
            </p>
          )}
        </div>
      </div>

      <ErrorBox>{batches.error || list.error}</ErrorBox>

      {!batchId ? (
        <Card>
          <EmptyState
            title="Choose a batch"
            text={batches.loading ? 'Loading batches…' : batchList.length ? 'Pick a batch above to see its students.' : 'There are no batches yet.'}
          />
        </Card>
      ) : list.loading && !list.data ? (
        <Loading />
      ) : students.length === 0 ? (
        <Card>
          <EmptyState title="No active students in this batch" />
        </Card>
      ) : (
        <>
          {/* Summary + tools */}
          <Card className="flex flex-col gap-4 p-4 lg:flex-row lg:items-center lg:justify-between">
            <dl className="grid grid-cols-4 gap-4 sm:gap-8">
              <Count label="Enrolled" value={students.length} />
              <Count label="Present" value={present} dot="bg-emerald-600" />
              <Count label="Absent" value={absent} dot="bg-red-500" />
              <Count label="Rate" value={rate === null ? '—' : `${rate}%`} />
            </dl>
            <div className="flex flex-wrap items-center gap-2">
              <label className="relative">
                <Icon name="search" size={14} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-neutral-400" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Filter student…"
                  className="h-9 w-44 rounded-md border border-neutral-200 bg-neutral-50 pl-8 pr-3 text-[13px] placeholder:text-neutral-400 focus:border-neutral-900 focus:bg-white focus:outline-none focus:ring-1 focus:ring-neutral-900"
                />
              </label>
              <Button variant="secondary" onClick={markAll}>
                Mark all present
              </Button>
            </div>
          </Card>

          {/* Student list */}
          <Card className="mt-4">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[13px]">
                <thead>
                  <tr className="border-b border-neutral-200 text-[11px] uppercase tracking-wider text-neutral-500">
                    <th className="hidden px-4 py-3 font-medium md:table-cell">Roll number</th>
                    <th className="px-4 py-3 font-medium">Student</th>
                    <th className="hidden px-4 py-3 font-medium sm:table-cell">Overall track</th>
                    <th className="px-4 py-3 text-right font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {shown.map((s) => (
                    <tr key={s.id} className="border-b border-neutral-100 last:border-0">
                      <td className="hidden whitespace-nowrap px-4 py-2.5 text-neutral-600 md:table-cell">#{rollNo(user.centreName, s.id)}</td>
                      <td className="max-w-0 py-2.5 pl-3 pr-1 sm:max-w-none sm:px-4">
                        <div className="flex items-center gap-3">
                          <span className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-md border sm:flex border-neutral-200 bg-neutral-50 text-[11px] font-semibold text-neutral-600">
                            {initials(s.name)}
                          </span>
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-neutral-900">{s.name}</p>
                            <p className="truncate text-[11px] text-neutral-500">
                              {[s.className && `Class ${s.className}`, batch?.subject].filter(Boolean).join(' · ') || ' '}
                              {(marks[s.id] ?? null) !== (saved[s.id] ?? null) && <span className="ml-1.5 hidden text-amber-600 sm:inline">· changed</span>}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="hidden px-4 py-2.5 sm:table-cell">
                        <Track percent={s.overallPercent} />
                      </td>
                      <td className="py-2.5 pl-2 pr-3 text-right sm:px-4">
                        <Toggle value={marks[s.id]} onChange={(v) => toggle(s.id, v)} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="border-t border-neutral-200 px-4 py-2.5 text-xs text-neutral-500">
              {q ? `Showing ${shown.length} of ${students.length} students` : `${students.length} students in ${batch?.name}`}
              {list.data.alreadySaved && ' · attendance for this day was saved before'}
            </div>
          </Card>

          {/* Save bar, stuck to the bottom of the screen */}
          <SaveBar
            changed={changed}
            absent={absent}
            unmarked={unmarked}
            saving={saving}
            canSave={present + absent > 0}
            onCancel={() => setMarks(saved)}
            onSave={save}
          />
        </>
      )}
    </div>
  )
}

function Count({ label, value, dot }) {
  return (
    <div>
      <dt className="text-[11px] text-neutral-500">{label}</dt>
      <dd className="mt-1 flex items-center gap-1.5 text-lg font-semibold leading-none text-neutral-900">
        {dot && <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />}
        {value}
      </dd>
    </div>
  )
}

// Overall attendance with a coloured dot: green 85%+, amber 75–84%, red below 75%.
function Track({ percent }) {
  if (percent === null) return <span className="text-xs text-neutral-400">No history</span>
  const tone = percent >= 85 ? 'green' : percent >= 75 ? 'amber' : 'red'
  const word = percent >= 85 ? 'overall' : percent >= 75 ? 'watch' : 'alert'
  return (
    <span className="[&_*]:text-xs">
      <StatusDot tone={tone}>
        <span className="font-medium text-neutral-900">{percent}%</span> {word}
      </StatusDot>
    </span>
  )
}

// The Present / Absent switch.
function Toggle({ value, onChange }) {
  const option = (status, label, dot) => {
    const active = value === status
    return (
      <button
        type="button"
        onClick={() => onChange(status)}
        className={`inline-flex items-center gap-1.5 rounded px-2 py-1 text-xs font-medium sm:px-2.5 transition-colors ${
          active ? 'bg-white text-neutral-900 shadow-sm ring-1 ring-neutral-200' : 'text-neutral-500 hover:text-neutral-800'
        }`}
      >
        {active && <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />}
        {label}
      </button>
    )
  }
  return (
    <div className="inline-flex rounded-md bg-neutral-100 p-0.5">
      {option('PRESENT', 'Present', 'bg-emerald-600')}
      {option('ABSENT', 'Absent', 'bg-red-500')}
    </div>
  )
}

function SaveBar({ changed, absent, unmarked, saving, canSave, onCancel, onSave }) {
  // Warn before leaving the page with unsaved changes.
  const changedRef = useRef(changed)
  useEffect(() => {
    changedRef.current = changed
  }, [changed])
  useEffect(() => {
    const warn = (e) => changedRef.current > 0 && e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [])

  return (
    <div className="fixed inset-x-0 bottom-0 z-20 border-t border-neutral-200 bg-white/95 backdrop-blur lg:left-56">
      <div className="flex items-center justify-between gap-3 px-3 py-3 sm:px-5">
        <p className="flex min-w-0 items-center gap-2 text-xs text-neutral-600">
          <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${changed ? 'bg-amber-500' : 'bg-emerald-600'}`} />
          <span className="truncate">
            {changed ? (
              <>
                <span className="font-medium text-neutral-900">{changed} unsaved<span className="hidden sm:inline"> change{changed > 1 ? 's' : ''}</span></span>
                {absent > 0 && ` · ${absent} absent`}
              </>
            ) : (
              'All changes saved'
            )}
            {unmarked > 0 && <span className="hidden sm:inline"> · {unmarked} not marked (won’t be saved)</span>}
          </span>
        </p>
        <div className="flex shrink-0 gap-2">
          <Button variant="secondary" onClick={onCancel} disabled={!changed || saving}>
            Cancel
          </Button>
          <Button onClick={onSave} loading={saving} disabled={!canSave || !changed}>
            Save<span className="hidden sm:inline"> attendance</span>
          </Button>
        </div>
      </div>
    </div>
  )
}
