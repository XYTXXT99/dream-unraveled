// Node 22+. From the repository root run node tests/minutes37.cjs.
// Execute the game embedded in index.html. Rendering and storage are local
// stubs. Combat victories and travel are scripted, puzzle buttons are real.
'use strict';
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const file = process.argv[2] || [path.join(__dirname, '..', 'index.html'),
  path.join(__dirname, 'build', 'index.html')].find(name => fs.existsSync(name));
const source = fs.readFileSync(file, 'utf8').split('<script>')[1].split('</script>')[0];
const anchor = source.lastIndexOf('loginScreen()');
assert(anchor > 0 && source.includes('function drawMinute37('), 'Expected the game with the five missing minutes');
const stub = () => {}, els = {}, gradient = () => ({addColorStop: stub});
function context() {
  const graphics = {globalAlpha: 1, getImageData: () => ({data: []}), measureText: text => ({width: String(text).length * 20}),
    createLinearGradient: gradient, createRadialGradient: gradient};
  return new Proxy(graphics, {get: (o, k) => o[k] ?? stub});
}
const byId = key => els[key] ??= {
  value: '', style: {}, getContext: context, querySelector: byId, focus: stub, remove: stub,
  addEventListener: stub, setAttribute: stub
};
const document = {querySelector: byId, getElementById: byId, createElement: () => ({getContext: context}),
  addEventListener: stub, body: {classList: {remove: stub}}};
