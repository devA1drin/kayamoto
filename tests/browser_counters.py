"""Counter UI QA. MOCK_COUNTERS=1 uses no real writes. Live mode records ONE actual QA browser.
Same-browser reload must not record another visitor. No IDs or hashes are saved in the QA report.
"""
import asyncio,json,os
from pathlib import Path
from playwright.async_api import async_playwright,expect
BASE=os.environ.get("BASE_URL","http://127.0.0.1:3240").rstrip("/")
OUT=Path(os.environ.get("QA_OUTPUT","/workspace/cse-qa/counters"))
MOCK=os.environ.get("MOCK_COUNTERS")=="1"
COUNTS={"unique_visitors":12,"visitors_today":3,"accounts_created":2,"day":"2026-11-10","tracking_since":"2026-11-10"}
async def main():
 OUT.mkdir(parents=True,exist_ok=True)
 async with async_playwright() as p:
  browser=await p.chromium.launch(channel="chrome",headless=True)
  page=await browser.new_page(viewport={"width":1280,"height":1000})
  writes=[];errors=[]
  page.on("pageerror",lambda error:errors.append(str(error)))
  page.on("request",lambda request:writes.append(request) if request.url.endswith("/rpc/record_site_visit") else None)
  if MOCK:
   async def mock(route):
    await route.fulfill(json=COUNTS if route.request.url.endswith("/get_site_counters") else True,headers={"access-control-allow-origin":"*"})
   await page.route("https://*.supabase.co/rest/v1/rpc/*site*",mock)
  await page.goto(BASE+"/",wait_until="networkidle")
  desk=page.locator('[data-site-counter="desk"]');footer=page.locator('[data-site-counter="footer"]')
  await expect(desk).to_be_visible();await expect(footer).to_be_visible()
  first={"unique_visitors":int(await desk.get_attribute("data-visitors")),"accounts_created":int(await desk.get_attribute("data-accounts"))}
  await expect(desk).to_contain_text("unique browsers today")
  assert len(writes)==1,len(writes)
  raw=await page.evaluate("JSON.parse(localStorage.getItem('kaya:visitor:v1')).id")
  request=writes[0];payload=request.post_data_json
  assert set(payload)=={"p_visitor_hash"} and len(payload["p_visitor_hash"])==64
  assert raw not in request.post_data and "authorization" not in request.headers
  await page.reload(wait_until="networkidle")
  desk=page.locator('[data-site-counter="desk"]')
  await expect(desk).to_be_visible()
  second={"unique_visitors":int(await desk.get_attribute("data-visitors")),"accounts_created":int(await desk.get_attribute("data-accounts"))}
  assert first["unique_visitors"]==second["unique_visitors"],(first,second)
  assert len(writes)==1,"Reload sent a duplicate visitor request"
  duplicate=None
  if not MOCK:
   duplicate=await page.evaluate("""async data => {
    const response=await fetch(data.url,{method:'POST',headers:{apikey:data.key,'Content-Type':'application/json'},credentials:'omit',referrerPolicy:'no-referrer',body:JSON.stringify(data.body)});
    if(!response.ok)throw new Error('Duplicate request failed');return response.json();
   }""",{"url":request.url,"key":request.headers["apikey"],"body":payload})
   assert duplicate is False,"Server counted the same hash twice"
  await page.screenshot(path=str(OUT/"counters.png"),full_page=True)
  await page.set_viewport_size({"width":375,"height":900})
  await expect(desk).to_be_visible()
  assert await page.locator("body").evaluate("el => el.scrollWidth <= innerWidth")
  await page.screenshot(path=str(OUT/"counters-mobile.png"),full_page=True)
  assert not errors,errors
  result={"base":BASE,"mocked":MOCK,"first_visit":first,"second_visit":second,"same_day_unique_unchanged":True,"app_visitor_requests_across_two_visits":1,"server_duplicate_inserted":duplicate,"no_raw_id_or_session_in_request":True,"browser_errors":errors}
  await page.close()
  if MOCK:
   page=await browser.new_page()
   async def fail(route):
    await route.fulfill(status=503,json={"message":"Unavailable"},headers={"access-control-allow-origin":"*"})
   await page.route("https://*.supabase.co/rest/v1/rpc/*site*",fail)
   await page.goto(BASE+"/",wait_until="networkidle")
   await expect(page.locator('[data-site-counter]')).to_have_count(0)
   result["hidden_on_failure"]=True
   await page.close()
  await browser.close()
 (OUT/"counter-results.json").write_text(json.dumps(result,indent=2));print(json.dumps(result,indent=2))
asyncio.run(main())
