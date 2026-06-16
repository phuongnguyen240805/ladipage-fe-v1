"use client";

import React, { useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import { isPublicAuthPath } from "../constants";
import { useTokenRefresh } from "../hooks/useTokenRefresh";
import { authGuard } from "../services/auth-guard";
import { useAuthStore } from "../stores/auth.store";
import { clearSessionCookie, setSessionCookie } from "../utils/session-cookie";

interface AuthProviderProps {
  children: React.ReactNode;
}

function redirectToSignIn(router: ReturnType<typeof useRouter>, pathname: string): void {
  const params = new URLSearchParams({ redirect: pathname });
  router.replace(`/signin?${params.toString()}`);
}

export function AuthProvider({ children }: AuthProviderProps) {
  const router = useRouter();
  const pathname = usePathname();
  const uid = useAuthStore((state) => state.uid);
  const status = useAuthStore((state) => state.status);
  const initializedRef = useRef(false);

  useTokenRefresh();

  useEffect(() => {
    if (initializedRef.current) return;
    initializedRef.current = true;

    const initializeAuth = async () => {
      await useAuthStore.persist.rehydrate();

      const currentPath = window.location.pathname;
      if (isPublicAuthPath(currentPath)) return;

      const store = useAuthStore.getState();
      const hasToken = !!store.profile?.tokenSet?.eaag;

      if (!store.uid || !hasToken) {
        store.clearAuth();
        redirectToSignIn(router, currentPath);
        return;
      }

      const authStatus = await authGuard.checkFacebookAuth();
      if (authStatus !== "ok") {
        useAuthStore.getState().clearAuth();
        redirectToSignIn(router, currentPath);
      }
    };

    void initializeAuth();
  }, [router]);

  useEffect(() => {
    if (isPublicAuthPath(pathname)) return;

    const hasToken = !!useAuthStore.getState().profile?.tokenSet?.eaag;
    if (status === "ok" && uid && hasToken) {
      setSessionCookie(uid);
      return;
    }

    clearSessionCookie();
  }, [status, uid, pathname]);

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key !== "facebook-auth-store") return;

      const rehydrate = async () => {
        await useAuthStore.persist.rehydrate();
        const store = useAuthStore.getState();
        const currentPath = window.location.pathname;

        if (isPublicAuthPath(currentPath)) return;

        const hasToken = !!store.profile?.tokenSet?.eaag;
        if (!store.uid || !hasToken) {
          store.clearAuth();
          redirectToSignIn(router, currentPath);
          return;
        }

        const authStatus = await authGuard.checkFacebookAuth();
        if (authStatus !== "ok") {
          store.clearAuth();
          redirectToSignIn(router, currentPath);
        }
      };

      void rehydrate();
    };

    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [router]);

  return <>{children}</>;
}