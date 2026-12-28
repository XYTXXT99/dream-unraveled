// Node 22+. Run node tests/focus392.cjs from the checkout.
// Script travel and battle wins. Use the bundled clue controls, save validator
// and ending logic, with no account, network or persistent player data.
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const file=process.argv[2]||path.join(__dirname,'..','index.html');
const source=fs.readFileSync(file,'utf8').split('<script>')[1].split('</script>')[0];
const anchor=source.lastIndexOf('loginScreen()');
assert(anchor>0&&source.includes('featured392('),'Expected the focused story mode');
const stub=()=>{},elements={},gradient=()=>({addColorStop:stub});
const context=()=>new Proxy({measureText:s=>({width:String(s).length*20}),
  createLinearGradient:gradient,createRadialGradient:gradient},{get:(o,k)=>o[k]??stub});
const element=id=>elements[id]??={value:'',style:{},getContext:context,querySelector:element,
  focus:stub,remove:stub,addEventListener:stub,setAttribute:stub};
const doc={querySelector:element,getElementById:element,createElement:element,
  addEventListener:stub,body:{classList:{remove:stub}}};
const storage={getItem:()=>null,removeItem:stub,setItem:stub};

function checks(){
  hooks={...hooks,save(){},sound(){},music(){},toast(){},end(){}};
  const paint=draw=>{targets=[];capture=true;draw();return targets.map(t=>t.id)};
  const tap=id=>{
    const t=targets.find(t=>t.id===id);
    assert(t,g.seed+' / '+g.floor+' / '+mode+' missing '+id);
    runTarget(t)
  };
  const resume=()=>{
    checkpoint();profile=verified(clone(profile));config=profile.settings;
    continueRun();leaveFrame32()
  };
  const objects=new Set(),openers=new Set(),completed=new Set(),runs=24;
  for(let n=0;n<runs;n++){
    profile=profile0();config=profile.settings;
    assert.equal(quiet392(),true);
    newRun(0,n%3,'FOCUS'+n);
    const threads=[],pick=n%2;
    for(let f=0;f<6;f++){
      if(f)descend();
      leaveFrame32();
      // Changing the reading mode must preserve both the original notebook
      // and the already-rolled objects, including on the first school map.
      const old=clone(g);
      openStory32();paint(drawBook32);tap('detail392');
      assert.equal(quiet392(),false);
      assert.deepEqual(log392(f),g.story.book[f]);
      assert.equal(remaining34(c),w.spots34.length);
      paint(drawBook32);tap('detail392');
      assert.equal(quiet392(),true);
      assert.deepEqual(clone(g),old);back();back();
      const lead=featured392(),boss=g.map.find(r=>r.kind==='boss').id;
      assert(g.map[lead]&&lead!==boss);
      // Scan every room, including side rooms, with the boss as the last stop.
      const rooms=g.map.map(r=>r.id).filter(id=>id!==boss).concat(boss);
      for(const id of rooms){
        if(id!==g.room)enter(id);
        if(w.attacking){startBattle38();victory()}
        if(id===boss){
          screen(f===5?'endChoice':'chapter');
          if(f===5){paint(checkScene34);tap('search34')}
          else screen('scene34',{prior:{mode,panel}})
        }else releasePanel();
        const tag=g.seed+' / chapter '+(f+1)+' / room '+id;
        const photo=f===5&&id===boss;
        const visible=w.spots34.map((_,i)=>i).filter(i=>visible392(c,i));
        assert.equal(visible.length,id===lead||photo?1:0,tag);
        assert.equal(remaining34(c),visible.length,tag);
        assert.deepEqual(paint(drawFinds34),visible.map(i=>'find34_'+i),tag);
        if(!visible.length)continue;
        const key='find34_'+visible[0];
        tap(key);assert.equal(mode,'find34',tag);
        if(photo){
          assert.deepEqual(g.story.traces[panel.idx].pair,threads,tag);
          paint(drawFind34);tap('pair'+pick);
          assert.equal(mode,'scene34');back();
          assert.equal(mode,'endChoice');continue
        }
        // Leave an unanswered object behind, reload, and answer it once.
        const before=clone(g.story.traces[panel.idx]);
        assert.equal(before.a,f%3,tag);
        if(!before.a)threads.push(before.k);
        assert.equal(before.k,threads.at(-1),tag);
        objects.add(before.k);back();resume();
        assert.equal(featured392(),lead,tag);
        assert.equal(remaining34(c),1,tag);
        paint(drawFinds34);tap(key);
        assert.deepEqual(g.story.traces[panel.idx],before,tag);
        paint(drawFind34);tap('choice'+((f+n)%2));
        assert.equal(mode,'play',tag);
        assert.equal(remaining34(c),0,tag)
      }
      assert.equal(g.story.traces.filter(z=>z.f===f&&!z.pair).length,1);
      assert(log392(f).length<=3);
      assert(g.map.filter(isOpen38).length<=3);
      if(f===2||f===5)assert(closed34(heard34(threads.at(-1))))
    }
    assert.equal(new Set(threads).size,2);
    openers.add(threads[0]);
    resume();
    const choices=storyChoices();
    for(const ending of [14,15+pick,...threads.map(k=>8+k)])assert(choices.includes(ending),g.seed+' missing '+ending);
    assert(!choices.includes(16-pick));
    const selected=n%3===0?14:15+pick;
    finishRun(true,false,selected);
    assert.equal(lastReport.ending,selected);completed.add(selected)
  }
  // A new ordinary run should avoid repeating recent openers. Daily games,
  // explicit seeds and same-seed retries skip this sampler.
  const recent=[];
  for(let i=0;i<120;i++){
    newRun(0,0);
    assert(!recent.slice(-3).some(r=>r.k===w.spots34[0].k));
    assert.notEqual(g.story.thread,recent.at(-1)?.thread);
    recent.push({k:w.spots34[0].k,thread:g.story.thread});
    finishRun(false)
  }
  assert(openers.size>1&&objects.size>2,'Expected different stories across seeds');
  assert.deepEqual([...completed].sort(),[14,15,16]);
  console.log(runs+' seeds, '+objects.size+' different objects, two continuous stories per run and endings 14–16 passed.')
}
const run=new Function('window','document','location','navigator','localStorage','sessionStorage','assert',
  source.slice(0,anchor)+'\n('+checks.toString()+')();\n})();');
run({addEventListener:stub},doc,{protocol:'test:'},{},storage,storage,assert);
