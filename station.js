import { T, Builder, mats, solid, textured, bricks, glow, sign, pool, aura, clamp, mix, random, pick, mod } from './scene-kit.js';

export const HALL = -5.48;
export const PLATFORM = -11.04;
export const TRACK = -11.70;
export const DEEP = -17.62;
export const RAIL_Z = 7.02;
export const DEEP_X = 13.84;
export const ENTRANCE = { top:-21.05, bottom:-8.72, y1:.207, y2:HALL, stairZ:14.04, escalatorZ:11.80 };
export const TRANSFER = { top:8.26, bottom:20.28, y1:HALL, y2:PLATFORM, stairZ:13.81, escalatorZ:11.82 };

const palette = {
  tile: textured('#c1c6bf',bricks(19,[128,143,142],13,27,true),.023,.66),
  cream: textured('#d7d5bc',bricks(18,[148,151,142],10,18,true),.028,.62),
  green: solid('#314b4e',.54,.24),
  enamel: solid('#4d747d',.50,.22),
  band: solid('#636e70',.57,.28),
  edge: solid('#736a5a',.86),
  coarse: solid('#554c47',.93),
  gravel: solid('#363a40',.98),
  tie: solid('#514748',.92),
  beam: solid('#2a3542',.66,.43),
  rust: solid('#9a553e',.68,.31),
  clay: solid('#845e47',.83),
  conduit: solid('#55617d',.62,.45),
  rubber: solid('#252c31',.85),
  steel: solid('#9aa6ac',.43,.75),
  screen: glow('#70d6e7',1.2),
  route: glow('#efb476',.48),
  white: solid('#bdc3c3',.69),
  ad: solid('#223137'),
  blue: solid('#263e6c',.66),
};

