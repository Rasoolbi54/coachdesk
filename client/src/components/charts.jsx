// The charts in the app, drawn with Recharts in calm greys.
import { Area, AreaChart, CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { formatShortDate } from '../utils/format'

const axis = { fontSize: 11, fill: '#737373' } // neutral-500
const tooltipStyle = { borderRadius: 6, border: '1px solid #e5e5e5', fontSize: 12, boxShadow: 'none', padding: '6px 10px' }

// Dashboard: attendance % per day. Days with nothing marked (Sundays,
// holidays) are skipped so the line doesn't drop to zero.
export function AttendanceTrendChart({ data, average }) {
  const rows = data.map((d) => ({ ...d, label: formatShortDate(d.date) }))
  const values = rows.filter((r) => r.percent !== null).map((r) => r.percent)
  const min = values.length ? Math.max(0, Math.floor((Math.min(...values) - 5) / 5) * 5) : 0
  const last = rows.findLast((r) => r.percent !== null)

  return (
    <ResponsiveContainer width="100%" height={230}>
      <AreaChart data={rows} margin={{ top: 10, right: 12, left: 4, bottom: 0 }}>
        <CartesianGrid vertical={false} stroke="#f0f0f0" />
        <XAxis dataKey="label" tick={axis} tickLine={false} axisLine={false} interval={6} />
        <YAxis domain={[min, 100]} tick={axis} tickLine={false} axisLine={false} tickFormatter={(v) => `${v}%`} width={40} />
        {average !== null && (
          <ReferenceLine y={average} stroke="#a3a3a3" strokeDasharray="3 3" label={{ value: 'avg', position: 'insideTopLeft', fontSize: 10, fill: '#a3a3a3' }} />
        )}
        <Tooltip contentStyle={tooltipStyle} formatter={(v) => [`${v}%`, 'Attendance']} />
        <Area
          type="monotone"
          fill="#2553eb"
          fillOpacity={0.1}
          dataKey="percent"
          connectNulls
          isAnimationActive={false}
          stroke="#2553eb"
          strokeWidth={1.75}
          dot={(p) => (p.payload.date === last?.date ? <circle key="last" cx={p.cx} cy={p.cy} r={3.5} fill="#2553eb" /> : <g key={p.index} />)}
          activeDot={{ r: 4, fill: '#2553eb' }}
        />
      </AreaChart>
    </ResponsiveContainer>
  )
}

// Student / parent view: score % in each test, oldest first.
export function ScoreTrendChart({ data }) {
  const rows = data.map((t) => ({ ...t, label: formatShortDate(t.date) }))
  return (
    <ResponsiveContainer width="100%" height={220}>
      <LineChart data={rows} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
        <CartesianGrid vertical={false} stroke="#f0f0f0" />
        <XAxis dataKey="label" tick={axis} tickLine={false} axisLine={false} />
        <YAxis domain={[0, 100]} tick={axis} tickLine={false} axisLine={false} tickFormatter={(v) => `${v}%`} />
        <Tooltip
          contentStyle={tooltipStyle}
          formatter={(v) => [`${v}%`, 'Score']}
          labelFormatter={(_, p) => (p?.[0] ? `${p[0].payload.name}` : '')}
        />
        <Line type="monotone" isAnimationActive={false} dataKey="percent" stroke="#2553eb" strokeWidth={2} dot={{ r: 3, fill: '#2553eb' }} />
      </LineChart>
    </ResponsiveContainer>
  )
}
