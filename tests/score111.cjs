// Node 22+. Run node tests/score111.cjs [path/to/index.html].
// Local deterministic fixtures exercise all six chapter hazards, then verify save migration.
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

function scoreCases(){
 hooks={music(){},mode(){},sound(){},toast(){},save(){},end(){}};
 let cases=0;
 for(let d=0;d<3;d++)for(let f=0;f<6;f++)for(let b=0;b<4;b++){
  for(const action of ['wait','step','dash']){
   profile=profile0();config=profile.settings;config.auto=false;
   newRun(1,d,'SIGNAL'+f+b);for(let i=0;i<f;i++)descend();
   g.boss=b;
   enter(g.map.find(r=>r.kind==='boss').id);
   const t=w.foes[0];
   w.intro=0;p.inv=p.shield=0;g.shell=false;
   t.attack=2;t.hp=t.max*.54;
   bigCast(t);
   assert.equal(t.cast,'score111');
   assert(t.warn>=1.29);
   const before=p.hp,marks=t.marks111,orig=JSON.stringify(marks);
   assert.equal(marks.length,[1,3,5,7,3,2][f]);
   const marked=q=>marks.some(s=>inside111(s,q));
   assert(marked(p));
   // There must be somewhere safe within a short walk even without a dash.
   const safe=[];
   for(let a=0;a<TAU;a+=PI/28)for(let z=68;z<=148;z+=20){
    const q={...polar(p,a,z),r:p.r};
    if(q.x>L+p.r&&q.x<R-p.r&&q.y>T+p.r&&q.y<B-p.r&&!marked(q)
       &&dist(q,t)>p.r+t.r&&!w.blocks.some(k=>dreamHits(k,q.x,q.y,q.r)))safe.push(q)
   }
   assert(safe.length,'no exit within 148 px on floor '+f);
   if(action==='step')Object.assign(p,safe[0]);
   if(action==='dash')dash(0);
   assert.equal(JSON.stringify(marks),orig);
   t.warn=0;castSpell(t);
   assert.equal(t.marks111,null);assert.equal(w.lastMarks111,marks);
   assert.equal(p.hp,before-Number(action==='wait'));
   assert.equal(g.saves111||0,Number(action==='dash'));
   if(action!=='wait')assert(t.tired>=.8);
   if(action==='dash')assert.equal(parry111(),false);
   bigCast(t);assert.notEqual(t.cast,'score111');
   cases++
  }
 }
 for(let i=0;i<3;i++){
  profile=profile0();config=profile.settings;
  newRun(1,1,'KEEP111');enter(1);w.foes=[];victory();
  const choice=slot111(panel,i);chooseRelic(panel.offers[i]);
  if(mode==='active')activateItem(panel.offers[0]);
  g.saves111=4;checkpoint();const copy=clone(profile);
  verified(copy);g.art111=null;continueRun();
  assert.equal(g.art111,choice);assert.equal(g.saves111,4);
  const bad=clone(copy);bad.last.art111=5;assert.throws(()=>verified(bad),/technique/);
  const old=clone(copy);delete old.last.art111;delete old.last.saves111;verified(old)
 }
 console.log(cases,'boss hazards passed with wait / step / dash, all techniques survive reload, invalid and old saves handled')
}
new Function('window','document','location','navigator','localStorage','sessionStorage','assert',
 src.slice(0,stop)+'\n('+scoreCases.toString()+')();\n})();')({addEventListener:stub},doc,{protocol:'test:'},{},storage,storage,assert);
