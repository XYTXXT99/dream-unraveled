// Run with Node 22+ from the checkout: node tests/trails381.cjs
// The game uses stubbed audio, canvas and storage. Travel, items and combat
// are scripted. Puzzles, follow-up decisions and album replay use game controls.
'use strict';
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const file = process.argv[2] || [path.join(__dirname, '..', 'index.html'),
  path.join(__dirname, 'build', 'index.html')].find(name => fs.existsSync(name));
const source = fs.readFileSync(file, 'utf8').split('<script>')[1].split('</script>')[0];
const anchor = source.lastIndexOf('loginScreen()');
assert(anchor > 0 && source.includes('function drawStory38('), 'Expected room encounters in the bundled game');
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
function checks() {
  hooks={...hooks,sound(){},music(){}};
  const solver=[null,solverMarket37,solverPost37,solverMirror37,solverTrain37,solverClock37];
  const reset=(seed='BUGS381')=>{
    // Exercise all optional events in the full investigation mode.
    profile=profile0();config=profile.settings;config.detail392=true;newRun(0,0,seed);leaveFrame32()
  };
  const renew=()=>{
    checkpoint();profile=verified(clone(profile));config=profile.settings;continueRun();leaveFrame32()
  };
  const paint=draw=>{targets=[];capture=true;draw()};
  const tap=id=>{
    const t=targets.find(t=>t.id===id);
    assert(t,'Missing '+id+' on '+mode);
    assert.equal(atPoint(t.x+t.width/2,t.y+t.height/2),t);
    runTarget(t);clock+=.15
  };
  reset();
  for(const i of [0,1]){openFind34(i);back()}
  const start=c;
  assert.equal(remaining34(start),2);
  enter(1);assert.equal(remaining34(start),2);
  victory();releasePanel();warp(0);renew();
  for(const i of [0,1]){
    findNext34();
    assert.equal(g.story.traces[panel.idx].i,i);
    chooseFind34(0);
    assert.equal(remaining34(c),1-i)
  }
  const shape=()=>g.map.map(r=>[r.x,r.y,r.kind,r.doors]);
  // A pre-1.8 save has visits but no encounter state. Restore a shop, a
  // cleared main encounter and a battle that was interrupted on entry.
  reset();
  const spec=plan38(g);
  const supply=g.map.find(r=>r.kind==='rule');
  const [done,active]=g.map.filter(r=>spec[r.id]?.pre);
  enter(supply.id);enter(done.id);startBattle38();victory();releasePanel();
  enter(active.id);startBattle38();
  for(const r of [supply,done,active])delete r.spark38;
  const before=clone([shape(),g.sugar,g.items,g.loot.n,g.clears]);
  renew();
  assert(!w.wait38&&w.attacking);
  assert.deepEqual([shape(),g.sugar,g.items,g.loot.n,g.clears],before);
  for(const id of [supply.id,done.id,active.id]){
    const r=g.map[id];
    assert(isOpen38(r));assert.equal(r.spark38.fought,spec[id].pre)
  }
  victory();releasePanel();warp(supply.id);open38();
  assert.equal(mode,'story38');exit38();renew();
  assert.equal(history38().length,0);
  reset();give('stamp');
  for(let floor=1;floor<=5;floor++){
    descend();
    const secret=()=>g.map.find(r=>r.kind==='secret');
    assert(secret().seen&&!secret().clear&&!secret().visited);
    assert(!g.notes.includes(floor));
    secret().seen=false;renew();
    assert(secret().seen&&!secret().clear&&!secret().visited)
  }
  // Late tools: purely visual help is immediate, mechanical help must never
  // discard any input. Use the explicit reset to start from an assisted board.
  for(let f=1;f<=5;f++){
    reset();while(g.floor<f)descend();
    const item=tools37[f][0];
    start37();paint(drawMinute37);tap(solver[f](panel.board));paint(drawMinute37);
    assert.equal(mode,'minute37');
    const before=clone(panel.board);
    exit37();give(item);renew();start37();
    assert.deepEqual(panel.board,before);
    if(f===1||f===4)assert.equal(panel.tool,item);
    else {
      assert.equal(panel.tool,'');
      paint(drawMinute37);tap('reset37');
      assert.equal(panel.tool,item)
    }
    exit37();renew();start37();
    assert.equal(panel.tool,item);
    for(let j=0;mode==='minute37'&&j<45;j++){
      paint(drawMinute37);if(mode!=='minute37')break;
      const step=solver[f](panel.board);
      if(step)tap(step);else clock+=.6
    }
    assert.equal(mode,'answer37');
    paint(drawAnswer37);tap('choice0');
    assert.equal(record37().tool,item);
    assert(has(item));renew();
    assert.equal(record37().tool,item)
  }
  const pairs=new Set();
  for(let j=0;j<500&&pairs.size<15;j++){
    reset('PAIR'+j);
    const pair=cast34().slice(0,2).sort().join('');
    if(pairs.has(pair))continue;
    pairs.add(pair);
    for(let pick=0;pick<2;pick++){
      reset('PAIR'+j);
      for(let f=0;f<3;f++){
        if(f)descend();
        leaveFrame32();
        for(const i of [0,1]){openFind34(i);chooseFind34(i)}
      }
      descend();
      enter(g.map.find(r=>r.kind==='chest').id);
      let print;
      for(let i=0;i<w.spots34.length;i++){
        openFind34(i);
        const z=g.story.traces[panel.idx];
        if(z.pair){print=clone(z);break}
        if(askable34(z))chooseFind34(0);else back()
      }
      assert(print);back();
      const src=c.id;
      enter(0);assert(remaining34(g.map[src])>=1);
      warp(src);openFind34(print.i);doPair34(pick);
      assert.equal(mode,'play');assert(!pairNow34());
      while(g.floor<5)descend();
      enter(g.map.find(r=>r.kind==='boss').id);victory();
      const ending=15+pick;
      assert(storyChoices().includes(ending));
      finishRun(true,false,ending);
      assert.equal(lastReport.ending,ending);
      screen('report');startLoop();
      assert.equal(g.story.traces.length,0);
      renew();
      assert.deepEqual(savedPrint381(ending),{pair:print.pair,f:print.f,pick});
      // The diary and zoom viewer must work from the title without a run.
      g=null;screen('detail',{origin:'diary'});
      paint(()=>memory36(ending));tap('inspect32');
      assert.equal(panel.key,'prints/'+ending);
      paint(drawLens32);tap('back');
      for(const malformed of [null,[7,1,2],[4,1,1],[3,6,0],undefined]){
        profile['print'+ending]=malformed;
        assert.equal(savedPrint381(ending),null);
        paint(()=>memory36(ending));tap('inspect32');
        assert(!panel.key.startsWith('prints/'));back()
      }
    }
  }
  assert.equal(pairs.size,15);
  console.log('Deferred clues, restored encounters, stamped passages, five late tools and 30 photo replays passed.')
}
const run = new Function('window','document','location','navigator','localStorage','sessionStorage','assert','fetch',
  source.slice(0,anchor)+'\n('+checks.toString()+')();\n})();');
run({addEventListener:stub},document,{protocol:'test:'},{},storage(),storage(),assert,()=>assert.fail('Unexpected fetch'));
