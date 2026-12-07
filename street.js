import { T, Builder, mats, solid, textured, bricks, glow, sign, pool, aura, pick, random } from './scene-kit.js';

const colors = {
  black: mats.black,
  cream: solid('#b8a995'), stone: solid('#85746a'), lime: solid('#384a44'), curtain: solid('#282225'),
  door: solid('#1c2428', .58, .18), darkglass: solid('#202b35', .29, .34), lampPole: solid('#343635', .54, .48),
  tree: solid('#555047'), branch: solid('#2e2a26'), cross: solid('#999c94'), curb: solid('#999591'),
  red: solid('#5b2d2b'), shade: solid('#313942'), copper: solid('#665043'), skylight: solid('#425861', .32, .28),
  window: ['#ffd89b','#ffd19a','#d5e2d7','#f5c47d','#e9a874','#abc8c8'].map((c, i) => glow(c, .28 + i * .09)),
  leaves: ['#263425','#48553d','#4e492e','#3c4634'].map(c => solid(c)),
  awning: solid('#804844', .93), stripe: solid('#d4ba98', .9), dress: solid('#20343a', .78),
};

const warm = '#ffc37d';
const cream = '#ffe2ab';
const buildingSpecs = [
  {x:-20.25, w:8.7, h:8.2, d:9.9, stone:[122,72,61], trim:colors.stone, name:'LATE EDITION', shop:'BOOKS & NEWS', kind:'brick', count:3, sign:'#252b35'},
  {x:-11.2, w:8.6, h:12.8, d:10.7, stone:[105,70,59], trim:colors.cream, name:'MERCER HOTEL', shop:'LOBBY  •  BAR', kind:'hotel', count:3, sign:'#3c2529'},
  {x:-1.65, w:10.0, h:10.25, d:9.3, stone:[117,113,92], trim:colors.stone, name:'CORNER DELI', shop:'GROCERIES  •  OPEN 24 HRS', kind:'deli', count:4, sign:'#28483d'},
  {x:19.85, w:9.0, h:10.6, d:9.55, stone:[133,85,66], trim:colors.stone, name:'LANTERN COFFEE', shop:'ESPRESSO & BAKERY', kind:'cafe', count:3, sign:'#4b2f2b'},
];

function facadeWindow(b, x, y, z, angle, trim, scale, arch, lit) {
  const cc = Math.cos(angle), ss = Math.sin(angle);
  const p = (u, n) => [x + u * cc + n * ss, z - u * ss + n * cc];
  const width = scale * .99, height = 1.08 * scale;
  function fragment(material, u, v, n, w, h, d) {
    const [xx, zz] = p(u, n);
    b.box(material, xx, y + v, zz, w, h, d, angle);
  }
  fragment(colors.door, 0, 0, .025, width + .16, height + .17, .10);
  fragment(lit || colors.darkglass, 0, .015, .087, width - .07, height - .10, .035);
  fragment(colors.door, 0, 0, .118, .045, height, .042);
  fragment(colors.door, 0, .15 * height, .122, width, .041, .04);
  fragment(trim, 0, -height/2 - .05, .16, width + .29, .12, .36);
  fragment(trim, 0, height/2 + .075, arch ? .18 : .10, width + .23, .14, .19);
  if (arch) {
    fragment(trim, 0, height/2 + .16, .145, .21, .11, .18);
    for (const s of [-1,1]) fragment(trim, s * (width/2 + .049), .02, .075, .082, height + .04, .12);
  }
  if (lit && random() < .53) {
    const offset = (random() > .5 ? 1 : -1) * width * .30;
    fragment(colors.curtain, offset, 0, .115, width * .18, height * .86, .028);
    fragment(colors.door, .04, -height * .33, .128, width * .56, height * .18, .03);
  }
}

