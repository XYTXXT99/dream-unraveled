"""Run python3 tests/recover392.py with Playwright and optional CHROMIUM_PATH.

Exercise failed writes, page lifecycle events and reloads in a local copy of the
game. Only throwaway browser profiles and synthetic account slots are used.
"""
import os
from pathlib import Path

from playwright.sync_api import sync_playwright

import mobile36

mobile36.PROBE += """
window.saveQA = {
  run: seed => newRun(0,0,seed),
  daily: () => beginDaily('20261228'),
  resume: () => continueRun(),
  flush: () => flushSave392(),
  state: () => ({
    ordinary:profile.last?.seed??null, daily:profile.dailyLast?.seed??null,
    live:g?.seed??null, disk:JSON.parse(localStorage.getItem(SLOT))?.last?.seed??null,
    temporary:!!sessionStorage.getItem(SLOT+'.pending392'),
    ok:storageOk, locked:writeLock381
  }),
  switchSlot: id => sessionStorage.setItem(SESSION, JSON.stringify(id
    ? {player:'TEST'+id,slot:String(id).repeat(64),until:Date.now()+60000}
    : {guest:true})),
  corrupt: () => sessionStorage.setItem(SLOT+'.pending392',
    JSON.stringify({base:localStorage.getItem(SLOT),data:'{}'}))
};
"""

# Quota errors persist across a page reload unless the test disables them.
BLOCK_WRITES = """
window.blockDisk=true;window.blockTab=false;window.tabWrites=0;
const put=Storage.prototype.setItem;
Storage.prototype.setItem=function(k,v){
  if(k.startsWith('dream-unraveled.saves.1')&&!k.endsWith('.test')){
    if(this===localStorage&&blockDisk||this===sessionStorage&&blockTab)
      throw new DOMException('Simulated write failure','QuotaExceededError');
    if(this===sessionStorage)tabWrites++;
  }
  return put.call(this,k,v)
};
"""


def state(page):
    page.wait_for_function("phoneQA.state().loaded")
    return page.evaluate("saveQA.state()")


def reload_page(page):
    page.reload(wait_until='domcontentloaded')
    return state(page)


def check(browser, url):
    errors = []

    def guest(ctx, blocked=True):
        page = ctx.new_page()
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.set_default_timeout(10000)
        page.route('**/*', lambda r: r.continue_() if r.request.url.startswith(url) else r.abort())
        if blocked:
            page.add_init_script(BLOCK_WRITES)
        page.goto(url, wait_until='domcontentloaded')
        page.locator('#tryGame').tap()
        state(page)
        return page

    def phone():
        return browser.new_context(viewport={'width':390,'height':844}, has_touch=True,
                                   is_mobile=True, service_workers='block')

    with phone() as ctx:
        page = guest(ctx)
        ctx.set_offline(True)
        page.evaluate("saveQA.run('TEMP01');saveQA.daily()")
        assert state(page)['temporary'] and not state(page)['disk']
        ctx.set_offline(False)
        after = reload_page(page)
        assert after['ordinary'] == 'TEMP01' and after['daily'] == 'D20261228', after
        assert after['temporary'] and not after['ok']
        page.evaluate('saveQA.resume()')
        assert state(page)['live'] == 'TEMP01'
        page.evaluate("blockDisk=false;dispatchEvent(new Event('focus'))")
        after = state(page)
        assert after['disk'] == 'TEMP01' and after['ok'] and not after['temporary'], after
        assert reload_page(page)['daily'] == 'D20261228'
        print('Offline guest adventure and daily run survived a failed write and reload')

    with phone() as ctx:
        page = guest(ctx)
        page.evaluate("blockDisk=false;saveQA.run('NORMAL')")
        assert state(page)['disk'] == 'NORMAL' and page.evaluate('tabWrites') == 0
        page.evaluate("blockDisk=true;saveQA.run('RECENT')")
        assert state(page)['disk'] == 'NORMAL' and state(page)['temporary']
        page.evaluate("blockDisk=false;dispatchEvent(new Event('pagehide'))")
        assert state(page)['disk'] == 'RECENT' and not state(page)['temporary']
        page.evaluate("blockDisk=blockTab=true;saveQA.run('LATEST')")
        assert not page.evaluate('saveQA.flush()')
        assert page.evaluate('blockTab=false;saveQA.flush()')
        assert reload_page(page)['ordinary'] == 'LATEST'
        print('Normal writes, background retry, dual write failure and later recovery passed')

    with phone() as ctx:
        page = guest(ctx)
        page.evaluate("blockDisk=false;saveQA.run('FIRST');blockDisk=true;saveQA.run('SECOND')")
        other = guest(ctx, blocked=False)
        assert state(other)['ordinary'] == 'FIRST'
        other.evaluate("saveQA.run('THIRD')")
        assert not page.evaluate('saveQA.flush()') and state(page)['locked']
        after = reload_page(page)
        assert after['ordinary'] == after['disk'] == 'THIRD' and not after['temporary'], after
        page.evaluate('saveQA.corrupt()')
        assert reload_page(page)['ordinary'] == 'THIRD'
        print('Newer progress in another tab survived stale and corrupt temporary copies')

    with phone() as ctx:
        page = guest(ctx)
        page.evaluate("saveQA.run('GUEST')")
        for slot in (1, 2):
            page.evaluate("id=>saveQA.switchSlot(id)", slot)
            assert reload_page(page)['ordinary'] is None
            page.evaluate("seed=>saveQA.run(seed)", f'ACCOUNT{slot}')
        for slot, expected in [(1, 'ACCOUNT1'), (2, 'ACCOUNT2'), (0, 'GUEST')]:
            page.evaluate("id=>saveQA.switchSlot(id)", slot)
            assert reload_page(page)['ordinary'] == expected
        print('Guest and two synthetic account slots remained isolated')
    assert not errors, errors


def main(root):
    with mobile36.serve(root) as url, sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),
                                     args=['--no-sandbox','--disable-gpu'])
        try:
            check(browser, url)
        finally:
            browser.close()


if __name__ == '__main__':
    main(Path(__file__).resolve().parent.parent)
