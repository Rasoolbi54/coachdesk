// The Add / Edit student pop-up, used on the Students page.
import { useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../../api/axios'
import Modal from '../../components/Modal'
import { useToast } from '../../components/Toast'
import { Button, ErrorBox, Field, Input, Select } from '../../components/ui'
import { errorMessage, todayISO } from '../../utils/format'

// student = null to add a new one, or the student to edit.
export default function StudentForm({ open, student, batches, parents, onClose, onSaved }) {
  const toast = useToast()
  const [form, setForm] = useState(() => toForm(student, batches))
  const [error, setError] = useState('')
  const [errorCode, setErrorCode] = useState(null) // PLAN_LIMIT / PLAN_EXPIRED -> show a billing link
  const [saving, setSaving] = useState(false)

  const set = (e) => setForm({ ...form, [e.target.name]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })

  const save = async (e) => {
    e.preventDefault()
    setSaving(true)
    setError('')
    setErrorCode(null)
    try {
      if (student) await api.put(`/students/${student.id}`, form)
      else await api.post('/students', form)
      toast(student ? 'Student updated' : 'Student added')
      onSaved()
    } catch (err) {
      setError(errorMessage(err))
      setErrorCode(err.response?.data?.code ?? null)
    } finally {
      setSaving(false)
    }
  }

  const remove = async () => {
    if (!confirm(`Remove ${student.name}? Their attendance, fees and marks will be deleted too.\n\nTip: to keep history, mark them inactive instead.`)) return
    try {
      await api.delete(`/students/${student.id}`)
      toast('Student removed')
      onSaved()
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  return (
    <Modal
      open={open}
      title={student ? 'Edit student' : 'Add student'}
      onClose={onClose}
      footer={
        <>
          {student && (
            <Button variant="danger" className="mr-auto" onClick={remove}>
              Remove
            </Button>
          )}
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" form="student-form" loading={saving}>Save</Button>
        </>
      }
    >
      <form id="student-form" onSubmit={save} className="space-y-4">
        {error && (
          <ErrorBox>
            {error}
            {(errorCode === 'PLAN_LIMIT' || errorCode === 'PLAN_EXPIRED') && (
              <Link to="/app/billing" className="ml-1 font-medium underline">
                {errorCode === 'PLAN_LIMIT' ? 'Upgrade plan' : 'Renew'}
              </Link>
            )}
          </ErrorBox>
        )}
        <Field label="Name">
          <Input name="name" required value={form.name} onChange={set} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Class">
            <Input name="className" placeholder="10" value={form.className} onChange={set} />
          </Field>
          <Field label="Phone">
            <Input name="phone" type="tel" value={form.phone} onChange={set} />
          </Field>
        </div>
        <Field label="Batch">
          <Select name="batchId" required value={form.batchId} onChange={set}>
            <option value="">Choose a batch</option>
            {batches.map((b) => (
              <option key={b.id} value={b.id}>{b.name}</option>
            ))}
          </Select>
        </Field>
        <Field label="Parent" hint="Parents can log in to see this student. Add them under Teachers & parents.">
          <Select name="parentId" value={form.parentId} onChange={set}>
            <option value="">No parent login</option>
            {parents.map((p) => (
              <option key={p.id} value={p.id}>{p.name}{p.phone ? ` · ${p.phone}` : ''}</option>
            ))}
          </Select>
        </Field>
        <Field label="Join date">
          <Input name="joinDate" type="date" value={form.joinDate} onChange={set} />
        </Field>
        {student && (
          <label className="flex items-center gap-2 text-sm text-neutral-700">
            <input type="checkbox" name="active" checked={form.active} onChange={set} className="h-4 w-4 accent-neutral-900" />
            Active (inactive students are hidden from attendance and new fees)
          </label>
        )}
      </form>
    </Modal>
  )
}

// Turns a student from the API into form values (inputs need strings).
function toForm(student, batches) {
  if (!student) {
    return { name: '', className: '', phone: '', batchId: batches.length === 1 ? String(batches[0].id) : '', parentId: '', joinDate: todayISO(), active: true }
  }
  return {
    name: student.name,
    className: student.className || '',
    phone: student.phone || '',
    batchId: String(student.batchId),
    parentId: student.parentId ? String(student.parentId) : '',
    joinDate: student.joinDate?.slice(0, 10) || todayISO(),
    active: student.active,
  }
}
