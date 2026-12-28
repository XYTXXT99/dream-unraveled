"""Run on cloud Chromium against index.html. No changes to release HTML or existing saves.
Usage: python3 tests/album.py [--desktop|--touch] [--quick]
Skips traversal and enemy combat. All evidence, UI, story choices, persistence and rewards run normally.
"""
from pathlib import Path
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
import sys, os, json
from playwright.sync_api import sync_playwright
from tempfile import TemporaryDirectory
import shutil

ROOT = Path(__file__).resolve().parent.parent
errors = []
def browser(pw,touch):
    b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),headless=True)
    page=b.new_page(viewport={'width':844 if touch else 1280,'height':390 if touch else 720},has_touch=touch,is_mobile=touch)
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('console',lambda m:errors.append(m.text[:250]) if m.type=='error' and 'favicon' not in m.text else None)
    return b,page
quick = '--quick' in sys.argv
hook = """window.testAlbum={
 films(){return typeof filmKeys!='undefined'&&filmKeys.every(k=>memoryImg(k)?.naturalWidth>0)},
 viewer(){return {zoom:panel.zoom,x:panel.dx,y:panel.dy,flip:!!panel.flip,closer:!!panel.closer}},
 locate(id){const t=targets.find(a=>a.id===id);if(!t)return null;
   return [t.x+t.width*.5,t.y+t.height*.5]},
 state(){return {mode,buttons:targets.map(t=>t.id),
   f:g?.floor,story:g?.story?.sign,seed:g?.seed,
   page:mode==='story32'?[panel.f,panel.offset]:null,
   notes:g?.notes,pins:g?.story?.pins,read:g?.story?.read,
   selected:g?.story?.seat,room:c?.kind,used:c?.used,roll:g?.map?.[0]?.roll32,
   pending:g?.pending?.kind,loot:g?.loot?.n,items:g?.items,
   end:lastReport?.ending,save:profile.last?.seed}},
 go(action) {
   if(action==='start')newRun(0,0,'ALBUM032');
   else if(action==='exam'){enter(1);victory()}
   else if(action==='letter'){enter(g.map.find(r=>r.kind==='secret').id);offerRoom()}
   else if(action==='boss'){enter(g.map.find(r=>r.kind==='boss').id);victory()}
   else throw Error(action);
   mist=0;notifications=[];
 }
};"""

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass

def state():
    return p.evaluate('testAlbum.state()')

def buttons():
    return state()['buttons']

def wait(mode, name=''):
    p.wait_for_function("""([m,id])=>window.testAlbum&&testAlbum.state().mode===m&&
       document.querySelector('#status').hidden&&testAlbum.state().buttons.length>0&&
       (!id||testAlbum.state().buttons.includes(id))""",arg=[mode,name],timeout=12000)
    p.wait_for_timeout(70)

def snap(label):
    p.wait_for_timeout(220)
    p.screenshot(path=str(tmp/'album-')+device+'-'+label+'.png')

def position(x,y):
    assert 0<x<1280 and 0<y<720,(x,y)
    rect=p.locator('#dream').bounding_box()
    if p.locator('#rotate').get_attribute('aria-pressed')=='true':
        x,y=rect['x']+(720-y)*rect['width']/720,rect['y']+x*rect['height']/1280
    else:
        x,y=rect['x']+x*rect['width']/1280,rect['y']+y*rect['height']/720
    return x,y

def click(name, mode=None):
    p.wait_for_function('n=>!!testAlbum.locate(n)',arg=name,timeout=5000)
    x,y=position(*p.evaluate('name=>testAlbum.locate(name)',name))
    (p.touchscreen.tap if touch else p.mouse.click)(x,y)
    if mode:wait(mode)
    else:p.wait_for_timeout(150)

def key(name, mode):
    p.keyboard.press(name);wait(mode)

def go(action,mode):
    p.evaluate('a=>testAlbum.go(a)',action)
    wait(mode)

def reload_to(mode):
    p.reload(wait_until='domcontentloaded')
    wait('title','continue')
    click('continue',mode)

def facts():
    return {k:v for k,v in state().items() if k not in ('mode','buttons','page')}

