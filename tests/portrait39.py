"""Playwright checks for upright phones. Run python3 tests/portrait39.py.
Use temporary guest profiles. Fixtures skip travel and combat between chapters.
All gestures and answers are sent to the actual browser, including the lens.
"""
import os
from pathlib import Path

from playwright.sync_api import sync_playwright
import mobile36

# Extend the existing local-only test probe, never the distributed game.
mobile36.PROBE += """
const snapshot39 = phoneQA.state;
phoneQA.state = () => ({...snapshot39(), h:ph39, upright:upright39,
    wide:fullRoom39, ceasefire:w?.holdFire, secret:w?.secretHits,
    active:g?.active, floor:g?.floor, cleared:c?.clear, goal:w?.way37?walkGoal37(w.way37):null,
    controls:targets.map(t=>[t.id,t.x,t.y,t.width,t.height])});
phoneQA.chapter=f=>{
    newRun(0,0,'QUIET'+f);leaveFrame32();
    for(let i=0;i<f;i++){descend();leaveFrame32()}
    g.active=2;mist=0
};
phoneQA.fight=()=>{enter(1);w.intro=0;w.foes.forEach(m=>m.stun=200)};
phoneQA.quiet=()=>{start37();solved37();answer37(1);enter(1);w.moveLock=0};
phoneQA.secret=()=>{
    newRun(0,0,'FIND6');leaveFrame32();storySigned('here');
    const room=g.map.find(r=>r.kind==='fight'&&r.doors.some(d=>g.map[d]?.kind==='secret'&&!g.map[d].seen));
    enter(room.id);if(w.wait38)startBattle38();w.intro=0;w.foes.forEach(m=>m.stun=200)
};
phoneQA.stand=()=>{
    const q=w.mission;
    for(let n=0;n<10&&w.attacking;n++){p.x=q.points[q.step].x;p.y=q.points[q.step].y;missionTick(2)}
    if(g.pending)releasePanel();
    let i=c.doors.findIndex(d=>g.map[d]?.kind==='secret');
    let xy=polar(doorPos(i),i*PI/2+PI/2,92);p.x=xy.x;p.y=xy.y
};
phoneQA.boss=()=>{
    enter(g.map.find(r=>r.kind==='boss').id);victory();
    if(g.floor<5)keepsake(1)
};
"""


class Upright(mobile36.Phone):
    def __init__(self, browser, url, width, height):
        self.points, self.errors = {}, []
        self.page = browser.new_page(viewport=dict(width=width, height=height),
                                     has_touch=True, is_mobile=True, service_workers='block')
        self.session = self.page.context.new_cdp_session(self.page)
        self.page.on('pageerror', lambda e: self.errors.append(str(e)))
        self.page.set_default_timeout(6000)
        self.page.goto(url)
        self.page.locator('#tryGame').tap()
        self.wait('s.upright && s.loaded && s.ids.includes("start")')

    def to_screen(self, x, y):
        s = self.state()
        left, top, width, height = s['screen']
        assert s['upright']
        return left+x*width/720, top+y*height/s['h']

    def clear_controls(self):
        s = self.state()
        lower = min(t[2] for t in s['controls'] if t[0] in ('dash39','active39'))
        for key, x, y, width, height in s['controls']:
            if key.startswith('quick39_'):
                assert 0 <= x < x+width <= 721 and 0 <= y < y+height < lower, (key, s)
                self.gamepoint(key)

    def run(self):
        tap, wait, event, page = self.tap, self.wait, self.event, self.page
        h = self.state()['h']
        tap('start','setup')
        tap('sleep','play')
        self.arrive()
        self.clear_controls()
        tap('quick39_seatBag','bag32')
        tap('inspect32','lightbox32')
        event('touchStart',1,250,410)
        event('touchStart',2,470,410)
        event('touchMove',2,605,410)
        wait('s.zoom>1.45 && s.fingers===2')
        event('touchCancel')
        wait('!s.fingers')
        tap('reset32')
        wait('s.zoom===1')
        tap('back','bag32')
        tap('back','play')
        tap('map','map')
        tap('back','play')
        page.evaluate('phoneQA.fight()')
        wait('s.ids.includes("zoom39") && s.unlocked')
        assert self.state()['ids'].count('holdFire') == 1
        tap('zoom39')
        wait('s.wide')
        tap('zoom39')
        wait('!s.wide')
        event('touchStart',1,148,h-176)
        event('touchMove',1,223,h-176)
        event('touchStart',2,477,h-294)
        event('touchMove',2,524,h-289)
        wait('s.move[0]>.8 && s.fire && s.aiming')
        event('touchStart',3,*self.gamepoint('dash39'))
        wait('s.dashLeft>0')
        event('touchCancel')
        self.neutral()
        page.locator('#rotate').tap()
        wait('s.turned && s.mode==="pause" && !s.upright')
        page.locator('#rotate').tap()
        wait('s.upright && s.ids.includes("resume")')
        tap('resume','play')
        page.evaluate('phoneQA.secret()')
        wait('s.ids.includes("holdFire")')
        tap('holdFire')
        wait('s.ceasefire')
        page.evaluate('phoneQA.stand()')
        wait('s.cleared && !s.ceasefire && s.secret>=3')
        for floor in range(6):
            page.evaluate('phoneQA.chapter('+str(floor)+')')
            wait('s.ids.includes("quick39_find34_0") && s.floor==='+str(floor))
            self.clear_controls()
            tap('quick39_find34_0','find34')
            tap('back','play')
            if floor == 2:
                page.evaluate('phoneQA.quiet()')
                wait('s.ids.includes("quick39_way37_0")')
                a = self.state()['controls']
                assert [t[0] for t in sorted(a,key=lambda t:t[1]) if t[0].startswith('way37_')] == [
                    t[0][8:] for t in a if t[0].startswith('quick39_way37_')]
                for i in range(3):
                    wait('s.goal==='+str(i))
                    page.wait_for_timeout(240)
                    tap('quick39_way37_'+str(i))
                wait('s.cleared')
                continue
            page.evaluate('phoneQA.boss()')
            wait('["chapter","endChoice"].includes(s.mode) && s.ids.includes("search34")')
            tap('search34','scene34')
            tap('back','chapter' if floor<5 else 'endChoice')
            if floor < 5:
                tap('next','play')
                wait('s.intro && s.ids.includes("go37")')
            else:
                tap('yes','ending')
                tap('inspect32','lightbox32')
                tap('back','ending')
                tap('report','report')
        assert not self.errors, self.errors
        self.page.close()


if __name__ == '__main__':
    with mobile36.serve(Path(__file__).resolve().parents[1]) as address, sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
        for size in [(360,580), (390,844), (430,932)]:
            phone = Upright(browser, address, *size)
            try:
                phone.run()
            except Exception:
                print(size, phone.errors, phone.state())
                raise
            print('PASS portrait',size)
        browser.close()
