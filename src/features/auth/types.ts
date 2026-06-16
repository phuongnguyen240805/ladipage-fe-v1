export interface FacebookTokenSet {
  eaag?: string;
  eaab?: string;
  eaai?: string;
  eaah?: string;
}

export interface TokenExpiryMap {
  eaag?: number;
  eaab?: number;
  eaai?: number;
  eaah?: number;
}

export interface TokenValidationResult {
  isValid: boolean;
  expiresAt?: number;
  scopes?: string[];
  userId?: string;
  source?: "bridge" | "graph_api" | "format" | "cache";
  error?: { code: number; message: string };
}

export interface FacebookUserProfile {
  uid: string;
  name: string;
  avatarUrl?: string;
  cookie?: string;
  tokenSet?: FacebookTokenSet;
}

export type CheckpointState =
  | "ok"
  | "not_login"
  | "checkpoint_282"
  | "checkpoint_956"
  | "extension_unavailable";

export interface AuthContext {
  uid: string | null;
  profile: FacebookUserProfile | null;
  status: CheckpointState;
  error?: string;
  lastChecked?: number;
  tokenExpiresAt?: TokenExpiryMap;
}