def gesture(kind,*points):
    touches=[]
    for i,xy in enumerate(points):
        x,y=position(*xy)
        touches.append({'x':x,'y':y,'id':i+1})
    cdp.send('Input.dispatchTouchEvent',{'type':'touch'+kind,'touchPoints':touches})
    p.wait_for_timeout(55)

def viewer():
    p.wait_for_timeout(100)
    return p.evaluate("testAlbum.viewer()")

def controls(label):
    initial=viewer()
    click('zoomIn32','lightbox32')
    larger=viewer()
    print(device,label,'magnify',initial,larger,flush=True)
    assert 1<=initial['zoom']<larger['zoom']<=3.5
    if touch:
        gesture('Start',(630,350))
        gesture('Move',(678,367))
        gesture('Move',(716,383))
        gesture('End')
    else:
        p.mouse.move(*position(630,350))
        p.mouse.down();p.mouse.move(*position(716,383),steps=7);p.mouse.up()
    moved=viewer()
    assert moved['x']!=larger['x'] or moved['y']!=larger['y'],(moved,larger)
    click('zoomOut32','lightbox32')
    assert viewer()['zoom']<larger['zoom']
    if 'reset32' in buttons():click('reset32','lightbox32')
    baseline=viewer()
    assert baseline['zoom']==1 and baseline['x']==0 and baseline['y']==0,baseline
    if touch:
        gesture('Start',(562,361))
        gesture('Start',(562,361),(718,361))
        for gap in [90,110,150]:gesture('Move',(640-gap,361),(640+gap,361))
        gesture('End')
    else:
        p.mouse.move(*position(640,360));p.mouse.wheel(0,-180)
    changed=viewer()
    assert 1<changed['zoom']<=3.5,(changed,baseline)
    snap(label+'-gesture')
    click('reset32','lightbox32')
    if label=='anchor3':
        assert 'compare32' in buttons()
        first=viewer()['closer']
        click('compare32','lightbox32')
        assert viewer()['closer']!=first
        snap('photo-compare')
        click('compare32','lightbox32')
        assert viewer()['closer']==first
        assert 'flip32' in buttons()
        front=viewer()
        click('flip32','lightbox32')
        assert viewer()['flip']!=front['flip']
        snap('photo-reverse');click('flip32','lightbox32')
        assert viewer()['flip']==front['flip']

def inspect(label, name='inspect32', esc=False, keep=False):
    src=state()['mode'];before=facts();folder=state()['page']
    click(name,'lightbox32')
    wait('lightbox32','back')
    assert before==facts(),(before,facts())
    if label:
        print(device,label,buttons(),flush=True)
        snap(label+'-zoom')
        if label in ('register','letter0','anchor3'):controls(label)
        if label in ('letter2','anchor4'):
            click('flip32','lightbox32');assert viewer()['flip'];snap(label+'-reverse');click('flip32','lightbox32');assert not viewer()['flip']
    if keep:return
    if esc and not touch:key('Escape',src)
    else:click('back',src)
    assert before==facts(),(before,facts())
    assert state()['page']==folder

def move_book():
    before=facts()
    click('pause','pause')
    click('book32','story32')
    click('storyTab0','story32')
    assert state()['page'][0]==0
    snap('book')
    start=state()['page']
    if 'storyPrev' in buttons():
        click('storyPrev','story32');assert state()['page']!=start
        click('storyNext','story32');assert state()['page']==start
    elif 'storyNext' in buttons():
        click('storyNext','story32');assert state()['page']!=start
        click('storyPrev','story32');assert state()['page']==start
    for floor in [0,3]:
        click('storyTab'+str(floor),'story32')
        assert state()['page'][0]==floor
        print(device,'book',floor,buttons(),flush=True)
        proofs=[item for item in buttons() if item.startswith('proof')]
        assert proofs
        for item in proofs:
            inspect('book'+str(floor)+'-'+item if not quick else '',name=item,esc=True)
    click('back','pause');click('resume','play')
    assert before==facts(), (before,facts())

