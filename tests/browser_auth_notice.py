"""UI-only Auth contract checks. ALL Supabase requests are mocked: no emails/users are created.
BASE_URL=http://localhost:3230 QA_OUTPUT=/workspace/cse-qa/auth-notice npm run test:auth-notice
"""
import asyncio
import base64
import json
import os
import time
from pathlib import Path
from urllib.parse import urlparse, parse_qs
from playwright.async_api import async_playwright, expect

BASE = os.environ.get("BASE_URL", "http://127.0.0.1:3230").rstrip("/")
OUT = Path(os.environ.get("QA_OUTPUT", "/workspace/cse-qa/auth-notice"))
EMAIL = "reviewer@example.com"  # Reserved example domain, never sent to a real service.
PRIVATE = "PRIVATE_SMTP_DETAILS_MUST_NOT_RENDER"
USER = {"id": "00000000-0000-4000-8000-000000000019", "aud": "authenticated", "role": "authenticated", "email": EMAIL, "email_confirmed_at": "2026-11-10T00:00:00Z", "created_at": "2026-11-10T00:00:00Z", "app_metadata": {}, "user_metadata": {}, "identities": []}
def encoded(value):
    return base64.urlsafe_b64encode(json.dumps(value).encode()).decode().rstrip("=")
TOKEN = encoded({"alg": "HS256", "typ": "JWT"}) + "." + encoded({"sub": USER["id"], "exp": int(time.time()) + 3600, "iat": int(time.time()), "aud": "authenticated", "role": "authenticated"}) + ".bW9jaw"
SESSION = {"access_token": TOKEN, "refresh_token": "mock-refresh", "expires_in": 3600, "token_type": "bearer", "user": USER}

