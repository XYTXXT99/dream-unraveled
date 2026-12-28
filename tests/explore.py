"""Browser regression for the six-chapter exploration route.

Run python3 tests/explore.py [--desktop | --touch] from the checkout.
Requires Playwright and Chromium. CHROMIUM_PATH can select a system browser.
Runs a temporary, instrumented copy on loopback. Only combat and travel to
bosses are skipped. Choices, saves and endings use the normal game controls.
Screenshots are written to shots/explore-*.png.
"""

import argparse
import os
import shutil
from contextlib import contextmanager, suppress
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Thread

from playwright.sync_api import sync_playwright


HOOK = """
window.exploreQA = {
  full() {config.detail392=true}, // This route visits every investigation slot.
  ready(m, id) {
    return !loading && document.querySelector('#status').hidden && mode === m &&
      targets.length > 0 && (!id || targets.some(t => t.id === id));
  },
  point(id) {
    const t = targets.find(t => t.id === id);
    if (!t) return null;
    const x = t.x + t.width / 2, y = t.y + t.height / 2;
    const r = canvas.getBoundingClientRect();
    const px = turned ? r.right - y * r.width / H : r.left + x * r.width / W;
    const py = turned ? r.top + x * r.height / W : r.top + y * r.height / H;
    return [px, py, atPoint(x,y)?.id];
  },
  state() {
    return {
      mode, ids: targets.map(t => t.id), floor: g?.floor, seed: g?.seed,
      room: g?.room, scene: c?.scene, clear: c?.clear, active: g?.active,
      toExam: c?.doors.indexOf(1), unlocked: w?.moveLock <= 0,
      fighting: w?.attacking, trace: mode === 'find34' ? panel.idx : null,
      zoom: mode === 'lightbox32' ? panel.zoom : null,
      flip: mode === 'lightbox32' && panel.flip, faded: mist <= 0, frame: clock,
      page: mode === 'story32' ? [panel.f, panel.offset] : null,
      ending: lastReport?.ending, history: profile.history[0]?.ending,
      ends: profile.ends, saved: profile.last?.seed
    };
  },
  facts() {
    return {
      seed:g.seed, floor:g.floor, room:g.room, scene:c.scene, visits:c.visits,
      sugar:g.sugar, coins:g.coins, items:g.items, rerolls:g.rerolls,
      hp:p.hp, max:p.max, loot:g.loot.n, story:g.story,
      map:g.map.map(r => [r.seen,r.visited,r.used,r.clear,r.pin32])
    };
  },
  clearExam() {
    if (mode !== 'play' || g.floor !== 0 || g.room !== 1 || !w.attacking)
      throw Error('Expected the first exam room in combat');
    victory();
  },
  clearBoss() {
    if (mode !== 'play' || w.attacking) throw Error('Expected a safe room');
    enter(g.map.find(r => r.kind === 'boss').id);
    victory();
  }
};
"""


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


@contextmanager
def serve(root):
    """Keep the release files and other concurrent runs untouched."""
    with TemporaryDirectory() as directory:
        tmp = Path(directory)
        html = (root / "index.html").read_text(encoding="utf-8")
        marker = "loginScreen()\n\n})();"
        assert html.count(marker) == 1, "Cannot locate game startup"
        (tmp / "index.html").write_text(html.replace(marker, HOOK + marker), encoding="utf-8")
        for filename in ("dream.webmanifest", "icon.png", "sw.js"):
            shutil.copyfile(root / filename, tmp / filename)
        shutil.copytree(root / "assets", tmp / "assets")
        handler = partial(QuietHandler, directory=directory)
        with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server:
            thread = Thread(target=server.serve_forever, daemon=True)
            thread.start()
            try:
                yield f"http://127.0.0.1:{server.server_port}/"
            finally:
                server.shutdown()
                thread.join()


