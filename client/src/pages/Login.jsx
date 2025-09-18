// src/pages/Login.jsx
import React, { useState, useEffect } from "react"
import { useNavigate } from "react-router-dom"
import { api } from "../api"
import "../styles/login.css"


export default function Login() {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)
  const nav = useNavigate()

  // om redan inloggad, hoppa vidare
  useEffect(() => {
    api("/auth/me")
      .then(({ user }) => {
        if (user) nav("/admin/memorials")
      })
      .catch(() => {})
  }, [nav])

  const onSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError("")
    try {
      await api("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      })
      nav("/admin/memorials") // eller /my-memorials
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

 return (
  <div className="login-page">
    <h1>In Living Memory</h1><br/>
    <div className="login-box">
        <h1>Logga in</h1>
        <form onSubmit={onSubmit}>
          <label>
            E-post
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </label>
          <label>
            Lösenord
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </label>
          {error && <div style={{ color: 'crimson' }}>{error}</div>}
          <button type="submit" disabled={loading}>
            {loading ? 'Loggar in…' : 'Logga in'}
          </button>
        </form>
      </div>
    </div>
  )
}