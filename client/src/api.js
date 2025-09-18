// src/api.js
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api'

// Basfunktion
export async function api(path, options = {}) {
  const res = await fetch(API_URL + path, {
    credentials: 'include', // skickar cookies/session
    headers: {
      // sätt Content-Type: application/json som standard
      ...(options.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
      ...(options.headers || {}),
    },
    ...options,
  })

  if (!res.ok) {
    // försök plocka felmeddelande från JSON eller text
    let msg = `API error: ${res.status}`
    try {
      const err = await res.json()
      if (err?.error) msg = err.error
    } catch {
      try {
        msg = await res.text()
      } catch {}
    }
    throw new Error(msg)
  }

  // returnera JSON om möjligt
  try {
    return await res.json()
  } catch {
    return null
  }
}

// Hjälpare för JSON POST/PUT/DELETE
export const post = (path, body) =>
  api(path, { method: 'POST', body: JSON.stringify(body) })

export const put = (path, body) =>
  api(path, { method: 'PUT', body: JSON.stringify(body) })

export const del = (path) =>
  api(path, { method: 'DELETE' })

// Hjälpare för FormData-upload (t.ex. bilder)
export const upload = (path, formData) =>
  api(path, { method: 'POST', body: formData })
