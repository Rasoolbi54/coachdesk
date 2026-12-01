// A month calendar with a small dot for each day: green = present, red = absent.
// records: [{ date: "2026-11-27", status: "PRESENT" }, ...]
import { useState } from 'react'
import { currentMonth, monthLabel, shiftMonth } from '../utils/format'

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

export default function AttendanceCalendar({ records }) {
  const [month, setMonth] = useState(currentMonth())
  const byDate = Object.fromEntries(records.map((r) => [r.date, r.status]))

  const [y, m] = month.split('-').map(Number)
  const daysInMonth = new Date(y, m, 0).getDate()
  const firstWeekday = (new Date(y, m - 1, 1).getDay() + 6) % 7 // Monday = 0

  const days = Array.from({ length: daysInMonth }, (_, i) => {
    const date = `${month}-${String(i + 1).padStart(2, '0')}`
    return { day: i + 1, status: byDate[date] }
  })
  const present = days.filter((d) => d.status === 'PRESENT').length
  const marked = days.filter((d) => d.status).length

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <button onClick={() => setMonth(shiftMonth(month, -1))} className="rounded px-2 py-1 text-neutral-500 hover:bg-neutral-100" aria-label="Previous month">
          ‹
        </button>
        <div className="text-center">
          <p className="text-sm font-medium text-neutral-900">{monthLabel(month)}</p>
          <p className="text-xs text-neutral-500">{marked ? `${present} of ${marked} days present` : 'No attendance this month'}</p>
        </div>
        <button
          onClick={() => setMonth(shiftMonth(month, 1))}
          disabled={month >= currentMonth()}
          className="rounded px-2 py-1 text-neutral-500 hover:bg-neutral-100 disabled:opacity-30"
          aria-label="Next month"
        >
          ›
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center">
        {WEEKDAYS.map((d) => (
          <div key={d} className="pb-1 text-[11px] text-neutral-400">
            {d}
          </div>
        ))}
        {Array.from({ length: firstWeekday }, (_, i) => (
          <div key={`blank-${i}`} />
        ))}
        {days.map((d) => (
          <div key={d.day} className="flex h-9 flex-col items-center justify-center rounded-md text-xs text-neutral-700">
            {d.day}
            <span
              className={`mt-0.5 h-1.5 w-1.5 rounded-full ${
                d.status === 'PRESENT' ? 'bg-emerald-600' : d.status === 'ABSENT' ? 'bg-red-500' : 'bg-transparent'
              }`}
            />
          </div>
        ))}
      </div>

      <div className="mt-3 flex justify-center gap-4 text-xs text-neutral-500">
        <span className="flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />Present</span>
        <span className="flex items-center gap-1.5"><span className="h-1.5 w-1.5 rounded-full bg-red-500" />Absent</span>
      </div>
    </div>
  )
}
