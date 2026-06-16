import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { AuthContext, FacebookUserProfile, FacebookTokenSet, CheckpointState, TokenExpiryMap } from "../types";
import { tokenValidationService } from "../services/token-validation.service";
import { clearSessionCookie } from "../utils/session-cookie";

interface AuthState extends AuthContext {
  setAuthContext: (context: Partial<AuthContext>) => void;
  updateTokens: (tokens: Partial<FacebookTokenSet>) => void;
  setTokenExpiry: (tokenType: keyof FacebookTokenSet, expiresAt?: number) => void;
  setStatus: (status: CheckpointState) => void;
  setProfile: (profile: FacebookUserProfile | null) => void;
  clearAuth: () => void;
}

const initialContext: AuthContext = {
  uid: null,
  profile: null,
  status: "not_login",
  error: undefined,
  lastChecked: undefined,
  tokenExpiresAt: undefined,
};

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      ...initialContext,

      setAuthContext: (context) =>
        set((state) => ({
          ...state,
          ...context,
        })),

      updateTokens: (tokens) =>
        set((state) => {
          const currentProfile = state.profile || { uid: state.uid || "", name: "Facebook User" };
          const currentTokens = currentProfile.tokenSet || {};
          const newTokenSet: FacebookTokenSet = {
            ...currentTokens,
            ...tokens,
          };
          return {
            profile: {
              ...currentProfile,
              tokenSet: newTokenSet,
            },
          };
        }),

      setTokenExpiry: (tokenType, expiresAt) =>
        set((state) => {
          const nextExpiry: TokenExpiryMap = { ...state.tokenExpiresAt };
          if (expiresAt) {
            nextExpiry[tokenType] = expiresAt;
          } else {
            delete nextExpiry[tokenType];
          }
          return { tokenExpiresAt: nextExpiry };
        }),

      setStatus: (status) => set({ status }),

      setProfile: (profile) => set({ profile, uid: profile ? profile.uid : null }),

      clearAuth: () => {
        clearSessionCookie();
        tokenValidationService.clearCache();
        set(initialContext);
      },
    }),
    {
      name: "facebook-auth-store", // Name of the key in storage
      storage: createJSONStorage(() => localStorage), // Store in localStorage
    }
  )
);
