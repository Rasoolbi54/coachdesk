// Prints only one part of the page (a receipt, a table) instead of the
// whole screen with the sidebar and buttons.
//   printElement(ref.current)
// It marks the element with "print-area"; index.css hides everything else
// while printing.
export function printElement(element) {
  if (!element) return
  element.classList.add('print-area')
  document.body.classList.add('printing-area')
  const cleanUp = () => {
    element.classList.remove('print-area')
    document.body.classList.remove('printing-area')
    window.removeEventListener('afterprint', cleanUp)
  }
  window.addEventListener('afterprint', cleanUp)
  window.print()
}
