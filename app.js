import { T, TAU, clamp, mix, mod, canvas } from './scene-kit.js';
import { makeStreet } from './street.js';
import { makeStation } from './station.js';
import { makeTrains } from './rail-motion.js';
import { makeTraffic } from './traffic.js';
import { makeCrowd } from './people.js';

const viewport=document.querySelector('#viewport');
const main=viewport.parentElement;
const loading=document.querySelector('#loading');
const timeLabel=document.querySelector('#time');
const timeline=document.querySelector('#timeline');
const track=document.querySelector('.track');
const play=document.querySelector('#play');
const status=document.querySelector('#status');
const fullscreen=document.querySelector('#fullscreen');
const source=document.querySelector('#source');
const reset=document.querySelector('#reset');
const levels=[...document.querySelectorAll('.level')];
const pointerLocations=new Map();
const params=new URLSearchParams(location.search);
const length=64;
const still=params.has('still');
const initialTime=params.has('t')?mod(Number(params.get('t'))||0,length):18;
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;

let t=initialTime;
let paused=still||reduced;
let scrubbing=false;
let renderer, scene, camera, updateScene, gl, frameFence;
let softwareRendering=false;
let width=0,height=0,aspect=1, renderScale=1;
let measuredFrames=0, measuredTime=0;
let yaw=.51,pitch=.262,zoom=1, aimYaw=yaw,aimPitch=pitch,aimZoom=1;
let focusX=0,focusY=-2.07,focusZ=.34,viewOffset=.080,active='overview';
let lastInput=performance.now()-5000;
let previous=0, lastShown=-1, frame=0;
let dirty=true, viewDirty=true;

const cameraPresets={
  overview:{ x:0,y:-2.07,z:.34,zoom:1, pitch:.262 },
  street:{ x:-.8,y:4.8,z:1.35, zoom:1.28,pitch:.54 },
  hall:{ x:-5.58,y:-3.46,z:9.41,zoom:1.77,pitch:.20 },
  platform:{ x:-.73,y:-8.62,z:9.39,zoom:1.67,pitch:.17 },
  deep:{ x:12.18,y:-15.13,z:10.66,zoom:2.22,pitch:.12 }
};

function configureLighting() {
  const fill=new T.HemisphereLight('#bfd1f0','#6d5950',1.45);
  scene.add(fill);
  const key=new T.DirectionalLight('#ffe1be',1.75);
  key.position.set(-25,38,13);
  key.target.position.set(0,-6,0);
  key.castShadow=true;
  const shadow=key.shadow;
  const shadowResolution=softwareRendering&&!still?1024:2048;
  shadow.mapSize.set(shadowResolution,shadowResolution);
  shadow.camera.left=-39;
  shadow.camera.right=39;
  shadow.camera.top=39;
  shadow.camera.bottom=-36;
  shadow.camera.near=3;
  shadow.camera.far=95;
  shadow.normalBias=.066;
  shadow.bias=-.00028;
  shadow.radius=2.7;
  scene.add(key,key.target);

  const rim=new T.DirectionalLight('#9bbcff',1.03);
  rim.position.set(18,20,-27);
  const bounce=new T.DirectionalLight('#a9c8f7',.72);
  bounce.position.set(11,-9,19);
  scene.add(rim,bounce);
  // Broad pools reflect the station fixtures into the shadowed interiors.
  for(const [x,y,z,color,intensity,range] of [
    [-7,-2.6,13.7,'#a4dfff',16,12], [9,-3.2,9.42,'#9ed4ff',17,12],
    [-10,-8,10.6,'#a6c6ff',19,12],[12,-8.35,10.4,'#8aaeff',17,12],
    [15.1,-15.0,11.9,'#8eacff',15,9],[-7,3.1,4.2,'#ffd09a',57,15],
    [18,3.03,3.8,'#ffb77c',58,15]
  ]){
    const light=new T.PointLight(color,intensity,range,1.75);
    light.position.set(x,y,z);
    scene.add(light);
  }

  const reflect=canvas(512,256,(ctx,w,h)=>{
    const sky=ctx.createLinearGradient(0,0,0,h);
    sky.addColorStop(0,'#a9b8d3');
    sky.addColorStop(.33,'#67778d');
    sky.addColorStop(.499,'#42495b');
    sky.addColorStop(.51,'#31313a');
    sky.addColorStop(1,'#282c30');
    ctx.fillStyle=sky;
    ctx.fillRect(0,0,w,h);
    for(const [x,y,rx,ry,color] of [[120,75,122,46,'#fff3dd'],[355,100,64,10,'#abc7ff'],[463,126,34,34,'#fad5ba']]){
      ctx.save();
      ctx.translate(x,y);
      ctx.scale(rx,ry);
      const glow=ctx.createRadialGradient(0,0,0,0,0,1);
      glow.addColorStop(0,color);
      glow.addColorStop(1,color+'00');
      ctx.fillStyle=glow;
      ctx.fillRect(-1,-1,2,2);
      ctx.restore();
    }
  });
  reflect.mapping=T.EquirectangularReflectionMapping;
  scene.environment=reflect;
  scene.environmentIntensity=.48;
}

