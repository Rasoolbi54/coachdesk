// Owner's home ("Overview"): key numbers, attendance trend, overdue fees,
// students who need attention, and today's batches.
import { useState } from 'react'
import { useAuth } from '../../context/AuthContext'
import Avatar from '../../components/Avatar'
import { Link } from 'react-router-dom'
import useFetch from '../../hooks/useFetch'
import StatCard from '../../components/StatCard'
import PayFeeModal from '../../components/PayFeeModal'
import Icon from '../../components/icons'
import { AttendanceTrendChart } from '../../components/charts'
import { Card, EmptyState, ErrorBox, Loading, StatusDot } from '../../components/ui'
import StudentForm from './StudentForm'
import { formatMoney, formatShortDate, monthLabel } from '../../utils/format'

export default function Dashboard() {
  const { data, loading, error, reload } = useFetch('/dashboard')
  const batches = useFetch('/batches')
  const parents = useFetch('/users?role=PARENT')
  const [paying, setPaying] = useState(null)
  const [admitting, setAdmitting] = useState(false)

  if (loading && !data) return <Loading />
  if (error) return <ErrorBox>{error}</ErrorBox>

  const { stats, attendanceTrend, overdue, needsAttention, todaysBatches, month, today, setup } = data
  const range = `${formatShortDate(attendanceTrend[0].date)} – ${formatShortDate(today)}`

  return (
    <>
      {/* Welcome banner */}
      <WelcomeBanner
        today={today}
        range={range}
        attention={needsAttention.count}
        unmarked={todaysBatches.filter((b) => !b.marked).length}
        pending={stats.pendingThisMonth}
        canAdmit={Boolean(batches.data?.batches.length)}
        onAdmit={() => setAdmitting(true)}
      />

      {/* First-time setup (hidden once all three steps are done) */}
      <SetupChecklist setup={setup} />

      {/* Key numbers */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          icon="students"
          label="Active students"
          value={stats.activeStudents}
          note={
            stats.newThisMonth ? (
              <span className="inline-flex items-center gap-1 text-emerald-700">
                <Icon name="arrowUp" size={12} strokeWidth={2.25} />
                {stats.newThisMonth} joined this month
              </span>
            ) : (
              'No new admissions this month'
            )
          }
          side={`${stats.batches} batches`}
        />
        <StatCard
          icon="attendance"
          tone="green"
          label="Attendance today"
          tag={stats.markedToday ? <StatusDot tone="green">Live</StatusDot> : <StatusDot>Not marked</StatusDot>}
          value={stats.todayAttendance === null ? '—' : `${stats.todayAttendance}%`}
          note={
            stats.markedToday
              ? `${stats.presentToday} of ${stats.markedToday} present across ${stats.batchesMarked} batches`
              : 'No batch marked yet today'
          }
        />
        <StatCard
          icon="fees"
          tone="green"
          label="Collected this month"
          tag={<span className="text-[11px] text-neutral-400">{monthLabel(month).replace(/ \d+$/, '')}</span>}
          value={formatMoney(stats.collectedThisMonth)}
          note={stats.collectedPercent === null ? 'No fees created this month' : `${stats.collectedPercent}% of total billed`}
        />
        <StatCard
          icon="clock"
          tone="amber"
          label="Pending fees"
          tag={<StatusDot tone="amber">Due</StatusDot>}
          value={formatMoney(stats.pendingThisMonth)}
          note={overdue.count ? `${overdue.count} fees overdue centre-wide` : 'Nothing overdue'}
        />
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
        {/* Left column */}
        <div className="min-w-0 space-y-5">
          <AttendanceCard trend={attendanceTrend} />
          <OverdueCard overdue={overdue} onPay={setPaying} />
        </div>

        {/* Right column */}
        <div className="space-y-5">
          <NeedsAttention data={needsAttention} />
          <TodaysBatches batches={todaysBatches} today={today} />
        </div>
      </div>

      {paying && (
        <PayFeeModal
          fee={paying}
          onClose={() => setPaying(null)}
          onPaid={() => {
            setPaying(null)
            reload()
          }}
        />
      )}

      {admitting && (
        <StudentForm
          open
          student={null}
          batches={batches.data?.batches ?? []}
          parents={parents.data?.users ?? []}
          onClose={() => setAdmitting(false)}
          onSaved={() => {
            setAdmitting(false)
            reload()
          }}
        />
      )}
    </>
  )
}

// "Get started" card for a new centre: three steps, each a link to the
// right page. Done steps get a tick. The card disappears when all are done.
function SetupChecklist({ setup }) {
  const steps = [
    { done: setup.hasBatch, label: 'Add your first batch', text: 'Name, timing and monthly fee', to: '/app/batches' },
    { done: setup.hasStudent, label: 'Add students', text: 'Put each student in a batch', to: '/app/students' },
    { done: setup.hasAttendance, label: "Mark today's attendance", text: 'Takes about 30 seconds', to: '/app/attendance' },
  ]
  const doneCount = steps.filter((s) => s.done).length
  if (doneCount === steps.length) return null

  return (
    <Card className="mb-5">
      <div className="flex items-center justify-between gap-3 border-b border-neutral-200 px-4 py-3">
        <div>
          <h2 className="text-sm font-semibold text-neutral-900">Get started with CoachDesk</h2>
          <p className="text-xs text-neutral-500">Three quick steps to set up your centre</p>
        </div>
        <span className="shrink-0 text-xs text-neutral-500">
          {doneCount} of {steps.length} done
        </span>
      </div>
      <ol className="grid sm:grid-cols-3">
        {steps.map((s, i) => (
          <li key={s.label} className="border-b border-neutral-100 last:border-0 sm:border-b-0 sm:border-r sm:last:border-r-0">
            <Link to={s.to} className="flex items-start gap-3 px-4 py-3.5 transition-colors hover:bg-neutral-50">
              <span
                className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[11px] font-medium ${
                  s.done ? 'border-brand-600 bg-brand-600 text-white' : 'border-neutral-300 text-neutral-500'
                }`}
              >
                {s.done ? <Icon name="check" size={12} strokeWidth={2.5} /> : i + 1}
              </span>
              <span>
                <span className={`block text-[13px] font-medium ${s.done ? 'text-neutral-400 line-through' : 'text-neutral-900'}`}>{s.label}</span>
                <span className="block text-xs text-neutral-500">{s.done ? 'Done' : s.text}</span>
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </Card>
  )
}

// Big blue banner at the top: greeting, today's date, a one-line summary of
// what needs doing today, and the two most common actions.
function WelcomeBanner({ today, range, attention, unmarked, pending, canAdmit, onAdmit }) {
  const { user } = useAuth()
  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'
  const dateText = new Date(`${today}T00:00:00`).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })

  // "15 students need attention · 2 batches not marked · ₹42,200 pending"
  const todo = [
    attention > 0 && `${attention} ${attention === 1 ? 'student needs' : 'students need'} attention`,
    unmarked > 0 && `${unmarked} ${unmarked === 1 ? 'batch' : 'batches'} not marked yet`,
    pending > 0 && `${formatMoney(pending)} still to collect`,
  ].filter(Boolean)

  return (
    <div className="relative mb-6 overflow-hidden rounded-2xl bg-brand-600 px-6 py-6 text-white shadow-card sm:px-8 sm:py-7">
      {/* soft decorative circles (flat colour, no gradient) */}
      <span className="pointer-events-none absolute -right-10 -top-16 h-56 w-56 rounded-full bg-white/10" />
      <span className="pointer-events-none absolute -bottom-20 right-32 h-44 w-44 rounded-full bg-white/5" />

      <div className="relative flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-sm font-medium text-brand-100">{dateText}</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-[28px]">
            {greeting}, {user.name.split(' ')[0]}
          </h1>
          <p className="mt-2 max-w-2xl text-[15px] text-brand-50">
            {todo.length ? `Today: ${todo.join(' · ')}.` : 'Everything is up to date. Nice work!'}
          </p>
          <p className="mt-3 inline-flex items-center gap-1.5 text-xs text-brand-100">
            <Icon name="calendar" size={13} /> Showing the last 30 days: {range}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/app/attendance"
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-white px-4 text-sm font-semibold text-brand-700 shadow-sm hover:bg-brand-50"
          >
            <Icon name="attendance" size={15} /> Mark attendance
          </Link>
          <button
            onClick={onAdmit}
            disabled={!canAdmit}
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-white/30 bg-white/10 px-4 text-sm font-semibold text-white hover:bg-white/20 disabled:opacity-50"
          >
            <Icon name="plus" size={15} strokeWidth={2.25} /> Quick admission
          </button>
        </div>
      </div>
    </div>
  )
}

// Card header used by every card on this page.
function CardHead({ title, subtitle, right }) {
  return (
    <div className="flex items-start justify-between gap-3 px-4 pt-4">
      <div>
        <h2 className="text-sm font-semibold text-neutral-900">{title}</h2>
        {subtitle && <p className="mt-0.5 text-xs text-neutral-500">{subtitle}</p>}
      </div>
      {right}
    </div>
  )
}

function AttendanceCard({ trend }) {
  const marked = trend.filter((d) => d.percent !== null)
  const average = marked.length ? Math.round((marked.reduce((s, d) => s + d.percent, 0) / marked.length) * 10) / 10 : null
  const peak = marked.reduce((best, d) => (!best || d.percent > best.percent ? d : best), null)

  return (
    <Card>
      <CardHead
        title="Attendance trend"
        subtitle="Daily attendance across all batches, last 30 days"
        right={
          average !== null && (
            <div className="flex shrink-0 gap-4 text-xs text-neutral-500">
              <span>
                Avg: <span className="font-medium text-neutral-900">{average}%</span>
              </span>
              <span className="hidden sm:inline">
                Peak: <span className="font-medium text-neutral-900">{peak.percent}%</span> ({formatShortDate(peak.date)})
              </span>
            </div>
          )
        }
      />
      <div className="px-2 pb-3 pt-2">
        {marked.length ? (
          <AttendanceTrendChart data={trend} average={average} />
        ) : (
          <EmptyState title="No attendance yet" text="Mark attendance for a batch and the trend will show here." />
        )}
      </div>
    </Card>
  )
}

function OverdueCard({ overdue, onPay }) {
  return (
    <Card>
      <div className="flex items-center justify-between gap-3 border-b border-neutral-200 px-4 py-3">
        <div className="flex items-center gap-2">
          <h2 className="whitespace-nowrap text-sm font-semibold text-neutral-900">Overdue tuition fees</h2>
          {overdue.count > 0 && (
            <span className="whitespace-nowrap rounded bg-neutral-100 px-1.5 py-0.5 text-[11px] font-medium text-neutral-600">{overdue.count} pending</span>
          )}
        </div>
        <span className="hidden text-xs text-neutral-500 sm:inline">Due by the 10th of each month</span>
      </div>

      {overdue.count === 0 ? (
        <EmptyState title="No overdue fees" text="Everyone is up to date." />
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead>
                <tr className="text-[11px] uppercase tracking-wider text-neutral-500">
                  <th className="px-4 py-2.5 font-medium">Student</th>
                  <th className="hidden px-4 py-2.5 font-medium md:table-cell">Batch</th>
                  <th className="px-4 py-2.5 font-medium">Amount</th>
                  <th className="hidden px-4 py-2.5 font-medium sm:table-cell">Due since</th>
                  <th className="hidden px-4 py-2.5 font-medium sm:table-cell">Status</th>
                  <th className="px-4 py-2.5 text-right font-medium">Action</th>
                </tr>
              </thead>
              <tbody>
                {overdue.list.map((f) => (
                  <tr key={f.id} className="border-t border-neutral-100 hover:bg-slate-50/60">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <Avatar name={f.student.name} />
                        <div className="min-w-0">
                          <Link to={`/app/students/${f.student.id}`} className="font-medium text-neutral-900 hover:underline">
                            {f.student.name}
                          </Link>
                          <p className="text-[11px] text-neutral-500">{monthLabel(f.month)}</p>
                        </div>
                      </div>
                    </td>
                    <td className="hidden px-4 py-3 text-neutral-600 md:table-cell">{f.batch}</td>
                    <td className="px-4 py-3 font-medium text-neutral-900">{formatMoney(f.amount)}</td>
                    <td className="hidden px-4 py-3 text-neutral-600 sm:table-cell">{f.daysOverdue} days ago</td>
                    <td className="hidden px-4 py-3 sm:table-cell">
                      {f.daysOverdue > 30 ? <StatusDot tone="red">Severe</StatusDot> : <StatusDot tone="amber">Overdue</StatusDot>}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => onPay({ ...f, student: f.student })}
                        className="text-[13px] font-medium text-neutral-900 underline-offset-2 hover:underline"
                      >
                        Mark paid
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex items-center justify-between border-t border-neutral-200 px-4 py-2.5 text-xs">
            <span className="text-neutral-500">
              Showing {overdue.list.length} of {overdue.count} · {formatMoney(overdue.amount)} in total
            </span>
            <Link to="/app/fees?status=OVERDUE" className="inline-flex items-center gap-1 font-medium text-neutral-900 hover:underline">
              View all <Icon name="arrowRight" size={13} />
            </Link>
          </div>
        </>
      )}
    </Card>
  )
}

function NeedsAttention({ data }) {
  return (
    <Card>
      <CardHead
        title="Needs attention"
        subtitle={data.count ? `${data.count} students flagged` : 'Nobody flagged right now'}
        right={data.count > 0 && <span className="mt-1.5 h-2 w-2 rounded-full bg-amber-500" />}
      />
      {data.count === 0 ? (
        <p className="px-4 pb-4 pt-3 text-xs text-neutral-500">
          Students with low attendance, low test scores or overdue fees will show up here.
        </p>
      ) : (
        <ul className="mt-3">
          {data.students.map((s) => (
            <li key={s.id} className="border-t border-neutral-100 px-4 py-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2.5">
                  <Avatar name={s.name} size="sm" />
                  <Link to={`/app/students/${s.id}`} className="truncate text-[13px] font-semibold text-neutral-900 hover:underline">
                    {s.name}
                  </Link>
                </div>
                {s.className && <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600">Class {s.className}</span>}
              </div>
              <ul className="mt-1.5 space-y-1">
                {s.reasons.map((r) => (
                  <li key={r.type} className="flex gap-2 text-xs text-neutral-600">
                    <span className={`mt-[5px] h-1.5 w-1.5 shrink-0 rounded-full ${r.type === 'fees' ? 'bg-amber-500' : 'bg-red-500'}`} />
                    {r.text}
                  </li>
                ))}
              </ul>
              <div className="mt-2 flex items-center gap-3 text-xs">
                {s.parent?.phone ? (
                  <a href={`tel:${s.parent.phone.replace(/\s/g, '')}`} className="inline-flex items-center gap-1 font-medium text-neutral-900 hover:underline">
                    <Icon name="phone" size={12} /> Call parent
                  </a>
                ) : (
                  <span className="text-neutral-400">No parent phone</span>
                )}
                <Link to={`/app/students/${s.id}`} className="text-neutral-500 hover:text-neutral-900">
                  View details
                </Link>
              </div>
            </li>
          ))}
          {data.count > data.students.length && (
            <li className="border-t border-neutral-100 px-4 py-2.5 text-xs text-neutral-500">
              +{data.count - data.students.length} more students flagged
            </li>
          )}
        </ul>
      )}
    </Card>
  )
}

function TodaysBatches({ batches, today }) {
  const weekday = new Date(`${today}T00:00:00`).toLocaleDateString('en-IN', { weekday: 'long' })
  return (
    <Card>
      <CardHead title="Today's batches" right={<span className="text-xs text-neutral-500">{weekday}</span>} />
      {batches.length === 0 ? (
        <p className="px-4 pb-4 pt-3 text-xs text-neutral-500">No batches yet.</p>
      ) : (
        <div className="space-y-2 p-3">
          {batches.map((b) => (
            <Link
              key={b.id}
              to={`/app/attendance?batchId=${b.id}`}
              className="block rounded-md border border-neutral-200 px-3 py-2.5 transition-colors hover:border-neutral-300 hover:bg-neutral-50"
            >
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="inline-flex items-center gap-1 text-neutral-500">
                  {b.timing && <Icon name="clock" size={12} />}
                  {b.timing || b.subject || ' '}
                </span>
                <span className="[&_*]:text-[11px]">{b.marked ? <StatusDot tone="green">Marked</StatusDot> : <StatusDot tone="amber">Not marked</StatusDot>}</span>
              </div>
              <p className="mt-1 truncate text-[13px] font-semibold text-neutral-900">{b.name}</p>
              <div className="mt-1 flex items-center justify-between gap-2 text-[11px] text-neutral-500">
                <span className="truncate">{b.teacher ? `Faculty: ${b.teacher}` : 'No teacher'}</span>
                <span className="shrink-0 font-medium text-neutral-700">
                  {b.marked ? `${b.present}/${b.students} present` : `${b.students} enrolled`}
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
      <Link
        to="/app/attendance"
        className="flex items-center justify-center gap-1 border-t border-neutral-100 py-2.5 text-xs text-neutral-500 hover:text-neutral-900"
      >
        Mark attendance <Icon name="arrowRight" size={12} />
      </Link>
    </Card>
  )
}
