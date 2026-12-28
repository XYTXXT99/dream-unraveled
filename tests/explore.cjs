// Run with Node 22+ using node tests/explore.cjs. An optional path selects a local build.
// This checks room generation, dialogue and progression in the shipped game code.
// We skip travel and combat to isolate story transitions. No player data or network.
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const file=process.argv[2]||path.join(__dirname,'..','index.html');
const code=fs.readFileSync(file,'utf8').split('<script>')[1].split('</script>')[0];
const anchor=code.lastIndexOf('loginScreen()');
assert(anchor>0,'Missing game entry point');
const stub=()=>{},els={},byId=k=>els[k]??={value:'',style:{},getContext:()=>({}),querySelector:byId,focus:stub,remove:stub,addEventListener:stub,setAttribute:stub};
const document={querySelector:byId,getElementById:byId,addEventListener:stub,body:{classList:{remove:stub}}};
function memoryStorage(){
 const data=new Map();
 return {getItem:key=>data.get(key)??null,removeItem:key=>data.delete(key),setItem:(key,value)=>data.set(key,String(value))}
}

function verifyExploration(){
 // Only mute sound. Exercise the real mode, save, serialization and load code.
 hooks={...hooks,sound(){},music(){}};
 const runSeed=i=>'TRACE'+i, seeds=Number(process.env.EXPLORE_N||100);
 assert(Number.isInteger(seeds)&&seeds>=100,'EXPLORE_N must be an integer >= 100');
 const desks=new Set(),boards=new Set(),scenes=new Set(),features=new Set(),maps=new Set();
 const rawPos=spots=>spots.map(({x,y,kind,label})=>[x,y,kind,label]);
 const stableRoom=r=>[r.id,r.kind,r.scene,r.x,r.y,r.doors,r.layout];
 const route=()=>g.map.map(stableRoom);
 const coords=()=>rawPos(w.spots34);
 const ready=()=>{w.photoIntro=false;w.moveLock=0};
 const start=seed=>{profile=profile0();config=profile.settings;newRun(0,1,seed);ready()};
 const locate=(i=0)=>g.story.traces.find(z=>z.f===g.floor&&z.r===g.room&&z.i===i);
 function positions(r,run){
  const slots=traceSlots34(r,run);
  assert(slots.length>=1&&slots.length<=2);
  if(slots.length>1)assert(dist(slots[0],slots[1])>100);
  for(const q of slots){
   const {x,y,kind,label}=q;features.add(kind);
   assert(Number.isFinite(x)&&Number.isFinite(y)&&x>0&&x<W&&y>0&&y<H);
   assert(kind&&label&&typeof label==='string');
   // Hit areas include an extra 30px for tapping on small devices.
   const clear=(l,t,r,b)=>x<=l-30||x>=r+30||y<=t-30||y>=b+30;
   assert(clear(574,17,706,161)&&clear(1094,326,1286,442)&&clear(574,603,706,747)&&clear(-2,326,190,442));
   assert(clear(1030,13,1188,99)&&clear(1193,9,1265,81));
   assert(r.kind==='start'?clear(372,319,528,462):clear(550,309,730,477));
   if(!run.floor&&r.id===1)assert(clear(762,318,898,440));
   for(const [cx,cy,rad] of [[155,546,65],[1133,545,56],[1007,591,49]])assert(Math.hypot(cx-x,cy-y)>rad+30)
  }
  if(!run.floor&&r.kind==='start'&&r.scene==='classroom'){
   const [desk,board]=slots;
   assert.deepEqual(slots.map(q=>q.kind),['desk','board']);
   assert(dreamBlocks(r,0).some(b=>['desk','duo','lectern'].includes(b.kind)&&Math.abs(b.x-desk.x)<=b.hw&&Math.abs(b.y-desk.y)<=b.hh));
   assert(board.x>=756&&board.x<990&&board.y>=14&&board.y<100);
   desks.add(desk.x+','+desk.y);boards.add(board.x+','+board.y)
  }
  return rawPos(slots)
 }
 let count=0;
 for(let i=0;i<seeds;i++)for(let floor=0;floor<6;floor++){
  const seed=runSeed(i),run={seed,floor},rooms=dreamFloor(seed,floor);
  if(!floor)maps.add(JSON.stringify(rooms.map(stableRoom)));
  for(const r of rooms){
   scenes.add(r.scene);count++;
   const expected=positions(r,run);
   // Compare after several visits, changes to story state and destruction of furniture.
   const again={...r,removed:[0,1,2,3],found:true,visits:7,used:true,roll32:'erase',clear:true};
   assert.deepEqual(rawPos(traceSlots34(again,run)),expected)
  }
 }
 assert.equal(scenes.size,47);
 assert(maps.size>60&&desks.size>12&&boards.size>=2);
 const readable=t=>typeof t==='string'&&t.trim().length>0&&!/undefined|null/.test(t);
 for(const name of scenes){
  const stories=placeTales34[name];
  assert.equal(stories.length,3,name);
  assert.equal(new Set(stories.map(([title])=>title)).size,3,name);
  assert(stories.every(row=>row.length===2&&row.every(readable)),name)
 }
 console.log('Room layout and repeatability',{seeds,count,scenes:scenes.size,types:features.size,desks:desks.size,boards:boards.size});
 function open(i){
  assert.equal(mode,'play');ready();
  openFind34(i);
  assert.equal(mode,'find34',[g.seed,g.floor,g.room,i].join('/'))
 }
 function decide(i=0,d=0){
  const loot=g.loot.n,battle=w.random.n;
  open(i);chooseFind34(d);assert.equal(mode,'play');
  assert.equal(g.loot.n,loot);assert.equal(w.random.n,battle);
  const z=locate(i);assert(z);assert.equal(z.d,d);
  return z
 }
 function repeat(i){
  const before=clone(g.story.traces),money=g.sugar,loot=g.loot.n,battle=w.random.n;
  ready();openFind34(i);
  if(mode==='find34'){chooseFind34(1);if(mode==='find34')back()}
  assert.equal(mode,'play');assert.deepEqual(g.story.traces,before);
  assert.equal(g.sugar,money);assert.equal(g.loot.n,loot);assert.equal(w.random.n,battle)
 }
 function reload(daily=false){
  const expected=clone(profile);
  profile=profile0();config=profile.settings;
  loadGame();assert(storageOk);assert.deepEqual(profile,expected);
  continueRun(daily)
 }
 function resume(){
  const before=clone(g.story.traces),points=coords(),loot=g.loot.n;
  reload();
  assert.equal(g.loot.n,loot);assert.deepEqual(coords(),points);
  assert.deepEqual(g.story.traces,before)
 }
 const routes=new Map();
 for(let i=0;i<seeds;i++){
  const seed=runSeed(i);start(seed);
  const k=w.spots34[0].k;
  assert(Number.isInteger(k)&&k>=0&&k<6);
  if(!routes.has(k))routes.set(k,seed);
  // Compare two identical starts, with and without looking at a find.
  const map0=route(),boss0=g.boss,points=coords(),offers=randomRelics(3);
  start(seed);assert.deepEqual(coords(),points);
  open(0);back();assert.equal(mode,'play');
  const clue=decide();assert.equal(clue.k,k);assert.equal(clue.a,0);
  repeat(0);resume();repeat(0);
  enter(0);assert.deepEqual(coords(),points);repeat(0);
  assert.deepEqual(route(),map0);assert.equal(g.boss,boss0);
  assert.deepEqual(randomRelics(3),offers);
  assert.equal(g.story.traces.filter(z=>z.f===0&&z.k===k&&z.a>=0).length,1)
 }
 assert.equal(routes.size,6);
 // Discovery order and decision order may differ. Defer the first clue,
 // decide on the board, then go back and answer the drawer's question.
 start('ORDER34');open(0);back();
 const first=decide(1),last=decide(0),lastChoice=choiceName34(last);
 assert.notEqual(choiceName34(first),lastChoice);
 for(let visit=0;visit<2;visit++){
  if(visit)resume();
  assert.deepEqual(g.story.traces.map(z=>z.i),[0,1]);
  assert(reply34().includes(lastChoice),'The next clue must refer to the last answer');
  assert(binding34(0).includes(lastChoice),'The ending must recall the last answer');
  assert.equal(g.story.lastTrace34,0)
 }
 console.log('Latest answer retained after returning to a deferred clue and reloading.');
 // Compare the actual first room reward and both random streams, in
 // addition to the standalone relic offers compared above.
 function firstReward(look){
  start('DROPS34');
  if(look){decide(0);decide(1,1)}
  enter(1);victory();
  return [g.sugar,g.loot.n,w.random.n,clone(g.pending)]
 }
 assert.deepEqual(firstReward(true),firstReward(false));
 // Input during the intro and combat cannot create a record or pause play.
 start('LOCKED');
 w.photoIntro=true;openFind34(0);assert.equal(mode,'play');assert(!locate(0));
 enter(1);ready();assert(w.attacking);openFind34(0);
 assert.equal(mode,'play');assert(!locate(0));
 victory();assert.equal(mode,'loot');openFind34(0);assert.equal(mode,'loot');assert(!locate(0));
 // Archive inspection is read-only even for an undecided clue in this room.
 start('ARCHIVE');open(0);back();const pending=clone(locate(0));
 showFind34(0,true);assert.equal(mode,'find34');chooseFind34(0);
 assert.equal(mode,'find34');assert.deepEqual(locate(0),pending);back();
 // A matching item is required on act two. An invalid action must be harmless.
 open(0);chooseFind34(2);assert.equal(mode,'find34');assert.deepEqual(locate(0),pending);
 chooseFind34(0);descend();open(0);
 const waiting=clone(locate(0));assert.equal(waiting.a,1);
 chooseFind34(2);assert.equal(mode,'find34');assert.deepEqual(locate(0),waiting);back();
 // Post-boss investigation returns to the pending chapter or final choice
 // without awarding a second victory or skipping the pending screen.
 start('BOSSROOM');
 for(let f=0;f<6;f++){
  if(f)descend();
  enter(g.map.find(r=>r.kind==='boss').id);victory();
  if(f<5)keepsake(0);
  const prior=f===5?'endChoice':'chapter',count=g.clears;
  assert.equal(mode,prior);
  screen('scene34',{prior:{mode,panel}});
  openFind34(0);assert.equal(mode,'find34');
  if(locate().a>=0)chooseFind34(0);else back();
  assert.equal(mode,'scene34');back();assert.equal(mode,prior);
  resume();assert.equal(mode,prior);assert.equal(g.clears,count)
 }
 assert(storyChoices().includes(14));
 // Look inside every quiet room, including all secondary hotspots. The
 // same thread can progress at most once per chapter, even in a new room.
 let observed=0,decisions=0;
 for(let n=0;n<4;n++){
  start(runSeed(n));
  for(let f=0;f<6;f++){
   if(f)descend();
   for(const r of g.map){
    if(r.id)enter(r.id);
    if(w.attacking)continue;
    const list=coords();
    assert(list.length>0&&list.length<=2);
    if(!r.id)assert.equal(list.length,2);
    for(let i=0;i<list.length;i++){
     const {label}=w.spots34[i],before=g.story.traces.length;
     open(i);
     const z=locate(i);assert(z);assert.equal(z.l,label);
     assert.equal(g.story.traces.length,before+1);
     if(z.a>=0){chooseFind34(n%2);assert.equal(z.d,n%2);decisions++}
     else back();
     assert.equal(mode,'play');observed++
    }
    enter(r.id);assert.deepEqual(coords(),list);
    for(let i=0;i<list.length;i++)repeat(i)
   }
   const decided=g.story.traces.filter(q=>q.f===f&&q.d>=0).map(q=>q.k);
   assert.equal(decided.length,new Set(decided).size);
   resume()
  }
 }
 assert(observed>decisions&&decisions>0);
 console.log('First visits, revisits and one decision per chapter and thread',{observed,decisions});
 function finishBranch(k){
  const ending=8+k;
  while(g.floor<5)descend();
  enter(g.map.find(r=>r.kind==='boss').id);victory();
  assert.equal(mode,'endChoice');reload();assert.equal(mode,'endChoice');
  assert(storyChoices().includes(ending));finishRun(true,false,ending);
  assert.equal(lastReport.ending,ending);assert(profile.ends.includes(ending));
  assert.equal(profile.history[0].ending,ending);
  screen('report');startLoop();assert.deepEqual(g.story.traces,[])
 }
 for(const [k,seed] of routes)for(let path=0;path<8;path++){
  start(seed);
  let previous=null;
  for(let act=0;act<3;act++){
   if(act)descend();
   assert(!storyChoices().includes(8+k));
   const d=(path>>act)&1,z=decide(0,d),lines=prompt34(z);
   assert.deepEqual([z.f,z.r,z.i,z.k,z.a,z.d],[act,0,0,k,act,d]);
   assert.equal(lines.length,3);assert(lines.every(readable));
   assert.equal(choiceName34(z),lines[1+d]);
   assert(readable(resolution34(z)));
   if(previous)assert.equal(lines[0],resolution34(previous));
   previous=z;
   repeat(0);resume();
   assert.equal(g.story.traces.filter(t=>t.a>=0&&t.k===k).length,act+1)
  }
  assert(storyChoices().includes(8+k));
  assert.equal(binding34(8+k),resolution34(previous));
  finishBranch(k)
 }
 console.log('All 48 three-act paths, ending IDs',Array.from(routes.keys(),k=>8+k).sort((a,b)=>a-b));
 // Matching a real item at the second act offers an alternate completion.
 const toolPaths=[];
 for(const [k,seed] of routes){
  const ids=new Set(tales34[k].tools);assert(ids.size>0);
  for(const id of ids){
   assert(byId[id],id);
   start(seed);give(id,true);decide();descend();
   assert(!storyChoices().includes(8+k));
   const clue=decide(0,2);assert.deepEqual([clue.k,clue.a,clue.d,clue.tool],[k,1,2,id]);
   assert(storyChoices().includes(8+k));resume();repeat(0);
   if(id===tales34[k].tools[0])finishBranch(k);
   toolPaths.push(id)
  }
 }
 console.log('Two-act item routes',{routes:toolPaths.length,items:new Set(toolPaths).size});
 // Six chapters are necessary for the wide-exploration ending. Find three
 // side rooms, including one in the last chapter, to test the boundary.
 start('ALLROOMS');
 for(let f=0;f<6;f++){
  if(f)descend();
  ready();open(0);back();
  assert(!storyChoices().includes(14));
  if([0,2,5].includes(f)){
   const target=g.map.find(r=>r.kind==='chest');
   enter(target.id);ready();open(0);back();
   assert(locate(0));
   assert.equal(storyChoices().includes(14),f===5)
  }
 }
 assert.deepEqual(new Set(g.story.traces.map(z=>z.f)),new Set(seq(6)));
 assert.equal(new Set(g.story.traces.filter(z=>z.r!==0).map(z=>z.f)).size,3);
 finishBranch(6);
 console.log('Wide exploration ending 14 reached only after three non-start chapters.');
 // All 15 ways the active cast's first two stories can meet, both resolutions.
 const pairs=new Set(),lines=new Set();
 for(let j=0;j<1000&&pairs.size<15;j++){
  const seed='TWO'+j;
  start(seed);const code=cast34().slice(0,2).sort().join('');
  if(pairs.has(code))continue;
  pairs.add(code);
  for(let d=0;d<=1;d++){
   start(seed);
   for(let f=0;f<3;f++){
    if(f)descend();
    decide(0,d);decide(1,1-d);
    assert(!pairNow34())
   }
   descend();assert(!pairNow34());
   enter(g.map.find(r=>r.kind==='chest').id);
   assert(pairNow34());ready();
   for(let i=0;i<w.spots34.length;i++){
    open(i);let z=locate(i);
    if(z.pair)break;
    if(z.a>=0)chooseFind34(0);else back()
   }
   assert.equal(mode,'find34');
   let z=g.story.traces[panel.idx];assert(z.pair);
   const note=pairText34(z);assert(note);lines.add(note);
   back();resume();open(z.i);
   assert.equal(pairText34(g.story.traces[panel.idx]),note);doPair34(d);
   assert.equal(mode,'play');assert(!pairNow34());
   assert(storyChoices().includes(15+d)&&!storyChoices().includes(16-d));
   assert.equal(binding34(15+d),note);
   resume();assert(!pairNow34());
   finishBranch(7+d)
  }
 }
 assert.equal(pairs.size,15);assert.equal(lines.size,15);
 console.log('15 unique photo stories, 30 pair routes and both final choices, including save and resume.');
 // Ordinary and daily slots remain isolated. Older stories lacking traces stay playable.
 start('UPGRADE');const point0=coords();delete profile.last.story.traces;
 for(const room of profile.last.map)delete room.finds34;
 storeGame();reload();assert.deepEqual(g.story.traces,[]);assert.deepEqual(coords(),point0);
 decide();const ordinary=clone(profile.last);
 beginDaily('20261228');assert.deepEqual(g.story.traces,[]);
 const dailyPoint=coords();delete profile.dailyLast.story.traces;
 for(const room of profile.dailyLast.map)delete room.finds34;
 storeGame();reload(true);
 assert.deepEqual(coords(),dailyPoint);assert.deepEqual(g.story.traces,[]);decide();
 assert.deepEqual(profile.last,ordinary);reload();assert.deepEqual(g.story.traces,ordinary.story.traces);
 // Invalid records must be rejected before they can reach the viewer.
 for(const patch of [{k:7},{a:2},{d:2,tool:'notAnItem'},{i:2},{f:4},{sc:'unknown'}]){
  const bad=clone(profile);Object.assign(bad.last.story.traces[0],patch);
  assert.throws(()=>verified(bad))
 }
 const twice=clone(profile);
 twice.last.story.traces.push(clone(ordinary.story.traces[0]));assert.throws(()=>verified(twice));
 console.log('Old slots upgraded, normal and daily progress isolated. Repeat clicks did not reroll rewards.')
}

const run=new Function('window','document','location','navigator','localStorage','sessionStorage','assert','fetch',
 code.slice(0,anchor)+'\n('+verifyExploration.toString()+')();\n})();');
run({addEventListener:stub},document,{protocol:'test:'},{},memoryStorage(),memoryStorage(),assert,()=>assert.fail('Unexpected fetch'));
