import {chromium} from 'playwright-core';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {Race,WIDTH} from './src/race.js';
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
const page=await browser.newPage({viewport:{width:640,height:390},hasTouch:true});
const errors=[];
page.on('pageerror',error=>errors.push(error.message));
page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,300));});
try{
  // Keep the browser's animation clock deterministic for score and replay checks.
  await page.addInitScript(()=>{
    let callback;
    const raf=window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame=fn=>{
      if(!callback||fn===callback){callback=fn;return 1;}
      return raf(fn);
    };
    // In fast tests, submit GPU draw calls only for the last frame of a batch.
    // Scene updates, input, collision and scoring still run on every frame.
    if(!location.hash)for(const method of ['drawArrays','drawElements']){
      const proto=WebGL2RenderingContext.prototype, original=proto[method];
      proto[method]=function(...args){if(!window.skipDraw)original.apply(this,args);};
    }
    let now;
    window.framesForTest=(n,step=100)=>{
      if(!now)now=performance.now()+100;
      for(let i=0;i<n;i++){now+=step;const fn=callback;fn(now);}
    };
  });
  await page.goto(pathToFileURL('鹈鹕飞骑.html').href+(process.argv.includes('--full')?'#full':''));
  await page.waitForTimeout(700);
  const click=id=>page.evaluate(s=>document.getElementById(s).click(),id);
  const step=n=>page.evaluate(n=>{
    window.skipDraw=true;window.framesForTest(n-1);
    window.skipDraw=false;window.framesForTest(1);
  },n);
  const value=id=>page.evaluate(id=>document.getElementById(id).textContent,id);
  const mode=()=>page.evaluate(()=>document.body.dataset.mode);
  await click('help');assert.equal(await mode(),'help');await click('primary');
  await click('sound');await click('start');await step(19);
  await page.keyboard.press('p');assert.equal(await mode(),'pause');
  const m=await value('metres');await step(3);assert.equal(await value('metres'),m);
  await page.keyboard.press('p');assert.equal(await mode(),'play');
  await page.dispatchEvent('#left','pointerdown',{pointerId:10});
  await step(5);await page.dispatchEvent('#jump','pointerdown',{pointerId:11});
  await step(4);await page.screenshot({path:'jump.jpg',quality:95});
  await click('pause');await click('restart');
  for(let i=0;i<25&&await mode()==='play';i++)await step(15);
  assert.equal(await mode(),'result');assert.equal(await value('caption'),'骑行结束');
  console.log('Pause/resume, touch, game over OK');
  await click('primary');assert.equal(await mode(),'play');
  const rows=new Race().items.filter(o=>o.type==='fish'&&o.x%35===34);
  for(let i=0;i<75;i++){
    const state=await page.evaluate(rows=>{
      function key(code){window.dispatchEvent(new KeyboardEvent('keydown',{code}));}
      for(let k=0;k<10;k++){
        const x=parseInt(document.getElementById('metres').textContent);
        const row=rows.find(r=>r.x+10>=x);
        if(row&&row.x-x<=19&&row.x!==window.lastRow){
          let next=Math.round(row.z/2.92), lane=window.lane||0;
          for(let n=0;n<Math.abs(next-lane);n++)key(next>lane?'ArrowRight':'ArrowLeft');
          window.lane=next;window.lastRow=row.x;
        }
        if(row?.air&&row.x-x<=9&&window.jumpAt!==row.x){
          key('Space');window.jumpAt=row.x;
        }
        window.skipDraw=k!==9&&x<1199;
        window.framesForTest(1);
      }
      return document.body.dataset.mode;
    },rows);
    if(i%5===0)console.log(await value('metres'));
    if(i===9)await page.screenshot({path:'action.jpg',quality:96});
    if(i===67)await page.screenshot({path:'finish.jpg',quality:96});
    if(state==='result')break;
  }
  await page.screenshot({path:'result.jpg',quality:96});
  assert.equal(await value('caption'),'顺利抵达！');
  const best=Number(await value('record'));assert(best>2500);
  await click('home');await page.reload();await page.waitForTimeout(500);
  assert.equal(Number(await value('record')),best);
  console.log('Finish and persistent record OK',best);assert.deepEqual(errors,[]);
}finally{console.log(errors);await browser.close();}
