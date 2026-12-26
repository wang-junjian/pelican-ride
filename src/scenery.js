import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createIsland } from './island.js';
import { LENGTH } from './race.js';

const tau = Math.PI * 2, up = new T.Vector3(0,1,0);
const V = (...a) => new T.Vector3(...a);
const sea = -1.4;
function rng(n) { return () => (n = Math.imul(1664525,n)+1013904223 >>> 0)/4294967296; }
const paint = new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
const flat = new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
function parts() {
  const list = [];
  function add(g,c,x=0,y=0,z=0){
    if(g.index) g=g.toNonIndexed();
    g.deleteAttribute('uv');
    if(!g.getAttribute('normal'))g.computeVertexNormals();
    const col=new T.Color(c), a=new Float32Array(g.attributes.position.count*3);
    for(let i=0;i<a.length;i+=3)col.toArray(a,i);
    g.setAttribute('color',new T.BufferAttribute(a,3));
    list.push(g.translate(x,y,z));
  }
  function ball(c,x,y,z,w,h,d,r=0,seg=10) {
    add(new T.SphereGeometry(1,seg,Math.ceil(seg*.65)).scale(w,h,d).rotateZ(r),c,x,y,z);
  }
  function box(c,x,y,z,w,h,d){add(new T.BoxGeometry(w,h,d),c,x,y,z);}
  function rod(c,f,t,r,s=r,n=8){
    const a=V(...f),b=V(...t), m=a.clone().lerp(b,.5);
    const g=new T.CylinderGeometry(s,r,a.distanceTo(b),n);
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(up,b.sub(a).normalize()));
    add(g,c,m.x,m.y,m.z);
  }
  function tri(c,...points){
    let g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3));
    add(g,c);
  }
  function finish(material=paint){
    const mesh=new T.Mesh(mergeGeometries(list),material);
    list.forEach(g=>g.dispose());
    return mesh;
  }
  return {add,ball,box,rod,tri,finish};
}

function skyAndSea(scene){
  const sky=new T.Mesh(new T.SphereGeometry(420,32,22), new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    vertexShader:`varying vec3 p;
      void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 p;
      void main(){
        vec3 dir=normalize(p);
        float h=max(dir.y,0.);
        vec3 col=mix(vec3(.89,.995,.991),vec3(.27,.801,1.),smoothstep(-.035,.195,h));
        col=mix(col,vec3(.058,.475,.934),smoothstep(.14,.62,h));
        float sun=pow(max(dot(dir,normalize(vec3(-.89,.38,-.26))),0.),10.);
        col+=vec3(.36,.17,.036)*sun;
        gl_FragColor=vec4(col,1.);
      }`
  }));
  sky.renderOrder=-5;
  scene.add(sky);
  const ocean=new T.Mesh(new T.PlaneGeometry(660,660).rotateX(-Math.PI/2),new T.ShaderMaterial({
    uniforms:{t:{value:0},move:{value:0},aView:{value:0}},
    vertexShader:`varying vec3 p;
      void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 p;
      uniform float t;
      uniform float move;
      uniform float aView;
      float hash(vec2 f){return fract(sin(dot(f,vec2(17.493,53.713)))*4758.354);}
      float noise(vec2 f){
        vec2 i=floor(f),u=fract(f);u=u*u*(3.-2.*u);
        return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+1.),u.x),u.y);
      }
      void main(){
        vec2 pos=p.xz+vec2(move,0.);
        float d=length(p.xz-cameraPosition.xz);
        float a=noise(pos*.106+vec2(t*.082,0.));
        float b=noise(pos*vec2(.34,.56)+vec2(0.,t*.18));
        vec3 col=mix(vec3(.055,.80,.818),vec3(.018,.577,.846),smoothstep(7.,74.,d-8.*a));
        col+=vec3(.053,.115,.064)*(smoothstep(.48,.54,a+.22*b));
        col+=vec3(.04,.06,.069)*smoothstep(.69,.76,b);
        vec2 r=mat2(cos(aView),sin(aView),-sin(aView),cos(aView))*pos;
        float wave=noise(r*vec2(.64,4.4)+vec2(t*.40,t*.54));
        float glint=smoothstep(.80,.86,wave+.075*a);
        col=mix(col,vec3(.94,1.,1.),glint*.87*(1.-smoothstep(24.,70.,d)));
        col=mix(col,vec3(.75,.945,.984),smoothstep(53.,202.,d));
        gl_FragColor=vec4(col,1.);
      }`
  }));
  ocean.position.y=sea;
  scene.add(ocean);
  const clouds=parts(), random=rng(181);
  for(let i=0;i<39;i++){
    const a=i*2.39996, dist=145+random()*34;
    const x=Math.cos(a)*dist,z=Math.sin(a)*dist, y=5+random()**1.5*46;
    const w=4+random()*9;
    for(let j=-3;j<=3;j++){
      let s=w*(1-Math.abs(j)*.17)*(.7+random()*.65);
      clouds.ball(0xfffefd,x+Math.sin(a)*j*w*.66,y+s*.2,z-Math.cos(a)*j*w*.66,s*1.12,s*.75,s*1.12,0,12);
    }
    clouds.ball(0xf6fdff,x,y-w*.12,z,w*1.7,w*.3,w*1.6);
  }
  const cloudMat = new T.MeshLambertMaterial({vertexColors:true, fog:false,emissive:0x8aa1b9});
  const puff=clouds.finish(cloudMat); scene.add(puff);
  const hills=parts();
  for(let i=0;i<47;i++){
    const a=i*2.39996, d=95+random()*56;
    for(let n=-2;n<=2;n++){
      let h=(1+random()**1.8*9)*(1-Math.abs(n)*.2);
      hills.ball([0x4eabb7,0x70b8ba,0x77bdaf][i%3],Math.cos(a)*d+Math.sin(a)*n*7,sea-1,
        Math.sin(a)*d-Math.cos(a)*n*7,8+random()*7,h+1,10,random()*.4-.2,8);
    }
  }
  scene.add(hills.finish());
  return function(time,dx,camera,angle){
    sky.position.copy(camera.position);
    ocean.material.uniforms.t.value=time;
    ocean.material.uniforms.move.value=dx;
    ocean.material.uniforms.aView.value=angle;
    puff.rotation.y=.0017*time;
  };
}

