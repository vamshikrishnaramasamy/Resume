import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

export const tau=Math.PI*2;
export const metal=(color,roughness=.25,metalness=.92)=>new T.MeshStandardMaterial({color,roughness,metalness});
export const flat=color=>new T.MeshBasicMaterial({color,toneMapped:false});
export const steel=metal(0xb6b6bc), black=metal(0x28282c,.31,.74), silver=metal(0xffffff,.17),
  enamel=metal(0xff4c0b,.28,.45), copper=metal(0xff8b49,.22), dark=metal(0x101012,.48,.5),
  orange=flat(0xff5a14), white=flat(0xffebcd);

// A studio reflection map made of softboxes, a cool skylight and a warm rim.
// Use linear HDR values so highlights survive roughness filtering.
export function studio(renderer){
  const w=512,h=256,pixels=new Float32Array(w*h*4);
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const u=i/w,v=j/h;
    const rect=(x,y,a,b)=>Math.abs(u-x)<a && Math.abs(v-y)<b;
    const key=rect(.34,.7,.08,.12)?6:rect(.9,.46,.014,.27)?9:rect(.66,.58,.02,.18)?4:0;
    const sky=.055+Math.max(0,v-.46)*.76+(rect(.78,.82,.15,.012)?6:0);
    const rim=rect(.14,.51,.032,.28)?8:rect(.54,.31,.17,.019)?2.8:0;
    pixels.set([key+sky+rim,key*.98+sky+rim*.19,key*.94+sky*1.3+rim*.04,1],4*(j*w+i));
  }
  const map=new T.DataTexture(pixels,w,h,T.RGBAFormat,T.FloatType);
  map.mapping=T.EquirectangularReflectionMapping;
  map.needsUpdate=true;
  const pmrem=new T.PMREMGenerator(renderer);
  const env=pmrem.fromEquirectangular(map).texture;
  pmrem.dispose();map.dispose();
  return env;
}
export function add(parent,obj,x=0,y=0,z=0){
  parent.add(obj);obj.position.set(x,y,z);return obj;
}
export const group=(p,...pos)=>add(p,new T.Group(),...pos);
export const mesh=(p,geo,mat,...pos)=>add(p,new T.Mesh(geo,mat),...pos);
const cube=new T.BoxGeometry();
export function box(p,m,w,h,d,x=0,y=0,z=0,r=0){
  if(r)return mesh(p,new RoundedBoxGeometry(w,h,d,3,r),m,x,y,z);
  const o=mesh(p,cube,m,x,y,z);o.scale.set(w,h,d);return o;
}
export function disc(p,m,r,d,z=0,x=0,y=0,n=96){
  const o=mesh(p,new T.CylinderGeometry(r,r,d,n),m,x,y,z);o.rotation.x=Math.PI/2;return o;
}
export function ring(p,m,r,t,z=0){
  return mesh(p,new T.TorusGeometry(r,t,12,128),m,0,0,z);
}
export function barrel(p,m,r,inner,d,z){
  const bevel=Math.min(.016,(r-inner)*.2,d*.2);
  const profile=[[inner,-d/2],[r-bevel,-d/2],[r,-d/2+bevel],[r,d/2-bevel],[r-bevel,d/2],[inner,d/2],[inner,-d/2]];
  const o=mesh(p,new T.LatheGeometry(profile.map(a=>new T.Vector2(...a)),128),m,0,0,z);
  o.rotation.x=Math.PI/2;
  return o;
}
// Repeat machined details in a single draw call.
export function repeat(p,n,geo,m,set){
  const batch=new T.InstancedMesh(geo,m,n),dummy=new T.Object3D();
  for(let i=0;i<n;i++){
    set(dummy,i,tau*i/n);dummy.updateMatrix();batch.setMatrixAt(i,dummy.matrix);
  }
  p.add(batch);return batch;
}
export function knurl(p,m,r,d,z,n=144,width=.014){
  repeat(p,n,new T.BoxGeometry(width,.022,d),m,(o,i,a)=>{
    o.rotation.z=a;o.position.set(-r*Math.sin(a),r*Math.cos(a),z);
  });
}
export function decal(p,label,w,h,x,y,z,color='#f5efe6',background='transparent'){
  const canvas=document.createElement('canvas');
  canvas.width=1024;canvas.height=192;
  const c=canvas.getContext('2d');
  c.fillStyle=background;c.fillRect(0,0,1024,192);
  c.fillStyle=color;c.font='bold 130px monospace';c.textAlign='center';c.textBaseline='middle';
  c.fillText(label,512,102,1000);
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  return mesh(p,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}),x,y,z);
}
export function glow(p,r,x,y,z){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=128;
  const c=canvas.getContext('2d'),g=c.createRadialGradient(64,64,0,64,64,64);
  g.addColorStop(0,'#ffe0a8');g.addColorStop(.12,'#ff6200af');g.addColorStop(.4,'#fe390034');g.addColorStop(1,'#ff440000');
  c.fillStyle=g;c.fillRect(0,0,128,128);
  const o=add(p,new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(canvas),blending:T.AdditiveBlending,depthWrite:false})),x,y,z);
  o.scale.setScalar(r);return o;
}
export function tube(p,m,points,r){
  return mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(points),points.length*2,r,8),m);
}
