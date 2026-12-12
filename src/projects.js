import * as T from 'three';
import {tau,metal,flat,steel,black,silver,enamel,copper,dark,orange,white,group,mesh,box,disc,ring,barrel,repeat,knurl,decal,glow,tube} from './studio.js';

// Layered relief map with a luminous trail connecting two locations.
export function mapTile(root){
  function elevation(x,z){
    const a=Math.sin(x*3-z*.7)+Math.cos(z*3+x)+.48*Math.sin(x*5+z*4);
    return .34+.135*a+.03*Math.cos(x*9+z*6)+.018*Math.sin(z*19+x*14);
  }
  const tile=group(root);
  for(let i=0;i<4;i++){
    box(tile,i===2?enamel:black,3.2,.092,3.2,0,-.13-i*.157,0,.043);
  }
  const surface=new T.PlaneGeometry(3.16,3.16,160,160);
  surface.rotateX(-Math.PI/2);
  const pos=surface.attributes.position;
  for(let i=0;i<pos.count;i++)pos.setY(i,elevation(pos.getX(i),pos.getZ(i)));
  surface.computeVertexNormals();
  const land=metal(0xce6736,.61,.38);
  land.side=T.DoubleSide;
  land.onBeforeCompile=shader=>{
    shader.vertexShader='varying float altitude;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\naltitude=position.y;');
    shader.fragmentShader='varying float altitude;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      float h=altitude*36.;
      float line=1.-smoothstep(0.,max(.035,fwidth(h)),abs(fract(h)-.5));
      diffuseColor.rgb=mix(vec3(.045,.017,.012),vec3(.52,.105,.023),altitude*1.18)+line*vec3(.35,.155,.08);`);
  };
  mesh(tile,surface,land);
  for(let k=0;k<4;k++){
    const side=new T.PlaneGeometry(3.16,1,160,1);
    const v=side.attributes.position;
    for(let i=0;i<v.count;i++){
      const x=v.getX(i),a=tau*k/4;
      v.setY(i,v.getY(i)<0?-.09:elevation(x*Math.cos(a)+1.58*Math.sin(a),1.58*Math.cos(a)-x*Math.sin(a)));
    }
    side.translate(0,0,1.58);side.rotateY(tau*k/4);side.computeVertexNormals();
    mesh(tile,side,metal(0x72341d,.46,.51));
  }
  const route=Array.from({length:130},(_,i)=>{
    const x=i/129*2.34-1.17,z=.37*Math.sin(4*x)+x*.38;
    return new T.Vector3(x,elevation(x,z)+.032,z);
  });
  tube(tile,white,route,.018);
  const markers=[route[0],route.at(-1)].map(({x,y,z})=>{
    const marker=group(tile,x,y,z);
    box(marker,orange,.023,.7,.023,0,.35,0);
    mesh(marker,new T.SphereGeometry(.067,32,16),white,0,.7,0);
    glow(marker,.89,0,.7,0);
    return marker;
  });
  const spark=glow(tile,.58,0,0,0);
  return (t,p,x,y)=>{
    tile.rotation.y=.58+Math.sin(t*.3)*.3+p*.42+x*.42;
    root.rotation.x=.56+y*.21;
    spark.position.copy(route[Math.floor(t*32)%route.length]);
    markers.forEach((m,i)=>m.scale.y=1+.13*Math.sin(t*2+i));
  };
}

export function gyroscope(root){
  const rings=[];
  for(let j=0;j<4;j++){
    const g=group(root);
    const r=1.84-j*.31;
    barrel(g,j===2?enamel:silver,r,r-.115,.175,0);
    knurl(g,black,r,.07,0,96,.012);
    ring(g,j%2?orange:steel,r-.065,.012,.09);
    for(const dir of [-1,1]){
      const stud=disc(g,copper,.097,.27,0,dir*(r+.063),0,32);
      stud.rotation.z=Math.PI/2;
    }
    rings.push(g);
  }
  mesh(root,new T.IcosahedronGeometry(.56,2),metal(0xff640f,.19,.57));
  return (t,p,x,y)=>{
    root.rotation.set(.53+y,.32+x,.26);
    rings.forEach((g,i)=>g.rotation.set(.37+i*.88+t*(.36+i*.08)+p, .5*Math.sin(i+t*.6),i*.87));
  };
}

function printedPage(dir){
  const page=document.createElement('canvas');
  page.width=768;page.height=1024;
  const c=page.getContext('2d');
  if(dir<0){c.translate(768,0);c.scale(-1,1);}
  const paper=c.createLinearGradient(0,0,768,0);
  for(const [x,color] of [[0,'#71513b'],[.08,'#d3b799'],[.4,'#ffedd2'],[.9,'#f9e8d1'],[1,'#b68c6a']]){
    paper.addColorStop(dir<0?1-x:x,color);
  }
  c.fillStyle=paper;c.fillRect(0,0,768,1024);
  c.strokeStyle='#95583b';c.lineWidth=3;
  c.strokeRect(51,51,666,922);c.strokeRect(63,63,642,898);
  c.fillStyle='#922810';c.font='bold 280px serif';c.textAlign='center';
  c.fillText(dir<0?'அ':'ஆ',384,460,480);
  c.fillStyle='#442b20';c.font='bold 46px serif';
  c.fillText(dir<0?'Tamil':'Palli',384,585);
  for(let i=0;i<7;i++){
    c.fillRect(168,690+i*23,i%3===2?365:432,6);
  }
  const map=new T.CanvasTexture(page);
  map.anisotropy=8;map.colorSpace=T.SRGBColorSpace;
  return new T.MeshBasicMaterial({map,side:T.DoubleSide,toneMapped:false});
}

export function book(root){
  const leaves=[];
  for(const dir of [-1,1]){
    const cover=group(root);
    cover.rotation.z=dir*.14;
    box(cover,enamel,1.78,.105,2.38,.89*dir,-.105,0,.04);
    for(let j=0;j<16;j++){
      const page=new T.PlaneGeometry(1.68,2.27,48,1);
      page.rotateX(-Math.PI/2);
      const v=page.attributes.position;
      for(let k=0;k<v.count;k++){
        const u=(v.getX(k)+.84)/1.68;
        v.setXYZ(k,dir*u*1.68,(.055+j*.011)*Math.sin(u*3.05)+.022*Math.sin(u*6)+.011*j,v.getZ(k));
      }
      page.computeVertexNormals();
      const paper=j===15?printedPage(dir):new T.MeshBasicMaterial({color:j%2?0xc8a885:0xfbe1bc,side:T.DoubleSide});
      const o=mesh(root,page,paper);
      leaves.push({o,dir,j});
    }
  }
  disc(root,copper,.108,2.38,0,0,-.1);
  return (t,p,x,y)=>{
    for(const {o,dir,j} of leaves){
      o.rotation.z=dir*(.14+.012*j+.0009*j*j+(.13+.12*Math.sin(t*1.45+j*.11+dir))*j/15);
    }
    root.rotation.set(.98+y*.25,.18+x*.34+Math.sin(t*.43)*.16,-.22);
    root.position.y=-.25;
    root.scale.setScalar(1.12);
  };
}

export function microphone(root){
  const capsule=group(root,0,.43);
  box(capsule,dark,1.43,1.98,1.04,0,0,0,.47);
  for(let i=-6;i<=6;i++){
    const r=Math.max(0,Math.abs(i)-4);
    box(capsule,steel,1.5-.084*r,.071,1.11-.084*r,0,i*.138,0,.033);
  }
  box(capsule,silver,.24,1.92,.1,0,0,.536,.047);
  disc(capsule,black,.172,.1,.59);
  ring(capsule,orange,.13,.015,.65);
  const points=[];
  for(let i=0;i<=40;i++){
    const a=i/40*Math.PI;
    points.push(new T.Vector3(-1.03*Math.cos(a),.48-1.37*Math.sin(a),0));
  }
  tube(root,copper,points,.083);
  for(const d of [-1,1]){
    disc(root,steel,.18,.41,0,.92*d,.48).rotation.z=Math.PI/2;
  }
  box(root,steel,.14,.83,.15,0,-1.28,0);
  disc(root,black,.81,.14,0,0,-1.69).rotation.x=0;
  ring(root,enamel,.78,.024,0).position.y=-1.664;
  root.children.at(-1).rotation.x=Math.PI/2;
  return (t,p,x,y)=>{
    root.rotation.set(.24+y*.3,.42*Math.sin(t*.48)+x*.55,-.13);
    capsule.rotation.x=-.22+.14*Math.cos(t*.39);
  };
}
