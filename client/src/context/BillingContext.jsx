// Keeps the centre's plan status (trial days left, expired, student usage)
// for the whole logged-in app. Used by the banner and the Billing page.
//   const { billing, reload } = useBilling()
// It reloads by itself when any API call answers 402 "plan expired",
// so the banner switches to read-only straight away.
import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import api from '../api/axios'

const BillingContext = createContext({ billing: null, reload: () => {} })

// The event the axios helper sends when the server says 402.
export const BILLING_CHANGED = 'coachdesk:billing-changed'

export function BillingProvider({ children }) {
  const [billing, setBilling] = useState(null)

  const reload = useCallback(() => {
    api
      .get('/billing/status')
      .then((res) => setBilling(res.data))
      .catch(() => {}) // the banner is optional; never break the app over it
  }, [])

  useEffect(() => {
    reload()
    window.addEventListener(BILLING_CHANGED, reload)
    return () => window.removeEventListener(BILLING_CHANGED, reload)
  }, [reload])

  return <BillingContext.Provider value={{ billing, reload }}>{children}</BillingContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export const useBilling = () => useContext(BillingContext)
