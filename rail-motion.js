import { T, Builder, mats, solid, textured, mineralMap, glow, sign, pool, aura, mix, mod, smooth } from './scene-kit.js';
import { PLATFORM, TRACK, DEEP, RAIL_Z, DEEP_X } from './station.js';

const trainMetalMap = mineralMap('metal', 695);
const aluminum = textured('#bdc3c8', trainMetalMap, .026, .41, .56);
const darkAluminum = solid('#788590', .37, .69);
const railDark = solid('#252b35', .59, .47);
const windowFrame = solid('#344045', .38, .36);
const enamel = solid('#515b70', .47, .23);
const rib = solid('#a4adb4', .46, .62);
const glass = new T.MeshPhysicalMaterial({ color:'#8ea7a6', opacity:.29, transparent:true, depthWrite:false,
  roughness:.29, metalness:.39, side:T.DoubleSide });
const cabGlass = solid('#45565b', .22, .52);
const liner = solid('#a2917b', .80);
const seat = solid('#304f63', .58, .22);
const warmCab = glow('#ffe6b5', 1.31);
const warmLamp = glow('#fff0cc', 3.8);
const coal = solid('#1f232a', .92);

function clipped(axis) {
  const limit = axis === 'x' ? 25.00 : 16.93;
  const positive = new T.Vector3(axis === 'x' ? 1 : 0, 0, axis === 'z' ? 1 : 0);
  const planes = [new T.Plane(positive,limit),new T.Plane(positive.clone().negate(),limit)];
  const cache = new Map();
  return original => {
    if (!cache.has(original)) {
      const material=original.clone();
      material.clippingPlanes=planes;
      material.clipShadows=true;
      cache.set(original,material);
    }
    return cache.get(original);
  };
}

