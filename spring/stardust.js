import * as T from './three.module.min.js';
const N = 49152, TAU = 2*Math.PI;
const rand = Math.random;

// Sample the two lobes and the point on a closed, curved heart surface.
function heart(i){
  const y=1-2*(i+.5)/N, angle=i*2.39996323;
  const x=Math.sqrt(1-y*y)*Math.cos(angle), z=Math.sqrt(1-y*y)*Math.sin(angle);
  let low=0, high=2;
  for(let j=0;j<14;j++){
    const r=(low+high)*.5;
    const f=(r*r-1)**3-(x*x+.05*z*z)*y**3*r**5;
    if(f<0)low=r;else high=r;
  }
  const radius=low*(.97+.03*rand())*.86;
  return [x*radius,y*radius-.105-.15*Math.max(0,y)**5*Math.exp(-32*x*x),z*radius*.67];
}
function crystal(i){
  const a=i%6*TAU/6;
  const segment=Math.floor(i/6)%10;
  const side=segment%2 ? -1 : 1;
  const branch=segment>=4;
  const length=rand();
  const u=branch ? .29+Math.floor((segment-4)/2)*.215+.16*length : length;
  const v=branch ? side*.218*length : 0;
  const radius=(branch ? .032 : .065)*(1-.7*length);
  const phi=rand()*TAU;
  const offset=v+radius*Math.cos(phi);
  return [u*Math.cos(a)-offset*Math.sin(a),u*Math.sin(a)+offset*Math.cos(a),radius*Math.sin(phi)+.19*Math.cos(3*a)*u*u];
}
function star(i){
  const edge=i%10;
  const a=Math.PI/2+edge*TAU/10,b=a+TAU/10;
  const outer=edge%2 ? .45 : 1, inner=edge%2 ? 1 : .45;
  const t=rand(),r=rand()<.23 ? 1 : Math.sqrt(rand());
  const ridge=edge%2 ? t : 1-t;
  return [r*((1-t)*outer*Math.cos(a)+t*inner*Math.cos(b)),
          r*((1-t)*outer*Math.sin(a)+t*inner*Math.sin(b)),
          (rand()<.5 ? -1 : 1)*(.47*(1-r)+.09*r*ridge)];
}
function galaxy(i){
  const r=rand()**.73,a=(i%4)*TAU/4+r*5.7+(rand()-.5)*(.33+r*.6);
  return [Math.cos(a)*r*1.18,Math.sin(a)*r,(rand()-.5)*(.19+.72*(1-r)**3)+.1*r*Math.sin(2*a)];
}
const generators={heart,star,snowflake:crystal,galaxy};
export function stardust(scene) {
  const geometry=new T.BufferGeometry();
  const positions=new Float32Array(N*3), velocities=new Float32Array(N*3);
  const tint=new Float32Array(N*3), sizes=new Float32Array(N);
  const palette=['#fff0b9','#ffc2dd','#90deff','#ccb3ff','#fff9eb','#81bfff'].map(c=>new T.Color(c));
  const shapes={};
  for(const key of ['galaxy','heart','snowflake','star']){
    const dest=new Float32Array(N*3);
    for(let i=0;i<N;i++){
      const [x,y,z]=generators[key](i);
      const scatter=(Math.random()-.5)*(i%8===0?.22:.04);
      dest[i*3]=x+scatter;
      dest[i*3+1]=y+scatter;
      dest[i*3+2]=z+scatter;
    }
    shapes[key]=dest;
  }
  positions.set(shapes.galaxy);
  for(let i=0;i<N;i++){
    palette[Math.floor(Math.random()*palette.length)].toArray(tint,i*3);
    sizes[i]=i%119===0 ? 10 : 1.45+Math.random()*2.7;
  }
  geometry.setAttribute('position',new T.BufferAttribute(positions,3));
  geometry.setAttribute('tint',new T.BufferAttribute(tint,3));
  geometry.setAttribute('size',new T.BufferAttribute(sizes,1));
  const material=new T.ShaderMaterial({
    uniforms:{scale:{value:1},time:{value:0},warm:{value:0}},
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,depthTest:false,
    vertexShader:`attribute vec3 tint;attribute float size;uniform float scale,time,warm;varying vec3 color;
    void main(){
      vec3 hue=mix(tint,vec3(1.,.15+.36*tint.g,.32+.35*tint.b),warm);
      float depth=(modelViewMatrix*vec4(position,0.)).z;
      color=hue*(.4+.14*sin(time+size*19.))*clamp(1.+depth*.32,.59,1.52);
      vec4 v=modelViewMatrix*vec4(position,1.);
      gl_Position=projectionMatrix*v;
      gl_PointSize=size*scale*clamp(1.+depth*.11,.75,1.35)*20./(-v.z);
    }`,
    fragmentShader:`varying vec3 color;
    void main(){
      vec2 uv=gl_PointCoord-.5;
      float r=dot(uv,uv);
      gl_FragColor=vec4(color, .83*exp(-r*60.)+.18*exp(-r*13.));
    }`
  });
  const stars=new T.Points(geometry,material);
  stars.frustumCulled=false;
  stars.renderOrder=10;
  scene.add(stars);
  let radius=1, followLimit=0, quietUntil=0,key='galaxy',last=0,activeUntil=0,settleUntil=0;
  const spinRates={galaxy:.32,snowflake:-.41,star:.47,heart:0};
  const localCursor=new T.Vector3(), localMotion=new T.Vector3();
  const inverse=new T.Quaternion();
  let spin=.27;
  stars.rotation.x=.7;
  const cursor=new T.Vector2(),motion=new T.Vector2();
  return {
    resize(aspect){
      followLimit=Math.min(1.7,aspect*.76);
      radius=Math.min(3.28,aspect*4.05);
      stars.scale.setScalar(radius);
      material.uniforms.scale.value=Math.min(2,devicePixelRatio)*Math.min(1.6,Math.max(.96,Math.min(innerHeight,innerWidth)/570));
    },
    move(x,y,posing=false){
      const now=performance.now();
      const px=(x-.5)*2.6, py=(.5-y)*2.6;
      if (posing) {
        quietUntil=now+300;
        motion.set(0,0);
      } else if (now<activeUntil && now>quietUntil) {
        motion.set(px-cursor.x,py-cursor.y).clampLength(0,.24);
        if(motion.length()<.045) motion.set(0,0);
      }
      cursor.set(px,py);
      activeUntil=now+550;
    },
    morph(next){
      key=next||'galaxy';
      velocities.fill(0);
      motion.set(0,0);
      quietUntil=performance.now()+650;
      settleUntil=quietUntil+1200;
    },
    update(t){
      const dt=Math.min(8,(t-last)/16.67);
      last=t;
      const dest=shapes[key], active=t<activeUntil;

      const phase=t%940;
      const beat=.115*Math.exp(-(((phase-160)/63)**2))+.065*Math.exp(-(((phase-355)/81)**2));
      const pulse=key==='heart' ? 1+beat : 1;
      const settle=1-Math.exp(-dt*.105);
      const decay=Math.pow(.79,dt);
      material.uniforms.time.value=t*.002;
      material.uniforms.warm.value+=((key==='heart'?1:0)-material.uniforms.warm.value)*settle;
      const speed=motion.length();
      const loose=active && t>quietUntil && speed>.015;
      stars.scale.setScalar(radius*pulse);
      const follow=1-Math.exp(-dt*.055);
      stars.position.x+=((active?cursor.x*followLimit:0)-stars.position.x)*follow;
      stars.position.y+=(3.55+(active?cursor.y*.59:0)-stars.position.y)*follow;
      // Rotate the complete cloud as a rigid body, keeping the silhouette intact.
      const orbit=t*.00072;
      const pitch=key==='galaxy' ? .77+.16*Math.sin(orbit) : .26*Math.sin(orbit);
      const yaw=(key==='heart' ? .23 : .39)*Math.cos(orbit)+(active ? cursor.x*.07 : 0);
      if(key==='heart'){
        spin-=Math.atan2(Math.sin(spin),Math.cos(spin))*settle;
      } else {
        spin=(spin+spinRates[key]*dt/60)%TAU;
      }
      stars.rotation.x+=(pitch-stars.rotation.x)*settle;
      stars.rotation.y+=(yaw-stars.rotation.y)*settle;
      stars.rotation.z=spin;

      // A held pose only changes the transform. Upload vertices during morphs and swipes.
      if(loose){
        settleUntil=t+1850;
        inverse.copy(stars.quaternion).invert();
        localCursor.set(cursor.x,cursor.y,0).applyQuaternion(inverse);
        localMotion.set(motion.x,motion.y,0).applyQuaternion(inverse);
      }
      if(!settleUntil)return;
      if(t>=settleUntil){
        positions.set(dest);
        velocities.fill(0);
        geometry.attributes.position.needsUpdate=true;
        settleUntil=0;
        return;
      }
      for(let k=0;k<positions.length;k+=3){
        const x=dest[k], y=dest[k+1];
        if(loose && k%7===0){
          const dx=positions[k]-localCursor.x,dy=positions[k+1]-localCursor.y;
          const force=Math.max(0,1-(dx*dx+dy*dy)*1.55);
          const wake=speed*(.1+(k%29)/125);
          velocities[k]+=wake*(localMotion.x-dy*.16);
          velocities[k+1]+=wake*(localMotion.y+dx*.16);
          velocities[k+2]+=speed*((k%43)/43-.5)*.21;
          velocities[k]+=force*(localMotion.x*.21-dy*.014);
          velocities[k+1]+=force*(localMotion.y*.21+dx*.014);
        }
        positions[k]+=(x-positions[k])*settle+velocities[k]*dt;
        positions[k+1]+=(y-positions[k+1])*settle+velocities[k+1]*dt;
        positions[k+2]+=(dest[k+2]-positions[k+2])*settle+velocities[k+2]*dt;
        velocities[k+2]*=decay;
        velocities[k]*=decay;velocities[k+1]*=decay;
      }
      motion.multiplyScalar(.64);
      geometry.attributes.position.needsUpdate=true;
    }
  };
}
