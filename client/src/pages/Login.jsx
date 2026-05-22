import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
import "../styles/login.css";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    console.log("[Login] submit fired", { email });

    try {
     
      const loginRes = await api("/auth/login", {
        method: "POST",
        body: { email, password },
      });
      console.log("[Login] /auth/login ok:", loginRes);

     
      const me = await api("/auth/me");
      console.log("[Login] /auth/me:", me);

      if (!me?.user) throw new Error("Server returned no session after login.");

      
      navigate(location.state?.from?.pathname || "/mymemorials");
    } catch (err) {
      console.error("[Login] error:", err);
      setError(err.message || "Inloggningen misslyckades");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <h1>In Living Memory</h1>
      <div className="login-box">
        <form onSubmit={onSubmit} noValidate>
          <label>
            E-post
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              required
            />
          </label>

          <label>
            Lösenord
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              required
            />
          </label>

          {error && <div style={{ color: "crimson", marginTop: 8 }}>{error}</div>}

          <div className="login-actions">
            <button type="submit" className="login-link" disabled={loading}>
              {loading ? "Loggar in…" : "Logga in"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