class Route:
    def __init__(self, page, touch, shots):
        self.page = page
        self.touch = touch
        self.device = "touch" if touch else "desktop"
        self.shots = shots
        self.errors = []
        page.set_default_timeout(12000)
        page.on("pageerror", lambda e: self.errors.append(str(e)))
        page.on("console", self.on_console)

    def on_console(self, message):
        if message.type == "error" and "favicon" not in message.text:
            self.errors.append(message.text[:300])

    def state(self):
        return self.page.evaluate("exploreQA.state()")

    def facts(self):
        return self.page.evaluate("exploreQA.facts()")

    def check_facts(self, before):
        after = self.facts()
        changed = [k for k in before if before[k] != after[k]]
        if "story" in changed:
            changed.extend(
                f"story.{key}" for key in before["story"].keys() | after["story"].keys()
                if before["story"].get(key) != after["story"].get(key)
            )
        assert not changed, f"Unexpected state changes: {changed}"

    def wait(self, mode, target=""):
        self.page.wait_for_function(
            "([m,t]) => window.exploreQA?.ready(m,t)", arg=[mode, target]
        )

    def click(self, target, mode=None):
        self.page.wait_for_function("t => !!exploreQA.point(t)", arg=target)
        x, y, top = self.page.evaluate("t => exploreQA.point(t)", target)
        assert top == target, f"{top} obscures {target}"
        if self.touch:
            self.page.touchscreen.tap(x, y)
        else:
            self.page.mouse.click(x, y)
        if mode:
            self.wait(mode)

    def snap(self, name):
        # A flip changes the lens state immediately. Capture the next canvas paint.
        self.page.wait_for_function(
            "v => exploreQA.state().frame > v && exploreQA.state().faded",
            arg=self.state()["frame"],
        )
        self.page.screenshot(path=self.shots / f"explore-{self.device}-{name}.png")

    def idle(self):
        self.page.wait_for_function(
            "() => exploreQA.ready('play') && !exploreQA.point('confirmIntro32') "
            "&& exploreQA.state().unlocked"
        )

    def arrive(self):
        self.wait("play")
        if "confirmIntro32" in self.state()["ids"]:
            self.click("confirmIntro32")
        self.idle()

    def start(self, url):
        self.page.goto(url, wait_until="domcontentloaded")
        guest = self.page.locator("#tryGame")
        guest.tap() if self.touch else guest.click()
        self.wait("title", "start")
        self.page.evaluate("exploreQA.full()")
        self.click("start", "setup")
        self.click("diff0")
        self.click("seed")
        self.page.locator("#seedForm input").fill("EXPLORE034")
        submit = self.page.locator("#seedForm [type=submit]")
        submit.tap() if self.touch else submit.click()
        self.click("sleep", "play")
        self.arrive()
        state = self.state()
        assert (state["seed"], state["floor"], state["room"]) == ("EXPLORE034", 0, 0)
        assert state["scene"] == "classroom", state

    def resume(self):
        before = self.facts()
        self.page.reload(wait_until="domcontentloaded")
        self.wait("title", "continue")
        self.click("continue", "play")
        self.arrive()
        self.check_facts(before)
        self.snap("resumed")

    def inspect(self, label):
        before = self.facts()
        index = self.state()["trace"]
        self.click("inspect32", "lightbox32")
        self.wait("lightbox32", "zoomIn32")
        initial = self.state()["zoom"]
        assert initial > 1, initial
        self.snap(label + "-zoom")
        self.click("zoomIn32")
        self.page.wait_for_function("z => exploreQA.state().zoom > z", arg=initial)
        if label in ("desk", "board", "exam-item"):
            assert not self.state()["flip"]
            self.click("flip32")
            self.page.wait_for_function("() => exploreQA.state().flip")
            self.snap(label + "-back")
            self.click("flip32")
            self.page.wait_for_function("() => !exploreQA.state().flip")
        if self.touch:
            self.click("back", "find34")
        else:
            self.page.keyboard.press("Escape")
            self.wait("find34")
        assert self.state()["trace"] == index
        self.check_facts(before)

    def trace(self, slot, decision):
        state = self.state()
        index = state["trace"]
        traces = self.facts()["story"]["traces"]
        assert isinstance(index, int) and 0 <= index < len(traces), (state, traces)
        entry = traces[index]
        assert (entry["f"], entry["r"], entry["i"], entry["d"]) == (
            state["floor"], state["room"], slot, decision
        ), entry
        assert 0 <= entry["k"] < 6 and 0 <= entry["a"] < 3, entry
        assert "inspect32" in state["ids"] and "back" in state["ids"]
        if decision == -1:
            assert {"choice0", "choice1"} <= set(state["ids"]), state
        else:
            assert not any(t.startswith("choice") for t in state["ids"]), state
        return index

    def choose(self, slot, decision, label):
        self.idle()
        self.click(f"find34_{slot}", "find34")
        index = self.trace(slot, -1)
        self.snap(label)
        self.inspect(label)
        assert self.trace(slot, -1) == index
        self.click(f"choice{decision}", "play")
        traces = self.facts()["story"]["traces"]
        entry = traces[index]
        assert entry["d"] == decision, entry
        locked = [(t["f"], t["k"]) for t in traces if t["d"] >= 0]
        assert len(locked) == len(set(locked)), traces
        return index, entry

    def review(self, first, second):
        before = self.facts()
        self.click("pause", "pause")
        self.click("book32", "story32")
        page = self.state()["page"]
        self.snap("book")
        self.click("cabinet34", "cabinet34")
        self.snap("cabinet")
        for slot, index in enumerate((first, second)):
            self.click(f"record34_{index}", "find34")
            assert self.trace(slot, slot) == index
            if index == first:
                self.snap("replay")
                self.inspect("replay")
            self.click("back", "cabinet34")
        self.click("back", "story32")
        assert self.state()["page"] == page
        self.click("back", "pause")
        self.click("resume", "play")
        self.check_facts(before)

    def review_progress(self, thread):
        """More than one page, then the completed thread alone."""
        before = self.facts()
        self.click("pause", "pause")
        self.click("book32", "story32")
        self.click("cabinet34", "cabinet34")
        self.snap("progress")
        self.click("older34")
        self.wait("cabinet34", "record34_0")
        self.click("newer34")
        self.wait("cabinet34", "older34")
        self.click(f"thread34_{thread}")
        self.wait("cabinet34", "record34_0")
        ids = {name for name in self.state()["ids"] if name.startswith("record34_")}
        expected = {
            f"record34_{i}" for i, t in enumerate(before["story"]["traces"])
            if t["k"] == thread and t["a"] >= 0
        }
        assert ids == expected and len(ids) == 3, (ids, expected)
        self.snap("filtered")
        self.click("record34_0", "find34")
        assert self.state()["trace"] == 0
        self.snap("previous")
        self.click("back", "cabinet34")
        assert ids == {name for name in self.state()["ids"] if name.startswith("record34_")}
        self.click("back", "story32")
        self.click("back", "pause")
        self.click("resume", "play")
        self.check_facts(before)

    def repeat(self, first, second):
        before = self.facts()
        for slot, index in enumerate((first, second)):
            self.idle()
            self.click(f"find34_{slot}", "find34")
            assert self.trace(slot, slot) == index
            if slot == 0:
                self.snap("read-only")
                self.inspect("read-only")
            self.click("back", "play")
            self.check_facts(before)

    def enter_exam(self):
        self.idle()
        direction = self.state()["toExam"]
        assert 0 <= direction <= 3
        self.click("door" + str(direction))
        self.page.wait_for_function("() => exploreQA.state().room === 1")
        self.wait("play")
        state = self.state()
        assert state["scene"] == "exam" and state["fighting"], state
        assert not any(t.startswith("find34_") for t in state["ids"]), state
        self.page.evaluate("exploreQA.clearExam()")
        self.wait("loot")
        self.click("choice0", "active")
        self.click("choice0", "play")
        state = self.state()
        assert state["clear"] and not state["fighting"] and state["active"] >= 0
        self.wait("play", "find34_0")
        self.idle()
        self.snap("exam")
        self.click("find34_0", "find34")
        self.trace(0, -1)
        self.snap("exam-item")
        self.inspect("exam-item")
        self.click("back", "play")

    def visit_scene(self, origin):
        self.click("search34", "scene34")
        self.snap(origin + "-scene")
        self.click("find34_0", "find34")
        self.trace(0, -1)
        self.snap(origin + "-spot")
        self.click("back", "scene34")
        self.click("back", origin)

    def next_chapter(self, floor):
        self.page.evaluate("exploreQA.clearBoss()")
        self.wait("keepsake")
        self.click("choice0", "chapter")
        if floor == 0:
            self.snap("chapter")
            self.visit_scene("chapter")
        self.click("next", "play")
        self.arrive()
        state = self.state()
        assert (state["floor"], state["room"]) == (floor + 1, 0), state

    def finish(self, ending):
        self.page.evaluate("exploreQA.clearBoss()")
        self.wait("endChoice")
        self.visit_scene("endChoice")
        self.snap("choices")
        assert "end" + str(ending) in self.state()["ids"]
        self.click("end" + str(ending), "ending")
        self.snap("ending")
        self.click("report", "report")
        state = self.state()
        assert state["ending"] == state["history"] == ending, state
        assert state.get("saved") is None
        self.page.reload(wait_until="domcontentloaded")
        self.wait("title", "start")
        self.page.evaluate("exploreQA.full()")
        state = self.state()
        assert state["history"] == ending and ending in state["ends"], state
        assert "continue" not in state["ids"]

    def run(self, url):
        self.start(url)
        self.wait("play", "find34_0")
        self.wait("play", "find34_1")
        self.snap("classroom")
        first, desk = self.choose(0, 0, "desk")
        second, board = self.choose(1, 1, "board")
        assert first != second and desk["k"] != board["k"], (desk, board)
        assert desk["a"] == board["a"] == 0
        self.review(first, second)
        self.resume()
        self.repeat(first, second)
        self.enter_exam()
        for floor in range(1, 6):
            self.next_chapter(floor - 1)
            self.wait("play", "find34_0")
            self.wait("play", "find34_1")
            if floor <= 2:
                _, entry = self.choose(0, 0, f"chapter-{floor + 1}")
                assert (entry["k"], entry["a"]) == (desk["k"], floor), entry
            if floor == 2:
                self.review_progress(desk["k"])
        ending = 8 + desk["k"]
        self.finish(ending)
        print(self.device, "unlocked ending", ending, flush=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    devices = parser.add_mutually_exclusive_group()
    devices.add_argument("--desktop", action="store_true")
    devices.add_argument("--touch", action="store_true")
    parser.add_argument("--root", type=Path, default=Path(__file__).resolve().parents[1])
    args = parser.parse_args()
    shots = Path("shots")
    shots.mkdir(exist_ok=True)
    with serve(args.root) as url, sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"))
        try:
            for touch in (False, True):
                if (args.desktop and touch) or (args.touch and not touch):
                    continue
                context = browser.new_context(
                    viewport={"width": 844 if touch else 1280, "height": 390 if touch else 720},
                    has_touch=touch, is_mobile=touch,
                )
                route = Route(context.new_page(), touch, shots)
                try:
                    route.run(url)
                    assert not route.errors, route.errors[:5]
                    print("PASS", route.device, flush=True)
                except Exception:
                    print("FAIL", route.device, route.errors[:5], flush=True)
                    with suppress(Exception):
                        print(route.state(), flush=True)
                        route.snap("error")
                    raise
                finally:
                    context.close()
        finally:
            browser.close()


if __name__ == "__main__":
    main()
