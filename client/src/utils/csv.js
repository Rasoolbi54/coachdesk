// Makes a .csv file (opens in Excel / Google Sheets) and downloads it.
//   downloadCsv('students.csv', [['Name', 'Phone'], ['Aarav', '98000']])

// An invisible marker at the start of the file that tells Excel the file is
// UTF-8, so ₹ and Hindi names show correctly.
const UTF8_MARKER = String.fromCharCode(0xfeff)

export function downloadCsv(filename, rows) {
  // Put quotes around every cell and double any quotes inside it,
  // so commas and quotes in names don't break the columns.
  const escape = (cell) => `"${String(cell ?? '').replace(/"/g, '""')}"`
  const text = rows.map((row) => row.map(escape).join(',')).join('\r\n')

  const blob = new Blob([UTF8_MARKER + text], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}
