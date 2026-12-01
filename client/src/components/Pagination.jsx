// Page numbers under a table: "Showing 1–10 of 48 students   ‹ Previous 1 2 3 … 5 Next ›"
import Icon from './icons'

// Which page buttons to show, e.g. [1, 2, 3, '…', 31] or [1, '…', 14, 15, 16, '…', 31]
function pageList(page, pages) {
  if (pages <= 7) return Array.from({ length: pages }, (_, i) => i + 1)
  const list = [1]
  const start = Math.max(2, page - 1)
  const end = Math.min(pages - 1, page + 1)
  if (start > 2) list.push('…')
  for (let p = start; p <= end; p++) list.push(p)
  if (end < pages - 1) list.push('…')
  list.push(pages)
  return list
}

export default function Pagination({ page, pageSize, total, onChange, noun = 'items' }) {
  const pages = Math.max(1, Math.ceil(total / pageSize))
  const from = total ? (page - 1) * pageSize + 1 : 0
  const to = Math.min(total, page * pageSize)

  const btn = 'inline-flex h-7 min-w-7 items-center justify-center rounded-md px-2 text-xs transition-colors'

  return (
    <div className="flex flex-col gap-3 border-t border-neutral-200 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-xs text-neutral-500">
        Showing <span className="font-medium text-neutral-900">{from}–{to}</span> of{' '}
        <span className="font-medium text-neutral-900">{total}</span> {noun}
      </p>
      {pages > 1 && (
        <div className="flex items-center gap-1">
          <button
            onClick={() => onChange(page - 1)}
            disabled={page === 1}
            className={`${btn} gap-1 border border-neutral-200 text-neutral-600 hover:bg-neutral-50 disabled:opacity-40`}
          >
            <Icon name="chevronLeft" size={12} /> Previous
          </button>
          {pageList(page, pages).map((p, i) =>
            p === '…' ? (
              <span key={`gap-${i}`} className="px-1 text-xs text-neutral-400">…</span>
            ) : (
              <button
                key={p}
                onClick={() => onChange(p)}
                className={`${btn} ${p === page ? 'bg-neutral-900 font-medium text-white' : 'border border-neutral-200 text-neutral-700 hover:bg-neutral-50'}`}
              >
                {p}
              </button>
            ),
          )}
          <button
            onClick={() => onChange(page + 1)}
            disabled={page === pages}
            className={`${btn} gap-1 border border-neutral-200 text-neutral-600 hover:bg-neutral-50 disabled:opacity-40`}
          >
            Next <Icon name="chevronRight" size={12} />
          </button>
        </div>
      )}
    </div>
  )
}
