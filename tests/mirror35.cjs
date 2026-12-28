// Node 22+. Run node tests/mirror35.cjs or MIRROR_N=1000 node tests/mirror35.cjs.
// Add SAME_SEED=1 to compare 1,024 choices on a single starting map.
// Tests the released simulation, in-memory saves, real choices, walking, and door logic.
// Scripted room entry and victory keep this independent of combat balance and skill.
'use strict';
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const file = process.argv[2] || [path.join(__dirname, '..', 'index.html'),
  path.join(__dirname, 'build', 'index.html')].find(name => fs.existsSync(name));
const code = fs.readFileSync(file, 'utf8').split('<script>')[1].split('</script>')[0];
const anchor = code.lastIndexOf('loginScreen()');
assert(anchor > 0, 'Missing game entry point');
const stub = () => {}, els = {}, byId = k => els[k] ??= {
  value: '', style: {}, getContext: () => ({}), querySelector: byId, focus: stub, remove: stub,
  addEventListener: stub, setAttribute: stub
};
const document = {querySelector: byId, getElementById: byId, addEventListener: stub, body: {classList: {remove: stub}}};
function memoryStorage() {
  const data = new Map();
  return {getItem: k => data.get(k) ?? null, removeItem: k => data.delete(k), setItem: (k, v) => data.set(k, String(v))};
}
function checkWorld() {
  hooks = {...hooks, sound() {}, music() {}};
  const N = Number(process.env.MIRROR_N || 100);
  assert(Number.isInteger(N) && N >= 25, 'MIRROR_N must be an integer >= 25');
  const tested = new Set(), variants = new Set(), paths = new Set(), patterns = new Set();
  let maps = 0, rooms = 0, saves = 0, puzzles = 0, remote = 0;
  const tag = () => [g.seed, g.floor, g.room].join('/');
  const shape = map => map.map(r => [r.x, r.y, r.kind, r.doors]);
  const furniture = room => dreamBlocks(room, g.floor).filter(b => !b.soft).map(b => [b.kind, b.x, b.y]);
  const layout = map => map.map(r => [r.scene, r.layout, r.deco, furniture(r)]);
  const roomOf = kind => g.map.find(r => r.kind === kind);
  function start(seed) {
    profile = profile0();
    config = profile.settings;
    newRun(0, 0, seed);
    w.photoIntro = false;
    w.moveLock = 0;
  }
  function chooseFirst(d) {
    const k = w.spots34[0].k, loot = g.loot.n;
    openFind34(0);
    assert.equal(mode, 'find34', tag());
    chooseFind34(d);
    assert.equal(mode, 'play', tag());
    const z = g.story.traces[0];
    assert.deepEqual([z.k, z.d], [k, d], tag());
    assert.equal(g.loot.n, loot, 'Reading a choice rerolled loot');
    return k;
  }
  function checkGraph() {
    const seen = new Set([0]), cells = new Set();
    for (const id of seen) {
      const r = g.map[id];
      assert(r && r.id === id, tag());
      assert.equal(r.doors.length, 4, tag());
      assert(dreamLabels[r.scene] && roomData[r.kind], tag());
      assert(!cells.has(r.x + '/' + r.y), 'Overlapping rooms at ' + tag());
      cells.add(r.x + '/' + r.y);
      for (const [i, n] of r.doors.entries()) {
        if (n === -1) continue;
        const t = g.map[n];
        assert(t && t.doors[(i + 2) % 4] === id, 'One-way door at ' + tag());
        assert.equal(t.x - r.x, DX[i] || 0, tag());
        assert.equal(t.y - r.y, DY[i] || 0, tag());
        seen.add(n);
      }
    }
    assert.equal(seen.size, g.map.length, 'Disconnected map at ' + tag());
    assert.equal(g.map.filter(r => r.kind === 'boss').length, 1);
    assert.equal(g.map.filter(r => r.kind === 'secret').length, 1);
    assert(g.map[0].doors.includes(1) && roomOf('boss').doors.includes(roomOf('gate').id));
    maps++;
    rooms += seen.size;
  }
  function checkSpawns() {
    for (const a of [p, ...w.foes]) {
      assert(Number.isFinite(a.x) && Number.isFinite(a.y) && a.r > 0, tag());
      assert(a.x >= L + a.r && a.x <= R - a.r && a.y >= T + a.r && a.y <= B - a.r, tag());
      assert(!w.blocks.some(b => dreamHits(b, a.x, a.y, a.r)), 'Spawn inside furniture at ' + tag());
    }
    // Every possible arrival point has a walkable path through the central aisle.
    for (const [i, n] of c.doors.entries()) if (n >= 0) {
      const q = polar(doorPos(i), i * PI / 2 + PI / 2, 92);
      assert(dreamVisible(q, {x: X, y: Y}, w.blocks, p.r, true), 'Blocked entry at ' + tag());
    }
  }
  function active(k, d) {
    const e = w.echo35;
    assert(e, 'Missing echo at ' + tag());
    assert.deepEqual([e.k, e.d], [k, d], tag());
    assert(Number.isFinite(e.x) && Number.isFinite(e.y), tag());
    assert(Array.isArray(e.points) && e.points.length >= 1 && e.points.length <= 3, tag());
    const coords = [];
    for (const pt of e.points) {
      assert(Number.isFinite(pt.x) && Number.isFinite(pt.y), tag());
      assert(!w.blocks.some(b => dreamHits(b, pt.x, pt.y, p.r)), 'Echo inside furniture at ' + tag());
      assert(pt.x >= L + p.r && pt.x <= R - p.r && pt.y >= T + p.r && pt.y <= B - p.r, tag());
      coords.push([pt.x, pt.y]);
    }
    return [e.k, e.d, e.x, e.y, !!c.lit35, coords];
  }
  function checkCast(k, d, boss) {
    const marked = w.foes.filter(t => t.seal35 != null);
    assert.equal(marked.length, 1, tag());
    const t = clone(marked[0]);
    assert.equal(t.seal35, 2*k + d, tag());
    assert.equal(t.kind, boss ? 'boss' : 'normal', tag());
    const before = g.loot.n;
    if (boss) bigCast(t);
    else normalCast(t);
    assert.equal(t.cast, 'refrain35', tag());
    assert(t.warn > 0 && t.rays35.length, 'Missing telegraph at ' + tag());
    const n = w.bad.length;
    castSpell(t);
    assert(w.bad.length > n, 'No projectile at ' + tag());
    const shots = w.bad.splice(n).map(b => {
      assert([b.x, b.y, b.a, b.v, b.r, b.delay || 0].every(Number.isFinite));
      return [b.a, b.v, b.delay || 0, b.type];
    });
    assert.equal(g.loot.n, before);
    return shots;
  }
  function snapshot() {
    const e = w.echo35;
    return clone([mode, g.floor, g.room, g.boss, shape(g.map), layout(g.map), g.map.map(r => [r.clear, r.used, r.seen]),
      e ? [e.k, e.d, e.x, e.y, !!c.lit35, e.points] : null, g.story.traces, g.story.vows35, g.loot.n, g.sugar, g.items]);
  }
  function reload() {
    const before = snapshot(), saved = clone(profile);
    verified(saved);
    profile = profile0();
    config = profile.settings;
    loadGame();
    assert(storageOk);
    assert.deepEqual(profile, saved);
    continueRun();
    assert.deepEqual(snapshot(), before, 'State changed on reload at ' + tag());
    saves++;
  }
  function checkQuiet(seed) {
    start(seed);
    for (let floor = 0; floor < 6; floor++) {
      if (floor) descend();
      const baseline = dreamFloor(seed, floor);
      assert.deepEqual(shape(g.map), shape(baseline));
      assert.deepEqual(layout(g.map), layout(baseline));
      assert.equal(g.boss, Math.floor(rng('boss/' + seed + '/' + floor)() * 4));
      assert(!roomOf('attic'));
      enter(1);
      assert(!w.echo35);
      enter(roomOf('boss').id);
      assert(!w.echo35);
    }
  }
  function play(seed, d, full) {
    start(seed);
    const before = clone(shape(g.map)), boss0 = g.boss;
    const k = chooseFirst(d);
    assert.deepEqual(shape(g.map), before);
    assert.equal(g.boss, boss0);
    checkGraph();
    if (full) reload();
    enter(1, g.map[1].doors.indexOf(0));
    checkSpawns();
    const first = active(k, d), roomRandom = w.random.n;
    const foeShots = checkCast(k, d, false);
    assert(!first[4]);
    if (full) {
      reload();
      unlock(k, d);
      enter(roomOf('boss').id);
      checkSpawns();
      checkCast(k, d, true);
    }
    descend();
    checkGraph();
    const route = shape(g.map), props = layout(g.map), boss = g.boss;
    enter(1, g.map[1].doors.indexOf(0));
    checkSpawns();
    const next = active(k, d);
    checkCast(k, d, false);
    if (full) reload();
    enter(roomOf('boss').id);
    checkSpawns();
    const leader = w.foes.find(t => t.kind === 'boss');
    assert(leader && leader.name === bossNames[g.floor][boss], tag());
    assert(w.echo35 && w.echo35.k === k && w.echo35.d === d, tag());
    if (full) reload();
    const bossShots = checkCast(k, d, true);
    return clone({k, d, first, next, route, props, boss, foeShots, bossShots, roomRandom});
  }
  function unlock(k, d) {
    assert(!roomOf('attic')?.seen, 'Door unlocked before task at ' + tag());
    victory();
    assert.equal(mode, 'loot');
    reload();
    chooseRelic(panel.offers.find(id => id !== 'crown'));
    if (mode === 'active') activateItem(panel.offers[0]);
    assert.equal(mode, 'play');
    const e = w.echo35, loot = g.loot.n;
    assert(!c.lit35 && !roomOf('attic')?.seen, 'Combat alone unlocked door');
    for (let turn = 0; turn < 3 && !c.lit35; turn++) {
      const i = e.step, pt = e.points[i];
      p.x = pt.x;
      p.y = pt.y;
      for (let j = 0; j < 120 && e.step === i && !c.lit35; j++) tick(1 / 60, idleInput());
      assert(c.lit35 || i < e.step, 'Task refused at ' + [tag(), k, d, i]);
    }
    assert(c.lit35, 'No solved flag at ' + tag());
    assert.equal(g.loot.n, loot);
    const t = roomOf('attic');
    assert(t && t.seen && canSee(t.id), 'No usable door at ' + tag());
    assert.equal(g.map.filter(r => r.kind === 'attic').length, 1);
    checkGraph();
    puzzles++;
    reload();
    const from = t.doors.find(n => n >= 0);
    assert(from >= 0 && !['secret', 'boss'].includes(g.map[from].kind), 'Blocked attic at ' + tag());
    w.moveLock = 0;
    if (from !== 1) {
      remote++;
      visit35();
    } else {
      const dirIndex = c.doors.indexOf(t.id);
      assert(dirIndex >= 0);
      door(dirIndex);
    }
    assert.equal(c.kind, 'attic');
    assert(!w.attacking);
    reload();
    w.moveLock = 0;
    offerRoom();
    // Hold the second choice constant when comparing the same seed.
    const pledge = 1 + (seedOf(g.seed) % 2);
    answer35(pledge);
    assert.equal(mode, 'play');
    const vows = g.story.vows35;
    assert.equal(vows.length, 1);
    const a = clone(vows[0]);
    assert.deepEqual([a.f, a.k, a.d, a.p], [g.floor, k, d, pledge]);
    answer35(3 - pledge);
    assert.deepEqual(g.story.vows35, [a], 'Replayed attic reward');
    reload();
    w.moveLock = 0;
    if (from === 1) door(c.doors.indexOf(1));
    else warp(1);
    assert(c.id === 1 && c.clear && !w.attacking);
    assert(roomOf('attic').seen);
    assert(active(k, d)[4]);
    reload();
  }

  function checkLateAnchor() {
    start('EXPLORE034');
    chooseFirst(0);
    for (let floor = 1; floor < 6; floor++) {
      descend();
      if (floor % 2) continue;
      w.photoIntro = false;
      const before = clone(shape(g.map));
      openAnchor32();
      chooseAnchor32(1);
      assert.equal(g.story.pins[floor], 2);
      reload();
      assert.deepEqual(shape(g.map), before);
    }
  }
  function takeReward() {
    assert.equal(mode, 'loot');
    chooseRelic(panel.offers.find(id => id !== 'crown'));
    if (mode === 'active') activateItem(panel.offers[0]);
    assert.equal(mode, 'play');
  }
  function schoolWalk(d) {
    // Walk from the real door to the lamp with automatic targeting. No teleport,
    // victory shortcut, removed foes, modified health or invulnerability here.
    for (let i = 0; i < 30; i++) tick(1 / 60, idleInput());
    door(g.map[0].doors.indexOf(1));
    const e = w.echo35, hp = p.hp;
    assert.equal(e.k, 0);
    assert.equal(e.d, d);
    assert.equal(e.y, p.y);
    let litFrame = 0;
    for (let frame = 1; frame <= 1200 && w.attacking; frame++) {
      const input = idleInput();
      if (Math.abs(e.x - p.x) > 3) input.x = Math.sign(e.x - p.x);
      tick(1 / 60, input);
      if (c.lit35 && w.attacking && !litFrame) {
        litFrame = frame;
        assert(!roomOf('attic'), 'Door opened during battle');
        const marked = w.foes.find(t => t.seal35 != null);
        assert(marked && marked.frozen > 0);
      }
    }
    assert(litFrame && c.liveSolve35 && c.clear && roomOf('attic')?.seen);
    assert.equal(p.hp, hp);
    assert.equal(w.damageTaken, 0);
    assert.equal(mode, 'loot');
    assert.equal(g.clears, 1);
    reload();
    takeReward();
    console.log('No-hit school battle with lamp', d, 'activated on frame', litFrame);
  }
  function checkChapters(d, multi) {
    start('EXPLORE034');
    chooseFirst(d);
    if (multi) {
      openFind34(1);
      chooseFind34(1);
      assert.deepEqual(g.story.traces.map(z => z.k), [0, 4]);
    }
    for (let floor = 0; floor < 6; floor++) {
      if (floor) {
        descend();
        w.photoIntro = false;
        // Progress both stories and accept additional leads in the second half.
        if (multi) for (let i = 0; i < w.spots34.length; i++) {
          openFind34(i);
          if (askable34(g.story.traces[panel.idx])) chooseFind34((floor + i) % 2);
          else back();
        }
        reload();
        enter(1, g.map[1].doors.indexOf(0));
        victory();
        takeReward();
        for (let turn = 0; turn < 3 && !c.lit35; turn++) {
          const e = w.echo35, i = e.step, q = e.points[i];
          p.x = q.x;
          p.y = q.y;
          for (let n = 0; n < 125 && e.step === i && !c.lit35; n++) tick(1 / 60, idleInput());
          assert(c.lit35 || e.step > i, tag());
          reload();
        }
      } else schoolWalk(d);
      checkGraph();
      assert(c.lit35 && roomOf('attic')?.seen);
      assert.equal(roomOf('attic').origin35, c.id);
      visit35();
      assert.equal(c.kind, 'attic');
      offerRoom();
      const pledge = 1 + floor % 2;
      answer35(pledge);
      const vows = g.story.vows35, v = vows[floor];
      assert.equal(vows.length, floor + 1);
      assert.equal(v.early, floor === 0);
      assert.equal(v.p, pledge);
      if (floor <= 2) assert.equal(v.k, floor === 2 && multi ? 4 : 0);
      assert.equal(storyChoices().includes(17), multi && floor >= 2);
      reload();
      // A second combat room cannot create a duplicate attic.
      enter(roomOf('gate').id);
      assert(w.echo35 && !w.echo35.can);
      victory();
      takeReward();
      assert.equal(g.map.filter(r => r.kind === 'attic').length, 1);
      enter(roomOf('boss').id);
      reload();
      const boss = w.foes.find(t => t.kind === 'boss');
      assert.equal(boss.seal35, v.k * 2 + v.d);
      assert.equal(w.echo35.boon, pledge);
      const baseShield = Number(has('shield')) + Number(combo(47));
      assert.equal(p.shield, baseShield + Number(pledge === 1));
      boss.hp = boss.max * .59;
      tickEcho35(1 / 60);
      assert.equal(boss.frozen > 0, pledge === 2);
      boss.frozen = 0;
      tickEcho35(1 / 60);
      assert.equal(boss.frozen, 0, 'Interrupt must only happen once');
      victory();
      if (floor < 5) keepsake(0);
      reload();
    }
    assert.equal(mode, 'endChoice');
    assert.equal(storyChoices().includes(17), multi);
    finishRun(true, false, 17);
    assert.equal(lastReport.ending === 17, multi);
    assert.equal(profile.ends.includes(17), multi);
    if (multi) assert.equal(lastReport.recollection, finalLine35());
  }
  function compareAnswers() {
    // Hold the seed, hero, difficulty and inventory constant. Only vary the six
    // answers on the first two story lines, one on the third, and three anchors.
    const graphs = new Set(), journals = new Set(), bosses = new Set(), starts = new Set();
    for (let mask = 0; mask < 1024; mask++) {
      let used = 0;
      const next = () => (mask >> used++) & 1;
      start('EXPLORE034');
      starts.add(JSON.stringify(shape(g.map)));
      const names = [];
      for (let f = 0; f < 4; f++) {
        if (f) {
          descend();
          w.photoIntro = false;
          openAnchor32();
          const pick = next();
          chooseAnchor32(pick);
          assert.equal(g.story.pins[f], pick + 1);
        }
        names.push(g.boss);
        for (let i = 0; i < (f === 3 ? 1 : 2); i++) {
          openFind34(i);
          const z = g.story.traces[panel.idx], pick = next();
          assert(askable34(z));
          chooseFind34(pick);
          assert.equal(z.d, pick);
        }
      }
      assert.equal(used, 10);
      descend();
      assert.equal(g.floor, 4);
      names.push(g.boss);
      bosses.add(names.join(','));
      journals.add(JSON.stringify(g.story.book));
      graphs.add(JSON.stringify(shape(g.map)));
    }
    assert.equal(starts.size, 1);
    assert.equal(journals.size, 1024);
    assert.equal(graphs.size, 1024);
    assert(bosses.size > 1);
    console.log('EXPLORE034, ten decisions, scripted chapter changes', {
      starts: starts.size, journals: journals.size, trainMaps: graphs.size, bossSequences: bosses.size
    });
  }
  if (process.env.SAME_SEED === '1') compareAnswers();
  checkChapters(0, true);
  checkChapters(1, false);
  console.log('Six-chapter branches, early and late tasks, boss boons, ending 17 and single-story exclusion passed.');
  checkLateAnchor();
  checkQuiet('EXPLORE034');
  for (let i = 0; i < N; i++) {
    const seed = i ? 'M35' + i : 'EXPLORE034', k = cast34({seed})[0];
    const full = !tested.has(k) || i < 15;
    const a = play(seed, 0, full), b = play(seed, 1, full);
    assert.equal(a.k, k);
    assert.equal(b.k, k);
    assert.notDeepEqual(a.route, b.route, 'Same route after opposite answers in ' + seed);
    assert.notDeepEqual(a.props, b.props, 'Same furniture after opposite answers in ' + seed);
    assert.equal(a.roomRandom, b.roomRandom, 'Story disturbed spawn RNG');
    assert.notDeepEqual(a.foeShots, b.foeShots, 'Enemy pattern did not change');
    assert.notDeepEqual(a.bossShots, b.bossShots, 'Boss pattern did not change');
    if (full) {
      assert.deepEqual(play(seed, 0, true), a, 'Replay drift at ' + seed);
      assert.deepEqual(play(seed, 1, true), b, 'Replay drift at ' + seed);
    }
    if (i === 0) {
      assert.equal(k, 0);
      assert.notEqual(a.boss, b.boss);
      console.log('Lamp on/off', a.first, b.first, 'next bosses', a.boss, b.boss);
    }
    tested.add(k);
    for (const item of [a, b]) {
      paths.add(JSON.stringify(item.route));
      variants.add(item.k + '/' + item.d);
      patterns.add(JSON.stringify(item.bossShots));
    }
  }
  assert.equal(variants.size, 12);
  assert(patterns.size >= 12);
  start('EXPLORE034');
  chooseFirst(0);
  descend();
  for (const field of ['x', 'deco', 'layout']) {
    const corrupt = clone(profile);
    corrupt.last.map[1][field]++;
    assert.throws(() => verified(corrupt), 'Invalid ' + field + ' accepted');
  }
  const corrupt = clone(profile);
  corrupt.last.map[0].doors[corrupt.last.map[0].doors.indexOf(1)] = -1;
  assert.throws(() => verified(corrupt), 'Damaged door accepted');
  console.log('Opposite answers, graph, collisions, replays, saves and map validation',
    {seeds: N, variants: variants.size, maps, rooms, nextRoutes: paths.size, saves, puzzles, remote});
}
const run = new Function('window', 'document', 'location', 'navigator', 'localStorage', 'sessionStorage', 'assert', 'fetch',
  code.slice(0, anchor) + '\n(' + checkWorld.toString() + ')();\n})();');
run({addEventListener: stub}, document, {protocol: 'test:'}, {}, memoryStorage(), memoryStorage(), assert, () => assert.fail('Unexpected fetch'));
