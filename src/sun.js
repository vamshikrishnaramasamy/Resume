import * as T from 'three';
import {mesh} from './studio.js';

export function sunrise(root){
  const uniforms={time:{value:0},scroll:{value:0},aspect:{value:1}};
  const sun=new T.ShaderMaterial({
    uniforms,
    vertexShader:`varying vec2 v;
      void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`varying vec2 v;
      uniform float time,scroll,aspect;
      float hash(vec2 a){
        vec3 p=fract(a.xyx*vec3(.1099,.117,.107));
        p+=dot(p,p.yzx+33.3);
        return fract((p.x+p.z)*p.y);
      }
      float noise(vec2 a){
        vec2 i=floor(a),f=fract(a);
        f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
          mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
      }
      float fbm(vec2 p){
        float v=0.,a=.55;
        for(int i=0;i<6;i++){
          v+=a*noise(p);a*=.49;
          p=mat2(1.64,1.18,-1.18,1.64)*p+17.;
        }
        return v;
      }
      void main(){
        float r=max(1.24,aspect*.97);
        vec2 uv=vec2((v.x-.5)*aspect,v.y+r-.31-scroll*.37);
        float d=length(uv)-r;
        float x=r*atan(uv.x,uv.y);
        float t=time*.125;
        vec2 q=vec2(x*4.,d*8.);
        float a=fbm(q+vec2(.1*t,-t));
        float b=fbm(q*2.05+vec2(a*4.-t,-a*2.));
        float f=fbm(vec2(x*27.+4.*b,d*14.-t*2.));
        float fire=exp(-max(d,0.)*(13.+13.*a))*(b*3.+f)*.74;
        float limb=exp(-abs(d)*115.);
        vec3 col=vec3(.018,.018,.02);
        if(d>0.){
          col+=vec3(1.,.245,.037)*fire*pow(f+.52,3.);
          col+=vec3(.7,.086,.008)*exp(-d*4.)*(.3+a);
          col+=vec3(1.,.8,.52)*limb*2.;
          vec2 s=uv*255.;
          col+=smoothstep(.998,1.,hash(floor(s)))*(1.-smoothstep(.0,.48,length(fract(s)-.5)));
        }else{
          float z=sqrt(max(0.,r*r-dot(uv,uv)));
          float clouds=fbm(vec2(x*3.+t,z*4.)+b*2.);
          col+=vec3(1.,.22,.04)*exp(d*12.)*pow(clouds,3.);
          col+=vec3(.99,.52,.19)*limb;
        }
        col+=.024*(hash(gl_FragCoord.xy)-.5);
        gl_FragColor=vec4(col,1.);
      }`
  });
  mesh(root,new T.PlaneGeometry(2,2),sun);
  return (t,p,x,y,still,node)=>{
    uniforms.time.value=t;uniforms.scroll.value=p;
    uniforms.aspect.value=node.clientWidth/node.clientHeight;
  };
}
