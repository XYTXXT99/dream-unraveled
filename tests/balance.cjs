// Run from a checkout with Node 22+ using node tests/balance.cjs.
// Defaults: ORDINARY mode, HERO=0, STYLE=casual, N=400 seeds from OFF=8000,
// DIFF=0,1,2. Optional VERBOSE=1 prints the chapters cleared per attempt.
// DETAIL=1 restores the full investigation mode and old test routes.
// WALL=1 follows visible featured clues (both opening clues with DETAIL=1).
// WALL=2 also solves the wall room. WEAPON=0..24 overrides the starting weapon.
// ARENA=1 N=16 DIFF=1 compares all weapons with the same hero, then each
// hero with their starting weapon. It skips travel and starts unbuffed at
// either the first fight or first boss. This is not a run win-rate estimate.
// MINUTES=1 assumes puzzle success and plays through the peaceful rooms.
// ROOMS=1 resolves optional room puzzles successfully and alternates the two
// event answers by seed and room id. It never spends a tool or forces a route.
// Without ROOMS, the bot chooses ordinary combat and leaves optional events.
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
// Path planning knows map connections. Movement and combat use only fixed-step normal player inputs.
const kindBot=process.env.STYLE?.split(',')||['casual'],heroBot=Number(process.env.HERO||0),nBot=Number(process.env.N||400);
const wall=Number(process.env.WALL||0);
const race=process.env.ROUTE==='rush';
const roomsBot=process.env.ROOMS==='1';
const detailBot=process.env.DETAIL==='1',arenaBot=process.env.ARENA==='1';
const weaponBot=process.env.WEAPON===undefined?heroes[heroBot]?.weapon:Number(process.env.WEAPON);
assert(heroes[heroBot]&&weapons[weaponBot]&&Number.isInteger(nBot)&&nBot>0,'Invalid hero, weapon or number of seeds');
let counts38;
function encounterBot38(seed){
 const z=c.spark38;
 if(!roomsBot||!isOpen38(c)||mode!=='play')return;
 const pre=!!w.wait38,before=history38().length;
 assert(!w.attacking||pre);
 open38();assert.equal(mode,'story38');
 const answer=z.kind<4?2:(seedOf(seed)+c.id)%2;
 const reveal=answer===1&&!has('stamp')&&g.map.find(room=>room.kind==='secret'&&!room.seen);
 win38(z,answer);
 if(reveal){counts38.hints++;if(!reveal.seen)counts38.unmarked++}
 assert.equal(mode,'receipt38');
 assert(z.done&&!w.wait38);assert.equal(history38().length,before+1);
 const rec=record38();assert.equal(rec.way,answer);
 assert.equal(rec.kind,z.kind);assert.equal(rec.id,c.id);
 exit38();assert.equal(mode,'play');
 counts38.byKind[z.kind]++;counts38.byChapter[g.floor]++;
 counts38.answers[answer]++;
 if(pre){
  if(c.kind==='gate'){assert(w.attacking);counts38.gates++}
  else {assert(c.clear&&!w.attacking);counts38.avoided++}
 }
}
function walkBot(i,style){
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
  if(i%period===0)inp=walkBot(i,style);tick(1/60,inp);assert(Number.isFinite(p.hp+p.x+p.y));
  assert(w.shots.length<4096, 'Excessive projectile growth at '+g.seed+' / '+g.floor+' / '+c.id)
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
   case 'endChoice':finishRun(true);return;
   default:throw Error('Unhandled '+mode)
  }
 }throw Error('menu stalled')
}
const solvedTally=[0,0,0,0,0,0],peaceTally=[0,0,0,0,0,0],manualTaps=[0,0,0,0,0,0];
function quietBot37(){
 const f=g.floor;
 for(let j=0;j<360&&w.attacking&&g.live;j++){
  assert.equal(mode,'play');
  if(w.way37&&w.t>=w.way37.back){
   const index=walkGoal37(w.way37);
   assert(index>=0&&index<=2);
   touchWay37(index);
   manualTaps[f]++;
  }
  if(w.attacking)tick(1/60,idleInput());
 }
 if(!c.peace37||!c.clear||w.attacking||w.way37||!g.live) throw Error('peaceful room stall '+JSON.stringify([g.seed,g.diff,f,c.id,c.kind,g.live,w.attacking,w.way37,c.peace37,c.clear]));
 peaceTally[f]++;
}
function investigateBot(f,seed){
 if(!wall||mode!=='play'||w.attacking||!c.clear||!g.live||g.floor!==f)return;
 if(detailBot&&c.kind!=='start')return;
 for(let i=0;i<w.spots34.length;i++){
  if(!visible392(c,i)||recordAt34(i)>=0)continue;
  openFind34(i);assert.equal(mode,'find34');
  if(askable34(g.story.traces[panel.idx]))chooseFind34((f+i+seedOf(seed))%2);
  else back();
  assert.equal(mode,'play')
 }
}
function journey(seed,d,style){
 // Each run starts from a fresh profile, with no arbitrary power or health editing.
 profile=profile0();config=profile.settings;config.detail392=detailBot;
 newRun(heroBot,d,seed,weaponBot);
 let stats=[];
 for(let f=0;f<6&&g.live;f++){
  assert.equal(g.floor,f);assert.equal(c.kind,'start')
  if(wall){leaveFrame32();investigateBot(f,seed)}
  if(f>0&&process.env.MINUTES==='1'){
   start37();assert.equal(mode,'minute37');
   solved37();assert.equal(mode,'answer37');
   answer37((f+seedOf(seed))%3);assert.equal(mode,'play');
   assert.equal(record37().d,(f+seedOf(seed))%3);
   solvedTally[f]++;
  }
  const row={f:f+1,entry:p.hp,boss:0,battles:0,items:0,damage:0,win:false},startHits=g.hit;stats.push(row)
  for(let goal of race?['boss']:['chest','shop','heal','boss']){
   if(goal==='heal'&&p.hp===p.max)continue;
   const route=targetRoute(goal);if(goal==='boss')assert(route.length);
   for(let next of route){
    assert.equal(mode,'play');assert(!w.attacking&&canSee(c.doors[next]));
    const n=c.doors[next];takeDoor(next);assert.equal(c.id,n);
    if(w.wait38){
     if(roomsBot)encounterBot38(seed);else startBattle38();
     assert(!w.wait38);
    }
    if(w.way37)quietBot37();
    else if(w.attacking){
     row.battles++;let t=fightBot(style);
     if(c.kind==='boss')row.boss=t;
     if(!g.live)break;
    }
    // If victory opened a reward panel, collect it before investigating.
    // A supply-room encounter is settled before opening its own menu.
    if(roomsBot&&isOpen38(c)){
     if(mode!=='play')dialogBot();
     if(!g.live||g.floor!==f)break;
     encounterBot38(seed);
     assert(c.spark38.done);
    }
    if(mode==='play'&&!c.used&&c.kind!=='start')offerRoom();
    dialogBot();
    if(wall&&!detailBot)investigateBot(f,seed);
    if(roomsBot&&g.live&&c.id===1)assert(g.active>=0,'Missing active after first reward');
    if(wall===2&&mode==='play'&&w.echo35?.can&&!vow35()){
     const origin=c.id;
     for(let i=0;i<3&&!c.lit35;i++){
      w.echo35.onBeat=true;
      for(let j=0;j<90&&w.echo35.onBeat;j++)tickEcho35(1/60)
     }
     assert(c.lit35);visit35();assert.equal(c.kind,'attic');
     offerRoom();answer35(1+(f+seedOf(seed))%2);warp(origin)
    }
    if(!g.live||g.floor!==f)break
   }
   if(!g.live||g.floor!==f)break
  }
  row.win=g.defeated.length>f;row.damage=g.hit-startHits;row.hp=p.hp;row.items=g.items.length;
 }
 assert.equal(g.live,false);assert.equal(lastReport.won,g.defeated.length===6)
 return {stats,art:g.art111,clues:g.story.traces.length,won:lastReport.won,hits:g.hit,sec:Math.round(g.time),clears:g.clears,items:g.items.length}
}
const javg=(a,k)=>a.length?+(a.reduce((s,v)=>s+v[k],0)/a.length).toFixed(2):null;
function arenaSummary(style,d,hero,weapon){
 const rows=[];
 for(let i=0;i<nBot;i++){
  const seed='JOURNEY'+(i+Number(process.env.OFF||8000));
  function fresh(boss){
   profile=profile0();config=profile.settings;config.detail392=detailBot;
   newRun(hero,d,seed,weapon);leaveFrame32();
   enter(boss?g.map.find(r=>r.kind==='boss').id:1)
  }
  fresh(false);
  const firstSec=fightBot(style),firstHits=g.hit;
  fresh(true);
  const leader=w.foes[0],intro=w.intro,bossSec=fightBot(style);
  const dps=(leader.max-leader.hp)/Math.max(1/60,bossSec-intro);
  rows.push({firstSec,firstHits,bossSec,bossHits:g.hit,won:g.live,dps})
 }
 console.log(JSON.stringify({arena:true,style,d,hero:heroes[hero].name,weapon:weapons[weapon].name,
  total:nBot,bossWins:rows.filter(v=>v.won).length,firstSec:javg(rows,'firstSec'),firstHits:javg(rows,'firstHits'),
  bossSec:javg(rows,'bossSec'),bossHits:javg(rows,'bossHits'),bossDps:javg(rows,'dps')}))
}
for(let style of kindBot)for(let d of (process.env.DIFF||'0,1,2').split(',').map(Number)){
 if(arenaBot){
  weapons.forEach((_,k)=>arenaSummary(style,d,heroBot,k));
  heroes.forEach((h,i)=>arenaSummary(style,d,i,h.weapon));
  continue
 }
 solvedTally.fill(0);peaceTally.fill(0);manualTaps.fill(0);
 counts38=roomsBot?{byKind:Array(6).fill(0),byChapter:Array(6).fill(0),answers:[0,0,0],gates:0,avoided:0,hints:0,unmarked:0}:undefined;
 let runs=[];for(let i=0;i<nBot;i++){
  let seed='JOURNEY'+(i+Number(process.env.OFF||8000));let r;
  try{r=journey(seed,d,style)}
  catch(err){console.error('FAIL',seed,d,JSON.stringify({solvedTally,peaceTally,manualTaps}));throw err}
  runs.push(r)
  if(process.env.VERBOSE)console.log(seed,d,JSON.stringify(r))
 }
 let rows=seq(6).map(i=>runs.map(x=>x.stats[i]).filter(Boolean));
 const arts=seq(3).map(art=>{
  const a=runs.filter(r=>r.art===art);
  return {art,total:a.length,won:a.filter(r=>r.won).length}
 });
 console.log(JSON.stringify({style,d,race,wall,detail:detailBot,hero:heroBot,weapon:weaponBot,arts,avgClues:javg(runs,'clues'),encounters:counts38,solvedTally,peaceTally,manualTaps,total:runs.length,won:runs.filter(r=>r.won).length,pass:rows.map(a=>a.filter(x=>x.win).length),lossFloorHP:rows.map(a=>javg(a,'damage')),bossSec:rows.map(a=>javg(a.filter(v=>v.boss),'boss')),avgItems:rows.map(a=>javg(a,'items')),winCombatSec:javg(runs.filter(x=>x.won),'sec'),hit:javg(runs,'hits')}))
}
`
new Function("window","document","location","navigator","localStorage","sessionStorage","assert",code.slice(0,anchor)+'\nhooks={save(){},sound(){},music(){},mode(){},toast(){},end(){}};\n'+test+'\n})();')({addEventListener:stub},document,{protocol:"test:"},{},storage,storage,assert)
