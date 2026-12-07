import { T, Builder, mats, solid, glow, sign, pool, aura, mix, mod, smooth, clamp } from './scene-kit.js';

const rubber=solid('#212126',.84);
const window=solid('#293e4a',.23,.50);
const white=glow('#fff1cb',2.0);
const silver=solid('#87929b',.53,.67);
const seal=solid('#25292e',.58,.38);
const seats=solid('#7c6757',.83);
const taxiLamp=glow('#ffc667',2.5);
const blue=solid('#325362',.40,.39);
const cream=solid('#cbc3a9',.40,.23);
const route=glow('#ffe282',.97);

const carriage = {
  taxi: solid('#e3a639',.34,.35),
  claret: solid('#a0524b',.39,.42),
  blue: solid('#496772',.39,.46),
  silver: solid('#aeb6b9',.36,.38),
  black: solid('#313a44',.31,.49),
  bus: blue
};

const planeX=[new T.Plane(new T.Vector3(1,0,0),25.02),new T.Plane(new T.Vector3(-1,0,0),25.02)];
const planeZ=[new T.Plane(new T.Vector3(0,0,1),17.04),new T.Plane(new T.Vector3(0,0,-1),17.04)];

function buildRoadVehicle(root, kind, bus = false) {
  const body=carriage[kind];
  const group=new T.Group();
  root.add(group);
  const b=new Builder(group);
  const len=bus?7.50:3.68, width=bus?2.08:1.52;
  const half=len/2, side=width/2;
  const wheel=bus?.365:.282;
  const axle=bus?2.32:1.12;
  b.bevel(body,0,bus?1.37:.57,0,len,bus?2.18:.68,width,bus?.21:.23);
  b.bevel(seal,0,bus?.46:.33,0,len-.18,.28,width-.13,.11);
  if(bus) {
    b.bevel(cream,0,2.16,0,len-.075,.74,width+.012,.16);
    b.bevel(cream,-.21,2.55,0,4.9,.23,1.29,.066);
    b.bevel(seal,0,1.57,0,len-.02,1.11,width+.063,.083);
    b.bevel(window,half-.075,1.75,0,.171,1.05,width*.81,.07);
    b.bevel(window,-half+.022,1.77,0,.140,.73,width*.77,.064);
    for(const s of [-1,1]){
      for(let i=0;i<6;i++){
        const x=-2.86+i*1.11;
        b.bevel(window,x,1.69,s*(side+.037),1.016,.80,.049,.052);
        if(i>0&&i<5){
          b.box(seats,x,1.35,s*(side+.063),.40,.17,.019);
          b.box(route,x,2.008,s*(side+.059),.92,.041,.025,0,false);
        }
      }
      b.box(cream,0,1.13,s*(side+.042),len-.19,.097,.033);
      b.box(cream,0,.95,s*(side+.040),len-.28,.034,.008);
      sign(b,'NIGHT BUS',-.64,.84,s*(side+.047),2.28,.37,{bg:'#355766',color:'#e7dcc3',font:'bold 54px Arial',lit:.12},s===1?0:Math.PI);
      for(const x of [-3.20,3.16]) b.box(taxiLamp,x,.71,s*(side+.023),.19,.085,.05,0,false);
      for(const x of [1.09,2.67]) b.box(seal,x,1.36,s*(side+.070),.056,1.60,.046);
    }
    sign(b,'N6  MERCER',half+.036,2.29,0,1.74,.26,{bg:'#202127',color:'#ffc56e',font:'bold 62px monospace',lit:1.37},Math.PI/2);
  } else {
    b.bevel(body,.13,.89,0,1.77,.40,1.30,.16);
    b.bevel(window,-.035,1.029,0,1.83,.49,1.35,.155);
    b.bevel(body,-.08,1.262,0,1.23,.132,1.19,.062);
    for (const s of [-1,1]) {
      b.box(seal,-.13,1.043,s*.670,.088,.382,.041);
      b.box(silver,-.41,.823,s*.737,.23,.049,.027);
      b.box(silver,.46,.813,s*.744,.17,.047,.025);
      b.bevel(body,.72,.93,s*.792,.19,.116,.23,.040);
      b.box(seal,0,.40,s*.758,2.78,.061,.042);
    }
    b.bevel(body,1.22,.79,0,1.19,.19,1.39,.092);
    b.bevel(body,-1.28,.74,0,.99,.16,1.42,.081);
    if(kind==='taxi'){
      b.bevel(taxiLamp,-.31,1.37,0,.39,.19,.50,.052);
      for(const s of [-1,1]){
        sign(b,'TAXI',-.12,.615,s*.765,1.02,.25,{bg:'#be8c35',color:'#211e26',font:'bold 78px Arial',lit:.1},s===1?0:Math.PI);
      }
    }
  }
  for(const a of [-1,1]) for (const s of [-1,1]){
    const type=new T.CylinderGeometry(wheel,wheel,bus?.23:.184,16);
    const rim=new T.CylinderGeometry(wheel*.60,wheel*.60,bus?.254:.217,12);
    b.shape(type,rubber,a*axle,wheel,s*(side-.065),1,1,1,Math.PI/2);
    b.shape(rim,silver,a*axle,wheel,s*(side-.068),1,1,1,Math.PI/2);
    b.ball(rubber,a*axle,wheel,s*(side+.062),wheel*.19,wheel*.19,.024);
  }
  const tail=[];
  for(const s of [-1,1]){
    const z=s*width*.343, y=bus?.77:.61;
    b.bevel(white,half-.015,y,z,.081,bus?.20:.112,bus?.30:.265,.022,0,false);
    b.bevel(mats.red,-half-.026,y,z,.061,bus?.20:.118,bus?.284:.260,.022,0,false);
    tail.push(aura(group,-half-.051,y,z,.53,'#ff4433',.28));
    aura(group,half+.04,y,z,bus?.60:.48,'#ffdda3',.27);
  }
  b.box(seal,half+.019,bus?.72:.47,0,.051,.14,width*.38);
  b.box(silver,-half-.028,bus?.53:.47,0,.054,.092,width*.20);
  pool(b,0,.014,0,len+.98,width+.94,'#08090c',.71,true);
  pool(b,half+1.96,.028,0,5.85,2.44,'#ffe6ad',.25);
  for(const z of [-width*.30,width*.30]) pool(b,half+1.96,.032,z,5.96,.86,'#fff0c4',.25);
  pool(b,-half-.37,.027,0,1.72,1.80,'#ff5e35',.14);
  b.flush();
  for(const mesh of group.children){
    if(!mesh.material) continue;
    mesh.material=mesh.material.clone();
    mesh.material.clippingPlanes=[...planeX,...planeZ];
    if (mesh.isMesh) mesh.material.clipShadows=true;
  }
  return {group,tail,half};
}

