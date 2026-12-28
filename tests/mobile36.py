"""Run python3 tests/mobile36.py with Playwright and Chromium.

Uses Chromium's touch injection on an isolated loopback copy. No accounts,
external traffic, persistent data or gameplay cheats. CHROMIUM_PATH selects
an installed browser. Pass --shots DIR to keep optional diagnostic images.
"""
import argparse
import os
import shutil
from contextlib import contextmanager
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Thread

from playwright.sync_api import sync_playwright


# The only state-changing helper starts a fresh game between independent tests.
PROBE = """
let phoneRelease = 0, phoneDown = 0;
canvas.addEventListener('pointerup',()=>{phoneRelease=performance.now()});
canvas.addEventListener('pointerdown',()=>{phoneDown=performance.now()});
window.phoneQA = {
 start() { newRun(0, 0, 'EXPLORE034'); },
 gap() { return phoneDown-phoneRelease; },
 state() {
   const r=canvas.getBoundingClientRect();
   return {mode,turned,swapped:!!config.leftHand36,reach:throw36(),frame:clock,loaded:!loading && statusEl.hidden,handheld:useTouch(),
     screen:[r.left,r.top,r.width,r.height],ids:targets.map(t=>t.id),
     pos:p && [p.x,p.y],room:g?.room,seed:g?.seed,door:c?.doors.indexOf(1),
     moving:p?.moving,
     action:w?.attacking,intro:w?.photoIntro,unlocked:w?.moveLock<=0,fade:mist,
     move:[input.x,input.y],aim:input.a,fire:input.shoot,stick:!!joy,aiming:!!aimTouch,
     dash:w?.dashed||0,direction:p?.dashDir,dashLeft:p?.dashCD,
     traces:g?.story?.traces?.length,bag:c?.found||false,
     zoom:mode==='lightbox32'?panel.zoom:null,fingers:fingers32.size};
 },
 at(id) {
   const t=targets.find(t=>t.id===id);
   if(!t)return null;
   const x=t.x+t.width/2,y=t.y+t.height/2;
   return [x,y,atPoint(x,y)?.id]
 }
};
"""


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


@contextmanager
def serve(root):
    with TemporaryDirectory() as directory:
        tmp = Path(directory)
        text = (root / 'index.html').read_text(encoding='utf-8')
        anchor = 'loginScreen()\n\n})();'
        assert text.count(anchor) == 1, 'Startup hook changed'
        (tmp / 'index.html').write_text(text.replace(anchor, PROBE + anchor), encoding='utf-8')
        for name in ('icon.png', 'dream.webmanifest', 'sw.js'):
            shutil.copyfile(root / name, tmp / name)
        shutil.copytree(root / 'assets', tmp / 'assets')
        with ThreadingHTTPServer(('127.0.0.1', 0), partial(QuietHandler, directory=directory)) as server:
            worker = Thread(target=server.serve_forever, daemon=True)
            worker.start()
            try:
                yield f'http://127.0.0.1:{server.server_port}/'
            finally:
                server.shutdown()
                worker.join()


