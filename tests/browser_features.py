"""Real signed-out integration + offline verification. Never creates an account or sends email/code."""
import asyncio,json,os,datetime
from pathlib import Path
from urllib.parse import quote
from playwright.async_api import async_playwright,expect
BASE=os.environ.get('BASE_URL','http://localhost:3272').rstrip('/')
OUT=Path(os.environ.get('QA_OUTPUT','/workspace/cse-qa/features-local'))
async def main():
 OUT.mkdir(parents=True,exist_ok=True);report={'base':BASE,'checks':[],'authenticated_live_workflows':'Not exercised: no real account credentials supplied; pure logic and rollback-only hosted RLS tests cover their contracts.'}
 async with async_playwright() as p:
  browser=await p.chromium.launch(channel='chrome',headless=True)
  context=await browser.new_context(viewport={'width':1280,'height':1000},device_scale_factor=1.5,permissions=['clipboard-read','clipboard-write'])
  page=await context.new_page();errors=[];console=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.on('console',lambda m:console.append(m.text) if m.type=='error' else None)
  for path in ['/mock','/practice?track=dict','/session/test','/review','/history','/drill']:
   r=await context.request.get(BASE+path,max_redirects=0);assert r.status in [307,308],(path,r.status);assert '/account?next='+quote(path,safe='') in r.headers['location'],r.headers
  assert (await context.request.post(BASE+'/api/runner',data={},headers={'Origin':BASE})).status==401
  assert (await context.request.post(BASE+'/api/daily',data={},headers={'Origin':BASE})).status==401
  report['checks'].append('Proxy rejects all protected routes and both answer/run endpoints while signed out')
  await page.goto(BASE+'/mock',wait_until='domcontentloaded');await expect(page.get_by_role('heading',name='Sign up to start your exam',exact=True)).to_be_visible();await page.screenshot(path=str(OUT/'required-signin.png'),full_page=True)
  await page.get_by_role('button',name='Create account',exact=True).click();await page.get_by_label('Username',exact=False).fill('reviewer_qa_2026');await expect(page.get_by_text('Available',exact=True)).to_be_visible(timeout=15000);await page.screenshot(path=str(OUT/'username-registration.png'),full_page=True)
  report['checks'].append('Required username form and real anonymous availability RPC work; no registration submitted')
  await page.get_by_role('button',name='FIL',exact=True).click();await expect(page.get_by_role('heading',name='Magparehistro upang simulan ang iyong pagsusulit')).to_be_visible();await page.reload(wait_until='domcontentloaded');await expect(page.locator('html')).to_have_attribute('lang','fil');await page.screenshot(path=str(OUT/'filipino.png'),full_page=True);await page.get_by_role('button',name='EN',exact=True).click()
  report['checks'].append('Filipino interface and persisted EN/FIL preference')
  await page.goto(BASE+'/daily',wait_until='domcontentloaded');await expect(page.get_by_role('heading',name='Daily question',exact=True)).to_be_visible();await expect(page.get_by_text('Sign up to answer today’s question',exact=True)).to_be_visible();assert await page.locator('fieldset').count()==0;await page.get_by_role('button',name='Share daily question').click();assert await page.evaluate('navigator.clipboard.readText()')==BASE+'/daily';await page.screenshot(path=str(OUT/'daily-question-streak.png'),full_page=True)
  image=await context.request.get(BASE+'/daily/opengraph-image');assert image.status==200;assert image.headers['content-type'].startswith('image/png');(OUT/'daily-og.png').write_bytes(await image.body());report['checks'].append('Public deterministic daily prompt, gated answering, real clipboard sharing and OG image')
  await page.goto(BASE+'/',wait_until='domcontentloaded');await expect(page.get_by_role('heading',name='Drill my weak topics',exact=True)).to_be_visible();await page.screenshot(path=str(OUT/'home-study-tools.png'),full_page=True)
  await page.goto(BASE+'/drill',wait_until='domcontentloaded');await expect(page.get_by_role('heading',name='Sign up to start your exam',exact=True)).to_be_visible();await page.screenshot(path=str(OUT/'weak-drill-signin.png'),full_page=True)
  await page.goto(BASE+'/bank',wait_until='domcontentloaded');await expect(page.get_by_text('Public preview: 8 sample questions, without answers.',exact=False)).to_be_visible();await page.locator('details').first.evaluate('e=>e.open=true');assert await page.get_by_text('Correct answer',exact=True).count()==0;report['checks'].append('Public question preview has no revealed answer key')
  await page.goto(BASE+'/leaderboard',wait_until='domcontentloaded');await page.get_by_label('Organization / school',exact=True).fill('qa unjoined school');await page.get_by_role('button',name='View organization board').click();await expect(page.get_by_text('Showing 0 opted-in members for qa unjoined school.',exact=True)).to_be_visible();await page.screenshot(path=str(OUT/'organization-leaderboard.png'),full_page=True);report['checks'].append('Real public aggregate RPC returns no fabricated members or scores')
  await page.goto(BASE+'/exam-day',wait_until='domcontentloaded');first=page.get_by_role('checkbox').first;await first.check();await page.reload(wait_until='domcontentloaded');await expect(page.get_by_role('checkbox').first).to_be_checked();await page.screenshot(path=str(OUT/'exam-day-cse.png'),full_page=True);await page.get_by_role('button',name='FIL',exact=True).click();await expect(page.get_by_text('Magdala ng mga itim na bolpen at ng iyong orihinal na balidong ID.',exact=True)).to_be_visible();await page.screenshot(path=str(OUT/'exam-day-filipino.png'),full_page=True);await page.get_by_role('button',name='EN',exact=True).click();await page.get_by_role('button',name='DICT checklist',exact=True).click();await expect(page.get_by_text('Current DICT exam-day rules could not be verified from the official portal. These are questions to confirm, NOT official requirements.',exact=True)).to_be_visible();await page.screenshot(path=str(OUT/'exam-day-dict-unverified.png'),full_page=True);await page.emulate_media(media='print');await page.pdf(path=str(OUT/'exam-day-print.pdf'));await page.emulate_media(media='screen');report['checks'].append('Checkable local persistence, print layout, official citations and explicit DICT unverified notices')
  await page.goto(BASE+'/learn/numerical',wait_until='domcontentloaded');await page.evaluate('navigator.serviceWorker.ready');await page.wait_for_function('navigator.serviceWorker.controller !== null',timeout=60000)
  cached=await page.evaluate('async()=>{const c=await caches.open("kaya-public-review-v2");return (await c.keys()).map(r=>new URL(r.url).pathname)}');assert '/learn/numerical'in cached;assert not any(any(x==p or x.startswith(p+'/') for p in ['/account','/practice','/session','/mock','/api']) for x in cached);report['cached_entries']=len(cached)
  report['online_console_errors']=console.copy();assert not console,console
  await context.set_offline(True);await page.reload(wait_until='domcontentloaded');await expect(page.locator('main h1')).to_be_visible();await expect(page.get_by_text('Offline review:',exact=False)).to_be_visible();await page.screenshot(path=str(OUT/'offline-lesson.png'),full_page=True)
  await page.goto(BASE+'/mock',wait_until='domcontentloaded');await expect(page.get_by_role('heading',name='Your offline study desk')).to_be_visible();assert '/offline'in page.url;await page.screenshot(path=str(OUT/'offline-protected-boundary.png'),full_page=True);report['checks'].append('Network-disabled lesson reload works; private exam navigation redirects to public offline guide, never a cached exam')
  await context.set_offline(False);await page.goto(BASE+'/',wait_until='domcontentloaded');await expect(page.get_by_text('Offline review:',exact=False)).to_have_count(0);assert not errors,errors;report['page_errors']=errors;report['offline_console_network_errors']=console[len(report['online_console_errors']):]
  await browser.close()
 (OUT/'features-results.json').write_text(json.dumps(report,indent=2));print(json.dumps(report,indent=2))
asyncio.run(main())
