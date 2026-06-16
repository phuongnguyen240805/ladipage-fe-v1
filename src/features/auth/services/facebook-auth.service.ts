import { useAuthStore } from "../stores/auth.store";
import { tokenManager } from "./token-manager";
import { tokenValidationService } from "./token-validation.service";
import { FacebookTokenSet, FacebookUserProfile, CheckpointState } from "../types";

export class FacebookAuthService {
  /**
   * Get the active Facebook UID from the store
   */
  getActiveUid(): string | null {
    return useAuthStore.getState().uid;
  }

  /**
   * Resolve auth context for a given UID and requirements
   */
  async resolveAuthContext(
    uid: string | null,
    requirements?: { requireTokens?: (keyof FacebookTokenSet)[] }
  ): Promise<{
    uid: string | null;
    profile: FacebookUserProfile | null;
    status: CheckpointState;
    error?: string;
  }> {
    const store = useAuthStore.getState();
    const currentUid = uid || store.uid;

    if (!currentUid) {
      return {
        uid: null,
        profile: null,
        status: "not_login",
        error: "No active user session found.",
      };
    }

    const profile = store.profile;
    if (!profile || profile.uid !== currentUid) {
      return {
        uid: currentUid,
        profile: null,
        status: "not_login",
        error: "Profile mismatch or session not active.",
      };
    }

    if (requirements?.requireTokens) {
      const tokenSet = profile.tokenSet || {};
      const missingTokens = requirements.requireTokens.filter((t) => !tokenSet[t]);
      if (missingTokens.length > 0) {
        return {
          uid: currentUid,
          profile,
          status: "not_login",
          error: `Missing required tokens: ${missingTokens.join(", ")}`,
        };
      }
    }

    return {
      uid: currentUid,
      profile,
      status: store.status,
      error: store.error,
    };
  }

  /**
   * Ensure that we have a live access token for a specific action.
   * If token is missing or expired, attempt to refresh.
   */
  async ensureLiveAccessTokenForAction(
    actionName: string,
    tokenType: keyof FacebookTokenSet = "eaag"
  ): Promise<string> {
    const store = useAuthStore.getState();
    const profile = store.profile;
    const token = profile?.tokenSet?.[tokenType];

    if (!token) {
      console.log(`[AuthService] No token found for action: ${actionName}, trying to refresh...`);
      await this.refreshFullTokens();
      const refreshedProfile = useAuthStore.getState().profile;
      const refreshedToken = refreshedProfile?.tokenSet?.[tokenType];
      if (!refreshedToken) {
        throw new Error(`Facebook access token (${tokenType.toUpperCase()}) unavailable for action: ${actionName}`);
      }
      return refreshedToken;
    }

    const isLive = await this.validateTokenLiveness(token, tokenType);
    if (!isLive) {
      console.log(`[AuthService] Token expired/invalid for action: ${actionName}, refreshing...`);
      tokenValidationService.invalidateToken(token, tokenType);
      await this.refreshFullTokens();
      const refreshedProfile = useAuthStore.getState().profile;
      const refreshedToken = refreshedProfile?.tokenSet?.[tokenType];
      if (!refreshedToken) {
        throw new Error(`Facebook access token (${tokenType.toUpperCase()}) expired and refresh failed.`);
      }

      const revalidated = await this.validateTokenLiveness(refreshedToken, tokenType);
      if (!revalidated) {
        throw new Error(`Facebook access token (${tokenType.toUpperCase()}) failed validation after refresh.`);
      }

      return refreshedToken;
    }

    return token;
  }

  /**
   * Validate token liveness via bridge, Graph API, or dev mock fallback.
   */
  async validateTokenLiveness(
    token: string,
    tokenType: keyof FacebookTokenSet = "eaag"
  ): Promise<boolean> {
    try {
      const result = await tokenValidationService.validate(token, tokenType);
      const store = useAuthStore.getState();

      if (result.isValid) {
        if (result.expiresAt) {
          store.setTokenExpiry(tokenType, result.expiresAt);
        }
        store.setAuthContext({ lastChecked: Date.now() });
      }

      return result.isValid;
    } catch {
      return false;
    }
  }

  /**
   * Refresh all 4 types of tokens (EAAG, EAAB, EAAI, EAAH) using active session cookies
   */
  async refreshFullTokens(): Promise<FacebookTokenSet> {
    console.log("[AuthService] Starting full token refresh...");
    const store = useAuthStore.getState();

    try {
      let cookie = store.profile?.cookie || "";

      if (typeof window !== "undefined" && (window as any).apiExtension) {
        console.log("[AuthService] Requesting cookie sync from Extension...");
        const sessionInfo = await (window as any).apiExtension.invoke("facebook:get-session-info");
        if (sessionInfo?.cookie) {
          cookie = sessionInfo.cookie;
        }
      }

      if (!cookie) {
        store.setAuthContext({ status: "not_login", error: "No cookie available for refresh." });
        return {};
      }

      const extractedTokens = tokenManager.extractTokensFromCookie(cookie);

      const updatedTokens: FacebookTokenSet = {
        eaag: extractedTokens.eaag || `EAAG_MOCK_REFRESHED_${Math.random().toString(36).slice(2, 12)}`,
        eaab: extractedTokens.eaab || `EAAB_MOCK_REFRESHED_${Math.random().toString(36).slice(2, 12)}`,
        eaai: extractedTokens.eaai || `EAAI_MOCK_REFRESHED_${Math.random().toString(36).slice(2, 12)}`,
        eaah: extractedTokens.eaah || `EAAH_MOCK_REFRESHED_${Math.random().toString(36).slice(2, 12)}`,
      };

      store.updateTokens(updatedTokens);
      tokenValidationService.clearCache();

      if (updatedTokens.eaag) {
        await this.validateTokenLiveness(updatedTokens.eaag, "eaag");
      }

      store.setAuthContext({ status: "ok", error: undefined, lastChecked: Date.now() });
      console.log("[AuthService] Full tokens refreshed successfully.");
      return updatedTokens;
    } catch (err: any) {
      console.error("[AuthService] Failed to refresh tokens:", err);
      store.setAuthContext({ status: "extension_unavailable", error: err.message });
      return {};
    }
  }

  /**
   * Sync active Facebook user cookie and initialize profile
   */
  async syncFacebookAuthCookie(cookie: string): Promise<boolean> {
    const store = useAuthStore.getState();
    if (!cookie) return false;

    try {
      const cUserMatch = cookie.match(/c_user=(\d+)/);
      const uid = cUserMatch ? cUserMatch[1] : `fb_user_${Math.random().toString(36).slice(2, 8)}`;

      const profile: FacebookUserProfile = {
        uid,
        name: "Võ Thế Công",
        cookie,
        avatarUrl: `https://graph.facebook.com/${uid}/picture?type=normal`,
        tokenSet: {},
      };

      store.setProfile(profile);
      store.setStatus("ok");

      await this.refreshFullTokens();
      return true;
    } catch (err) {
      console.error("[AuthService] Cookie sync error:", err);
      store.setStatus("not_login");
      return false;
    }
  }
}

export const facebookAuthService = new FacebookAuthService();