function refreshSize() {
  width=viewport.clientWidth;
  height=viewport.clientHeight;
  if(!width||!height) return;
  aspect=width/height;
  const dpr=Math.min(window.devicePixelRatio,1.6,Math.sqrt(2300000/(width*height)))*renderScale;
  renderer.setPixelRatio(dpr);
  renderer.setSize(width,height,false);
  dirty=true;
}

function placeCamera(delta, now) {
  if(!still&&!reduced&&now-lastInput>4200&&pointerLocations.size===0) {
    const delay=smoothRamp((now-lastInput-4200)/2400);
    aimYaw+=delta*(TAU/192)*delay;
  }
  const transition=1-Math.exp(-delta*7.8);
  const preset=cameraPresets[active];
  yaw=mix(yaw,aimYaw,transition);
  pitch=mix(pitch,aimPitch,transition);
  zoom=mix(zoom,aimZoom,transition);
  focusX=mix(focusX,preset.x,transition);
  focusY=mix(focusY,preset.y,transition);
  focusZ=mix(focusZ,preset.z,transition);
  const cos=Math.cos(pitch), distance=120;
  const mobile=width<=740;
  const useWidth=mobile?67.5:86;
  const vertical=Math.max(mobile?43:48.8,useWidth/aspect)/zoom;
  const horizontal=vertical*aspect;
  viewOffset=mix(viewOffset,active==='overview'?.080:.132,transition);
  const dx=mobile?0:horizontal*viewOffset;
  const dy=mobile?-vertical*.039:vertical*.011;
  camera.left=-horizontal/2-dx;
  camera.right=horizontal/2-dx;
  camera.top=vertical/2-dy;
  camera.bottom=-vertical/2-dy;
  camera.updateProjectionMatrix();
  camera.position.set(focusX+Math.sin(yaw)*cos*distance,focusY+Math.sin(pitch)*distance,focusZ+Math.cos(yaw)*cos*distance);
  camera.lookAt(focusX,focusY,focusZ);
}
function smoothRamp(x) {
  const u=clamp(x);
  return u*u*(3-2*u);
}
function setTime(time) {
  t=mod(time,length);
  dirty=true;
}
function updateHUD(force=false) {
  const current=Math.floor(t);
  if (force||lastShown!==current) {
    const minutes=String(Math.floor(current/60)).padStart(2,'0');
    const seconds=String(current%60).padStart(2,'0');
    timeLabel.textContent=minutes+':'+seconds;
    timeline.setAttribute('aria-valuetext',timeLabel.textContent);
    lastShown=current;
  }
  if(!scrubbing) timeline.value=t;
  track.style.setProperty('--progress', t/length*100+'%');
}
function canDraw() {
  if(!frameFence) return true;
  if(gl.clientWaitSync(frameFence,0,0)===gl.TIMEOUT_EXPIRED) return false;
  gl.deleteSync(frameFence);
  frameFence=null;
  return true;
}

function draw() {
  renderer.render(scene,camera);
  if(softwareRendering) {
    frameFence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);
    gl.flush();
  }
}

