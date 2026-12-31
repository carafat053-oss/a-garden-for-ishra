'use strict';
(()=>{
const $=id=>document.getElementById(id);
const panels=['intro','journey','reveal','secret','letter'];
const audio=$('music'),sound=$('sound'),magic=$('magic'),mctx=magic.getContext('2d');
let current='intro', timers=[], generation=0, animFrame=0, isPlaying=false, burst=[];
const reduced=window.Garden.reduced;
function setMusic(playing) {
 if(playing){audio.volume=.74;audio.play().then(()=>{isPlaying=true;updateSound()}).catch(()=>{isPlaying=false;updateSound()})}
 else {audio.pause();isPlaying=false;updateSound()}
}
function updateSound(){sound.setAttribute('aria-pressed',String(isPlaying));sound.setAttribute('aria-label',isPlaying?'Mute music':'Play music');sound.title=isPlaying?'Mute music':'Play music'}
sound.addEventListener('click',()=>setMusic(!isPlaying));audio.addEventListener('play',()=>{isPlaying=true;updateSound()});audio.addEventListener('pause',()=>{isPlaying=false;updateSound()});
function cancelTimers(){timers.forEach(clearTimeout);timers=[];generation++}
function later(fn,ms){const g=generation;timers.push(setTimeout(()=>{if(g===generation)fn()},ms))}
function show(scene){
 current=scene;document.body.dataset.scene=scene;
 for(const name of panels){const p=$(name),on=name===scene;
 const behind=(scene==='secret'||scene==='letter')&&name==='reveal';
 p.classList.toggle('active',on||behind);p.setAttribute('aria-hidden',String(!on));p.inert=!on;
 }
 const progress=scene==='intro'?0:scene==='journey'?1:2;
 document.querySelectorAll('.progress i').forEach((e,i)=>e.classList.toggle('active',i===progress));
 $('replay').classList.toggle('visible',scene!=='intro'&&scene!=='letter'&&scene!=='secret');
 Garden.setScene(scene==='secret'||scene==='letter'?'reveal':scene);
}
function sizeMagic(){magic.width=Math.round(innerWidth*Math.min(devicePixelRatio||1,1.5));magic.height=Math.round(document.querySelector('main').clientHeight*Math.min(devicePixelRatio||1,1.5));mctx.setTransform(Math.min(devicePixelRatio||1,1.5),0,0,Math.min(devicePixelRatio||1,1.5),0,0)}
window.addEventListener('resize',sizeMagic,{passive:true});sizeMagic();
function clearMagic(){cancelAnimationFrame(animFrame);mctx.clearRect(0,0,innerWidth,document.querySelector('main').clientHeight)}
function portraitParticles(done){
 if(reduced){done();return}
 const photo=$('portrait'),rect=$('portraitFrame').getBoundingClientRect();
 const w=innerWidth,h=document.querySelector('main').clientHeight;
 if(!photo.complete||!photo.naturalWidth){done();return}
 const c=document.createElement('canvas');let cols=w<550?53:72,rows=w<550?63:85;c.width=cols;c.height=rows;let g=c.getContext('2d',{willReadFrequently:true});
 const ratio=Math.max(cols/photo.naturalWidth,rows/photo.naturalHeight),pw=photo.naturalWidth*ratio,ph=photo.naturalHeight*ratio;
 g.drawImage(photo,(cols-pw)/2,(rows-ph)*.46,pw,ph);
 const pixels=g.getImageData(0,0,cols,rows).data;
 let parts=[];for(let y=0;y<rows;y++){for(let x=0;x<cols;x++){
  let nx=(x+.5-cols/2)/(cols/2),ny=(y+.5-rows/2)/(rows/2);if(nx*nx+ny*ny>1.06)continue;
  const i=4*(y*cols+x),ang=Math.random()*Math.PI*2,rad=(.22+Math.random()*.48)*Math.max(w,h);
  let tx=rect.left+(x+.5)*rect.width/cols,ty=rect.top+(y+.5)*rect.height/rows;
  parts.push({tx,ty,sx:w*(.10+Math.random()*.80),sy:h*(.62+Math.random()*.34),col:'rgb('+pixels[i]+','+pixels[i+1]+','+pixels[i+2]+')',size:Math.max(1,rect.width/cols*.85),phase:Math.random()*6.28,delay:Math.random()*.22});
 }}
 const start=performance.now(), duration=3400, gen=generation;
 function frame(now){
  if(gen!==generation)return;
  let t=Math.min(1,(now-start)/duration);mctx.clearRect(0,0,w,h);
  for(const p of parts){
   let q=Math.max(0,Math.min(1,(t-p.delay)/(1-p.delay)));q=q*q*(3-2*q);
   let swirl=Math.sin(q*Math.PI)*Math.min(w,h)*(.13+.10*Math.sin(p.phase));
   let px=p.sx+(p.tx-p.sx)*q+swirl*Math.cos(p.phase+q*7),py=p.sy+(p.ty-p.sy)*q-swirl*.66*Math.sin(p.phase+q*7);let rad=p.size*(.19+.81*q);
   mctx.globalAlpha=Math.min(1,t*6)*(.65+.35*q);
   mctx.fillStyle=q>.80?p.col:(Math.sin(p.phase+t*15)>.38?'#fff9eb':'#d8b6fb');mctx.beginPath();mctx.arc(px,py,rad,0,Math.PI*2);mctx.fill()
  }
  mctx.globalAlpha=1;
  if(t<1){animFrame=requestAnimationFrame(frame)}else{done();let st=performance.now();function fade(now){if(gen!==generation)return;let f=(now-st)/800;if(f>=1){mctx.clearRect(0,0,w,h);return}mctx.clearRect(0,0,w,h);mctx.globalAlpha=(1-f)*.64;for(const p of parts){mctx.fillStyle=p.col;mctx.beginPath();mctx.arc(p.tx,p.ty,p.size,0,Math.PI*2);mctx.fill()}mctx.globalAlpha=1;animFrame=requestAnimationFrame(fade)}animFrame=requestAnimationFrame(fade)}
 }
 animFrame=requestAnimationFrame(frame)
}
function reveal(){
 cancelTimers();clearMagic();$('reveal').classList.remove('visible');show('reveal');
 // Let the portrait settle into layout before using its coordinates.
 later(()=>portraitParticles(()=>{$('reveal').classList.add('visible');later(()=>$('openSecret').focus({preventScroll:true}),1500)}),80)
}
function enter(){
 cancelTimers();clearMagic();$('reveal').classList.remove('visible');$('journeyCaption').style.opacity='1';$('journeyCaption').textContent='A little world, just for you.';show('journey');
 if(reduced){reveal();return}
 $('journeyCaption').style.opacity='0';
 later(()=>{$('journeyCaption').textContent='A little world, just for you.';$('journeyCaption').style.opacity='1'},6800);
 later(()=>{$('journeyCaption').style.opacity='0'},9600);
 later(reveal,10900)
}
function reset(){cancelTimers();clearMagic();$('reveal').classList.remove('visible');$('pin').value='';show('intro');$('start').focus({preventScroll:true});audio.currentTime=0;}
function returnGarden(){cancelTimers();clearMagic();show('reveal');$('reveal').classList.add('visible');$('openSecret').focus({preventScroll:true})}
function unlockSparkles(){
 clearMagic();if(reduced)return;const w=innerWidth,h=document.querySelector('main').clientHeight;let p=Array.from({length:70},()=>({a:Math.random()*Math.PI*2,s:Math.random()*240+50,r:Math.random()*2+1,h:Math.random()>.55}));let st=performance.now(),gen=generation;
 function f(now){if(gen!==generation)return;const t=Math.min(1,(now-st)/1450);mctx.clearRect(0,0,w,h);for(const k of p){const d=k.s*(.08+t*.92),x=w/2+Math.cos(k.a)*d,y=h*.48+Math.sin(k.a)*d-h*.07*t;mctx.fillStyle=k.h?'#ffd1d6':'#fff1bc';mctx.globalAlpha=Math.sin(t*Math.PI)*.8;mctx.shadowColor=mctx.fillStyle;mctx.shadowBlur=7;mctx.beginPath();mctx.arc(x,y,k.r,0,Math.PI*2);mctx.fill()}mctx.shadowBlur=0;mctx.globalAlpha=1;if(t<1)animFrame=requestAnimationFrame(f);else clearMagic()}animFrame=requestAnimationFrame(f)
}
$('start').addEventListener('click',()=>{if(!isPlaying)setMusic(true);enter()});$('skip').addEventListener('click',reveal);$('replay').addEventListener('click',reset);$('replayLetter').addEventListener('click',reset);
$('openSecret').addEventListener('click',()=>{cancelTimers();clearMagic();show('secret');$('pin').value='';later(()=>$('pin').focus({preventScroll:true}),300)});
$('closeSecret').addEventListener('click',returnGarden);
$('pin').addEventListener('input',e=>{e.target.value=e.target.value.replace(/\D/g,'').slice(0,4)});
$('pinForm').addEventListener('submit',e=>{e.preventDefault();if(!/^\d{4}$/.test($('pin').value)){$('pin').reportValidity();return}cancelTimers();$('letterScroll').scrollTop=0;show('letter');unlockSparkles();later(()=>$('letterCard').focus({preventScroll:true}),350)});
$('closeLetter').addEventListener('click',returnGarden);$('backGarden').addEventListener('click',returnGarden);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&(current==='secret'||current==='letter'))returnGarden()});
show('intro');updateSound();
})();
