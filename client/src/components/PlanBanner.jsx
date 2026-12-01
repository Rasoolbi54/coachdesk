// The thin bar at the top of the app about the centre's plan:
//   - trial running (owner only):  "Free trial — 9 days left"  [Choose a plan]
//   - expired (owner and teachers): "Your plan has expired. The app is
//     read-only. Renew to continue."  [Renew]
// Nothing is shown to parents, or while a paid plan is running.
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { useBilling } from '../context/BillingContext'

export default function PlanBanner() {
  const { user } = useAuth()
  const { billing } = useBilling()
  if (!billing || user.role === 'PARENT') return null

  const isOwner = user.role === 'ADMIN'

  if (!billing.active) {
    return (
      <Bar tone="red">
        <span>
          <span className="font-medium text-neutral-900">Your plan has expired.</span> The app is read-only.{' '}
          {isOwner ? 'Renew to continue.' : 'Ask the centre owner to renew.'}
        </span>
        {isOwner && <Action to="/app/billing" primary>Renew</Action>}
      </Bar>
    )
  }

  if (billing.status === 'TRIALING' && isOwner) {
    const soon = billing.daysLeft <= 3
    return (
      <Bar tone={soon ? 'amber' : 'grey'}>
        <span>
          <span className="font-medium text-neutral-900">Free trial</span> — {billing.daysLeft}{' '}
          {billing.daysLeft === 1 ? 'day' : 'days'} left
        </span>
        <Action to="/app/billing" primary={soon}>Choose a plan</Action>
      </Bar>
    )
  }

  return null
}

const DOTS = { red: 'bg-red-500', amber: 'bg-amber-500', grey: 'bg-neutral-400' }

function Bar({ tone, children }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-neutral-200 bg-white px-3 py-2 text-[13px] text-neutral-600 sm:px-5">
      <p className="flex min-w-0 items-center gap-2">
        <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${DOTS[tone]}`} />
        {children[0]}
      </p>
      {children[1]}
    </div>
  )
}

function Action({ to, primary, children }) {
  return (
    <Link
      to={to}
      className={`shrink-0 rounded-md px-3 py-1 text-xs font-medium ${
        primary ? 'bg-neutral-900 text-white hover:bg-neutral-800' : 'border border-neutral-300 text-neutral-800 hover:bg-neutral-50'
      }`}
    >
      {children}
    </Link>
  )
}
