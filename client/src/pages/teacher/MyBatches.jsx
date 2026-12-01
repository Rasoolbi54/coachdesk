// Teacher's home: the batches they teach, with quick buttons.
import { Link } from 'react-router-dom'
import useFetch from '../../hooks/useFetch'
import { useAuth } from '../../context/AuthContext'
import { Card, EmptyState, ErrorBox, Loading, PageHeader } from '../../components/ui'

export default function MyBatches() {
  const { user } = useAuth()
  const { data, loading, error } = useFetch('/batches')

  if (loading) return <Loading />
  if (error) return <ErrorBox>{error}</ErrorBox>

  const batches = data.batches

  return (
    <>
      <PageHeader title={`Hello, ${user.name.split(' ')[0]}`} subtitle="Your batches" />

      {batches.length === 0 ? (
        <Card>
          <EmptyState title="No batches yet" text="Ask the centre owner to assign you to a batch." />
        </Card>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {batches.map((b) => (
            <Card key={b.id} className="flex flex-col p-5">
              <p className="font-semibold text-neutral-900">{b.name}</p>
              <p className="mt-0.5 text-sm text-neutral-500">{[b.subject, b.timing].filter(Boolean).join(' · ')}</p>
              <p className="mt-3 text-sm text-neutral-700">{b.studentCount} students</p>
              <div className="mt-4 flex gap-2">
                <Link
                  to={`/teacher/attendance?batchId=${b.id}`}
                  className="inline-flex h-8 items-center rounded-md bg-neutral-900 px-3 text-xs font-medium text-white hover:bg-neutral-800"
                >
                  Mark attendance
                </Link>
                <Link
                  to={`/teacher/tests?batchId=${b.id}`}
                  className="inline-flex h-8 items-center rounded-md border border-neutral-300 px-3 text-xs font-medium text-neutral-800 hover:bg-neutral-50"
                >
                  Tests
                </Link>
              </div>
            </Card>
          ))}
        </div>
      )}
    </>
  )
}
