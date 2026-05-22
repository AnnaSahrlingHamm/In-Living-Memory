import { useEffect, useState } from "react";
import api from "../services/api";

export default function useMe() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const controller = new AbortController();

    async function fetchUser() {
      try {
        const res = await api("/auth/me", {
          signal: controller.signal,
        });

        setUser(res?.user ?? null);
      } catch (err) {
        if (err.name !== "AbortError") {
          setUser(null);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    fetchUser();

    return () => {
      controller.abort();
    };
  }, []);

  return { user, loading };
}