const stoneChip = new T.IcosahedronGeometry(1,0);
const rock = new T.MeshStandardMaterial({color:'#ffffff', roughness:.98, side:T.DoubleSide});
rock.userData.receiveShadow = false;
rock.onBeforeCompile = (shader) => {
  shader.vertexShader = shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vRockPosition;');
  shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvRockPosition = position;');
  shader.fragmentShader = shader.fragmentShader.replace('#include <common>',`
    #include <common>
    varying vec3 vRockPosition;
    float hashRock(vec3 p) { return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453123); }
    float noiseRock(vec3 p) {
      vec3 i=floor(p), f=fract(p);
      f=f*f*(3.-2.*f);
      return mix(mix(mix(hashRock(i),hashRock(i+vec3(1,0,0)),f.x),mix(hashRock(i+vec3(0,1,0)),hashRock(i+vec3(1,1,0)),f.x),f.y),
        mix(mix(hashRock(i+vec3(0,0,1)),hashRock(i+vec3(1,0,1)),f.x),mix(hashRock(i+vec3(0,1,1)),hashRock(i+vec3(1,1,1)),f.x),f.y),f.z);
    }`);
  shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec3 p=vRockPosition;
    float coarse=noiseRock(p*vec3(1.18,2.65,1.04));
    float fine=noiseRock(p*7.9);
    float dust=noiseRock(p*31.4);
    float low=noiseRock(p*vec3(.23,.49,.21));
    float y=p.y+sin(p.x*.193+p.z*.133)*.39+sin(p.z*.46+p.x*.16)*.16+(coarse-.5)*.20;
    float band=sin(y*2.3+(low-.5)*1.4);
    float thin=sin(y*9.0+(fine-.5)*1.15);
    vec3 layer=mix(vec3(.077,.054,.038),vec3(.205,.138,.091),smoothstep(-.56,.81,band));
    layer=mix(layer,vec3(.090,.099,.110),smoothstep(.43,.94,sin(y*.93))*.65);
    layer=mix(layer,vec3(.231,.181,.121),smoothstep(.82,.98,thin)*.48);
    float chips=smoothstep(-.36,.75,fine)*(.68+.48*coarse)+dust*.27;
    float seams=smoothstep(.05,.21,abs(sin(p.x*2.18+p.z*1.12+p.y*.94+low*4.)))*.145+.855;
    diffuseColor.rgb *= layer * chips * seams;
  `);
};

function rockPanel(b, width, height, origin, horizontal, vertical, normal, amplitude=.19, step=.56) {
  const columns = Math.max(2, Math.ceil(width/step));
  const rows = Math.max(2, Math.ceil(height/step));
  const positions = [], uv = [], indices = [];
  for(let j = 0; j <= rows; j++) {
    const v=j/rows;
    for(let i = 0; i <= columns; i++) {
      const u=i/columns;
      const ripple=Math.sin(i*1.391+j*1.21)*Math.cos(j*1.12-i*.52)*.52+Math.sin(i*.72-j*1.64)*.29+(random()-.5)*.68;
      const edge=(j===0||j===rows||i===0||i===columns) ? .45 : 1;
      const dx= amplitude*ripple*edge;
      const dv=(i===0||i===columns||j===0||j===rows) ? 0 : (random()-.5)*.22;
      const du=(i===0||i===columns||j===0||j===rows) ? 0 : (random()-.5)*.31;
      const point=origin.map((x,a)=>x+horizontal[a]*(u*width+du)+vertical[a]*(v*height+dv)+normal[a]*dx);
      positions.push(...point);
      uv.push(u,v);
      if(i<columns&&j<rows){
        const q=j*(columns+1)+i;
        indices.push(q,q+1,q+columns+1,q+1,q+columns+2,q+columns+1);
      }
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  b.shape(geo,rock,0,0,0,1,1,1,0,0,0,true);
}

function rockVolume(b, xmin,xmax,ymin,ymax,zmin,zmax, options={}) {
  const { texturedTop=true, cut=.24 }=options;
  const w=xmax-xmin, h=ymax-ymin, d=zmax-zmin;
  rockPanel(b,w,h,[xmin,ymin,zmax],[1,0,0],[0,1,0],[0,0,1],cut);
  rockPanel(b,w,h,[xmax,ymin,zmin],[-1,0,0],[0,1,0],[0,0,-1],cut);
  rockPanel(b,d,h,[xmax,ymin,zmax],[0,0,-1],[0,1,0],[1,0,0],cut);
  rockPanel(b,d,h,[xmin,ymin,zmin],[0,0,1],[0,1,0],[-1,0,0],cut);
  if(texturedTop) rockPanel(b,w,d,[xmin,ymax,zmax],[1,0,0],[0,0,-1],[0,1,0],cut*.46,.79);
  rockPanel(b,w,d,[xmin,ymin,zmin],[1,0,0],[0,0,1],[0,-1,0],cut,.79);
}

function geology(b) {
  rockVolume(b,-24.93,24.93,-19.18,-18.14,-16.96,16.97,{ cut:.52 });
  rockVolume(b,-24.95,24.96,-18.37,-.65,-16.91,1.98,{ cut:.33 });
  rockVolume(b,-24.95,5.06,-18.30,-12.05,1.92,16.88,{ cut:.38 });
  rockVolume(b,21.17,24.94,-18.30,-12.05,1.92,16.94,{ cut:.29 });
  rockVolume(b,4.90,21.21,-13.56,-12.04,1.96,16.85,{ cut:.29 });
  rockVolume(b,23.08,24.94,-5.29,-.64,2.05,9.22,{ cut:.25 });
  rockVolume(b,-24.94,-23.09,-5.29,-.64,2.09,7.04,{ cut:.24 });
  rockVolume(b,6.02,21.18,-18.29,-13.54,1.92,3.89,{ cut:.35 });
  for(let i=0;i<27;i++){
    const x=-24.4+i*1.85;
    const zz=16.63+random()*.18;
    if(x>5.3&&x<21.15) continue;
    for (let j=0;j<4;j++) {
      const y=-12.48-random()*5.45;
      b.ball(pick([palette.coarse,palette.clay,palette.gravel]),x+(random()-.5)*1.44,y,zz,.25+random()*.39,.10+random()*.20,.27+random()*.25);
    }
  }
  for (let i=0;i<30;i++) {
    const z=-16+i*.575, y=-1.41-random()*16.6;
    b.ball(pick([palette.coarse,palette.clay,palette.gravel]),24.85,y,z,.18+random()*.19,.10+random()*.20,.26+random()*.25);
  }
  const gaskets=solid('#292b2b',.77,.3);
  for (const [z,y,diameter,material] of [[-10.4,-4.1,.42,palette.rust],[-7,-6.75,.29,palette.conduit],[-3.35,-8.22,.33,palette.iron??mats.iron],[-12.00,-11.72,.23,palette.rust]]) {
    b.tube(material,[[24.98,y-.37,z-1.07],[25.02,y-.05,z-.56],[25.03,y,z],[25.07,y,z+1.2],[25.05,y-.44,z+2.31]],diameter,18);
    for (const dz of [0,.73,1.23]){
      b.pipe(gaskets,[25.035,y,z+dz-.065],[25.037,y,z+dz+.065],diameter*1.23);
    }
    b.pipe(palette.rust,[24.54,y,z+1.2],[25.32,y,z+1.2],diameter*.95);
    b.pipe(mats.black,[25.30,y,z+1.2],[25.33,y,z+1.2],diameter*.73);
  }
  for(let i=0;i<7;i++){
    b.tube(i%3===0?palette.conduit:mats.cable,[[25.05,-2.36-i*.127,-15.88],[25.07,-2.76-i*.127,-11.1],[25.05,-2.56-i*.127,-3.5],[25.04,-3.14-i*.127,2.7],[25.08,-3.24-i*.127,7.26]],.034,30);
  }
  for(const z of [-14,-10.5,-6.1,-.8,2.9]){
    b.box(mats.iron,25.02,-3.07,z,.13,1.20,.11);
  }
  for(const [mx,my] of [[-19,-13.2],[-11,-16.2],[-4,-14.3],[23.2,-15.1]]){
    b.tube(palette.rust,[[mx-1.4,my-.16,16.83],[mx-.35,my,16.92],[mx+.83,my,16.96],[mx+1.61,my-.64,16.96]],.095,16);
  }
}

function floorPlate(b, x, y, z, w, d, edge=true, depth=.47) {
  b.box(mats.base,x,y-depth/2,z,w,depth,d);
  b.box(mats.floor,x,y-.018,z,w,.049,d);
  if(edge) {
    b.box(palette.beam,x,y-depth+.058,z+d/2+.018,w,.145,.11);
    b.box(palette.edge,x,y-.080,z+d/2+.014,w,.105,.118);
    for(let i=0;i<Math.floor(w/.64);i++){
      const xx=x-w/2+.18+i*.64;
      const len=.17+random()*.40;
      b.box(pick([palette.gravel,palette.coarse,palette.edge]),xx,y-.24-random()*.09,z+d/2+.017,len,.036+random()*.075,.11+random()*.11);
    }
  }
}

function wall(b, x, z, y, w, h) {
  b.box(palette.tile,x,y+h/2,z,w,h,.58);
  for(const band of [.31,.62,h-.36]) {
    b.box(palette.green,x,y+band,z+.31,w,.162,.09);
    b.box(palette.white,x,y+band+.087,z+.37,w,.037,.035);
  }
  b.box(palette.beam,x,y+.09,z+.351,w,.174,.17);
}

function fixtures(b,root,x,y,z,width, color='#b4dcff', opacity=.30) {
  b.box(palette.beam,x,y,z,width+.20,.105,.29);
  b.box(mats.tube,x,y-.07,z,width,.059,.144,0,false);
  aura(root,x,y-.08,z,width*.68,color,opacity);
}

function columns(b,y1,y2,z, xs) {
  for(const x of xs){
    const h=y2-y1;
    b.bevel(palette.green,x,(y1+y2)/2,z,.39,h,.37,.040);
    b.box(palette.enamel,x,y1+.22,z,.52,.44,.53);
    b.box(palette.band,x,y1+.49,z,.461,.110,.465);
    b.box(palette.band,x,y2-.14,z,.65,.25,.60);
    b.box(palette.white,x,y1+1.62,z+.197,.24,.22,.027);
  }
}

function beamGrid(b, y,z1,z2) {
  b.box(palette.beam,0,y,z2,49.25,.24,.41);
  b.box(palette.beam,0,y,z1,49.25,.21,.36);
  for(let i=0;i<11;i++) {
    const x=-23+i*4.60;
    b.box(palette.beam,x,y,(z1+z2)/2,.27,.25,z2-z1);
    b.box(palette.band,x,y-.17,z2,.48,.10,.44);
  }
}

function ticketHall(b,root) {
  floorPlate(b,0,HALL,6.50,49.65,8.45,false);
  floorPlate(b,-8.20,HALL,13.84,32.90,6.26);
  floorPlate(b,22.7,HALL,13.84,4.62,6.26);
  floorPlate(b,14.38,HALL,16.30,12.4,1.35);
  wall(b,0,2.3,HALL,47.0,4.56);
  columns(b,HALL,-.57,7.05,[-23.1,-11.5,-3.35,4.45,14.6,22.60]);
  beamGrid(b,-.77,2.75,7.82);
  for(const x of [-18.8,-11.3,-3.3,3.15,10.25,17.85,22.2]){
    fixtures(b,root,x,-.91,5.38,2.64);
    fixtures(b,root,x,-1.02,8.52,2.11);
    pool(b,x,HALL+.027,8.7,7.5,5.9,'#a4d5ff',.21);
  }
  for(const x of [-17.0,6.20,17.5]){
    b.bevel(palette.ad,x,-3.01,2.70,3.64,1.47,.19,.04);
    sign(b,x<0?'MERCER STREET':x<10?'↓  DOWNTOWN':'←  TRAINS',x,-3.02,2.81,3.47,1.24,
      {bg:'#25424b', color:'#d6edf3',sub:x<0?'MERCER  /  NIGHT SERVICE':'A   C   E   •   NIGHT SERVICE',lit:.65});
  }
  const bootX=-4.8, bootZ=5.08;
  b.bevel(palette.enamel,bootX,HALL+1.30,bootZ,4.12,2.61,1.80,.11);
  b.bevel(palette.beam,bootX,HALL+2.64,bootZ,4.36,.18,2.04,.06);
  b.box(palette.screen,bootX,HALL+1.67,bootZ+.93,3.36,.95,.054,0,false);
  for(const x of [bootX-1.53,bootX-.52,bootX+.56,bootX+1.53]) b.box(palette.beam,x,HALL+1.67,bootZ+.98,.07,1.00,.081);
  b.box(palette.white,bootX,HALL+1.24,bootZ+.99,3.6,.09,.30);
  sign(b,'TICKETS',bootX,HALL+2.43,bootZ+1.0,2.63,.31,{bg:'#293840',color:'#f0e9d4',lit:.77});
  pool(b,bootX,HALL+.034,bootZ+2.06,5.4,2.45,'#acddd8',.24);

  for (let i=0;i<8;i++){
    const x=-6.95+i*1.21,z=12.52;
    b.bevel(palette.steel,x,HALL+.50,z,.49,.98,.82,.065);
    b.box(palette.rubber,x,HALL+.98,z,.44,.05,.74);
    b.box(i===7?mats.red:mats.green,x,HALL+.95,z+.42,.17,.065,.035,0,false);
    for(let j=0;j<3;j++){
      const ang=(j/3)*2*Math.PI+.27;
      b.pipe(palette.steel,[x+.264,HALL+.77,z],[x+.75,HALL+.77+Math.sin(ang)*.26,z+Math.cos(ang)*.41],.034);
    }
  }
  for(const z of [9.90,14.85]) {
    for(let i=0;i<6;i++) {
      const x=-7.65+i*1.83;
      b.box(palette.enamel,x,HALL+.55,z,1.71,.085,.07);
      b.column(palette.steel,x-.80,HALL+.51,z,.055,1.02);
    }
    b.box(palette.enamel,-3.1,HALL+1.0,z,10.62,.087,.08);
  }
  for(const x of [10.72,17.73,22.07]){
    b.bevel(palette.enamel,x,HALL+1.01,6.37,.83,2.02,.51,.076);
    b.box(palette.screen,x,HALL+1.42,6.648,.52,.46,.052,0,false);
    b.box(palette.rubber,x,HALL+.90,6.659,.33,.10,.055);
    b.box(palette.white,x,HALL+.62,6.66,.35,.10,.06);
  }
  fixtures(b,root,-1.92,-2.41,13.3,4.6,'#aad8ff',.27);
  sign(b,'FARE CONTROL',-1.91,-2.42,13.52,3.92,.52,{bg:'#25373f',color:'#e5f2ea',lit:.71});
  for (const z of [3.2,4.4,8.0]){
    b.pipe(palette.conduit,[-24.79,-1.15,z],[24.61,-1.15,z],.086);
    b.pipe(mats.cable,[-24.81,-1.32,z+.22],[24.50,-1.32,z+.22],.036);
  }
}

function stepsAndEscalator(b,root, config, escalators) {
  const {top,bottom,y1,y2,stairZ,escalatorZ}=config;
  const count=30, width=bottom-top, height=y1-y2;
  const dz = config === ENTRANCE ? 1.87 : 1.80;
  const depth=width/count;
  const rise=height/count;
  for(let i=0;i<count;i++){
    const x=top+(i+.5)*depth, y=y1-i*rise;
    b.box(mats.base,x,y-.15,stairZ,depth+.02,.30,dz);
    b.box(mats.floor,x,y-.020,stairZ,depth+.009,.044,dz-.025);
    b.box(palette.white,x+depth*.46,y+.006,stairZ,.030,.018,dz-.11);
  }
  const ewidth=1.22;
  for (const z of [escalatorZ-ewidth*.59,escalatorZ+ewidth*.59]){
    const line=[[top-.27,y1-.18,z],[top+.27,y1-.29,z],[bottom-.35,y2-.40,z],[bottom+.37,y2-.40,z]];
    b.tube(palette.beam,line,.225,26);
    b.pipe(palette.steel,[top-.12,y1+.20,z],[bottom+.10,y2+.10,z],.070);
    b.tube(palette.rubber,[[top-.66,y1+.43,z],[top-.30,y1+.85,z],[top+.50,y1+.76,z],[bottom-.51,y2+.82,z],[bottom+.37,y2+.79,z],[bottom+.75,y2+.49,z]],.075,30);
    for(let i=0;i<12;i++){
      const f=i/11, x=mix(top,bottom,f), y=mix(y1,y2,f);
      b.pipe(palette.steel,[x,y-.18,z],[x,y+.71,z],.048);
      if(i%3===0) b.box(mats.tube,x,y+.13,z,.086,.084,.07,0,false);
    }
  }
  for (const z of [stairZ-dz*.49,stairZ+dz*.49]) {
    b.pipe(palette.steel,[top,y1+.91,z],[bottom,y2+.91,z],.054);
    for(let i=0;i<=8;i++){
      const f=i/8,x=mix(top,bottom,f),y=mix(y1,y2,f);
      b.pipe(palette.enamel,[x,y-.09,z],[x,y+.91,z],.041);
    }
  }
  for(const [x,y] of [[top-.35,y1],[bottom+.34,y2]]){
    b.box(mats.iron,x,y-.044,escalatorZ,.70,.096,ewidth+.08);
    b.box(mats.yellow,x,y+.013,escalatorZ,.065,.026,ewidth);
  }
  const step = new T.InstancedMesh(new T.BoxGeometry(depth*.99,rise+.05,ewidth),palette.iron??mats.iron,count+1);
  const tread = new T.InstancedMesh(new T.BoxGeometry(.052,.019,ewidth-.019),mats.yellow,count+1);
  step.castShadow=true;
  step.receiveShadow=true;
  step.frustumCulled=false;
  tread.frustumCulled=false;
  root.add(step,tread);
  escalators.push((t) => {
    const matrix = new T.Matrix4();
    const phase=mod(t*2,1);
    for(let i=0;i<=count;i++){
      const f=(i+phase)/count;
      if(f>1) {
        matrix.makeScale(0,0,0);
        step.setMatrixAt(i,matrix);
        tread.setMatrixAt(i,matrix);
      } else {
        const xx=mix(top,bottom,f), yy=mix(y1,y2,f);
        matrix.makeTranslation(xx,yy-rise*.48,escalatorZ);
        step.setMatrixAt(i,matrix);
        matrix.makeTranslation(xx+depth*.42,yy+.023,escalatorZ);
        tread.setMatrixAt(i,matrix);
      }
    }
    step.instanceMatrix.needsUpdate=true;
    tread.instanceMatrix.needsUpdate=true;
  });
}

function rails(b, trackY, cx, cz, length, angle, ballast) {
  const cc=Math.cos(angle), ss=Math.sin(angle);
  const px=(u,v)=>cx+u*cc+v*ss;
  const pz=(u,v)=>cz-u*ss+v*cc;
  b.box(ballast,cx,trackY-.19,cz,length,.37,3.56,angle);
  for(let u=-length/2+.19;u<length/2;u+=.575){
    b.box(palette.tie,px(u,0),trackY+.008,pz(u,0),.18,.092,2.54,angle,false);
    for(const s of [-1,1]) b.box(palette.beam,px(u,s*.82),trackY+.067,pz(u,s*.82),.24,.043,.21,angle,false);
  }
  for(const d of [-.80,.80]){
    b.box(palette.steel,px(0,d),trackY+.107,pz(0,d),length,.14,.107,angle);
    b.box(palette.white,px(0,d),trackY+.185,pz(0,d),length,.023,.069,angle,false);
  }
  b.box(palette.green,px(0,-1.31),trackY+.095,pz(0,-1.31),length,.096,.08,angle,false);
  for(let i=0;i<450;i++){
    const u=(random()-.5)*length, v=(random()-.5)*3.47, scale=.039+random()*.095;
    b.shape(stoneChip,pick([palette.gravel,palette.coarse,palette.beam]),px(u,v),trackY-.012,pz(u,v),scale,scale*.46,scale*.87,0,u,0,false);
  }
}

function arch(b, x,y,z,radius,depth,axis='x',color=palette.band) {
  const segments=20;
  const plane=new T.TorusGeometry(radius,.27,6,segments,Math.PI);
  for(let i=0;i<Math.max(1,Math.round(depth/.37));i++){
    const u=i*.37-depth*.5;
    if(axis==='x') b.shape(plane,color,x+u,y,z,1,1,1,0,Math.PI/2,0);
    else b.shape(plane,color,x,y,z+u,1,1,1);
  }
  for(const side of [-1,1]){
    if(axis==='x') b.box(color,x,y-.9,z+side*radius,depth,1.8,.53);
    else b.box(color,x+side*radius,y-.9,z,.53,1.8,depth);
  }
}

function mainPlatform(b,root) {
  floorPlate(b,0,PLATFORM,12.73,49.65,8.43);
  floorPlate(b,0,TRACK-.28,5.86,49.76,6.18,false,.25);
  wall(b,0,3.1,PLATFORM- .70,49.65,5.63);
  rails(b,TRACK,0,RAIL_Z,49.95,0,palette.gravel);
  b.box(palette.rubber,0,PLATFORM-.152,8.49,49.7,.32,.104);
  b.box(mats.yellow,0,PLATFORM+.012,8.67,49.55,.029,.48,0,false);
  for(let i=0;i<131;i++){
    const x=-24.64+i*.378;
    for(const z of [8.55,8.77]) b.ball(palette.edge,x,PLATFORM+.038,z,.054,.022,.054,false);
  }
  for(const x of [-22,-15,-8,0,8,15,22]){
    fixtures(b,root,x,HALL-.61,9.36,2.68,'#b0d5ff',.25);
    pool(b,x,PLATFORM+.031,10.73,8.0,6.0,'#a1d4ff',.23);
  }
  columns(b,PLATFORM,HALL-.51,15.2,[-23.28,-16.5,-9.5,-2.67,4.30,22.65]);
  beamGrid(b,HALL-.54,4.37,11.29);
  for (let x=-18;x<20;x+=9){
    sign(b,'MERCER ST',x,PLATFORM+2.70,3.48,4.32,.64,{bg:'#233e45',color:'#e4dfce',sub:'DOWNTOWN & BROOKLYN',lit:.66});
  }
  for(const x of [-23.9,23.9]){
    arch(b,x,TRACK+1.49,RAIL_Z,2.05,1.52,'x',palette.beam);
    for(const z of [3.35,8.91]){
      b.pipe(palette.green,[x-1.04,TRACK+.55,z],[x+1.04,TRACK+.55,z],.14);
      b.box(palette.coarse,x,TRACK+.96,z,.62,.24,.36);
    }
    b.box(mats.blue,x,TRACK+2.45,4.48,.049,.29,.30,0,false);
    aura(root,x,TRACK+2.43,4.47,.75,'#8dbbff',.34);
  }
  for (const x of [-17.6,-10.4,-2.7,4.86,22.1]) {
    b.bevel(palette.enamel,x,PLATFORM+.66,14.26,2.13,.145,.52,.043);
    b.bevel(palette.enamel,x,PLATFORM+.98,14.52,2.16,.46,.075,.041);
    for (const dx of [-.73,.73]) b.box(palette.beam,x+dx,PLATFORM+.31,14.29,.132,.63,.41);
    b.box(mats.iron,x,PLATFORM+.50,14.28,2.04,.096,.37);
  }
  for (const x of [-11.14,2.79,22.4]){
    b.box(palette.beam,x,HALL-.85,12.82,3.75,.52,.23);
    sign(b,x===22.4?'EXIT ↑':'A   EXPRESS',x,HALL-.84,12.95,3.58,.42,{bg:'#19252e',color:'#e2e2d5',sub:x===22.4?'MERCER STREET':'DOWNTOWN',lit:.67});
    b.pipe(palette.steel,[x-1.40,HALL-.55,12.85],[x-1.40,HALL-.91,12.85],.033);
  }
  for(const z of [4.02,8.24]) {
    b.tube(palette.rust,[[-24.82,-6.46,z],[-16,-6.39,z],[0,-6.37,z],[15,-6.53,z],[24.82,-6.50,z]],.087,32);
    for(let i=0;i<4;i++) b.pipe(i%2?mats.cable:palette.conduit,[-24.81,-6.68-i*.102,z+i*.04],[24.82,-6.68-i*.102,z+i*.04],.027);
  }
}

function deepTrack(b,root) {
  floorPlate(b,DEEP_X+2.94,DEEP+.42,9.58,4.52,14.63);
  rails(b,DEEP,DEEP_X,0,33.9,Math.PI/2,palette.gravel);
  b.box(mats.yellow,DEEP_X+.98,DEEP+.45,9.55,.127,.035,14.75,0,false);
  const cold=glow('#a4bdeb',1.65);
  b.box(palette.beam,DEEP_X+1,DEEP+3.87,9.84,9.85,.23,14.22);
  for(const z of [3.1,9.2,16.36]){
    arch(b,DEEP_X,DEEP+1.61,z,2.25,.45,'z',palette.beam);
    b.box(cold,DEEP_X+2.56,DEEP+3.20,z,.094,.063,1.42,0,false);
    aura(root,DEEP_X+2.56,DEEP+3.20,z,1.35,'#91a7ff',.38);
    pool(b,DEEP_X+2.60,DEEP+.46,z,4.71,5.83,'#89a8ff',.25);
  }
  b.box(palette.tile,DEEP_X+5.34,DEEP+1.99,10.18,.36,3.14,13.53);
  b.box(palette.blue,DEEP_X+5.13,DEEP+1.09,10.18,.082,.21,13.55);
  for(const z of [5.99,11.88,15.11]){
    sign(b,'CROSSTOWN',DEEP_X+5.10,DEEP+2.42,z,2.62,.46,{bg:'#202846',color:'#d1dcff',sub:'L  •  LOWER LINE',lit:.82},-Math.PI/2);
    b.box(palette.iron??mats.iron,DEEP_X+3.11,DEEP+.92,z,.083,1.2,.083);
    b.box(mats.red,DEEP_X+3.11,DEEP+1.43,z+.05,.173,.204,.096,0,false);
  }
  for(let i=0;i<5;i++){
    b.tube(i===0?palette.rust:palette.conduit,[[8.2,DEEP+3.16-i*.11,16.96],[8.4,DEEP+3.16-i*.11,13.1],[8.71,DEEP+3.12-i*.11,8.45],[8.67,DEEP+2.95-i*.11,3.81]],i===0?.12:.045,22);
  }
  sign(b,'L',9.71,DEEP+2.67,16.96,.89,.80,{bg:'#4c485d',color:'#f4edff',font:'bold 89px Arial',lit:.74});
  // Emergency staircase between the two platform levels.
  for(let i=0;i<23;i++){
    const x=8.88+i*.135, y=PLATFORM-.21-i*.267, z=12.04-i*.306;
    b.box(palette.beam,x,y,z,1.16,.132,.33);
    b.box(palette.steel,x,y+.077,z+.127,1.15,.038,.040);
  }
  for(const sx of [-.55,.55]){
    b.pipe(palette.steel,[8.88+sx,PLATFORM+.78,12.10],[11.85+sx,DEEP+1.36,5.30],.042);
    for(let i=0;i<6;i++) {
      const f=i/5, x=mix(8.88,11.85,f)+sx,y=mix(PLATFORM,DEEP+.58,f),z=mix(12.10,5.3,f);
      b.pipe(palette.steel,[x,y-.16,z],[x,y+.80,z],.038);
    }
  }
}

export function makeStation(root) {
  const b=new Builder(root);
  const escalators=[];
  geology(b);
  ticketHall(b,root);
  mainPlatform(b,root);
  deepTrack(b,root);
  stepsAndEscalator(b,root,ENTRANCE,escalators);
  stepsAndEscalator(b,root,TRANSFER,escalators);
  b.flush();
  return (t) => escalators.forEach(update => update(t));
}
