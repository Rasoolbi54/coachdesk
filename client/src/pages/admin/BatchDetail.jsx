// One batch: its details and the students in it.
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import useFetch from '../../hooks/useFetch'
import { Button, Card, EmptyState, ErrorBox, Loading, PageHeader, StatusDot, Table, Td, Th } from '../../components/ui'
import { BatchForm } from './Batches'
import { formatDate, formatMoney } from '../../utils/format'

export default function BatchDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { data, loading, error, reload } = useFetch(`/batches/${id}`)
  const teachers = useFetch('/users?role=TEACHER')
  const [editing, setEditing] = useState(false)

  if (loading) return <Loading />
  if (error) return <ErrorBox>{error}</ErrorBox>

  const { batch } = data

  return (
    <>
      <Link to="/admin/batches" className="text-sm text-neutral-500 hover:text-neutral-900">← Batches</Link>
      <div className="mt-3">
        <PageHeader
          title={batch.name}
          subtitle={[batch.subject, batch.timing, batch.teacher ? `Teacher: ${batch.teacher.name}` : 'No teacher', `${formatMoney(batch.monthlyFee)} / month`]
            .filter(Boolean)
            .join(' · ')}
          actions={
            <>
              <Button variant="secondary" onClick={() => setEditing(true)}>Edit</Button>
              <Link to={`/admin/tests?batchId=${batch.id}`} className="inline-flex h-9 items-center rounded-md border border-neutral-300 bg-white px-4 text-sm font-medium text-neutral-800 hover:bg-neutral-50">
                Tests
              </Link>
              <Link to={`/admin/attendance?batchId=${batch.id}`} className="inline-flex h-9 items-center rounded-md bg-neutral-900 px-4 text-sm font-medium text-white hover:bg-neutral-800">
                Mark attendance
              </Link>
            </>
          }
        />
      </div>

      <Card>
        {batch.students.length === 0 ? (
          <EmptyState title="No students in this batch" action={<Link to="/admin/students" className="text-sm font-medium underline">Add students</Link>} />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Student ({batch.students.length})</Th>
                <Th className="hidden sm:table-cell">Parent</Th>
                <Th className="hidden md:table-cell">Joined</Th>
                <Th>Status</Th>
              </tr>
            </thead>
            <tbody>
              {batch.students.map((s) => (
                <tr key={s.id} className="hover:bg-neutral-50">
                  <Td>
                    <Link to={`/admin/students/${s.id}`} className="font-medium text-neutral-900 hover:underline">{s.name}</Link>
                    {s.phone && <p className="text-xs text-neutral-500">{s.phone}</p>}
                  </Td>
                  <Td className="hidden sm:table-cell">{s.parent ? `${s.parent.name}${s.parent.phone ? ` · ${s.parent.phone}` : ''}` : '—'}</Td>
                  <Td className="hidden md:table-cell">{formatDate(s.joinDate)}</Td>
                  <Td>{s.active ? <StatusDot tone="green">Active</StatusDot> : <StatusDot>Inactive</StatusDot>}</Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>

      {editing && (
        <BatchForm
          batch={batch}
          teachers={teachers.data?.users ?? []}
          onClose={() => setEditing(false)}
          onSaved={(deleted) => {
            setEditing(false)
            if (deleted) navigate('/admin/batches')
            else reload()
          }}
        />
      )}
    </>
  )
}
