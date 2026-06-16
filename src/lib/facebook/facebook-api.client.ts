import { facebookAuthService } from "@/features/auth/services/facebook-auth.service";
import { tokenValidationService } from "@/features/auth/services/token-validation.service";
import { useAuthStore } from "@/features/auth/stores/auth.store";
import { FacebookTokenSet } from "@/features/auth/types";

export interface FacebookApiErrorPayload {
  message: string;
  type: string;
  code: number;
  fbtrace_id?: string;
}

export class FacebookApiError extends Error {
  code: number;
  type: string;
  fbtrace_id?: string;

  constructor(error: FacebookApiErrorPayload) {
    super(`[Facebook API Error] ${error.message} (Code: ${error.code})`);
    this.name = "FacebookApiError";
    this.code = error.code;
    this.type = error.type;
    this.fbtrace_id = error.fbtrace_id;
  }
}

export interface FacebookApiResponse<T = unknown> {
  data?: T;
  error?: FacebookApiErrorPayload;
}

const TOKEN_ERROR_CODES = new Set([102, 190]);

export class FacebookApiClient {
  private baseUrl = "https://graph.facebook.com/v21.0";

  private isTokenError(code: number): boolean {
    return TOKEN_ERROR_CODES.has(code);
  }

  /**
   * Helper to make generic requests to Facebook Graph API
   */
  private async request<T = unknown>(
    path: string,
    options: RequestInit = {},
    tokenType: keyof FacebookTokenSet = "eaag",
    isRetry = false
  ): Promise<T> {
    const token = await facebookAuthService.ensureLiveAccessTokenForAction(
      `GraphAPI ${path}`,
      tokenType
    );

    const url = new URL(`${this.baseUrl}/${path}`);
    url.searchParams.append("access_token", token);

    const response = await fetch(url.toString(), {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...options.headers,
      },
    });

    const result = (await response.json()) as FacebookApiResponse<T> & T;

    if (result.error) {
      if (this.isTokenError(result.error.code) && !isRetry) {
        tokenValidationService.invalidateToken(token, tokenType);
        await facebookAuthService.refreshFullTokens();
        return this.request<T>(path, options, tokenType, true);
      }

      if (this.isTokenError(result.error.code) && isRetry) {
        useAuthStore.getState().clearFacebookAuth();
      }

      throw new FacebookApiError(result.error);
    }

    return result as T;
  }

  /**
   * Fetch active user profile details
   */
  async getMe(): Promise<any> {
    return this.request("me?fields=id,name,picture");
  }

  /**
   * Fetch Pages owned by the user
   */
  async getMyPages(): Promise<any> {
    return this.request("me/accounts?fields=id,name,access_token,tasks,followers_count");
  }

  /**
   * Fetch Business Managers the user has access to
   */
  async getMyBusinesses(): Promise<any> {
    return this.request("me/businesses?fields=id,name,vertical,primary_page");
  }

  /**
   * Fetch Ad Accounts owned or managed
   */
  async getAdAccounts(): Promise<any> {
    return this.request("me/adaccounts?fields=id,name,account_id,account_status,amount_spent,currency");
  }

  /**
   * Execute custom raw Graph API GET request
   */
  async get<T = any>(path: string, tokenType: keyof FacebookTokenSet = "eaag"): Promise<T> {
    return this.request<T>(path, { method: "GET" }, tokenType);
  }

  /**
   * Execute custom raw Graph API POST request
   */
  async post<T = any>(
    path: string,
    payload: any,
    tokenType: keyof FacebookTokenSet = "eaag"
  ): Promise<T> {
    return this.request<T>(
      path,
      {
        method: "POST",
        body: JSON.stringify(payload),
      },
      tokenType
    );
  }
}

export const facebookApiClient = new FacebookApiClient();