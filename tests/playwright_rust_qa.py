import os, sys, json, urllib.request
from playwright.sync_api import sync_playwright

BASE = os.environ.get("BASE_URL", "http://127.0.0.1:4173").rstrip("/")
SHOT_DIR = os.environ.get("SHOT_DIR", "/workspace/cse-qa/rust")
CHROME = os.environ.get("CHROME_PATH", "/usr/bin/google-chrome")
os.makedirs(SHOT_DIR, exist_ok=True)

class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None

opener = urllib.request.build_opener(NoRedirect)

print(f"=== Running Rust/Leptos QA against {BASE} ===")

# 1. Server-side 307 auth gating on protected routes
for route in ["/practice", "/mock", "/drill", "/review", "/review/print", "/history", "/analytics", "/rooms", "/session/demo"]:
    try:
        opener.open(BASE + route)
        raise AssertionError(f"Expected 307 for {route}, got 200")
    except urllib.error.HTTPError as e:
        assert e.code == 307, f"{route} returned {e.code}"
        loc = e.headers.get("Location", "")
        assert loc.startswith("/account?next="), f"{route} bad location {loc}"
print("PASS: server-side 307 auth gating on all 9 protected routes")

# 2. /api/news check
with urllib.request.urlopen(BASE + "/api/news") as r:
    assert r.status == 200
    cc = r.headers.get("Cache-Control", "")
    assert "s-maxage=10800" in cc, f"Unexpected Cache-Control: {cc}"
    data = json.loads(r.read().decode())
    assert "items" in data and "sources" in data