function shopfront(b, root, spec, x, z) {
  const {w, name, shop, kind } = spec;
  const frame = kind === 'deli' ? colors.lime : kind === 'hotel' ? colors.red : colors.door;
  b.bevel(frame, x, 1.31, z + .085, w-.33, 2.40, .23, .02);
  b.box(colors.black, x, 1.17, z + .215, w-.88, 1.77, .12);
  b.box(colors.window[0], x, 1.22, z + .284, w-.95, 1.68, .025);
  for (let i = 0; i < 6; i++) {
    const pos = x - (w-.92)/2 + i*(w-.92)/5;
    b.box(frame, pos, 1.20, z+.35, i === 0 || i === 5 ? .18 : .105, 1.81, .15);
    if (i < 5) {
      const xx = pos + (w-.92)/10;
      b.box(colors.curtain, xx, .55, z+.305, (w-.92)/5 - .16, .30, .025);
      b.box(colors.stone, xx, .9, z+.313, (w-.92)/5 - .25, .065, .035);
      if (i !== 2) {
        for (let k = 0; k < 4; k++) {
          const color = pick([colors.dress,colors.copper,colors.red,colors.lime,colors.cream]);
          b.box(color, xx - .46 + .28*k, 1.01, z+.323, .10 + random()*.1, .12+random()*.21, .018);
        }
      } else b.box(colors.cream, xx+.32, 1.11, z+.38, .048, .27, .035);
    }
  }
  b.box(frame, x, 1.74, z+.344, w-.73, .080, .14);
  b.box(frame, x, 2.20, z+.26, w-.52, .54, .26);
  sign(b, name, x, 2.22, z+.403, w-.78, .48, { bg:spec.sign, sub:shop, font:'bold 51px Georgia', edge:'#c9a571', lit:.59 });
  b.box(spec.trim, x, 2.57, z+.23, w+.16, .18, .48);
  b.box(colors.stone, x, .25, z+.29, w-.68, .13, .55);
  pool(b, x, .237, z+1.36, w+1.2, 4.5, warm, .40);
  if (kind === 'cafe' || kind === 'deli') {
    const count = Math.ceil(w/.32);
    for (let i=0;i<count;i++) {
      const xx = x+(i-(count-1)/2)*.30;
      const material = i%2 ? (kind==='cafe' ? colors.awning : colors.lime) : colors.stripe;
      b.shape(new T.BoxGeometry(1,1,1), material, xx, 1.96, z+.76,.301,.065, .86,.27,0,0);
      b.box(material,xx,1.82,z+1.18,.301,.22,.07);
    }
  } else {
    for (const s of [-1,1]) {
      const xx=x+s*(w/2-.58);
      b.box(colors.iron ?? mats.iron,xx,1.67,z+.43,.107,.34,.15);
      b.box(mats.amber,xx,1.69,z+.52,.082,.22,.05,false);
      aura(root,xx,1.69,z+.55,.88,warm,.23);
    }
  }
}

