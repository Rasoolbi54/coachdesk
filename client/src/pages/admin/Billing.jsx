// Billing & plan (owner only): current plan, trial / renewal date, student
// usage and the plans. Payment is manual for now: pay by UPI, send the
// screenshot on WhatsApp, and the plan is activated by hand.
// (Automatic payments with Razorpay come later.)
import { useState } from 'react'
import { useAuth } from '../../context/AuthContext'
import { useBilling } from '../../context/BillingContext'
import Modal from '../../components/Modal'
import Icon from '../../components/icons'
import { useToast } from '../../components/Toast'
import { Button, Card, Loading, StatusDot } from '../../components/ui'
import { formatDate, formatMoney } from '../../utils/format'

// Set these in client/.env (they are never committed):
const UPI_ID = import.meta.env.VITE_BILLING_UPI_ID
const WHATSAPP = (import.meta.env.VITE_BILLING_WHATSAPP || '').replace(/\D/g, '') // digits only, with country code

const STATUS = {
  TRIALING: { label: 'Free trial', tone: 'amber' },
  ACTIVE: { label: 'Active', tone: 'green' },
  PAST_DUE: { label: 'Payment due', tone: 'red' },
  CANCELLED: { label: 'Cancelled', tone: 'grey' },
}

const PLAN_POINTS = ['All features included', 'Owner, teacher and parent logins', 'Pay monthly, cancel anytime']

export default function Billing() {
  const { billing } = useBilling()
  const [paying, setPaying] = useState(null)

  if (!billing) return <Loading />

  const status = billing.active ? STATUS[billing.status] : { label: 'Expired · read-only', tone: 'red' }
  const endsAt = billing.status === 'ACTIVE' ? billing.currentPeriodEnd : billing.trialEndsAt
  const usage = Math.round((billing.studentCount / billing.studentLimit) * 100)

  return (
    <>
      <div className="mb-5">
        <p className="text-[11px] font-medium uppercase tracking-wider text-neutral-400">Account</p>
        <h1 className="mt-1.5 text-2xl font-semibold tracking-tight text-neutral-900">Billing & plan</h1>
        <p className="mt-1 text-sm text-neutral-500">Your plan, renewal date and student usage</p>
      </div>

      {/* Current plan */}
      <Card className="grid gap-5 p-5 md:grid-cols-3">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-wider text-neutral-500">Current plan</p>
          <p className="mt-2 text-xl font-semibold text-neutral-900">
            {billing.planName} <span className="text-sm font-normal text-neutral-500">· {formatMoney(billing.price)}/month</span>
          </p>
          <div className="mt-1 [&_*]:text-[13px]">
            <StatusDot tone={status.tone}>{status.label}</StatusDot>
          </div>
        </div>
        <div>
          <p className="text-[11px] font-medium uppercase tracking-wider text-neutral-500">
            {billing.status === 'TRIALING' ? 'Trial ends' : billing.status === 'ACTIVE' ? 'Paid until' : 'Ended on'}
          </p>
          <p className="mt-2 text-xl font-semibold text-neutral-900">{endsAt ? formatDate(endsAt) : '—'}</p>
          <p className="mt-1 text-[13px] text-neutral-500">
            {billing.active ? `${billing.daysLeft} ${billing.daysLeft === 1 ? 'day' : 'days'} left` : 'Renew to edit again. Your data is safe.'}
          </p>
        </div>
        <div>
          <p className="text-[11px] font-medium uppercase tracking-wider text-neutral-500">Students</p>
          <p className="mt-2 text-xl font-semibold text-neutral-900">
            {billing.studentCount} <span className="text-sm font-normal text-neutral-500">/ {billing.studentLimit} active</span>
          </p>
          <div className="mt-2 h-1.5 rounded-full bg-neutral-100">
            <div className={`h-1.5 rounded-full ${usage >= 90 ? 'bg-red-500' : 'bg-neutral-900'}`} style={{ width: `${Math.min(100, usage)}%` }} />
          </div>
          <p className="mt-1 text-[11px] text-neutral-500">{usage}% of your plan’s limit</p>
        </div>
      </Card>

      {/* Plans */}
      <h2 className="mb-3 mt-8 text-sm font-semibold text-neutral-900">Plans</h2>
      <div className="grid max-w-3xl gap-4 md:grid-cols-2">
        {billing.plans.map((plan) => {
          const current = plan.id === billing.plan
          const tooSmall = billing.studentCount > plan.studentLimit
          return (
            <Card key={plan.id} className={`flex flex-col p-5 ${current ? 'border-neutral-900' : ''}`}>
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-neutral-900">{plan.name}</h3>
                {current && <span className="rounded bg-neutral-900 px-2 py-0.5 text-[11px] font-medium text-white">Current plan</span>}
              </div>
              <p className="mt-3 flex items-baseline gap-1">
                <span className="text-3xl font-semibold tracking-tight text-neutral-900">{formatMoney(plan.price)}</span>
                <span className="text-sm text-neutral-500">/month</span>
              </p>
              <p className="mt-1 text-sm font-medium text-neutral-700">Up to {plan.studentLimit} students</p>
              <ul className="mt-4 flex-1 space-y-1.5">
                {PLAN_POINTS.map((p) => (
                  <li key={p} className="flex items-center gap-2 text-[13px] text-neutral-600">
                    <Icon name="check" size={14} strokeWidth={2.25} className="text-neutral-900" /> {p}
                  </li>
                ))}
              </ul>
              <Button className="mt-5 w-full" variant={current ? 'primary' : 'secondary'} disabled={tooSmall} onClick={() => setPaying(plan)}>
                {tooSmall ? `You have more than ${plan.studentLimit} students` : 'Pay via UPI'}
              </Button>
            </Card>
          )
        })}
      </div>
      <p className="mt-3 text-xs text-neutral-500">
        Payments are confirmed by hand for now. Your plan is activated within a few hours of payment.
      </p>

      {paying && <PayModal plan={paying} onClose={() => setPaying(null)} />}
    </>
  )
}

