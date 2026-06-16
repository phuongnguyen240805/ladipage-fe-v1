import { useAuthStore } from "../stores/auth.store";

export function useFacebookAuth() {
  const uid = useAuthStore((state) => state.facebook.uid);
  const profile = useAuthStore((state) => state.facebook.profile);
  const status = useAuthStore((state) => state.facebook.status);
  const error = useAuthStore((state) => state.facebook.error);
  const lastChecked = useAuthStore((state) => state.facebook.lastChecked);

  const clearFacebookAuth = useAuthStore((state) => state.clearFacebookAuth);

  return {
    uid,
    profile,
    status,
    error,
    lastChecked,
    clearFacebookAuth,
  };
}