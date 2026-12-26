import { Race, LENGTH, WIDTH } from './src/race.js';
import assert from 'node:assert/strict';
import {test} from 'node:test';

test('每局重置，换道和连续输入均不越界',()=>{
  const r=new Race();
  r.move(-1);r.move(-1);r.tick(.55);
  assert.equal(r.lane,-1);assert(Math.abs(r.z+WIDTH)<.02);
  r.move(1);r.move(1);r.move(1);r.tick(.91);
  assert.equal(r.lane,1);assert(Math.abs(r.z-WIDTH)<.02);
  r.reset();assert.equal(r.lane,0);assert.equal(r.score,0);assert.equal(r.lives,3);
});

test('起跳后落回地面，空中不能无限连跳',()=>{
  let jumps=0;
  const r=new Race(k=>{if(k==='jump')jumps++});
  r.jump();r.tick(.4);assert(r.y>2);
  r.jump();r.tick(.66);assert.equal(jumps,1);assert.equal(r.y,0);
});

test('不操作会掉血并结束，结算后分数保持不变',()=>{
  const r=new Race();r.tick(130);
  assert(r.done&&r.lives===0&&r.distance<LENGTH&&r.fish>0);
  const score=r.score;
  r.tick(2);assert.equal(r.score,score);
});

test('加速保护、受伤无敌、计分',()=>{
  const r=new Race();
  r.items=[{type:'boost',x:2,z:0},{type:'crab',x:13,z:0},{type:'barrier',x:26,z:0}];
  r.tick(1.4);assert.equal(r.lives,3);assert(r.boost>0);assert(r.items.every(o=>o.taken));
  r.reset();r.items.shift();r.tick(2.6);assert.equal(r.lives,2);
  assert.equal(r.score,Math.floor(r.distance));
});

for(const dt of [.016,.09])test('跟随鱼群完成全程 '+dt+' s/帧',()=>{
  const r=new Race();
  const rows=r.items.filter(o=>o.type==='fish'&&o.x%35===34);
  assert.equal(rows.length,33);
  let next=0, jumped=-1;
  while(!r.done&&r.time<120){
    const target=rows[next];
    if(target){
      if(target.x-r.distance<18) r.move(Math.sign(target.z/WIDTH-r.lane));
      if(target.air&&target.x-r.distance<r.speed*.45+1&&jumped!==next){
        r.jump();jumped=next;
      }
      if(target.x-r.distance<-9)next++;
    }
    r.tick(dt);
  }
  console.log({distance:r.distance,time:r.time,lives:r.lives,fish:r.fish,score:r.score});
  assert.equal(r.distance,LENGTH);assert.equal(r.lives,3);
  assert(r.fish>=150);assert.equal(r.score,1200+r.fish*10+300);
});
