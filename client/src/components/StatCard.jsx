// One key number, e.g. "ACTIVE STUDENTS  248".
//   label: small grey title       value: the big number
//   note:  small text below (left) side: small text below (right)
//   tag:   tiny marker top-right, e.g. <StatusDot tone="green">Live</StatusDot>
//   icon:  optional icon name, shown in a small blue badge next to the label
import Icon from './icons'

export default function StatCard({ label, value, note, side, tag, icon }) {
  return (
    <div className="rounded-lg border border-neutral-200 bg-white px-4 py-3.5 shadow-[0_1px_2px_rgba(16,24,40,0.04)] transition-shadow hover:shadow-[0_2px_8px_rgba(16,24,40,0.06)]">
      <div className="flex items-center justify-between gap-2">
        <p className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-wider text-neutral-500">
          {icon && (
            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-brand-50 text-brand-600">
              <Icon name={icon} size={13} strokeWidth={2} />
            </span>
          )}
          {label}
        </p>
        {tag && <span className="flex h-4 items-center text-[11px] [&_*]:text-[11px]">{tag}</span>}
      </div>
      <p className="mt-2.5 text-[26px] font-semibold leading-none tracking-tight text-neutral-900">{value}</p>
      {(note || side) && (
        <div className="mt-3 flex items-center justify-between gap-2 text-xs text-neutral-500">
          <span className="truncate">{note}</span>
          {side && <span className="shrink-0">{side}</span>}
        </div>
      )}
    </div>
  )
}
