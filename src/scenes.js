import * as T from 'three';
import {studio,group,add} from './studio.js';
import {optics,server,turbine} from './hardware.js';
import {mapTile,gyroscope,book,microphone} from './projects.js';
import {sunrise} from './sun.js';

const makers={optics,server,turbine,mapTile,gyroscope,book,microphone,sunrise};
const reduced=()=>document.documentElement.classList.contains('still');
const surfaces=[...document.querySelectorAll('[data-model]')];
const visible=new Set();
const models=new Map();
let renderer,env,clock=0,last=0,frameId;
function setup(){
  const canvas=document.createElement('canvas');
  canvas.addEventListener('webglcontextlost',e=>{
    e.preventDefault();
    surfaces.forEach(n=>n.classList.remove('rendered'));
    cancelAnimationFrame(frameId);
    frameId=0;
  });
  canvas.addEventListener('webglcontextrestored',()=>{env=studio(renderer);models.forEach(m=>m.scene.environment=env);schedule();});
  if(!canvas.getContext('webgl2',{antialias:true,alpha:true}))return false;
  renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true});
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.18;
  env=studio(renderer);
  return true;
}
function build(node){
  const name=node.dataset.model;
  const scene=new T.Scene();
  const camera=new T.PerspectiveCamera(32,1,.1,60);
  camera.position.z=9;
  const pivot=group(scene);
  const root=group(pivot);
  if(name!=='sunrise'){
    scene.environment=env;
    add(scene,new T.DirectionalLight(0xfff1db,2.7),-4,6,4);
    add(scene,new T.DirectionalLight(0xff490a,4),2,2,-3);
    add(scene,new T.DirectionalLight(0xbdceff,1.4),4,-1,2);
  }
  const update=makers[name](root);
  const canvas=document.createElement('canvas');
  canvas.setAttribute('aria-hidden','true');
  node.append(canvas);
  const ctx=canvas.getContext('2d');
  const model={canvas,scene,camera,root,pivot,update,ctx,x:0,y:0,mx:0,my:0,yaw:0,pitch:0};
  let drag;
  node.onpointerdown=e=>{
    if(name==='sunrise'||reduced()||e.pointerType!=='mouse'||e.button!==0)return;
    drag={x:e.clientX,y:e.clientY};
    node.setPointerCapture(e.pointerId);
  };
  node.onlostpointercapture=()=>{
    drag=null;model.yaw=0;model.pitch=0;
  };
  node.onpointermove=e=>{
    if(e.pointerType!=='mouse')return;
    const r=node.getBoundingClientRect();
    if(drag){
      model.yaw=(e.clientX-drag.x)*6/r.width;
      model.pitch=T.MathUtils.clamp((e.clientY-drag.y)*3/r.height,-1.1,1.1);
    }
    model.mx=(e.clientX-r.left)/r.width-.5;model.my=(e.clientY-r.top)/r.height-.5;
  };
  node.onpointerleave=()=>model.mx=model.my=0;
  models.set(node,model);
  return model;
}

function draw(node){
  const rect=node.getBoundingClientRect();
  if(!rect.width||!rect.height)return;
  const model=models.get(node)||build(node);
  const {canvas,scene,camera,root,update,ctx}=model;
  const paused=reduced();
  model.x=paused?0:T.MathUtils.lerp(model.x,model.mx,.12);
  model.y=paused?0:T.MathUtils.lerp(model.y,model.my,.12);
  const rotation=model.pivot.rotation;
  rotation.y=paused?0:T.MathUtils.lerp(rotation.y,model.yaw,.115);
  rotation.x=paused?0:T.MathUtils.lerp(rotation.x,model.pitch,.115);
  const solar=node.dataset.model==='sunrise';
  const span=Math.min(rect.height,rect.width);
  const w=solar?Math.min(2000,Math.round(rect.width*1.32)):span<520?832:1152;
  const h=solar?Math.round(w*rect.height/rect.width):w;
  if(canvas.width!==w||canvas.height!==h){
    canvas.width=w;canvas.height=h;
    camera.aspect=w/h;camera.updateProjectionMatrix();
  }
  const bounds=node.closest('.career')?.getBoundingClientRect()||rect;
  const travel=paused?.5:T.MathUtils.clamp((innerHeight-bounds.top)/(innerHeight+bounds.height),0,1);
  root.position.y=paused?0:.058*Math.sin(clock*1.32);
  update(clock,travel,model.x,model.y,paused,node);
  if(renderer.domElement.width!==w||renderer.domElement.height!==h)renderer.setSize(w,h,false);
  renderer.render(scene,camera);
  ctx.globalCompositeOperation='copy';
  ctx.drawImage(renderer.domElement,0,0);
  node.classList.add('rendered');
}
function animate(now){
  frameId=0;
  if(document.hidden||!visible.size||renderer.getContext().isContextLost())return;
  if(now-last>=1000/48||reduced()){
    if(!reduced())clock+=Math.min((now-last)*.001,.055);
    last=now;
    visible.forEach(draw);
  }
  if(!reduced())schedule();
}
function schedule(){
  if(!frameId)frameId=requestAnimationFrame(animate);
}
const observer=new IntersectionObserver(entries=>{
  for(const {target,isIntersecting} of entries){
    if(isIntersecting)visible.add(target);
    else visible.delete(target);
  }
  schedule();
});
const updates=new MutationObserver(schedule);
function start(){
  if(!setup())return;
  surfaces.forEach(node=>{
    observer.observe(node);
    updates.observe(node,{attributes:true,attributeFilter:['data-active']});
  });
  updates.observe(document.documentElement,{attributes:true,attributeFilter:['class']});
  addEventListener('resize',schedule);
  document.addEventListener('visibilitychange',schedule);
}
// Defer shader compilation until the visitor approaches the first model.
const nearby=new IntersectionObserver(entries=>{
  if(entries.some(e=>e.isIntersecting)){
    nearby.disconnect();start();
  }
},{rootMargin:'500px'});
surfaces.forEach(node=>nearby.observe(node));
