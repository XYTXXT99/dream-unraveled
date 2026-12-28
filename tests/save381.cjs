// Node 22+. In-memory storage only. Exercises loading, recovering, rerolling and saving.
'use strict';
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const file = process.argv[2] || [path.join(__dirname, '..', 'index.html'),
  path.join(__dirname, 'build', 'index.html')].find(name => fs.existsSync(name));
const source = fs.readFileSync(file, 'utf8').split('<script>')[1].split('</script>')[0];
const anchor = source.lastIndexOf('loginScreen()');
assert(anchor > 0);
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
function checkSave(){
 hooks={...hooks,toast(){},sound(){},music(){}};
 newRun(0,1,'SLOT1');give('battery',true);checkpoint();
 beginDaily('20261228');const all=clone(profile);
 const verifyFaults=[
  r=>r.active=600,r=>r.map.pop(),r=>r.story.book=null,r=>delete r.player.max,
  r=>delete r.notes,r=>r.pending={kind:'loot',data:{offers:['BAD']}},
  r=>r.map.find(x=>x.kind==='shop').shop=[{id:'wrong',price:3}],
  r=>r.rules=[90],r=>r.loot.n=null,r=>r.player.hp=r.player.max+1
 ];
 for(let which of ['last','dailyLast'])for(const damage of verifyFaults){
  const other=which==='last'?'dailyLast':'last',src=clone(all);damage(src[which]);
  assert.throws(()=>verified(src));
  const raw=JSON.stringify(src);
  localStorage.removeItem(SLOT+'.recovery');
  localStorage.setItem(SLOT,raw);profile=profile0();loadGame();
  assert(storageOk&&saveHint381()&&!profile[which]);
  assert.deepEqual(profile[other],all[other]);assert.deepEqual(profile.items,all.items);
  assert.equal(localStorage.getItem(SLOT+'.recovery'),raw);
  continueRun(other==='dailyLast');checkpoint();verified(JSON.parse(localStorage.getItem(SLOT)));
 }
 console.log('20 bad slots isolated, backups kept, other run continued and saved');
 const initial=JSON.stringify(all);
 localStorage.setItem(SLOT,initial);loadGame();
 const newer=clone(all);newer.stats.runs++;
 localStorage.setItem(SLOT,JSON.stringify(newer));profile.settings.volume=.1;storeGame();
 assert.equal(localStorage.getItem(SLOT),JSON.stringify(newer));assert(!storageOk);
 loadGame();assert.equal(profile.stats.runs,newer.stats.runs);
 localStorage.setItem(SLOT,'broken json');
 profile=profile0();loadGame();newRun(0,0,'PROTECT');assert(!storageOk);
 assert.equal(localStorage.getItem(SLOT),'broken json');
 const write=localStorage.setItem;
 localStorage.setItem=(k,v)=>{if(k===SLOT)throw Error('quota');write(k,v)};
 const before=clone(profile);sub=clone(all);screen('importCheck');commitImport();
 assert.deepEqual(profile,before);assert.equal(localStorage.getItem(SLOT),'broken json');
 localStorage.setItem=write;sub=clone(all);screen('importCheck');commitImport();
 assert(storageOk);assert.equal(localStorage.getItem(SLOT+'.beforeImport'),'broken json');
 assert.deepEqual(profile,all);
 localStorage.setItem=(k,v)=>{if(k===SLOT)throw Error('quota');write(k,v)};
 profile.settings.volume=.1;storeGame();assert(!storageOk);
 localStorage.setItem=write;storeGame();assert(storageOk);
 assert.equal(JSON.parse(localStorage.getItem(SLOT)).settings.volume,.1);
 console.log('stale tab, damaged JSON, import rollback, temporary quota and retry passed');
 let trades=0;
 for(const kind of ['trade','forge']){
  for(let i=0;i<500;i++){
   newRun(0,i%3,'TRY'+i);
   let room=g.map.find(r=>r.kind===kind);
   if(room)enter(room.id);else c.kind=kind;
   give('force',true);if(kind==='forge')give('glass',true);
   const lost=[...g.items];doEvent(kind);
   assert.equal(mode,'loot');assert(panel.offers.every(id=>!lost.includes(id)));
   if(room){verified(clone(profile));continueRun()}
   shuffleRelics();assert(panel.offers.every(id=>!lost.includes(id)));trades++;
  }
 }
 newRun(1,0,'GIFT');give('key',true);reward('换选测试');
 assert.equal(g.rerolls,1);assert(panel.free);shuffleRelics();
 assert.equal(g.rerolls,1);assert(!panel.free);
 continueRun();shuffleRelics();
 assert(!g.rerolls&&!panel.free);verified(clone(profile));
 newRun(0,0,'MYTEST');enter(g.map.find(r=>r.kind==='shop').id);openShop();
 const a=c.shop.at(-1);g.active=a.a;g.sugar=9;g.cd=7;
 buy(a);assert.equal(g.sugar,9);assert.equal(g.cd,7);assert(!a.sold);
 const num=g.runNumber;finishRun(false);newRun(0,1,'NUMBER2');
 assert.equal(profile.history[0].runNumber,num);assert(itemData(8)[0].name.includes('第 '+num+' 场'));
 console.log(trades,'exchanges and rerolls, key, duplicate active and history numbering passed');
}
const run = new Function('window','document','location','navigator','localStorage','sessionStorage','assert','fetch',
  source.slice(0,anchor)+'\n('+checkSave.toString()+')();\n})();');
run({addEventListener:stub},document,{protocol:'test:'},{},storage(),storage(),assert,()=>assert.fail('Unexpected fetch'));