function boat(color){
  const p=parts();
  p.ball(0xdf5a31,0,.06,0,1.6,.42,.55);
  p.ball(0xfffcde,0,.23,0,1.68,.32,.59);
  p.rod(0x876043,[.1,.32,0],[.1,3.74,0],.047,.026);
  p.tri(color,[.01,3.55,0],[-1.46,.76,0],[0,.76,.22]);
  p.tri(0xfffbdf,[.23,3.1,0],[.25,.79,.21],[1.51,.79,0]);
  p.tri(0xff463a,[.08,3.72,0],[.08,3.38,0],[-.62,3.57,0]);
  p.ball(0xddffff,0,.02,0,2,.022,.72);
  return p.finish();
}

function gull(){
  const p=parts();
  for(const s of [-1,1]) {
    p.rod(0xfffef1,[0,0,0],[.54*s,.24,.01],.096,.069);
    p.rod(0xfffef1,[.54*s,.24,.01],[.88*s,.20,0],.069,.046);
    p.rod(0x366787,[.88*s,.2,0],[1.21*s,.031,0],.045,.004);
  }
  p.ball(0xfffef1,0,0,0,.12,.125,.31);
  return p.finish();
}

function landscape(scene){
  const island=createIsland();
  scene.add(island);
  const random=rng(7348);
  const isles = [], birds=[], boats=[];
  const flyer=gull();
  for(let i=0;i<9;i++){
    const bird=flyer.clone();
    scene.add(bird);birds.push(bird);
    bird.scale.setScalar(.38+random()*.39);
  }
  for(let i=0;i<7;i++){
    const hull=boat([0xff6242,0xffb826,0xff523f,0xffebc7][i%4]);
    boats.push(hull);scene.add(hull);
  }
  for(let i=0;i<6;i++){
    let b=island.clone();
    isles.push(b);scene.add(b);
  }
  const home = [[-9.4,6.4,23],[-7.9,7.35,24],[-12.55,7.18,27],[2.3,6.5,32],[4.8,6,30],
    [-5,5.63,29],[8.8,7.4,30],[.7,8,35],[-12.1,8.4,29]];
  function inView(obj, x,y,depth,angle){
    obj.position.set(x*Math.cos(angle)-depth*Math.sin(angle),y,-x*Math.sin(angle)-depth*Math.cos(angle));
  }
  return (t,d,angle,aspect,progress,curve)=>{
    const portrait=aspect<=.8;
    const posX=portrait?Math.min(7,9.1*aspect):Math.min(17,6.32*aspect);
    inView(island,posX,sea,portrait?29:38,angle);
    island.scale.setScalar((portrait?.425:.584)*(1-progress));
    island.rotation.y=angle;
    island.visible=progress<.99;
    for(let i=0;i<isles.length;i++){
      const b=isles[i],s=i%2===0?-1:1;
      b.visible=progress>.01;
      const x=(i*100+73-d+1800)%600-100;
      b.position.set(x,sea,curve(x)+s*(30+6*Math.cos(i*13))+21*(1-progress));
      b.scale.setScalar((.92+.18*Math.sin(i*29))*progress);
      b.rotation.y=s===-1?-.22:-Math.PI*.76;
      if(x>150||x<-44)b.visible=false;
    }
    const sails=[[-10.6,19],[-22,36],[3,50],[-3.9,35],[18,32],[-39,53],[28,58]];
    for(let i=0;i<boats.length;i++){
      const b=boats[i],s=i%2===0?-1:1;
      let [x,z]=sails[i];
      inView(b,x+.85*Math.sin(t*.31+i),sea+.072*Math.sin(2*t+i),z,angle);
      b.position.x=T.MathUtils.lerp(b.position.x,(i*39+1522-d*.86)%273-75,progress);
      b.position.z=T.MathUtils.lerp(b.position.z,curve(b.position.x)+s*(19+i*1.47),progress);
      b.rotation.y=angle+.18;
      b.rotation.z=.06*Math.sin(t*1.9+i);
      b.scale.setScalar(.59+i%2*.29+.42*progress);
    }
    for(let i=0;i<birds.length;i++){
      const b=birds[i], [x,y,z]=home[i];
      inView(b,x+Math.sin(t*.3+i)*1.42,y+.34*Math.sin(t*1.35+i),z,angle);
      b.position.x=T.MathUtils.lerp(b.position.x,26+i*4,progress);
      b.position.z=T.MathUtils.lerp(b.position.z,12*Math.sin(i*.67+t*.14),progress);
      b.position.y+=progress*(1+i*.63);
      b.rotation.y=angle;
      b.rotation.z=Math.cos(t*.83+i)*.33;
      b.scale.y=b.scale.x*(.85+Math.sin(t*3.3+i)*.61);
    }
  };
}