// How to pay: UPI ID (with a button that opens the UPI app on a phone),
// then send the screenshot on WhatsApp.
function PayModal({ plan, onClose }) {
  const { user } = useAuth()
  const toast = useToast()
  const note = `CoachDesk ${plan.name} - ${user.centreName}`

  const upiLink = UPI_ID
    ? `upi://pay?pa=${encodeURIComponent(UPI_ID)}&pn=CoachDesk&am=${plan.price}&cu=INR&tn=${encodeURIComponent(note)}`
    : null
  const whatsappText = `Hi, I have paid ₹${plan.price} for the CoachDesk ${plan.name} plan.\nCentre: ${user.centreName}\nLogin email: ${user.email}\nScreenshot attached.`
  const whatsappLink = WHATSAPP ? `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(whatsappText)}` : null

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(UPI_ID)
      toast('UPI ID copied')
    } catch {
      toast('Could not copy. Please select it by hand.', 'error')
    }
  }

  return (
    <Modal open title={`Pay for ${plan.name}`} onClose={onClose} footer={<Button variant="secondary" onClick={onClose}>Close</Button>}>
      {!UPI_ID || !WHATSAPP ? (
        <p className="text-sm text-neutral-600">
          Online payment details are not set up yet. Please contact CoachDesk support to renew your plan.
        </p>
      ) : (
        <ol className="space-y-5 text-sm">
          <li>
            <p className="font-medium text-neutral-900">
              1. Pay {formatMoney(plan.price)} to this UPI ID
            </p>
            <div className="mt-2 flex items-center gap-2">
              <code className="flex-1 truncate rounded-md border border-neutral-200 bg-neutral-50 px-3 py-2 text-[13px] text-neutral-900">{UPI_ID}</code>
              <Button variant="secondary" size="sm" onClick={copy}>Copy</Button>
            </div>
            <a href={upiLink} className="mt-2 inline-block text-[13px] font-medium text-neutral-900 underline sm:hidden">
              Open UPI app (GPay, PhonePe, Paytm)
            </a>
            <p className="mt-1 text-xs text-neutral-500">Payment note: “{note}”</p>
          </li>
          <li>
            <p className="font-medium text-neutral-900">2. Send the payment screenshot on WhatsApp</p>
            <a
              href={whatsappLink}
              target="_blank"
              rel="noreferrer"
              className="mt-2 inline-flex h-9 items-center gap-2 rounded-md bg-neutral-900 px-4 text-[13px] font-medium text-white hover:bg-neutral-800"
            >
              <Icon name="phone" size={14} /> Send on WhatsApp
            </a>
          </li>
          <li>
            <p className="font-medium text-neutral-900">3. We activate your plan</p>
            <p className="mt-0.5 text-neutral-600">Usually within a few hours. The banner at the top disappears once it’s active.</p>
          </li>
        </ol>
      )}
    </Modal>
  )
}
