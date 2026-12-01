// List of tests, with "New test". Click a test to enter its marks.
import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import api from '../../api/axios'
import useFetch from '../../hooks/useFetch'
import { useAuth } from '../../context/AuthContext'
import Modal from '../../components/Modal'
import { useToast } from '../../components/Toast'
import { Button, Card, EmptyState, ErrorBox, Field, Input, Loading, PageHeader, Select, Table, Td, Th } from '../../components/ui'
import { errorMessage, formatDate, todayISO } from '../../utils/format'

export default function Tests() {
  const { user } = useAuth()
  const base = user.role === 'ADMIN' ? '/admin' : '/teacher'
  const [params, setParams] = useSearchParams()
  const batchId = params.get('batchId') || ''
  const tests = useFetch(`/tests${batchId ? `?batchId=${batchId}` : ''}`)
  const batches = useFetch('/batches')
  const [creating, setCreating] = useState(false)

  const batchList = batches.data?.batches ?? []
  const list = tests.data?.tests ?? []

  return (
    <>
      <PageHeader title="Tests & marks" actions={<Button onClick={() => setCreating(true)} disabled={!batchList.length}>New test</Button>} />

      <div className="mb-4 max-w-xs">
        <Select value={batchId} onChange={(e) => setParams(e.target.value ? { batchId: e.target.value } : {})}>
          <option value="">All batches</option>
          {batchList.map((b) => (
            <option key={b.id} value={b.id}>{b.name}</option>
          ))}
        </Select>
      </div>

      <ErrorBox>{tests.error}</ErrorBox>

      <Card>
        {tests.loading ? (
          <Loading />
        ) : list.length === 0 ? (
          <EmptyState title="No tests yet" text="Create a test, then enter each student's marks." action={batchList.length > 0 && <Button onClick={() => setCreating(true)}>New test</Button>} />
        ) : (
          <Table>
            <thead>
              <tr>
                <Th>Test</Th>
                <Th className="hidden md:table-cell">Batch</Th>
                <Th className="hidden sm:table-cell">Date</Th>
                <Th>Marked</Th>
                <Th className="text-right">Average</Th>
              </tr>
            </thead>
            <tbody>
              {list.map((t) => (
                <tr key={t.id} className="hover:bg-neutral-50">
                  <Td>
                    <Link to={`${base}/tests/${t.id}`} className="font-medium text-neutral-900 hover:underline">{t.name}</Link>
                    <p className="text-xs text-neutral-500">{[t.topic, `out of ${t.maxMarks}`].filter(Boolean).join(' · ')}</p>
                  </Td>
                  <Td className="hidden md:table-cell">{t.batch.name}</Td>
                  <Td className="hidden sm:table-cell">{formatDate(t.date)}</Td>
                  <Td>
                    <span className={t.markedCount < t.studentCount ? 'text-amber-700' : ''}>{t.markedCount}/{t.studentCount}</span>
                  </Td>
                  <Td className="text-right text-neutral-900">{t.averagePercent === null ? '—' : `${t.averagePercent}%`}</Td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>

      {creating && <TestForm batches={batchList} defaultBatchId={batchId} onClose={() => setCreating(false)} base={base} />}
    </>
  )
}

// New test pop-up. After saving it opens the marks screen.
function TestForm({ batches, defaultBatchId, onClose, base }) {
  const navigate = useNavigate()
  const toast = useToast()
  const [form, setForm] = useState({
    name: '',
    topic: '',
    batchId: defaultBatchId || (batches.length === 1 ? String(batches[0].id) : ''),
    date: todayISO(),
    maxMarks: '50',
  })
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const set = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  const save = async (e) => {
    e.preventDefault()
    setSaving(true)
    setError('')
    try {
      const res = await api.post('/tests', form)
      toast('Test created. Now enter the marks.')
      navigate(`${base}/tests/${res.data.test.id}`)
    } catch (err) {
      setError(errorMessage(err))
      setSaving(false)
    }
  }

  return (
    <Modal
      open
      title="New test"
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" form="test-form" loading={saving}>Create test</Button>
        </>
      }
    >
      <form id="test-form" onSubmit={save} className="space-y-4">
        <ErrorBox>{error}</ErrorBox>
        <Field label="Test name">
          <Input name="name" required placeholder="Unit test 3" value={form.name} onChange={set} />
        </Field>
        <Field label="Topic" hint="Used to show each student's weak topics.">
          <Input name="topic" placeholder="Algebra" value={form.topic} onChange={set} />
        </Field>
        <Field label="Batch">
          <Select name="batchId" required value={form.batchId} onChange={set}>
            <option value="">Choose a batch</option>
            {batches.map((b) => (
              <option key={b.id} value={b.id}>{b.name}</option>
            ))}
          </Select>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Date">
            <Input name="date" type="date" required value={form.date} onChange={set} />
          </Field>
          <Field label="Max marks">
            <Input name="maxMarks" type="number" min="1" required value={form.maxMarks} onChange={set} />
          </Field>
        </div>
      </form>
    </Modal>
  )
}
