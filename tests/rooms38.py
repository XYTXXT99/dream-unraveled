"""Touch regression for the room encounters (Python + Playwright + Chromium).

Run python3 tests/rooms38.py from the release checkout. Set CHROMIUM_PATH
to use a particular browser, --shots DIR for images, --full for all floors.
Only a temporary local copy is instrumented. Travel, owned items and combat
victories are fixtures. The canvas controls are used for every event answer.
"""
from argparse import ArgumentParser
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import os
from pathlib import Path
import shutil
from tempfile import TemporaryDirectory
from threading import Thread
from playwright.sync_api import sync_playwright

PROBE = """
window.roomQA38={
  init(n){
    config.detail392=true; // Exercise the full event pool.
    newRun(0,0,'ROOM38'+n);leaveFrame32();
    storySigned(n===2?'erase':'here');checkpoint()
  },
  next(){descend();leaveFrame32()},
  enterKind([kind,loan]){
    const spec=plan38(g),id=Object.keys(spec).find(i=>spec[i].kind===kind);
    if(!id)throw Error('No event '+kind+' on this floor');
    enter(+id);
    if(w.attacking&&!w.wait38){victory();if(g.pending)releasePanel()}
    if(!w.attacking&&!c.used&&dist(p,{x:X,y:Y})<58)throw Error('Warp triggered center prompt')
    const z=c.spark38;
    if(!z||z.done||z.kind!==kind)throw Error('Room assignment mismatch');
    if(loan){
      const item=loanRow38(z).find(([id])=>Object.hasOwn(byId,id)&&!has(id));
      if(item)give(item[0],true);
      if(!tool38(z))throw Error('No compatible item available')
    }
    checkpoint()
  },
  finish(){
    if(w.wait38||!c.spark38.done||!record38())throw Error('Event not recorded');
    if(w.attacking){victory();if(g.pending)releasePanel()}
    if(!w.attacking&&c.kind!=='start'){p.x=X+120;p.y=Y}
    checkpoint();verified(clone(profile));
  },
  view(){
    const z=c?.spark38,f=g?.floor;
    const next=mode==='story38'&&z&&z.kind<4?
      (z.kind===3?solverSearch38(z):solverPuzzle38(z)):null;
    const memo=mode==='story38'&&z?memory38(z):null;
    return {mode,f,id:c?.id,room:c?.kind,kind:z?.kind,wait:!!w?.wait38,
      n:g?.story?history38().length:0,way:z?.done?record38()?.way:null,
      done:z?.done,help:z?.help,board:z?.board,seed:z?.seed,next,
      guess:memo?memo.options.indexOf(memo.answer):-1,ids:targets.map(t=>t.id),
      ready:!loading&&statusEl.hidden&&targets.length>0,turned}
  },
  point(id){
    const t=targets.find(v=>v.id===id);
    if(!t||!statusEl.hidden)return null;
    const x=t.x+t.width/2,y=t.y+t.height/2,b=canvas.getBoundingClientRect();
    if(atPoint(x,y)?.id!==id||x<0||x>W||y<0||y>H)return null;
    return turned?[b.right-y*b.width/H,b.top+x*b.height/W]:[b.left+x*b.width/W,b.top+y*b.height/H]
  }
};
"""

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def check(browser, url, n, shots, full):
    rotated = n == 2
    width, height = [(1280, 720), (844, 390), (375, 812)][n]
    page = browser.new_page(viewport={'width': width, 'height': height},
                            is_mobile=bool(n), has_touch=bool(n),
                            device_scale_factor=2 if n else 1, service_workers='block')
    page.set_default_timeout(8800)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: errors.append(m.text[:400]) if m.type=='error' else None)

    def state():
        return page.evaluate('roomQA38.view()')

    def see(mode):
        page.wait_for_function('m=>{let s=roomQA38.view();return s.ready&&s.mode===m}', arg=mode)

    def tap(key, mode=None):
        page.wait_for_function('id=>roomQA38.point(id)', arg=key)
        where = page.evaluate('id=>roomQA38.point(id)', key)
        if n:
            page.touchscreen.tap(*where)
        else:
            page.mouse.click(*where)
        if mode:
            see(mode)
        page.wait_for_timeout(95)

    def snap(name):
        if shots:
            shots.mkdir(parents=True, exist_ok=True)
            page.wait_for_timeout(200)
            page.screenshot(path=shots/f'rooms38-{n}-{name}.png', scale='css')

    def restore():
        before = state()
        assert before['board'] and before['help'], before
        tap('back', 'play')
        page.reload(wait_until='domcontentloaded')
        see('title')
        assert state()['turned'] == rotated
        tap('continue', 'play')
        tap('open38', 'story38')
        after = state()
        for key in ['id','f','kind','wait','n','seed','board','help','next']:
            assert before[key] == after[key], (key, before, after)

    def logbook(f):
        tap('pause', 'pause')
        tap('book32', 'story32')
        tap('notes38', 'notes38')
        snap(f'{f}-notes')
        tap('back','story32')
        tap('back','pause')
        tap('resume','play')

    try:
        page.goto(url,wait_until='domcontentloaded')
        page.locator('#tryGame').click()
        see('title')
        if rotated:
            page.locator('#rotate').tap()
            page.wait_for_function('()=>roomQA38.view().turned')
        page.evaluate('n=>roomQA38.init(n)', n)
        seen = set()
        ways = set()
        count = reloads = pre = 0
        for f in range(6 if full else 2):
            if f:
                page.evaluate('roomQA38.next()')
            # Play all six types manually first. The second floor supplies
            # a relevant item and reuses the answer given in the first floor.
            kinds = range(6) if (full or not f) else [0,3]
            for k in kinds:
                loan = f > 0 and k == (f-1)%3
                memory = f > 0 and k == 3
                page.evaluate('args=>roomQA38.enterKind(args)', [k,loan])
                see('play')
                page.wait_for_function("()=>roomQA38.point('open38')")
                before = state()
                assert before['f'] == f and before['kind'] == k and not before['done'], before
                pre += int(before['wait'])
                name = f'{f}-{k}'
                if not f:
                    snap(name+'-room')
                tap('open38','story38')
                snap(name+'-board')
                if loan:
                    way = 4
                    tap('tool38', 'receipt38')
                elif memory:
                    way = 3
                    i = state()['guess']
                    assert i >= 0
                    tap('mind38')
                    snap(name+'-recall')
                    tap(f'guess38_{i}', 'receipt38')
                elif k < 4:
                    way = 2
                    tap('hint38')
                    assert state()['help']
                    first = state()['next']
                    tap(first)
                    assert state()['board']
                    if not f and k == 0:
                        tap('reset38')
                        assert not state()['board'] and state()['next'] == first
                        if not state()['help']:
                            tap('hint38')
                        tap(first)
                    if not f and k in (0,3):
                        restore()
                        reloads += 1
                    snap(name+'-step')
                    for _ in range(18):
                        s = state()
                        if s['mode'] == 'receipt38':
                            break
                        assert s['next'], s
                        tap(s['next'])
                    see('receipt38')
                else:
                    way = (k+n+f)%2
                    tap(f'cameo38_{way}', 'receipt38')
                count += 1
                after = state()
                assert after['done'] and after['n']==count and after['way']==way, after
                snap(name+'-receipt')
                tap('back','play')
                page.evaluate('roomQA38.finish()')
                assert 'open38' not in state()['ids']
                seen.add(k)
                ways.add(way)
                print('OK', n, f, k, before['room'], 'pre' if before['wait'] else 'after', 'way', way, flush=True)
            logbook(f)
        assert seen == set(range(6)) and ways == set(range(5)) and reloads == 2 and pre
        assert not errors, errors
        print('PASS',n,'events',count,'before combat',pre,'reloads',reloads,flush=True)
    except Exception:
        print('FAIL',n,errors,flush=True)
        snap('failed')
        print(state(),flush=True)
        raise
    finally:
        page.close()


if __name__ == '__main__':
    parser = ArgumentParser()
    parser.add_argument('--route', type=int, choices=[0,1,2], help='0 desktop, 1 landscape, 2 rotated')
    parser.add_argument('--shots', type=Path)
    parser.add_argument('--full', action='store_true')
    args = parser.parse_args()
    here = Path(__file__).resolve().parent
    root = next(p for p in (here.parent, here/'build') if (p/'index.html').is_file())
    with TemporaryDirectory() as tmp, sync_playwright() as pw:
        site = Path(tmp)
        for file in ['icon.png','sw.js','dream.webmanifest']:
            shutil.copy2(root/file,site/file)
        shutil.copytree(root/'assets',site/'assets')
        marker='loginScreen()\n\n})();'
        source = (root/'index.html').read_text()
        assert source.count(marker)==1 and 'function drawStory38(' in source
        (site/'index.html').write_text(source.replace(marker, PROBE+marker))
        host = ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=tmp))
        Thread(target=host.serve_forever,daemon=True).start()
        browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
        try:
            for n in ([1,2] if args.route is None else [args.route]):
                check(browser,f'http://127.0.0.1:{host.server_port}/',n,args.shots,args.full)
        finally:
            browser.close()
            host.shutdown()
            host.server_close()
