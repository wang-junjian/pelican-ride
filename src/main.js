import {createView} from './view.js';
import {Race,LENGTH,BOOST_TIME} from './race.js';

const $=id=>document.getElementById(id);
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
function read(key){try{return localStorage.getItem('pelican.'+key)}catch{return null}}
function save(key,value){try{localStorage.setItem('pelican.'+key,value)}catch{}}
let best=Number(read('best'))||0, sound=read('sound')!=='off';
$('record').textContent=best;
const effects={};
for(let [name,data] of Object.entries(__AUDIO__)){
  effects[name]=Array.from({length:name==='coin'?4:1},()=>{
    const audio=new Audio('data:audio/wav;base64,'+data);audio.preload='auto';
    audio.volume=name==='coin'?.49:.72;return audio;
  });
}
function play(name){
  if(!sound||!effects[name])return;
  const list=effects[name],audio=list.find(a=>a.paused)||list[0];
  audio.currentTime=0;audio.play().catch(()=>{});
}
function icon(id,name){$(id).querySelector('use').setAttribute('href','#i-'+name)}
icon('sound',sound?'audio':'muted');
$('sound').onclick=()=>{
  sound=!sound;save('sound',sound?'on':'off');
  icon('sound',sound?'audio':'muted');play('coin');
};
if(!document.fullscreenEnabled)$('full').hidden=true;
$('full').onclick=async()=>{
  try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}
  catch{$('full').hidden=true;}
};
document.addEventListener('fullscreenchange',()=>{
  icon('full',document.fullscreenElement?'exit':'expand');
  $('full').setAttribute('aria-label',document.fullscreenElement?'退出全屏':'全屏');
});

