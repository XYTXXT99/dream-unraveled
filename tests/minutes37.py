"""Play the chapter puzzles on an isolated copy in Chromium. Python + Playwright.
Choose CHROMIUM_PATH if needed, --shots DIR for screenshots. School setup, travel and combat are scripted.
Subsequent puzzle answers are entered using taps or clicks. Browser state and credentials are never reused.
"""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from functools import partial
from threading import Thread
from tempfile import TemporaryDirectory
from pathlib import Path
from playwright.sync_api import sync_playwright
import argparse, shutil, os

PROBE = """
window.m37qa = {
 boot(d){newRun(0,0,'LASTBELL');leaveFrame32();storySigned(['here','erase','open'][d]);checkpoint();descend()},
 get(){
  let next = mode==='minute37'?[0,solverMarket37,solverPost37,solverMirror37,solverTrain37,solverClock37][g.floor](panel.board):null;
  return {mode,next,f:g?.floor,route:g?.floor>0?route37():null,n:g?.story?minutes37().length:0,
   loc:c?.id,way:w?.way37?'way37_'+walkGoal37(w.way37):null,intro:w?.photoIntro,
   answer:mode==='ending'?panel.ending:null,d:!!g?.story?.draft37?.help,
   ids:targets.map(t=>t.id),board:g?.story?.draft37?.board??null}
 },
 point(id){
  const t=targets.find(v=>v.id===id);if(!t)return null;
  const x=t.x+t.width/2,y=t.y+t.height/2,r=canvas.getBoundingClientRect();
  if(atPoint(x,y)?.id!==id)return null;
  return turned?[r.right-y*r.width/H,r.top+x*r.height/W]:[r.left+x*r.width/W,r.top+y*r.height/H]
 },
 finish(){
  if(!c.peace37||!c.clear)throw Error("no field conclusion");
  enter(g.map.find(v=>v.kind==='boss').id);w.intro=0;
  let b=w.foes.find(v=>v.kind==='boss');b.hp=b.max*.48;tick(1/60,idleInput());
  if(!w.pact37)throw Error("no battle echo");
  victory();
 },
 turn(){return turned},ok(){return !loading&&statusEl.hidden}
};
"""
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass

def play(browser, url, n, shots):
    touch=n!=0; rotated=n==2
    w,h=[(1280,720),(844,390),(375,812)][n]
    p=browser.new_page(viewport={'width':w,'height':h},is_mobile=touch,has_touch=touch,device_scale_factor=2 if touch else 1,service_workers='block')
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('console',lambda msg:print('ERR',msg.text[:510], flush=True) if msg.type=='error' else None)
    p.set_default_timeout(7000)
    def state():return p.evaluate('m37qa.get()')
    def see(mode):
        p.wait_for_function('m=>m37qa.ok()&&m37qa.get().mode===m&&m37qa.get().ids.length',arg=mode)
    def click(key,mode=None):
        p.wait_for_function('id=>m37qa.point(id)',arg=key)
        where=p.evaluate('id=>m37qa.point(id)',key)
        if touch:p.touchscreen.tap(*where)
        else:p.mouse.click(*where)
        if mode:see(mode)
        p.wait_for_timeout(76)
    def snap(name):
        if shots:
            shots.mkdir(parents=True,exist_ok=True)
            p.wait_for_timeout(330)
            p.screenshot(path=shots/f'v37-{n}-{name}.png',scale='css')
    def reload_game():
        p.reload(wait_until='domcontentloaded');see('title')
        assert p.evaluate('m37qa.turn()')==rotated
        click('continue','play')
    try:
        p.goto(url,wait_until='domcontentloaded')
        p.locator('#tryGame').click();see('title')
        if rotated:p.locator('#rotate').tap()
        p.evaluate('n=>m37qa.boot(n)',n)
        for f in range(1,6):
            see('play');s=state()
            assert s['f']==f and s['route']==n and s['intro'],s
            snap('intro'+str(f))
            if f%2:
                click('confirmIntro32')
                p.wait_for_function("()=>m37qa.point('minute37')")
                snap('room'+str(f))
                click('minute37','minute37')
            else:click('go37','minute37')
            snap('board'+str(f))
            click('hint37')
            assert state()['d']
            snap('hint'+str(f))
            for it in range(36):
                s=state()
                if s['mode']=='answer37':break
                if not s['next']:
                    p.wait_for_function("()=>m37qa.get().next||m37qa.get().mode==='answer37'")
                    continue
                click(s['next'])
                if it==0 and state()['mode']=='minute37':
                    s=state();click('back','play')
                    if touch:reload_game()
                    click('minute37','minute37')
                    assert state()['board']==s['board'] and state()['d']
            see('answer37');snap('choice'+str(f))
            if f==5:
                click('back','play');reload_game();click('minute37','answer37')
            click('choice'+str(n),'play');assert state()['n']==f
            p.wait_for_timeout(450)
            if f==2:
                click('pause','pause');click('book32','story32')
                click('journal37','journal37');snap('log')
                click('back','story32');click('back','pause');click('resume','play')
            door=next(x for x in state()['ids'] if x.startswith('door'))
            click(door,'play');p.wait_for_timeout(430)
            assert state()['way'] and state()['loc']==1,state()
            snap('quiet'+str(f))
            for j in range(5):
                if not state()['way']:break
                key=state()['way'];click(key);p.wait_for_timeout(160)
                if f==2 and j==0:
                    prev=state()['way'];reload_game();assert state()['way']==prev and prev!=key
            if f%2==0:
                see('loot');click('choice0')
            elif f==1:see('active')
            if state()['mode']=='active':click('choice0','play')
            see('play');p.evaluate('m37qa.finish()')
            if f<5:
                see('keepsake');click('choice0','chapter');snap('end'+str(f));click('next','play')
            print(n,'chapter',f,'passed', flush=True)
        see('endChoice');snap('final');click('end'+str(18+n),'ending')
        assert state()['answer']==18+n
        snap('ending');click('inspect32','lightbox32');click('back','ending')
        click('report','report')
        assert not errors,errors
        print('PASS',n,'ending',18+n, flush=True)
    except Exception:
        print('FAIL',n,state(),errors, flush=True);snap('fail');raise
    finally:p.close()

if __name__=='__main__':
    ap=argparse.ArgumentParser()
    ap.add_argument('--shots',type=Path)
    ap.add_argument('--route',type=int,choices=[0,1,2])
    args=ap.parse_args()
    root=Path(__file__).resolve().parent.parent
    errors=[]
    with TemporaryDirectory() as tmp,sync_playwright() as pw:
        path=Path(tmp)
        for file in ['icon.png','sw.js','dream.webmanifest']:shutil.copy2(root/file,path/file)
        shutil.copytree(root/'assets',path/'assets')
        marker='loginScreen()\n\n})();'
        src=(root/'index.html').read_text()
        assert src.count(marker)==1
        (path/'index.html').write_text(src.replace(marker,PROBE+marker))
        srv=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(path)))
        Thread(target=srv.serve_forever,daemon=True).start()
        browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
        try:
            for n in range(3) if args.route is None else [args.route]:
                play(browser,f'http://127.0.0.1:{srv.server_port}/',n,args.shots)
        finally:
            browser.close();srv.shutdown();srv.server_close()
