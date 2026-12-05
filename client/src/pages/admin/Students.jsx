// Student directory: summary numbers, search + filters, a paged table,
// CSV export and Add / Edit.
// All students are loaded once and filtered in the browser. A coaching
// centre has a few hundred students at most, so this is instant.
import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import useFetch from '../../hooks/useFetch'
import { useAuth } from '../../context/AuthContext'
import StatCard from '../../components/StatCard'
import Pagination from '../../components/Pagination'
import RowMenu from '../../components/RowMenu'
import Icon from '../../components/icons'
import { Button, Card, EmptyState, ErrorBox, FeeStatus, Loading, Select, StatusDot } from '../../components/ui'
import StudentForm from './StudentForm'
import Avatar from '../../components/Avatar'
import { downloadCsv } from '../../utils/csv'
import { formatMoney, rollNo, todayISO } from '../../utils/format'

const PAGE_SIZE = 10

export default function Students() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [status, setStatus] = useState('true') // active / inactive / all
  const students = useFetch(`/students${status ? `?active=${status}` : ''}`)
  const batches = useFetch('/batches')
  const parents = useFetch('/users?role=PARENT')

  const [search, setSearch] = useState('')
  const [className, setClassName] = useState('')
  const [batchId, setBatchId] = useState('')
  const [fee, setFee] = useState('')
  const [page, setPage] = useState(1)
  const [editing, setEditing] = useState(undefined) // undefined = closed, null = new, object = edit

  const all = useMemo(() => students.data?.students ?? [], [students.data])
  const batchList = batches.data?.batches ?? []
  const roll = (id) => rollNo(user.centreName, id)

  // Every class that exists, e.g. ["9", "10", "12"], for the Class filter.
  const classes = useMemo(
    () => [...new Set(all.map((s) => s.className).filter(Boolean))].sort((a, b) => a.localeCompare(b, undefined, { numeric: true })),
    [all],
  )

  // Apply search + filters.
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return all.filter(
      (s) =>
        (!q || s.name.toLowerCase().includes(q) || s.phone?.includes(q) || roll(s.id).toLowerCase().includes(q) || s.parent?.name.toLowerCase().includes(q)) &&
        (!className || s.className === className) &&
        (!batchId || String(s.batch.id) === batchId) &&
        (!fee || s.feeStatus === fee),
    )
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [all, search, className, batchId, fee])

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const current = Math.min(page, pages)
  const shown = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE)

  // Changing a filter goes back to page 1.
  const filter = (setter) => (e) => {
    setter(e.target.value)
    setPage(1)
  }

  // Summary numbers (for everyone in the list, not just the filtered ones).
  const count = (s) => all.filter((x) => x.feeStatus === s).length
  const paid = count('PAID')
  const due = count('DUE')
  const overdue = count('OVERDUE')
  const classRange = classes.length > 1 ? `classes ${classes[0]} to ${classes[classes.length - 1]}` : classes.length ? `class ${classes[0]}` : null

  const exportCsv = () => {
    downloadCsv(`students-${todayISO()}.csv`, [
      ['Roll no', 'Name', 'Class', 'Batch', 'Phone', 'Parent', 'Parent phone', 'Fee status', 'Pending amount', 'Joined', 'Active'],
      ...filtered.map((s) => [
        roll(s.id),
        s.name,
        s.className,
        s.batch.name,
        s.phone,
        s.parent?.name,
        s.parent?.phone,
        s.feeStatus,
        s.pendingAmount,
        s.joinDate?.slice(0, 10),
        s.active ? 'Yes' : 'No',
      ]),
    ])
  }

  const resetFilters = () => {
    setSearch('')
    setClassName('')
    setBatchId('')
    setFee('')
    setPage(1)
    students.reload()
  }

  return (
    <>
      {/* Title row */}
      <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-wider text-neutral-400">
            {user.centreName} <span className="mx-1">/</span> <span className="text-neutral-600">Directory</span>
          </p>
          <h1 className="mt-1.5 text-2xl font-semibold tracking-tight text-neutral-900">Students</h1>
          <p className="mt-1 text-sm text-neutral-500">
            Directory of all {all.length} {status === 'false' ? 'inactive' : status ? 'enrolled' : ''} students
            {classRange ? ` across ${classRange}` : ''}.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={exportCsv} disabled={!filtered.length}>
            <Icon name="download" size={14} /> Export CSV
          </Button>
          <Button onClick={() => setEditing(null)} disabled={!batchList.length} title={batchList.length ? '' : 'Create a batch first'}>
            <Icon name="plus" size={14} strokeWidth={2.25} /> Add student
          </Button>
        </div>
      </div>

      {/* Summary numbers */}
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard icon="students" label="Total enrolled" value={all.length} note="Students" />
        <StatCard icon="checkCircle" tone="green" label="Fees cleared" value={paid} note={all.length ? `${Math.round((paid / all.length) * 1000) / 10}% of students` : '—'} />
        <StatCard icon="clock" tone="amber" label="Pending / due" value={due} note="Current cycle" />
        <StatCard
          icon="alert"
          tone="red"
          label="Overdue alerts"
          value={<span className={overdue ? 'text-red-600' : ''}>{overdue}</span>}
          note="Past the 10th of the month"
        />
      </div>

      {/* Search + filters */}
      <Card className="mt-4 p-3">
        <div className="grid grid-cols-2 gap-2 md:grid-cols-[minmax(0,1fr)_repeat(4,150px)_auto]">
          <label className="relative col-span-2 block md:col-span-1">
            <Icon name="search" size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
            <input
              value={search}
              onChange={filter(setSearch)}
              placeholder="Search name, roll no. or phone…"
              className="h-9 w-full rounded-md border border-neutral-200 bg-neutral-50 pl-9 pr-3 text-[13px] placeholder:text-neutral-400 focus:border-brand-600 focus:bg-white focus:outline-none focus:ring-1 focus:ring-brand-600"
            />
          </label>
          <Select value={className} onChange={filter(setClassName)} className="text-[13px]">
            <option value="">All classes</option>
            {classes.map((c) => (
              <option key={c} value={c}>Class {c}</option>
            ))}
          </Select>
          <Select value={batchId} onChange={filter(setBatchId)} className="text-[13px]">
            <option value="">All batches</option>
            {batchList.map((b) => (
              <option key={b.id} value={b.id}>{b.name}</option>
            ))}
          </Select>
          <Select value={fee} onChange={filter(setFee)} className="text-[13px]">
            <option value="">All fee status</option>
            <option value="PAID">Paid</option>
            <option value="DUE">Due</option>
            <option value="OVERDUE">Overdue</option>
          </Select>
          <Select value={status} onChange={filter(setStatus)} className="text-[13px]">
            <option value="true">Active</option>
            <option value="false">Inactive</option>
            <option value="">All students</option>
          </Select>
          <button
            onClick={resetFilters}
            title="Clear filters and reload"
            className="hidden h-9 w-9 items-center justify-center rounded-md border md:flex border-neutral-200 text-neutral-500 hover:bg-neutral-50 hover:text-neutral-900"
          >
            <Icon name="refresh" size={15} />
          </button>
        </div>
      </Card>

      <ErrorBox>{students.error}</ErrorBox>

      {/* Table */}
      <Card className="mt-4">
        {students.loading && !students.data ? (
          <Loading />
        ) : shown.length === 0 ? (
          <EmptyState
            title={all.length ? 'No students match' : 'No students yet'}
            text={all.length ? 'Try a different search or clear the filters.' : batchList.length ? 'Add your first student to get started.' : 'Create a batch first, then add students to it.'}
            action={
              !all.length && !batchList.length && <Link to="/app/batches" className="text-sm font-medium underline">Go to batches</Link>
            }
          />
        ) : (
          <>
            <div className="overflow-x-auto lg:overflow-visible">
              <table className="w-full text-left text-[13px]">
                <thead>
                  <tr className="border-b border-neutral-200 text-[11px] uppercase tracking-wider text-neutral-500">
                    <th className="px-4 py-3 font-medium">Student name</th>
                    <th className="hidden px-4 py-3 font-medium sm:table-cell">Class</th>
                    <th className="hidden px-4 py-3 font-medium md:table-cell">Batch</th>
                    <th className="hidden px-4 py-3 font-medium lg:table-cell">Parent name</th>
                    <th className="hidden px-4 py-3 font-medium sm:table-cell">Phone number</th>
                    <th className="whitespace-nowrap px-4 py-3 font-medium">Fee status</th>
                    <th className="px-4 py-3 text-right font-medium">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {shown.map((s) => (
                    <tr key={s.id} className="border-b border-neutral-100 last:border-0 hover:bg-neutral-50">
                      <td className="min-w-[190px] px-4 py-3">
                        <div className="flex items-center gap-3">
                          <Avatar name={s.name} />
                          <div className="min-w-0">
                        <Link to={`/app/students/${s.id}`} className="font-semibold text-neutral-900 hover:underline">
                          {s.name}
                        </Link>
                        <p className="whitespace-nowrap text-[11px] text-neutral-500">
                          {s.className && <span className="sm:hidden">Class {s.className} · </span>}
                          Roll #{roll(s.id)}
                          {!s.active && <span className="ml-2"><StatusDot>Inactive</StatusDot></span>}
                        </p>
                      </div>
                        </div>
                      </td>
                      <td className="hidden whitespace-nowrap px-4 py-3 font-medium text-neutral-900 sm:table-cell">{s.className ? `Class ${s.className}` : '—'}</td>
                      <td className="hidden px-4 py-3 text-neutral-600 md:table-cell">
                        <Link to={`/app/batches/${s.batch.id}`} className="hover:text-neutral-900 hover:underline">{s.batch.name}</Link>
                      </td>
                      <td className="hidden px-4 py-3 text-neutral-700 lg:table-cell">{s.parent?.name ?? <span className="text-neutral-400">—</span>}</td>
                      <td className="hidden whitespace-nowrap px-4 py-3 text-neutral-700 sm:table-cell">
                        {s.phone || s.parent?.phone || <span className="text-neutral-400">—</span>}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3">
                        <span className="[&_*]:text-[13px]"><FeeStatus status={s.feeStatus} /></span>
                        {s.pendingAmount > 0 && <p className="text-[11px] text-neutral-500">{formatMoney(s.pendingAmount)}</p>}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <RowMenu
                          items={[
                            { label: 'View profile', icon: 'user', onClick: () => navigate(`/app/students/${s.id}`) },
                            { label: 'Edit', icon: 'edit', onClick: () => setEditing(s) },
                            s.parent?.phone && { label: 'Call parent', icon: 'phone', href: `tel:${s.parent.phone.replace(/\s/g, '')}` },
                            !s.parent?.phone && s.phone && { label: 'Call student', icon: 'phone', href: `tel:${s.phone.replace(/\s/g, '')}` },
                          ]}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination page={current} pageSize={PAGE_SIZE} total={filtered.length} onChange={setPage} noun="students" />
          </>
        )}
      </Card>

      {editing !== undefined && (
        <StudentForm
          open
          key={editing?.id ?? 'new'}
          student={editing}
          batches={batchList}
          parents={parents.data?.users ?? []}
          onClose={() => setEditing(undefined)}
          onSaved={() => {
            setEditing(undefined)
            students.reload()
          }}
        />
      )}
    </>
  )
}
