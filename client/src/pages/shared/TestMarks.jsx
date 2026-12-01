// Enter marks for one test, see average / highest / rank, edit or delete the test.
import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import api from '../../api/axios'
import useFetch from '../../hooks/useFetch'
import { useAuth } from '../../context/AuthContext'
import Modal from '../../components/Modal'
import StatCard from '../../components/StatCard'
import { useToast } from '../../components/Toast'
import { Button, Card, EmptyState, ErrorBox, Field, Input, Loading, PageHeader, Table, Td, Th } from '../../components/ui'
import { errorMessage, formatDate } from '../../utils/format'

export default function TestMarks() {
  const { id } = useParams()
  const { user } = useAuth()
  const base = user.role === 'ADMIN' ? '/admin' : '/teacher'
  const navigate = useNavigate()
  const toast = useToast()
  const { data, loading, error, reload } = useFetch(`/tests/${id}`)
  const [scores, setScores] = useState({}) // { studentId: "42" } (text from the inputs)
  const [saving, setSaving] = useState(false)
  const [editing, setEditing] = useState(false)

  useEffect(() => {
    if (data) setScores(Object.fromEntries(data.students.map((s) => [s.id, s.score === null ? '' : String(s.score)])))
  }, [data])

  if (loading) return <Loading />
  if (error) return <ErrorBox>{error}</ErrorBox>

  const { test, students, stats } = data
  const tooHigh = students.filter((s) => Number(scores[s.id]) > test.maxMarks)

  const save = async () => {
    setSaving(true)
    try {
      const marks = students.map((s) => ({
        studentId: s.id,
        score: scores[s.id] === '' || scores[s.id] === undefined ? null : Number(scores[s.id]),
      }))
      await api.post(`/tests/${test.id}/marks`, { marks })
      toast('Marks saved')
      reload()
    } catch (err) {
      toast(errorMessage(err), 'error')
    } finally {
      setSaving(false)
    }
  }

  const remove = async () => {
    if (!confirm(`Delete "${test.name}" and all its marks?`)) return
    try {
      await api.delete(`/tests/${test.id}`)
      toast('Test deleted')
      navigate(`${base}/tests`)
    } catch (err) {
      toast(errorMessage(err), 'error')
    }
  }

  return (
    <>
      <Link to={`${base}/tests`} className="text-sm text-neutral-500 hover:text-neutral-900">← Tests</Link>
      <div className="mt-3">
        <PageHeader
          title={test.name}
          subtitle={[test.batch.name, test.topic, formatDate(test.date), `out of ${test.maxMarks}`].filter(Boolean).join(' · ')}
          actions={
            <>
              <Button variant="secondary" onClick={() => setEditing(true)}>Edit</Button>
              <Button variant="danger" onClick={remove}>Delete</Button>
            </>
          }
        />
      </div>

      {stats && (
        <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatCard label="Average" value={`${stats.average}/${test.maxMarks}`} />
          <StatCard label="Highest" value={`${stats.highest}/${test.maxMarks}`} />
          <StatCard label="Lowest" value={`${stats.lowest}/${test.maxMarks}`} />
          <StatCard label="Marked" value={`${stats.marked}/${students.length}`} />
        </div>
      )}

      <Card>
        {students.length === 0 ? (
          <EmptyState title="No active students in this batch" />
        ) : (
          <>
            <Table>
              <thead>
                <tr>
                  <Th>Student</Th>
                  <Th>Marks (out of {test.maxMarks})</Th>
                  <Th className="hidden sm:table-cell text-right">%</Th>
                  <Th className="text-right">Rank</Th>
                </tr>
              </thead>
              <tbody>
                {students.map((s) => (
                  <tr key={s.id}>
                    <Td className="font-medium text-neutral-900">{s.name}</Td>
                    <Td>
                      <Input
                        type="number"
                        inputMode="decimal"
                        min="0"
                        max={test.maxMarks}
                        step="0.5"
                        className={`w-24 ${Number(scores[s.id]) > test.maxMarks ? 'border-red-400' : ''}`}
                        value={scores[s.id] ?? ''}
                        onChange={(e) => setScores({ ...scores, [s.id]: e.target.value })}
                      />
                    </Td>
                    <Td className="hidden sm:table-cell text-right">{s.percent === null ? '—' : `${s.percent}%`}</Td>
                    <Td className="text-right">{s.rank ? `#${s.rank}` : '—'}</Td>
                  </tr>
                ))}
              </tbody>
            </Table>
            <div className="flex items-center justify-end gap-3 border-t border-neutral-200 px-5 py-3">
              {tooHigh.length > 0 && <p className="text-xs text-red-600">Marks can’t be more than {test.maxMarks}.</p>}
              <p className="hidden text-xs text-neutral-500 sm:block">Leave empty for students who didn’t take the test.</p>
              <Button onClick={save} loading={saving} disabled={tooHigh.length > 0}>Save marks</Button>
            </div>
          </>
        )}
      </Card>

      {editing && (
        <EditTest
          test={test}
          onClose={() => setEditing(false)}
          onSaved={() => {
            setEditing(false)
            reload()
          }}
        />
      )}
    </>
  )
}

function EditTest({ test, onClose, onSaved }) {
  const toast = useToast()
  const [form, setForm] = useState({ name: test.name, topic: test.topic ?? '', date: test.date, maxMarks: String(test.maxMarks) })
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const set = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  const save = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      await api.put(`/tests/${test.id}`, form)
      toast('Test updated')
      onSaved()
    } catch (err) {
      setError(errorMessage(err))
      setSaving(false)
    }
  }

  return (
    <Modal
      open
      title="Edit test"
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" form="edit-test" loading={saving}>Save</Button>
        </>
      }
    >
      <form id="edit-test" onSubmit={save} className="space-y-4">
        <ErrorBox>{error}</ErrorBox>
        <Field label="Test name"><Input name="name" required value={form.name} onChange={set} /></Field>
        <Field label="Topic"><Input name="topic" value={form.topic} onChange={set} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Date"><Input name="date" type="date" required value={form.date} onChange={set} /></Field>
          <Field label="Max marks"><Input name="maxMarks" type="number" min="1" required value={form.maxMarks} onChange={set} /></Field>
        </div>
      </form>
    </Modal>
  )
}
