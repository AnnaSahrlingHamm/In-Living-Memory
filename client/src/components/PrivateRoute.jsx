import { Navigate, useLocation } from "react-router-dom";
import useMe from "../hooks/useMe";

export default function PrivateRoute({ children }) {
  const { user, loading } = useMe();
  const location = useLocation();

  if (loading) {
    return <div>Loading…</div>;
  }

  if (!user) {
    return (
      <Navigate
        to="/login"
        replace
        state={{
          from: location,
        }}
      />
    );
  }

  return children;
}