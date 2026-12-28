"""Test pre-battle and modal controls on a temporary game copy.

Run python3 tests/controls381.py from a checkout with Playwright and Chromium.
The fixture puts a fresh guest run at a pre-battle decision in a real map.
Only the temporary page receives the fake gamepad and state probes.
"""
import argparse
import os
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

folder = Path(__file__).resolve().parent
if not (folder/'mobile36.py').exists():
    sys.path.insert(0, str(folder/'build'/'tests'))
import mobile36

EXTRA = """
const oldPhoneState=phoneQA.state;
const fakePad381={connected:true,axes:[0,0,0,0],buttons:Array.from({length:16},()=>({pressed:false}))};
Object.defineProperty(navigator,'getGamepads',{value:()=>[fakePad381]});
Object.assign(phoneQA,{
 state(){return {...oldPhoneState(),waiting:!!w?.wait38,fought:!!c?.spark38?.fought,
   ticks:w?.step,opening:w?.intro,uses:g?.uses,editing:!seedForm.hidden}},
 boss(){
  config.leftHand36=false;
  newRun(0,0,'EXPLORE034');
  g.active=0;
  enter(g.map.find(z=>z.kind==='boss').id)
 },
 setup(){home();setup()},
 holdPad(value){fakePad381.axes[0]=value},
 pressPad(k){for(let i=0;i<16;i++)fakePad381.buttons[i].pressed=i===k},
 enterDecision(mirror){
  config.leftHand36=mirror;
  g.active=0;
  const list=plan38(g);
  const next=Object.keys(list).find(i=>list[i].pre && list[i].kind<4);
  if(!next)throw Error('No main-path decision');
  enter(+next);
  if(!w.wait38)throw Error('Expected a choice before combat')
 }
});
"""
mobile36.PROBE += EXTRA


class Decision(mobile36.Phone):
    def prompt(self, mirror=False, held=False, pad=False):
        self.page.evaluate('phoneQA.start()')
        self.arrive()
        if held:
            self.move(80,0)
        if pad:
            self.page.evaluate('phoneQA.holdPad(1)')
            self.wait('s.move[0]>.9')
        self.page.evaluate('x=>phoneQA.enterDecision(x)',mirror)
        self.wait('s.ids.includes("open38") && s.fade<=0')

    def unchanged(self):
        self.page.wait_for_timeout(145)
        s = self.state()
        assert s['mode']=='play' and s['waiting'] and not s['fought'] and s['ticks']==0,s

    def background(self):
        for mirrored in [False,True]:
            self.prompt(mirrored)
            for x,y in [(1133,545),(1007,591),(952,320),(1200,230)]:
                self.event('touchStart',1,1280-x if mirrored else x,y)
                self.page.wait_for_timeout(80)
                self.event('touchEnd',1)
                self.unchanged()
            self.neutral()
            self.tap('fight38')
            self.wait('s.fought && !s.waiting && s.ticks>0')

    def decision_slide(self):
        self.prompt()
        for key in ('open38','fight38'):
            x,y=self.gamepoint(key)
            self.event('touchStart',1,x,y)
            self.event('touchMove',1,x+68,y-4)
            self.page.wait_for_timeout(95)
            self.event('touchEnd',1)
            self.unchanged()
        self.tap('open38','story38')
        self.tap('back','play')
        self.unchanged()
        self.tap('pause','pause')
        self.tap('map','map')
        self.tap('back','pause')
        self.tap('resume','play')
        self.unchanged()

    def held_thumb(self):
        self.prompt(held=True)
        self.unchanged()
        # A floating stick recentres when dragged far enough. Bring it back
        # to neutral without lifting the old thumb, then turn around.
        self.event('touchMove',1,199,546)
        self.wait('s.stick && Math.abs(s.move[0])<.1')
        self.event('touchMove',1,99,546)
        self.unchanged()
        self.event('touchEnd',1)
        self.neutral()
        self.unchanged()
        self.move()
        self.wait('s.fought && !s.waiting')
        self.event('touchEnd',1)

    def keyboard(self):
        self.prompt()
        self.page.keyboard.press('Enter')
        self.wait('s.mode==="story38"')
        self.page.keyboard.press('Escape')
        self.wait('s.mode==="play"')
        self.unchanged()
        self.page.keyboard.down('d')
        self.wait('s.fought && !s.waiting')
        self.page.keyboard.up('d')

    def gamepad(self):
        self.prompt(pad=True)
        self.unchanged()
        self.page.evaluate('phoneQA.holdPad(0)')
        self.page.evaluate('phoneQA.pressPad(0)')
        self.wait('s.mode==="story38"')
        self.page.evaluate('phoneQA.pressPad(-1)')
        self.tap('back','play')
        self.unchanged()
        self.page.evaluate('phoneQA.holdPad(-1)')
        self.wait('s.fought && !s.waiting')
        self.page.evaluate('phoneQA.holdPad(0)')

    def opening(self):
        self.page.evaluate('phoneQA.boss()')
        self.wait('s.mode==="play" && s.opening>1 && s.ids.includes("pause")')
        self.event('touchStart',1,1007,591)
        self.event('touchEnd',1)
        self.page.keyboard.press('Space')
        self.page.keyboard.press('e')
        self.wait('s.opening<=0 && s.ticks>120')
        s=self.state()
        assert not s['uses'] and not s['dash'],s
        self.event('touchStart',1,1007,591)
        self.event('touchEnd',1)
        self.wait('s.uses===1')

    def seed_modal(self):
        self.page.evaluate('phoneQA.setup()')
        self.tap('seed')
        self.page.locator('#seedForm input').fill('SECONDROOM')
        self.page.evaluate('phoneQA.pressPad(0)')
        self.page.wait_for_timeout(210)
        s=self.state()
        assert s['editing'] and s['mode']=='setup',s
        self.page.locator('#seedForm [type=submit]').tap()
        self.page.wait_for_timeout(160)
        self.page.evaluate('phoneQA.pressPad(-1)')
        s=self.state()
        assert not s['editing'] and s['mode']=='setup',s

    def run(self):
        for check in (self.background,self.decision_slide,self.held_thumb,self.keyboard,self.gamepad,self.opening,self.seed_modal):
            try:
                check()
                print('PASS',self.label,check.__name__,flush=True)
            except Exception as error:
                print('FAIL',self.label,check.__name__,str(error)[:350],flush=True)
                self.failures.append((self.label,check.__name__))
            finally:
                self.event('touchCancel')
        self.page.close()
        return self.failures+self.errors


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--root',type=Path,default=folder.parent)
    parser.add_argument('--landscape',action='store_true')
    args=parser.parse_args()
    failures=[]
    with mobile36.serve(args.root) as url, sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
        for turned in ([False] if args.landscape else [False,True]):
            failures.extend(Decision(browser,url,turned,None).run())
        browser.close()
    assert not failures,failures
