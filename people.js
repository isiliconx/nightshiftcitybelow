import { T, solid, mod, smooth, mix, clamp, randomSource, Builder, pool } from './scene-kit.js';
import { ENTRANCE, TRANSFER, HALL, PLATFORM, DEEP } from './station.js';
import { expressState } from './rail-motion.js';

const r = randomSource(42017);
const outfits=['#a57142','#313d4a','#986861','#4b5f63','#a8a18a','#5c6b56','#d7b681','#62637d','#386880','#9a463d','#403d43','#657888'];
const pants=['#333d49','#44494e','#383438','#6d6359','#293541','#3c3d44'];
const skin=['#e0b28d','#b77e5e','#8f5d48','#674634','#d39c79','#a2634d'];
const hair=['#30251f','#4b3025','#403632','#8b6547','#2a2526','#76554b'];
const bags=['#5f4a38','#362f30','#7c4d38','#3f5051','#594450'];
const boots=['#252528','#503d32','#2a3035','#433b39'];

const choice=(list)=>list[Math.floor(r()*list.length)];
const P = (x,y,z)=>[x,y,z];

function path(points,durations,phase) {
  const total=durations.reduce((sum,d)=>sum+d,0);
  let local=mod(phase,total);
  let i=0;
  while(local>durations[i]&&i<durations.length-1) local-=durations[i++];
  const f=local/durations[i];
  const [a,b]=[points[i],points[i+1]];
  return [mix(a[0],b[0],f),mix(a[1],b[1],f),mix(a[2],b[2],f),Math.atan2(b[0]-a[0],b[2]-a[2]),.75];
}
function timeCurve(points,phase) {
  let i=0;
  while (i<points.length-2 && phase>points[i+1][0]) i++;
  const [a,b]=[points[i],points[i+1]];
  const f=clamp((phase-a[0])/(b[0]-a[0]));
  const distance=Math.hypot(b[1]-a[1],b[3]-a[3]);
  const yaw=distance>.05?Math.atan2(b[1]-a[1],b[3]-a[3]):(b[4]??0);
  return [mix(a[1],b[1],f),mix(a[2],b[2],f),mix(a[3],b[3],f),yaw,clamp(distance/(b[0]-a[0])*.7)];
}

