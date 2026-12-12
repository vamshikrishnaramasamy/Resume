import * as T from 'three';
import {tau,metal,flat,steel,black,silver,enamel,copper,dark,orange,white,group,mesh,box,disc,ring,barrel,repeat,knurl,decal,glow} from './studio.js';

export function optics(root){
  const body=group(root),iris=group(root),front=group(root),glass=group(root);
  barrel(body,black,1.18,.79,.72,-.36);
  knurl(body,black,1.18,.49,-.4,180,.018);
  barrel(body,steel,1.10,.8,.13,-.78);
  barrel(body,enamel,1.2,.84,.045,-.094);
  barrel(body,black,1.05,.88,.08,.03);
  ring(body,copper,.85,.022,.08);
  disc(body,dark,.84,.08,-.04);
  disc(body,orange,.21,.02,.015);
  glow(body,.64,0,0,.04);
  barrel(iris,steel,.99,.76,.11,0);
  for(let i=0;i<12;i++){
    const o=group(iris);o.rotation.z=tau*i/12;
    box(o,i%2?black:dark,.61,.29,.009,.47,.265,.045,.004).rotation.z=.53;
  }
  ring(iris,orange,.9,.012,.065);
  barrel(glass,black,.95,.84,.1,0);
  ring(glass,silver,.88,.02,.05);
  const coating=metal(0x537fff,.09,.84);
  coating.transparent=true;coating.opacity=.58;
  mesh(glass,new T.SphereGeometry(.87,96,48),coating).scale.z=.22;
  barrel(front,black,1.12,.86,.29,0);
  knurl(front,black,1.12,.18,0,156,.016);
  ring(front,steel,1.08,.012,.15);
  ring(front,orange,.88,.012,.15);
  for(let j=0;j<6;j++)ring(front,black,.8-j*.053,.032,.04-j*.009);
  const crystal=metal(0x18274e,.09,.68);
  const lens=mesh(front,new T.SphereGeometry(.79,128,64),crystal);
  lens.scale.z=.18;
  // Fine engraved scale and screw heads on the retaining ring.
  repeat(front,90,new T.BoxGeometry(.009,.06,.006),steel,(o,i,a)=>{
    o.position.set(.99*Math.sin(a),.99*Math.cos(a),.15);
    o.rotation.z=-a;o.scale.y=i%5?.38:1;
  });
  for(let i=0;i<6;i++){
    const a=tau*i/6;
    disc(front,silver,.021,.012,.154,.934*Math.cos(a),.934*Math.sin(a),8);
  }
  return (t,p,x,y)=>{
    const open=Math.sin(p*Math.PI)**2;
    const gap=.17+.48*open;
    body.position.z=-gap*1.6;
    iris.position.z=-gap*.83;
    glass.position.z=gap*.55;
    front.position.z=gap*1.92;
    root.rotation.set(.32+y*.22+p*.2,-.35-open*.55+x*.24,-.23);
    iris.rotation.z=t*.63+p*3;
    front.rotation.z=-t*.115-p*.9;
    body.rotation.z=t*.12;
    root.scale.setScalar(1.51-open*.36);
  };
}

