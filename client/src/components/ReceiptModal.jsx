// A fee receipt in a pop-up, with Print and "Mark as unpaid".
// fee needs: { id, month, amount, paidOn, mode, student: { id, name, batch: { name } } }
import { useRef, useState } from 'react'
import api from '../api/axios'
import { useAuth } from '../context/AuthContext'
import Modal from './Modal'
import { useToast } from './Toast'
import Icon from './icons'
import { Button } from './ui'
import { printElement } from '../utils/print'
import { errorMessage, formatDate, formatMoney, monthLabel, receiptNo, rollNo } from '../utils/format'

export default function ReceiptModal({ fee, onClose, onChanged }) {
  const { user } = useAuth()
  const toast = useToast()
  const receiptRef = useRef(null)
  const [undoing, setUndoing] = useState(false)

  const markUnpaid = async () => {
    if (!confirm(`Mark ${fee.student.name}'s fee as not paid?`)) return
    setUndoing(true)
    try {
      await api.patch(`/fees/${fee.id}/unpay`)
      toast('Marked as due')
      onChanged()
    } catch (err) {
      toast(errorMessage(err), 'error')
      setUndoing(false)
    }
  }

  const rows = [
    ['Student', fee.student.name],
    ['Roll no', `#${rollNo(user.centreName, fee.student.id)}`],
    ['Batch', fee.student.batch?.name],
    ['Fee for', monthLabel(fee.month)],
    ['Paid on', formatDate(fee.paidOn)],
    ['Payment mode', fee.mode === 'UPI' ? 'UPI' : 'Cash'],
  ]

  return (
    <Modal
      open
      title="Fee receipt"
      onClose={onClose}
      footer={
        <>
          <Button variant="danger" className="mr-auto" onClick={markUnpaid} loading={undoing}>
            Mark as unpaid
          </Button>
          <Button variant="secondary" onClick={onClose}>Close</Button>
          <Button onClick={() => printElement(receiptRef.current)}>
            <Icon name="printer" size={14} /> Print
          </Button>
        </>
      }
    >
      {/* This box is what gets printed. */}
      <div ref={receiptRef} className="rounded-md border border-neutral-200 p-5">
        <div className="flex items-start justify-between gap-3 border-b border-neutral-200 pb-4">
          <div>
            <p className="font-semibold text-neutral-900">{user.centreName}</p>
            {user.centreCity && <p className="text-xs text-neutral-500">{user.centreCity}</p>}
          </div>
          <div className="text-right">
            <p className="text-[11px] uppercase tracking-wider text-neutral-500">Receipt</p>
            <p className="text-xs font-medium text-neutral-900">{receiptNo(fee)}</p>
          </div>
        </div>
        <dl className="space-y-2 py-4 text-sm">
          {rows.map(([label, value]) => (
            <div key={label} className="flex justify-between gap-4">
              <dt className="text-neutral-500">{label}</dt>
              <dd className="text-right text-neutral-900">{value || '—'}</dd>
            </div>
          ))}
        </dl>
        <div className="flex items-center justify-between border-t border-neutral-200 pt-4">
          <span className="text-sm font-medium text-neutral-900">Amount paid</span>
          <span className="text-xl font-semibold text-neutral-900">{formatMoney(fee.amount)}</span>
        </div>
        <p className="mt-4 text-center text-[11px] text-neutral-400">Computer-generated receipt · CoachDesk</p>
      </div>
    </Modal>
  )
}
