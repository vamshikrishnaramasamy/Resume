(() => {
  const stage = document.querySelector('.stage');
  const hero=stage.querySelector('.hero');
  const canvas = document.querySelector('#space');
  const gl = canvas.getContext('webgl2', {alpha:false,antialias:false});
  if(!gl)stage.classList.add('static-orbit');
  const dust = document.querySelector('#stars');
  const ctx = dust.getContext('2d');
  const button = document.querySelector('#motion-toggle');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let paused = reduced.matches, time=0, last=0, x=0, y=0, mx=0, my=0;
  let w,h,progress=0,program;
  const stars = Array.from({length:2900},()=>[Math.random()*2-1,Math.random()*2-1,Math.random(),Math.random()]);
  const vertex = `#version 300 es
    void main(){
      vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);
      gl_Position=vec4(p*2.-1.,0.,1.);
    }`;
  const fragment = `#version 300 es
    precision highp float;
    uniform vec2 resolution, center, mouse;
    uniform float t, travel, scale;
    out vec4 color;
    float hash(vec2 p){
      vec3 a=fract(p.xyx*vec3(.1031,.103,.0973));
      a+=dot(a,a.yzx+33.33);
      return fract((a.x+a.y)*a.z);
    }
    float noise(vec2 p){
      vec2 i=floor(p),f=fract(p);
      f=f*f*(3.-2.*f);
      return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
                 mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
    }
    vec3 fire(float a){
      return vec3(1.8*a,.68*pow(a,1.45),.27*pow(a,2.2));
    }
    // Differential rotation and sheared turbulence in the disk plane.
    vec3 disk(vec2 p){
      float r=length(p);
      float a=atan(p.y,p.x)+t*2.8/pow(r,.95)+travel*3.;
      vec2 q=vec2(r*19.,a*2.+r*2.);
      q.x+=.38*noise(vec2(a*4.,r*3.))+sin(t*.22+a*3.)*.18;
      float n=.43*noise(q)+.275*noise(q*2.31)+.165*noise(q*5.)+.09*noise(q*12.)+.04*noise(q*19.);
      float heat=smoothstep(2.65,3.2,r)*exp(-.36*max(0.,r-3.2));
      float energy=(.35+2.9*n*n)*heat*(1.25-.48*p.x/r);
      return fire(energy);
    }
    void main(){
      vec2 uv=(gl_FragCoord.xy-center)/scale;
      float angle=.24+mouse.x*.09+travel*1.84+.045*sin(t*.32);
      uv=mat2(cos(angle),-sin(angle),sin(angle),cos(angle))*uv;
      float tilt=.18+mouse.y*.10+.07*sin(t*.4)+travel*.38;
      vec3 eye=vec3(0.,sin(tilt),cos(tilt));
      vec3 up=vec3(0.,eye.z,-eye.y);
      vec3 pos=eye*13.;
      vec3 dir=normalize(-pos+uv.x*vec3(1.,0.,0.)+uv.y*up);
      vec3 light=vec3(.014,.014,.022);
      float nearest=13.;
      // Integrate a light ray in a central field, sampling every disk crossing.
      float angular=dot(cross(pos,dir),cross(pos,dir));
      for(int i=0;i<82;i++){
        float r=length(pos);
        nearest=min(nearest,r);
        if(r<.91 || r>16.) break;
        float dt=r*.074;
        vec3 prev=pos;
        dir-=1.5*angular*pos*dt/(r*r*r*r*r);
        pos+=dir*dt;
        if(prev.y*pos.y<0.){
          vec3 hit=mix(prev,pos,prev.y/(prev.y-pos.y));
          light+=disk(hit.xz);
        }
        float gas=exp(-abs(pos.y)*3.2-abs(r-3.4)*.72);
        light+=vec3(.65,.103,.018)*gas*dt*.32;
      }
      float ring=abs(length(uv)-2.65);
      light+=vec3(1.,.34,.08)*(.12*exp(-ring*3.)+1.5*exp(-ring*95.));
      light+=vec3(.14,.032,.009)*exp(-abs(uv.y)*1.2);
      light*=mix(.03,1.,smoothstep(1.52,2.62,length(uv)));
      light=1.-exp(-light*1.6);
      // The inner rim stretches into spiralling filaments as the eye moves through.
      if(travel>.29){
        vec2 ray=(gl_FragCoord.xy-center)/resolution.y;
        float a=atan(ray.y,ray.x);
        float r=length(ray);
        float bend=a+.63*log(.03+r)+travel*4.;
        float depth=1./(.115+r)+travel*7.+t*.36;
        float strands=noise(vec2(bend*93.,depth*.17));
        float ripples=noise(vec2(bend*8.,depth*11.));
        float arc=sin(depth*9.+.9*sin(6.*bend)+ripples*.75);
        float power=pow(max(0.,arc),14.)*.58+pow(strands,9.)*3.+.04;
        power*=smoothstep(.035,.22,r)*smoothstep(.3,.6,travel)*(1.-smoothstep(.82,1.,travel));
        light+=fire(power*(.57+.52*sin(bend*3.+t*.25)));
      }
      light+=.027*(hash(gl_FragCoord.xy)-.5);
      color=vec4(light,1.);
    }`;
  function compile(type,source){
    const shader=gl.createShader(type);
    gl.shaderSource(shader,source);
    gl.compileShader(shader);
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program,shader);
  }
  const uniforms={};
  if(gl){
    program=gl.createProgram();
    compile(gl.VERTEX_SHADER,vertex);
    compile(gl.FRAGMENT_SHADER,fragment);
    gl.linkProgram(program);
    gl.useProgram(program);
    for(const name of ['resolution','center','mouse','scale','t','travel']){
      uniforms[name]=gl.getUniformLocation(program,name);
    }
  }
  const clamp=v=>Math.min(1,Math.max(0,v));
  function resize(){
    w=stage.clientWidth; h=stage.clientHeight;
    const ratio=Math.min(devicePixelRatio*1.18,2,Math.sqrt(2250000/(w*h)));
    dust.width=w*ratio; dust.height=h*ratio;
    ctx.setTransform(ratio,0,0,ratio,0,0);
    canvas.width=w*ratio;canvas.height=h*ratio;
    gl?.viewport(0,0,canvas.width,canvas.height);
    scroll();render();
  }
  function render(){
    const compact=w<780 || w/h<=1;
    const p=paused?0:progress;
    if(hero.inert!==(p>.27))hero.inert=p>.27;
    const cx=w*(.5+(compact?0:.247)*(1-clamp(p*2.3)));
    const cy=h*(.5+(compact?.19:0)*(1-clamp(p*2.3)));
    const radius=Math.min(w*(compact?.213:.126),h*(compact?.128:.232))*(1+12*p**3);
    if(gl&&!gl.isContextLost()){
      const loc=name=>uniforms[name];
      const ratio=canvas.width/w;
      gl.uniform2f(loc('resolution'),canvas.width,canvas.height);
      gl.uniform2f(loc('center'),cx*ratio,(h-cy)*ratio);
      gl.uniform2f(loc('mouse'),x,y);
      gl.uniform1f(loc('scale'),radius*ratio/2.65);
      gl.uniform1f(loc('t'),time);
      gl.uniform1f(loc('travel'),p);
      gl.drawArrays(gl.TRIANGLES,0,3);
    }
    if(stage.classList.contains('static-orbit')){
      stage.style.backgroundSize=(100+260*p)+'% auto';
      if(!p)stage.style.backgroundSize='';
    }
    ctx.clearRect(0,0,w,h);
    ctx.lineWidth=1;
    for(const [a,b,c,d] of stars){
      const z=1.02-((c+time*.009+p*1.85)%1);
      const dx=(a*w+x*9)/z,dy=(b*h+y*9)/z;
      const r=Math.hypot(dx,dy);
      if(r<radius*.98 && p<.5 || Math.abs(dx)>w || Math.abs(dy)>h) continue;
      const trail=.0004+p**3*.26;
      ctx.strokeStyle=d>.76?'#ff8852':'#fff2dc';
      ctx.globalAlpha=clamp((1-z)*1.3)*(.38+d*.62)*(.86+.14*Math.sin(time*1.1+a*15));
      ctx.beginPath();
      ctx.moveTo(cx+dx,cy+dy);
      ctx.lineTo(cx+dx*(1+trail)+d*1.3,cy+dy*(1+trail)+.5);
      ctx.stroke();
    }
    ctx.globalAlpha=1;
    stage.style.setProperty('--p',p);
    stage.style.setProperty('--out',clamp(1-p*3.7));
    stage.style.setProperty('--veil',clamp((p-.85)*5));
    stage.style.setProperty('--shade',clamp((p-.14)*6));
  }
  function scroll(){
    const run=stage.parentElement.offsetHeight-h;
    progress=run>0 ? clamp(scrollY/(run+h*.37)) : 0;
  }
  function sync(){
    button.setAttribute('aria-pressed',paused);
    button.querySelector('span').textContent=paused?'Play motion':'Pause motion';
    const below = stage.parentElement.getBoundingClientRect().bottom <= 0;
    const offset = scrollY - stage.parentElement.offsetHeight;
    document.documentElement.classList.toggle('still',paused);
    if(below) window.scrollTo({top:stage.parentElement.offsetHeight+offset,behavior:'instant'});
    scroll();render();
  }
  button.onclick=()=>{paused=!paused;sync();};
  reduced.onchange=()=>{paused=reduced.matches;sync();};
  addEventListener('pointermove',e=>{mx=e.clientX/w-.5;my=e.clientY/h-.5;});
  addEventListener('scroll',scroll,{passive:true});
  canvas.addEventListener('webglcontextlost',()=>{
    canvas.style.visibility='hidden';
    stage.classList.add('static-orbit');
  });
  const end=stage.parentElement;
  function frame(now){
    if(!paused && !document.hidden && scrollY<end.offsetHeight && now-last>15){
      time+=Math.min(.06,(now-last)/1000);
      last=now;
      x+=(mx-x)*.09;y+=(my-y)*.09;
      render();
    }
    requestAnimationFrame(frame);
  }
  resize();sync();
  new ResizeObserver(resize).observe(stage);
  requestAnimationFrame(frame);
})();