function storage() {
  const data = new Map();
  return {getItem: k => data.get(k) ?? null, removeItem: k => data.delete(k), setItem: (k,v) => data.set(k, String(v))};
}
function checkMinutes() {
  hooks = {...hooks, sound() {}, music() {}};
  const seed = 'MINUTES37';
  const signs = ['here', 'erase', 'open'];
  const solver = [null, solverMarket37, solverPost37, solverMirror37, solverTrain37, solverClock37];
  const shapes = seq(6).map(() => new Map()), mapCounts = seq(6).map(() => new Set());
  const arrivals = new Set(), combinations = new Set(), endingsSeen = new Map(), lines = new Set();
  const reloads = [0,0];
  let played = 0, walks = 0, clicks = 0;
  const tag = () => [g.seed, g.story.sign, g.floor, g.room, mode, minutes37().map(z => z.d).join('')].join('/');
  // Ignore room IDs, generation order, props and decoration numbers. Only
  // occupied cells, their roles and openings count as changes to the map.
  const shape = () => JSON.stringify(g.map
    .map(r => [r.x, r.y, r.kind, r.doors.map(id => Number(id >= 0))])
    .sort((a,b) => a[0] - b[0] || a[1] - b[1]));
  const route = () => [signs.indexOf(g.story.sign), ...minutes37().map(z => z.d)].join('');
  function paint(draw) {
    targets = [];
    capture = true;
    draw();
  }
  function tap(id) {
    const t = targets.find(q => q.id === id);
    assert(t, 'Missing target ' + id + ' at ' + tag());
    assert.equal(atPoint(t.x + t.width/2, t.y + t.height/2), t, 'Obscured button ' + id + ' at ' + tag());
    assert(t.x >= 0 && t.y >= 0 && t.x + t.width <= W && t.y + t.height <= H, 'Offscreen ' + id);
    runTarget(t);
    clock += .14;
  }
  function reload() {
    const daily = !!g.daily;
    const state = () => clone([g.seed, g.floor, g.room, shape(), mode, minutes37(), g.story.draft37,
      g.story.sign, c.pace37, c.peace37, w.way37?.step, g.items, g.loot.n, g.clears]);
    const saved = clone(profile), before = state();
    verified(saved);
    profile = profile0();
    config = profile.settings;
    loadGame();
    assert(storageOk);
    assert.deepEqual(profile, saved, 'Storage mismatch at ' + tag());
    continueRun(daily);
    assert.deepEqual(state(), before, 'Reload changed state at ' + tag());
    reloads[+daily]++;
  }
  function rewardRoom() {
    assert.equal(mode, 'loot', tag());
    chooseRelic(panel.offers.find(id => id !== 'crown'));
    if (mode === 'active') activateItem(panel.offers[0]);
    assert.equal(mode, 'play', tag());
  }
  function start(d, daily = false) {
    if (daily) beginDaily('20261228');
    else {
      profile = profile0();
      config = profile.settings;
      newRun(0, 0, seed);
    }
    w.photoIntro = false;
    assert.equal(g.floor, 0);
    enter(1);
    victory();
    rewardRoom();
    openRegister();
    assert.equal(mode, 'rollCall32');
    paint(drawRegister);
    tap(d === 2 ? 'back' : 'choice' + d);
    assert.equal(mode, 'play');
    assert.equal(g.story.sign, signs[d]);
  }
  function solve(d, inherited, save) {
    const f = g.floor, loot = g.loot.n, original = shape();
    paint(stand37);
    tap('minute37');
    assert.equal(mode, 'minute37', tag());
    assert.equal(kit37().route, inherited, tag());
    if (save) {
      paint(drawMinute37);
      tap('hint37');
      assert(kit37().help);
    }
    let moves = 0;
    for (let frame = 0; mode === 'minute37' && frame < 40; frame++) {
      paint(drawMinute37);
      if (mode !== 'minute37') break;
      const id = solver[f](panel.board);
      if (!id) {
        assert.equal(f, 2, 'No next move at ' + tag());
        clock += .25;
        continue;
      }
      tap(id);
      clicks++;
      if (++moves === 1 && save && mode === 'minute37' && id !== 'p37_send') {
        const draft = clone(g.story.draft37);
        assert.deepEqual(profile[g.daily ? 'dailyLast' : 'last'].story.draft37, draft, 'Move was not saved at ' + tag());
        paint(drawMinute37);
        tap('back');
        reload();
        start37();
        assert.equal(mode, 'minute37');
        assert.deepEqual(panel, draft);
      }
    }
    assert(moves > 0);
    assert.equal(mode, 'answer37', 'Unsolved puzzle at ' + tag());
    if (save) {
      paint(drawAnswer37);
      tap('back');
      reload();
      start37();
      assert.equal(mode, 'answer37');
    }
    paint(drawAnswer37);
    for (const j of [0,1,2]) assert(targets.some(t => t.id === 'choice' + j), tag());
    tap('choice' + d);
    assert.equal(mode, 'play', tag());
    assert.equal(g.story.draft37, undefined);
    const z = record37();
    assert.deepEqual([z.f, z.d, z.r], [f, d, inherited], tag());
    assert.equal(shape(), original, 'Current rooms changed after the choice at ' + tag());
    assert.equal(g.loot.n, loot, 'Puzzle changed loot at ' + tag());
    assert(validMinutes37(g));
    start37();
    assert.equal(mode, 'play', 'Puzzle reward can be replayed at ' + tag());
    if (save) reload();
    played++;
  }
  function quiet(save) {
    const before = g.clears;
    enter(1, g.map[1].doors.indexOf(0));
    assert(w.way37 && w.attacking && !w.foes.length && !c.clear, tag());
    if (save) {
      touchWay37((walkGoal37(w.way37) + 1) % 3);
      assert(!c.clear && w.way37.step === 0);
      w.t += .4;
    }
    let n = 0;
    while (w.way37 && n++ < 4) {
      const i = walkGoal37(w.way37);
      assert(w.way37.points[i], tag());
      touchWay37(i);
      if (w.way37 && save) reload();
      w.t += .3;
    }
    assert.equal(n, [0,1,3,1,1,3][g.floor]);
    assert(c.clear && c.peace37 && !w.way37, tag());
    assert.equal(g.clears, before + 1);
    if (save) reload();
    if(g.floor%2){
      assert.equal(mode, 'play', tag());
    }else{
      assert.equal(panel.offers.length,2,tag());
      rewardRoom();
    }
    if (save) {
      enter(0);
      enter(1);
      assert(!w.way37 && !w.attacking && c.clear, tag());
      assert.equal(g.clears, before + 1);
    }
    walks++;
  }
  function boss(d) {
    enter(g.map.find(r => r.kind === 'boss').id);
    const foe = w.foes.find(t => t.kind === 'boss');
    assert(foe, tag());
    pact37();
    assert(!w.pact37, tag());
    w.bad = [{x:p.x, y:p.y}];
    p.dashCD = 1;
    foe.hp = foe.max * .49;
    pact37();
    assert(w.pact37, tag());
    assert.equal(!!w.bad[0].dead, d === 0, tag());
    assert.equal(foe.frozen > 0, d === 1, tag());
    assert.equal(p.dashCD === 0, d === 2, tag());
    w.bad[0].dead = false;
    p.dashCD = 1;
    foe.frozen = 0;
    pact37();
    assert(!w.bad[0].dead && !foe.frozen && p.dashCD === 1, 'Repeated boon at ' + tag());
    victory();
    if (g.floor < 5) keepsake(0);
  }
  function finish(d, save) {
    assert.equal(mode, 'endChoice');
    if (save) reload();
    const id = 18 + d;
    assert.deepEqual(storyChoices().filter(x => x >= 18), [id], tag());
    finishRun(true, false, id);
    assert.equal(lastReport.ending, id);
    assert(profile.ends.includes(id));
    const story = [lastReport.recollection, lastReport.postscript, lastReport.reply];
    assert(story.every(line => line && !line.includes('undefined')), tag());
    assert.equal(profile[g.daily ? 'dailyLast' : 'last'], null);
    return JSON.stringify(story);
  }
  function countMap(prefix) {
    const f = g.floor, graph = shape(), seen = shapes[f];
    if (seen.has(prefix)) assert.equal(graph, seen.get(prefix), 'Replay drift at ' + tag());
    else seen.set(prefix, graph);
    mapCounts[f].add(graph);
  }
  function journey(answer, daily = false, save = false) {
    start(answer[0], daily);
    if (!daily) countMap('');
    for (let f = 1; f <= 5; f++) {
      descend();
      w.photoIntro = false;
      assert.equal(g.floor, f);
      assert.equal(route(), answer.slice(0, f).join(''));
      assert.equal(minutes37().length, f - 1);
      if (!daily) {
        countMap(route());
        if (f === 5) arrivals.add(route());
      }
      solve(answer[f], answer[f-1], save);
      assert.equal(route(), answer.slice(0, f+1).join(''));
      quiet(save);
      boss(answer[f]);
    }
    const final = finish(answer[5], save);
    if (!daily) {
      combinations.add(route());
      lines.add(final);
      endingsSeen.set(lastReport.ending, 1 + (endingsSeen.get(lastReport.ending) || 0));
    }
  }
  // First verify coexisting ordinary and daily slots, including an unfinished task.
  start(1);
  descend();
  start37();
  paint(drawMinute37);
  tap(solverMarket37(panel.board));
  const ordinary = clone(profile.last);
  journey([0,1,2,0,1,2], true, true);
  assert.deepEqual(profile.last, ordinary);
  continueRun();
  reload();
  start37();
  assert.deepEqual(panel, ordinary.story.draft37);
  assert.equal(panel.board.claim37, 1);
  assert.equal(profile.dailyLast, null);
  // Leave a puzzle unfinished. Its draft cannot bleed into the next chapter.
  // Skipping it must leave ordinary encounters and the original endings usable.
  const corrupt = clone(profile);
  corrupt.last.story.draft37.r = 2;
  assert.throws(() => verified(corrupt), 'Accepted a mismatched incoming route');
  const broken=clone(profile);
  broken.last.story.draft37.board={claim37:99};
  assert.throws(() => verified(broken),'Accepted an invalid locker number');
  exit37();
  enter(1);
  assert(w.attacking && !w.way37 && w.foes.length);
  descend();
  assert(!g.story.draft37 && !record37(1));
  assert.equal(route37(), 2);
  reload();
  while (g.floor < 5) descend();
  solve(2, 2, false);
  quiet(false);
  boss(2);
  assert.deepEqual(storyChoices().filter(x => x >= 18), []);
  finishRun(true, false, 18);
  assert(lastReport.ending < 18 && !profile.ends.includes(18));
  played = walks = clicks = 0;
  // All six answers are made in order. The last one cannot change the map
  // the player is already standing on, so each tower gets three replays.
  for (let n = 0; n < 3**6; n++) {
    const answer = [...n.toString(3).padStart(6, '0')].map(Number);
    journey(answer, false, answer.slice(1).every(x => x === answer[0]));
  }
  assert.deepEqual(shapes.map(a => a.size), [1,3,9,27,81,243]);
  assert.equal(arrivals.size, 243);
  assert.equal(combinations.size, 729);
  assert.equal(played, 5 * 729);
  assert.equal(walks, 5 * 729);
  for (const id of [18,19,20]) assert.equal(endingsSeen.get(id), 243);
  assert.deepEqual(mapCounts.map(s => s.size), [1,3,9,27,81,243]);
  assert.equal(lines.size, 729);
  assert(reloads.every(n => n > 0));
  console.log({seed, routesToTower: arrivals.size, choicesIncludingTower: combinations.size,
    distinctMapsByChapter: mapCounts.map(s => s.size), endings: Object.fromEntries(endingsSeen),
    distinctFinalTexts: lines.size, puzzles: played, buttonTaps: clicks, quietRooms: walks,
    ordinaryReloads: reloads[0], dailyReloads: reloads[1]});
}
const run = new Function('window', 'document', 'location', 'navigator', 'localStorage', 'sessionStorage', 'assert', 'fetch',
  source.slice(0, anchor) + '\n(' + checkMinutes.toString() + ')();\n})();');
run({addEventListener: stub}, document, {protocol: 'test:'}, {}, storage(), storage(), assert, () => assert.fail('Unexpected fetch'));
