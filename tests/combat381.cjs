// Node 22+. Run node tests/combat381.cjs from a checkout.
// Add BOSSES=1 for all 24 boss variants with 12 rules plus no rule.
// Use the bundled game with isolated in-memory battles and no account or network.
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const file=process.argv[2]||path.join(__dirname,'..','index.html');
const src=fs.readFileSync(file,'utf8').split('<script>')[1].split('</script>')[0];
const stop=src.lastIndexOf('loginScreen()');
assert(stop>0);
const stub=()=>{},dom={},element=id=>dom[id]??={value:'',style:{},getContext:()=>({}),
  querySelector:element,focus:stub,remove:stub,addEventListener:stub,setAttribute:stub};
const doc={querySelector:element,getElementById:element,addEventListener:stub,body:{classList:{remove:stub}}};
const storage={getItem:()=>null,removeItem:stub,setItem:stub};
function battleCases(){
 hooks={music(){},mode(){},sound(){},toast(){},save(){},end(){}};
 function fresh(kind='normal'){
  profile=profile0();config=profile.settings;
  newRun(1,1,'ROLL381');enter(1);
  w.intro=0;w.foes=[];w.blocks=[];w.mission=null;w.pool=null;p.inv=0;
  return makeEnemy(kind,3,{x:X-180,y:Y})
 }
 const eq=(a,b)=>assert(Math.abs(a-b)<1e-7,a+' vs '+b);
 const frame=1/60;
 const step=(frames,paused=false)=>{
  for(let i=0;i<frames;i++){enemyStep(frame,paused);stepZones(frame)}
 };
 // Interrupt, freeze and resume both windups. An already-cast strike still lands.
 for(let k of ['leap','strike']){
  let t=fresh(),hp=p.hp;
  warning(t,k,.79);t.frozen=3;step(61);
  assert.equal(p.hp,hp);assert.equal(t.attack,0);assert.equal(w.zones.length,1);
  t.frozen=0;step(60,true);
  assert.equal(p.hp,hp);assert.equal(t.attack,0);
  step(60);assert.equal(t.attack,1);assert.equal(p.hp,hp-1);
  for(let cancel of ['stun','kill']){
   t=fresh();makeEnemy('normal',1,{x:X+300,y:Y}).cool=30;
   warning(t,k,.79);
   if(cancel==='kill')hurt(t,999);
   else{t.warn=0;t.cast='';t.cool=20}
   step(61);
   assert.equal(p.hp,p.max);assert.equal(w.zones.length,0)
  }
 }
 for(let kind of ['normal','boss'])for(let move of ['charge','whale','train']){
  let t=fresh(kind);t.x=300;t.y=200;t.aim=0;t.cast=move;
  const preview=rushLength36(t);castSpell(t);
  let i=0;while(t.charge>0&&i++<120)moveEnemy(t,frame);
  eq(t.x-300,preview);assert.equal(t.charge,0)
 }
 // Empty playback is not a free active-item trigger.
 let t=fresh();g.active=1;give('note2_4',true);w.t=20;
 w.history=[{x:p.x,y:p.y,a:0,at:16.99,index:1}];
 useActive();assert.equal(t.hp,t.max);assert.equal(g.uses,0);assert.equal(profile.stats.uses,0);
 w.history.push({x:p.x,y:p.y,a:0,at:19,index:2});useActive();
 assert.equal(g.uses,1);assert(t.hp<t.max);assert.equal(w.queue.length,1);assert.equal(w.queue[0].index,2);
 for(let id of [7,8,9,27,31]){
  fresh();w.foes=[];w.nextSpawn=w.t+1;g.active=id;useActive();
  assert.equal(g.cd,0);assert.equal(g.uses,0);assert.equal(profile.stats.uses,0)
 }
 t=fresh();g.active=7;t.guard=1;useActive();assert.equal(t.hp,0);
 t=fresh('boss');g.active=7;useActive();assert(t.hp>0&&t.hp<t.max);
 for(let id of [10,15,33]){
  fresh();g.active=id;p.inv=9;useActive();eq(p.inv,9)
 }
 t=fresh();g.active=8;useActive();give('frost',true);t.cold=4;
 effects({style:'ice',dam:12,src:'shot'},t,false);
 eq(t.frozen,3);eq(t.slow,4);field(t,60,2,'ink');stepZones(frame);eq(t.slow,4);
 for(let gun of [14,20])for(let twins of [true,false]){
  t=fresh();g.weapon=gun;if(twins)give('twins',true);
  p.aim=dir(p,t);volley(p,p.aim);
  assert.equal(w.shots.length,weapons[gun].count*(twins?2:1));
  for(let i=0;i<36;i++)shotStep(frame,false);
  assert(t.hp<t.max,'ring missed stationary target')
 }
 for(let n of [4,6,7,10,12,24]){
  t=fresh();g.rule=2;wheel(t,n);assert.equal(w.bad.length,n+1);
  assert.equal(new Set(w.bad.map(b=>Math.round(b.x*1e3)+','+Math.round(b.y*1e3))).size,n+1)
 }
 for(let hero of [0,10])for(let rule of [-1,0,5,6]){
  t=fresh();g.hero=hero;g.rule=rule;rowAttack(t,false);
  for(let b of w.bad){
   eq(b.v,148*difficulty[g.diff][4]*(hero===10?.8:1)*(rule===5?1.25:1));
   assert.equal(b.bounce,rule===0?1:0)
  }
  if(rule===6){fan(t,0,1,148,.1);eq(w.bad.at(-1).v,148*.83*(hero===10?.8:1))}
 }
 // A projectile entering the hurtbox or a reflecting bubble is handled on
 // the frame it arrives, not on a stale position a frame later.
 for(let shield of [0,1]){
  t=fresh();p.bubble=shield;
  w.bad.push({x:X-(shield?93:18),y:Y,a:0,v:220,r:7,type:'dot',age:0,life:3,bounce:0,source:'test'});
  badStep(frame,false);
  assert.equal(w.bad.length,0);assert.equal(p.hp,p.max-(shield?0:1));
  assert.equal(profile.stats.reflections,shield)
 }
 t=fresh('boss');t.x=X-120;g.weapon=2;p.aim=dir(p,t);g.active=23;
 give('down',true);give('ribbon',true);useActive();attack();
 eq(t.max-t.hp,basePower()*weapons[2].dam/12*2*1.65);
 assert.equal(w.shots.length,1);eq(wrap(w.shots[0].angle-p.aim-Math.PI),0);
 // Exercise the release code for every active and weapon. No panel input is simulated.
 for(let id=0;id<actives.length;id++){
  fresh('boss');p.hp--;g.active=id;
  if(id===1)attack();
  useActive();assert.equal(g.uses,1,'active '+id);
  for(let i=0;i<21;i++)tick(frame,idleInput());
  assert(Number.isFinite(g.cd+p.hp+p.x+p.y))
 }
 for(let gun=0;gun<weapons.length;gun++){
  t=fresh('boss');g.weapon=gun;give('twins',true);give('cut',true);p.aim=dir(p,t);attack();
  for(let i=0;i<36;i++)tick(frame,idleInput());
  for(let s of w.shots)assert(Number.isFinite(s.angle+s.x+s.y+s.dam))
 }
 // This optional scenario controls boss health to visit all three phases.
 // The avatar is kept alive so every cast can be inspected through the end.
 if(process.env.BOSSES==='1'){
  let total=0;
  for(let f=0;f<6;f++)for(let boss=0;boss<4;boss++)for(let rule=-1;rule<12;rule++){
   profile=profile0();config=profile.settings;newRun(0,1,'BOSS381'+boss);
   for(let i=0;i<f;i++)descend();
   g.rule=rule;g.boss=boss;
   enter(g.map.find(r=>r.kind==='boss').id);
   let t=w.foes[0];config.auto=false;p.inv=500;w.intro=0;
   for(let step=0;step<60*29;step++){
    if(step===60*10)t.hp=t.max*.5;if(step===60*20)t.hp=t.max*.2;
    tick(1/60,{...idleInput(),x:Math.sin(step/57),y:Math.cos(step/57)});
    if(!(step%17)){
     for(let q of [...w.foes,...w.bad,...w.zones])assert(Number.isFinite(q.x+q.y+q.r));
     for(let q of w.bad)assert(Number.isFinite(q.v+q.a+q.life));
    }
   }
   assert(t.attack>=5,'No attacks '+f+' '+boss+' '+rule);
   hurt(t,1e9);
   for(let i=0;i<80&&w.attacking;i++)tick(1/60,idleInput());
   assert(!w.attacking);assert(['keepsake','endChoice'].includes(mode));
   total++;
  }
  console.log(total,'boss/rule combinations over 29s each, all advanced and settled')
 }
 console.log('Battle regression passed. Windups, rush distance, skills, timers and projectiles.',
  {actives:actives.length,weapons:weapons.length})
}
new Function('window','document','location','navigator','localStorage','sessionStorage','assert',
 src.slice(0,stop)+'\n('+battleCases.toString()+')();\n})();')({addEventListener:stub},doc,{protocol:'test:'},{},storage,storage,assert);
