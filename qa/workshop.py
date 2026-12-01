"""Smoke-test the unpacked single-document release in Chromium."""
import os
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 for width in (1440,390,360):
  b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),args=['--no-sandbox','--enable-unsafe-swiftshader']+(['--disable-webgl'] if width==360 else []))
  p=b.new_page(viewport={'width':width,'height':844},has_touch=width<500,is_mobile=width<500)
  errors=[]
  p.on('pageerror',lambda e: errors.append(str(e)))
  p.goto(Path(sys.argv[1]).resolve().as_uri())
  assert p.locator('iframe,#scene').count()==0
  p.locator('[data-act=new]').click();p.locator('#new-form button').click()
  p.locator('[data-act=rent-first]').first.click()
  p.locator('[data-key=director]').click();p.locator('[data-key=negotiate]').click()
  assert p.evaluate('g.cash')==8150
  p.locator('#navsaves').click();p.locator('#manualsave').click();p.reload()
  p.locator('[data-act=new]').click();assert p.evaluate('g.cash')==8150
  assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
  assert not errors,errors
  print('PASS native ZIP game',width,flush=True);b.close()
