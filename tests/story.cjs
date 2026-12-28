// Run from a checkout with Node 22+ using node tests/story.cjs.
// Checks story states, narrative and reachable alternate room goals.
// Optional FULL=1 includes the simulated mission-first playthroughs.
// This executes the released game's simulation in memory, with audio, graphics,
// network and persistence disabled. No game data or player account is accessed.
// Door traversal and menu choices are scripted. Combat uses normal game inputs.
const fs=require('fs'),assert=require('assert/strict')
const code=fs.readFileSync(require('node:path').join(__dirname,'..','index.html'),'utf8').split('<script>')[1].split('</script>')[0]
const anchor=code.lastIndexOf('loginScreen()')
assert(anchor>0,'Missing game entry point')
const stub=()=>{},els={},byId=k=>els[k]??={value:'',style:{},getContext:()=>({}),querySelector:byId,focus:stub,remove:stub,addEventListener:stub,setAttribute:stub}
const storage={getItem:()=>null,removeItem:stub,setItem:stub};
const document={querySelector:byId,getElementById:byId,addEventListener:stub,body:{classList:{remove:stub}}}
const test=String.raw`
// node sim.cjs missions.test. Walk using normal movement inputs on top of the live combat simulation.
{
 const count={pages:0,mail:0,stay:0},solved={pages:0,mail:0,stay:0};
 const N=Number(process.env.MISSION_N||100);
 let walked=0,rooms=0,assists=0,foundOptional=false,foundPlain=false;
 for(let idx=0;idx<N;idx++){
  newRun(idx%12,idx%3,'TRAIL'+idx);
  for(let f=0;f<6;f++){
   if(f)descend();
   for(const cell of g.map.filter(r=>r.kind==='fight')){
    enter(cell.id,cell.doors.findIndex(n=>n>=0));
    const m=w.mission;
    if(cell.id===1)assert(m,'No main objective '+[g.seed,f,c.id]);
    if(!m){foundPlain=true;assert.equal(missionPrompt(),'');continue}
    if(cell.id!==1)foundOptional=true;
    if(!f&&cell.id===1)assert.equal(m.kind,'pages');
    if(f===2&&cell.id===1)assert.equal(m.kind,'mail');
    count[m.kind]++;rooms++;
    assert.equal(m.points.length,{pages:3,mail:2,stay:1}[m.kind]);
    assert(missionPrompt().includes('清场')&&missionPrompt().length<=16);
    const center={x:X,y:Y},clear=(a,b)=>dreamVisible(a,b,w.blocks,16,true);
    for(let q of m.points){
     assert(dist(q,p)>=136);
     assert(!w.blocks.some(b=>b.soft?dist(q,b)<m.r+15:dreamHits(b,q.x,q.y,m.r+3)));
     assert(clear(center,q)||[{x:q.x,y:Y},{x:X,y:q.y}].some(a=>clear(center,a)&&clear(a,q)));
     for(let j=0;j<4;j++)assert(dist(q,doorPos(j))>=125)
    }
    const loot=g.loot.n,enemy=w.random.n;
    w.mission=null;missionInit();
    assert.deepEqual(w.mission,m);
    assert.equal(g.loot.n,loot);assert.equal(w.random.n,enemy);
    if(idx<6){
     continueRun();assert.deepEqual(w.mission,m);
     for(let i=0;i<30;i++)missionTick(1/60);
     assert.equal(w.mission.step,0);assert.equal(w.mission.held,0);
     if(m.points.length>1){
      p.x=m.points[1].x;p.y=m.points[1].y;
      missionTick(1/60);assert.equal(w.mission.step,0);
     }
     victory();assert(!w.missionSolved);assert.equal(missionPrompt(),'')
    }
   }
   enter(g.map.find(r=>r.kind==='gate').id);assert(!w.mission)
  }
 }
 assert(foundOptional&&foundPlain);
 for(let idx=0;idx<12;idx++)for(let f=0;f<6;f++){
  newRun(0,1,'WALK'+idx);
  for(let a=0;a<f;a++)descend();
  enter(1,g.map[1].doors.indexOf(0));
  let m=w.mission;
  const item=m.kind==='stay'?'frost':'home';
  if(idx%2)give(item,true);
  for(let i=0;i<720&&w.attacking&&mode==='play';i++){
   let q=m.points[m.step],d=dist(p,q),a=dreamSteer(p,q,w.blocks)??dir(p,q),v=d<15?0:1;
   tick(1/60,{...idleInput(),x:v*Math.cos(a),y:v*Math.sin(a)})
  }
  assert(!w.attacking||!g.live,'Stuck '+[g.seed,f,m.kind,m.step]);
  if(w.missionSolved){
   walked++;solved[m.kind]++;
   assert.equal(w.missionSolved,m.kind);assert.equal(g.clears,1);assert.equal(w.nextSpawn,0);
   assert.equal(mode,'loot');assert.equal(missionPrompt(),'');assert(!w.foes.length&&!w.bad.length);
   if(w.missionItem){assert(has(item));assert.equal(w.missionItem,item);assists++}
   const prizes=g.sugar;
   missionTick(1/60);victory();assert.equal(g.clears,1);assert.equal(prizes,g.sugar);
   continueRun();assert.equal(mode,'loot');assert(!w.mission);assert.equal(g.clears,1)
  }
 }
 assert(solved.pages&&solved.stay&&solved.mail&&assists);
 newRun(0,1,'OBSTRUCTED');enter(1);
 w.blocks.push({x:X,y:Y,hw:600,hh:300});w.mission=null;missionInit();assert(!w.mission);
 victory();assert(c.clear);
 console.log('Mission routes, reload, loot, movement and blocked fallback checked',{N,rooms,count,walked,solved,assists})
}

// node sim.cjs novel.test after including novel.js. No profile is written.
{
 let total=0,seen=new Set(),acts=new Set(),proofs=new Set(),talks=new Set();
 function check(s,max){
  assert(typeof s==='string'&&s.trim()&&!/undefined|\n|小眠|小白兔/.test(s),s);
  assert(s.length<=max,s+' '+s.length+'/'+max);total++
 }
 assert.equal(Object.keys(novelDetails).length,47);
 for(const r of dreamScenes.flat())for(const v of novelDetails[r])check(v,21);
 assert.equal(novelRuleMarks.length,commonRules.length);
 for(const line of novelRuleMarks)check(line,21);
 for(const sign of ['here','erase','open','miss'])for(let thread=0;thread<3;thread++)for(let f=0;f<6;f++){
  g={floor:f,items:[],story:{sign,thread,read:[],proofs:[]}};
  for(let b=0;b<4;b++){
   g.boss=b;check(novelMotive(),23);check(novelProof(),25);check(novelBridge(),26);
   proofs.add(novelProof());talks.add(novelMotive());
   check(novelGoal(),23);check(novelReply(),28);
   for(const k of ['boss','gate'])check(novelTask({kind:k}),18);
   for(const t of ['pages','mail','stay']){
    g.story.proofs=[{f:f-1,kind:t}];check(novelReply(),28);g.story.proofs=[]
   }
   for(const seat of ['wait','voice','']){
    g.story.seat=seat;g.story.pins=[0,2,2,2];check(novelReply(),28);g.story.pins=[]
   }
  }
  for(let seed=8000;seed<8100;seed++){
   g.map=dreamFloor(seed,f);
   for(let room of g.map){
    seen.add(room.scene);acts.add(room.kind);
    for(let revisit of [false,true]){
     room.visits=revisit?2:1;room.clear=room.used=revisit;
     if(room.kind==='shop')room.shop=[{sold:revisit}];
     g.rule=seed%13-1;
     g.items=revisit?['home','echo','bento','battery']:[];
     g.mirror=revisit;
     g.story.mirror=revisit;
     g.story.read=revisit?[f-1]:[];
     g.story.found=revisit;
     check(novelScene(room),21);check(novelTask(room),18);
     check(novelReply(),28);check(novelGoal(),23)
    }
   }
  }
 }
 // The wall room does not exist until the player has solved the object.
 newRun(0,0,'EXPLORE034');w.photoIntro=false;openFind34(0);chooseFind34(0);
 enter(1);victory();releasePanel();
 p.x=w.echo35.x;p.y=w.echo35.y;
 for(let i=0;i<65;i++)tick(1/60,idleInput());
 visit35();assert.equal(c.kind,'attic');acts.add(c.kind);
 check(novelScene(),21);check(novelTask(),18);
 assert.equal(seen.size,47);assert.deepEqual([...acts].sort(),Object.keys(roomData).sort());
 assert.equal(proofs.size,24);assert.equal(talks.size,24);
 console.log('Novel checks',total,'scenes',seen.size,'activities',acts.size,'bosses',proofs.size)
}

// A fixed seed must keep the cast and offers. Decisions, not additional RNG, change the outcomes.
{
 let pools=seq(6).map(()=>new Set()),casts=new Set(),threads=[0,0,0],starts=[],old=new Set();
 const takeGift=()=>{
  assert.equal(mode,'loot');const offer=panel.offers[0];chooseRelic(offer);
  if(mode==='active')activateItem(panel.offers[0]);return offer
 };
 for(let i=0;i<100;i++){
  let seed='JOURNEY'+(8000+i),cast=[],bossOld=[];
  newRun(0,1,seed);threads[g.story.thread]++;
  for(let f=0;f<6;f++){
   if(f)descend();cast.push(g.boss);pools[f].add(g.boss);
   bossOld.push(seedOf('dark'+seed+f)%4);
   assert(novelReply().length);assert(!f||hasAnchor32());
   if(f){
    const pair=anchorOptions32(),pick=i%2;
    openAnchor32();assert.equal(mode,'anchor32');chooseAnchor32(pick);
    assert(c.answer&&g.map.some(r=>r.pin32&&r.seen&&r.kind===pair[2*pick+1]),'missing '+[seed,f,pair]);
    assert.equal(g.story.pins[f],pick+1)
   }
   let save=JSON.stringify(g.story);
   verified(clone(profile));continueRun();assert.equal(JSON.stringify(g.story),save);
   enter(1,c.doors.indexOf(1));assert(w.mission)
  }
  casts.add(cast.join(''));old.add(bossOld.join(''))
 }
 console.log('100 seeds',{threads,casts:casts.size,old:old.size,bosses:pools.map(set=>set.size)});
 assert(casts.size>90&&threads.every(Boolean)&&pools.every(v=>v.size===4));
 for(let sign of ['here','erase','open','miss']){
  newRun(5,1,'PROMISE');const cast=[g.boss];enter(1);victory();let item=takeGift();
  assert(hasRegister());if(sign!=='miss'){openRegister();if(sign==='open')back();else markRegister(sign)}
  assert.equal(g.story.sign,sign);warp(0);assert.equal(g.story.visits,1);
  descend();starts.push({item,reply:g.story.pages[1],boss:[...cast,g.boss].join('-')});
  continueRun();assert.equal(g.story.sign,sign);
  const sec=g.map.find(r=>r.kind==='secret');enter(sec.id);assert(!g.notes.length);continueRun();
  offerRoom();assert.deepEqual(g.notes,[1]);assert.deepEqual(g.story.read,[1]);continueRun();assert.equal(mode,'letter');
  for(let j=2;j<=4;j++)descend();
  openAnchor32();chooseAnchor32(['here','miss'].includes(sign)?1:0);descend();
  assert.equal(g.story.sign,sign);assert(g.story.pages[5]);
  g.story.proofs.push({kind:'mail',f:2,room:1,item:''},{kind:'pages',f:3,room:1,item:''});
  enter(g.map.find(r=>r.kind==='boss').id);victory();
  verified(clone(profile));continueRun();assert.equal(mode,'endChoice');
  let target=['here','miss'].includes(sign)?7:6;
  assert(storyChoices().includes(target)&&!storyChoices().includes(13-target));
  finishRun(true,false,target);assert.equal(lastReport.ending,target);
  assert(lastReport.recollection&&lastReport.reply&&lastReport.storyName);
  screen('report');startLoop();assert.equal(g.story.sign,'miss');assert(!g.story.proofs.length&&g.story.last<0)
 }
 assert.equal(new Set(starts.map(s=>s.item)).size,1);assert.equal(new Set(starts.map(s=>s.boss)).size,1);
 assert.equal(new Set(starts.map(s=>s.reply)).size,4);
 console.log('Four school routes, same seed',starts);
 for(let i=0;i<8;i++){
  newRun(i,0,'END'+i);g.floor=5;g.rules=seq(6);g.notes=seq(6);give('echo',true);g.mirror=true;
  g.story.sign=i===7?'erase':'here';
  g.story.proofs.push({kind:'mail',f:2,room:1,item:''},{kind:'pages',f:3,room:1,item:''});
  assert(storyChoices().includes(i));finishRun(true,false,i);
  assert.equal(lastReport.ending,i);assert(profile.ends.includes(i))
 }
 newRun(0,0,'STOP');finishRun(false);assert(!lastReport.won);
 beginDaily('20261228');assert.equal(g.story.last,-1);finishRun(false);
 newRun(0,0,'AFTER');assert.equal(g.story.last,0);
 let temp=clone(profile);temp.last.story.book=null;assert.throws(()=>verified(temp));
 delete profile.last.story;continueRun();assert.equal(g.story.sign,'miss');assert.equal(g.story.last,0);
 g.story.sign='here';g.story.wins=[{perfect:true},{perfect:true},{perfect:true}];assert(storyChoices().includes(6));
 newRun(0,0,'REPLAY');g.floor=5;finishRun(true,false,7);assert.equal(lastReport.ending,0);
 console.log('8 endings, unlocked choices only, memory, daily isolation, legacy migration passed')
}

if(process.env.FULL){
// Full-run smoke and tuning harness; run with node sim.cjs journey.test
// N=12 STYLE=steady,careful,casual DIFF=0,1,2 HERO=0 ROUTE=detour|rush
// Path planning knows map connections. Movement and combat use only fixed-step normal player inputs.
const kindBot=process.env.STYLE?.split(',')||['casual'],heroBot=Number(process.env.HERO||0),nBot=Number(process.env.N||100);
const race=process.env.ROUTE==='rush';
function walkBot(i,style){
 if(w.mission&&w.winDelay<0&&w.t<14){
 let q=w.mission.points[w.mission.step],d=dist(p,q),a=dreamSteer(p,q,w.blocks)??dir(p,q),v=d<20?0:1;
 return {...idleInput(),x:v*Math.cos(a),y:v*Math.sin(a)}
 }
 let at=nearest(p);if(!at)return idleInput();
 let a=dir(p,at),d=dist(p,at),aim=weapons[g.weapon].type==='swing'?112:269;
 let angle=a+Math.sign(Math.sin(w.t*1.32+1))*(d>aim+60?.45:d<aim-50?2.58:1.55);
 if(w.t>32&&!dreamVisible(p,at,w.blocks))angle=dir(p,{x:X+340*Math.sin(w.t),y:Y+205*Math.cos(w.t*.92)})
 let ax=Math.cos(angle),ay=Math.sin(angle),danger=false
 if(style!=='casual')for(let b of w.bad){
  let lead=style==='careful'?.19:.13;
  let dx=p.x-b.x-Math.cos(b.a)*b.v*lead,dy=p.y-b.y-Math.sin(b.a)*b.v*lead
  let z=Math.max(.001,Math.hypot(dx,dy));if(z<52){ax+=dx/z*1.45;ay+=dy/z*1.45;if(z<19)danger=true}
 }
 for(let z of w.zones)if(z.kind==='hazard'&&dist(z,p)<z.r+45){let a=dir(z,p);ax+=Math.cos(a)*2;ay+=Math.sin(a)*2;if(z.t<.23)danger=true}
 if(p.x<L+96)ax+=1.35;if(p.x>R-96)ax-=1.35;if(p.y<T+84)ay+=1.35;if(p.y>B-84)ay-=1.35;
 return {...idleInput(),x:ax,y:ay,dash:!p.dashCD&&(danger||d<62),use:(g.active===2?p.hp<p.max:i>110)}
}
function fightBot(style){
 let i=0,inp=idleInput(),period={steady:14,casual:22,careful:4}[style];
 for(;i<150*60&&w.attacking&&g.live;i++){
  assert.equal(mode,'play');
  if(w.mission?i%6===0:i%period===0)inp=walkBot(i,style);tick(1/60,inp);assert(Number.isFinite(p.hp+p.x+p.y));
 }
 if(w.attacking&&g.live)throw Error(['stall',g.seed,g.diff,g.floor,c.id,c.kind,p.x,p.y,w.foes.map(a=>[a.x,a.y,a.hp])].join('/'));
 return i/60
}
function targetRoute(kind){
 let seen=new Set([c.id]),q=[[c.id,[]]];
 while(q.length){
  let [n,path]=q.shift(),r=g.map[n];
  if(r.kind===kind)return path;
  for(let j=0;j<4;j++){
   let t=r.doors[j];if(!canSee(t)||seen.has(t)||['secret','trial','mirror'].includes(g.map[t].kind))continue;
   if(g.map[t].kind==='boss'&&kind!=='boss')continue;
   seen.add(t);q.push([t,[...path,j]]);
  }
 }
 return []
}
function dialogBot(){
 for(let safe=0;safe<12;safe++){
  if(mode==='play')return;
  switch(mode){
   case 'loot':{
    let score=k=>({shield:5,angel:5,twins:4,echo:4,rapid:4,coffee:4,home:3,stars:3,halo:4,heart:p.hp<3?4:2,blanket:p.hp<3?4:2,crown:-9}[k]??byId[k].tier)
    let pick=panel.offers.slice().sort((a,b)=>score(b)-score(a))[0];chooseRelic(pick);break
   }
   case 'active':if(g.active<0)activateItem(panel.offers.includes(0)?0:panel.offers[0]);else finishChoice('');break;
   case 'heal':if(p.hp<p.max){grantHeal(2);finishChoice('')}else back();break;
   case 'rule':rule(g.floor*2+(g.floor===0?1:0));break;
   case 'event':if(canEvent(panel.kind)&&['repair','library','cafe','wish'].includes(panel.kind))doEvent(panel.kind);else back();break;
   case 'weapon':finishChoice('');break;
   case 'shop':for(let b of c.shop)if(b.id!=='active'&&b.id!=='crown')buy(b);back();break;
   case 'keepsake':keepsake(p.max<6&&p.hp<=3?1:0);break;
   case 'chapter':descend();return;
   case 'endChoice':{
    let options=storyChoices();
    const opt=options.find(x=>x>5)??(Number(g.seed.at(-1))%2);
    finishRun(true,false,opt);return
   }
   default:throw Error('Unhandled '+mode)
  }
 }throw Error('menu stalled')
}
function journey(seed,d,style){
 // Each run starts from a fresh profile, with no arbitrary power or health editing.
 profile=profile0();config=profile.settings;newRun(heroBot,d,seed);
 let stats=[];
 for(let f=0;f<6&&g.live;f++){
  assert.equal(g.floor,f);assert.equal(c.kind,'start')
  if(hasAnchor32()){openAnchor32();chooseAnchor32((Number(seed.slice(-3))+f)%2)}
  const row={f:f+1,entry:p.hp,boss:0,battles:0,items:0,damage:0,win:false},startHits=g.hit;stats.push(row)
  for(let goal of race?['boss']:['chest','shop','heal','boss']){
   if(goal==='heal'&&p.hp===p.max)continue;
   const route=targetRoute(goal);if(goal==='boss')assert(route.length);
   for(let next of route){
    assert.equal(mode,'play');assert(!w.attacking&&canSee(c.doors[next]));
    const n=c.doors[next];takeDoor(next);assert.equal(c.id,n);
    if(w.attacking){
     row.battles++;let t=fightBot(style);
     if(c.kind==='boss')row.boss=t;
     if(!g.live)break;
    }
    if(mode==='play'&&!c.used&&c.kind!=='start')offerRoom();
    dialogBot();
    if(hasRegister()&&Number(seed.slice(-3))%4!==3){
      openRegister();let z=Number(seed.slice(-3))%4;
      if(z===2)back();else markRegister(z?'erase':'here')
    }
    if(!g.live||g.floor!==f)break
   }
   if(!g.live||g.floor!==f)break
  }
  row.win=g.defeated.length>f;row.damage=g.hit-startHits;row.hp=p.hp;row.items=g.items.length;
 }
 assert.equal(g.live,false);assert.equal(lastReport.won,g.defeated.length===6)
 return {story:[g.story.thread,g.story.sign,g.story.proofs.map(a=>a.kind),g.story.seat,lastReport.ending],stats,won:lastReport.won,hits:g.hit,sec:Math.round(g.time),clears:g.clears,items:g.items.length}
}
const javg=(a,k)=>a.length?+(a.reduce((s,v)=>s+v[k],0)/a.length).toFixed(2):null;
for(let style of kindBot)for(let d of (process.env.DIFF||'0,1,2').split(',').map(Number)){
 let runs=[];for(let i=0;i<nBot;i++){
  let seed='JOURNEY'+(i+Number(process.env.OFF||8000));let r=journey(seed,d,style);runs.push(r)
  if(process.env.VERBOSE)console.log(seed,d,JSON.stringify(r))
 }
 let rows=seq(6).map(i=>runs.map(x=>x.stats[i]).filter(Boolean));
 console.log(JSON.stringify({style,d,race,total:runs.length,won:runs.filter(r=>r.won).length,pass:rows.map(a=>a.filter(x=>x.win).length),lossFloorHP:rows.map(a=>javg(a,'damage')),bossSec:rows.map(a=>javg(a.filter(v=>v.boss),'boss')),avgItems:rows.map(a=>javg(a,'items')),winCombatSec:javg(runs.filter(x=>x.won),'sec'),hit:javg(runs,'hits')}))
}

}
`
new Function("window","document","location","navigator","localStorage","sessionStorage","assert",code.slice(0,anchor)+'\nhooks={save(){},sound(){},music(){},mode(){},toast(){},end(){}};\n'+test+'\n})();')({addEventListener:stub},document,{protocol:"test:"},{},storage,storage,assert)