function rooftop(b, spec, x, roof, z) {
  const {w, d, kind} = spec;
  b.box(mats.roof,x,roof,z,w+.22,.18,d+.18);
  for (const side of [-1,1]) {
    b.box(spec.trim,x,roof+.24,z+side*(d/2-.08),w+.36,.54,.23);
    b.box(spec.trim,x,roof+.26,z+side*(d/2-.08),w+.47,.11,.34);
    b.box(spec.trim,x+side*(w/2-.08),roof+.24,z,.23,.54,d+.21);
    b.box(spec.trim,x+side*(w/2-.08),roof+.26,z,.36,.11,d+.34);
  }
  for (let i=0;i<4;i++) {
    const xx=x+(random()-.5)*(w-1.4), zz=z+(random()-.5)*(d-1.4);
    b.bevel(colors.shade,xx,roof+.34,zz,1.10,.60,.72,.06);
    b.box(mats.steel,xx,roof+.66,zz,1.12,.065,.76);
    for (let slat=0;slat<5;slat++) b.box(colors.door,xx,roof+.20+.075*slat,zz+.37,.85,.024,.025);
  }
  b.box(spec.trim,x-w*.30,roof+.67,z-d*.30,1.18,1.34,1.06);
  b.box(mats.iron,x-w*.30,roof+1.36,z-d*.30,1.27,.16,1.20);
  if (kind === 'hotel') {
    const cx=x+1.83, cz=z-1.52;
    for (const xx of [-.83,.83]) for (const zz of [-.83,.83]) {
      b.pipe(mats.iron,[cx+xx,roof,cz+zz],[cx+xx*.86,roof+1.7,cz+zz*.86],.093);
      b.pipe(mats.iron,[cx+xx,roof+.15,cz+zz],[cx-xx*.85,roof+1.5,cz+zz],.048);
    }
    b.column(colors.copper,cx,roof+2.12,cz,1.18,1.87);
    b.shape(new T.ConeGeometry(1.26,.50,16),mats.iron,cx,roof+3.26,cz);
    for (let i=0;i<5;i++) b.column(mats.iron,cx,roof+1.28+i*.39,cz,1.199,.048);
    for(let i=0;i<24;i++){
      const angle=i*Math.PI/12;
      b.box(colors.tree,cx+Math.cos(angle)*1.182,roof+2.15,cz+Math.sin(angle)*1.182,.034,1.75,.027);
    }
    b.pipe(mats.steel,[cx+1.27,roof,cz-.35],[cx+1.27,roof+2.73,cz-.35],.039);
    b.pipe(mats.steel,[cx+1.27,roof,cz+.07],[cx+1.27,roof+2.73,cz+.07],.039);
    for (let y=.25;y<2.6;y+=.24) b.pipe(mats.steel,[cx+1.27,roof+y,cz-.35],[cx+1.27,roof+y,cz+.07],.022);
  } else {
    const cx=x+w*.20, cz=z-d*.29;
    b.pipe(mats.iron,[cx,roof,cz],[cx,roof+2.2,cz],.055);
    for(let i=0;i<4;i++) b.pipe(mats.steel,[cx-.60+.09*i,roof+1.46+i*.14,cz],[cx+.60-.09*i,roof+1.46+i*.14,cz],.027);
    b.ball(mats.red,cx,roof+2.20,cz,.066);
  }
}

function fireEscape(b, x, z, floors) {
  for (let i = 0; i < floors - 1; i++) {
    const y=3.05+i*1.86;
    b.box(mats.iron,x,y,z+.66,1.77,.072,1.15);
    for (let j = 0; j < 8; j++) {
      b.box(mats.steel,x-.83+j*.23,y+.34,z+1.24,.035,.66,.050);
      b.box(mats.iron,x-.83+j*.23,y+.056,z+.71,.038,.027,1.14);
    }
    b.box(mats.iron,x,y+.66,z+1.24,1.81,.077,.063);
    if (i < floors-2) {
      const offset = i%2 ? -.48 : .48;
      for(let j=0;j<9;j++){
        const f=j/9;
        b.box(mats.iron,x+offset*(1-2*f),y+.21+f*1.7,z+1.02-.28*f,.68,.052,.36);
      }
      for(const s of [-1,1]) b.pipe(mats.iron,[x+offset+s*.32,y+.22,z+1.09],[x-offset+s*.32,y+1.94,z+.82],.048);
    }
  }
}

