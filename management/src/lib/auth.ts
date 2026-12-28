import type { ApiUser } from "./api";
import { STOREFRONT_URL } from "./config";

export const AUTH_KEY = "mgmt_isLoggedIn";
export const TOKEN_KEY = "mgmt_accessToken";
export const USER_KEY = "mgmt_currentUser";

const ALLOWED_CROSS_APP_ORIGINS = [
  new URL(STOREFRONT_URL).origin,
  ...(process.env.NODE_ENV !== "production" ? [
    "http://localhost:3000",
    "http://localhost:3001",
    "http://localhost:3002",
    "http://localhost:3003",
    "http://127.0.0.1:3000",
    "http://127.0.0.1:3001",
    "http://127.0.0.1:3002",
    "http://127.0.0.1:3003",
  ] : []),
];

export function isAllowlistedOrigin(urlStr: string): boolean {
  try {
    const parsed = new URL(urlStr);
    return ALLOWED_CROSS_APP_ORIGINS.includes(parsed.origin);
  } catch {
    return false;
  }
}

/**
 * Tracks the current management session generation.
 * Incremented whenever authentication state changes (login, logout, account switch).
 * In-flight async responses compare their captured epoch against getSessionEpoch()
 * and discard their results if the epoch has advanced.
 */
let currentSessionEpoch = 0;

export function getSessionEpoch(): number {
  return currentSessionEpoch;
}

export function incrementSessionEpoch(): number {
  currentSessionEpoch += 1;
  return currentSessionEpoch;
}

/**
 * Registry of logout callbacks (e.g. caches, query resets) to execute synchronously
 * when an administrator or seller logs out.
 */
const logoutHandlers: Array<() => void> = [];

export function onLogout(handler: () => void): () => void {
  logoutHandlers.push(handler);
  return () => {
    const idx = logoutHandlers.indexOf(handler);
    if (idx !== -1) {
      logoutHandlers.splice(idx, 1);
    }
  };
}

/**
 * Checks whether a given JWT token string is structurally valid and not expired.
 */
export function isTokenExpired(token: string | null): boolean {
  if (!token) return true;
  try {
    const parts = token.split(".");
    if (parts.length !== 3) return true;
    const base64Url = parts[1];
    const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split("")
        .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
        .join("")
    );
    const decoded = JSON.parse(jsonPayload);
    if (typeof decoded.exp !== "number" || !Number.isFinite(decoded.exp)) return true;
    // Buffer by 10 seconds to avoid race condition near expiration
    return Date.now() >= decoded.exp * 1000 - 10000;
  } catch {
    return true;
  }
}

export function isLoggedIn(): boolean {
  if (typeof window === "undefined") return false;
  const token = localStorage.getItem(TOKEN_KEY);
  if (!token || localStorage.getItem(AUTH_KEY) !== "true") return false;
  if (isTokenExpired(token)) {
    logout("token_expired");
    return false;
  }
  return true;
}

export function getAccessToken(): string | null {
  if (typeof window === "undefined") return null;
  const token = localStorage.getItem(TOKEN_KEY);
  if (!token) return null;
  if (isTokenExpired(token)) {
    logout("token_expired");
    return null;
  }
  return token;
}

export function getCurrentUser(): ApiUser | null {
  if (typeof window === "undefined") return null;
  const userStr = localStorage.getItem(USER_KEY);
  if (!userStr) return null;
  try {
    return JSON.parse(userStr);
  } catch {
    return null;
  }
}

export function getCurrentUserId(): number | null {
  const user = getCurrentUser();
  return user?.id ?? null;
}

/**
 * Removes management credentials and private feature caches from localStorage,
 * completely decoupled from public customer storefront session keys (storefront_*).
 * NEVER deletes customer cart/wishlist storage (blue-panda-shop-storage).
 */
export function clearPrivateSessionData(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(AUTH_KEY);
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);

  // Private notification caches for management
  localStorage.removeItem("mgmt_notif_read");
  localStorage.removeItem("notif_read");
  localStorage.removeItem("notif_cleared_at");
  localStorage.removeItem("notif_deleted_ids");

  // Private merchant / cashier caches
  localStorage.removeItem("pos_parked_carts");

  // Clean legacy un-namespaced keys safely without touching storefront session
  localStorage.removeItem("accessToken");
  localStorage.removeItem("currentUser");
  localStorage.removeItem("isLoggedIn");
}