async def main():
    OUT.mkdir(parents=True, exist_ok=True)
    results = []
    async with async_playwright() as p:
        browser = await p.chromium.launch(channel="chrome", headless=True)
        async def new_page(scenario="success"):
            page = await browser.new_page(viewport={"width": 375, "height": 900})
            calls = []; errors = []
            page.on("pageerror", lambda error: errors.append(str(error)))
            async def mock(route):
                request = route.request
                headers = {"access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "GET,POST,PATCH,DELETE,OPTIONS"}
                if request.method == "OPTIONS":
                    await route.fulfill(status=204, headers=headers); return
                path = urlparse(request.url).path
                body = request.post_data_json if request.method in ["POST", "PATCH"] else None
                calls.append({"path": path, "url": request.url, "body": body})
                status = 200; response = {}
                if path.endswith("/signup") and scenario != "success":
                    status, code, text = {"timeout": (504, "request_timeout", PRIVATE), "rate": (429, "over_email_send_rate_limit", PRIVATE), "registered": (422, "user_already_exists", "User already registered " + PRIVATE)}[scenario]
                    response = {"code": code, "msg": text}
                elif path.endswith("/signup"):
                    response = {**USER, "email_confirmed_at": None}
                elif path.endswith("/token") or path.endswith("/verify"):
                    response = SESSION
                elif path.endswith("/user"):
                    response = USER
                elif path.endswith("/rpc/username_available"):
                    response = True
                elif "/rest/" in path:
                    status = 400; response = {"message": PRIVATE}  # No real progress writes; safe UI fallback.
                await route.fulfill(status=status, headers=headers, json=response)
            await page.route("https://*.supabase.co/**", mock)
            return page, calls, errors

        page, calls, errors = await new_page()
        await page.clock.install()
        await page.goto(BASE + "/account", wait_until="networkidle")
        await page.get_by_role("button", name="Create account", exact=True).click()
        await page.get_by_label("Username", exact=False).fill("reviewer_qa")
        await page.get_by_label("Email", exact=True).fill(EMAIL)
        await page.get_by_label("Password", exact=True).fill("Mock-only-password-19")
        await page.locator('form button[type="submit"]').click()
        notice = page.locator('section[aria-labelledby="email-link-heading"]')
        await expect(notice).to_be_visible(); await expect(notice).to_be_focused()
        assert await notice.get_attribute("role") == "status"
        for text in [EMAIL, "confirmation link", "spam or junk", "Promotions tab"]:
            await expect(notice).to_contain_text(text)
        await expect(page.get_by_role("button", name="Resend link", exact=True)).to_be_disabled()
        assert len([c for c in calls if c["path"].endswith("/resend")]) == 0
        await page.screenshot(path=str(OUT / "signup-notice.png"), full_page=True)
        await page.clock.fast_forward(61000)
        await expect(page.get_by_role("button", name="Resend link", exact=True)).to_be_enabled()
        await page.get_by_role("button", name="Resend link", exact=True).click()
        await expect(notice).to_contain_text("Please use the newest email")
        resend = [c for c in calls if c["path"].endswith("/resend")]
        assert len(resend) == 1 and resend[0]["body"]["type"] == "signup" and resend[0]["body"]["email"] == EMAIL
        assert parse_qs(urlparse(resend[0]["url"]).query)["redirect_to"] == [BASE + "/account"]
        await expect(page.get_by_role("button", name="Resend link", exact=True)).to_be_disabled()
        await page.get_by_role("button", name="Use a different email", exact=True).click()
        await expect(page.get_by_label("Email", exact=True)).to_be_focused()
        await expect(page.get_by_label("Email", exact=True)).to_have_value("")
        await page.get_by_role("button", name="Use magic link", exact=True).click()
        await page.get_by_label("Email", exact=True).fill(EMAIL)
        await page.get_by_role("button", name="Send magic link", exact=True).click()
        await expect(notice).to_contain_text("a sign-in link")
        await expect(notice).to_be_focused()
        await page.clock.fast_forward(61000)
        await page.get_by_role("button", name="Resend link", exact=True).click()
        await expect(notice).to_contain_text("Please use the newest email")
        assert len([c for c in calls if c["path"].endswith("/otp")]) == 2
        assert not errors, errors
        results.append({"signup_notice": True, "focus": True, "cooldown_60s": True, "resend_signup_contract": True, "different_email": True, "magic_notice_and_resend": True})
        await page.close()

        for scenario, expected in [("timeout", "We couldn't send the confirmation email right now. Please try again in a few minutes."), ("rate", "Too many requests. Please wait a few minutes"), ("registered", "Please sign in instead, or use a magic link.")]:
            page, calls, errors = await new_page(scenario)
            await page.goto(BASE + "/account", wait_until="networkidle")
            await page.get_by_role("button", name="Create account", exact=True).click()
            await page.get_by_label("Username", exact=False).fill("reviewer_qa")
            await page.get_by_label("Email", exact=True).fill(EMAIL)
            await page.get_by_label("Password", exact=True).fill("Mock-only-password-19")
            await page.locator('form button[type="submit"]').click()
            await expect(page.locator("body")).to_contain_text(expected, timeout=15000)
            assert PRIVATE not in await page.locator("body").inner_text()
            await expect(page.locator('section[aria-labelledby="email-link-heading"]')).to_have_count(0)
            assert not errors, errors
            results.append({"error": scenario, "friendly_copy": True, "no_false_sent_notice": True})
            await page.close()

        for kind, suffix in [("code", "?code=mock-code"), ("token_hash", "?token_hash=mock-hash&type=signup"), ("implicit", "#access_token=" + TOKEN + "&refresh_token=mock-refresh&expires_in=3600&token_type=bearer&type=signup")]:
            page, calls, errors = await new_page()
            await page.context.add_cookies([{"name":"sb-cysxptdzjskgzbrbsrtc-auth-token-code-verifier","value":"base64-"+encoded("mock-verifier"),"url":BASE}])
            await page.goto(BASE + "/account" + suffix, wait_until="networkidle")
            confirmation = page.locator('section[aria-labelledby="callback-notice-heading"]')
            await expect(confirmation).to_contain_text("Email confirmed, you're signed in")
            await expect(confirmation).to_be_focused()
            assert page.url == BASE + "/account"
            assert len([c for c in calls if c["path"].endswith("/user")]) >= 1
            assert PRIVATE not in await page.locator("body").inner_text()
            assert not errors, errors
            results.append({"callback": kind, "confirmed_after_session_validation": True, "url_cleaned": True, "focused": True})
            await page.close()
        await browser.close()
    (OUT / "auth-notice-results.json").write_text(json.dumps({"base": BASE, "supabase_requests_mocked": True, "real_emails_sent": 0, "results": results}, indent=2))
    print(json.dumps(results, indent=2))

asyncio.run(main())
