const $=id=>document.getElementById(id);const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;let snowOn=!reduced;const snow=$('snow'),sc=snow.getContext('2d');let flakes=[],sw,sh;const canopy=document.querySelector('.canopy');
const flowerSites=[...canopy.querySelectorAll('use')].map(el=>{
  const m=el.transform.baseVal.getItem(0).matrix;
  return {x:m.e,y:m.f,leaf:el.getAttribute('href')==='#leaf'};
}).filter(p=>p.x>3 && p.y>12);
let crownRect;
function release(f,warm=false){
  const site=flowerSites[Math.floor(Math.random()*flowerSites.length)];
  const unit=crownRect.width/350;
  f.x=crownRect.left+site.x*unit;f.y=crownRect.top+site.y*unit;
  f.leaf=site.leaf && Math.random()<.3;f.wind=(.18+Math.random()*1.55)*Math.max(.65,sw/sh);
  if(warm){
    const age=Math.random()*Math.min((sw-f.x)/f.wind,(sh-f.y)/(f.v+.32));
    f.x+=age*f.wind;f.y+=age*(f.v+.32);
  }
}
function resizeSnow(){
  const d=Math.min(devicePixelRatio||1,2);sw=innerWidth;sh=innerHeight;
  snow.width=sw*d;snow.height=sh*d;sc.setTransform(d,0,0,d,0,0);
  crownRect=canopy.getBoundingClientRect();
  flakes=Array.from({length:Math.min(490,Math.floor(sw/3)+115)},()=>{
    const f={v:.25+Math.random()*.7,o:.15+Math.random()*.45};release(f,true);return f;
  });
}
resizeSnow();addEventListener('resize',resizeSnow);const petal = new Path2D('M0 7 C-6 3 -7 -2 -4 -7 L-1 -5 L1 -8 C6 -5 7 1 0 7Z');
const driftingLeaf=new Path2D("M0 7 Q-6 0 0 -8 Q6 -2 0 7Z");
let previousSkyTime=0;
function snowLoop(time=0){
  const delta=Math.min(2,(time-previousSkyTime)/16.67);
  previousSkyTime=time;
  sc.clearRect(0,0,sw,sh);
  for(const [i,f] of flakes.entries()){
    if(snowOn){
      f.y+=(f.v+.32+Math.sin(f.x*.013+i)*.15)*delta;
      f.x+=(f.wind+.48*Math.sin(time*.0018+f.y*.005)+Math.sin(f.y*.018+i)*.45)*delta;
    }
    if(f.y>sh+12||f.x>sw+12)release(f);
    sc.save();sc.translate(f.x,f.y);sc.rotate(i+f.y*.012);
    sc.scale((.25+f.v)*(.25+.75*Math.abs(Math.cos(i+f.y*.018))),.3+f.v);
    sc.fillStyle=f.leaf?'#abc9af':i%3?'#ffd4e2':'#ffaacf';
    sc.globalAlpha=(.23+f.o)*(f.x>sw*.31 && f.x<sw*.72 ? .58 : 1);sc.fill(f.leaf?driftingLeaf:petal);
    sc.restore();
  }
  requestAnimationFrame(snowLoop);
}snowLoop();$('snowToggle').textContent=snowOn?'暂停飘落':'开启飘落';$('snowToggle').onclick=()=>{snowOn=!snowOn;$('snowToggle').textContent=snowOn?'暂停飘落':'开启飘落';$('snowToggle').setAttribute('aria-pressed',String(!snowOn))};