"""Button regression: every visible public button is hit-testable (not covered by glass/backdrop layers)
and a real mouse/touch click changes state. BASE_URL=... python3 tests/browser_buttons.py
Never submits auth forms or shares; safe against production.
"""
import asyncio, os, sys
from playwright.async_api import async_playwright

BASE = os.environ.get("BASE_URL", "http://127.0.0.1:3210").rstrip("/")
PAGES = ["/", "/tracks/cse-professional", "/tracks/cse-subprofessional", "/tracks/dict", "/news", "/account", "/bank", "/sources", "/exam-day", "/learn/numerical", "/leaderboard", "/hands-on", "/daily", "/glossary", "/print", "/print/verbal-en"]
SKIP = ["create account", "sign in", "send", "magic link", "sign out", "delete", "clear", "share", "reset", "submit", "install", "print", "i-print"]
STATE = "document.body.innerHTML.length+'|'+location.href+'|'+document.documentElement.lang+'|'+document.documentElement.dataset.theme+'|'+[...document.querySelectorAll('[aria-expanded],[aria-pressed],[aria-selected],[aria-checked]')].map(e=>e.getAttribute('aria-expanded')+e.getAttribute('aria-pressed')+e.getAttribute('aria-selected')+e.getAttribute('aria-checked')).join()"
HIT = """el => { const r = el.getBoundingClientRect(); const x = r.left + Math.min(r.width/2, 12), y = r.top + r.height/2;
  const hit = document.elementFromPoint(x, y); return !hit || el === hit || el.contains(hit) ? null : (hit.tagName + '.' + hit.className); }"""

async def main():
    failures = []
    async with async_playwright() as p:
        browser = await p.chromium.launch(channel="chrome", headless=True)
        for label, opts in [("desktop", {"viewport": {"width": 1280, "height": 900}}), ("mobile", {"viewport": {"width": 390, "height": 844}, "has_touch": True, "is_mobile": True})]:
            ctx = await browser.new_context(service_workers="block", **opts)
            page = await ctx.new_page(); errors = []
            page.on("pageerror", lambda e: errors.append(str(e)))
            for path in PAGES:
                await page.goto(BASE + path, wait_until="networkidle", timeout=60000)
                count = await page.locator("button:visible").count(); clicked = 0
                for i in range(count):
                    if page.url.split("?")[0].rstrip("/") != (BASE + path).rstrip("/"):
                        await page.goto(BASE + path, wait_until="networkidle")
                    buttons = page.locator("button:visible")
                    if i >= await buttons.count(): break
                    button = buttons.nth(i)
                    text = ((await button.inner_text()).strip() or await button.get_attribute("aria-label") or "?")[:40]
                    if any(s in text.lower() for s in SKIP) or await button.is_disabled(): continue
                    await button.scroll_into_view_if_needed()
                    covered = await button.evaluate(HIT)
                    if covered: failures.append(f"{label} {path} '{text}' covered by {covered}"); continue
                    before = await page.evaluate(STATE)
                    try:
                        if label == "mobile": await button.tap(timeout=4000)
                        else: await button.click(timeout=4000)
                    except Exception as e:
                        failures.append(f"{label} {path} '{text}' click failed: {str(e).splitlines()[0]}"); continue
                    await page.wait_for_timeout(350); clicked += 1
                    if await page.evaluate(STATE) == before and await button.get_attribute("aria-pressed") != "true" and await button.get_attribute("aria-selected") != "true":
                        failures.append(f"{label} {path} '{text}' click had no visible effect")
                print(label, path, "clicked", clicked, flush=True)
                # Restore English for the next page.
                await page.evaluate("try{localStorage.removeItem('kaya:language')}catch{}")
            if errors: failures.append(f"{label} page errors: {errors[:3]}")
            await ctx.close()
        await browser.close()
    if failures:
        print("\n".join(failures)); sys.exit(1)
    print("PASS: all visible buttons hit-testable and responsive")

asyncio.run(main())