function renderFrame(now) {
  const delta=previous?clamp((now-previous)/1000,0,1):0;
  previous=now;
  if(!paused&&!scrubbing) setTime(t+delta);
  const before=[yaw,pitch,zoom,focusX,focusY,focusZ,viewOffset];
  placeCamera(delta,now);
  viewDirty||=[yaw,pitch,zoom,focusX,focusY,focusZ,viewOffset].some((v,i)=>Math.abs(v-before[i])>0.00003);
  if((viewDirty||dirty)&&canDraw()){
    if(dirty){
      updateScene(t);
      updateHUD();
      dirty=false;
      if(frame%4===0||paused) renderer.shadowMap.needsUpdate=true;
    }
    draw();
    viewDirty=false;
    frame++;
  }
  if(!still&&!softwareRendering&&!paused&&delta>0&&frame>6&&frame<52&&renderScale>.71){
    measuredFrames++;
    measuredTime+=delta;
    if(measuredFrames===12){
      if(measuredTime>1.08){
        renderScale=Math.max(.71,renderScale*.84);
        refreshSize();
      }
      measuredFrames=0;
      measuredTime=0;
    }
  }
  requestAnimationFrame(renderFrame);
}
function setPaused(next) {
  paused=next;
  play.querySelector('use').setAttribute('href',paused?'#icon-play':'#icon-pause');
  play.title=paused?'Play simulation':'Pause simulation';
  play.setAttribute('aria-label',play.title);
  status.classList.toggle('paused',paused);
  status.querySelector('span').textContent=paused?'SIMULATION PAUSED':'SIMULATION LIVE';
}
function chooseLevel(level, refocus=true) {
  active=level;
  main.dataset.view=level;
  const preset=cameraPresets[level];
  aimZoom=preset.zoom;
  aimPitch=preset.pitch;
  if(refocus) {
    const reference=level==='deep'?.33:level==='overview'?.51:.24;
    aimYaw=yaw+mod(reference-yaw+Math.PI,TAU)-Math.PI;
  }
  for(const btn of levels){
    const selected=btn.dataset.level===level;
    btn.classList.toggle('active',selected);
    btn.setAttribute('aria-pressed',String(selected));
  }
  lastInput=performance.now();
}
function markInput() {
  lastInput=performance.now();
}
function bindControls() {
  document.addEventListener('visibilitychange',()=>{previous=0;});
  fetch(source.href,{method:'HEAD'}).then(response=>{source.hidden=!response.ok;}).catch(()=>{});

  viewport.addEventListener('pointerdown',event=>{
    if(event.pointerType==='mouse'&&event.button!==0)return;
    viewport.setPointerCapture(event.pointerId);
    pointerLocations.set(event.pointerId,[event.clientX,event.clientY]);
    markInput();
  });
  viewport.addEventListener('pointermove',event=>{
    const old=pointerLocations.get(event.pointerId);
    if(!old) return;
    const next=[event.clientX,event.clientY];
    if(pointerLocations.size===1){
      const sensitivity=2.9/Math.max(340,Math.min(width,height));
      aimYaw-=(next[0]-old[0])*sensitivity;
      aimPitch=clamp(aimPitch+(next[1]-old[1])*sensitivity,-.42,1.31);
    } else if(pointerLocations.size===2){
      const [,other]=[...pointerLocations].find(([id])=>id!==event.pointerId);
      const before=Math.hypot(old[0]-other[0],old[1]-other[1]);
      const after=Math.hypot(next[0]-other[0],next[1]-other[1]);
      if(before>8&&after>8) aimZoom=clamp(aimZoom*after/before,.56,3.6);
    }
    pointerLocations.set(event.pointerId,next);
    markInput();
  });
  const release=event=>{ if(pointerLocations.delete(event.pointerId)) markInput(); };
  viewport.addEventListener('pointerup',release);
  viewport.addEventListener('pointercancel',release);
  viewport.addEventListener('lostpointercapture',release);
  viewport.addEventListener('wheel',event=>{
    event.preventDefault();
    const unit=event.deltaMode===1?16:event.deltaMode===2?height:1;
    aimZoom=clamp(aimZoom*Math.exp(-event.deltaY*unit*.0012),.56,3.6);
    markInput();
  },{passive:false});
  viewport.addEventListener('keydown',event=>{
    switch(event.key){
      case 'ArrowLeft': aimYaw+=.17; break;
      case 'ArrowRight': aimYaw-=.17; break;
      case 'ArrowUp': aimPitch=clamp(aimPitch+.12,-.42,1.31); break;
      case 'ArrowDown': aimPitch=clamp(aimPitch-.12,-.42,1.31); break;
      case '+': case '=': aimZoom=clamp(aimZoom*1.13,.56,3.6); break;
      case '-': aimZoom=clamp(aimZoom/1.13,.56,3.6); break;
      default: return;
    }
    event.preventDefault();
    markInput();
  });
  for(const btn of levels) btn.addEventListener('click',()=>chooseLevel(btn.dataset.level));
  reset.addEventListener('click',()=>chooseLevel('overview'));
  play.addEventListener('click',()=>setPaused(!paused));
  timeline.addEventListener('pointerdown',()=>{scrubbing=true;});
  window.addEventListener('pointerup',()=>{scrubbing=false;});
  window.addEventListener('pointercancel',()=>{scrubbing=false;});
  timeline.addEventListener('input',()=>setTime(Math.min(length-.001,Number(timeline.value))));
  if(!document.fullscreenEnabled) fullscreen.hidden=true;
  fullscreen.addEventListener('click',async()=>{
    if(document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen().catch(()=>{});
  });
  document.addEventListener('fullscreenchange',()=>{
    fullscreen.title=document.fullscreenElement?'Exit fullscreen':'Enter fullscreen';
    fullscreen.setAttribute('aria-label',fullscreen.title);
    fullscreen.querySelector('use').setAttribute('href',document.fullscreenElement?'#icon-reduce':'#icon-expand');
  });
}

function build() {
  try {
    renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'high-performance'});
    renderer.setClearColor(0x000000,0);
    gl=renderer.getContext();
    const debugRenderer=gl.getExtension('WEBGL_debug_renderer_info');
    softwareRendering=debugRenderer&&/swiftshader|llvmpipe|software/i.test(gl.getParameter(debugRenderer.UNMASKED_RENDERER_WEBGL));
    if(softwareRendering&&!still) renderScale=.81;
    renderer.toneMapping=T.ACESFilmicToneMapping;
    renderer.toneMappingExposure=.94;
    renderer.shadowMap.enabled=true;
    renderer.shadowMap.type=T.PCFSoftShadowMap;
    renderer.shadowMap.autoUpdate=false;
    renderer.localClippingEnabled=true;
    renderer.domElement.setAttribute('aria-hidden','true');
    viewport.prepend(renderer.domElement);
    scene=new T.Scene();
    camera=new T.OrthographicCamera(-1,1,1,-1,.2,360);
    configureLighting();
    const geometry=new T.Group();
    scene.add(geometry);
    const signals=makeStreet(geometry);
    const escalators=makeStation(geometry);
    const trains=makeTrains(geometry);
    const traffic=makeTraffic(geometry,signals);
    const people=makeCrowd(geometry,trains.doorPos);
    updateScene=(time)=>{
      escalators(time);
      trains.update(time);
      traffic(time);
      people(time);
    };
    refreshSize();
    bindControls();
    setPaused(paused);
    updateScene(t);
    updateHUD(true);
    placeCamera(1,performance.now());
    renderer.shadowMap.needsUpdate=true;
    draw();
    loading.hidden=true;
    viewport.dataset.ready='true';
    new ResizeObserver(refreshSize).observe(viewport);
    requestAnimationFrame(renderFrame);

    if(params.has('inspect')){
      window.inspectDiorama={
        seek:time=>setTime(time),
        select:level=>chooseLevel(level),
        read:()=>({ t,paused,active,yaw,pitch,zoom,aimYaw,aimPitch,aimZoom,frame, render:{...renderer.info.render} })
      };
    }
  } catch(error){
    console.error(error);
    loading.textContent='This scene needs a browser with WebGL 2.';
    loading.setAttribute('role','alert');
  }
}
requestAnimationFrame(()=>setTimeout(build,30));
