// Parent's page: their child's attendance, fees and test results.
// If they have more than one child at the centre, tabs switch between them.
import { useState } from 'react'
import useFetch from '../../hooks/useFetch'
import StatCard from '../../components/StatCard'
import AttendanceCalendar from '../../components/AttendanceCalendar'
import { FeesTable, TestAnalytics } from '../../components/StudentPanels'
import { Card, EmptyState, ErrorBox, Loading, PageHeader, Section, Tabs } from '../../components/ui'
import { formatMoney } from '../../utils/format'

export default function ChildOverview() {
  const { data, loading, error } = useFetch('/parent/children')
  const [selected, setSelected] = useState(null)

  if (loading) return <Loading />
  if (error) return <ErrorBox>{error}</ErrorBox>

  const children = data.children
  if (children.length === 0) {
    return (
      <Card>
        <EmptyState title="No student linked yet" text="Ask the centre to link your child to your account." />
      </Card>
    )
  }

  const child = children.find((c) => c.id === selected) ?? children[0]
  const pending = child.fees.filter((f) => f.status === 'DUE')
  const pendingAmount = pending.reduce((sum, f) => sum + f.amount, 0)
  const overdue = pending.some((f) => f.overdue)

  return (
    <>
      {children.length > 1 && (
        <div className="mb-6">
          <Tabs tabs={children.map((c) => ({ value: c.id, label: c.name }))} value={child.id} onChange={setSelected} />
        </div>
      )}

      <PageHeader
        title={child.name}
        subtitle={[child.className && `Class ${child.className}`, child.batch.name, child.batch.timing, child.batch.teacher && `Teacher: ${child.batch.teacher.name}`]
          .filter(Boolean)
          .join(' · ')}
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Attendance this month" value={child.attendanceThisMonth === null ? '—' : `${child.attendanceThisMonth}%`} note={child.attendancePercent === null ? '' : `${child.attendancePercent}% overall`} />
        <StatCard label="Fees" value={pendingAmount ? formatMoney(pendingAmount) : 'All paid'} note={pendingAmount ? (overdue ? 'Overdue, please pay' : 'To pay') : 'Thank you'} />
        <StatCard label="Average score" value={child.analytics.average === null ? '—' : `${child.analytics.average}%`} note={`${child.analytics.trend.length} tests`} />
        <StatCard label="Rank in batch" value={child.analytics.rank ? `#${child.analytics.rank.rank}` : '—'} note={child.analytics.rank ? `of ${child.analytics.rank.outOf}` : ''} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_340px]">
        <TestAnalytics analytics={child.analytics} />
        <div className="space-y-6">
          <Section title="Attendance">
            <div className="p-5">
              <AttendanceCalendar records={child.attendance} />
            </div>
          </Section>
          <Section title="Fees">
            <FeesTable fees={child.fees} />
          </Section>
        </div>
      </div>
    </>
  )
}
