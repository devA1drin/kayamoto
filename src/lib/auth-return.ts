import { safeNext } from "./auth-paths";

export const AUTH_RETURN_KEY = "kaya:auth-return";
const MAX_AGE = 24 * 60 * 60 * 1000;
type Reader = Pick<Storage, "getItem">;
type Writer = Pick<Storage, "setItem" | "removeItem">;
/** Keep the callback URL fixed for exact Supabase allowlists; never persist tokens. */
export function rememberAuthReturn(storage: Writer | null, path: string, now = Date.now()) {
  try { storage?.setItem(AUTH_RETURN_KEY, JSON.stringify({ path: safeNext(path), expires: now + MAX_AGE })); } catch { /* Restricted storage must not prevent sign-in. */ }
}
export function readAuthReturn(storage: Reader | null, now = Date.now()): string | null {
  try {
    const value = JSON.parse(storage?.getItem(AUTH_RETURN_KEY) ?? "null");
    return value && typeof value.path === "string" && typeof value.expires === "number" && value.expires > now && value.expires <= now + MAX_AGE ? safeNext(value.path) : null;
  } catch { return null; }
}
export function clearAuthReturn(storage: Writer | null) {
  try { storage?.removeItem(AUTH_RETURN_KEY); } catch { /* Restricted storage. */ }
}

export function browserAuthStorage(): Storage | null { try { return window.localStorage; } catch { return null; } }
