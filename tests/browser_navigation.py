"""Public/guest navigation regression for the grouped masthead: BASE_URL=... npm run test:navigation.
Requires Python Playwright and Chrome; no existing browser session is attached.

Desktop: five grouped menus (Study, Tracks, Tools, Community, Resources) with accessible dropdowns.
Mobile: a hamburger opens a full-height drawer whose groups are collapsible sections.
Every destination of the former flat menu stays reachable, including Question bank and Account (Sign in CTA).
"""
import asyncio
import json
import os
from urllib.parse import quote
from pathlib import Path
from playwright.async_api import async_playwright, expect

BASE = os.environ.get("BASE_URL", "http://127.0.0.1:3210").rstrip("/")
OUT = Path(os.environ.get("QA_OUTPUT", "/workspace/cse-qa/navigation"))
GROUPS = {
    "study": ["/", "/practice", "/mock", "/daily", "/bank", "/review", "/history"],
    "tracks": ["/tracks/cse-professional", "/tracks/cse-subprofessional", "/tracks/dict"],
    "tools": ["/hands-on", "/analytics", "/notes", "/print", "/glossary"],
    "community": ["/rooms", "/leaderboard"],
    "resources": ["/news", "/exam-day", "/sources", "/about"],
}
GROUP_OF = {href: gid for gid, hrefs in GROUPS.items() for href in hrefs}
EXPECTED = [href for hrefs in GROUPS.values() for href in hrefs]
PROTECTED = ["/practice", "/mock", "/review", "/history", "/analytics", "/rooms"]

async def ready(page):
    # While streaming, the resolved masthead sits in a hidden holder until React swaps it in.
    await expect(page.locator("header #site-nav")).to_have_count(1)
    await expect(page.locator('header button[aria-controls="site-drawer"]')).to_have_count(1)
    await expect(page.locator("#site-drawer")).to_have_count(1)  # rendered after the app hydrates

async def open_destination(page, href, mobile):
    if mobile:
        drawer = page.locator("#site-drawer")
        if not await drawer.is_visible():
            await page.locator('button[aria-controls="site-drawer"]').click()
        await expect(drawer).to_be_visible()
        head = page.locator(f'button[aria-controls="drawer-{GROUP_OF[href]}"]')
        if await head.get_attribute("aria-expanded") != "true":
            await head.click()
        await expect(head).to_have_attribute("aria-expanded", "true")
        link = drawer.locator(f'a[href="{href}"]')
    else:
        gid = GROUP_OF[href]
        btn = page.locator(f'#site-nav button[aria-controls="nav-{gid}"]')
        if await btn.get_attribute("aria-expanded") != "true":
            await btn.click()
        await expect(btn).to_have_attribute("aria-expanded", "true")
        link = page.locator(f'#nav-{gid} a[href="{href}"]')
    await expect(link).to_be_visible()
    await link.click()