export function makeCrowd(root, doorPos) {
  const config=[];
  const add=(sample,ride=false)=>config.push({sample,ride,height:.81+r()*.29, width:.87+r()*.23, coat:choice(outfits),
    trousers:choice(pants), face:choice(skin), hair:choice(hair), bag:choice(bags), shoes:choice(boots),
    bulky:r()<.25, hat:r()<.26, carry:r()<.49, phase:r()*6.283
  });
  const streetY=.215;
  for(let i=0;i<22;i++){
    const start=i/22*64, offset=(r()-.5)*.80;
    const z=i%2?9.43:16.16;
    const side=i%4<2?1:-1;
    const points=[P(-26*side,streetY,z+offset),P(0,streetY,z+offset*.69),P(26*side,streetY,z+offset)];
    add(t=>{
      const p=mod(t+start,64);
      if(p>38) return null;
      const sample=path(points,[19,19],p);
      sample.push(smooth(0,1.9,p)*(1-smooth(36,38,p)));
      return sample;
    });
  }
  for(let i=0;i<18;i++){
    const right=i>=12;
    const start=mod(i*5.31,64);
    const xa=right?15.08:-24.94, xb=right?24.9:7.73;
    const z=-5.64-r()*.49;
    const points=[P(xa,streetY,z),P(xb,streetY,z+.14),P(xb,streetY,z-.36),P(xa,streetY,z-.36),P(xa,streetY,z)];
    const walk=right?15:29;
    add(t=>path(points,[walk,32-walk,walk,32-walk],t+start));
  }
  for(let i=0;i<14;i++){
    const side=i%3===0?-1:1, lane=side===1?10.16+r()*1.05:11.56+r()*.91;
    const offset=(i%7)*.43+r()*.39;
    const startZ=side===1?8.77:-5.62, endZ=side===1?-5.78:9.60, edgeZ=startZ+(side===1?.85:-.16);
    const bend=lane+(r()-.5)*.24;
    add(t=>{
      const p=mod(t,32);
      const arrive=7.1+offset, walk=14.06+offset*.58, end=22.24+offset*.22;
      const points=[
        [4.3+offset,lane-1.52,streetY,edgeZ],
        [arrive,lane,streetY,startZ],
        [walk,lane,streetY,startZ,side===1?Math.PI:0],
        [end,bend,streetY,endZ],
        [25.85+offset,bend+(side===1?-1:1)*2.02,streetY,endZ],
      ];
      if(p<points[0][0]||p>points[4][0]) return null;
      const sample=timeCurve(points,p);
      if(p>walk&&p<end) sample[1]=.103;
      sample.push(smooth(points[0][0],points[0][0]+.6,p)*(1-smooth(24.9+offset,25.85+offset,p)));
      return sample;
    });
  }

  for(let i=0;i<15;i++){
    const stagger=(i/15)*64;
    const ride=i%3===0;
    const z=ride?ENTRANCE.escalatorZ:ENTRANCE.stairZ+(r()-.5)*.89;
    const top=ENTRANCE.top, base=ENTRANCE.bottom;
    const route=[P(top-3.7,streetY,z+.32),P(top-.32,streetY,z),P(top,streetY,z),P(base,HALL,z),P(-7.66,HALL,z),P(-6.18,HALL,13.54),P(-6.27,HALL,11.15),P(5.03,HALL,10.35),P(7.32,HALL,9.20)];
    const durations=ride?[3.2,.43,15.1,1.05,1.33,2.09,9.80,2.40]:[3.4,.46,12.12,1.13,1.64,2.10,9.06,2.50];
    const life=durations.reduce((a,b)=>a+b,0);
    add(t=>{
      const p=mod(t+stagger,64);
      if(p>life) return null;
      const sample=path(route,durations,p);
      if(ride && p>3.63 && p<18.73) sample[4]=0;
      sample.push(smooth(0,.8,p)*(1-smooth(life-.95,life,p)));
      return sample;
    },ride);
  }

  for(let i=0;i<10;i++){
    const ride=i%3===0;
    const z=ride?TRANSFER.escalatorZ:TRANSFER.stairZ+(r()-.5)*.92;
    const descending=i%4!==3;
    const a=P(TRANSFER.top,HALL,z),b=P(TRANSFER.bottom,PLATFORM,z);
    const route=descending
      ? [P(3.74,HALL,11.05),P(6.59,HALL,z),a,b,P(21.22,PLATFORM,z),P(21.22,PLATFORM,10.12),P(13.5,PLATFORM,10.09)]
      : [P(15.90,PLATFORM,10.58),P(21.29,PLATFORM,10.68),P(21.29,PLATFORM,z),b,a,P(6.92,HALL,z),P(2.55,HALL,9.72)];
    const durations=descending?[2.50,1.23,ride?14.6:11.4,.94,2.86,6.82]:[4.23,2.10,.93,10.65,1.18,3.78];
    const life=durations.reduce((a,b)=>a+b,0), shift=i*6.61;
    add(t=>{
      const p=mod(t+shift,64);
      if(p>life) return null;
      const sample=path(route,durations,p);
      if(ride && descending&&p>3.73&&p<18.33) sample[4]=0;
      sample.push(smooth(0,.9,p)*(1-smooth(life-.91,life,p)));
      return sample;
    },ride);
  }

  for(let i=0;i<14;i++){
    const dz=(r()-.5)*.24, x=-19+i*3.11+(r()-.5)*1.4;
    const z=9.88+r()*1.47;
    const shift=i*5.92;
    const points=[P(x-1.3,PLATFORM,z),P(x+.7,PLATFORM,z+dz),P(x+.97,PLATFORM,z-.42),P(x-.77,PLATFORM,z-.30),P(x-1.3,PLATFORM,z)];
    add(t=>{
      const p=mod(t+shift,32);
      const sample=path(points,[8,8,8,8],p);
      sample[4]=p%8<3.0?.19:0;
      return sample;
    });
  }

  for(let i=0;i<24;i++){
    const exiting=i<12;
    const ix=i%6, perturb=(i%2?1:-1)*(.12+r()*.18);
    const zone=doorPos[ix], spread=(i%3-1)*(.75+r()*.98);
    const deepIn=6.87+r()*.31;
    const standZ=9.42+(i%3)*.55;
    const delay=r()*.94+(i%2)*.64;
    add(t=>{
      const state=expressState(t), p=state.phase;
      const xx=zone*state.direction+perturb;
      let points;
      if(exiting) points=[
        [13.81+delay,xx,PLATFORM,deepIn],
        [14.55+delay,xx,PLATFORM,7.85],
        [16.52+delay,xx+.12,PLATFORM,9.62],
        [18.35+delay,xx+spread,PLATFORM,11.15],
        [21.68+delay,xx+spread+(i%2?-2.5:2.2),PLATFORM,11.95],
        [24.31+delay,xx+spread+(i%2?-3.91:3.42),PLATFORM,12.63]
      ];
      else points=[
        [2+delay,xx+spread*2,PLATFORM,12.10],
        [7.12+delay,xx+spread,PLATFORM,standZ],
        [17.77+delay,xx+spread,PLATFORM,standZ,Math.PI],
        [19.63+delay,xx,PLATFORM,8.90],
        [21.05+delay,xx,PLATFORM,7.66],
        [22.04+delay,xx,PLATFORM,deepIn]
      ];
      const first=points[0][0], last=points.at(-1)[0];
      if(p<first||p>last) return null;
      const sample=timeCurve(points,p);
      sample.push(smooth(first,first+.48,p)*(1-smooth(last-.59,last,p)));
      return sample;
    });
  }
  for(let i=0;i<8;i++){
    const x=16.3+(i%2)*.43+r()*.31, z=5.75+i*1.31;
    const points=[P(x,DEEP+.42,z),P(x+.31,DEEP+.42,z-.82),P(x+.72,DEEP+.42,z-.29),P(x,DEEP+.42,z)];
    add(t=>{
      const entry=path(points,[12,8,12],t+i*3.7);
      entry[4]=.16;
      return entry;
    });
  }

  const cap=new T.CapsuleGeometry(1,1,2,7);
  const sphere=new T.SphereGeometry(1,8,5);
  const box=new T.BoxGeometry(1,1,1);
  const shared=solid('#ffffff',.85);
  const items=[
    ['torso',cap,'coat'],['pelvis',sphere,'trousers'],['head',sphere,'face'],['hair',sphere,'hair'],
    ['hat',sphere,'coat'],['bag',box,'bag'],['strap',cap,'bag'],
    ['legL',cap,'trousers'],['legR',cap,'trousers'],['soleL',sphere,'shoes'],['soleR',sphere,'shoes'],
    ['armL',cap,'coat'],['armR',cap,'coat'],['handL',sphere,'face'],['handR',sphere,'face']
  ];
  const meshes={};
  const slots={};
  const colors={};
  for(const [name,geom,color] of items){
    const mesh=new T.InstancedMesh(geom,shared,config.length);
    mesh.frustumCulled=false;
    mesh.castShadow=['torso','head','legL','legR'].includes(name);
    mesh.receiveShadow=true;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    colors[name]=config.map(c=>new T.Color(c[color]));
    mesh.setColorAt(config.length-1,colors[name][0]);
    mesh.instanceColor.setUsage(T.DynamicDrawUsage);
    meshes[name]=mesh;
    root.add(mesh);
  }

  const shadowGroup = new T.Group();
  const shadowBatch=new Builder(shadowGroup);
  pool(shadowBatch,0,.012,0,.73,.57,'#16171b',.39,true);
  shadowBatch.flush();
  const shadowShape=shadowGroup.children[0];
  const shadows=new T.InstancedMesh(shadowShape.geometry,shadowShape.material,config.length);
  shadows.frustumCulled=false;
  shadows.instanceMatrix.setUsage(T.DynamicDrawUsage);
  root.add(shadows);
  const object=new T.Object3D();
  let person, i, px, py, pz, angle, s, c, alpha, size, w;

  function part(name,x,y,z,rx,ry,rz,tilt=0){
    object.position.set(px+(x*c+z*s)*size,py+y*size,pz+(z*c-x*s)*size);
    object.rotation.set(tilt,angle,0,'YXZ');
    object.scale.set(rx*size*alpha,ry*size*alpha,rz*size*alpha);
    object.updateMatrix();
    const slot=slots[name]++;
    meshes[name].setMatrixAt(slot,object.matrix);
    meshes[name].setColorAt(slot,colors[name][i]);
  }

  return (t) => {
    for(const [name] of items) slots[name]=0;
    let shadowCount=0;
    for(i=0;i<config.length;i++){
      person=config[i];
      const sample=person.sample(t);
      if(!sample || (sample.length>5 && sample[5]<.015)) continue;
      [px,py,pz,angle]=sample;
      alpha=sample[5]??1;
      s=Math.sin(angle);
      c=Math.cos(angle);
      size=person.height;
      w=person.width;
      const gait=sample[4];
      const swing=Math.sin(t*TAU*1.625+person.phase)*.53*gait;
      const bob=Math.abs(Math.sin(t*TAU*1.625+person.phase))*.043*gait;
      part('torso',0,1.06+bob,0,.25*w,person.bulky?.285:.263,.151*w,swing*.083);
      part('pelvis',0,.765+bob,-.018,.207*w,.157,.151*w);
      part('head',0,1.577+bob,.013,.125,.158,.119);
      part('hair',0,1.645+bob,-.019,.128,.106,.113);
      if(person.hat) part('hat',0,1.702+bob,.005,.150,.079,.148);
      if(person.carry){
        part('bag',.060,1.045+bob,-.190,.294,.380,.174,swing*.083);
        part('strap',.113,1.155+bob,.128,.038,.154,.026,.13);
      }
      for(const [side,name] of [[-1,'L'],[1,'R']]) {
        const kick=side*swing;
        part('leg'+name,.111*side,.416+bob,kick*.29,.098,.244,.108,-kick*1.66);
        part('sole'+name,.111*side,.084+Math.max(0,kick)*.18,kick*.58+.067,.097,.081,.152,-kick*.32);
        part('arm'+name,.275*w*side,1.017+bob,-kick*.24,.071,.213,.075,kick*1.28+.06);
        part('hand'+name,.276*w*side,.715+bob,-kick*.43,.064,.080,.061);
      }
      object.position.set(px,py+.003,pz);
      object.rotation.set(0,angle,0);
      object.scale.set(size*alpha,1,size*alpha);
      object.updateMatrix();
      shadows.setMatrixAt(shadowCount++,object.matrix);
    }
    for(const [name] of items) {
      meshes[name].count=slots[name];
      meshes[name].instanceMatrix.needsUpdate=true;
      meshes[name].instanceColor.needsUpdate=true;
    }
    shadows.count=shadowCount;
    shadows.instanceMatrix.needsUpdate=true;
  };
}
const TAU = Math.PI*2;