class Phone:
    def __init__(self, browser, url, portrait, shots):
        self.label = 'rotated' if portrait else 'landscape'
        self.shots = shots
        self.failures = []
        self.errors = []
        self.points = {}
        size = (375, 812) if portrait else (844, 390)
        self.page = browser.new_page(
            viewport=dict(zip(('width', 'height'), size)), device_scale_factor=2,
            has_touch=True, is_mobile=True, service_workers='block',
        )
        self.page.set_default_timeout(8000)
        self.page.on('pageerror', lambda e: self.errors.append(str(e)))
        self.page.on('console', lambda m: self.errors.append(m.text[:220])
                     if m.type == 'error' and 'favicon' not in m.text else None)
        self.page.route('**/*', lambda r: r.continue_() if r.request.url.startswith(url) else r.abort())
        self.session = self.page.context.new_cdp_session(self.page)
        self.page.goto(url, wait_until='domcontentloaded')
        self.page.locator('#tryGame').tap()
        self.wait('s.loaded && s.mode==="title" && s.ids.includes("start")')
        if portrait and not self.state()['turned']:
            self.page.locator('#rotate').tap()
        self.wait('s.turned' if portrait else '!s.turned')
        s = self.state()
        assert s['handheld'], s
        x, y, width, height = s['screen']
        assert x >= -1 and x+width <= size[0]+1 and y >= -1 and y+height <= size[1]+1, s
        self.tap('start', 'setup')
        self.tap('diff0')
        self.tap('seed')
        self.page.locator('#seedForm input').fill('EXPLORE034')
        self.page.locator('#seedForm [type=submit]').tap()
        self.tap('sleep', 'play')
        self.arrive()
        assert self.state()['seed'] == 'EXPLORE034'
        self.snap('start')

    def state(self):
        return self.page.evaluate('phoneQA.state()')

    def wait(self, expression, timeout=7000):
        self.page.wait_for_function(
            '() => {const s=phoneQA.state();return ' + expression + '}',
            timeout=timeout
        )

    def gamepoint(self, key):
        x, y, top = self.page.evaluate('id => phoneQA.at(id)', key)
        assert top == key, (top, key)
        return x, y

    def to_screen(self, x, y):
        s = self.state()
        left, top, width, height = s['screen']
        if s['turned']:
            return left+width*(1-y/720), top+height*x/1280
        return left+width*x/1280, top+height*y/720

    def tap(self, key, mode=None):
        self.page.wait_for_function('id=>!!phoneQA.at(id)', arg=key)
        self.page.touchscreen.tap(*self.to_screen(*self.gamepoint(key)))
        if mode:
            self.wait('s.mode==="' + mode + '" && s.ids.length')

    def arrive(self):
        self.wait('s.mode==="play" && s.ids.length')
        if self.state()['intro']:
            self.tap('confirmIntro32')
        self.wait('!s.intro && s.unlocked && s.fade<=0 && s.ids.includes("find34_0")')

    def snap(self, name):
        if self.shots:
            self.shots.mkdir(exist_ok=True, parents=True)
            self.page.screenshot(path=self.shots/f'mobile36-{self.label}-{name}.png', scale='css')

    def event(self, action, finger=None, x=None, y=None):
        # Supply only changed touch points. A partial release leaves other
        # fingers down, just as on a phone. Cancelling aborts all contacts.
        if action == 'touchCancel':
            if not self.points:
                return
            self.points.clear()
            points = []
        else:
            if action != 'touchEnd':
                sx, sy = self.to_screen(x, y)
                self.points[finger] = dict(x=sx, y=sy, id=finger, radiusX=4, radiusY=4)
            points = [self.points[finger]]
            if action == 'touchEnd':
                del self.points[finger]
        self.session.send('Input.dispatchTouchEvent', {'type': action, 'touchPoints': points})

    def neutral(self):
        s = self.state()
        assert not any(s['move']) and not s['fire'] and s['aim'] is None, s
        assert not s['stick'] and not s['aiming'], s

    def move(self, dx=80, dy=0):
        self.event('touchStart', 1, 155, 546)
        self.event('touchMove', 1, 155+dx, 546+dy)
        self.wait('Math.hypot(...s.move)>.65')

    def aim(self):
        self.event('touchStart', 2, 935, 260)
        self.event('touchMove', 2, 935, 360)
        self.wait('s.fire && s.aim>.95 && s.aim<2.2')

    def simultaneous(self):
        start = self.state()['pos'][0]
        self.move(-75, 0)
        self.aim()
        self.wait(f's.pos[0]<{start-4} && s.move[0]<-.6')
        self.event('touchStart', 3, 1133, 545)
        self.event('touchEnd', 3)
        self.wait('s.dash===1 && s.dashLeft>0')
        s = self.state()
        assert abs(s['direction']) > 2.85, ('dash ignored held movement', s)
        assert s['fire'] and s['aiming'] and s['move'][0] < -.65, s
        self.snap('dash')
        self.event('touchEnd', 2)
        s = self.state()
        assert not s['fire'] and s['aim'] is None and s['move'][0] < -.65, s
        self.event('touchEnd', 1)
        self.neutral()

    def reverse_stick(self):
        # A floating stick must not require retracing the original long drag.
        self.move(190, 0)
        self.event('touchMove', 1, 155 + 190 - 50, 546)
        self.wait('s.move[0]<-.01', timeout=550)
        self.event('touchEnd', 1)
        self.neutral()

    def backward_dash(self):
        # Keep aiming right. Lift movement first, wait for a simulation step
        # with no movement, then tap dash with the newly free thumb.
        for attempt in range(3):
            if attempt:
                self.page.evaluate('phoneQA.start()')
                self.arrive()
            self.move(-75, 0)
            self.event('touchStart', 2, 834, 258)
            self.event('touchMove', 2, 935, 258)
            self.wait('s.moving && s.fire && s.aim!==null && Math.abs(s.aim)<.18')
            self.event('touchEnd', 1)
            self.wait('!s.moving && !s.stick && s.fire')
            self.event('touchStart', 3, 1133, 545)
            gap = self.page.evaluate('phoneQA.gap()')
            self.event('touchEnd', 3)
            if not 0 < gap < 140:
                # Discard an out-of-window browser scheduling delay before
                # asserting game behavior. Never retry an in-window miss.
                self.event('touchCancel')
                continue
            self.wait('s.dash===1 && s.dashLeft>0')
            s = self.state()
            assert abs(s['direction']) > 2.85, ('lost direction after lift', gap, s)
            self.event('touchEnd', 2)
            self.neutral()
            print(self.label, 'lift to backward dash', round(gap), 'ms', flush=True)
            return
        raise AssertionError('Could not inject dash within 140ms of releasing movement')

    def cancellation(self):
        self.move()
        self.aim()
        self.event('touchCancel')
        self.neutral()
        self.move(-75, 0)
        self.event('touchEnd', 1)
        self.neutral()

    def interruption(self):
        self.move()
        self.aim()
        self.page.evaluate("window.dispatchEvent(new Event('blur'))")
        self.wait('s.mode==="pause"')
        self.neutral()
        self.event('touchCancel')
        self.page.evaluate("window.dispatchEvent(new Event('focus'))")
        self.tap('resume', 'play')
        self.neutral()
        self.move()
        self.event('touchStart', 3, *self.gamepoint('pause'))
        self.event('touchEnd', 3)
        self.wait('s.mode==="pause"')
        self.neutral()
        self.event('touchEnd', 1)
        self.tap('resume', 'play')
        self.neutral()

    def reorient(self):
        # Rotation with a thumb down must never leave a movement vector
        # active, regardless of whether the OS sends touchcancel first.
        self.move()
        was_rotated = self.state()['turned']
        self.page.set_viewport_size({'width': 812, 'height': 375} if was_rotated else
                                    {'width': 390, 'height': 844})
        self.wait('s.mode==="pause"')
        self.neutral()
        self.event('touchCancel')
        self.page.set_viewport_size({'width': 375, 'height': 812} if was_rotated else
                                    {'width': 844, 'height': 390})
        self.wait('s.turned' if was_rotated else '!s.turned && s.screen[2]>600')
        self.tap('resume', 'play')
        self.neutral()

    def inspection(self):
        self.tap('find34_0', 'find34')
        self.tap('inspect32', 'lightbox32')
        zoom = self.state()['zoom']
        self.event('touchStart', 1, 530, 351)
        self.event('touchStart', 2, 730, 351)
        self.event('touchMove', 1, 415, 351)
        self.event('touchMove', 2, 845, 351)
        self.wait(f's.zoom>{zoom}*1.3 && s.fingers===2')
        self.snap('pinch')
        self.event('touchEnd', 1)
        self.wait('s.fingers===1')
        self.event('touchCancel')
        self.wait('s.fingers===0')
        self.tap('back', 'find34')
        self.tap('back', 'play')
        self.neutral()

    def cancel_investigation(self):
        self.event('touchStart', 1, *self.gamepoint('find34_0'))
        self.event('touchCancel')
        s = self.state()
        assert s['mode'] == 'play' and not s['traces'], 'cancelled touch recorded a clue'
        self.neutral()

    def item_drag(self):
        x, y = self.gamepoint('seatBag')
        self.event('touchStart', 1, x, y)
        self.event('touchMove', 1, x - 112, y)
        self.page.wait_for_timeout(95)
        # End back on the item. It is still a drag, not a tap.
        self.event('touchMove', 1, x, y)
        self.event('touchEnd', 1)
        self.page.wait_for_timeout(120)
        s = self.state()
        assert s['mode'] == 'play' and not s['bag'], ('drag opened the bag', s['mode'])
        self.neutral()
        self.tap('seatBag', 'bag32')
        self.tap('back', 'play')

    def door_drag(self):
        key = 'door' + str(self.state()['door'])
        x, y = self.gamepoint(key)
        self.event('touchStart', 1, x, y)
        self.event('touchMove', 1, x - 170 if x > 640 else x + 170, y)
        self.event('touchEnd', 1)
        self.page.wait_for_timeout(140)
        assert self.state()['room'] == 0, 'drag over a door changed rooms'
        self.neutral()

    def door_tap(self):
        self.tap('find34_0', 'find34')
        self.tap('choice0', 'play')
        self.wait('s.unlocked')
        self.tap('door' + str(self.state()['door']))
        self.wait('s.room===1 && s.action && s.fade<=0')
        self.snap('combat')
        self.tap('pause', 'pause')
        self.neutral()

    def door_walk(self):
        dx, dy = ((0, -80), (80, 0), (0, 80), (-80, 0))[self.state()['door']]
        self.move(dx, dy)
        self.wait('s.room===1 && s.action')
        s = self.state()
        assert s['stick'] and s['move'][0]*dx + s['move'][1]*dy > 35, (
            'entering a room dropped held movement', s)
        x, y = s['pos']
        self.wait(f'(s.pos[0]-{x})*{dx}+(s.pos[1]-{y})*{dy}>1600', timeout=1200)
        self.event('touchEnd', 1)
        self.neutral()
        self.tap('pause', 'pause')

    def action_buffer(self):
        # A tap early in cooldown expires, one in the final 120 ms executes once.
        def dash():
            self.event('touchStart', 3, 1133, 545)
            self.event('touchEnd', 3)
        dash()
        self.wait('s.dash===1 && s.dashLeft>.9')
        dash()
        self.wait('s.dashLeft===0')
        assert self.state()['dash']==1, 'stale dash leaked into next cooldown'
        dash()
        self.wait('s.dash===2 && s.dashLeft>0 && s.dashLeft<.112')
        dash()
        self.wait('s.dash===3 && s.dashLeft>0',timeout=700)
        self.neutral()

    def mirror_controls(self):
        self.tap('pause', 'pause')
        self.tap('settings','settings')
        self.tap('hand36')
        self.tap('stick36')
        self.wait('s.swapped && s.reach===26')
        self.tap('back','pause')
        self.tap('resume','play')
        self.event('touchStart',1,1125,546)
        self.event('touchMove',1,1098,546)
        self.wait('s.move[0]<-.95 && s.stick')
        self.event('touchStart',2,310,300)
        self.event('touchMove',2,310,380)
        self.wait('s.fire && s.aim>1.4 && s.aim<1.7')
        self.event('touchStart',3,147,545)
        self.event('touchEnd',3)
        self.wait('s.dash===1 && Math.abs(s.direction)>2.85')
        self.snap('mirrored')
        self.event('touchCancel')
        self.neutral()
        self.tap('pause','pause')
        self.tap('settings','settings')
        self.tap('stick36')
        self.wait('s.reach===48')
        self.tap('stick36')
        self.tap('hand36')
        self.wait('!s.swapped && s.reach===36')
        self.tap('back','pause')

    def run(self):
        for i, check in enumerate((self.simultaneous, self.reverse_stick, self.backward_dash,
                                   self.cancellation, self.interruption,
                                   self.reorient, self.inspection, self.cancel_investigation,
                                   self.item_drag, self.door_drag, self.door_tap, self.door_walk,
                                   self.action_buffer, self.mirror_controls)):
            if i:
                self.page.evaluate('phoneQA.start()')
                self.arrive()
            try:
                check()
                print(self.label, check.__name__, 'OK', flush=True)
            except Exception as err:
                self.snap('failure-' + check.__name__)
                self.failures.append((self.label, check.__name__, str(err)))
                print(self.label, check.__name__, 'FAILED', str(err), self.state(), flush=True)
            finally:
                self.event('touchCancel')
        self.page.close()
        return self.failures + self.errors


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--shots', type=Path)
    parser.add_argument('--root', type=Path, help='Release directory containing index.html')
    args = parser.parse_args()
    folder = Path(__file__).resolve().parent
    root = args.root or (folder/'build' if (folder/'build/index.html').is_file() else folder.parent)
    failures = []
    with serve(root) as url, sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'))
        try:
            for portrait in (False, True):
                failures.extend(Phone(browser, url, portrait, args.shots).run())
        finally:
            browser.close()
    assert not failures, failures
    print('All mobile controls passed.')


if __name__ == '__main__':
    main()
