import { useEffect, useState } from "react";
import api from "../services/api";

export default function useMe() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const res = await api("/auth/me");
        if (!alive) return;
        setUser(res?.user ?? null);
      } catch (e) {
        if (!alive) return;
        setUser(null);
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => { alive = false; };
  }, []);

  return { user, loading };
}
