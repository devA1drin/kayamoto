import type { SupabaseClient } from "@supabase/supabase-js";

type CallbackAuth = Pick<SupabaseClient["auth"], "exchangeCodeForSession" | "verifyOtp" | "setSession" | "getUser">;
const callbackKeys = ["code", "token_hash", "access_token", "refresh_token", "expires_in", "expires_at", "token_type", "type", "sb_flow_id", "error", "error_code", "error_description"];
function parameters(url: URL): URLSearchParams {
  const params = new URLSearchParams(url.search);
  for (const [key, value] of new URLSearchParams(url.hash.slice(1))) params.set(key, value);
  return params;
}
export function hasEmailCallback(url: URL): boolean {
  if (url.pathname !== "/account") return false;
  const params = parameters(url);
  return ["code", "token_hash", "access_token", "error", "error_code", "error_description"].some(key => params.has(key));
}
export function cleanCallbackUrl(url: URL): string {
  const clean = new URL(url);
  for (const key of callbackKeys) clean.searchParams.delete(key);
  clean.hash = "";
  return clean.toString();
}
/** Consume a callback once, then validate its new session with Auth, not a URL flag. */
export async function completeEmailCallback(auth: CallbackAuth, url: URL): Promise<void> {
  const params = parameters(url);
  if (params.has("error") || params.has("error_description") || params.has("error_code")) throw new Error("Invalid email link");
  let result;
  if (params.get("code")) {
    const flowId = params.get("sb_flow_id");
    result = await auth.exchangeCodeForSession(params.get("code")!, flowId ? { flowId } : undefined);
  } else if (params.get("token_hash")) {
    const type = params.get("type") ?? "email";
    if (type !== "email" && type !== "signup" && type !== "magiclink") throw new Error("Invalid email link type");
    result = await auth.verifyOtp({ token_hash: params.get("token_hash")!, type });
  } else if (params.get("access_token") && params.get("refresh_token")) {
    result = await auth.setSession({ access_token: params.get("access_token")!, refresh_token: params.get("refresh_token")! });
  } else throw new Error("Incomplete email link");
  if (result.error) throw result.error;
  if (!result.data.session) throw new Error("Email link did not create a session");
  const verified = await auth.getUser();
  if (verified.error) throw verified.error;
  if (!verified.data.user?.email_confirmed_at) throw new Error("Email is not confirmed");
}