function buildings(b, root) {
  for (const [index,spec] of buildingSpecs.entries()) {
    const {x,w,h,d,trim,kind,count} = spec;
    const front = index === 1 ? -5.96 : -6.28;
    const z=front-d/2;
    const body = textured('#f0e5dc',bricks(110+index,spec.stone,Math.ceil(h*4.3),Math.ceil(w*2.2)),.055);
    b.box(body,x,h/2+.23,z,w,h,d);
    b.box(trim,x,.51,z,w+.15,.50,d+.10);
    const floors=Math.floor((h-2.55)/1.68);
    const intervals=(h-2.53)/floors;
    for(let floor=0;floor<floors;floor++){
      const y=3.15+(floor+.22)*intervals;
      for(let win=0;win<count;win++){
        const xx=x+(win-(count-1)/2)*(w-.80)/count;
        const lit=random() < (floor<2?.72:.52) ? pick(colors.window):null;
        facadeWindow(b,xx,y,front,0,trim,1.04,kind==='hotel'||(floor===0&&kind!=='brick'),lit);
      }
      for (const side of [-1,1]) {
        const angle=side*Math.PI/2;
        for(let win=0;win<4;win++){
          const zz=z+(win-1.5)*(d-.60)/4;
          facadeWindow(b,x+side*w/2,y,zz,angle,trim,.92,kind==='hotel',random()<.41?pick(colors.window):null);
        }
      }
      for(let win=0;win<4;win++){
        const xx=x+(win-1.5)*w/4;
        facadeWindow(b,xx,y,z-d/2,Math.PI,trim,.85,false,random()<.38?pick(colors.window):null);
      }
      if(floor===0||floor===floors-1||kind==='deli') {
        b.box(trim,x,y-.82,z,w+.19,.092,d+.19);
      }
    }
    for (const side of [-1,1]) for (let i=0;i<17;i++){
      const y=2.78+i*(h-3.1)/17;
      b.box(trim,x+side*(w/2-.085),y,front+.036,i%2?.23:.35,.135,.15);
    }
    b.box(trim,x,h-.28,z,w+.30,.22,d+.39);
    b.box(trim,x,h-.12,z,w+.54,.16,d+.63);
    for(let i=0;i<Math.floor(w/.55);i++) b.box(trim,x-w/2+.27+i*.55,h-.48,front+.085,.16,.22,.28);
    shopfront(b,root,spec,x,front);
    rooftop(b,spec,x,h+.23,z);
    if(kind==='brick') fireEscape(b,x-w*.28,front,4);
    if(kind==='hotel'){
      b.box(colors.red,x+w*.47,6.76,front+.50,.78,4.16,.51);
      b.box(mats.amber,x+w*.47,6.76,front+.77,.714,4.07,.038,false);
      b.box(colors.red,x+w*.47,6.76,front+.80,.59,3.93,.047);
      for (const [i,ch] of [...'HOTEL'].entries()) {
        sign(b,ch,x+w*.47,8.11-i*.67,front+.831,.51,.56,{color:'#ffd7a8',bg:'#632b2e',font:'bold 79px Georgia',lit:1.3});
      }
      for(const h of [4.94,8.64]) b.pipe(mats.iron,[x+w*.47,h,front],[x+w*.47,h,front+.77],.064);
      aura(root,x+w*.47,7.12,front+.84,3.25,'#ff6941',.17);
    }
    if (kind === 'cafe') {
      const coffeeSide = 'NIGHT COFFEE';
      sign(b,coffeeSide,x+w/2+.038,3.03,z+1.33,5.10,.72,{color:'#efccaa',bg:'#493933',edge:'#ad8664',lit:.41},Math.PI/2);
    }
  }
  b.bevel(colors.shade,6.65,.90,-12.52,3.35,1.34,4.25,.10);
  b.box(mats.black,6.65,1.63,-12.52,3.55,.16,4.49);
  sign(b,'PARK',6.65,1.96,-10.36,2.7,.48,{bg:'#272c39',color:'#a5c5da',lit:.64});
  for (let i=0;i<6;i++) b.box(mats.iron,5.32+i*.53,.67,-10.37,.20,.47,.084);
}

function lamp(b, root, x, z, facing) {
  const px=x, pz=z+facing*.98;
  b.column(colors.lampPole,x,1.72,z,.064,3.08);
  b.bevel(colors.lampPole,x,.31,z,.36,.25,.36,.05);
  b.tube(colors.lampPole,[[x,3.15,z],[x,3.53,z+facing*.16],[px,3.59,pz-facing*.34],[px,3.49,pz]],.048,12);
  b.bevel(colors.lampPole,px,3.45,pz,.31,.16,.57,.07);
  b.bevel(mats.amber,px,3.364,pz,.20,.06,.40,.026,0,false);
  aura(root,px,3.36,pz,1.47,warm,.50);
  pool(b,px,.094,pz+facing*.8,7.6,7.2,warm,.55);
  pool(b,px,.244,z-facing*.55,5.80,2.5,warm,.35);
}

