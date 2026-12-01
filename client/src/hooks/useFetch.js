// Loads data from our API and tracks loading / error for you.
//   const { data, loading, error, reload } = useFetch('/batches')
// Pass null as the url to wait (e.g. until a batch is chosen).
import { useCallback, useEffect, useState } from 'react'
import api from '../api/axios'
import { errorMessage } from '../utils/format'

export default function useFetch(url) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(Boolean(url))
  const [error, setError] = useState(null)
  const [version, setVersion] = useState(0) // bump it to load again

  useEffect(() => {
    if (!url) {
      setData(null)
      setLoading(false)
      return
    }
    let ignore = false // stops an old, slow request from overwriting a newer one
    setLoading(true)
    setError(null)
    api
      .get(url)
      .then((res) => !ignore && setData(res.data))
      .catch((err) => !ignore && setError(errorMessage(err)))
      .finally(() => !ignore && setLoading(false))
    return () => {
      ignore = true
    }
  }, [url, version])

  const reload = useCallback(() => setVersion((v) => v + 1), [])

  return { data, loading, error, reload, setData }
}
