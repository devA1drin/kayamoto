import { describe, expect, it, vi } from "vitest";
import { cleanCallbackUrl, completeEmailCallback, hasEmailCallback } from "../src/lib/auth-callback";

function setup() {
  const ok = { data: { session: { access_token: "mock" } }, error: null };
  const auth = {
    exchangeCodeForSession: vi.fn().mockResolvedValue(ok),
    verifyOtp: vi.fn().mockResolvedValue(ok),
    setSession: vi.fn().mockResolvedValue(ok),
    getUser: vi.fn().mockResolvedValue({ data: { user: { email_confirmed_at: "2026-11-10" } }, error: null }),
  };
  return { auth, client: auth as unknown as Parameters<typeof completeEmailCallback>[0] };
}
const base = "https://kayamoto.vercel.app/account";
describe("email callbacks", () => {
  it.each(["?code=code", "?token_hash=hash&type=signup", "#access_token=token&refresh_token=refresh", "#error=expired"])("detects %s on the account route", suffix => expect(hasEmailCallback(new URL(base + suffix))).toBe(true));
  it("does not treat ordinary account visits or other routes as confirmation", () => {
    expect(hasEmailCallback(new URL(base))).toBe(false);
    expect(hasEmailCallback(new URL("https://kayamoto.vercel.app/?code=code"))).toBe(false);
  });
  it("exchanges a code and validates the new user", async () => {
    const { auth, client } = setup();
    await completeEmailCallback(client, new URL(base + "?code=code&sb_flow_id=flow"));
    expect(auth.exchangeCodeForSession).toHaveBeenCalledExactlyOnceWith("code", { flowId: "flow" });
    expect(auth.getUser).toHaveBeenCalledOnce();
  });
  it.each(["signup", "magiclink", "email"])("verifies a %s token hash", async type => {
    const { auth, client } = setup();
    await completeEmailCallback(client, new URL(base + `?token_hash=hash&type=${type}`));
    expect(auth.verifyOtp).toHaveBeenCalledExactlyOnceWith({ token_hash: "hash", type });
  });
  it("supports token hashes in a fragment too", async () => {
    const { auth, client } = setup();
    await completeEmailCallback(client, new URL(base + "#token_hash=hash"));
    expect(auth.verifyOtp).toHaveBeenCalledExactlyOnceWith({ token_hash: "hash", type: "email" });
  });
  it("restores an implicit-flow session and validates it", async () => {
    const { auth, client } = setup();
    await completeEmailCallback(client, new URL(base + "#access_token=access&refresh_token=refresh"));
    expect(auth.setSession).toHaveBeenCalledExactlyOnceWith({ access_token: "access", refresh_token: "refresh" });
    expect(auth.getUser).toHaveBeenCalledOnce();
  });
  it.each(["?code=", "#access_token=only-one-token", "?token_hash=hash&type=recovery", "#error=expired&error_description=private"])("rejects invalid/incomplete callbacks: %s", async suffix => {
    const { client } = setup();
    await expect(completeEmailCallback(client, new URL(base + suffix))).rejects.toThrow();
  });
  it("does not claim success when the callback fails even if another session exists", async () => {
    const { auth, client } = setup();
    auth.verifyOtp.mockResolvedValue({ data: { session: null }, error: new Error("expired") });
    await expect(completeEmailCallback(client, new URL(base + "?token_hash=hash"))).rejects.toThrow("expired");
    expect(auth.getUser).not.toHaveBeenCalled();
  });
  it("requires both a new session and server-confirmed email", async () => {
    const { auth, client } = setup();
    auth.verifyOtp.mockResolvedValue({ data: { session: null }, error: null });
    await expect(completeEmailCallback(client, new URL(base + "?token_hash=hash"))).rejects.toThrow("did not create");
    auth.verifyOtp.mockResolvedValue({ data: { session: {} }, error: null });
    auth.getUser.mockResolvedValue({ data: { user: { email_confirmed_at: null } }, error: null });
    await expect(completeEmailCallback(client, new URL(base + "?token_hash=hash"))).rejects.toThrow("not confirmed");
  });
  it("strips callback secrets from the address without dropping unrelated query data", () => {
    const cleaned = cleanCallbackUrl(new URL(base + "?from=email&code=secret&token_hash=secret&type=signup#access_token=secret&refresh_token=secret"));
    expect(cleaned).toBe(base + "?from=email");
  });
});
