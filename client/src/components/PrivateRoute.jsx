import React from "react";
import { Navigate } from "react-router-dom";
import useMe from "../hooks/useMe"; 

export default function PrivateRoute({ children }) {
  const { user, loading } = useMe();

  if (loading) return null; 

  if (!user) return <Navigate to="/login" replace />;

  return children;
}
