// One key number, e.g. "ACTIVE STUDENTS  248".
//   label: small grey title       value: the big number
//   note:  small text below (left) side: small text below (right)
//   tag:   tiny marker top-right, e.g. <StatusDot tone="green">Live</StatusDot>
//   icon:  optional icon name, shown in a coloured badge
//   tone:  badge colour: brand (blue, default), green, amber, red
import Icon from './icons'

const BADGES = {
  brand: 'bg-brand-50 text-brand-600 ring-brand-100',
  green: 'bg-emerald-50 text-emerald-600 ring-emerald-100',
  amber: 'bg-amber-50 text-amber-600 ring-amber-100',
  red: 'bg-red-50 text-red-600 ring-red-100',
}

export default function StatCard({ label, value, note, side, tag, icon, tone = 'brand' }) {
  return (
    <div className="rounded-xl border border-neutral-200/80 bg-white p-4 shadow-card transition-shadow hover:shadow-card-hover">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2.5">
          {icon && (
            <span className={`flex h-9 w-9 items-center justify-center rounded-lg ring-1 ring-inset ${BADGES[tone]}`}>
              <Icon name={icon} size={17} strokeWidth={2} />
            </span>
          )}
          <p className="text-[12px] font-medium text-neutral-500">{label}</p>
        </div>
        {tag && <span className="flex h-5 items-center text-[11px] [&_*]:text-[11px]">{tag}</span>}
      </div>
      <p className="mt-3 text-[28px] font-bold leading-none tracking-tight text-neutral-900">{value}</p>
      {(note || side) && (
        <div className="mt-2.5 flex items-center justify-between gap-2 text-xs text-neutral-500">
          <span className="truncate">{note}</span>
          {side && <span className="shrink-0">{side}</span>}
        </div>
      )}
    </div>
  )
}
