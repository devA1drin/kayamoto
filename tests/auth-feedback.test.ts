import { describe, expect, it } from "vitest";
import { authErrorMessage, cooldownSeconds, EMAIL_LINK_COOLDOWN_SECONDS } from "../src/lib/auth-feedback";

describe("safe authentication feedback", () => {
  it.each([
    { status: 504, code: "request_timeout", message: "SMTP password=secret" },
    { status: 500, message: "internal service details" },
    { status: 503 }, { status: "502" },
    { code: "request_timeout" },
    new Error("Error sending confirmation email: private SMTP host"),
    new Error("network request failed"),
    new Error("Failed to fetch"),
    new Error("The request timed out"),
  ])("turns send outages into friendly, nontechnical copy: %s", error => {
    expect(authErrorMessage(error)).toBe("We couldn't send the confirmation email right now. Please try again in a few minutes.");
  });
  it.each([{ status: 429 }, { code: "over_email_send_rate_limit" }, new Error("Too many requests")])("asks users to wait on rate limiting: %s", error => {
    expect(authErrorMessage(error)).toBe("Too many requests. Please wait a few minutes before trying again.");
  });
  it.each([new Error("User already registered"), { code: "user_already_exists" }, { code: "email_exists" }])("offers sign-in for existing accounts: %s", error => {
    expect(authErrorMessage(error)).toContain("Please sign in instead, or use a magic link.");
  });
  it("uses the rate-limit hint ahead of a generic SMTP failure", () => {
    expect(authErrorMessage({ status: 429, message: "Error sending confirmation email" })).toContain("wait a few minutes");
  });
  it("does not call a callback confirmed just because an error string is present", () => {
    expect(authErrorMessage(new Error("raw invalid token details"), "callback")).toBe("This email link is invalid or has expired. Please request a new link.");
  });
  it.each([undefined, null, "private details", { message: "private details", code: "private code" }, new Error("private details"), { message: 123 }])("never renders unknown raw errors: %s", error => {
    expect(authErrorMessage(error)).toBe("We couldn't send an email link. Please check your email address and try again.");
  });
  it("offers a confirmation hint on sign-in", () => expect(authErrorMessage({ code: "email_not_confirmed" }, "signin")).toContain("Gmail's Promotions tab"));
  it("handles incorrect passwords without exposing server text", () => expect(authErrorMessage({ code: "invalid_credentials" }, "signin")).toContain("did not match"));
  it("handles weak passwords", () => expect(authErrorMessage({ code: "weak_password" })).toContain("at least 8 characters"));
  it("has safe fallbacks for sign-out, deletion and sign-in", () => {
    for (const action of ["signout", "delete", "signin"] as const) expect(authErrorMessage(new Error("private details"), action)).not.toContain("private details");
  });
  it("does not describe every action as sending email", () => expect(authErrorMessage({ status: 504 }, "callback")).toContain("confirm your email"));
});

describe("email cooldown", () => {
  it("starts at 60 seconds and rounds partial seconds up", () => {
    expect(EMAIL_LINK_COOLDOWN_SECONDS).toBe(60);
    expect(cooldownSeconds(61000, 1000)).toBe(60);
    expect(cooldownSeconds(61000, 60999)).toBe(1);
  });
  it("expires without going negative", () => {
    expect(cooldownSeconds(61000, 61000)).toBe(0);
    expect(cooldownSeconds(61000, 99999)).toBe(0);
  });
});

import { authServiceUnreachable } from "../src/lib/auth-feedback";
describe("auth service reachability", () => {
  it("treats network/paused-project failures as unreachable, not signed out", () => {
    expect(authServiceUnreachable({ name: "AuthRetryableFetchError", message: "fetch failed", status: 0 })).toBe(true);
    expect(authServiceUnreachable(new TypeError("Failed to fetch"))).toBe(true);
    expect(authServiceUnreachable(new TypeError("Load failed"))).toBe(true);
  });
  it("does not flag ordinary missing-session or credential errors", () => {
    expect(authServiceUnreachable({ name: "AuthSessionMissingError", message: "Auth session missing!", status: 400 })).toBe(false);
    expect(authServiceUnreachable({ message: "Invalid login credentials", status: 400 })).toBe(false);
    expect(authServiceUnreachable(null)).toBe(false);
  });
});
