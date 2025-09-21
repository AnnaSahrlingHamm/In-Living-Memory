// src/components/RequireAuth.jsx
import { Navigate } from 'react-router-dom';
import { useMe } from '../hooks/useMe';

export default function RequireAuth({ children }) {
  const { me, loading } = useMe();
  if (loading) return null; // eller en spinner
  if (!me) return <Navigate to="/login" replace />;
  return children;
}