async def main():
    OUT.mkdir(parents=True, exist_ok=True)
    report = []
    async with async_playwright() as p:
        browser = await p.chromium.launch(channel="chrome", headless=True)
        for width in [375, 1280]:
            mobile = width == 375
            page = await browser.new_page(viewport={"width": width, "height": 900})
            errors = []
            page.on("pageerror", lambda e: errors.append(str(e)))
            def on_console(m):
                if m.type != "error":
                    return
                # The local QA server has no Supabase RPC; the visitor counter 404 is environmental.
                if "record_site_visit" in (m.location or {}).get("url", ""):
                    return
                errors.append(m.text)
            page.on("console", on_console)
            await page.goto(BASE, wait_until="domcontentloaded")
            await ready(page)
            nav = page.locator("#site-nav")
            menu = page.locator('button[aria-controls="site-drawer"]')
            assert await nav.locator("a").evaluate_all("links => links.map(a => a.getAttribute('href'))") == EXPECTED
            assert await page.locator("#site-nav button[aria-expanded]").count() == len(GROUPS)
            # The old utility bar is gone; the disclaimer lives in the footer.
            assert await page.locator("header").get_by_text("not a CSC or DICT publication").count() <= 1
            await expect(page.locator("footer").get_by_text("not a CSC or DICT publication").first).to_be_attached()
            # Signed-out CTA.
            cta = page.locator('header a[href="/account"]').first
            await expect(cta).to_be_visible()
            checks = {}
            if mobile:
                await expect(menu).to_be_visible()
                await expect(nav).to_be_hidden()
                await expect(menu).to_have_attribute("aria-expanded", "false")
                await menu.click()
                drawer = page.locator("#site-drawer")
                await expect(drawer).to_be_visible()
                await expect(menu).to_have_attribute("aria-expanded", "true")
                box = await drawer.bounding_box()
                assert box and box["height"] >= 900 - box["y"] - 2, f"drawer is not full height: {box}"
                # Groups are collapsible; opening one reveals its links.
                study = page.locator('button[aria-controls="drawer-study"]')
                if await study.get_attribute("aria-expanded") != "true":
                    await study.click()
                await expect(drawer.locator('a[href="/practice"]')).to_be_visible()
                await study.click()
                await expect(drawer.locator('a[href="/practice"]')).to_be_hidden()
                await study.click()
                await page.screenshot(path=str(OUT / "mobile-menu-open.png"), full_page=False)
                await page.keyboard.press("Escape")
                await expect(drawer).to_be_hidden()
                await expect(menu).to_be_focused()
                await menu.click()
                await expect(drawer).to_be_visible()
                await menu.click()
                await expect(drawer).to_be_hidden()
                checks = {"escape_returns_focus": True, "toggle": True, "full_height_drawer": True, "collapsible_groups": True}
            else:
                await expect(menu).to_be_hidden()
                await expect(nav).to_be_visible()
                study = page.locator('#site-nav button[aria-controls="nav-study"]')
                await expect(page.locator("#nav-study")).to_be_hidden()
                await study.click()
                await expect(study).to_have_attribute("aria-expanded", "true")
                await expect(page.locator("#nav-study")).to_be_visible()
                # Opening another group closes the first.
                tracks = page.locator('#site-nav button[aria-controls="nav-tracks"]')
                await tracks.click()
                await expect(study).to_have_attribute("aria-expanded", "false")
                await expect(page.locator("#nav-tracks")).to_be_visible()
                await page.screenshot(path=str(OUT / "desktop-navigation-open.png"), full_page=False)
                # Escape closes and returns focus.
                await page.keyboard.press("Escape")
                await expect(page.locator("#nav-tracks")).to_be_hidden()
                await expect(tracks).to_be_focused()
                # Keyboard: ArrowDown opens and moves focus into the panel; arrows move between items.
                await study.focus()
                await page.keyboard.press("ArrowDown")
                await expect(page.locator("#nav-study")).to_be_visible()
                await expect(page.locator('#nav-study a[href="/"]')).to_be_focused()
                await page.keyboard.press("ArrowDown")
                await expect(page.locator('#nav-study a[href="/practice"]')).to_be_focused()
                await page.keyboard.press("Escape")
                await expect(page.locator("#nav-study")).to_be_hidden()
                # Click outside closes.
                await study.click()
                await expect(page.locator("#nav-study")).to_be_visible()
                await page.mouse.click(width - 20, 700)
                await expect(page.locator("#nav-study")).to_be_hidden()
                # Active-section indicator on the home page.
                await expect(study).to_have_attribute("data-active", "true")
                checks = {"escape_returns_focus": True, "arrow_keys": True, "click_outside": True, "single_open_group": True, "active_section": True}
            checked = []
            for href in EXPECTED:
                await page.goto(BASE + "/", wait_until="domcontentloaded")
                await ready(page)
                await open_destination(page, href, mobile)
                destination = "/account?next=" + quote(href, safe="") if href in PROTECTED else href
                await page.wait_for_url(BASE + destination)
                await expect(page.locator("h1").first).to_be_visible()
                await ready(page)
                if mobile:
                    await expect(page.locator("#site-drawer")).to_be_hidden()
                    await expect(page.locator('button[aria-controls="site-drawer"]')).to_have_attribute("aria-expanded", "false")
                else:
                    await expect(page.locator("#site-nav")).to_be_visible()
                    await expect(page.locator('button[aria-controls="site-drawer"]')).to_be_hidden()
                    gid = GROUP_OF.get(href)
                    if gid and not destination.startswith("/account"):
                        await expect(page.locator(f'#site-nav button[aria-controls="nav-{gid}"]')).to_have_attribute("data-active", "true")
                assert await page.locator("body").evaluate("el => el.scrollWidth <= innerWidth"), f"Horizontal overflow: {width} {href}"
                checked.append({"href": href, "navigated": True, "nav_state_correct": True})
            # Account stays reachable from the header CTA.
            await page.goto(BASE + "/", wait_until="domcontentloaded")
            await ready(page)
            if mobile:
                await page.locator('button[aria-controls="site-drawer"]').click()
                await page.locator('#site-drawer a[href="/account"]').click()
            else:
                await page.locator('header a[href="/account"]').first.click()
            await page.wait_for_url(BASE + "/account")
            checked.append({"href": "/account", "navigated": True, "via": "drawer CTA" if mobile else "header CTA"})
            assert not errors, errors
            report.append({"width": width, "links": checked, "console_errors": errors, **checks})
            await page.close()
        await browser.close()
    (OUT / "navigation-results.json").write_text(json.dumps(report, indent=2))
    print(json.dumps(report, indent=2))

asyncio.run(main())
