// Everything about one student: attendance, fees, marks and test analytics.
import { Link, useParams } from 'react-router-dom'
import useFetch from '../../hooks/useFetch'
import StatCard from '../../components/StatCard'
import AttendanceCalendar from '../../components/AttendanceCalendar'
import { ErrorBox, Loading, PageHeader, Section } from '../../components/ui'
import { FeesTable, TestAnalytics } from '../../components/StudentPanels'
import { formatDate, formatMoney } from '../../utils/format'

export default function StudentDetail() {
  const { id } = useParams()
  const { data, loading, error } = useFetch(`/students/${id}`)

  if (loading) return <Loading />
  if (error) return <ErrorBox>{error}</ErrorBox>

  const { student, attendancePercent, analytics } = data
  const pending = student.fees.filter((f) => f.status === 'DUE').reduce((sum, f) => sum + f.amount, 0)

  return (
    <>
      <Link to="/admin/students" className="text-sm text-neutral-500 hover:text-neutral-900">← Students</Link>
      <div className="mt-3">
        <PageHeader
          title={student.name}
          subtitle={[
            student.className && `Class ${student.className}`,
            student.batch.name,
            `Joined ${formatDate(student.joinDate)}`,
            !student.active && 'Inactive',
          ]
            .filter(Boolean)
            .join(' · ')}
        />
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Attendance" value={attendancePercent === null ? '—' : `${attendancePercent}%`} note="All time" />
        <StatCard label="Average score" value={analytics.average === null ? '—' : `${analytics.average}%`} note={`${analytics.trend.length} tests`} />
        <StatCard label="Rank in batch" value={analytics.rank ? `#${analytics.rank.rank}` : '—'} note={analytics.rank ? `of ${analytics.rank.outOf} students` : 'No marks yet'} />
        <StatCard label="Pending fees" value={formatMoney(pending)} note={pending ? 'To collect' : 'All paid'} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_340px]">
        <TestAnalytics analytics={analytics} />
        <div className="space-y-6">
          <Section title="Attendance">
            <div className="p-5">
              <AttendanceCalendar records={student.attendance} />
            </div>
          </Section>
          <Section title="Contact">
            <dl className="space-y-3 p-5 text-sm">
              <Row label="Student phone" value={student.phone} />
              <Row label="Parent" value={student.parent?.name} />
              <Row label="Parent phone" value={student.parent?.phone} />
              <Row label="Teacher" value={student.batch.teacher?.name} />
            </dl>
          </Section>
        </div>
      </div>

      <Section title="Fees" className="mt-6">
        <FeesTable fees={student.fees} />
      </Section>
    </>
  )
}

function Row({ label, value }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-neutral-500">{label}</dt>
      <dd className="text-right text-neutral-900">{value || '—'}</dd>
    </div>
  )
}
