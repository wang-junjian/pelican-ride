import * as T from 'three';
import {createRider} from './rider.js';
import {createFish,createCrab,createBarrier,createBoost} from './props.js';
import {createScenery} from './scenery.js';
import {LENGTH} from './race.js';

const {lerp,clamp}=T.MathUtils;
const pi=Math.PI;
function shadow(){
  const c=document.createElement('canvas');c.width=c.height=64;
  const ctx=c.getContext('2d'), g=ctx.createRadialGradient(32,32,0,32,32,32);
  g.addColorStop(0,'rgba(51,27,31,.55)');g.addColorStop(.57,'rgba(61,35,42,.28)');g.addColorStop(1,'rgba(71,45,31,0)');
  ctx.fillStyle=g;ctx.fillRect(0,0,64,64);
  return new T.Mesh(new T.PlaneGeometry(1,1).rotateX(-pi/2),new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false}));
}

function finishLine(){
  const mat=c=>new T.MeshLambertMaterial({color:c});
  const group=new T.Group(),white=mat(0xfffbe9),blue=mat(0x123762);
  for(const s of [-1,1]){
    const pole=new T.Mesh(new T.CylinderGeometry(.135,.15,6.6,12),mat(0xff5736));
    pole.position.set(0,3.3,s*4.81);group.add(pole);
  }
  for(let i=0;i<24;i++)for(let j=0;j<3;j++){
    for(let high=0;high<2;high++){
      const cube=new T.Mesh(new T.BoxGeometry(high?.16:.4,high?.4:.03,.4),(i+j)%2?white:blue);
      cube.position.set(high?0:.4-j*.4,high?5.6+j*.4:.01,i*.4-4.6);group.add(cube);
    }
  }
  return group;
}

