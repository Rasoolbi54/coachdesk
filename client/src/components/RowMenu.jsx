// The "⋮" button at the end of a table row that opens a small menu.
//   <RowMenu items={[{ label: 'Edit', icon: 'edit', onClick: ... }, { label: 'Call', href: 'tel:...' }]} />
// Closes when you click outside it or press Escape.
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from './icons'

export default function RowMenu({ items }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    if (!open) return
    const onClick = (e) => !ref.current?.contains(e.target) && setOpen(false)
    const onKey = (e) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', onClick)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onClick)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const itemClass = 'flex w-full items-center gap-2 px-3 py-2 text-left text-[13px] text-neutral-700 hover:bg-neutral-50'

  return (
    <div ref={ref} className="relative inline-block">
      <button
        onClick={() => setOpen((o) => !o)}
        className="rounded-md p-1.5 text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900"
        aria-label="More actions"
      >
        <Icon name="more" size={16} strokeWidth={2.5} />
      </button>
      {open && (
        <div className="absolute right-0 z-20 mt-1 w-44 overflow-hidden rounded-md border border-neutral-200 bg-white py-1 shadow-lg">
          {items.filter(Boolean).map((item) => {
            const content = (
              <>
                {item.icon && <Icon name={item.icon} size={14} className="text-neutral-400" />}
                {item.label}
              </>
            )
            if (item.to) return <Link key={item.label} to={item.to} className={itemClass}>{content}</Link>
            if (item.href) return <a key={item.label} href={item.href} className={itemClass}>{content}</a>
            return (
              <button
                key={item.label}
                className={itemClass}
                onClick={() => {
                  setOpen(false)
                  item.onClick()
                }}
              >
                {content}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