function train(root, axis, deep) {
  const group=new T.Group();
  root.add(group);
  const material=clipped(axis);
  const build=new Builder(group);
  const stripe=solid(deep?'#605b86':'#325d75',.47,.32);
  const length=deep?8.54:10.48;
  const offsets=deep?[-8.88,0,8.88]:[-10.88,0,10.88];
  const doorSets=new Map();
  const doorPos=[];
  const side=1.32;

  function section(b,cx,y,z,w,h,d,which=aluminum,bevel=0) {
    if(bevel) return b.bevel(material(which),cx,y,z,w,h,d,bevel);
    return b.box(material(which),cx,y,z,w,h,d);
  }
  function faceTexture(b,label,x,y,z,w,h,options,rotation=0) {
    const tmp = new T.Group();
    const detail = new Builder(tmp, false);
    sign(detail,label,x,y,z,w,h,options,rotation);
    const panel=tmp.children[0];
    panel.material=material(panel.material);
    b.root.add(panel);
  }

  for (const [carIndex,cx] of offsets.entries()){
    section(build,cx,.57,0,length,.53,2.61,darkAluminum,.17);
    section(build,cx,.88,0,length-.21,.14,2.49,liner,.032);
    section(build,cx,2.99,0,length, .41,2.61,aluminum,.20);
    section(build,cx,3.19,0,length*.62,.083,1.04,railDark,.024);
    section(build,cx,2.75,0,length-.27,.17,2.42,liner,.045);
    for(let i=0;i<7;i++){
      section(build,cx+(i-3)*length*.107,3.24,0,.10,.063,.96,darkAluminum);
    }
    for(const s of [-1,1]){
      section(build,cx+s*(length/2-.43),1.78,0,.77,2.00,2.52,aluminum,.16);
      section(build,cx+s*(length/2+.062),.62,0,.35,.25,.85,railDark,.048);
      for (const z of [-.86,.86]) for (const dx of [-.47,.47]){
        const x = cx+s*length*.28+dx;
        build.shape(new T.CylinderGeometry(.245,.245,.21,14),material(coal),x,.32,z,1,1,1,Math.PI/2,0,0,true);
        build.shape(new T.CylinderGeometry(.135,.135,.219,12),material(darkAluminum),x,.32,z,1,1,1,Math.PI/2,0,0,true);
      }
    }
    for(const s of [-1,1]){
      const z=s*side;
      const near=cx-length/2, far=cx+length/2;
      const d1=cx-length*.231, d2=cx+length*.231;
      const doorWidth=1.47;
      const gaps=[[near,d1-doorWidth/2],[d1+doorWidth/2,d2-doorWidth/2],[d2+doorWidth/2,far]];
      section(build,cx,2.71,z,length-.18,.37,.09);
      section(build,cx,2.58,z+s*.057,length-.27,.14,.027,stripe);
      section(build,cx,2.47,s*.94,length-.55,.065,.066,warmCab);
      for(const [a,b] of gaps){
        const mid=(a+b)/2,w=b-a;
        section(build,mid,1.12,z,w,.69,.12);
        section(build,mid,1.465,z,w,.17,.115);
        for(let i=0;i<5;i++) section(build,mid,.826+i*.122,z+s*.069,w-.054,.036,.029,rib);
        const windows=w>2.3?2:1;
        const cell=(w-.25)/windows;
        for(let j=0;j<windows;j++){
          const xx=a+.125+(j+.5)*cell;
          const ww=Math.max(.43,cell-.19);
          for(const u of [-1,1]){
            section(build,xx+u*(ww/2+.019),2.00,z,.055,.90,.095,windowFrame,.018);
            section(build,xx,2.00+u*.423,z,ww+.10,.064,.095,windowFrame,.018);
          }
          section(build,xx,2.00,z+s*.044,ww,.78,.018,glass,.039);
          section(build,xx,2.21,-s*.89,ww,.13,.035,warmCab,.029);
          if ((j+carIndex)%2===0){
            section(build,xx-.11,1.72,-s*.92,.34,.52,.10,liner,.046);
            build.ball(material(liner),xx-.09,2.04,-s*.90,.101,.121,.087);
          }
        }
        section(build,a+.07,2.00,z,.146,1.07,.107);
        section(build,b-.07,2.00,z,.146,1.07,.107);
        section(build,mid,1.04,s*.98,w-.22,.20,.52,seat,.055);
        section(build,mid,1.26,s*1.17,w-.22,.39,.14,seat,.047);
        if(windows===2) section(build,mid,1.73,s*.91,.047,1.60,.047,rib);
      }
      for(const d of [d1,d2]){
        if(s===1) doorPos.push(d);
        for(const k of [-1,1]){
          const key=[s,k].join('/');
          if(!doorSets.has(key)){
            const slab=new Builder(new T.Group());
            section(slab,0,1.21,0,.709,1.00,.058,aluminum,.022);
            section(slab,0,2.36,0,.709,.36,.058,aluminum,.020);
            for(const a of [-1,1]) section(slab,a*.273,1.97,0,.164,.48,.057,aluminum,.015);
            for(const side of [-1,1]){
              section(slab,side*.189,1.99,0,.052,.49,.050,windowFrame,.018);
              section(slab,0,1.99+side*.229,0,.43,.047,.050,windowFrame,.018);
            }
            section(slab,0,1.99,s*.027,.352,.43,.013,glass,.024);
            section(slab,k*.282,1.48,s*.033,.044,.17,.016,rib,.006);
            doorSets.set(key,{panels:slab.flush().children,positions:[],direction:k,z:z+s*.076,meshes:[]});
          }
          doorSets.get(key).positions.push(d+k*.367);
        }
        section(build,d,2.58,z+s*.088,.94,.045,.043,warmCab);
        section(build,d,.85,z+s*.081,1.44,.071,.123,rib);
        section(build,d,1.75,s*.64,.048,1.77,.048,rib);
      }
      if (s===1) faceTexture(build,deep?'L   CROSSTOWN':'A   EXPRESS',cx,2.60,z+.071,1.65,.19,{bg:'#242e38',color:'#f9d38e',font:'bold 61px monospace',lit:1.05});
    }
    if(carIndex!==1) {
      const s=carIndex===0?-1:1;
      const xx=cx+s*(length/2-.022);
      section(build,xx,1.71,0,.13,2.09,2.27,aluminum,.062);
      section(build,xx+s*.088,2.14,-.536,.068,.91,.88,cabGlass,.031);
      section(build,xx+s*.088,2.14,.536,.068,.91,.88,cabGlass,.031);
      section(build,xx+s*.09,1.10,0,.087,.174,2.25,stripe,.019);
      for (const z of [-.82,.82]){
        section(build,xx+s*.134,1.13,z,.061,.236,.306,s>0?warmLamp:mats.red,.033);
      }
      section(build,xx+s*.123,2.75,0,.063,.297,.99,railDark,.025);
      faceTexture(build,deep?'L':'A',xx+s*.163,2.751,0,.81,.256,{bg:deep?'#434060':'#275b83',color:'#f5ebd5',font:'bold 78px Arial',lit:1.04},s*Math.PI/2);
      section(build,xx+s*.178,.55,0,.25,.26,.41,railDark,.06);
    }
  }
  const lead=offsets[2]+length*.5;
  for(const z of [-.82,.82]){
    const sprite=aura(group,lead+.11,1.13,z,1.15,'#fff0c8',.49);
    sprite.material.clippingPlanes=[new T.Plane(new T.Vector3(axis==='x'?1:0,0,axis==='z'?1:0),axis==='x'?25:16.93),
      new T.Plane(new T.Vector3(axis==='x'?-1:0,0,axis==='z'?-1:0),axis==='x'?25:16.93)];
  }
  const pools=new T.Group();
  const lights=new Builder(pools);
  pool(lights,lead+3.18,.213,0,8.19,3.30,'#fff4bf',.42);
  for (const z of [-.68,.68]) pool(lights,lead+3.65,.219,z,8.59,1.12,'#d9e7fe',.31);
  lights.flush();
  for(const mesh of pools.children) mesh.material=material(mesh.material);
  group.add(pools);

  // Faint volumetric beam, narrow at the lamp face and broad in the tunnel haze.
  const volume = new T.ConeGeometry(1.06,6.40,12,1,true);
  const beamMat = new T.ShaderMaterial({transparent:true, depthWrite:false, blending:T.AdditiveBlending, side:T.FrontSide, clipping:true,
    clippingPlanes:material(aluminum).clippingPlanes,
    vertexShader:`
      varying float vPos;
      #include <clipping_planes_pars_vertex>
      void main() {
        vPos=clamp(position.y*.15625+.5,0.,1.);
        vec4 mvPosition=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*mvPosition;
        #include <clipping_planes_vertex>
      }`,
    fragmentShader:`
      varying float vPos;
      #include <clipping_planes_pars_fragment>
      void main(){
        #include <clipping_planes_fragment>
        gl_FragColor=vec4(.55,.68,.79,pow(vPos,2.3)*.024);
      }`
  });
  for (const z of [-.77,.77]){
    const beam=new T.Mesh(volume,beamMat);
    beam.rotation.z=Math.PI/2;
    beam.position.set(lead+3.19,1.03,z);
    beam.scale.z=.65;
    group.add(beam);
  }
  build.flush();
  for(const set of doorSets.values()){
    for(const panel of set.panels){
      const mesh=new T.InstancedMesh(panel.geometry,panel.material,set.positions.length);
      mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      mesh.frustumCulled=false;
      mesh.receiveShadow=true;
      mesh.castShadow=!panel.material.transparent;
      set.meshes.push(mesh);
      group.add(mesh);
    }
  }
  const matrix=new T.Matrix4();
  let lastOpen=-1;
  function animateDoors(open){
    if(open===lastOpen) return;
    lastOpen=open;
    for(const set of doorSets.values()){
      for(const [index,base] of set.positions.entries()){
        matrix.makeTranslation(base+set.direction*.68*open,0,set.z);
        for(const mesh of set.meshes) mesh.setMatrixAt(index,matrix);
      }
      for(const mesh of set.meshes) mesh.instanceMatrix.needsUpdate=true;
    }
  }
  return {group, animateDoors, doorPos};
}