export function saveAuthSession(token: string, user: ApiUser): void {
  if (typeof window === "undefined") return;
  const previousUser = getCurrentUser();
  // If switching between different authenticated accounts, ensure prior session is torn down first
  if (previousUser && previousUser.id !== user.id) {
    clearPrivateSessionData();
  }
  incrementSessionEpoch();

  localStorage.setItem(AUTH_KEY, "true");
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));

  window.dispatchEvent(
    new CustomEvent("auth-changed", { detail: { action: "login", user } })
  );
}

export function logout(reason?: string): void {
  if (typeof window === "undefined") return;
  // 1. Advance session generation to invalidate any in-flight requests from this session
  incrementSessionEpoch();

  // 2. Clear private session keys and caches
  clearPrivateSessionData();

  // 3. Execute registered store/cache cleanup handlers synchronously
  for (const handler of logoutHandlers) {
    try {
      handler();
    } catch {
      console.error("Session cleanup handler failed.");
    }
  }

  // 4. Dispatch auth-changed event to inform UI components
  window.dispatchEvent(
    new CustomEvent("auth-changed", { detail: { action: "logout", reason } })
  );
}

/** Revoke the captured session while local cleanup remains immediate and unconditional. */
export async function logoutFromServer(): Promise<boolean> {
  if (typeof window === "undefined") return false;
  const token = getAccessToken();
  let cleared = false;
  try {
    // Start with the valid credential before cleanup. Never use the request wrapper:
    // its 401 handling could otherwise clear a newer session after an account switch.
    const pending = token ? fetch(
      `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api"}/auth/logout`,
      {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
        credentials: "omit",
        redirect: "error",
        keepalive: true,
        signal: AbortSignal.timeout(5000),
      }
    ) : null;
    logout("user_requested");
    cleared = true;
    if (!pending) return false;
    const response = await pending;
    return response.ok;
  } catch {
    if (!cleared) logout("user_requested");
    return false;
  }
}

/**
 * Safely resolves post-auth destination in the Management portal based on user role
 * and optional redirect parameter.
 * Prevents open redirect attacks (//, /\, protocol schemes) and cross-role privilege escalation
 * (e.g. customers or sellers attempting to navigate into /admin, or admins into /seller).
 */
export function getSafeRoleDestination(
  role: string | undefined | null,
  redirectParam?: string | null
): string {
  const normalizedRole = (role || "customer").toLowerCase().trim();

  // Determine standard role home in management portal
  let roleHome = "/";
  if (normalizedRole === "admin") {
    roleHome = "/admin/dashboard";
  } else if (normalizedRole === "seller") {
    roleHome = "/seller";
  }

  if (!redirectParam) {
    return roleHome;
  }

  const trimmed = redirectParam.trim();

  // Reject open redirects & protocol exploits
  if (
    trimmed.startsWith("//") ||
    trimmed.startsWith("/\\") ||
    trimmed.startsWith("\\\\") ||
    trimmed.toLowerCase().startsWith("javascript:") ||
    trimmed.toLowerCase().startsWith("data:") ||
    trimmed.toLowerCase().startsWith("vbscript:")
  ) {
    return roleHome;
  }

  // Handle absolute URLs (cross-application)
  if (trimmed.includes("://")) {
    try {
      const parsed = new URL(trimmed);
      if (isAllowlistedOrigin(trimmed) && !parsed.username && !parsed.password) {
        return trimmed;
      }
    } catch {
      return roleHome;
    }
    return roleHome;
  }

  // Require an internal absolute path; encoded slashes and backslashes must not
  // turn a relative redirect into an external URL after browser normalization.
  let decodedPath: string;
  try {
    decodedPath = decodeURIComponent(trimmed);
  } catch {
    return roleHome;
  }
  if (!trimmed.startsWith("/") || decodedPath.startsWith("//") || decodedPath.includes("\\")) {
    return roleHome;
  }
  const normalizedPath = new URL(trimmed, "https://management.invalid").pathname;

  // Validate internal path access against role
  if (normalizedPath.startsWith("/admin")) {
    return normalizedRole === "admin" ? trimmed : roleHome;
  }

  if (normalizedPath.startsWith("/seller")) {
    return normalizedRole === "seller" ? trimmed : roleHome;
  }

  // Storefront and public customer routes (/shop, /checkout, /orders, /account, etc.)
  // If a public redirect was supplied, allow it unless role conflicts
  return trimmed;
}
