// src/api.js
const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3000/api'

// Basfunktion
export async function api(path, options = {}) {
  // se till att path börjar med /api
  const url = path.startsWith('http')
    ? path
    : API_BASE + (path.startsWith('/') ? path : `/${path}`)

  const isFormData = options.body instanceof FormData

  const headers = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(options.headers || {})
  }

  const body =
    !isFormData && options.body && typeof options.body !== 'string'
      ? JSON.stringify(options.body)
      : options.body

  const res = await fetch(url, {
    credentials: 'include', // viktigt för session-cookies
    ...options,
    headers,
    body
  })

  if (!res.ok) {
    let msg = `${res.status} ${res.statusText}`
    try {
      const err = await res.json()
      if (err?.error) msg = err.error
    } catch {
      try { msg = await res.text() } catch {}
    }
    const error = new Error(msg)
    error.status = res.status
    throw error
  }

  // svar utan body? returnera null
  const text = await res.text()
  return text ? JSON.parse(text) : null
}

// Hjälpare för JSON-requests
export const post = (path, body) =>
  api(path, { method: 'POST', body })

export const put = (path, body) =>
  api(path, { method: 'PUT', body })

export const del = (path) =>
  api(path, { method: 'DELETE' })

// Hjälpare för FormData (bilder mm)
export const upload = (path, formData) =>
  api(path, { method: 'POST', body: formData })
