import './falling.js';
import {stardust} from './stardust.js?v=orbit49152';
import * as T from './three.module.min.js';
const $ = id => document.getElementById(id);
const renderer = new T.WebGLRenderer({canvas:$('world'),alpha:true,antialias:true});
const scene = new T.Scene(), camera = new T.PerspectiveCamera(35,1,.1,100);
const grove = new T.Group();
scene.add(grove,new T.HemisphereLight(0xfff4fc,0x9785b0,1.65));
const sunlight = new T.DirectionalLight(0xffe3bf,2.5);
sunlight.position.set(-4,7,2);
scene.add(sunlight);
const data = await fetch('tree.json').then(res=>res.json());
const bark = new T.BufferGeometry();
bark.setAttribute('position',new T.Float32BufferAttribute(data.vertices.flat(),3));
bark.setIndex(data.faces.flat());
bark.computeVertexNormals();
grove.add(new T.Mesh(bark,new T.MeshStandardMaterial({color:0x322339,side:T.DoubleSide})));
const random=Math.random, tau=2*Math.PI;
const dummy=new T.Object3D();
const petals=new T.InstancedMesh(new T.CircleGeometry(1,7),new T.MeshLambertMaterial({side:T.DoubleSide}),data.buds.length*5);
const buds=new T.InstancedMesh(new T.SphereGeometry(1,6,4),new T.MeshBasicMaterial(),data.buds.length);
grove.add(petals,buds);
petals.frustumCulled=buds.frustumCulled=false;
const colors=['#ffe6ef','#ffc7de','#ffacc9','#fff3e9'];
const flowers=data.buds.map(([x,y,z],i)=>{
  const rotation = random()*tau;
  const color=new T.Color(colors[i%4]);
  for(let j=0;j<5;j++) petals.setColorAt(i*5+j,color);
  return {x,y,z,rotation,size:.036+random()*.047,delay:random()*.55};
});
const stars=stardust(scene);
const received=new Set();
let yaw=0, growth=0, lastGrowth=-1, finalTimer;
const wishes = {
  snowflake: '冬天也有它悄悄生长的部分。',
  galaxy: '宇宙很大，允许你慢慢寻找。',
  star: '愿你的好奇心，永远有处安放。',
  heart: '记得把喜欢，也分一点给自己。'
};
function showVerse(text, closing = false) {
  const words = $('words');
  words.getAnimations().forEach(animation => animation.cancel());
  words.textContent = text;
  words.classList.toggle('closing', closing);
  if (!text || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  words.animate([
    {opacity: 0, transform: 'translateY(8px)'},
    {opacity: 1, transform: 'translateY(0)'}
  ], {duration: closing ? 1450 : 950, easing: 'cubic-bezier(.2,.6,.3,1)'});
}
let shape='';
function setShape(key){
  shape=key;lastGrowth=-1;
  clearTimeout(finalTimer);
  if(key) received.add(key);
  else received.clear();
  document.querySelectorAll('[data-key]').forEach(b=>b.classList.toggle('done',received.has(b.dataset.key)));
  stars.morph(key);
  document.querySelectorAll('[data-key]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.key===key)));
  showVerse(wishes[key] || '');
  $('reset').hidden=!received.size;
  if (received.size === 4) {
    finalTimer = setTimeout(() => showVerse('山水一程，祝你尽兴。', true), 3900);
  }
}
document.querySelectorAll('[data-key]').forEach(b=>b.onclick=()=>setShape(b.dataset.key));
$('reset').onclick=()=>setShape('');
const music = $('music');
const audio = $('recording');
let musicEnabled = true;
function syncMusic(){
  music.textContent = audio.paused ? '♫　音乐关' : '♫　音乐开';
  music.setAttribute('aria-pressed', String(!audio.paused));
}
function playMusic(){
  if (!musicEnabled || !audio.paused) return;
  audio.play().catch(() => {
    if (musicEnabled && audio.paused) music.textContent = '♫　重试音乐';
  });
}
audio.addEventListener('playing',syncMusic);
audio.addEventListener('pause',syncMusic);
music.onclick = () => {
  musicEnabled = audio.paused;
  if (musicEnabled) playMusic();
  else audio.pause();
};
$('commands').addEventListener('click', playMusic);
$('world').addEventListener('click', playMusic);
function steer(x,y){
  yaw=(x-.5)*.23;
  stars.move(x,y);
}
$('world').onpointermove=e=>steer(e.clientX/innerWidth,e.clientY/innerHeight);

function resize(){
  const w=innerWidth,h=innerHeight;
  renderer.setPixelRatio(Math.min(devicePixelRatio,2));
  renderer.setSize(w,h);
  camera.aspect=w/h;
  camera.position.set(0,3,20);
  camera.lookAt(0,2.85,0);
  camera.updateProjectionMatrix();
  stars.resize(camera.aspect);
  grove.scale.setScalar(Math.min(1.18,camera.aspect*.93));
  grove.position.set(-camera.aspect*6.45,-.32,-1);
  landscape(w,h);
}
const lake=document.createElement('canvas');
const lakeBrush=lake.getContext('2d');
const skyBrush=$('sky').getContext('2d');
let lastRipple=0;
function ripple(time){
  if(time-lastRipple<40)return;
  lastRipple=time;
  const top=$('sky').height-lake.height;
  for(let row=0;row<lake.height;row+=4){
    const distance=row/lake.height;
    const wave=Math.sin(row*.15-time*.002)+.6*Math.sin(row*.37+time*.003);
    const shift=wave*(2+distance*14);
    const sy=Math.max(0,Math.min(lake.height-4,row+Math.round(wave*distance*4)));
    skyBrush.drawImage(lake,30+shift,sy,lake.width-60,4,0,top+row,lake.width-60,4);
  }
}
function landscape(w,h){
  const canvas=$('sky'), c=canvas.getContext('2d');
  canvas.width=w*2;canvas.height=h*2;c.scale(2,2);
  const gradient=c.createLinearGradient(0,0,0,h);
  for(const [p,color] of [[0,'#090f2c'],[.38,'#18254b'],[.61,'#464672'],[.72,'#db98a7'],[.76,'#524879'],[1,'#080e26']])gradient.addColorStop(p,color);
  c.fillStyle=gradient;c.fillRect(0,0,w,h);
  for(let i=0;i<w;i++){
    c.fillStyle='rgba(255,245,226,'+random()*.8+')';
    c.beginPath();c.arc(random()*w,random()*h*.6,random()*1.1,0,tau);c.fill();
  }
  const radius=Math.min(w,h)*.047;
  const halo=c.createRadialGradient(w*.808,h*.24,0,w*.808,h*.24,radius*5);
  halo.addColorStop(0,'#fff3c699');halo.addColorStop(.32,'#f4dfde28');halo.addColorStop(1,'#c2caff00');
  c.fillStyle=halo;c.fillRect(0,0,w,h);
  c.shadowBlur=radius*1.9;c.shadowColor='#ffe6ba';c.fillStyle='#fff0d7';
  c.beginPath();c.arc(w*.808,h*.24,radius,0,tau);c.fill();c.shadowBlur=0;
  for(let j=0;j<5;j++){
    c.fillStyle=['#665e87','#4b4973','#353863','#24284e','#101b39'][j];
    c.beginPath();c.moveTo(0,h*.745);
    for(let x=0;x<=w;x++){
      const peak=Math.sin(x*.012+j*9)*.033+Math.cos(x*.034+j)*.014+Math.sin(x*.093+j)*.005+random()*.003;
      c.lineTo(x,h*Math.min(.745,.61+.025*j+peak*.68+.06*Math.sin(Math.PI*x/w)));
    }
    c.lineTo(w,h*.745);c.fill();
  }
  const horizon=h*.745;
  for(let i=0;i<450;i++){
    const x=random()*w;
    const height=(.003+random()*.02)*h*(.3+Math.abs(x/w-.5));
    c.fillStyle='#111932';
    c.fillRect(x,horizon-height,2+random()*7,height);
  }
  for(let i=0;i<150;i++){
    const x=random()*w, y=horizon-random()*h*.017;
    c.fillStyle=random()<.6?'#ffd295':'#ffaf8477';
    c.fillRect(x,y,random()*2+1,1.6);
    c.fillStyle='#ffc69733';
    c.fillRect(x,horizon+random()*12,1,random()*13);
  }
  for(let i=0;i<440;i++){
    const y=random();
    const x=w*.808+(random()-.5)*(.02+.14*y)*w;
    c.fillStyle='rgba(255,222,173,'+(.12+random()*.36)*(1-y)+')';
    c.fillRect(x,horizon+h*.255*y,random()*w*.024,.9);
  }
  for(let i=0;i<2800;i++){
    const y=random(),x=random()*w;
    c.fillStyle=Math.abs(x/w-.808)<.03+y*.07?'#ffe6c555':'#c5cbff15';
    c.fillRect(x,h*(.747+.253*y),random()*w*.043,.8);
  }
  lake.width=canvas.width+60;
  lake.height=Math.floor(h*.255*2);
  lakeBrush.drawImage(canvas,0,canvas.height-lake.height,canvas.width,lake.height,0,0,lake.width,lake.height);
  c.resetTransform();

}
function bloom(){
  const light=received.has('snowflake'), leaf=received.has('galaxy');

  const target=.39+received.size*.155;
  growth+=(target-growth)*.055;
  if(Math.abs(lastGrowth-growth)<.001)return;
  lastGrowth=growth;
  const green=new T.Color('#a2c9b6');
  const color=new T.Color(leaf?'#b3eed0':light?'#ffe1a4':'#ffeafe');
  flowers.forEach(({x,y,z,rotation,size,delay},i)=>{
    const amount=Math.max(0,Math.min(1,(growth-delay)*3));
    dummy.position.set(x,y,z);
    dummy.rotation.set(.3,0,rotation);
    dummy.scale.setScalar((light||leaf) ? .038 : amount*.026);
    const foliage=i%6===0;
    if(foliage){
      dummy.scale.set(.029,.065,.019);
      dummy.rotation.z=rotation;
    }else if(leaf)dummy.scale.y*=2.2;
    dummy.updateMatrix();buds.setMatrixAt(i,dummy.matrix);buds.setColorAt(i,foliage ? green : light && i%2===0 ? sunlight.color : color);
    for(let j=0;j<5;j++){
      const angle=rotation+j*tau/5, s=size*amount;
      dummy.position.set(x+Math.cos(angle)*s,y+Math.sin(angle)*s,z+.014);
      dummy.rotation.set(.22,.3,angle);dummy.scale.set(s,s*.67,s*.36);
      dummy.updateMatrix();petals.setMatrixAt(i*5+j,dummy.matrix);
    }
  });
  petals.instanceMatrix.needsUpdate=buds.instanceMatrix.needsUpdate=buds.instanceColor.needsUpdate=true;
}
function animate(t){
  grove.rotation.y+=(yaw+.05*Math.sin(t*.00055)-grove.rotation.y)*.05;
  ripple(t);
  bloom();
  stars.update(t);
  renderer.render(scene,camera);
  requestAnimationFrame(animate);
}
addEventListener('resize',resize);resize();

let pendingLoad;let stream=null,recognizer=null,cameraActive=false,session=0,loopId=0,candidateSince=0,candidate='',streak=0;const gestureMap={Open_Palm:['galaxy','张开手掌'],Closed_Fist:['snowflake','握拳'],Victory:['star','比耶'],Thumb_Up:['heart','点赞']};function stopCam(message='摄像头已关闭，仍可使用触屏或鼠标。'){pendingLoad?.abort();session++;cameraActive=false;clearTimeout(loopId);if(stream)stream.getTracks().forEach(t=>t.stop());stream=null;$('video').srcObject=null;$('preview').classList.add('hidden');$('stopCamera').classList.add('hidden');$('cameraBtn').classList.remove('hidden');$('cameraBtn').disabled=false;$('cameraBtn').textContent='开启 AI 手势魔法';$('cameraStatus').textContent=message;candidateSince=0;candidate='';streak=0}$('stopCamera').onclick=()=>stopCam();const wechatHint = /MicroMessenger/i.test(navigator.userAgent)
  ? '也可从微信右上角菜单用 Safari 打开此页。' : '';
$('cameraBtn').onclick = async () => {
  playMusic();
  const status = $('cameraStatus');
  if (!navigator.mediaDevices?.getUserMedia) {
    status.textContent = '这个浏览器没有提供摄像头入口。' + (wechatHint || '请用系统浏览器打开 HTTPS 链接。');
    return;
  }
  const id = ++session;
  const video = $('video');
  let stage = 'camera', timer;
  const report = message => { if (id === session) status.textContent = message; };
  $('cameraBtn').disabled = true;
  $('cameraBtn').textContent = '正在准备魔法…';
  $('stopCamera').classList.remove('hidden');
  report('请允许使用摄像头。' + wechatHint);
  try {
    const input = await navigator.mediaDevices.getUserMedia({
      video: {facingMode: {ideal:'user'}, width:{ideal:480}, height:{ideal:360}}, audio:false
    });
    if (id !== session) { input.getTracks().forEach(track => track.stop()); return; }
    stream = input;
    stage = 'video';
    report('摄像头已授权，正在打开取景框…');
    $('preview').classList.remove('hidden');
    video.muted = true;
    video.playsInline = true;
    video.srcObject = input;
    timer = setTimeout(() => {
      if (id === session) stopCam('已授权，但没有收到摄像头画面。请重新开启。' + wechatHint);
    }, 15000);
    await video.play();
    clearTimeout(timer);
    if (id !== session) return;
    stage = 'model';
    if (!recognizer) {
      const controller = new AbortController();
      pendingLoad = controller;
      let phase = '读取手势程序';
      const progress = message => {
        if (id !== session) return;
        phase = message;
        report(message);
        clearTimeout(timer);
        timer = setTimeout(() => {
          if (id === session) stopCam(phase + ' 超时。请再次开启，已下载的小文件会复用。' + wechatHint);
        }, 90000);
      };
      progress('正在读取手势程序…');
      const {loadRecognizer} = await import('../assets/gesture/mobile-loader.mjs');
      const model = await loadRecognizer(progress, controller.signal);
      if (id !== session) { model.close(); return; }
      recognizer = model;
    }
    cameraActive = true;
    $('cameraBtn').classList.add('hidden');
    report('AI 已开启，请将整只手放入取景框。');
    loopId = setTimeout(detect, 0);
  } catch (error) {
    if (id !== session) return;
    console.warn(error);
    let message = '浏览器未能打开摄像头，请关闭占用相机的应用后重试。';
    if (stage === 'model') message = '摄像头已打开，但识别程序或模型加载失败。请重试。';
    else if (stage === 'video') message = '摄像头已授权，但浏览器未能播放画面。';
    else if (error.name === 'NotAllowedError') message = '相机权限未开启。请检查手机设置中的相机权限，再重新开启。';
    stopCam(message + wechatHint);
  } finally { clearTimeout(timer); }
};
// Copy decoded pixels to a small canvas to decouple inference from the mobile video texture.
const inferenceCanvas = document.createElement('canvas');
const inferenceContext = inferenceCanvas.getContext('2d');
function detect() {
  if (!cameraActive) return;
  try {
    const video = $('video'), now = performance.now();
    if (video.readyState < 2 || !video.videoWidth || !video.videoHeight) {
      $('cameraStatus').textContent = '取景已开启，正在等待可识别的视频帧。' + wechatHint;
    } else {
      const ratio = Math.min(1, 480 / Math.max(video.videoWidth, video.videoHeight));
      const width = Math.max(1, Math.round(video.videoWidth * ratio));
      const height = Math.max(1, Math.round(video.videoHeight * ratio));
      if (inferenceCanvas.width !== width || inferenceCanvas.height !== height) {
        inferenceCanvas.width = width;
        inferenceCanvas.height = height;
      }
      inferenceContext.drawImage(video, 0, 0, width, height);
      const result = recognizer.recognizeForVideo(inferenceCanvas, now);
      const hand = result.landmarks?.[0];
      
      const gesture = result.gestures?.[0]?.[0];
      const next = gesture?.score >= .60 && gestureMap[gesture.categoryName] ? gesture.categoryName : '';
      if (hand) stars.move(1-hand[9].x, hand[9].y, Boolean(next));
      if (next !== candidate) {
        candidate = next;
        candidateSince = now;
        streak = 0;
      }
      streak++;
      if (next && streak >= 3 && now-candidateSince >= 180) {
        const [targetShape, label] = gestureMap[next];
        if (shape !== targetShape) setShape(targetShape);
        $('cameraStatus').textContent = '识别到：' + label + ' · ' + {snowflake:'雪花',galaxy:'星河',star:'星星',heart:'爱心'}[targetShape];
      } else if (!next) {
        $('cameraStatus').textContent = hand ? '已看到手，请保持张手、握拳、比耶或点赞。' : '还没看到手，请将整只手移入取景框。';
      }
    }
    loopId = setTimeout(detect, 80);
  } catch (error) {
    console.warn(error);
    stopCam('视频帧处理失败，请重新开启。' + wechatHint);
  }
}
addEventListener('pagehide',()=>{if(stream)stopCam()});

requestAnimationFrame(animate);