export function server(root){
  const levels=[],fans=[];
  const trace=metal(0x995939,.31);
  for(let i=0;i<3;i++){
    const deck=group(root);levels.push(deck);
    box(deck,black,3.16,.22,2.36,0,0,0,.075);
    box(deck,i===1?copper:steel,3.14,.019,2.35,0,-.06,0,.008);
    box(deck,dark,3.04,.027,2.24,0,.11,0,.012);
    repeat(deck,40,new T.BoxGeometry(.023,.084,.019),steel,(o,j)=>o.position.set(-1.38+j*.048,.021,1.18));
    for(let j=0;j<4;j++){
      box(deck,j===0?white:orange,.062,.024,.009,.92+j*.125,.02,1.183);
    }
    for(const sx of [-1,1])for(const sz of [-1,1]){
      const post=disc(deck,steel,.062,.25,sz*.99,sx*1.37,.20,8);
      post.rotation.x=0;
    }
    repeat(deck,56,new T.BoxGeometry(.007,.006,1.93),trace,(o,j)=>o.position.set((j-28)*.048,.129,0));
    for(let j=0;j<2;j++){
      const fan=group(deck,.92,.17,j?.49:-.49);
      fan.rotation.x=-Math.PI/2;
      disc(fan,dark,.427,.08,0);
      ring(fan,steel,.413,.017,.048);
      ring(fan,enamel,.375,.011,.046);
      disc(fan,black,.105,.1,.03);
      const blades=group(fan);fans.push(blades);
      repeat(blades,11,new T.BoxGeometry(.123,.263,.026),steel,(o,k,a)=>{
        o.rotation.set(.39,0,a+.4,'ZXY');
        o.position.set(-.22*Math.sin(a),.22*Math.cos(a),.056);
      });
    }
    box(deck,steel,.9,.11,.92,-.23,.192,0,.035);
    box(deck,black,.81,.045,.83,-.23,.255,0,.02);
    decal(deck,['APP','NPU','VPS'][i],.71,.225,-.23,.279,0).rotation.x=-Math.PI/2;
    repeat(deck,16,new T.BoxGeometry(.035,.19,.55),black,(o,j)=>o.position.set(-1.2+j*.091,.221,0));
    repeat(deck,16,new T.BoxGeometry(.041,.17,1.62),steel,(o,j)=>o.position.set(-1.28+j*.032,.209,0));
    for(let j=0;j<2;j++){
      box(deck,black,1.06,.09,.21,-.19,.198,j?.71:-.71);
    }
    const line=box(deck,orange,2.95,.025,.02,0,-.084,1.18);
    const light=glow(deck,.64,1,.04,1.2);
    deck.userData={line,light,lift:0};
  }
  return (t,p,x,y,still,node)=>{
    const active=Number(node.dataset.active||0);
    levels.forEach((deck,i)=>{
      const state=deck.userData;
      state.lift+=((i===active?1:0)-state.lift)*(still?1:.11);
      deck.position.y=(1-i)*(.57+.49*Math.sin(p*Math.PI))+.28*state.lift-.19;
      deck.position.z=state.lift*.32;
      state.light.material.opacity=state.lift;
      state.line.material=i===active?orange:dark;
    });
    fans.forEach(f=>f.rotation.z=-t*3.7);
    root.rotation.set(.42+.19*p+y*.14,.54+(p-.5)*1.16+.16*Math.sin(t*.42)+x*.3,-.08);
    root.scale.setScalar(1.02);
  };
}

// Coaxial impellers with individually swept blades.
export function turbine(root){
  const rotors=[];
  for(let j=0;j<3;j++){
    const g=group(root,0,0,(j-1)*.46);
    rotors.push(g);
    const radius=1.56-j*.21;
    barrel(g,j===1?copper:steel,radius+.08,radius,.14,0);
    ring(g,orange,radius+.026,.009,.074);
    const blade=new T.PlaneGeometry(1,1,16,5),pos=blade.attributes.position;
    for(let i=0;i<pos.count;i++){
      const u=pos.getX(i)+.5,v=pos.getY(i),r=.33+(radius-.33)*u;
      const a=.65*u*u+.28*v;
      pos.setXYZ(i,r*Math.cos(a),r*Math.sin(a),.26*v+.14*Math.sin(u*4));
    }
    blade.computeVertexNormals();
    const alloy=metal(j===1?0xe76729:0x919299,.23);
    alloy.side=T.DoubleSide;
    repeat(g,24,blade,alloy,(o,i,a)=>o.rotation.z=a);
    disc(g,black,.39,.33);
    ring(g,steel,.32,.019,.18);
  }
  disc(root,copper,.245,.1,.66);
  disc(root,black,.20,.06,.735);
  ring(root,orange,.16,.011,.77);
  return (t,p,x,y)=>{
    rotors.forEach((r,i)=>r.rotation.z=(i===1?-1:1)*(t*.36+p*3.8));
    root.rotation.set(.27+.22*Math.sin(t*.34)+y*.21,(p-.5)*1.95+x*.4,.22);
    root.scale.setScalar(1.19);
  };
}
