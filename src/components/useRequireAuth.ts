"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/**
 * Client-side auth guard: redirects to /login when the session is missing
 * or expired (the /api/auth/me endpoint returns 401 in that case).
 * Call it at the top of every protected page component.
 */
export function useRequireAuth() {
  const router = useRouter();

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/auth/me");
        if (!cancelled && res.status === 401) {
          router.replace("/login");
        }
      } catch {
        // network issue — leave the page as-is
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [router]);
}
