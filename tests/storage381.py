"""Browser regression for a missing title cover, isolated guest saves and stale tabs.
Run python3 tests/storage381.py with Playwright and Chromium. This only serves
the local checkout and writes to a throwaway browser profile.
"""
from pathlib import Path
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from functools import partial
from threading import Thread
import json
import os
from playwright.sync_api import sync_playwright

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args):
        pass

root = Path(__file__).resolve().parent.parent
if not (root/'index.html').exists():
    root=Path('build').resolve()
http=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(root)))
Thread(target=http.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{http.server_port}/'
key='dream-unraveled.saves.1'
def see(page,title):
    page.wait_for_function("v=>document.getElementById('status').hidden&&document.querySelector('#dream')?.getAttribute('aria-label')?.includes(v)",arg=title)
    page.wait_for_timeout(250)

def read(page,k=key):
    return page.evaluate('k=>localStorage.getItem(k)',k)

def tap(p,x,y):
    b=p.locator('#dream').bounding_box()
    p.touchscreen.tap(b['x']+b['width']*x/1280,b['y']+b['height']*y/720)
    p.wait_for_timeout(240)

with sync_playwright() as pw:
    args={'args':['--no-sandbox','--disable-gpu']}
    if os.getenv('CHROMIUM_PATH'):
        args['executable_path']=os.getenv('CHROMIUM_PATH')
    browser=pw.chromium.launch(**args)
    try:
        ctx=browser.new_context(viewport={'width':844,'height':390},has_touch=True,is_mobile=True,service_workers='block')
        errors=[]
        ctx.on('page',lambda p:p.on('pageerror',lambda error:errors.append(str(error))))
        ctx.route('**/title.webp*',lambda r:r.abort())
        ctx.route('**/dream.woff2*',lambda r:r.abort())
        def guest():
            page=ctx.new_page()
            page.set_default_timeout(13000)
            page.goto(url,wait_until='domcontentloaded')
            page.locator('#tryGame').tap()
            see(page,'标题画面')
            return page
        first,older=guest(),guest()
        tap(first,291,354);see(first,'选择角色')
        tap(first,959,538);see(first,'游戏中')
        normal=read(first)
        assert json.loads(normal)['last']['live']
        print('Ready without network cover and custom font')
        tap(older,291,564);see(older,'菜单')
        tap(older,540,164)
        assert read(older)==normal
        print('Older tab did not replace the new save')
        older.close()
        first.reload(wait_until='domcontentloaded');see(first,'标题画面')
        tap(first,288,454);see(first,'菜单')
        tap(first,750,561);see(first,'游戏中')
        guestdata=json.loads(read(first))
        assert guestdata['dailyLast']['daily'] and guestdata['last']==json.loads(normal)['last']
        guestdata['dailyLast']['story']['book']=None
        raw=json.dumps(guestdata,ensure_ascii=False)
        first.evaluate('v=>localStorage.setItem(v[0],v[1])',[key,raw])
        first.reload(wait_until='domcontentloaded');see(first,'标题画面')
        assert read(first,key+'.recovery')==raw
        tap(first,290,333);see(first,'游戏中')
        first.keyboard.press('Escape');see(first,'暂停菜单')
        tap(first,920,471);see(first,'标题画面')
        restored=json.loads(read(first))
        assert restored['last']['seed']==guestdata['last']['seed'] and not restored.get('dailyLast')
        assert read(first,key+'.recovery')==raw
        assert not errors,errors
        print('Daily save isolated, normal adventure resumed and saved')
    finally:
        browser.close()
        http.shutdown()
