// A round badge with someone's initials, e.g. "AS" for Aarav Sharma.
// Each name always gets the same soft colour, so people are easy to spot
// in long lists.
//   <Avatar name="Aarav Sharma" />   <Avatar name="..." size="sm" />

const COLOURS = [
  'bg-brand-50 text-brand-700',
  'bg-emerald-50 text-emerald-700',
  'bg-amber-50 text-amber-700',
  'bg-rose-50 text-rose-700',
  'bg-sky-50 text-sky-700',
  'bg-teal-50 text-teal-700',
  'bg-orange-50 text-orange-700',
  'bg-slate-100 text-slate-700',
]

// Same name -> same number -> same colour.
function colourFor(name) {
  let hash = 0
  for (const ch of name) hash = (hash * 31 + ch.charCodeAt(0)) % 9973
  return COLOURS[hash % COLOURS.length]
}

const initials = (name = '') =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('') || '?'

export default function Avatar({ name, size = 'md' }) {
  const sizes = { sm: 'h-7 w-7 text-[10px]', md: 'h-8 w-8 text-[11px]', lg: 'h-10 w-10 text-sm' }
  return (
    <span className={`flex shrink-0 items-center justify-center rounded-full font-semibold ${sizes[size]} ${colourFor(name || '')}`}>
      {initials(name)}
    </span>
  )
}