export function expressState(t) {
  const phase=mod(t,32);
  const direction=t<32?1:-1;
  const arrival=smooth(1.15,11.8,phase);
  const departure=smooth(25.4,31.85,phase);
  const offset=mix(-45,0,arrival)+45*departure;
  const open=smooth(13.0,14.45,phase)*(1-smooth(23.45,25.0,phase));
  return { phase, direction, x:direction*offset, open };
}

export function makeTrains(root) {
  const main=train(root,'x',false);
  const deep=train(root,'z',true);
  const update=(t) => {
    const state=expressState(t);
    const approaching=state.phase>1.15&&state.phase<31.85;
    main.group.visible=approaching;
    main.group.position.set(state.x,TRACK+.09,RAIL_Z);
    main.group.rotation.y=state.direction===1?0:Math.PI;
    main.animateDoors(state.open);
    const lowTime=mod(t+28,32);
    const north=t>=4&&t<36?1:-1;
    const lowArrival=smooth(2.0,12.0,lowTime), lowDeparture=smooth(19.5,29.3,lowTime);
    deep.group.visible=lowTime>2&&lowTime<29.3;
    deep.group.rotation.y=-north*Math.PI/2;
    deep.group.position.set(DEEP_X,DEEP+.09,north*(mix(-31,1.91,lowArrival)+31.0*lowDeparture));
    const open=smooth(12.7,13.8,lowTime)*(1-smooth(18.0,19.3,lowTime));
    deep.animateDoors(open);
  };
  return {update, doorPos:main.doorPos};
}
