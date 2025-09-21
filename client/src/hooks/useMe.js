// src/hooks/useMe.jsx
import { useEffect, useState } from 'react'
import { api } from '../api'

export function useMe() {
  const [me, setMe] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const data = await api('/me') // svarar { user: ... } eller { user: null }
        if (!cancelled) setMe(data?.user ?? null)
      } catch (e) {
        if (!cancelled) setError(e)
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()
    return () => { cancelled = true }
  }, [])

  return { me, loading, error }
}
