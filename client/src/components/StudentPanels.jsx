// Pieces shown on both the admin's student page and the parent's page,
// so both always look the same.
import { ScoreTrendChart } from './charts'
import { EmptyState, FeeStatus, Section, Table, Td, Th } from './ui'
import { formatDate, formatMoney, monthLabel } from '../utils/format'

// Score trend chart + weak topics + list of test results.
export function TestAnalytics({ analytics }) {
  const { trend, topics, weakTopics } = analytics

  if (trend.length === 0) {
    return (
      <Section title="Test results">
        <EmptyState title="No test results yet" text="Marks will show here after the first test." />
      </Section>
    )
  }

  return (
    <div className="space-y-6">
      <Section title="Score trend">
        <div className="px-3 py-4">
          <ScoreTrendChart data={trend} />
        </div>
      </Section>

      <Section title="Topics">
        <div className="space-y-3 p-5">
          {weakTopics.length > 0 && (
            <p className="text-sm text-neutral-600">
              Needs practice: <span className="font-medium text-neutral-900">{weakTopics.map((t) => t.topic).join(', ')}</span>
            </p>
          )}
          {topics.map((t) => (
            <div key={t.topic}>
              <div className="mb-1 flex justify-between text-sm">
                <span className="text-neutral-700">{t.topic}</span>
                <span className="text-neutral-500">{t.average}%</span>
              </div>
              <div className="h-1.5 rounded-full bg-neutral-100">
                <div
                  className={`h-1.5 rounded-full ${t.average < 60 ? 'bg-red-400' : 'bg-neutral-800'}`}
                  style={{ width: `${Math.min(100, t.average)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </Section>

      <Section title="Recent tests">
        <Table>
          <thead>
            <tr>
              <Th>Test</Th>
              <Th className="hidden sm:table-cell">Date</Th>
              <Th className="text-right">Score</Th>
            </tr>
          </thead>
          <tbody>
            {[...trend].reverse().map((t) => (
              <tr key={t.testId}>
                <Td>
                  <p className="font-medium text-neutral-900">{t.name}</p>
                  <p className="text-xs text-neutral-500">{t.topic}</p>
                </Td>
                <Td className="hidden sm:table-cell">{formatDate(t.date)}</Td>
                <Td className="text-right">
                  <span className="font-medium text-neutral-900">{t.score}/{t.maxMarks}</span>
                  <p className="text-xs text-neutral-500">{t.percent}%</p>
                </Td>
              </tr>
            ))}
          </tbody>
        </Table>
      </Section>
    </div>
  )
}

// Month-by-month fee list.
export function FeesTable({ fees }) {
  if (fees.length === 0) return <EmptyState title="No fee records yet" />
  return (
    <Table>
      <thead>
        <tr>
          <Th>Month</Th>
          <Th>Amount</Th>
          <Th>Status</Th>
          <Th className="hidden sm:table-cell">Paid on</Th>
        </tr>
      </thead>
      <tbody>
        {fees.map((f) => (
          <tr key={f.id}>
            <Td className="text-neutral-900">{monthLabel(f.month)}</Td>
            <Td>{formatMoney(f.amount)}</Td>
            <Td><FeeStatus status={f.status === 'PAID' ? 'PAID' : f.overdue ? 'OVERDUE' : 'DUE'} /></Td>
            <Td className="hidden sm:table-cell">{f.paidOn ? `${formatDate(f.paidOn)} · ${f.mode === 'UPI' ? 'UPI' : 'Cash'}` : '—'}</Td>
          </tr>
        ))}
      </tbody>
    </Table>
  )
}
