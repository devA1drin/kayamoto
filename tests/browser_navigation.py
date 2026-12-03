"""Public/guest navigation regression: BASE_URL=... npm run test:navigation.
Requires Python Playwright and Chrome; no existing browser session is attached.
"""
import asyncio
import json
import os
from urllib.parse import quote
from pathlib import Path
from playwright.async_api import async_playwright, expect

BASE = os.environ.get("BASE_URL", "http://127.0.0.1:3210").rstrip("/")
OUT = Path(os.environ.get("QA_OUTPUT", "/workspace/cse-qa/navigation"))
EXPECTED = ["/", "/tracks/cse-professional", "/tracks/cse-subprofessional", "/tracks/dict", "/practice", "/mock", "/bank", "/review", "/history", "/analytics", "/rooms", "/notes", "/print", "/glossary", "/hands-on", "/news", "/daily", "/exam-day", "/leaderboard", "/sources", "/about", "/account"]

async def main():
    OUT.mkdir(parents=True, exist_ok=True)
    report = []
    async with async_playwright() as p:
        browser = await p.chromium.launch(channel="chrome", headless=True)
        for width in [375, 1280]:
            page = await browser.new_page(viewport={"width": width, "height": 900})
            errors = []
            page.on("pageerror", lambda e: errors.append(str(e)))
            page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
            await page.goto(BASE, wait_until="domcontentloaded")
            button = page.locator('button[aria-controls="site-nav"]')
            nav = page.locator("#site-nav")
            # While streaming, the resolved masthead sits in a hidden holder until React swaps it in.
            await expect(nav).to_have_count(1)
            assert await nav.locator("a").evaluate_all("links => links.map(a => a.getAttribute('href'))") == EXPECTED
            if width == 375:
                await expect(button).to_be_visible()
                await expect(nav).to_be_hidden()
                await button.click()
                await expect(nav).to_be_visible()
                await expect(button).to_have_attribute("aria-expanded", "true")
                await page.keyboard.press("Escape")
                await expect(nav).to_be_hidden()
                await expect(button).to_be_focused()
                await button.click()
                await expect(nav).to_be_visible()
                await page.screenshot(path=str(OUT / "mobile-menu-open.png"), full_page=True)
                await button.click()
                await expect(nav).to_be_hidden()
            else:
                await expect(button).to_be_hidden()
                await expect(nav).to_be_visible()
                await page.screenshot(path=str(OUT / "desktop-navigation-open.png"), full_page=True)
            checked = []
            for href in EXPECTED:
                await page.goto(BASE + "/", wait_until="domcontentloaded")
                await expect(page.locator("#site-nav")).to_have_count(1)  # streamed fallback masthead swapped out
                nav = page.locator("#site-nav")
                button = page.locator('button[aria-controls="site-nav"]')
                if width == 375:
                    await button.click()
                await expect(nav).to_be_visible()
                link = nav.locator(f'a[href="{href}"]')
                await expect(link).to_be_visible()
                await link.click()
                destination="/account?next="+quote(href,safe="") if href in ["/practice","/mock","/review","/history","/analytics","/rooms"] else href
                await page.wait_for_url(BASE + destination)
                await expect(page.locator("h1").first).to_be_visible()
                if width == 375:
                    await expect(page.locator("#site-nav")).to_be_hidden()
                    await expect(page.locator('button[aria-controls="site-nav"]')).to_have_attribute("aria-expanded", "false")
                else:
                    await expect(page.locator("#site-nav")).to_be_visible()
                    await expect(page.locator('button[aria-controls="site-nav"]')).to_be_hidden()
                assert await page.locator("body").evaluate("el => el.scrollWidth <= innerWidth"), f"Horizontal overflow: {width} {href}"
                checked.append({"href": href, "navigated": True, "nav_state_correct": True})
            assert not errors, errors
            report.append({"width": width, "links": checked, "console_errors": errors, "escape_and_toggle": width == 375, "desktop_toggle_hidden": width == 1280})
            await page.close()
        await browser.close()
    (OUT / "navigation-results.json").write_text(json.dumps(report, indent=2))
    print(json.dumps(report, indent=2))

asyncio.run(main())
