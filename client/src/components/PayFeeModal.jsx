// The "Mark fee as paid" pop-up: choose Cash or UPI and the date.
// Used on the Fees page and the dashboard's overdue list.
// fee needs: { id, month, amount, student: { name } }
import { useState } from 'react'
import api from '../api/axios'
import Modal from './Modal'
import { useToast } from './Toast'
import { Button, ErrorBox, Field, Input, Select } from './ui'
import { errorMessage, formatMoney, monthLabel, todayISO } from '../utils/format'

export default function PayFeeModal({ fee, onClose, onPaid }) {
  const toast = useToast()
  const [mode, setMode] = useState('UPI')
  const [paidOn, setPaidOn] = useState(todayISO())
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const save = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      await api.patch(`/fees/${fee.id}/pay`, { mode, paidOn })
      toast(`${fee.student.name}: ${formatMoney(fee.amount)} marked paid`)
      onPaid()
    } catch (err) {
      setError(errorMessage(err))
      setSaving(false)
    }
  }

  return (
    <Modal
      open
      title="Mark fee as paid"
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" form="pay-form" loading={saving}>Mark paid</Button>
        </>
      }
    >
      <form id="pay-form" onSubmit={save} className="space-y-4">
        <ErrorBox>{error}</ErrorBox>
        <div className="rounded-md bg-neutral-50 px-4 py-3">
          <p className="text-sm font-medium text-neutral-900">{fee.student.name}</p>
          <p className="text-sm text-neutral-500">{monthLabel(fee.month)} · {formatMoney(fee.amount)}</p>
        </div>
        <Field label="Paid by">
          <Select value={mode} onChange={(e) => setMode(e.target.value)}>
            <option value="UPI">UPI</option>
            <option value="CASH">Cash</option>
          </Select>
        </Field>
        <Field label="Paid on">
          <Input type="date" required max={todayISO()} value={paidOn} onChange={(e) => setPaidOn(e.target.value)} />
        </Field>
      </form>
    </Modal>
  )
}
