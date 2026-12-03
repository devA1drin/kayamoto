"""Display menu, glossary tooltips and printable packs on public pages (desktop mouse + mobile touch).
BASE_URL=... python3 tests/browser_display.py   (exit 1 on any failure)"""
import asyncio, json, os, subprocess, sys, tempfile
from playwright.async_api import async_playwright

BASE = os.environ.get("BASE_URL", "http://127.0.0.1:3210").rstrip("/")
fails = []

def check(ok, msg):
    print(("  PASS " if ok else "  FAIL ") + msg)
    if not ok:
        fails.append(msg)

async def hit(page, loc):
    await loc.scroll_into_view_if_needed()
    box = await loc.bounding_box()
    return bool(box) and await page.evaluate(
        "([x,y,el])=>{const t=document.elementFromPoint(x,y);return !!t&&(t===el||el.contains(t))}",
        [box["x"] + box["width"] / 2, box["y"] + box["height"] / 2, await loc.element_handle()])

async def press(page, loc, mobile):
    ok = await hit(page, loc)
    await (loc.tap(timeout=5000) if mobile else loc.click(timeout=5000))
    return ok

async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch(channel="chrome", headless=True)
        for name, vp, mobile in [("desktop", {"width": 1280, "height": 900}, False), ("mobile", {"width": 390, "height": 844}, True)]:
            print(name)
            ctx = await browser.new_context(viewport=vp, service_workers="block", has_touch=mobile, is_mobile=mobile)
            page = await ctx.new_page(); errors = []
            page.on("pageerror", lambda e: errors.append(str(e)[:200]))
            await page.goto(BASE + "/glossary", wait_until="networkidle")
            toggle = page.locator(".display-toggle")
            check(await press(page, toggle, mobile), "Display button receives the click")
            panel = page.locator(".display-panel")
            box = await panel.bounding_box()
            check(bool(box) and box["x"] >= 0 and box["x"] + box["width"] <= vp["width"] + 1, "display panel fits the viewport")
            check(await press(page, panel.locator("button", has_text="Dark"), mobile), "Dark receives the click")
            check(await page.evaluate("document.documentElement.dataset.scheme") == "dark", "dark theme applied")
            await press(page, panel.get_by_role("button", name="Large", exact=True), mobile)
            await press(page, panel.locator("button", has_text="Easy-read"), mobile)
            await page.keyboard.press("Escape")
            check(await panel.count() == 0, "Esc closes the display menu")
            await page.reload(wait_until="networkidle")
            data = await page.evaluate("({...document.documentElement.dataset})")
            check(data.get("scheme") == "dark" and data.get("size") == "large" and data.get("font") == "readable", "display choices survive a reload")
            check(await page.evaluate("document.documentElement.scrollWidth - document.documentElement.clientWidth") <= 0, "no horizontal overflow in dark/large")
            await press(page, toggle, mobile); await press(page, panel.locator("button", has_text="Reset display"), mobile)
            check(await page.evaluate("document.documentElement.dataset.theme") == "light", "reset returns to light")
            await page.goto(BASE + "/learn/numerical", wait_until="networkidle")
            term = page.locator(".term-btn").first
            check(await page.locator(".term-btn").count() > 0, "lesson has glossary terms")
            check(await press(page, term, mobile), "glossary term receives the tap/click")
            tip = page.locator(".term-tip").first
            check(await tip.is_visible(), "tooltip opens")
            tb = await tip.bounding_box()
            check(bool(tb) and tb["x"] >= 0 and tb["x"] + tb["width"] <= vp["width"] + 1, "tooltip fits the viewport")
            await page.keyboard.press("Escape")
            check(not await tip.is_visible(), "Esc hides the tooltip")
            check(not errors, "no page errors " + json.dumps(errors[:3]))
            await ctx.close()
        ctx = await browser.new_context(service_workers="block"); page = await ctx.new_page()
        for subject in ["verbal-en", "numerical", "general-info"]:
            await page.goto(BASE + f"/print/{subject}", wait_until="networkidle")
            await page.emulate_media(media="print")
            pdf = os.path.join(tempfile.gettempdir(), f"kaya-print-{subject}.pdf")
            await page.pdf(path=pdf, format="A4")
            info = subprocess.run(["pdfinfo", pdf], capture_output=True, text=True).stdout
            pages = next((int(l.split()[-1]) for l in info.splitlines() if l.startswith("Pages")), 0)
            check(1 <= pages <= 2, f"/print/{subject} prints on {pages} A4 page(s)")
            await page.emulate_media(media="screen")
        await browser.close()
    print("FAILURES:", fails)
    sys.exit(1 if fails else 0)

asyncio.run(main())