function tree(b,x,z,seed) {
  b.box(colors.copper,x,.254,z,1.61,.07,1.56);
  for(let i=0;i<7;i++) b.box(mats.iron,x-.64+i*.21,.303,z,.025,.04,1.47);
  b.tube(colors.branch,[[x,.30,z],[x+.06,1.24,z+.06],[x-.12,2.02,z],[x+.18,3.10,z-.20]],.088,12);
  for(let i=0;i<8;i++){
    const angle=i*Math.PI/4+seed, dx=Math.cos(angle), dz=Math.sin(angle), top=2.1+random()*.80;
    b.pipe(colors.branch,[x,1.45+random()*.50,z],[x+dx*.93,top,z+dz*.88],.033);
    for(let j=0;j<3;j++){
            const size=.26+random()*.36;
      const lx=x+dx*(.45+random()*.83), ly=top+random()*.57, lz=z+dz*(.44+random()*.73);
      b.ball(pick(colors.leaves),lx,ly,lz,size,size*.81,size*.92);
      for(let k=0;k<5;k++) {
        const cluster=.14+random()*.23;
        b.ball(pick(colors.leaves),lx+(random()-.5)*.74,ly+(random()-.4)*.63,lz+(random()-.5)*.70,cluster,cluster*.77,cluster*.90);
      }
    }
  }
}

function signal(b, root, x, z, yaw, pedestrian = false) {
  const housing = new T.Group();
  housing.position.set(x,0,z);
  housing.rotation.y = yaw;
  root.add(housing);
  const s = new Builder(housing, false);
  const back = new Builder(housing);
  back.column(colors.lampPole,0,1.66,0,.072,2.88);
  back.box(mats.iron,0,.26,0,.31,.12,.31);
  back.tube(colors.lampPole,[[0,2.53,0],[0,2.91,0],[.35,3.10,0],[1.0,3.10,0]],.051,12);
  back.bevel(mats.black,1.0,2.82,.04,.31,.83,.26,.045);
  const lamps = [];
  for (const [i,m] of [mats.red,mats.amber,mats.green].entries()) {
    const yy=3.06-i*.244;
    back.box(mats.black,1,yy+.076,.216,.218,.073,.185);
    const disk = s.ball(m,1,yy,.198,.087,.087,.045,false);
    const halo = aura(housing,1,yy,.24,.52,['#ff3729','#ffaf46','#40d882'][i],.45);
    back.ball(colors.darkglass,1,yy,.161,.085,.085,.027);
    lamps.push([disk,halo]);
  }
  const steps=[];
  if (pedestrian) {
    back.bevel(mats.black,.16,1.93,.13,.33,.31,.23,.032);
    steps.push(s.box(mats.red,.16,1.93,.258,.184,.125,.026,0,false));
    steps.push(s.box(mats.tube,.16,1.93,.258,.117,.163,.027,0,false));
  }
  back.flush();
  return {lamps, steps};
}

