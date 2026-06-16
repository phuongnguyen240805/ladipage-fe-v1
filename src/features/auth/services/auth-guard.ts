import { useAuthStore } from "../stores/auth.store";
import { facebookAuthService } from "./facebook-auth.service";
import { CheckpointState } from "../types";

export class AuthGuard {
  /**
   * Check if the active Facebook session is valid.
   * Updates store status and returns the resulting checkpoint state.
   */
  async checkFacebookAuth(): Promise<CheckpointState> {
    const store = useAuthStore.getState();
    const uid = store.uid;

    if (!uid) {
      store.setAuthContext({ status: "not_login", error: "Session missing, please login." });
      return "not_login";
    }

    try {
      const context = await facebookAuthService.resolveAuthContext(uid);
      if (context.status !== "ok") {
        return context.status;
      }

      let token = store.profile?.tokenSet?.eaag;
      if (!token) {
        await facebookAuthService.refreshFullTokens();
        token = useAuthStore.getState().profile?.tokenSet?.eaag;
        if (!token) {
          store.setAuthContext({ status: "not_login", error: "Access token unavailable." });
          return "not_login";
        }
      }

      let isLive = await facebookAuthService.validateTokenLiveness(token, "eaag");
      if (!isLive) {
        await facebookAuthService.refreshFullTokens();
        token = useAuthStore.getState().profile?.tokenSet?.eaag;
        if (!token) {
          store.setAuthContext({ status: "not_login", error: "Token refresh failed." });
          return "not_login";
        }

        isLive = await facebookAuthService.validateTokenLiveness(token, "eaag");
        if (!isLive) {
          store.setAuthContext({
            status: "not_login",
            error: "Token validation failed after refresh.",
          });
          return "not_login";
        }
      }

      store.setAuthContext({ status: "ok", error: undefined, lastChecked: Date.now() });
      return "ok";
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Unknown auth error";
      console.error("[AuthGuard] Error checking facebook auth:", err);
      store.setAuthContext({ status: "extension_unavailable", error: message });
      return "extension_unavailable";
    }
  }

  /**
   * Helper to ensure user is logged in before executing a callback
   */
  async guardAction<T>(actionName: string, callback: () => Promise<T>): Promise<T> {
    const status = await this.checkFacebookAuth();
    if (status !== "ok") {
      throw new Error(`Action '${actionName}' blocked: Facebook session is in state '${status}'`);
    }
    return callback();
  }
}

export const authGuard = new AuthGuard();