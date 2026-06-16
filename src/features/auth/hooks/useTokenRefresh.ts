"use client";

import { useEffect, useRef } from "react";
import { SESSION_REVALIDATION_TTL_MS, TOKEN_EXPIRY_BUFFER_MS } from "../constants";
import { authGuard } from "../services/auth-guard";
import { tokenManager } from "../services/token-manager";
import { useAuthStore } from "../stores/auth.store";

const POLL_INTERVAL_MS = SESSION_REVALIDATION_TTL_MS;

export function useTokenRefresh(): void {
  const uid = useAuthStore((state) => state.uid);
  const status = useAuthStore((state) => state.status);
  const lastChecked = useAuthStore((state) => state.lastChecked);
  const tokenExpiresAt = useAuthStore((state) => state.tokenExpiresAt);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (!uid || status !== "ok") return;

    const runCheck = async () => {
      if (document.hidden) return;

      const needsRefresh =
        tokenManager.shouldRevalidate(lastChecked, SESSION_REVALIDATION_TTL_MS) ||
        tokenManager.isExpired(tokenExpiresAt?.eaag, TOKEN_EXPIRY_BUFFER_MS);

      if (needsRefresh) {
        await authGuard.checkFacebookAuth();
      }
    };

    void runCheck();

    intervalRef.current = setInterval(() => {
      void runCheck();
    }, POLL_INTERVAL_MS);

    const onVisibilityChange = () => {
      if (!document.hidden) {
        void runCheck();
      }
    };

    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [uid, status, lastChecked, tokenExpiresAt]);
}