function signalColor(t) {
  const phase=mod(t,32);
  if(phase<11.5||phase>=23.2) return 2;
  if(phase<13.4) return 1;
  return 0;
}
export function crossingOpen(t) {
  const p=mod(t,32);
  return p>14.1 && p<22.8;
}

function trafficPosition(t, index, direction, vehicleRadius, queueDepth) {
  const stop=direction===1?8.66:-14.02;
  const p=mod(t,32);
  const halt=stop-vehicleRadius-queueDepth;
  const begin=-31;
  const end=32;
  // Early vehicles clear the intersection. The next platoon stops in order and pulls away in order.
  const start=index*1.78, reach=13.8+index*1.1, release=23.20+index*.65;
  let x;
  if(p<reach){
    const f=clamp((p-start)/(reach-start));
    const approach=f<.77?f*1.126:.867+.133*(1-(1-(f-.77)/.23)**2);
    x=mix(begin,halt,approach);
  } else if(p<release) x=halt;
  else {
    const f=clamp((p-release)/(32-release));
    x=mix(halt,end,f*f*(1.7-.7*f));
  }
  return {x:x*direction, braking:p>reach-1.9&&p<release};
}

export function makeTraffic(root, signals) {
  const flows=[];
  for(const [direction,z,kinds] of [[1,4.34,['bus','taxi','claret','silver']],[-1,-1.48,['taxi','blue','silver']]]){
    let queueDepth=0;
    for(const [index,kind] of kinds.entries()){
      const vehicle=buildRoadVehicle(root,kind,kind==='bus');
      vehicle.group.rotation.y=direction===1?0:Math.PI;
      flows.push({vehicle,index,direction,z,queueDepth});
      queueDepth+=vehicle.half*2+1.16;
    }
  }
  for(const [kind,x,z,angle] of [['blue',-15.6,-3.62,Math.PI],['black',-6.4,-3.62,Math.PI],['claret',-2.71,6.89,0],['taxi',19.9,6.84,0],['silver',19.8,-3.78,Math.PI]]){
    const car=buildRoadVehicle(root,kind);
    car.group.position.set(x,.096,z);
    car.group.rotation.y=angle;
    for(const lamp of car.tail) lamp.material.opacity=.12;
  }
  const passing = [
    {...buildRoadVehicle(root,'silver'), z:4.37, dir:1, start:1.3},
    {...buildRoadVehicle(root,'black'), z:-1.46, dir:-1, start:.4}
  ];
  const sideCar=buildRoadVehicle(root,'claret');
  return (t) => {
    const color=signalColor(t);
    const walk=crossingOpen(t);
    for(const [index,signal] of signals.entries()){
      const active=index<2?color:color===0?2:0;
      for(const [i,parts] of signal.lamps.entries()) for(const part of parts) part.visible=i===active;
      if(signal.steps.length){
        signal.steps[0].visible=!walk;
        signal.steps[1].visible=walk;
      }
    }
    for(const entry of flows){
      const {vehicle,index,direction,z,queueDepth}=entry;
      const state=trafficPosition(t,index,direction,vehicle.half,queueDepth);
      vehicle.group.visible=Math.abs(state.x)<30;
      vehicle.group.position.set(state.x,.096,z);
      for(const lamp of vehicle.tail) lamp.material.opacity=state.braking?.50:.22;
    }
    for(const car of passing){
      const p=mod(t-car.start,32);
      car.group.visible=p<9.95;
      car.group.position.set(car.dir*mix(-30,30,p/9.95),.096,car.z);
      car.group.rotation.y=car.dir===1?0:Math.PI;
    }
    const p=mod(t,32);
    sideCar.group.visible=p>13.45&&p<20.8;
    const f=clamp((p-13.45)/7.35);
    // This car clears into the curb lane ahead of the crossing pedestrians.
    const bend=smooth(.37,.70,f);
    sideCar.group.position.set(mix(13.55,29.3,smooth(.42,1,f)),.096,mix(-20,-3.77,smooth(0,.67,f)));
    sideCar.group.rotation.y=mix(-Math.PI/2,0,bend);
  };
}
