export const LENGTH = 1200, WIDTH = 2.92, BOOST_TIME = 2.65;
const clamp=(v,min,max)=>Math.min(max,Math.max(min,v));
// The same course on every attempt makes the personal best comparable.
// Each hazard row has a free lane. The path of fish hints at that lane.
function course(){
  const items=[];
  const put=(type,x,lane,air=0)=>items.push({type,x,z:lane*WIDTH,air,taken:false});
  const path=[0,-1,0,1,1,0,-1,-1,0,1,0,-1,0,1,1,0,-1,0,1,0,-1,-1,0,1,0,1,0,-1,0,1,0,-1,0];
  for(let i=0;i<path.length;i++){
    const lane=path[i], center=34+i*35;
    const jump=i===4||i>5&&i%5===2;
    const prev=path[Math.max(i-1,0)];
    for(let n=-2;n<=2;n++){
      if(jump)put('fish',center+n*3.3,lane,Math.max(0,1.99-.41*n*n));
      else put('fish',center+n*4,lane);
    }
    if(i%4===2)put('boost',center+10,lane);
    if(i===0)continue;
    let block=jump?lane:prev===lane?(lane===0?-1:0):prev;
    put(i%3===1&&!jump?'crab':'barrier',center,block);
    if(i>5&&(i%3!==0||jump)){
      const other=[-1,0,1].filter(z=>z!==lane&&z!==block);
      put(i%2===1?'barrier':'crab',center,other[i%other.length]);
    }
  }
  return items.sort((a,b)=>a.x-b.x);
}

export class Race {
  constructor(onEvent=()=>{}) {
    this.event=onEvent;
    this.items=course();
    this.reset();
  }
  reset(){
    this.items.forEach(o=>{o.taken=false;});
    Object.assign(this,{distance:0, speed:12.8, lane:0, z:0, y:0, vz:0, vy:0, fish:0,
      lives:3, time:0, boost:0, invulnerable:0, hit:0, done:false, landing:0,
      first:0,queuedJump:0});
  }
  get score(){return this.fish*10+Math.floor(this.distance)+(this.distance>=LENGTH?this.lives*100:0);}
  move(step){if(!this.done)this.lane=clamp(this.lane+step,-1,1);}
  jump(){if(!this.done)this.queuedJump=.13;}
  tick(dt){
    // Bound integration steps so even a slow frame cannot skip collisions.
    while(dt>1e-7&&!this.done){
      const s=Math.min(dt,1/100);
      this.step(s);dt-=s;
    }
  }
  step(dt){
    this.time+=dt;
    for(const key of ['invulnerable','hit','boost','landing'])this[key]=Math.max(0,this[key]-dt);
    const speed=this.boost>0?22.6:12.8+this.distance*.0045;
    this.speed+=(speed-this.speed)*(1-Math.exp(-(this.speed<9?1.1:3.6)*dt));
    this.distance=Math.min(LENGTH,this.distance+dt*this.speed);
    const dz=this.lane*WIDTH-this.z;
    this.vz+=(clamp(dz*14,-12,12)-this.vz)*(1-Math.exp(-dt*27));
    this.z+=this.vz*dt;
    if(this.queuedJump>0&&this.y<=0){
      this.vy=9.6;this.queuedJump=0;this.event('jump');
    }
    this.queuedJump-=dt;
    this.vy-=dt*21;
    this.y+=this.vy*dt;
    if(this.y<=0){
      if(this.vy<-4)this.landing=.21;
      this.y=0;this.vy=0;
    }
    while(this.items[this.first]?.x<this.distance-7)this.first++;
    for(let k=this.first;k<this.items.length;k++){
      const item=this.items[k],dx=item.x-this.distance, dz=Math.abs(item.z-this.z);
      if(dx>2.6)break;
      if(item.taken||dx<-.62||dz>1.11)continue;
      if(item.type==='fish'){
        if(dx>1.36||Math.abs(this.y-item.air)>1.22)continue;
        this.fish++;item.taken=true;this.event('fish',item);
      } else if(item.type==='boost'){
        if(dx>2.1||this.y>.45)continue;
        this.boost=BOOST_TIME;item.taken=true;this.event('boost',item);
      } else {
        if(dx>1.26||this.y>.93||this.invulnerable>0)continue;
        item.taken=true;
        if(this.boost>0){this.event('smash',item);continue;}
        this.speed=5;this.hit=.55;this.invulnerable=2.15;this.lives--;
        this.event('hit',item);
        if(!this.lives)this.done=true;
      }
    }
    if(this.distance>=LENGTH)this.done=true;
  }
}