def run():
    p.goto(url,wait_until='domcontentloaded')
    p.locator('#tryGame').click()
    wait('title')
    p.wait_for_function('testAlbum.films()',timeout=16000)
    go('start','play')
    snap('opening')
    if 'confirmIntro32' in buttons():click('confirmIntro32','play')
    click('seatBag','bag32')
    snap('bag')
    if 'inspect32' in buttons():inspect('bag',esc=True)
    click('back','play')
    go('exam','loot')
    click('choice0','active');click('choice0','play')
    if touch:click('seatSheet','rollCall32')
    else:
        # releasePanel intentionally blocks movement and interactions for 0.36s.
        p.wait_for_timeout(490)
        key('f','rollCall32')
    snap('register');inspect('register',esc=True)
    assert state()['story']=='miss' and not state().get('roll')
    click('back','play')
    assert state()['story']=='open'
    click('seatSheet','rollCall32');inspect('')
    sign='erase' if touch else 'here'
    if touch:click('choice1','play')
    else:key('1','play')
    assert state()['story']==state()['roll']==sign
    reload_to('play');assert state()['story']==state()['roll']==sign
    for floor in range(6):
        if floor:
            if 'confirmIntro32' in buttons():click('confirmIntro32','play')
            click('anchor32','anchor32')
            if floor==3 or (not quick and not touch):snap('anchor'+str(floor))
            inspect('anchor'+str(floor),esc=True)
            if floor==3:
                click('back','play')
                assert len(state()['pins'])<=3 or not state()['pins'][3]
                click('anchor32','anchor32')
            click('choice1' if touch else 'choice0','play')
            assert state()['pins'][floor]==(2 if touch else 1)
        go('letter','letter')
        assert state()['read']==state()['notes']==list(range(floor+1))
        if not floor or (not touch and not quick):snap('letter'+str(floor))
        if not floor:
            before=facts()
            inspect('letter0',keep=True)
            reload_to('letter')
            assert facts()==before,(facts(),before)
        inspect('letter'+str(floor) if floor and not quick else '',esc=True)
        n=len(state()['items']);click('read','loot')
        if 'choice0' in buttons():
            click('choice0')
            if state()['mode']=='crown':click('yes','play')
            wait('play')
        assert state()['used'] and len(state()['items'])==n+1
        assert state()['read']==state()['notes']==list(range(floor+1))
        if floor==3:
            reload_to('play');assert state()['story']==sign
            assert state()['pins'][floor]==(2 if touch else 1)
            move_book()
            if quick:return
        if floor<5:
            go('boss','keepsake')
            click('choice0','chapter')
            if floor==0:snap('chapter')
            inspect('chapter'+str(floor),esc=True)
            click('next','play')
            assert state()['f']==floor+1
        else:
            go('boss','endChoice')
            assert 'end2' in buttons()
            click('end2','ending');snap('ending')
            if 'inspect32' in buttons():inspect('ending',esc=True)
            click('report','report')
            assert state()['end']==2
            click('home','title')
            click('diary','diary');click('tab6','diary')
            assert {'entry'+str(i) for i in range(6)}<=set(buttons())
            for i in (0,5):
                click('entry'+str(i),'detail')
                inspect('archive'+str(i),esc=True);click('back','diary')

if __name__=='__main__':
  with TemporaryDirectory() as out:
    tmp=Path(out)
    for name in ['sw.js','icon.png','index.html','dream.webmanifest']:
        shutil.copy2(ROOT/name,tmp/name)
    shutil.copytree(ROOT/'assets',tmp/'assets')
    probe=tmp/'albumprobe.html'
    html=(tmp/'index.html').read_text(encoding='utf-8')
    marker='loginScreen()\n\n})();'
    assert html.count(marker)==1
    assert not probe.exists(), 'stale or in-use probe'
    probe.write_text(html.replace(marker,hook+marker),encoding="utf-8")
    server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(tmp)))
    Thread(target=server.serve_forever,daemon=True).start()
    url='http://127.0.0.1:'+str(server.server_port)+'/albumprobe.html'
    try:
        with sync_playwright() as pw:
            for touch in [False,True]:
                if ('--desktop' in sys.argv and touch) or ('--touch' in sys.argv and not touch):continue
                device='touch' if touch else 'desktop'
                b,p=browser(pw,touch)
                cdp=p.context.new_cdp_session(p)
                p.set_default_timeout(20000)
                try:
                    run()
                    assert not errors,errors[:4]
                    print('PASS',device,'quick' if quick else 'all',flush=True)
                except Exception:
                    print('FAIL',device,state(),errors[:5],flush=True)
                    snap('error');raise
                finally:b.close()
    finally:
        server.shutdown();server.server_close();probe.unlink()
