"""Fresh guest end-to-end regression. BASE_URL defaults to a local production build."""
import asyncio,json,os
from pathlib import Path
from playwright.async_api import async_playwright,expect
BASE=os.environ.get('BASE_URL','http://localhost:3260').rstrip('/')
OUT=Path(os.environ.get('QA_OUTPUT','/workspace/cse-qa/news-local'))
async def main():
 OUT.mkdir(parents=True,exist_ok=True);result={'base':BASE,'story':'Home/menu → cached official-domain news → agency/scope filters; signed-out mock → required-account redirect','mock':[]}
 async with async_playwright() as p:
  b=await p.chromium.launch(channel='chrome',headless=True)
  context=await b.new_context(viewport={'width':1280,'height':960},device_scale_factor=2)
  page=await context.new_page();errors=[]
  page.on('pageerror',lambda e:errors.append(str(e)));page.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
  await page.goto(BASE+'/news',wait_until='domcontentloaded');await expect(page.get_by_role('heading',name='Bulletin board',exact=True)).to_be_visible()
  await expect(page.locator('[data-news-item]').first).to_be_visible(timeout=30000)
  response=await page.request.get(BASE+'/api/news');assert response.status==200;report=await response.json();assert report['counts']['examRelevant']>0
  assert all(i['sourceDomain']=='csc.gov.ph' or i['sourceDomain'].endswith('.csc.gov.ph') or i['sourceDomain']=='dict.gov.ph' or i['sourceDomain'].endswith('.dict.gov.ph') for i in report['items'])
  assert await page.get_by_text('Last checked',exact=False).count()>0
  await page.get_by_role('button',name='DICT',exact=True).click();assert all(x=='dict' for x in await page.locator('[data-news-item]').evaluate_all("els=>els.map(e=>e.dataset.agency)"))
  await page.get_by_role('checkbox',name='All agency news',exact=False).check();assert await page.locator('[data-news-item]').count()>0
  await page.get_by_role('button',name='CSE · CSC',exact=True).click();assert all(x=='cse' for x in await page.locator('[data-news-item]').evaluate_all("els=>els.map(e=>e.dataset.agency)"))
  await page.get_by_role('checkbox',name='All agency news',exact=False).uncheck();await page.get_by_role('button',name='Both agencies',exact=True).click()
  await page.evaluate('document.fonts.ready');await page.screenshot(path=str(OUT/'news.png'),full_page=True)
  assert (await page.request.get(BASE+'/api/cron/news')).status==401
  await page.goto(BASE,wait_until='domcontentloaded');assert await page.locator('section[aria-label="Latest examination bulletins"] [data-news-item]').count()==min(3,report['counts']['examRelevant'])
  for width in [375,1280]:
   await page.set_viewport_size({'width':width,'height':960});await page.goto(BASE+'/mock',wait_until='domcontentloaded')
   await expect(page.get_by_role('heading',name='Sign up to start your exam',exact=True)).to_be_visible()
   assert '/account?next=%2Fmock' in page.url
   result['mock'].append({'width':width,'signed_out_redirect':True,'authenticated_timer_geometry':'previous release verified; requires a real signed-in account for this release'})
   await page.screenshot(path=str(OUT/f'mock-{width}.png'),full_page=True)
  await page.set_viewport_size({'width':375,'height':844});await page.goto(BASE+'/news?agency=dict',wait_until='domcontentloaded');await expect(page.get_by_role('button',name='DICT',exact=True)).to_have_attribute('aria-pressed','true')
  await page.locator('button[aria-controls="site-drawer"]').click();res=page.locator('button[aria-controls="drawer-resources"]')
  if await res.get_attribute('aria-expanded')!='true': await res.click()
  await expect(page.locator('#site-drawer a[href="/news"]')).to_be_visible();await page.locator('#site-drawer a[href="/news"]').click();await expect(page.locator('#site-drawer')).to_be_hidden()
  assert not errors,errors
  result['console_errors']=errors;result['counts']=report['counts'];result['sources']=report['sources'];result['checkedAt']=report['checkedAt'];result['newest']=report['items'][:3]
  (OUT/'news-mock-results.json').write_text(json.dumps(result,indent=2));print(json.dumps(result,indent=2));await b.close()
asyncio.run(main())
