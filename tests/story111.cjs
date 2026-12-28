// Node 22+, run node tests/story111.cjs inside a checkout.
// Exercise the real page/choice/award code, simulating travel and victories.
// No rendering, network, persistence, live account or real player state.
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const file=process.argv[2]||path.join(__dirname,'..','index.html');
const source=fs.readFileSync(file,'utf8').split('<script>')[1].split('</script>')[0];
const anchor=source.lastIndexOf('loginScreen()');
assert(anchor>0&&source.includes('function page111('));
const noop=()=>{},elements={};
const el=id=>elements[id]??={value:'',style:{},getContext:()=>({}),querySelector:el,
  focus:noop,remove:noop,addEventListener:noop,setAttribute:noop};
const doc={querySelector:el,getElementById:el,addEventListener:noop,body:{classList:{remove:noop}}};
const storage={getItem:()=>null,removeItem:noop,setItem:noop};
function checks(){
  hooks={save(){},sound(){},music(){},mode(){},toast(){},end(){}};
  const short=(s,n=32)=>{
    assert(typeof s==='string'&&s.length&&s.length<=n&&!s.includes('undefined'),s)
  };
  function boot(seed){
    profile=profile0();config=profile.settings;newRun(0,0,seed);leaveFrame32();
  }
  const pairs=new Map(),examples=new Map(),receipts=new Set(),scenes=new Set();
  for(let n=0;n<500;n++){
    boot('WAKE'+n);
    const s=g.story,k=w.spots34[0].k;
    const line=opening392(),image=lastWhisper36(0);
    short(line);short(image);
    assert.equal(line,s.pages[0]);
    assert.equal(line,firstPage111());
    assert.equal(image,finalImage111(s));
    if(pairs.has(line))assert.equal(image,pairs.get(line));
    pairs.set(line,image);
    examples.set(k,g.seed);
    for(const sign of ['here','open','erase','miss']){
      s.sign=sign;
      const receipt=page111(1);
      short(receipt);receipts.add(receipt);
    }
    if(pairs.size===30)break
  }
  assert.equal(pairs.size,30);assert.equal(new Set(pairs.values()).size,30);
  assert.equal(examples.size,6);assert.equal(receipts.size,12);
  for(const [k,seed] of examples){
    for(let decision=0;decision<2;decision++){
      for(let f=2;f<=4;f++){
        boot(seed);
        for(let n=1;n<f;n++){descend();leaveFrame32()}
        const id=featured392();
        if(id!==g.room)enter(id);
        if(w.attacking){startBattle38();victory()}
        releasePanel();
        const index=w.spots34.findIndex((_,i)=>visible392(c,i));
        assert(index>=0);
        openFind34(index);assert.equal(mode,'find34');
        chooseFind34(decision);
        assert.equal(recentAnswer34().k,k);
        descend();leaveFrame32();
        const line=g.story.pages[f];
        assert.equal(line,crossings111[k][decision][f-2]);
        short(line);scenes.add(line);
        profile=verified(clone(profile));config=profile.settings;continueRun();
        assert.equal(g.story.pages[f],line);
        assert(log392(f).length<=3);
        assert.equal(lastWhisper36(1),sleep111[k])
      }
    }
  }
  assert.equal(scenes.size,36);
  for(let f=0;f<6;f++){
    const lines=new Set();
    for(const perf of ['perfect','low','dash','tool','ordinary']){
      boot('SHORT111');
      for(let n=1;n<=f;n++){descend();leaveFrame32()}
      enter(g.map.find(r=>r.kind==='boss').id);
      w.damageTaken=perf==='perfect'?0:1;
      if(perf==='low')p.hp=1;
      if(perf==='tool')w.lastTool=0;
      if(perf==='dash')w.dashed=1;
      victory();
      const win=g.story.wins[f];
      short(win.line);
      lines.add(win.line);
      const snapshot=clone(g.story);
      profile=verified(clone(profile));config=profile.settings;continueRun();
      assert.deepEqual(g.story.pages,snapshot.pages);
      assert.equal(g.story.wins[f].line,win.line);
      assert(log392(f).length<=3);
      if(f===5){
        const expected=finalImage111(g.story);
        finishRun(true,false,0);
        assert.equal(lastReport.postscript,expected);
        assert.equal(profile.history[0].postscript,expected)
      }
    }
    assert.equal(lines.size,5)
  }
  // A legacy save never gets rewritten as if it had seen a new opening.
  boot('LEGACY111');g.story.pages[0]='旧手记的一页。';checkpoint();continueRun();
  assert.equal(opening392(),'旧手记的一页。');
  assert.equal(finalImage111(g.story),'');
  short(lastWhisper36(0));
  console.log('30 paired openings, 12 receipts, 36 choice callbacks and six chapters × five combat outcomes passed, including reloads and old pages.')
}
const run=new Function('window','document','location','navigator','localStorage','sessionStorage','assert',
  source.slice(0,anchor)+'\n('+checks.toString()+')();\n})();');
run({addEventListener:noop},doc,{protocol:'test:'},{},storage,storage,assert);
