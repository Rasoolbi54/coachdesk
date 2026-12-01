// One key number, e.g. "ACTIVE STUDENTS  248".
//   label: small grey title       value: the big number
//   note:  small text below (left) side: small text below (right)
//   tag:   tiny marker top-right, e.g. <StatusDot tone="green">Live</StatusDot>
export default function StatCard({ label, value, note, side, tag }) {
  return (
    <div className="rounded-lg border border-neutral-200 bg-white px-4 py-3.5">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[11px] font-medium uppercase tracking-wider text-neutral-500">{label}</p>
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
