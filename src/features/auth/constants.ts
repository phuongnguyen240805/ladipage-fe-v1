/** How long a validation result is cached in memory */
export const TOKEN_VALIDATION_CACHE_TTL_MS = 5 * 60 * 1000;

/** How often AuthGuard / useTokenRefresh re-validates an active session */
export const SESSION_REVALIDATION_TTL_MS = 5 * 60 * 1000;

/** Refresh tokens this many ms before recorded expiry */
export const TOKEN_EXPIRY_BUFFER_MS = 10 * 60 * 1000;

export const SESSION_COOKIE_NAME = "ladipage-fb-session";

export const GRAPH_API_VERSION = "v21.0";

export const PUBLIC_AUTH_PATHS = ["/signin", "/signup", "/error-404"];

export function isPublicAuthPath(pathname: string): boolean {
  return PUBLIC_AUTH_PATHS.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`)
  );
}