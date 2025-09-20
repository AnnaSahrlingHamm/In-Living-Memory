import { useEffect, useState } from 'react'
import { api } from '../api'   // din helper (bas: /api)

export function useMe() {
  const [me, setMe] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    let cancelled = false
    async function run() {
      try {
        const data = await api('/me')     // GET /api/me
        if (!cancelled) setMe(data)
      } catch (e) {
        // 401 betyder utloggad – inte ett “rött fel”
        if (!cancelled) setError(e)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    run()
    return () => { cancelled = true }
  }, [])

  return { me, loading, error }
}
