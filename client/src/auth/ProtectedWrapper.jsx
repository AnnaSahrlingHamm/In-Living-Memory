import React, { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { api } from "../api";

export function Protected({ children }) {
  const [state, setState] = useState({ loading: true, user: null });

  useEffect(()=> {
    api("/auth/me").then(setState).catch(()=>setState({ loading:false, user:null }));
  }, []);

  if (state.loading) return <div className="container">Laddar…</div>;
  if (!state.user) return <Navigate to="/login" replace />;
  return children;
}
