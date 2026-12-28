// Node 22+. Run node tests/skills111.cjs [path/to/index.html].
// Local deterministic fixtures isolate techniques from items, terrain and input lag.
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const src=fs.readFileSync(process.argv[2]||path.join(__dirname,'..','index.html'),'utf8')
 .split('<script>')[1].split('</script>')[0];
const stop=src.lastIndexOf('loginScreen()');
assert(stop>0);
const stub=()=>{},dom={},element=id=>dom[id]??={value:'',style:{},getContext:()=>({}),
 querySelector:element,focus:stub,remove:stub,addEventListener:stub,setAttribute:stub};
const doc={querySelector:element,getElementById:element,addEventListener:stub,body:{classList:{remove:stub}}};
const storage={getItem:()=>null,removeItem:stub,setItem:stub};

function skillCases(){
 hooks={music(){},mode(){},sound(){},toast(){},save(){},end(){}};
 const dt=1/60,close=(a,b)=>assert(Math.abs(a-b)<1e-7,a+' vs '+b);
 function fresh(art,floor=0){
  profile=profile0();config=profile.settings;config.auto=false;
  newRun(1,1,'SKILL111',0);
  for(let i=0;i<floor;i++)descend();
  leaveFrame32();enter(1);
  Object.assign(w,{intro:0,foes:[],blocks:[],mission:null,pool:null,moveLock:0});
  Object.assign(p,{x:X,y:Y,aim:0,inv:0});
  if(art!=null)g.art111=art;
  assert(w.attacking&&!w.wait38&&!w.way37)
 }
 function dummy(dx,dy,kind='normal'){
  const t=makeEnemy(kind,0,{x:X+dx,y:Y+dy});
  t.hp=t.max=10000;t.frozen=30;
  return t
 }
 function hostile(dx=4,dy=0){
  w.bad.push({x:p.x+dx,y:p.y+dy,a:0,v:0,r:7,type:'dot',age:0,life:3,bounce:0,source:'fixture'})
 }
 function move(n,x=0,y=0){
  for(let i=0;i<n;i++)tick(dt,{...idleInput(),x,y})
 }
 // The first pick grants exactly the illustrated technique. Future drops
 // and an exchange of the first three cards cannot change that choice.
 for(let i=0;i<3;i++){
  fresh();victory();assert.equal(mode,'loot');
  const order=()=>panel.offers.map((_,j)=>slot111(panel,j)),initial=order();
  assert.deepEqual([...initial].sort(),[0,1,2]);
  shuffleRelics();assert.deepEqual(order(),initial);
  const id=panel.offers[i];chooseRelic(id);
  assert(has(id));assert.equal(g.art111,initial[i]);
  if(mode==='active')activateItem(panel.offers[0]);
  reward('test');chooseRelic(panel.offers[(i+1)%3]);assert.equal(g.art111,initial[i])
 }
 for(const f of [0,2,4]){
  // A crossing is counted once even if the target lies in the dash path
  // for several ticks. The outer target needs the wider second grade.
  fresh(0,f);
  const near=dummy(50,45),edge=dummy(65,110),far=dummy(70,-170);
  dash(0);move(14);
  assert.equal(p.dash,0);assert(near.hp<near.max);
  assert.equal(edge.hp<edge.max,f>=2);assert.equal(far.hp,far.max);
  assert.equal(near.y>Y+45,f>=4);
  const once=g.damage.tech;assert(once>0);
  move(6);assert.equal(g.damage.tech,once);
  // Actual movement charges one swallow. Standing still, firing twice and
  // simulated large coordinate changes do not produce a second free shot.
  fresh(1,f);dummy(-155,0,'boss');move(12);assert(!w.run111);
  moving111(p.x+900,p.y);assert(w.run111<.1);
  for(const [x,y] of [[1,0],[0,1],[-1,0],[0,-1]])move(33,x,y);
  assert.equal(w.run111,1);attack();attack();
  const birds=w.shots.filter(s=>s.src==='tech');
  assert.equal(birds.length,1);assert.equal(birds[0].pierce,f/2);
  assert(birds[0].seek>0);assert.equal(w.run111,0);
  // A delayed pellet, a returning projectile or an echo must not count
  // as a newer volley just because another attack has already started.
  fresh(2,f);
  const t=dummy(140,0,'boss'),side=dummy(140,148),away=dummy(-260,0);
  const hit=(idx,src='shot',main=true,enemy=t)=>{
   const s=fire(p,0,0,1,{idx,main,src,style:'feather'});
   impact(s,enemy)
  };
  w.shotCount=3;hit(3);const one=w.lit111;
  assert(one>0&&one<1);
  w.shotCount=6;hit(3);hit(2);hit(4,'echo');hit(5,'shot',false);
  close(w.lit111,one);
  hit(4);close(w.lit111,2*one);
  hit(5,'shot',true,away);close(w.lit111,one);
  hit(6);close(w.lit111,one);
  w.t+=2.5;hit(7);close(w.lit111,one);
  for(let k=8;k<=20&&!g.damage.tech;k++)hit(k);
  assert(g.damage.tech>0);assert.equal(w.lit111,0);
  assert.equal(side.hp<side.max,f>=2);assert.equal(t.slow>0,f>=4);
  const blast=g.damage.tech;
  for(let k=21;k<35;k++)hit(k);
  close(g.damage.tech,blast);
  // A real hammer volley has a different damage source, but is a primary hit.
  fresh(2,f);g.weapon=2;dummy(115,0,'boss');
  attack();assert(w.lit111>0);
  for(let j=0;j<8&&!g.damage.tech;j++){w.t+=weapons[2].gap;attack()}
  assert(g.damage.blade>0&&g.damage.tech>0)
 }
 // One response per dodge, including a simultaneous pair of threats.
 // Counter shots cannot chain item-triggered split shots or light a lamp.
 for(const art of [undefined,0,1,2]){
  fresh(art);const t=dummy(220,0,'boss');
  give('cut',true);dash(0);hostile();hostile();badStep(dt,false);
  assert.equal(g.saves111,1);assert.equal(p.hp,p.max);
  assert.equal(w.shots.length,1);assert.equal(w.shots[0].src,'counter');
  if(art===1)assert.equal(w.run111,1);
  for(let i=0;i<24;i++)shotStep(dt,false);
  assert(t.hp<t.max&&g.damage.counter>0);assert(!w.lit111);
  assert.equal(w.shots.length,0);
  p.dashCD=0;p.dash=0;dash(0);hostile();badStep(dt,false);
  assert.equal(g.saves111,2)
 }
 fresh(1);dummy(100,20);hostile();badStep(dt,false);
 assert.equal(p.hp,p.max-1);assert(!g.saves111);
 fresh(0);dummy(200,0);dash(0);hostile(90);badStep(dt,false);
 assert(!g.saves111);p.dash=.01;hostile();badStep(dt,false);
 assert(!g.saves111&&p.hp===p.max);
 fresh(2);const charger=dummy(25,0);charger.age=1;charger.charge=.25;
 charger.vx=-220;charger.vy=0;dash(0);moveEnemy(charger,dt);
 assert.equal(g.saves111,1);assert.equal(p.hp,p.max);
 console.log('PASS: first reward, all three technique grades, delayed pellets, hammer, dash and counter isolation')
}
new Function('window','document','location','navigator','localStorage','sessionStorage','assert',
 src.slice(0,stop)+'\n('+skillCases.toString()+')();\n})();')({addEventListener:stub},doc,{protocol:'test:'},{},storage,storage,assert);
