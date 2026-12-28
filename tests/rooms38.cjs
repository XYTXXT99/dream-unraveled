// Node 22+ · run node tests/rooms38.cjs from the checkout.
// Drives the actual controls from the bundled game with an in-memory canvas,
// storage and profile. Travel, combat success and items are scripted fixtures.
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
function checkRooms() {
  hooks = {...hooks, sound() {}, music() {}};
  const tag = () => [g.seed,g.floor,c.id,c.kind,c.spark38?.kind,mode].join('/');
  const signature = plan => Object.entries(plan).map(([r,z]) => r + (z.pre?'!':'-') + z.kind).join(' ');
  const byKind = seq(6).map(() => 0), byMethod = seq(5).map(() => 0);
  const preKinds = new Set(), slots = new Set(), rawMaps = seq(6).map(() => new Set());
  let plans = 0, placed = 0, pauses = 0, early = 0, fights = 0, gates = 0;
  let retries = 0, undone = 0, resets = 0, tools = 0, memories = 0;
  let rooms = 0, taps = 0, wrong = 0, reopened = 0, corrupt = 0;
  const reloads = [0,0], starts = ['here','erase','open'];
  const gameID = n => 'ROOMS' + String(1000 + n);
  // Include hand-authored fallback floors reached through dreamFloor as well as
  // the normal winding layouts. Never infer a room's role from its coordinates.
  for (let n=0; n<500; n++) for (let f=0; f<6; f++) {
    const seed=gameID(n);
    const map=dreamFloor(seed,f), spec=plan38({seed,floor:f,map});
    const list=Object.entries(spec);
    const key=seed+'/'+f;
    assert.equal(list.length,6,key);
    assert.deepEqual(list.map(([,q])=>q.kind).sort(),[0,1,2,3,4,5],key);
    assert(list.some(([i])=>map[i].kind==='rule'),key);
    assert.equal(list.filter(([,z])=>z.pre).length,2,key);
    const boss=map.find(r=>r.kind==='boss').id;
    assert(list.some(([i,z])=>z.pre&&+i<boss&&z.kind<4),key);
    const replay=plan38({seed,floor:f,map:dreamFloor(seed,f)});
    assert.deepEqual(spec,replay,key);
    rawMaps[f].add(signature(spec));
    // Revealing/clearing the entire floor and finding a hidden annex cannot
    // move any existing encounter or create an extra roll.
    for (const r of map) r.seen=r.clear=true;
    map.push({id:map.length,kind:'attic',scene:map[0].scene});
    assert.deepEqual(spec,plan38({seed,floor:f,map}),key);
    for (const [i,q] of list) {
      const r=map[i];
      assert(r.id>1 && !['secret','boss','attic','start'].includes(r.kind),key);
      slots.add(r.kind);placed++;
      if(q.pre){
        assert(['gate','fight'].includes(r.kind),key);
        preKinds.add(q.kind);pauses++;
      }
    }
    plans++;
  }
  assert.equal(placed,18000);
  assert(rawMaps.every(m=>m.size>100));
  assert.equal(preKinds.size,6);
  function fresh(n,daily=false) {
    // Exercise all optional events in the full investigation mode.
    profile=profile0();config=profile.settings;config.detail392=true;
    if(daily)beginDaily('20261228');
    else newRun(0,n%3,gameID(n));
    w.photoIntro=false;
    storySigned(starts[n%3]);checkpoint();
  }
  function reload() {
    const daily=!!g.daily;
    const before=()=>clone([g.seed,g.floor,g.room,c.spark38,c.clear,g.sugar,
      g.story.steps38,g.story.shield38,g.story.echo38,g.items,g.rerolls,!!w.wait38]);
    const expected=before(), saved=clone(profile);
    verified(saved);
    profile=profile0();config=profile.settings;loadGame();
    assert(storageOk,tag());
    assert.deepEqual(profile,saved,tag());
    continueRun(daily);
    assert.deepEqual(before(),expected,tag());
    reloads[+daily]++;
  }
  function reject(mutator) {
    const saved=clone(profile);
    mutator(g.daily?saved.dailyLast:saved.last);
    assert.throws(()=>verified(saved),'Malformed save accepted: '+tag());
    corrupt++;
  }
  function draw(view=drawStory38) {
    targets=[];capture=true;view();
    assert(targets.length>0,tag());
  }
  function press(id) {
    const t=targets.find(t=>t.id===id);
    assert(t,'Missing '+id+' at '+tag());
    assert.equal(atPoint(t.x+t.width/2,t.y+t.height/2),t,'Hidden '+id+' at '+tag());
    assert(t.x>=0&&t.y>=0&&t.x+t.width<=W&&t.y+t.height<=H,tag());
    runTarget(t);clock+=.17;taps++;
    return t
  }
  function click(id,view=drawStory38){
    draw(view);
    return press(id);
  }
  function openUI(){
    click('open38',w.wait38?waitPrompt38:drawMarker38);
    assert.equal(mode,'story38',tag());
    assert.equal(panel,c.spark38,tag());
    draw();
    assert.equal(targets.some(t=>t.id==='tool38'),!!tool38(panel),tag());
    assert.equal(targets.some(t=>t.id==='mind38'),!!memory38(panel),tag());
  }
  function clearBattle() {
    if(!w.attacking)return;
    assert(!w.wait38,tag());
    victory();
    if(g.pending)releasePanel();
    assert.equal(mode,'play',tag());
    assert(c.clear&&!w.attacking,tag());
  }
  function unlock(z) {
    if(tool38(z))return tool38(z);
    for(const [id] of loanRow38(z)){
      if(has(id))continue;
      assert(Object.hasOwn(byId,id),'Unknown loan item '+id);
      give(id,true);checkpoint();
      if(tool38(z))return tool38(z);
    }
  }
  function receipt(way,token,count) {
    assert.equal(mode,'receipt38',tag());
    const z=c.spark38,r=record38();
    assert(z.done&&r&&r.way===way&&r.note===token,tag());
    assert.equal(history38().length,count+1,tag());
    assert.equal(r.seed,z.seed,tag());
    assert(!/undefined|NaN/.test(JSON.stringify(panel)),tag());
    const state=()=>clone([g.sugar,g.rerolls,g.clears,g.story.steps38,g.story.shield38,g.items]);
    const result=state();
    win38(z,way,token);
    assert.deepEqual(state(),result,tag());
    click('back',drawReceipt38);open38();
    assert.equal(mode,'play',tag());
    assert.deepEqual(state(),result,tag());
    verified(clone(profile));
    byMethod[way]++;byKind[z.kind]++;rooms++;
  }
  function useItem(){
    const items=g.items.slice();
    assert(tool38(c.spark38),tag());
    click('tool38');
    assert.equal(mode,'receipt38',tag());
    assert.deepEqual(g.items,items,tag());
    tools++;
  }
  function recall(){
    const z=c.spark38,memo=memory38(z);
    assert(memo&&memo.options.includes(memo.answer),tag());
    // Switch methods with an incomplete board. A failed guess and cancel
    // must leave every tile, the one-use answer and room rewards intact.
    if(z.kind<4)click(z.kind===3?solverSearch38(z):solverPuzzle38(z));
    const state=()=>clone([z.board,z.done,history38(),g.sugar,g.rerolls,g.clears]);
    const before=state();
    click('mind38');assert(w.mind38&&!w.miss38,tag());
    const bad=memo.options.findIndex(x=>x!==memo.answer);
    click('guess38_'+bad);retries++;
    assert(mode==='story38'&&w.mind38&&w.miss38,tag());
    assert.deepEqual(state(),before,tag());
    click('cancel38');assert(!w.mind38,tag());
    assert.deepEqual(state(),before,tag());
    assert.deepEqual(memory38(z),memo,tag());
    click('mind38');assert(w.mind38&&!w.miss38,tag());
    click('mind38');assert(!w.mind38,tag());
    click('mind38');
    click('guess38_'+memo.options.indexOf(memo.answer));
    assert.equal(mode,'receipt38',tag());
    memories++;
  }
  function resetAndUndo(){
    const z=c.spark38;
    const pick=()=>z.kind===3?solverSearch38(z):solverPuzzle38(z);
    const first=pick();
    click(first);
    assert(z.board.length,tag());
    if(z.kind<3){
      draw();
      const restore=z.kind===2?targets.find(t=>t.label==='退回第0步')?.id:first;
      press(restore);
      assert.deepEqual(z.board,[],tag());
      assert.equal(first,pick(),tag());
      undone++;
      click(first);
    }
    click('reset38');
    assert.deepEqual(z.board,[],tag());
    assert.equal(first,pick(),tag());
    click('hint38');
    assert(z.help,tag());
    resets++;
  }
  function direct(side,mistake,restore) {
    let j=0,undo=false;
    while(mode==='story38'&&j++<22){
      draw();
      const z=c.spark38,k=z.kind;
      const next=k<3?solverPuzzle38(z):k===3?solverSearch38(z):'cameo38_'+side;
      let pick=next;
      if(mistake&&j===1&&k<4){
        const other=targets.find(t=>/^(puz38_|seek38_)/.test(t.id)&&t.id!==next);
        if(other){pick=other.id;wrong++}
      }
      press(pick);
      if(restore && !undo && mode==='story38'){
        assert(z.board.length>0,tag());
        reject(r=>r.map[r.room].spark38.board=[99,99]);
        reload();openUI();
        undo=true;
      }
    }
    assert(j<22,'Unsolved '+tag());
  }
  function visit(id,n) {
    enter(id);
    const q=plan38(g)[id];
    assert.equal(c.spark38?.kind,q.kind,tag());
    assert.equal(!!w.wait38,q.pre,tag());
    const count=history38().length,kind=q.kind;
    if(q.pre){
      early++;
      const hp=p.hp;
      for(let t=0;t<4;t++)tick(1/60,idleInput());
      assert(w.wait38&&p.hp===hp,tag());
      if(n%5===2){
        click('fight38',waitPrompt38);
        assert(c.spark38.fought&&!w.wait38&&w.attacking,tag());
        reload();assert(w.attacking&&!w.wait38,tag());
        fights++;
      }
    }
    if(w.attacking&&!w.wait38)clearBattle();
    const pre=!!w.wait38;
    openUI();
    const z=c.spark38;
    assert.equal(z,panel,tag());
    if(n===0){
      click(z.kind>=4?'defer38':'back');openUI();
      assert.equal(mode,'story38',tag());
      reject(r=>r.map[r.room].spark38.kind=6);
    }
    const side=(n+kind+g.floor)%2;
    let way=kind<4?2:side,token='';
    if(n%5===3){
      token=unlock(z);
      assert(token&&has(token),'No compatible item for '+tag());
      way=4;
    }else if(n%5===4&&memory38(z)){
      way=3;token=memory38(z).answer;
    }
    if(way>2){
      draw();win38(z,way,'missing');
      assert.equal(mode,'story38',tag());
      if(way===3)recall();else useItem();
    }else{
      if(n%5===0&&kind<4)resetAndUndo();
      direct(side,n%5===1,n%5===0||n===1);
    }
    receipt(way,token,count);
    if(way===3)assert.equal(memory38(c.spark38),null,tag());
    if(way===4)assert.notEqual(tool38(c.spark38),token,tag());
    if(pre && c.kind==='fight')assert(c.clear&&!w.attacking,tag());
    if(pre && c.kind==='gate'){
      assert(w.attacking&&w.wave===2,tag());
      gates++;
    }
    if(n%5===0){
      reload();
      assert(!w.wait38,tag());
      if(pre&&c.kind==='gate')assert.equal(w.wave,2,tag());
    }
    clearBattle();
    if(n===0)reject(r=>r.story.steps38.push(clone(r.story.steps38.at(-1))));
    const stash=clone([g.sugar,g.items,g.rerolls,history38(),c.spark38]);
    enter(0);enter(id);open38();
    assert.equal(mode,'play',tag());
    assert.deepEqual([g.sugar,g.items,g.rerolls,history38(),c.spark38],stash,tag());
    reopened++;
  }
  let walks38=0;
  for(let n=0;n<24;n++){
    fresh(n);
    for(let f=0;f<6;f++){
      if(f)descend();
      const spec=plan38(g);
      for(let r of g.map.filter(q=>spec[q.id]&&!combatKinds.includes(q.kind))){
        enter(r.id);openUI();const z=c.spark38;
        if(z.kind<4)click(z.kind===3?solverSearch38(z):solverPuzzle38(z));
        const initial=clone(z);click('back');
        enter(0);click('warp'+r.id,()=>drawMap(false,640,360));
        for(let i=0;i<50;i++) tick(1/60,idleInput());
        assert.equal(mode,'play',tag());assert.equal(c.id,r.id);
        assert.deepEqual(c.spark38,initial,tag());openUI();click('back');
        walks38++;
      }
    }
  }
  console.log('map return checks',walks38);
  // A prior choice lights a matching first move, even after returning.
  fresh(27);
  const cue=kind=>nudge38({kind,board:[],help:false});
  assert(cue(1)&&!cue(3));
  g.story.traces=[{a:0,k:0,d:0}];
  assert(cue(0)&&!cue(2));
  g.story.traces[0].d=1;
  assert(cue(2)&&!cue(0));
  for(let n=0;n<20;n++){
    fresh(n,n===5);
    for(let f=0;f<6;f++){
      if(f)descend();
      const plan=plan38(g);
      const ids=shuffle(Object.keys(plan).map(Number),rng('visit/'+n+'/'+f));
      for(const id of ids)visit(id,n);
      assert.deepEqual(plan38(g),plan,tag());
      assert.equal(history38().length,6*(f+1),tag());
    }
    reload();
  }
  fresh(28);
  const event=Object.keys(plan38(g)).find(i=>plan38(g)[i].kind===1);
  enter(Number(event));
  if(w.attacking&&!w.wait38)clearBattle();
  const [one,two]=loanRow38(c.spark38).map(([id])=>id);
  give(one,true);give(two,true);openUI();
  assert.equal(tool38(c.spark38),one);
  click('switch38');assert.equal(tool38(c.spark38),two);
  click('tool38');assert.equal(record38().note,two);
  assert(has(one)&&has(two));
  // Return to the exact same saved puzzle three times. Test invalid claims
  // before granting any item, then verify both the room echo and later map.
  fresh(31);
  const first=Object.keys(plan38(g)).find(i=>plan38(g)[i].kind===0);
  enter(Number(first));
  if(w.attacking&&!w.wait38)clearBattle();
  const base=clone(profile),effects=new Set(),maps=new Set();
  for(const method of [2,3,4]){
    profile=clone(base);config=profile.settings;continueRun();openUI();
    const z=c.spark38;
    assert.deepEqual(z,base.last.map[first].spark38);
    const memo=memory38(z);
    assert(memo&&memo.options.includes(memo.answer));
    assert.equal(memo.answer,labels37[0][31%3]);
    win38(z,3,memo.options.find(x=>x!==memo.answer));
    win38(z,4,loanRow38(z)[0][0]);
    assert.equal(mode,'story38',tag());
    assert(!z.done&&history38().length===0,tag());
    if(method===2)direct(0,false,false);
    if(method===3)recall();
    if(method===4){unlock(z);useItem()}
    assert.equal(mode,'receipt38',tag());
    assert.equal(record38().way,method,tag());
    const echo=echoLine38(record38());
    click('back',drawReceipt38);clearBattle();descend();
    assert.equal(w.hush38,echo,tag());
    effects.add(echo);
    maps.add(JSON.stringify(g.map.map(q=>[q.x,q.y,q.kind,q.doors])));
    verified(clone(profile));
  }
  assert.equal(effects.size,3);
  assert.equal(maps.size,3);
  assert(undone&&resets&&tools&&memories&&retries===memories);
  assert(byKind.every(n=>n===120));
  assert(byMethod.every(n=>n>0));
  assert(gates&&fights&&reloads.every(n=>n>0)&&wrong&&corrupt);
  assert.equal(rooms,720);
  console.log({plans,placed,pauses,roomRoles:slots.size,distinctPlans:rawMaps.map(s=>s.size),
    rooms,early,fights,gates,byKind,byMethod,taps,wrong,reopened,reloads,corrupt,alternateMaps:maps.size,
    undone,resets,tools,memories,retries});
}
const run = new Function('window','document','location','navigator','localStorage','sessionStorage','assert','fetch',
  source.slice(0,anchor)+'\n('+checkRooms.toString()+')();\n})();');
run({addEventListener:stub},document,{protocol:'test:'},{},storage(),storage(),assert,()=>assert.fail('Unexpected fetch'));