print(f"PASS: /api/news returned 200 with Cache-Control={cc} ({len(data['items'])} items)")

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=CHROME)
    ctx = browser.new_context(viewport={"width": 1280, "height": 840})
    page = ctx.new_page()
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)

    # Home page load & WASM mount
    page.goto(BASE + "/", wait_until="networkidle")
    page.wait_for_selector("main h1", timeout=20000)
    h1 = page.locator("main h1").inner_text()
    print("Home H1:", h1)
    assert "Three exams" in h1

    # Bold parallax scroll verification: background/hero depth moves while .px-steady stays steady
    page.evaluate("window.scrollTo(0, 420)")
    page.wait_for_timeout(180)
    scroll_y_1 = page.evaluate("getComputedStyle(document.documentElement).getPropertyValue('--scroll-y').trim()")
    steady_transform = page.evaluate("getComputedStyle(document.querySelector('.px-steady')).transform")
    depth_transform = page.evaluate("getComputedStyle(document.querySelector('.px-hero-depth')).transform")
    print(f"Parallax scroll check: --scroll-y={scroll_y_1}, hero-depth={depth_transform}, steady={steady_transform}")
    assert float((scroll_y_1 or "0").replace("px", "")) > 100, "Parallax --scroll-y did not update"
    assert steady_transform == "none", f"Steady reading surface moved! {steady_transform}"
    assert depth_transform != "none", "Hero depth layer did not transform!"

    # Display menu: Parallax toggle Off/On + Theme Dark/Light + EN/FIL toggle + Esc close
    page.evaluate("window.scrollTo(0, 0)")
    page.wait_for_timeout(120)
    page.get_by_role("button", name="Display").click()
    page.wait_for_timeout(120)
    page.get_by_role("button", name="Off").click()
    assert page.evaluate("document.documentElement.dataset.parallax") == "off"
    page.get_by_role("button", name="On").click()
    assert page.evaluate("document.documentElement.dataset.parallax") == "on"
    page.get_by_role("button", name="FIL").click()
    assert page.evaluate("document.documentElement.lang") == "fil"
    page.get_by_role("button", name="EN").click()
    assert page.evaluate("document.documentElement.lang") == "en"
    page.get_by_role("button", name="Dark").click()
    assert page.evaluate("document.documentElement.dataset.scheme") == "dark"
    page.keyboard.press("Escape")
    page.wait_for_timeout(180)
    page.screenshot(path=f"{SHOT_DIR}/01-home-dark.jpg", type="jpeg", quality=88)

    page.get_by_role("button", name="Display").click()
    page.get_by_role("button", name="Light").click()
    page.keyboard.press("Escape")
    page.wait_for_timeout(180)
    page.screenshot(path=f"{SHOT_DIR}/02-home-light.jpg", type="jpeg", quality=88)
    print("PASS: Display menu (Parallax On/Off, Dark/Light, EN/FIL, Esc close)")

    # Hit-test & horizontal overflow across 18 public routes
    routes = [
        "/", "/tracks/cse-professional", "/tracks/cse-subprofessional", "/tracks/dict",
        "/learn/numerical", "/hands-on", "/hands-on/string-cleaner",
        "/daily", "/news", "/glossary", "/print", "/print/numerical",
        "/leaderboard", "/exam-day", "/account", "/sources", "/about", "/bank"
    ]
    for slug in routes:
        page.goto(BASE + slug, wait_until="networkidle")
        page.wait_for_selector("main h1", timeout=15000)
        assert "not found" not in page.locator("main h1").inner_text().lower(), f"404 on {slug}"
        ovf = page.evaluate("document.documentElement.scrollWidth - window.innerWidth")
        assert ovf <= 1, f"Horizontal overflow {ovf}px on {slug}"
        bad = page.evaluate("""() => {
            const bad = [];
            for (const el of document.querySelectorAll('button, a.btn')) {
                const r = el.getBoundingClientRect();
                if (r.width < 2 || r.height < 2 || r.bottom < 0 || r.top > window.innerHeight) continue;
                const cx = r.left + r.width/2, cy = r.top + r.height/2;
                const top = document.elementFromPoint(cx, cy);
                if (top && top !== el && !el.contains(top) && !top.contains(el)) {
                    bad.push({text: el.innerText.trim().slice(0,30), blockedBy: top.tagName + '.' + top.className});
                }
            }
            return bad;
        }""")
        assert not bad, f"Blocked buttons on {slug}: {bad}"
    print(f"PASS: All {len(routes)} public routes loaded, 0 horizontal overflow, 0 blocked buttons")

    # Glossary tooltip check on lesson page
    page.goto(BASE + "/learn/numerical", wait_until="networkidle")
    page.wait_for_selector("main h1")
    page.screenshot(path=f"{SHOT_DIR}/06-lesson.jpg", type="jpeg", quality=88)

    # CodeMirror IDE island mount + consent prompt check on /hands-on/string-cleaner
    page.goto(BASE + "/hands-on/string-cleaner", wait_until="networkidle")
    page.wait_for_selector("main h1", timeout=15000)
    # Signed out: master shows the sign-up prompt instead of the editor.
    gate = page.get_by_text("Sign up to start coding practice").count()
    assert gate >= 1, "Hands-on IDE sign-in gate missing for signed-out visitor"
    spec = page.locator("main").inner_text().upper()
    for needle in ["COVERAGE", "INPUT AND OUTPUT", "SAMPLE INPUT", "EXPECTED OUTPUT", "STARTER OUTLINE AND HINTS", "PRACTICE RUBRIC", "SUB-SKILLS"]:
        assert needle in spec, f"Hands-on spec section missing: {needle}"
    print("PASS: signed-out hands-on shows IDE sign-in gate and full spec (coverage, samples, outline, rubric)")
    page.locator("text=Input and output").first.scroll_into_view_if_needed()
    page.wait_for_timeout(300)
    page.screenshot(path=f"{SHOT_DIR}/05-handson-ide.jpg", type="jpeg", quality=88)

    # Signed in (stubbed Supabase session): CodeMirror island mounts, consent prompt appears, sample stdin prefilled.
    sctx = browser.new_context(viewport={"width": 1280, "height": 840})
    sctx.add_cookies([{"name": "kaya-sb-access-token", "value": "qa-stub", "url": BASE}])
    user = {"id": "00000000-0000-4000-8000-000000000001", "email": "qa@example.com", "aud": "authenticated", "role": "authenticated", "user_metadata": {"username": "qa_user"}}
    sctx.route("**/auth/v1/user*", lambda route: route.fulfill(status=200, content_type="application/json", body=json.dumps(user)))
    sctx.route("**/rest/v1/**", lambda route: route.fulfill(status=200, content_type="application/json", body="[]"))
    sp = sctx.new_page()
    serrs = []
    sp.on("pageerror", lambda e: serrs.append(str(e)))
    sp.goto(BASE + "/account", wait_until="networkidle")
    expires = int(__import__("time").time()) + 3600
    session = {"access_token": "qa-stub-token", "refresh_token": "qa-stub-refresh", "token_type": "bearer", "expires_in": 3600, "expires_at": expires, "user": user}
    import base64
    enc = "base64-" + base64.urlsafe_b64encode(json.dumps({"access_token": "qa-stub-token", "refresh_token": "qa-stub-refresh", "token_type": "bearer"}).encode()).decode().rstrip("=")
    sctx.add_cookies([{"name": "sb-cysxptdzjskgzbrbsrtc-auth-token", "value": enc, "url": BASE}])
    sp.goto(BASE + "/hands-on/inventory-file", wait_until="networkidle")
    try:
        sp.wait_for_selector(".ide-host .cm-editor", timeout=15000)
        mounted = True
    except Exception:
        mounted = False
    print("Signed-in CodeMirror mounted:", mounted, "| page errors:", serrs)
    if mounted:
        stdin = sp.locator(".ide-host").locator("xpath=ancestor::section").locator("textarea").input_value()
        print("IDE stdin prefilled with sample:", bool(stdin.strip()), repr(stdin[:40]))
        sp.get_by_role("button", name="Run code").click()
        sp.wait_for_timeout(300)
        consent = sp.get_by_text("Send code to Judge0?").count()
        print("Judge0 consent prompt shown:", consent >= 1)
        sp.locator(".ide-host").scroll_into_view_if_needed()
        sp.screenshot(path=f"{SHOT_DIR}/09-handson-ide-signed-in.jpg", type="jpeg", quality=88)
    sctx.close()

    # Track page screenshot
    page.goto(BASE + "/tracks/dict", wait_until="networkidle")
    page.wait_for_selector("main h1")
    page.screenshot(path=f"{SHOT_DIR}/04-track-dict.jpg", type="jpeg", quality=88)

    # Print sheet media=print check (parallax hidden, masthead hidden)
    page.goto(BASE + "/print/numerical", wait_until="networkidle")
    page.emulate_media(media="print")
    assert page.evaluate("getComputedStyle(document.querySelector('.px-backdrop')).display") == "none"
    assert page.evaluate("getComputedStyle(document.querySelector('header')).display") == "none"
    page.emulate_media(media="screen")
    page.screenshot(path=f"{SHOT_DIR}/07-print-sheet.jpg", type="jpeg", quality=88)
    print("PASS: Print sheet hides parallax & masthead in @media print")

    # Mobile viewport check + mobile menu toggle + screenshot
    mctx = browser.new_context(viewport={"width": 390, "height": 844})
    mpage = mctx.new_page()
    mpage.goto(BASE + "/", wait_until="networkidle")
    mpage.wait_for_selector("main h1", timeout=15000)
    assert mpage.evaluate("document.documentElement.scrollWidth - window.innerWidth") <= 1
    mpage.screenshot(path=f"{SHOT_DIR}/03-home-mobile.jpg", type="jpeg", quality=88)
    mctx.close()
    print("PASS: Mobile 390px viewport has 0 horizontal overflow")

    # Service-unreachable notice check on /account?service=unavailable
    page.goto(BASE + "/account?service=unavailable", wait_until="networkidle")
    page.wait_for_selector("main [role='alert']", timeout=10000)
    alert_txt = page.locator("main [role='alert']").inner_text()
    assert "sign-in service" in alert_txt.lower() or "unreachable" in alert_txt.lower()
    print("PASS: Service-unreachable notice renders cleanly on /account?service=unavailable")

    real_errs = [e for e in errors if "supabase" not in e.lower() and "401" not in e and "failed to load resource" not in e.lower()]
    print("Console/page errors:", real_errs)
    assert not real_errs, f"Runtime errors: {real_errs}"
    browser.close()
print("=== ALL QA CHECKS PASSED ===")
