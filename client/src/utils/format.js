// Helpers to show money and dates the Indian way.

// 1500 -> "₹1,500"
export const formatMoney = (amount) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount || 0)

// "2026-11-27" -> "27 Nov 2026"
export const formatDate = (iso) =>
  iso
    ? new Date(`${iso.slice(0, 10)}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
    : '—'

// "2026-11-27" -> "27 Nov"
export const formatShortDate = (iso) =>
  new Date(`${iso.slice(0, 10)}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })

// "2026-11" -> "November 2026"
export const monthLabel = (month) =>
  new Date(`${month}-01T00:00:00`).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })

// Today on this device as "2026-11-27"
export const todayISO = () => new Date().toLocaleDateString('en-CA')

// This month as "2026-11"
export const currentMonth = () => todayISO().slice(0, 7)

// shiftMonth("2026-11", -1) -> "2026-10"
export function shiftMonth(month, delta) {
  const [y, m] = month.split('-').map(Number)
  const d = new Date(y, m - 1 + delta, 1)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

// A short roll number from the centre's initials and the student's id:
// ("Bright Future Academy", 12) -> "BFA-0012"
export function rollNo(centreName, id) {
  const initials = (centreName || 'CD')
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w[0].toUpperCase())
    .join('')
    .slice(0, 4)
  return `${initials}-${String(id).padStart(4, '0')}`
}

// "RCPT-202611-0042": month + fee id, so every receipt number is unique.
export const receiptNo = (fee) => `RCPT-${fee.month.replace('-', '')}-${String(fee.id).padStart(4, '0')}`

// Reads the error message our API sends back, for showing in the UI.
export const errorMessage = (err) =>
  err?.response?.data?.message || (err?.request ? 'Cannot reach the server. Is it running?' : err?.message) || 'Something went wrong'