function deckTexture(){
  const random=rng(57);
  const canvas=document.createElement('canvas');canvas.width=canvas.height=1024;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#bf7946';ctx.fillRect(0,0,1024,1024);
  for(let i=0;i<24;i++){
    const u=i*1024/24;
    ctx.fillStyle=['#ebb16c','#efb673','#f2b875','#edaf66','#efb46e'][i%5];
    ctx.fillRect(u+.75,0,41.2,1024);
    ctx.fillStyle='rgba(255,245,190,.56)';ctx.fillRect(u+1,0,1.48,1024);
    for(let n=0;n<25;n++){
      ctx.fillStyle=n%2?'rgba(255,246,202,.18)':'rgba(174,88,31,.085)';
      ctx.fillRect(u+random()*39,random()*1024,1.1+random()*2.5,random()*213);
    }
    for(let n=0;n<2;n++)for(let v of [42,982]){
      ctx.fillStyle='#bb7f51';ctx.beginPath();ctx.arc(u+11+21*n,v,2.4,0,tau);ctx.fill();
    }
  }
  ctx.fillStyle='rgba(255,253,201,.98)';
  for(let y of [68,956])ctx.fillRect(0,y-5,1024,10);
  for(let y of [373,651])for(let i=0;i<4;i++){
    ctx.beginPath();ctx.roundRect(i*256+43,y-5,123,10,4);ctx.fill();
  }
  const map=new T.CanvasTexture(canvas);
  map.wrapS=map.wrapT=T.RepeatWrapping;
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  return map;
}