export function makeStreet(root) {
  const b=new Builder(root);
  b.box(mats.tar,0,-.105,1.53,50,.38,13.37);
  b.box(mats.tar,11.77,-.10,-11.08,6.36,.38,12.25);
  for(const [x,w] of [[-8.12,33.76],[20.0,10.0]]){
    b.box(mats.side,x,.024,-11.38,w,.37,11.24);
    b.bevel(colors.curb,x,.156,-5.19,w,.22,.28,.043);
  }
  for(const [x,z,w,d] of [[0,9.52,50,2.82],[0,16.13,50,1.74],[-23.00,13.18,4.0,4.5],[8.05,13.13,33.9,4.55]]){
    b.box(mats.side,x,.018,z,w,.38,d);
    b.box(mats.base,x,-.39,z,w,.46,d);
  }
  b.bevel(colors.curb,0,.139,8.16,50,.22,.28,.043);
  b.box(mats.base,0,-.42,1.53,50,.48,13.5);
  b.box(mats.iron,0,-.68,1.5,50,.15,13.6);
  for (const z of [-4.40,7.64]) {
    for(let i=0;i<16;i++){
      const x=-24+i*3.14;
      b.box(colors.door,x,.095,z,.58,.013,.37);
      for(let j=0;j<5;j++) b.box(mats.steel,x-.23+j*.112,.105,z,.024,.011,.30,false);
    }
  }
  for(const z of [.77,1.0]) {
    for(let i=0;i<14;i++){
      const x=-23.2+i*3.6;
      if(Math.abs(x-11.3)<3.4) continue;
      b.box(mats.yellow,x,.092,z,2.07,.016,.092,0,false);
    }
  }
  for(const z of [-3.6,6.20]){
    for(let i=0;i<16;i++){
      const x=-23.2+i*3.08;
      if(Math.abs(x-11.3)<3.35) continue;
      b.box(colors.cross,x,.095,z,1.44,.015,.076,0,false);
    }
  }
  for(let i=0;i<12;i++) {
    b.box(colors.cross,11.3,.098,-4.37+i*1.055,2.78,.018,.43,0,false);
    if(i<7) b.box(colors.cross,8.88+i*.90,.098,-6.25,.34,.018,2.02,0,false);
  }
  b.box(colors.cross,8.78,.105,4.04,.18,.014,5.65,0,false);
  b.box(colors.cross,13.93,.105,-2.19,.18,.014,5.7,0,false);
  for(const [x,z] of [[9.91,8.31],[12.77,8.31],[9.92,-5.16],[12.78,-5.16]]){
    b.box(mats.yellow,x,.27,z,.66,.045,.25,0,false);
    for(let i=0;i<5;i++) b.ball(colors.stone,x-.24+i*.12,.300,z,.035,.009,.032,false);
  }
  for(const [x,z] of [[-18.6,3.4],[-5.7,-3.55],[5.82,1.78],[18.4,6.11],[-24.1,1.4]]){
    b.column(colors.door,x,.098,z,.28,.024,false);
    for(let i=0;i<6;i++) b.box(mats.steel,x-.18+i*.067,.114,z,.012,.008,.27,0,false);
  }
  for (const x of [-22,-12,-2.7,6.8,19.2,24.1]) lamp(b,root,x,8.85,-1);
  for (const x of [-17.9,-6.7,3.89,16.6,22.8]) lamp(b,root,x,-5.43,1);
  for(const [x,z] of [[-24.1,9.9],[-5.02,14.5],[1.4,12.45],[16.95,12.92],[22.8,14.3],[-18.2,-5.75],[4.38,-5.82],[16.4,-5.65]]) tree(b,x,z,x);
  for(const [x,z] of [[-3,13.7],[4.7,15.0],[15.1,14.15],[23.45,10.2],[-16.1,-5.6]]){
    b.bevel(colors.copper,x,.58,z,1.92,.13,.53,.035);
    b.bevel(colors.copper,x,.94,z+.24,1.92,.39,.067,.033);
    for(const dx of [-.69,.69]) {
      b.box(mats.iron,x+dx,.40,z,.096,.34,.43);
      b.pipe(mats.iron,[x+dx,.53,z+.20],[x+dx,.99,z+.25],.032);
    }
  }
  for (const [x,z] of [[-22.8,-5.45],[20.7,-5.46],[-6.2,8.86],[7.1,9.31],[23.57,9.12]]) {
    b.column(mats.iron,x,.60,z,.234,.74);
    b.column(mats.steel,x,.989,z,.25,.093);
    b.column(mats.iron,x,1.047,z,.16,.067);
    for(let i=0;i<8;i++) b.box(colors.black??mats.black,x+Math.sin(i*Math.PI/4)*.226,.63,z+Math.cos(i*Math.PI/4)*.226,.032,.55,.034);
  }
  for (const [x,z] of [[-2.55,8.72],[17.7,8.78],[-15,-5.53]]) {
    b.column(colors.red,x,.52,z,.115,.50);
    b.ball(colors.red,x,.81,z,.14,.11,.14);
    b.pipe(colors.red,[x-.21,.57,z],[x+.21,.57,z],.064);
    b.column(mats.steel,x,.845,z,.044,.070);
  }
  for(const [x,z] of [[7.62,9.19],[13.34,9.18],[-20.8,9.05],[14.75,-5.56]]) {
    b.column(mats.iron,x,1.33,z,.038,2.19);
    sign(b,'MERCER ST',x,2.37,z,1.03,.25,{bg:'#234637',color:'#dbe8cb',lit:.19});
    sign(b,'WALK',x,2.04,z, .36,.25,{bg:'#283c36',color:'#cce3d2',lit:.20});
  }
  const entranceX=-20.2;
  for (const z of [10.77,15.38]) {
    for(let i=0;i<16;i++){
      const x=entranceX+i*.72;
      b.pipe(mats.iron,[x,.21,z],[x,1.16,z],.043);
      b.box(mats.iron,x,.32,z,.15,.24,.14);
    }
    b.pipe(mats.steel,[entranceX,1.16,z],[-9.42,1.16,z],.058);
    b.pipe(mats.iron,[entranceX,.82,z],[-9.45,.82,z],.040);
  }
  for(const z of [10.50,15.62]){
    b.column(mats.iron,-20.72,1.12,z,.073,1.76);
    b.ball(mats.green,-20.72,2.06,z,.161);
    aura(root,-20.72,2.06,z,.72,'#62eab0',.49);
  }
  b.bevel(mats.iron,-21.04,1.50,15.60,.15,.58,1.33,.04);
  sign(b,'SUBWAY',-20.949,1.50,15.60,1.20,.45,{bg:'#223435',color:'#eaf0e0',sub:'A   C   E',lit:.71},Math.PI/2);
  sign(b,'MERCER ST  /  SUBWAY',-17.02,.78,15.51,4.56,.49,{bg:'#253534',color:'#f3efe0',font:'bold 42px Arial',lit:.52});
  // Curbside shelter, backlit map and glass panels.
  const sx=-5.58, sz=10.04;
  const glass = new T.MeshPhysicalMaterial({ color:'#74909b', opacity:.26, transparent:true, depthWrite:false, roughness:.22, metalness:.22, side:T.DoubleSide });
  for(const x of [sx-1.8,sx+1.8]) for(const z of [sz-.61,sz+.62]) b.pipe(mats.iron,[x,.22,z],[x,2.38,z],.063);
  b.bevel(mats.iron,sx,2.38,sz,3.87,.15,1.55,.06);
  b.box(mats.tube,sx,2.29,sz,2.72,.037,.065,0,false);
  b.box(glass,sx,1.27,sz+.65,3.50,1.82,.045,0,false);
  b.box(glass,sx-1.79,1.27,sz, .040,1.82,1.26,0,false);
  b.box(colors.copper,sx, .60, sz+.37, 2.60,.105,.40);
  sign(b,'MERCER',sx+1.13,1.54,sz+.69,.79,.88,{bg:'#263b49',color:'#b8d7df',sub:'NIGHT BUS',lit:.97});
  pool(b,sx,.25,sz,4.5,2.4,'#9ecbe9',.23);
  buildings(b,root);
  const signals=[
    signal(b,root,8.29,8.38,-.38,true), signal(b,root,14.25,-5.14,Math.PI+.23,true),
    signal(b,root,14.12,8.47,-.3), signal(b,root,8.45,-5.15,Math.PI+.2)
  ];
  b.flush();
  return signals;
}
