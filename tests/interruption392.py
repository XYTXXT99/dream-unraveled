"""Fault injection in a disposable touch browser against a loopback copy."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
import mobile36

mobile36.PROBE += r"""
window.breakQA={
 start(daily=false) {
  const day=dreamDay();
  newRun(1,0,'D'+day,2,0,daily?day:'');leaveFrame32();
  enter(daily?1:2);if(w.wait38)startBattle38();
  p.inv=90
 },
 info(){
  return {mode,seed:g?.seed,id:g?.runNumber,daily:g?.daily,room:g?.room,
    ordinary:profile.last?.room,challenge:profile.dailyLast?.room,pending:g?.pending,
    stopped:stopped392,hidden:statusEl.hidden,frame:clock}
 },
 interrupt(repeat=false){
  const render=drawUI;
  if(!repeat)lastFix392=-Infinity;
  drawUI=()=>{drawUI=render;throw new Error('Synthetic frame interruption')}
 },
 tapPoint(id){
  const a=targets.find(t=>t.id===id),r=canvas.getBoundingClientRect();
  return [r.x+(a.x+a.width/2)*r.width/720,r.y+(a.y+a.height/2)*r.height/ph39]
 },
 reward(){victory()},
 canvas(){
  const proto=HTMLCanvasElement.prototype,paint=CanvasRenderingContext2D.prototype;
  const get=proto.getContext,read=paint.getImageData;
  const rows=[];
  for(const type of ['pixels','sprite','tile','glow']){
   newRun(2,0,type.toUpperCase(),2);leaveFrame32();enter(1);
   if(w.wait38)startBattle38();drawUI(.016);enter(2);
   if(w.wait38)startBattle38();cache.clear();
   let armed=true;
   try{
    paint.getImageData=function(...args){
     if(type==='pixels'&&armed){armed=false;throw new DOMException('No pixel access','SecurityError')}
     return read.apply(this,args)
    };
    proto.getContext=function(...args){
     if(armed&&(type==='sprite'&&args[1]?.willReadFrequently!=null||
         type==='glow'&&this.width===128||type==='tile'&&this.width===640)){
      armed=false;return null
     }
     return get.apply(this,args)
    };
    drawUI(.016);
    if(armed||mode!=='play'||g.room!==2||!statusEl.hidden)throw Error(type);
    rows.push(type)
   }finally{paint.getImageData=read;proto.getContext=get}
  }
  return rows
 }
};
"""

def check(browser, url):
    p=browser.new_page(viewport={'width':390,'height':844},has_touch=True,
                       is_mobile=True,service_workers='block')
    p.set_default_timeout(10000)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.goto(url)
    p.locator('#tryGame').tap()
    def info():
        return p.evaluate('breakQA.info()')
    def wait(mode):
        p.wait_for_function('m=>phoneQA.state().loaded&&phoneQA.state().mode===m&&phoneQA.state().ids.length>0',arg=mode)
    def tap(key):
        p.wait_for_function('key=>phoneQA.state().ids.includes(key)',arg=key)
        p.touchscreen.tap(*p.evaluate('key=>breakQA.tapPoint(key)',key))
    def fault(expected):
        before=info()
        p.evaluate('breakQA.interrupt()')
        if expected==before['mode']:
            p.wait_for_function("t=>breakQA.info().frame>t+.13",arg=before['frame'])
        wait(expected)
        after=info()
        for key in ['seed','id','daily','room','ordinary','challenge','pending']:
            assert before[key]==after[key],(key,before,after)
        assert after['hidden'] and not after['stopped']
    wait('title')
    assert p.evaluate('breakQA.canvas()')==['pixels','sprite','tile','glow']
    p.evaluate('breakQA.start()')
    wait('play')
    fault('pause')
    p.evaluate('breakQA.interrupt(true)')
    p.get_by_role('button',name='恢复这一局').tap()
    wait('pause')
    tap('resume')
    wait('play')
    assert info()['room']==2
    p.evaluate('breakQA.start(true)')
    wait('play')
    fault('pause')
    assert info()['ordinary']==2 and info()['challenge']==1
    tap('resume')
    wait('play')
    p.evaluate('breakQA.reward()')
    wait('loot')
    fault('loot')
    assert not errors,errors
    print('PASS: four canvas failures, resume after repeated faults, same-seed normal and daily runs and unclaimed loot')
    p.close()

if __name__=='__main__':
    with mobile36.serve(Path(__file__).resolve().parent.parent) as url, sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'),args=['--no-sandbox','--disable-gpu'])
        try:
            check(browser,url)
        finally:
            browser.close()
