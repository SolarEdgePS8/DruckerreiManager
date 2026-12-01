from pathlib import Path
import os
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 for width,height,gl in [(1440,900,True),(390,844,True),(360,800,False)]:
  b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--disable-dev-shm-usage','--enable-unsafe-swiftshader']+([] if gl else ['--disable-webgl']))
  p=b.new_page(viewport={'width':width,'height':height},is_mobile=width<500,has_touch=width<500)
  p.set_default_timeout(5000)
  errors=[]
  p.on('pageerror',lambda e: errors.append(str(e)))
  p.goto((Path(__file__).resolve().parents[1]/'index.html').as_uri())
  act=lambda a:p.locator('[data-act="'+a+'"]:visible').first
  act('new').click()
  p.locator('#new-form input').fill('Testwerk')
  p.locator('#new-form button').click()
  act('rent-first').click()
  pages=['hall','desk','layout','machines','staff','warehouse','regions','market','money']
  over=[]
  for key in pages:
   tab=p.locator('button[data-act=tab][data-key="'+key+'"]:visible').first
   if not tab.count(): act('detail-nav').click()
   p.locator('button[data-act=tab][data-key="'+key+'"]:visible').first.click()
   if p.evaluate('document.documentElement.scrollWidth>innerWidth'): over.append(key)
  p.locator('#game-head [data-act=speed][data-key="1"]').click()
  t=p.evaluate('g.t')
  p.wait_for_timeout(900)
  assert p.evaluate('g.t')>t
  act('save').click()
  p.locator('#save-form input').fill('Testschicht')
  p.locator('#save-form button').click()
  p.reload()
  act('load').click()
  act('load-slot').click()
  assert p.locator('#company-title').inner_text().lower().find('testwerk')>=0
  assert not errors, errors
  assert not over, over
  assert p.evaluate("!!document.querySelector('#factory').getContext('webgl')")==gl
  print(width,'webgl',gl,'errors',errors,'overflow',over,flush=True)
  b.close()
