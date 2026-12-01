"""Run against the bundled plaintext release before encryption."""
import os
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

url = Path(sys.argv[1]).resolve().as_uri()
with sync_playwright() as pw:
 for width in (1440,390,360):
  browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'), args=['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']+(['--disable-webgl'] if width==360 else []))
  p=browser.new_page(viewport={'width':width,'height':844},has_touch=width<500,is_mobile=width<500)
  p.set_default_timeout(10000)
  errors=[]
  p.on('pageerror',lambda e: errors.append(str(e)))
  p.goto(url)
  def enter():
   p.locator('#navworkshop').click()
   return p.frame_locator('#workshop-frame')
  f=p.frame_locator('#workshop-frame')
  f.locator('[data-act=new]').click()
  f.locator('#new-form input').fill('Papierwerk')
  f.locator('#new-form button').click()
  f.locator('[data-act=rent-first]').first.click()
  p.wait_for_function('s.cash===35000 && s.workshop.sites.length===1')
  f.locator('[data-act=career-dividend]').click()
  p.wait_for_function('s.cash===36000 && s.workshop.careerDividend===1000')
  f.locator('[data-act=tab][data-key=director]').click()
  f.locator('[data-act=director-ceo][data-key=negotiate]').click()
  p.wait_for_function('s.mgmt.trust===95 && s.cash===35400')
  for key in ['studio','desk','layout','machines','staff','warehouse','regions','market','money','hall']:
   target=f.locator('[data-act=tab][data-key="'+key+'"]:visible').first
   if not target.count(): f.locator('#detail-toggle').click()
   target.click()
   assert target.evaluate('()=>document.documentElement.scrollWidth<=innerWidth+1'),(key,width)
  f.locator('#game-head [data-act=speed][data-key="1"]').click()
  p.wait_for_timeout(800)
  p.locator('#workshop-back').click()
  p.wait_for_function('!document.querySelector("dialog").open && s.workshop.t>0')
  cash=p.evaluate('s.cash')
  p.reload()
  f=p.frame_locator("#workshop-frame")
  f.locator("[data-act=new]").click()
  f.locator('#play-view').wait_for()
  assert p.evaluate('s.cash')==cash
  p.locator('#workshop-back').click()
  p.locator('#openprofiles').click()
  p.locator('#username').fill('Separates Werk')
  p.locator('#createprofile').click()
  assert p.evaluate('s.workshop==null && s.cash===45000')
  assert not errors,errors
  print('PASS career workshop',width,flush=True)
  browser.close()