let mode='menu',t=0,progress=0,travel=0,startTime=0,noticeTime=0,popupTime=0,freeze=0;
const race=new Race(onEvent);
let view;
function message(txt,seconds=1.1){noticeTime=seconds;$('notice').textContent=txt;}
function onEvent(kind,o){
  switch(kind){
    case 'fish':
      play('coin');
      view.burst(race.z,1.36+o.air,0xffca05,8);
      $('collect').textContent='+10';popupTime=.44;
      break;
    case 'jump':play('jump');break;
    case 'boost':play('jump');view.burst(race.z,.45,0x16fff3,18,true);break;
    case 'smash':play('bump');view.burst(o.z,.7,0xff784c,16,true);break;
    case 'hit':
      play('bump');view.burst(o.z,.76,0xff643c,18,true);message(race.lives?'小心障碍！':'',.82);break;
  }
}
function hud(dt){
  $('score').textContent=race.score;
  $('fish').textContent=race.fish;
  $('metres').textContent=Math.floor(race.distance)+' / '+LENGTH+' m';
  $('fill').style.transform='scaleX('+race.distance/LENGTH+')';
  [...$('hearts').children].forEach((h,i)=>h.classList.toggle('lost',i>=race.lives));
  $('flash').style.opacity=race.hit/.55;
  $('wind').style.opacity=race.boost>0?.86+.14*Math.sin(t*25):0;
  $('boost').style.display=race.boost>0?'block':'none';
  $('turbo').style.transform='scaleX('+race.boost/BOOST_TIME+')';
  popupTime=Math.max(0,popupTime-dt); noticeTime=Math.max(0,noticeTime-dt);
  $('collect').style.opacity=clamp(popupTime*5,0,1);
  $('collect').style.transform='translate(-50%,'+Math.round(-54+popupTime*121)+'px)';
  $('notice').style.opacity=clamp(noticeTime*4,0,1);
}
function setMode(next){
  mode=next;document.body.dataset.mode=mode;
  $('overlay').hidden=!['help','pause','result'].includes(mode);
  if(document.activeElement instanceof HTMLButtonElement)document.activeElement.blur();
}
function home(){
  race.reset();view.reset();progress=0;travel=0;popupTime=noticeTime=0;
  hud(0);setMode('menu');
}
function start(){
  const replay=mode!=='menu';
  race.reset();view.reset();popupTime=noticeTime=0;freeze=0;
  startTime=replay?.98:0;progress=replay?1:0;
  if(replay)travel=0;
  setMode('play');hud(0);play('coin');
  if(replay)message('出发！',.85);
}
function dialog(kind,title,body,label){
  setMode(kind);
  $('caption').textContent=title;$('info').innerHTML=body;
  $('primary').textContent=label;
  $('restart').hidden=kind!=='pause';
  $('home').hidden=kind==='help';
}
function help(){
  dialog('help','骑行指南',
   '<p>沿海岸骑行 <strong>1,200 米</strong>，抵达灯塔终点</p>'+
   '<div class="instructions"><b>换道</b>← → 或 A / D，手机左右滑动</div>'+
   '<div class="instructions"><b>跳跃</b>空格或 ↑，手机向上滑动</div>'+
   '<div class="instructions"><b>得分</b>每米 1 分，每条金鱼 10 分。到达终点时，每颗心再加 100 分。</div>'+
   '<div class="instructions"><b>避让</b>撞到螃蟹或路障会失去一颗心。蓝色箭头能加速并撞开障碍。</div>',
   '知道了');
}
function pause(){
  if(mode==='play'&&!race.done)dialog('pause','骑行暂停',summary(),'继续骑行');
}
function resume(){if(mode==='pause')setMode('play');}
function summary(){
  return '<div class="results">'+[['里程',Math.floor(race.distance)+' m'],['金鱼',race.fish],['得分',race.score]]
    .map(([k,v])=>'<div><span>'+k+'</span><b>'+v+'</b></div>').join('')+'</div>';
}
function finish(){
  const win=race.distance>=LENGTH,newBest=race.score>best;
  if(newBest){best=race.score;save('best',best);$('record').textContent=best;}
  if(win)play('coin');
  $('flash').style.opacity=0;$('wind').style.opacity=0;
  dialog('result',win?'顺利抵达！':'骑行结束',
    '<p>'+(newBest?'<strong>刷新最高分！</strong>':'最高分　'+best)+'</p>'+summary()+
    (win?'<p>用时 '+race.time.toFixed(1)+' 秒　爱心奖励 +'+race.lives*100+'</p>':'<p>距离终点还有 '+Math.ceil(LENGTH-race.distance)+' 米</p>'),'再骑一次');
}
function primary(){
  if(mode==='help')setMode('menu');
  else if(mode==='pause')resume();
  else if(mode==='result')start();
}
$('primary').onclick=primary;
$('start').onclick=start;$('help').onclick=help;$('pause').onclick=pause;
$('restart').onclick=start;$('home').onclick=home;
function input(which){
  if(mode!=='play'||race.done)return;
  if(which==='left')race.move(-1);
  if(which==='right')race.move(1);
  if(which==='jump')race.jump();
}
const bindings={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowUp:'jump',KeyW:'jump',Space:'jump'};
addEventListener('keydown',ev=>{
  if(ev.metaKey||ev.ctrlKey||ev.altKey||ev.repeat)return;
  let key=ev.code;
  if(key==='Tab'&&!$('overlay').hidden){
    const focus=[...$('overlay').querySelectorAll('button:not([hidden])')];
    ev.preventDefault();let i=focus.indexOf(document.activeElement);
    focus[(i+(ev.shiftKey?-1:1)+focus.length)%focus.length].focus();return;
  }
  if((key==='Space'||key==='Enter')&&document.activeElement instanceof HTMLButtonElement&&document.activeElement.matches(':focus-visible'))return;
  if(bindings[key]||key==='Enter'||key==='Escape'||key==='KeyP')ev.preventDefault();
  if(key==='Escape'||key==='KeyP'){
    if(mode==='play')pause();else if(mode==='pause')resume();else if(mode==='help')setMode('menu');
    else if(mode==='result')home();
  }else if(mode==='play')input(bindings[key]);
  else if(key==='Space'||key==='Enter'){
    if(mode==='menu')start();else primary();
  }
});
for(let id of ['jump','left','right']){
  $(id).addEventListener('pointerdown',ev=>{ev.preventDefault();input(id);});
}
let swipe;
$('game').addEventListener('pointerdown',ev=>{
  if(mode!=='play')return;
  swipe={id:ev.pointerId,x:ev.clientX,y:ev.clientY};
  $('game').setPointerCapture(ev.pointerId);
});
$('game').addEventListener('pointermove',ev=>{
  if(!swipe||swipe.id!==ev.pointerId)return;
  let x=ev.clientX-swipe.x,y=ev.clientY-swipe.y;
  if(Math.max(Math.abs(x),Math.abs(y))<26)return;
  if(Math.abs(x)>Math.abs(y))input(x<0?'left':'right');else if(y<0)input('jump');
  swipe=null;
});
$('game').addEventListener('pointerup',ev=>{
  if(swipe?.id===ev.pointerId){input('jump');swipe=null;}
});
$('game').addEventListener('pointercancel',()=>swipe=null);
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
window.addEventListener('blur',()=>{if(!document.fullscreenElement)pause();});

let prev=0;
function frame(now){
  const dt=Math.min(.10,Math.max(0,(now-(prev||now))/1000));prev=now;
  if(mode==='play'||mode==='menu'||mode==='help'){
    t+=dt;
    if(mode==='play'){
      if(startTime<.98){
        startTime=Math.min(.98,startTime+dt);
        const u=startTime/.98;progress=u*u*(3-2*u);
        travel+=dt*(1.8+progress*7);
        if(startTime===.98)message('出发！',.82);
      }else if(!race.done){
        const from=race.distance;race.tick(dt);travel+=race.distance-from;
        if(race.done){
          freeze=.34;
          if(race.distance===LENGTH){
            freeze=.68;
            view.burst(race.z-.5,3,0xffc520,20,true);
            view.burst(race.z+.5,3,0x24f0f8,20,true);
          }
        }
      }else if((freeze-=dt)<=0)finish();
      if(mode==='play')hud(dt);
    }else travel+=dt*1.8;
    view.draw({dt,time:t,progress,travel});
  }
  requestAnimationFrame(frame);
}
try{
  view=createView($('game'),race);
  window.addEventListener('resize',()=>{
    if(mode==='pause'||mode==='result')view.draw({dt:0,time:t,progress,travel});
  });
  home();frame(performance.now());
  document.fonts.ready.then(()=>{$('loader').style.opacity=0;$('loader').style.pointerEvents='none';setTimeout(()=>$('loader').hidden=true,360);});
}catch(e){
  $('loader').innerHTML='<div>无法启动 3D 场景<br>请使用支持 WebGL 2 的浏览器并开启硬件加速</div>';
  console.error(e);
}
