/* Original photographic sprite artwork and a real-time perspective garden, rendered locally. */
(() => {
'use strict';
const canvas=document.getElementById('garden'),ctx=canvas.getContext('2d',{alpha:false});
const main=document.querySelector('main'), back=document.createElement('canvas'), bg=back.getContext('2d');
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
let W=1,H=1,D=1,F=1,horizon=0,cameraZ=0,cameraX=0,cameraY=1.26,pitch=0,clock=0,last=0,scene='intro',start=0,artReady=false,skyImg,flowerAtlas,butterAtlas;
let flowers=[],grass=[],dust=[],pathDust=[],butterflies=[],stars=[];
const TAU=Math.PI*2,clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),mix=(a,b,t)=>a+(b-a)*t,ease=t=>t*t*(3-2*t);
function seeded(seed){let n=seed;return()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296}}
const rand=seeded(8260794);
const sprites=[],butterSprites=[];
const route=z=>Math.sin(z*.19)*.72+Math.sin(z*.075)*1.2;
function loadImg(src){return new Promise((resolve,reject)=>{let img=new Image();img.onload=()=>resolve(img);img.onerror=reject;img.src=src})}
function tile(img,col,row,cols,rows,soft){
 const c=document.createElement('canvas');c.width=c.height=220;const g=c.getContext('2d');const sw=img.naturalWidth/cols,sh=img.naturalHeight/rows;
 // A small gutter and edge feather keep adjacent atlas cells out of the flower.
 g.drawImage(img,col*sw+2,row*sh+2,sw-4,sh-4,0,0,220,220);
 if(soft){g.globalCompositeOperation='destination-in';let gr=g.createRadialGradient(110,110,91,110,110,115);gr.addColorStop(0,'#fff');gr.addColorStop(1,'#ffffff00');g.fillStyle=gr;g.fillRect(0,0,220,220);g.globalCompositeOperation='source-over'}
 return c;
}
const fallbackColors=['#ff8ec5','#ffd75b','#fff3e6','#a52244','#ffc5db','#f47b9a','#ac80e4','#ffb34a','#d69bde','#fff0b8','#f06da0','#f7a6cd'];
function fallbackFlower(type){
 const c=document.createElement('canvas');c.width=c.height=160;const g=c.getContext('2d');g.translate(80,80);let n=type===1||type===2?13:7;
 for(let i=0;i<n;i++){g.save();g.rotate(i*TAU/n);let r=g.createLinearGradient(0,-9,0,-65);r.addColorStop(0,'#a04466');r.addColorStop(1,fallbackColors[type]);g.fillStyle=r;g.beginPath();g.ellipse(0,-37,n>9?12:22,33,0,0,TAU);g.fill();g.restore()}g.fillStyle='#e5ae4e';g.beginPath();g.arc(0,0,12,0,TAU);g.fill();return c
}
for(let i=0;i<12;i++)sprites.push(fallbackFlower(i));
let ready=Promise.all([loadImg('assets/twilight.webp'),loadImg('assets/flowers.webp'),loadImg('assets/butterflies.webp')]).then(([s,f,b])=>{
 skyImg=s;flowerAtlas=f;butterAtlas=b;for(let i=0;i<12;i++)sprites[i]=tile(f,i%4,Math.floor(i/4),4,3,true);for(let i=0;i<4;i++)butterSprites[i]=tile(b,i%2,Math.floor(i/2),2,2,false);artReady=true;drawBackdrop();drawWreath();
}).catch(()=>{drawBackdrop();drawWreath()});
const glowSprite=document.createElement('canvas');glowSprite.width=glowSprite.height=64;const gg=glowSprite.getContext('2d');let gr=gg.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'#fffce9');gr.addColorStop(.09,'#fff6df');gr.addColorStop(.18,'#fee1d6ae');gr.addColorStop(.35,'#ddbdff39');gr.addColorStop(1,'#bdacff00');gg.fillStyle=gr;gg.fillRect(0,0,64,64);
function setup(){
 W=main.clientWidth;H=main.clientHeight;D=Math.min(devicePixelRatio||1,W<600?1.55:1.7);F=W<H?W*1.36:Math.min(W*.88,H*1.04);
 canvas.width=Math.round(W*D);canvas.height=Math.round(H*D);ctx.setTransform(D,0,0,D,0,0);
 back.width=canvas.width;back.height=canvas.height;bg.setTransform(D,0,0,D,0,0);
 horizon=H*(.48+pitch);drawBackdrop();drawWreath()
}
function drawBackdrop(){
 // This plate contains only the distant night sky, woods, and grassy valley.
 const s=bg.createLinearGradient(0,0,0,H);s.addColorStop(0,'#141331');s.addColorStop(.25,'#37204f');s.addColorStop(.45,'#c86d99');s.addColorStop(.62,'#32334f');s.addColorStop(1,'#071e2b');bg.fillStyle=s;bg.fillRect(0,0,W,H);
 if(skyImg){
  const sw=skyImg.naturalWidth,sh=skyImg.naturalHeight;
  const dh=H*.91, visibleWidth=Math.min(sw,sh*W/dh),sx=(sw-visibleWidth)/2;
  bg.drawImage(skyImg,sx,0,visibleWidth,sh,0,-H*.08,W,dh);
  const fog=bg.createLinearGradient(0,H*.60,0,H);fog.addColorStop(0,'#071e2b00');fog.addColorStop(.55,'#071b2c9f');fog.addColorStop(1,'#071b2c');bg.fillStyle=fog;bg.fillRect(0,H*.60,W,H*.40)
 }
}
function init(){
 const types=[0,0,1,2,3,4,4,5,6,7,8,9,10,11,11,2];
 // Dense banks of full-height, richly varied flowers; lower blooms fill the understory.
 for(let i=0;i<3550;i++){
  const z=-7+Math.pow(rand(),1.27)*100,side=rand()<.5?-1:1;
  const near=i<2150,offset=(near?.9:1.05)+Math.pow(rand(),near?1.8:1.1)*(near?7.3:26);
  const isShort=i%5===0;
  flowers.push({x:route(z)+side*offset,z,h:isShort?.26+rand()*.56:.70+rand()*.92,sz:isShort?.075+rand()*.12:.15+rand()*.195,sw:rand()*TAU,lean:(rand()-.5)*.18,type:types[Math.floor(rand()*types.length)],rot:(rand()-.5)*1.1,flat:.57+rand()*.41,tint:rand(),opacity:.87+rand()*.13});
 }
 // Tall close-to-path plants read like flowers surrounding the viewer.
 for(let i=0;i<910;i++){
  const z=-5+rand()*58,side=rand()<.5?-1:1,off=.88+rand()*2.6;
  flowers.push({x:route(z)+side*off,z,h:.87+rand()*.67,sz:.19+rand()*.14,sw:rand()*TAU,lean:(rand()-.5)*.28,type:types[(rand()*types.length)|0],rot:(rand()-.5)*1.5,flat:.64+rand()*.34,tint:rand(),opacity:1});
 }
 flowers.sort((a,b)=>b.z-a.z);
 for(let i=0;i<840;i++){let z=-3+rand()*75;grass.push({x:route(z)+(rand()<.5?-1:1)*(.89+rand()*15),z,h:.25+rand()*.65,lean:(rand()-.5)*.38,p:rand()*TAU})}
 grass.sort((a,b)=>b.z-a.z);
 pathDust=Array.from({length:1350},()=>{let z=rand()*100;return{x:route(z)+(rand()-.5)*1.85,z,r:.3+rand()*1.25,p:rand()*TAU,height:rand()*.12}});
 dust=Array.from({length:160},()=>({x:rand(),y:rand(),r:.5+rand()*3.1,p:rand()*TAU,s:.08+rand()*.37,bright:rand()}));
 stars=Array.from({length:70},()=>({x:rand(),y:rand()*.56,r:.6+rand()*1.3,p:rand()*TAU}));
 butterflies=Array.from({length:10},(_,i)=>({x:.06+rand()*.88,y:.15+rand()*.59,p:rand()*TAU,sz:18+rand()*41,t:i%4,s:.7+rand()*.65}));
}
function project(x,y,z){let dep=z-cameraZ;if(dep<.33)return null;let k=F/dep;return {x:W/2+(x-cameraX)*k,y:horizon+(cameraY-y)*k,k,d:dep}}
function ground(){
 // Dark teal, non-flat woodland surface. The narrow path has no hard sidewalk edge.
 const gr=ctx.createLinearGradient(0,horizon,0,H);gr.addColorStop(0,'#30304b10');gr.addColorStop(.12,'#142a3aa8');gr.addColorStop(.67,'#08232e');gr.addColorStop(1,'#061c29');
 ctx.fillStyle=gr;ctx.fillRect(0,horizon+1,W,H-horizon);
 const road=ctx.createLinearGradient(0,horizon,0,H);road.addColorStop(0,'#79719648');road.addColorStop(.16,'#2e2c55c0');road.addColorStop(.55,'#29213f');road.addColorStop(1,'#1a1935');ctx.fillStyle=road;
 function roadShape(extra=0){ctx.beginPath();let first=true;for(let d=100;d>=.34;d*=.90){let z=d+cameraZ,p=project(route(z)-(.88+extra),0,z);if(p){first?ctx.moveTo(p.x,p.y):ctx.lineTo(p.x,p.y);first=false}}for(let d=.34;d<=100;d*=1.11){let z=d+cameraZ,p=project(route(z)+(.88+extra),0,z);if(p)ctx.lineTo(p.x,p.y)}ctx.closePath()}
 roadShape(.06);ctx.fill();
 ctx.save();ctx.lineWidth=1.8;ctx.strokeStyle='#796b9c24';roadShape(.04);ctx.stroke();ctx.restore();
 for(const q of pathDust){
  const p=project(q.x,q.height,q.z);if(!p||p.y>H+12||p.y<horizon||p.x<0||p.x>W)continue;
  const r=clamp(p.k*.017*q.r,.18,2.5);const a=(.19+.38*(.5+.5*Math.sin(clock*1.75+q.p)))*Math.min(1,p.k/11);
  ctx.globalAlpha=a;ctx.fillStyle='#fff5f1';ctx.beginPath();ctx.arc(p.x,p.y,r,0,TAU);ctx.fill();
  if(r>1.05&&Math.sin(clock*.9+q.p)>.7)ctx.drawImage(glowSprite,p.x-r*5,p.y-r*5,r*10,r*10);
 }ctx.globalAlpha=1;
}
function leaf(x,y,l,d,tint){
 ctx.fillStyle=tint?'#285f62':'#154c53';ctx.beginPath();ctx.moveTo(x,y);ctx.bezierCurveTo(x+d*l*.25,y-l*.57,x+d*l*.78,y-l*.58,x+d*l,y-l*.25);ctx.quadraticCurveTo(x+d*l*.48,y+l*.04,x,y);ctx.fill();
 if(l>17){ctx.strokeStyle='#78a9a13b';ctx.lineWidth=Math.min(1,l*.025);ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo(x+d*l*.45,y-l*.23,x+d*l*.82,y-l*.27);ctx.stroke()}
}
function blade(q){
 const p=project(q.x,0,q.z);if(!p||p.x<-25||p.x>W+25||p.y>H+100||p.k<9)return;
 const len=q.h*p.k;ctx.strokeStyle=q.p>3?'#32675f':'#175363';ctx.lineWidth=clamp(p.k*.012,.45,3.4);ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.quadraticCurveTo(p.x+q.lean*p.k*.37,p.y-len*.60,p.x+q.lean*p.k+Math.sin(clock+q.p)*p.k*.02,p.y-len);ctx.stroke()
}
function bloom(q){
 const p=project(q.x,0,q.z);if(!p||p.k<3.4)return;const h=q.h*p.k;const sway=(Math.sin(clock*1.6+q.sw)*.029+q.lean)*p.k;
 const tx=p.x+sway,ty=p.y-h,sz=clamp(q.sz*p.k*2.1,2,490);
 if(tx+sz*.65<0||tx-sz*.65>W||ty+sz*.65<0||ty-sz*.65>H+40)return;
 const haze=clamp((p.d-9)/90,0,.6);
 // Tall perspective stems, naturally shaded rather than flat cartoon bars.
 if(sz>5){let width=clamp(p.k*.016,.5,8);
  ctx.lineCap='round';ctx.strokeStyle='#0b3946';ctx.lineWidth=width*1.55;ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.quadraticCurveTo(p.x+sway*.2,p.y-h*.58,tx,ty);ctx.stroke();
  ctx.strokeStyle=q.tint>.5?'#397a78':'#286b70';ctx.lineWidth=width*.68;ctx.beginPath();ctx.moveTo(p.x-width*.17,p.y);ctx.quadraticCurveTo(p.x+sway*.2-width*.17,p.y-h*.58,tx-width*.17,ty);ctx.stroke();
  if(sz>18){let l=clamp(p.k*.16,6,62);leaf(p.x+sway*.28,p.y-h*.42,l,q.tint>.5?1:-1,q.tint<.3);if(sz>32)leaf(p.x+sway*.56,p.y-h*.65,l*.64,q.tint>.5?-1:1,q.tint>.6)}
 }
 ctx.save();ctx.translate(tx,ty);ctx.rotate(q.rot+Math.sin(clock*1.6+q.sw)*.07);
 const perspectiveTilt=clamp(q.flat+(p.d<4?.07:0),.5,1.02);ctx.scale(1,perspectiveTilt);
 ctx.globalAlpha=q.opacity*(1-haze*.38);
 if(sz>65){ctx.shadowColor='#160e285e';ctx.shadowBlur=Math.min(6,sz*.035);ctx.shadowOffsetY=sz*.025}
 ctx.drawImage(sprites[q.type],-sz/2,-sz/2,sz,sz);ctx.restore();
}
function atmosphere(){
 for(const s of stars){let x=s.x*W,y=s.y*H,r=s.r;ctx.globalAlpha=.15+.63*(.5+.5*Math.sin(clock*1.5+s.p));ctx.drawImage(glowSprite,x-r*3,y-r*3,r*6,r*6)}
 for(const d of dust){let x=((d.x+.019*Math.sin(clock*d.s+d.p))%1+1)%1*W,y=(d.y+.024*Math.sin(clock*.66+d.p))*H;
   const a=(.14+.58*(.5+.5*Math.sin(clock*1.8+d.p)))*(d.bright*.65+.35),r=d.r;
   ctx.globalAlpha=a;ctx.drawImage(glowSprite,x-r*4,y-r*4,r*8,r*8);
 }ctx.globalAlpha=1;
 for(const b of butterflies){
  const x=(b.x+.10*Math.sin(clock*.22*b.s+b.p)+.028*Math.sin(clock*.68+b.p))*W;
  const y=(b.y+.038*Math.cos(clock*.49*b.s+b.p))*H;let sz=b.sz*(W<500?.68:1)*(.88+.15*Math.sin(clock*.24+b.p));let flap=.12+.88*Math.abs(Math.sin(clock*6.3*b.s+b.p));
  if(butterSprites.length){ctx.save();ctx.translate(x,y);ctx.rotate(Math.sin(clock*.40+b.p)*.59);ctx.scale(flap,1);ctx.globalAlpha=.92;ctx.drawImage(butterSprites[b.t],-sz/2,-sz/2,sz,sz);ctx.restore();}
 }
}
function drawWreath(){
 const c=document.getElementById('wreath');if(!c)return;c.width=650;c.height=780;const g=c.getContext('2d');g.translate(325,390);
 const r=seeded(7167014);
 // Organic blossoms follow the feathered portrait without an artificial gold outline.
 for(let i=0;i<52;i++){
  let a=i*TAU/52+(r()-.5)*.09;
  const bottom=Math.sin(a)>.42,top=Math.sin(a)<-.63;
  let x=Math.cos(a)*(218+(r()-.5)*35),y=Math.sin(a)*(267+(r()-.5)*38);
  if(i%5===0&&!bottom&&!top)continue;
  let s=(bottom?38:top?36:29)+r()*(bottom?31:25);
  g.save();g.translate(x,y);g.rotate(r()*TAU);g.globalAlpha=.85+r()*.15;g.shadowColor='#2c163c99';g.shadowBlur=9;g.drawImage(sprites[(i*7+3)%sprites.length],-s/2,-s/2,s,s);g.restore()
 }
 for(let i=0;i<23;i++){
  let a=r()*TAU,rx=232+r()*42,ry=282+r()*34,x=Math.cos(a)*rx,y=Math.sin(a)*ry;let s=5+r()*13;
  g.globalAlpha=.3+r()*.55;g.drawImage(glowSprite,x-s,y-s,s*2,s*2)
 }g.globalAlpha=1;
}
function draw(t){
 if(!last)last=t;let dt=Math.min(.06,(t-last)/1000);last=t;clock+=reduced?0:dt;
 const elapsed=(t-start)/1000;
 if(scene==='journey'){
  let k=clamp(elapsed/10.9,0,1);cameraZ=mix(0,24,ease(k));pitch=mix(0,.165,ease(clamp((k-.66)/.34,0,1)));cameraY=mix(1.23,1.43,ease(clamp((k-.65)/.35,0,1)));
 }else if(scene==='intro'){cameraZ=0;pitch=0;cameraY=1.23}
 else{cameraZ=mix(cameraZ,24,.045);pitch=mix(pitch,.165,.045);cameraY=mix(cameraY,1.43,.045)}
 if(reduced){cameraZ=scene==='intro'?0:24;pitch=scene==='intro'?0:.165;cameraY=scene==='intro'?1.23:1.43}
 cameraX=route(cameraZ+.8)+Math.sin(clock*.28)*.036;horizon=H*(.465+pitch);
 // A single slightly scaled sky plate keeps the rising gaze seamless.
 ctx.drawImage(back,0,0,W,H*(1+pitch*.65));
 ground();for(const q of grass)blade(q);for(const q of flowers)bloom(q);atmosphere();
 requestAnimationFrame(draw)
}
function setScene(s){scene=s;start=performance.now();if(s==='intro'){cameraZ=0;pitch=0;cameraY=1.23}}
window.Garden={setScene,sprites,reduced,drawWreath,ready};init();setup();window.addEventListener('resize',setup,{passive:true});requestAnimationFrame(draw);
})();