function railing(side){
  const p=parts();
  for(const s of [side]) {
    const z=s*5.16;
    for(let i=0;i<2;i++){
      let x=i*3;
      p.rod(0x915236,[x,-1.8,z],[x,1.10,z],.156,.152,10);
      p.rod(0xf7f0ce,[x,.8,z],[x,1.11,z],.160,.158,10);
      p.rod(0xfe6849,[x,.92,z],[x,1.012,z],.164,.163,10);
      p.rod(0xae6841,[x,1.10,z],[x,1.17,z],.184,.174,10);
      for(let j=0;j<6;j++){
        const y=a=>.84-.22*Math.sin(a*Math.PI/6);
        p.rod(0xffdd9b,[x+.5*j,y(j),z],[x+.5*j+.5,y(j+1),z],.041,.041,6);
      }
    }
    p.box(0xba6e44,3,.045,z,6.032,.14,.24);
    p.box(0xf8c282,3,.14,z,6.032,.068,.25);
  }
  const mesh=p.finish();
  mesh.castShadow=true;
  mesh.receiveShadow=true;
  return mesh;
}

function palm(){
  const p=parts(),random=rng(145);
  const h=6.8;
  function trunk(i){return [.92*(i/11)**2,h*i/11-.45,0];}
  for(let i=0;i<11;i++){
    p.rod(i%2?0xb97446:0xb26942,trunk(i),trunk(i+1),.26-i*.009,.216-i*.009,9);
    p.rod(0xd68d50,trunk(i),trunk(i+.19),.28-i*.01,.264-i*.009,9);
  }
  for(let k=0;k<12;k++){
    const a=k*2.4,l=2.12+random()*1.18,t=k%3===0?.8:0;
    const leaf=(u,v=0)=>[.92+Math.cos(a)*l*u+Math.sin(a)*v,
      h-.44+Math.sin(u*2.61)*1.18-(1.36-t*1.92)*u*u-.46*Math.abs(v),Math.sin(a)*l*u-Math.cos(a)*v];
    for(let j=0;j<7;j++){
      const u=j/7,v=(j+1)/7;
      for(const s of [-1,1]){
        const w=s*.51*(.10+Math.sin(u*2.96)), w2=s*.47*Math.sin(v*Math.PI);
        const c=[0x2baf70,0x8acc45,0x139967,0x5ac44c][(k+(s+1)/2)%4];
        p.tri(c,leaf(u),leaf(v),leaf(v,w2),leaf(u),leaf(v,w2),leaf(u+.038,w));
      }
    }
  }
  for(let i=0;i<3;i++) p.ball(0xa85c2b,.9+Math.cos(i*2)*.27,h-.56,Math.sin(i*2)*.26,.235,.28,.22);
  for(let i=0;i<10;i++)p.ball([0x54b831,0x399f45,0x2c9656][i%3],Math.cos(i*2.4)*.94,-.11,
    Math.sin(i*2.4)*.87,.82,.39+random()*.7,.74);
  p.ball(0xffce80,0,-1.22,0,3.7,1.38,3.3,0,13);
  p.ball(0xffefbe,0,-1.36,0,4.26,.64,3.98,0,12);
  p.ball(0xf9fff9,0,-1.36,0,4.56,.11,4.3);
  return p.finish();
}

function ring(){
  const p=parts();
  for (let i=0;i<8;i++)
    p.add(new T.TorusGeometry(.415,.108,8,6,Math.PI/4).rotateZ((i+.48)*Math.PI/4),i%2===0?0xff4b32:0xfffbeb,0,.62,0);
  p.add(new T.TorusGeometry(.575,.026,6,24),0xffe8bd,0,.62,-.04);
  return p.finish();
}

function pennants(){
  const p=parts();
  for(const s of [-1,1]){
    p.rod(0xf2d8a4,[0,0,5.16*s],[0,6.62,5.16*s],.075);
    p.ball(0xff703b,0,6.68,5.16*s,.16,.16,.16);
  }
  const point=u=>[0,5.76+.74*u*u,u*5.16];
  for(let i=0;i<16;i++){
    const n=i/8-1;
    p.rod(0x62514a,point(n),point(n+.125),.021,.021,5);
    const a=point(n+.0625);a[1]-=.62;a[0]=.14;
    p.tri([0xff5342,0xffc528,0x41c3e9,0xfff9dc][i%4],point(n+.01),point(n+.115),a);
  }
  return p.finish();
}

