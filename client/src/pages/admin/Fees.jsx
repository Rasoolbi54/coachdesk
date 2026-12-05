// Fees & invoicing for one month: totals with progress bars, Paid / Due /
// Overdue tabs, search, CSV export, print, "Mark paid" and receipts.
import { useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import api from '../../api/axios'
import useFetch from '../../hooks/useFetch'
import { useAuth } from '../../context/AuthContext'
import PayFeeModal from '../../components/PayFeeModal'
import ReceiptModal from '../../components/ReceiptModal'
import Pagination from '../../components/Pagination'
import Avatar from '../../components/Avatar'
import Icon from '../../components/icons'
import { useToast } from '../../components/Toast'
import { Button, Card, EmptyState, ErrorBox, FeeStatus, Loading } from '../../components/ui'
import { downloadCsv } from '../../utils/csv'
import { printElement } from '../../utils/print'
import { currentMonth, errorMessage, formatDate, formatMoney, monthLabel, receiptNo, rollNo, shiftMonth } from '../../utils/format'

const PAGE_SIZE = 10
const DUE_DAY = 10 // fees are due by the 10th (same rule as the server)

export default function Fees() {
  const { user } = useAuth()
  const toast = useToast()
  const [params, setParams] = useSearchParams()
  const [month, setMonth] = useState(params.get('month') || currentMonth())
  const tab = params.get('status') || 'ALL'
  const { data, loading, error, reload } = useFetch(`/fees?month=${month}`)
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [paying, setPaying] = useState(null)
  const [receipt, setReceipt] = useState(null)
  const [generating, setGenerating] = useState(false)
  const tableRef = useRef(null)

  const roll = (id) => rollNo(user.centreName, id)
  const dueDate = `${month}-${String(DUE_DAY).padStart(2, '0')}`

  const setTab = (value) => {
    setParams(value === 'ALL' ? {} : { status: value })
    setPage(1)
  }
  const changeMonth = (delta) => {
    setMonth(shiftMonth(month, delta))
    setPage(1)
  }

  const generate = async () => {
    setGenerating(true)
    try {
      const res = await api.post('/fees/generate', { month })
      toast(res.data.message)
      reload()
    } catch (err) {
      toast(errorMessage(err), 'error')
    } finally {
      setGenerating(false)
    }
  }

  const fees = useMemo(() => data?.fees ?? [], [data])
  const s = data?.summary

  // Tab + search
  const q = search.trim().toLowerCase()
  const filtered = fees.filter(
    (f) =>
      (tab === 'ALL' || f.displayStatus === tab) &&
      (!q || f.student.name.toLowerCase().includes(q) || roll(f.student.id).toLowerCase().includes(q) || f.student.phone?.includes(q)),
  )
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const current = Math.min(page, pages)
  const shown = filtered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE)

  const exportCsv = () =>
    downloadCsv(`fees-${month}.csv`, [
      ['Roll no', 'Student', 'Batch', 'Month', 'Amount', 'Status', 'Due date', 'Paid on', 'Mode', 'Receipt no'],
      ...filtered.map((f) => [
        roll(f.student.id),
        f.student.name,
        f.student.batch.name,
        f.month,
        f.amount,
        f.displayStatus,
        dueDate,
        f.paidOn?.slice(0, 10),
        f.mode,
        f.status === 'PAID' ? receiptNo(f) : '',
      ]),
    ])

  const billed = s ? s.collected + s.pending : 0
  const collectedPct = billed ? Math.round((s.collected / billed) * 1000) / 10 : 0
  const pendingPct = billed ? Math.round((s.pending / billed) * 1000) / 10 : 0

  return (
    <>
      {/* Title row */}
      <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-wider text-neutral-400">
            Billing <span className="mx-1">/</span> <span className="text-neutral-600">Ledger</span>
          </p>
          <h1 className="mt-1.5 text-2xl font-semibold tracking-tight text-neutral-900">Fees & invoicing</h1>
          <p className="mt-1 text-sm text-neutral-500">Tuition fee tracking, payments and receipts</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex h-9 items-center rounded-md border border-neutral-300 bg-white">
            <button onClick={() => changeMonth(-1)} className="h-full px-2.5 text-neutral-500 hover:text-neutral-900" aria-label="Previous month">
              <Icon name="chevronLeft" size={14} />
            </button>
            <span className="inline-flex min-w-44 items-center justify-center gap-2 text-[13px] font-medium text-neutral-900">
              <Icon name="calendar" size={14} className="text-neutral-500" />
              {monthLabel(month)}
              {month === currentMonth() && <span className="font-normal text-neutral-500">(current)</span>}
            </span>
            <button onClick={() => changeMonth(1)} className="h-full px-2.5 text-neutral-500 hover:text-neutral-900" aria-label="Next month">
              <Icon name="chevronRight" size={14} />
            </button>
          </div>
          <Button variant="secondary" onClick={generate} loading={generating} title="Creates this month's fee for every active student">
            <Icon name="plus" size={14} /> Create fees
          </Button>
        </div>
      </div>

      <ErrorBox>{error}</ErrorBox>

      {/* Totals */}
      {s && (
        <div className="grid gap-3 md:grid-cols-3">
          <BigStat
            label="Total billed"
            icon="file"
            value={formatMoney(billed)}
            note={`${s.counts.total} fee records for ${monthLabel(month)}`}
            bar={billed ? 100 : 0}
            barColor="bg-brand-600"
          />
          <BigStat
            label="Collected to date"
            dot="bg-emerald-600"
            icon="checkCircle"
            iconColor="text-emerald-600"
            value={formatMoney(s.collected)}
            extra={billed ? <span className="text-emerald-700">{collectedPct}%</span> : null}
            note={`${s.counts.paid} payments received`}
            bar={collectedPct}
            barColor="bg-emerald-600"
          />
          <BigStat
            label="Pending balance"
            dot="bg-amber-500"
            icon="clock"
            iconColor="text-amber-600"
            value={formatMoney(s.pending)}
            extra={s.counts.due + s.counts.overdue > 0 ? <span className="text-amber-700">{s.counts.due + s.counts.overdue} remaining</span> : null}
            note={`${s.counts.due} due · ${s.counts.overdue} overdue (after the ${DUE_DAY}th)`}
            bar={pendingPct}
            barColor="bg-amber-500"
          />
        </div>
      )}

      {/* Ledger */}
      <Card className="mt-5">
        <div className="flex flex-col gap-3 border-b border-neutral-200 p-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex gap-1 overflow-x-auto rounded-md bg-neutral-100 p-0.5">
            {[
              { value: 'ALL', label: 'All', count: s?.counts.total },
              { value: 'PAID', label: 'Paid', count: s?.counts.paid },
              { value: 'DUE', label: 'Due', count: s?.counts.due },
              { value: 'OVERDUE', label: 'Overdue', count: s?.counts.overdue, red: true },
            ].map((t) => (
              <button
                key={t.value}
                onClick={() => setTab(t.value)}
                className={`whitespace-nowrap rounded px-3 py-1.5 text-[13px] transition-colors ${
                  tab === t.value ? 'bg-white font-medium text-neutral-900 shadow-sm ring-1 ring-neutral-200' : 'text-neutral-600 hover:text-neutral-900'
                }`}
              >
                {t.label}
                {t.count !== undefined && <span className={`ml-1 ${t.red && t.count ? 'text-red-600' : 'text-neutral-400'}`}>({t.count})</span>}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label className="relative basis-full lg:basis-auto">
              <Icon name="search" size={14} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-neutral-400" />
              <input
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value)
                  setPage(1)
                }}
                placeholder="Search student name or roll #…"
                className="h-9 w-full rounded-md border border-neutral-200 bg-neutral-50 pl-8 pr-3 text-[13px] placeholder:text-neutral-400 focus:border-brand-600 focus:bg-white focus:outline-none focus:ring-1 focus:ring-brand-600 lg:w-64"
              />
            </label>
            <Button variant="secondary" onClick={exportCsv} disabled={!filtered.length}>
              <Icon name="download" size={14} /> Export CSV
            </Button>
            <Button variant="secondary" onClick={() => printElement(tableRef.current)} disabled={!filtered.length}>
              <Icon name="printer" size={14} /> Print
            </Button>
          </div>
        </div>

        {loading ? (
          <Loading />
        ) : fees.length === 0 ? (
          <EmptyState
            title={`No fees for ${monthLabel(month)} yet`}
            text="Create this month's fees: one record per active student, using their batch's monthly fee."
            action={<Button onClick={generate} loading={generating}>Create fees</Button>}
          />
        ) : filtered.length === 0 ? (
          <EmptyState title="Nothing here" text={q ? 'No student matches your search.' : 'No fees with this status.'} />
        ) : (
          <>
            <div ref={tableRef} className="overflow-x-auto">
              {/* Title that only appears on paper */}
              <p className="hidden px-4 pt-4 text-sm font-semibold print:block">
                {user.centreName} · Fees for {monthLabel(month)} {tab !== 'ALL' && `(${tab.toLowerCase()})`}
              </p>
              <table className="w-full text-left text-[13px]">
                <thead>
                  <tr className="border-b border-neutral-200 bg-neutral-50 text-[11px] uppercase tracking-wider text-neutral-500">
                    <th className="whitespace-nowrap px-4 py-2.5 font-medium">Student<span className="hidden sm:inline"> & roll no</span></th>
                    <th className="hidden px-4 py-2.5 font-medium md:table-cell">Batch</th>
                    <th className="whitespace-nowrap px-4 py-2.5 text-right font-medium">Fee<span className="hidden sm:inline"> amount</span></th>
                    <th className="hidden px-4 py-2.5 font-medium sm:table-cell">Due date</th>
                    <th className="hidden px-4 py-2.5 font-medium sm:table-cell">Status</th>
                    <th className="hidden px-4 py-2.5 font-medium lg:table-cell">Payment</th>
                    <th className="no-print px-4 py-2.5 text-right font-medium">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {shown.map((f) => (
                    <tr key={f.id} className="border-b border-neutral-100 last:border-0 hover:bg-neutral-50">
                      <td className="min-w-[170px] px-4 py-3">
                        <div className="flex items-center gap-3">
                          <span className="hidden sm:block"><Avatar name={f.student.name} /></span>
                          <div className="min-w-0">
                        <Link to={`/app/students/${f.student.id}`} className="font-semibold text-neutral-900 hover:underline">
                          {f.student.name}
                        </Link>
                        <p className="whitespace-nowrap text-[11px] text-neutral-500">#{roll(f.student.id)}</p>
                      </div>
                        </div>
                      </td>
                      <td className="hidden px-4 py-3 text-neutral-700 md:table-cell">{f.student.batch.name}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-right font-semibold text-neutral-900">
                        {formatMoney(f.amount)}
                        <span className="block font-normal sm:hidden [&_*]:text-[11px]"><FeeStatus status={f.displayStatus} /></span>
                      </td>
                      <td className={`hidden whitespace-nowrap px-4 py-3 sm:table-cell ${f.displayStatus === 'OVERDUE' ? 'text-red-600' : 'text-neutral-600'}`}>
                        {formatDate(dueDate)}
                      </td>
                      <td className="hidden whitespace-nowrap px-4 py-3 sm:table-cell">
                        <span className="[&_*]:text-[13px]"><FeeStatus status={f.displayStatus} /></span>
                      </td>
                      <td className="hidden whitespace-nowrap px-4 py-3 lg:table-cell">
                        {f.status === 'PAID' ? (
                          <span className="inline-flex items-center gap-1.5 text-neutral-700">
                            <Icon name={f.mode === 'UPI' ? 'smartphone' : 'cash'} size={14} className="text-neutral-400" />
                            {f.mode === 'UPI' ? 'UPI' : 'Cash'} · {formatDate(f.paidOn)}
                          </span>
                        ) : (
                          <span className="text-neutral-400">— (pending)</span>
                        )}
                      </td>
                      <td className="no-print whitespace-nowrap px-4 py-3 text-right">
                        {f.status === 'PAID' ? (
                          <button onClick={() => setReceipt(f)} className="text-[13px] font-medium text-neutral-900 hover:underline">
                            <span className="hidden sm:inline">View receipt</span>
                            <span className="sm:hidden">Receipt</span>
                          </button>
                        ) : (
                          <button
                            onClick={() => setPaying(f)}
                            className="rounded-md bg-brand-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-brand-700"
                          >
                            Mark paid
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination page={current} pageSize={PAGE_SIZE} total={filtered.length} onChange={setPage} noun="records" />
          </>
        )}
      </Card>

      {paying && (
        <PayFeeModal
          fee={paying}
          onClose={() => setPaying(null)}
          onPaid={() => {
            setPaying(null)
            reload()
          }}
        />
      )}
      {receipt && (
        <ReceiptModal
          fee={receipt}
          onClose={() => setReceipt(null)}
          onChanged={() => {
            setReceipt(null)
            reload()
          }}
        />
      )}
    </>
  )
}

// A big total with an icon and a progress bar underneath.
function BigStat({ label, dot, icon, iconColor = 'text-neutral-500', value, extra, note, bar, barColor }) {
  return (
    <Card className="p-4">
      <div className="flex items-center justify-between">
        <p className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-neutral-500">
          {dot && <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />}
          {label}
        </p>
        <Icon name={icon} size={16} className={iconColor} />
      </div>
      <p className="mt-3 flex items-baseline gap-2">
        <span className="text-[28px] font-semibold leading-none tracking-tight text-neutral-900">{value}</span>
        {extra && <span className="text-xs font-medium">{extra}</span>}
      </p>
      <p className="mt-2 text-xs text-neutral-500">{note}</p>
      <div className="mt-3 h-1 rounded-full bg-neutral-100">
        <div className={`h-1 rounded-full ${barColor}`} style={{ width: `${Math.min(100, bar)}%` }} />
      </div>
    </Card>
  )
}
