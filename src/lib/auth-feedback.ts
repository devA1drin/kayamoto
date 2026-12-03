/** True when Supabase Auth could not be reached at all (network failure, paused project, DNS), not a credential problem. */
export function authServiceUnreachable(error: unknown): boolean {
  const value = error && typeof error === "object" ? error as Record<string, unknown> : {};
  const text = `${typeof value.name === "string" ? value.name : ""} ${typeof value.message === "string" ? value.message : ""}`.toLowerCase();
  return /authretryablefetcherror|fetch failed|failed to fetch|load failed|networkerror|network request failed|econnrefused|enotfound/.test(text) || (value.status === 0 && /fetch|network/.test(text));
}
export const SERVICE_UNAVAILABLE_MESSAGE = "The study-account service is not reachable right now. Lessons still work; please try signing in again in a few minutes.";

export type AuthAction = "send" | "signin" | "callback" | "signout" | "delete";

/** Only allowlisted, human-written copy reaches the page; never echo API/SMTP details. */
export function authErrorMessage(error: unknown, action: AuthAction = "send"): string {
  const value = error && typeof error === "object" ? error as Record<string, unknown> : {};
  const text = `${typeof value.message === "string" ? value.message : ""} ${typeof value.code === "string" ? value.code : ""}`.toLowerCase();
  const status = Number(value.status);
  if (status === 429 || /rate.?limit|over_email_send_rate_limit|over_request_rate_limit|too many/.test(text)) {
    return "Too many requests. Please wait a few minutes before trying again.";
  }
  if (/user already registered|user_already_exists|email_exists/.test(text)) {
    return "An account already exists for this email. Please sign in instead, or use a magic link.";
  }
  if ((status >= 500 && status <= 599) || /time.?out|timed out|error sending (confirmation|magic.?link|email)|failed to fetch|fetch failed|load failed|network/.test(text)) {
    return action === "send"
      ? "We couldn't send the confirmation email right now. Please try again in a few minutes."
      : action === "callback"
        ? "We couldn't confirm your email right now. Please try the link again in a few minutes."
        : "We couldn't complete this request right now. Please try again in a few minutes.";
  }
  if (action === "callback") return "This email link is invalid or has expired. Please request a new link.";
  if (/email_not_confirmed|email not confirmed/.test(text)) return "Please confirm your email before signing in. Check your inbox, spam or junk folder, and Gmail's Promotions tab.";
  if (/invalid_credentials|invalid login credentials/.test(text)) return "That email and password did not match. Please try again or use a magic link.";
  if (/weak_password|password.*(short|least|characters)/.test(text)) return "Please choose a stronger password with at least 8 characters.";
  if (action === "send") return "We couldn't send an email link. Please check your email address and try again.";
  if (action === "signout") return "We couldn't sign you out right now. Please try again.";
  if (action === "delete") return "We couldn't delete your account right now. Your local copy is still available. Please try again later.";
  return "We couldn't sign you in. Please check your details and try again.";
}

export const EMAIL_LINK_COOLDOWN_SECONDS = 60;
export function cooldownSeconds(until: number, now: number): number {
  return Math.max(0, Math.ceil((until - now) / 1000));
}