const turns=x=>12*Math.sin(x*.017)+2.5*Math.sin(x*.043);
export function createScenery(scene){
  scene.fog=new T.FogExp2(0xc0eeff,.0098);
  const sky=skyAndSea(scene),land=landscape(scene);
  const deckMap=deckTexture();
  const length=192;
  const deckGeo=new T.PlaneGeometry(length,10.8,length,1).rotateX(-Math.PI/2).translate(length/2-30,0,0);
  const deck=new T.Mesh(deckGeo,new T.MeshLambertMaterial({map:deckMap}));
  deckMap.repeat.x=length/12;
  deck.receiveShadow=true;
  deck.frustumCulled=false;
  scene.add(deck);
  // The menu camera can see past the near edge in portrait layouts.
  const foregroundGeo=new T.PlaneGeometry(length,6).rotateX(-Math.PI/2).translate(length/2-30,0,8.4);
  const uv=foregroundGeo.getAttribute('uv');
  for(let i=0;i<uv.count;i++)uv.setY(i,.41+.19*uv.getY(i));
  const foreground=new T.Mesh(foregroundGeo,deck.material);
  scene.add(foreground);
  const rails=[],accessories=[];
  const rail=railing(-1),rightRail=railing(1),palmTree=palm(),float=ring(),flags=pennants();
  for(let i=0;i<32;i++){
    const r=rail.clone();
    r.add(rightRail.clone());
    rails.push(r);scene.add(r);
  }
  for(let i=0;i<12;i++){
    const b=palmTree.clone(),s=i%2?1:-1;
    b.rotation.y=i*13.75;
    b.scale.setScalar(.76+.33*Math.sin(i)**2);
    accessories.push({b,s,x:i*17+5,z:9.17+Math.sin(i)*.96});scene.add(b);
    const f=float.clone();f.rotation.y=s>0?Math.PI:0;scene.add(f);
    accessories.push({b:f,s,x:i*15+6,z:4.95});
  }
  for(let i=0;i<3;i++){
    const b=flags.clone();
    accessories.push({b,s:0,x:i*72+45,z:0});scene.add(b);
  }
  const menuRing=float.clone();
  scene.add(menuRing);
  const deckPosition=deckGeo.attributes.position;
  let offset=0,amount=0,center=0,tangent=0;
  function curve(x){return amount*(turns(offset+x)-center-x*tangent);}
  function update({time,distance,scroll,angle,aspect,progress,camera}){
    offset=distance;
    amount=progress;
    center=turns(distance);
    tangent=(turns(distance+.1)-center)*9.8;
    sky(time,scroll,camera,angle);land(time,distance,angle,aspect,progress,curve);
    deckMap.offset.x=scroll/12;
    foreground.visible=progress<.46;
    for(let i=0;i<=length;i++){
      let z=curve(i-30);
      deckPosition.setZ(i,z-5.4);
      deckPosition.setZ(i+length+1,z+5.4);
    }
    deckPosition.needsUpdate=true;
    for(let i=0;i<rails.length;i++){
      const r=rails[i],x=i*6-24-scroll%6;
      r.position.set(x,0,curve(x));
      r.matrixAutoUpdate=false;
      r.matrix.makeShear(0,(curve(x+6)-r.position.z)/6,0,0,0,0).setPosition(r.position);
      r.matrixWorldNeedsUpdate=true;
      r.castShadow=x>-12&&x<19;
      r.children[0].visible=progress>.52;
      r.children[0].castShadow=r.castShadow;
    }
    for(const {b,x,s,z} of accessories){
      let u=(x-distance+30+2160)%216-30;
      b.visible=progress>.45&&u<151&&(s!==0||Math.abs(distance+u-LENGTH)>20);
      if(!b.visible)continue;
      b.position.set(u,0,curve(u)+s*z);
      b.position.y=-12*(1-progress)**2;
    }
    menuRing.visible=progress<.6&&aspect>1.38;
    menuRing.position.set(1.46,0,-4.95);
  }
  return {update,curve};
}