export function createView(canvas,race){
  const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance',alpha:false});
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(33,1,.1,510);
  const sun=new T.DirectionalLight(0xfff1d5,2.12);
  scene.add(new T.HemisphereLight(0xfffaff,0xffd6cf,1.91),sun,sun.target);
  sun.position.set(4.7,8.4,5.1);
  sun.castShadow=true;
  Object.assign(sun.shadow.camera,{left:-7.2,right:7.2,bottom:-7.2,top:7.2,near:.2,far:30});
  sun.shadow.mapSize.set(1024,1024);
  sun.shadow.normalBias=.018;sun.shadow.bias=-.00022;
  const rim=new T.DirectionalLight(0xbbeaff,.67);
  rim.position.set(-4,4,-6);scene.add(rim);
  const scenery=createScenery(scene), rider=createRider();
  const ground=shadow(),contact=shadow(), wheel2=contact.clone();
  for(let q of [contact,wheel2]) q.scale.set(.77,1,.36);
  ground.scale.set(4.2,1,1.41);ground.material.opacity=.63;
  scene.add(rider.group,ground,contact,wheel2);
  const arch=finishLine();scene.add(arch);
  const models={fish:createFish(),crab:createCrab(),barrier:createBarrier(),boost:createBoost()};
  const objects=race.items.map(item=>{
    const mesh=models[item.type].clone();scene.add(mesh);mesh.visible=false;
    return {mesh,item};
  });
  let w,h,aspect,ratio,slowFrames=0;
  function resize(){
    w=innerWidth;h=innerHeight;aspect=w/h;camera.aspect=aspect;
    ratio=Math.min(devicePixelRatio||1,1.85,Math.sqrt(2950000/(w*h)));
    slowFrames=0;
    renderer.setPixelRatio(ratio);renderer.setSize(w,h,false);
  }
  resize();window.addEventListener('resize',resize);
  const pool=[];
  for(let i=0;i<42;i++){
    const obj=new T.Mesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial());
    scene.add(obj);obj.visible=false;
    pool.push({obj,life:0,v:new T.Vector3()});
  }
  let next=0;
  function burst(z,y,color,n,big=false){
    for(let i=0;i<n;i++){
      let p=pool[next++%pool.length];
      p.life=p.total=.31+Math.random()*.29;
      p.obj.visible=true;
      p.obj.material.color.set(i%3===0?0xfff9c2:color);
      p.obj.position.set(.45+Math.random(),y,z);
      p.v.set(-1-Math.random()*4,1+Math.random()*(big?7:4),(Math.random()-.5)*(big?9:6));
      p.radius=big?.17:.10;
    }
  }
  let steer=0,follow=0,boost=0;
  function reset(){
    for(let p of pool){p.life=0;p.obj.visible=false;}
    steer=0;follow=0;boost=0;
  }
  function draw({dt,time,progress,travel}){
    const p=progress,distance=race.distance, portrait=aspect<=.8;
    if(p===1&&dt>.045)slowFrames++;
    else slowFrames=Math.max(0,slowFrames-1);
    if(slowFrames>=24&&ratio>.80){
      ratio=Math.max(.80,ratio*.8);
      renderer.setPixelRatio(ratio);
      slowFrames=0;
    }
    if(p===0&&ratio<Math.min(devicePixelRatio||1,1.85,Math.sqrt(2950000/(w*h))))resize();
    steer=lerp(steer,race.vz/12,1-Math.exp(-dt*15));
    follow=lerp(follow,race.z,1-Math.exp(-dt*6));
    boost=lerp(boost,+(race.boost>0),1-Math.exp(-dt*6));
    const hit=race.hit/.55;
    const side=clamp(.255*(aspect-.56),.052,.295);
    const angle=lerp(.365,-pi/2+side,p), jump=clamp(race.y/1.69,0,1);
    const aim=lerp(portrait?2.82:1.89,2.27,p);
    const pitch=lerp(portrait?.062:.126,.385,p);
    const homeD=portrait?Math.max(16.65,8/aspect):Math.max(10.34,14.12/aspect);
    const dist=lerp(homeD,aspect<.86?Math.max(10.95,6.54/aspect):10.8,p);
    const y=aim+race.y*.21+Math.sin(time*55)*hit*.075;
    const z=follow*.63;
    const cx=Math.sin(angle)*dist,cz=Math.cos(angle)*dist;
    camera.fov=lerp(32.2,54.5+boost*4.2,p);
    camera.position.set(cx,y+dist*Math.tan(pitch),z+cz);
    camera.lookAt(0,y,z);
    camera.rotateZ(steer*.018+Math.sin(time*44)*.022*hit);
    const shift=portrait?0:aspect<=1?.184:.169;
    camera.setViewOffset(w,h,-shift*w*(1-p)+side*.31*h*p,portrait?h*.015*(1-p):-.05*h*p,w,h);
    camera.updateProjectionMatrix();
    scenery.update({time,distance,scroll:travel,angle,aspect,progress:p,camera});
    const foot=race.y-Math.sin(race.landing/.21*pi)*.025;
    rider.group.position.set(0,foot,race.z);
    rider.group.rotation.order='YXZ';
    rider.group.rotation.set(steer*.21+Math.sin(time*47)*hit*.075,-steer*.32,
      race.y>0?jump*.095+race.vy*.021:hit*.156,'YXZ');
    rider.group.visible=race.invulnerable<.01||race.hit>.02||Math.floor(time*13)%4!==0;
    rider.update({time,distance:travel,speed:lerp(1.8,race.speed,p),jump,steer,hit,boost});
    ground.position.set(0,.009,race.z);
    ground.material.opacity=.61-.41*jump;
    contact.position.set(-.92,.012,race.z-steer*.27);
    wheel2.position.set(.92,.012,race.z+steer*.27);
    contact.material.opacity=1-jump;
    for(let i=0;i<objects.length;i++){
      const {mesh:m,item:o}=objects[i];
      const x=o.x-distance;
      m.visible=p>.68&&x<113&&x>-9&&!o.taken;
      if(!m.visible)continue;
      m.position.set(x,0,o.z+scenery.curve(x));
      if(o.type==='fish'){
        m.position.y=1.24+o.air+.113*Math.sin(time*3.4+i*.52);
        m.rotation.y=.42*Math.cos(time*3+i*.42);
        m.rotation.x=.10*Math.sin(time*3+i*.25);
        m.scale.setScalar(1.15);
      }else if(o.type==='crab'){
        m.rotation.x=.077*Math.sin(time*6+i);
        m.position.y=.08*Math.abs(Math.sin(time*6+i));
      }else if(o.type==='boost')m.position.y=.012;
    }
    arch.visible=distance>LENGTH-120;
    if(arch.visible)arch.position.set(LENGTH-distance,0,scenery.curve(LENGTH-distance));
    for(const a of pool){
      if(a.life<=0)continue;
      a.life-=dt;
      if(a.life<=0){a.obj.visible=false;continue;}
      a.obj.position.addScaledVector(a.v,dt);
      a.v.y-=dt*13;
      a.obj.rotation.z+=dt*5;
      const r=a.radius*a.life/a.total;
      a.obj.scale.set(r,r*1.85,r);
    }
    renderer.render(scene,camera);
  }
  return {draw,burst,reset};
}
