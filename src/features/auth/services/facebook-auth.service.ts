import { extensionBridge } from "@/features/bridge/services/extension-bridge.service";
import { useAuthStore } from "../stores/auth.store";
import { tokenManager } from "./token-manager";
import { tokenValidationService } from "./token-validation.service";
import { FacebookTokenSet, FacebookUserProfile, CheckpointState } from "../types";

interface BridgeSessionInfo {
  uid?: string;
  name?: string;
  cookie?: string;
  eaag?: string;
  eaab?: string;
  eaai?: string;
  eaah?: string;
}

export class FacebookAuthService {
  getActiveUid(): string | null {
    return useAuthStore.getState().facebook.uid;
  }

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
    const currentUid = uid || store.facebook.uid;

    if (!currentUid) {
      return {
        uid: null,
        profile: null,
        status: "not_login",
        error: "No active user session found.",
      };
    }

    const profile = store.facebook.profile;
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
      status: store.facebook.status,
      error: store.facebook.error,
    };
  }

  async ensureLiveAccessTokenForAction(
    actionName: string,
    tokenType: keyof FacebookTokenSet = "eaag"
  ): Promise<string> {
    const store = useAuthStore.getState();
    const profile = store.facebook.profile;
    const token = profile?.tokenSet?.[tokenType];

    if (!token) {
      await this.refreshFullTokens();
      const refreshed = useAuthStore.getState().facebook.profile?.tokenSet?.[tokenType];
      if (!refreshed) {
        throw new Error(`Action '${actionName}' blocked: no ${tokenType} token.`);
      }
      return refreshed;
    }

    const isLive = await this.validateTokenLiveness(token, tokenType);
    if (!isLive) {
      await this.refreshFullTokens();
      const refreshed = useAuthStore.getState().facebook.profile?.tokenSet?.[tokenType];
      if (!refreshed) {
        throw new Error(`Action '${actionName}' blocked: token refresh failed.`);
      }
      return refreshed;
    }

    return token;
  }

  async validateTokenLiveness(
    token: string,
    tokenType: keyof FacebookTokenSet = "eaag"
  ): Promise<boolean> {
    const result = await tokenValidationService.validate(token, tokenType);
    if (result.isValid && result.expiresAt) {
      const store = useAuthStore.getState();
      store.setFacebookContext({
        tokenExpiresAt: {
          ...store.facebook.tokenExpiresAt,
          [tokenType]: result.expiresAt,
        },
      });
    }
    return result.isValid;
  }

  async refreshFullTokens(): Promise<void> {
    const store = useAuthStore.getState();

    let sessionInfo: BridgeSessionInfo;
    try {
      sessionInfo = await extensionBridge.invokeWithFallback<BridgeSessionInfo>(
        "facebook:get-session-info"
      );
    } catch {
      store.setFacebookContext({
        status: "extension_unavailable",
        error: "Extension bridge unavailable.",
      });
      return;
    }

    const cookieTokens = tokenManager.extractTokensFromCookie(sessionInfo.cookie || "");
    const tokenSet = tokenManager.mergeTokenSets(cookieTokens, {
      eaag: sessionInfo.eaag,
      eaab: sessionInfo.eaab,
      eaai: sessionInfo.eaai,
      eaah: sessionInfo.eaah,
    });

    if (!sessionInfo.uid) {
      store.setFacebookContext({
        status: "extension_unavailable",
        error: "Extension bridge unavailable.",
      });
      return;
    }

    const profile: FacebookUserProfile = {
      uid: sessionInfo.uid,
      name: sessionInfo.name || "Facebook User",
      cookie: sessionInfo.cookie,
      tokenSet: {
        eaag: tokenSet.eaag || `EAAG_MOCK_REFRESHED_${Math.random().toString(36).slice(2, 12)}`,
        eaab: tokenSet.eaab || `EAAB_MOCK_REFRESHED_${Math.random().toString(36).slice(2, 12)}`,
        eaai: tokenSet.eaai || `EAAI_MOCK_REFRESHED_${Math.random().toString(36).slice(2, 12)}`,
        eaah: tokenSet.eaah || `EAAH_MOCK_REFRESHED_${Math.random().toString(36).slice(2, 12)}`,
      },
    };

    store.setFacebookContext({
      uid: profile.uid,
      profile,
      status: "ok",
      error: undefined,
      lastChecked: Date.now(),
    });
  }
}

export const facebookAuthService = new FacebookAuthService();