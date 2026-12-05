// Small building blocks used on every screen, so the whole app looks the same:
// buttons, inputs, cards, status dots, empty states and page headers.
// Style: white cards with soft shadows on a cool grey page, near-black text,
// and one accent colour (brand blue) for buttons and highlights.
import { Children } from 'react'

const cx = (...classes) => classes.filter(Boolean).join(' ')

const buttonStyles = {
  primary: 'bg-brand-600 text-white shadow-sm shadow-brand-600/20 hover:bg-brand-700 disabled:bg-neutral-400 disabled:shadow-none',
  secondary: 'border border-neutral-300 bg-white text-neutral-800 shadow-sm hover:bg-neutral-50 disabled:text-neutral-400',
  ghost: 'text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900',
  danger: 'border border-neutral-300 bg-white text-red-600 hover:bg-red-50',
}

export function Button({ variant = 'primary', size = 'md', className, loading, children, ...props }) {
  return (
    <button
      className={cx(
        'inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors disabled:cursor-not-allowed',
        size === 'sm' ? 'h-8 px-3 text-xs' : 'h-9 px-4 text-sm',
        buttonStyles[variant],
        className,
      )}
      disabled={loading || props.disabled}
      {...props}
    >
      {loading && <Spinner small />}
      {children}
    </button>
  )
}

const fieldStyle =
  'h-9 w-full rounded-lg border border-neutral-300 bg-white px-3 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-brand-600 focus:outline-none focus:ring-1 focus:ring-brand-600 disabled:bg-neutral-50'

export function Input({ className, ...props }) {
  return <input className={cx(fieldStyle, className)} {...props} />
}

export function Select({ className, children, ...props }) {
  return (
    <select className={cx(fieldStyle, 'pr-8', className)} {...props}>
      {children}
    </select>
  )
}

// A label + an input + an optional hint below it.
export function Field({ label, hint, children, className }) {
  return (
    <label className={cx('block', className)}>
      <span className="mb-1.5 block text-sm font-medium text-neutral-700">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-neutral-500">{hint}</span>}
    </label>
  )
}

export function Card({ className, children }) {
  return <div className={cx('rounded-xl border border-neutral-200/80 bg-white shadow-card', className)}>{children}</div>
}

// A card with a title row on top.
export function Section({ title, action, children, className }) {
  return (
    <Card className={className}>
      <div className="flex items-center justify-between border-b border-neutral-200 px-5 py-3.5">
        <h2 className="text-[15px] font-semibold text-neutral-900">{title}</h2>
        {action}
      </div>
      {children}
    </Card>
  )
}

// Page title on top of every screen, with buttons on the right.
export function PageHeader({ title, subtitle, actions }) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-[26px] font-bold tracking-tight text-neutral-900">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-neutral-500">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  )
}

// A small coloured dot + text, instead of loud coloured badges.
const tones = {
  green: 'bg-emerald-600',
  red: 'bg-red-500',
  amber: 'bg-amber-500',
  grey: 'bg-neutral-300',
}
export function StatusDot({ tone = 'grey', children }) {
  return (
    <span className="inline-flex items-center gap-2 text-sm text-neutral-700">
      <span className={cx('h-1.5 w-1.5 shrink-0 rounded-full', tones[tone])} />
      {children}
    </span>
  )
}

// Fee status in one place: PAID / DUE / OVERDUE.
export function FeeStatus({ status }) {
  if (status === 'PAID') return <StatusDot tone="green">Paid</StatusDot>
  if (status === 'OVERDUE') return <StatusDot tone="red">Overdue</StatusDot>
  return <StatusDot tone="amber">Due</StatusDot>
}

export function Spinner({ small }) {
  return (
    <span
      className={cx(
        'inline-block animate-spin rounded-full border-2 border-current border-r-transparent',
        small ? 'h-3.5 w-3.5' : 'h-5 w-5 text-neutral-400',
      )}
    />
  )
}

export function Loading() {
  return (
    <div className="flex justify-center py-16">
      <Spinner />
    </div>
  )
}

// A red box for an error message. Shows nothing when there is no message
// (also when it gets several pieces that are all empty, like {error}{link}).
export function ErrorBox({ children }) {
  const hasContent = Children.toArray(children).some((c) => c !== '')
  if (!hasContent) return null
  return (
    <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
      {children}
    </div>
  )
}

// Shown when a list has nothing in it yet.
export function EmptyState({ title, text, action }) {
  return (
    <div className="flex flex-col items-center px-6 py-14 text-center">
      <span className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-brand-50 text-brand-600">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M3 13h5l1.5 3h5L16 13h5M5 5h14l2 8v6a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-6l2-8z" />
        </svg>
      </span>
      <p className="text-sm font-semibold text-neutral-900">{title}</p>
      {text && <p className="mt-1 max-w-sm text-sm text-neutral-500">{text}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

// Underlined tabs, e.g. All / Paid / Due / Overdue.
export function Tabs({ tabs, value, onChange }) {
  return (
    <div className="flex gap-6 overflow-x-auto border-b border-neutral-200">
      {tabs.map((t) => (
        <button
          key={t.value}
          onClick={() => onChange(t.value)}
          className={cx(
            '-mb-px whitespace-nowrap border-b-2 pb-2.5 text-sm transition-colors',
            value === t.value
              ? 'border-brand-600 font-medium text-brand-700'
              : 'border-transparent text-neutral-500 hover:text-neutral-800',
          )}
        >
          {t.label}
          {t.count !== undefined && <span className="ml-1.5 text-neutral-400">{t.count}</span>}
        </button>
      ))}
    </div>
  )
}

// Table pieces with consistent spacing. Wrap them in a <Card>.
export function Table({ children }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">{children}</table>
    </div>
  )
}
export function Th({ children, className }) {
  return (
    <th className={cx('border-b border-neutral-200 px-5 py-2.5 text-xs font-medium text-neutral-500', className)}>
      {children}
    </th>
  )
}
export function Td({ children, className }) {
  return <td className={cx('border-b border-neutral-100 px-5 py-3 text-neutral-700', className)}>{children}</td>
}
