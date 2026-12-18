/* GamingHero Arcade kit: menus, stages, juice, input, audio, coins, shop, skins, daily missions. */
(function(){
const Q=new URLSearchParams(location.search);
const $=id=>document.getElementById(id);
const el=(t,c,h)=>{const e=document.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;return e;};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const post=o=>{try{if(parent!==window)parent.postMessage(Object.assign({src:'cq'},o),'*');}catch(e){}};
const rnd=(a,b)=>a+Math.random()*(b-a),ri=(a,b)=>Math.floor(rnd(a,b+1)),pick=a=>a[Math.floor(Math.random()*a.length)],clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

/* ---------- performance mode ---------- */
const LOW=(()=>{try{const v=localStorage.getItem('gh_lowgfx');if(v==='1')return true;if(v==='0')return false;}catch(e){}
 const mem=navigator.deviceMemory||4,cores=navigator.hardwareConcurrency||4,mob=/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent);return mob&&(mem<=3||cores<=4);})();
if(LOW)document.documentElement.classList.add('low');
try{if(parent!==window)document.documentElement.classList.add('emb');}catch(e){}
/* ---------- hero + skins ---------- */
const HEROES={aegis:['#2f6bff','#ffd24a'],nightwatch:['#7b4dff','#c9b6ff'],volt:['#ffb300','#fff3b0'],phoenix:['#ff4d2e','#ffd27a'],cipher:['#14c38e','#b6ffe6'],titan:['#8a94a8','#e6ecff'],frost:['#2ec8ff','#dff7ff'],nova:['#ff3fa4','#ffd1ec']};
let heroId='aegis';try{const s=JSON.parse(localStorage.getItem('cha_save')||'null');if(s&&HEROES[s.hero])heroId=s.hero;}catch(e){}
const SKINS=[{id:'hero',n:'My Hero',cost:0,c:null},{id:'neon',n:'Neon Pulse',cost:300,c:['#00e5ff','#ff2bd6']},{id:'gold',n:'Golden Legend',cost:600,c:['#c9971c','#fff1a8']},{id:'shadow',n:'Shadow Ops',cost:450,c:['#1d2233','#ff3b5c']},
 {id:'aurora',n:'Aurora',cost:800,c:['#2be58f','#a78bff']},{id:'crimson',n:'Crimson Core',cost:500,c:['#c4102e','#ffb36b']},{id:'glitch',n:'Glitch',cost:1200,c:['#7b4dff','#2be58f'],glitch:1},{id:'diamond',n:'Diamond',cost:2000,c:['#bfefff','#ffffff'],shine:1}];

/* ---------- save ---------- */
const KEY='gh_arcade';
let SV={coins:0,best:{},up:{},stars:{},skins:['hero'],skin:'hero',daily:null,stats:{}};
try{const s=JSON.parse(localStorage.getItem(KEY)||'null');if(s)SV=Object.assign(SV,s);}catch(e){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(SV));}catch(e){}};
const skinColors=()=>{const s=SKINS.find(x=>x.id===SV.skin)||SKINS[0];return s.c||HEROES[heroId];};

/* ---------- daily missions ---------- */
const MPOOL=[
 {ev:'cs_kill',g:'Cyber Survivors',t:'Defeat {n} threats in Cyber Survivors',n:[150,250,400],r:120},
 {ev:'cs_boss',g:'Cyber Survivors',t:'Beat {n} boss in Cyber Survivors',n:[1,1,2],r:150},
 {ev:'dc_match',g:'Data Crush',t:'Make {n} matches in Data Crush',n:[60,100,150],r:100},
 {ev:'dc_blast',g:'Data Crush',t:'Set off {n} Neural Blasts in Data Crush',n:[3,5,8],r:130},
 {ev:'pr_dist',g:'Prompt Rush',t:'Run {n} m in total in Prompt Rush',n:[1500,3000,5000],r:110},
 {ev:'pr_word',g:'Prompt Rush',t:'Pick {n} right next words in Prompt Rush',n:[5,10,15],r:120},
 {ev:'gd_kill',g:'Guardrail Defense',t:'Stop {n} attackers in Guardrail Defense',n:[60,120,200],r:110},
 {ev:'gd_up',g:'Guardrail Defense',t:'Upgrade towers {n} times in Guardrail Defense',n:[5,10,15],r:100},
 {ev:'coins',g:'Any game',t:'Earn {n} coins in any game',n:[300,600,1000],r:150}];
function today(){const d=new Date();return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate();}
function daily(){if(!SV.daily||SV.daily.date!==today()){const pool=MPOOL.slice().sort(()=>Math.random()-.5).slice(0,3);
  SV.daily={date:today(),m:pool.map(p=>{const n=pick(p.n);return {ev:p.ev,t:p.t.replace('{n}',n),n,p:0,r:p.r,done:false,cl:false};})};save();}return SV.daily;}
function track(ev,n){daily();let hit=false;for(const m of SV.daily.m){if(m.ev===ev&&!m.done){m.p=Math.min(m.n,m.p+(n||1));if(m.p>=m.n){m.done=true;hit=m;}}}
 SV.stats[ev]=(SV.stats[ev]||0)+(n||1);save();if(hit)toastTip(`🎯 <b>Mission complete:</b> ${esc(hit.t)}. Claim it in the menu!`);}

/* ---------- audio ---------- */
let AC=null,MG=null,MUS=null,muted=false,musOn=true;
try{const p=JSON.parse(localStorage.getItem('cha_audio')||'{}');if(p.snd===false)muted=true;if(p.bgm===false)musOn=false;}catch(e){}
function ac(){try{if(!AC){AC=new (window.AudioContext||window.webkitAudioContext)();const c=AC.createDynamicsCompressor();c.threshold.value=-14;MG=AC.createGain();MG.gain.value=.7;MG.connect(c);c.connect(AC.destination);MUS=AC.createGain();MUS.gain.value=.32;MUS.connect(MG);}if(AC.state==='suspended')AC.resume();}catch(e){}return AC;}
let NB=null;function nbuf(){if(NB)return NB;const a=ac();NB=a.createBuffer(1,a.sampleRate,a.sampleRate);const d=NB.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;return NB;}
function osc(f,d,type,v,slide,when,dest){const a=ac();if(!a)return;const t=(when||a.currentTime),o=a.createOscillator(),g=a.createGain();o.type=type||'square';o.frequency.setValueAtTime(f,t);if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(20,f*slide),t+d);
 g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v||.08,t+.006);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g);g.connect(dest||MG);o.start(t);o.stop(t+d+.03);}
function nz(d,v,ft,f,when,dest){const a=ac();if(!a)return;const t=(when||a.currentTime),s=a.createBufferSource(),fl=a.createBiquadFilter(),g=a.createGain();s.buffer=nbuf();fl.type=ft||'highpass';fl.frequency.value=f||1000;
 g.gain.setValueAtTime(v||.1,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);s.connect(fl);fl.connect(g);g.connect(dest||MG);s.start(t,Math.random()*.5);s.stop(t+d+.02);}
const lastS={};function lim(n,ms){const t=performance.now();if(lastS[n]&&t-lastS[n]<ms)return false;lastS[n]=t;return true;}
const SFX={
 click:()=>osc(900,.05,'square',.04),
 shoot:()=>lim('sh',45)&&osc(rnd(700,900),.07,'square',.025,.4),
 hit:()=>lim('hit',30)&&(nz(.05,.06,'highpass',2000),osc(220,.06,'square',.03,.6)),
 kill:()=>lim('k',35)&&(nz(.12,.09,'bandpass',900),osc(rnd(300,400),.12,'triangle',.06,.3)),
 boom:()=>{nz(.5,.3,'lowpass',900);osc(90,.5,'sine',.3,.3);},
 pick:()=>lim('pk',30)&&osc(rnd(1300,1700),.06,'triangle',.05,1.4),
 coin:()=>lim('cn',40)&&(osc(1318,.05,'square',.035),osc(1760,.12,'square',.035,0,ac()&&ac().currentTime+.05)),
 hurt:()=>{nz(.2,.18,'lowpass',1400);osc(160,.25,'sawtooth',.1,.4);},
 level:()=>{const t=ac().currentTime;[523,659,784,1046,1318].forEach((f,i)=>osc(f,.16,'square',.05,0,t+i*.06));},
 power:()=>{osc(300,.35,'sawtooth',.06,4);nz(.3,.06,'highpass',3000);},
 jump:()=>osc(260,.18,'square',.04,2.4),
 slide:()=>nz(.22,.08,'bandpass',600),
 whoosh:()=>nz(.25,.08,'bandpass',1800),
 place:()=>{osc(200,.12,'square',.07,.5);nz(.1,.08,'lowpass',800);},
 upgrade:()=>{const t=ac().currentTime;[440,660,880].forEach((f,i)=>osc(f,.12,'triangle',.07,0,t+i*.07));},
 match:n=>{const t=ac().currentTime,f=520*Math.pow(1.12,Math.min(12,n||0));osc(f,.14,'triangle',.07,0,t);osc(f*1.5,.14,'sine',.04,0,t+.03);},
 bad:()=>{osc(180,.3,'sawtooth',.08,.5);},
 win:()=>{const t=ac().currentTime;[523,659,784,1046,784,1046,1318].forEach((f,i)=>osc(f,.2,'square',.05,0,t+i*.1));nz(.6,.06,'highpass',4000,t+.6);},
 lose:()=>{const t=ac().currentTime;[392,330,262,196].forEach((f,i)=>osc(f,.3,'sawtooth',.06,.9,t+i*.16));}
};
function sfx(n,a){if(muted)return;try{ac();SFX[n]&&SFX[n](a);}catch(e){}}
/* procedural music: original loops */
const STY={
 drive:{bpm:126,root:45,sc:[0,3,5,7,10],bass:[0,0,7,0,5,0,3,0],lead:[12,10,7,10,15,12,10,7]},
 chill:{bpm:98,root:48,sc:[0,2,4,7,9],bass:[0,7,4,7,5,9,4,7],lead:[12,16,14,12,9,12,7,9]},
 rush:{bpm:150,root:43,sc:[0,3,5,7,10],bass:[0,0,12,0,0,10,0,7],lead:[12,15,17,15,12,10,7,10]},
 epic:{bpm:108,root:41,sc:[0,2,3,7,8],bass:[0,0,0,0,8,8,7,7],lead:[12,15,14,12,15,19,17,15]}};
let mT=null,mNext=0,mStep=0,mSty=null,mInt=1;
function mN(s){return 440*Math.pow(2,(s-69)/12);}
function musicStart(style){if(!musOn||muted)return;ac();mSty=STY[style]||STY.drive;if(mT)return;mNext=AC.currentTime+.1;mStep=0;
 // smoother sound (player feedback): soft bass, bell-like lead, chord changes every bar, light drums
 const PROG=[0,-4,3,-2];
 mT=setInterval(()=>{const st=mSty,b=60/st.bpm/2;while(mNext<AC.currentTime+.25){const i=mStep%8,bar=Math.floor(mStep/8)%4,t=mNext,sh=PROG[bar];
  if(i%4===0){osc(130,.16,'sine',.32*mInt,.25,t,MUS);}
  if(i%4===2&&mInt>.5)nz(.08,.08*mInt,'bandpass',2400,t,MUS);
  if(i%2===1)nz(.02,.025,'highpass',8000,t,MUS);
  osc(mN(st.root+st.bass[i]+sh),b*.85,'triangle',.11,0,t,MUS);
  if(i===0){[0,4,7].forEach(k=>osc(mN(st.root+12+sh+k+(st.sc[1]===3&&k===4?-1:0)),b*7.5,'sine',.022,0,t,MUS));}
  if(mInt>.6&&(i%2===0||st.bpm>140))osc(mN(st.root+24+st.lead[(i+bar*2)%8]+sh),b*.7,'triangle',.04*mInt,0,t,MUS);
  if(mInt>.6&&i===6&&bar%2)osc(mN(st.root+36+st.lead[(bar*3)%8]+sh),b*1.6,'sine',.025,0,t,MUS);
  mNext+=b;mStep++;}},90);}
function musicStop(){if(mT){clearInterval(mT);mT=null;}}
function musicIntensity(v){mInt=v;}
document.addEventListener('visibilitychange',()=>{if(document.hidden){musicStop();}});

/* ---------- canvas, loop, juice ---------- */
const cv=el('canvas');cv.id='cv';let g=cv.getContext('2d',{alpha:true});
if(LOW){try{Object.defineProperty(g,'shadowBlur',{get(){return 0},set(){}});}catch(e){}}let W=0,H=0,DPR=1;
function resize(){DPR=LOW?1:Math.min(2,devicePixelRatio||1);W=innerWidth;H=innerHeight;cv.width=W*DPR;cv.height=H*DPR;g.setTransform(DPR,0,0,DPR,0,0);AR.W=W;AR.H=H;if(AR.onResize)AR.onResize();}
let shakeA=0,stopT=0,running=false,last=0,timeScale=1,upd=null,drw=null;
const FX=[];
function shake(a){shakeA=Math.max(shakeA,a);}
function hitstop(ms){stopT=Math.max(stopT,ms/1000);}
function burst(x,y,col,n,sp,size,life){n=n||12;if(LOW)n=Math.ceil(n/2);if(FX.length>(LOW?150:400))return;for(let i=0;i<n;i++){const a=Math.random()*6.283,v=rnd(.3,1)*(sp||220);FX.push({k:'p',x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,c:col||'#fff',s:rnd(2,size||5),t:life||rnd(.3,.7),m:life||.7});}}
function ring(x,y,col,r){FX.push({k:'r',x,y,c:col,r:4,R:r||80,t:.4,m:.4});}
function ftext(x,y,s,col,size){FX.push({k:'t',x,y,s,c:col||'#fff',z:size||20,t:.9,m:.9,vy:-60});}
function fxUpdate(dt){for(const f of FX){f.t-=dt;if(f.k==='p'){f.x+=f.vx*dt;f.y+=f.vy*dt;f.vx*=.92;f.vy*=.92;}else if(f.k==='t'){f.y+=f.vy*dt;f.vy*=.94;}else if(f.k==='r'){f.r+=(f.R-f.r)*dt*10;}}
 for(let i=FX.length-1;i>=0;i--)if(FX[i].t<=0)FX.splice(i,1);}
function fxDraw(){for(const f of FX){const a=Math.max(0,f.t/f.m);g.globalAlpha=a;
 if(f.k==='p'){g.fillStyle=f.c;g.fillRect(f.x-f.s/2,f.y-f.s/2,f.s,f.s);}
 else if(f.k==='r'){g.strokeStyle=f.c;g.lineWidth=3*a+1;g.beginPath();g.arc(f.x,f.y,f.r,0,7);g.stroke();}
 else{g.font=`900 ${f.z}px Orbitron,sans-serif`;g.textAlign='center';g.textBaseline='middle';g.lineWidth=4;g.strokeStyle='rgba(0,0,0,.7)';g.strokeText(f.s,f.x,f.y);g.fillStyle=f.c;g.fillText(f.s,f.x,f.y);}}
 g.globalAlpha=1;}
function frame(t){if(!running)return;let dt=Math.min(.05,(t-last)/1000);last=t;
 if(stopT>0){stopT-=dt;dt=0;}
 if(!paused&&upd){upd(dt*timeScale);fxUpdate(dt);learnTick(dt);}
 g.setTransform(DPR,0,0,DPR,0,0);g.clearRect(0,0,W,H);
 if(shakeA>0){g.translate(rnd(-shakeA,shakeA),rnd(-shakeA,shakeA));shakeA*=.86;if(shakeA<.3)shakeA=0;}
 if(drw)drw(g);fxDraw();requestAnimationFrame(frame);}
function loop(u,d){upd=u;drw=d;if(!running){running=true;last=performance.now();requestAnimationFrame(frame);}}
let paused=true;

/* ---------- hero drawing (original design) ---------- */
function drawHero(x,y,s,t,o){o=o||{};const [a,b]=skinColors();const sk=SKINS.find(k=>k.id===SV.skin)||{};
 if(window.GH3D&&GH3D.ok&&!o.flat){const pose=o.aim&&!o.run?'aim':o.run?'run':'idle',ph=o.run?t*14/(Math.PI*2):t*.5;let im;try{im=GH3D.heroFrame(a,b,pose,ph);}catch(e){im=null;}
  if(im){g.save();g.translate(x,y);g.scale(s,s);g.fillStyle='rgba(0,0,0,.35)';g.beginPath();g.ellipse(0,12,17,5,0,0,7);g.fill();if(o.slide){g.rotate(-1.2);g.translate(-6,6);}if(sk.glitch&&Math.random()<.08)g.translate(rnd(-4,4),0);g.scale(o.flip?-1:1,1);const k=.78;g.drawImage(im,-80*k,(14-146*k),160*k,160*k);if(sk.shine){g.globalCompositeOperation='lighter';g.globalAlpha=.25;g.drawImage(im,-80*k,(14-146*k),160*k,160*k);}g.restore();return;}}
 g.save();g.translate(x,y);g.scale(s*(o.flip?-1:1),s);
 const run=o.run?Math.sin(t*14):0,bob=o.run?-Math.abs(Math.sin(t*14))*3:Math.sin(t*3)*1.2;g.translate(0,bob);
 if(o.slide){g.rotate(-1.2);g.translate(-6,6);}
 if(sk.glitch&&Math.random()<.08)g.translate(rnd(-4,4),0);
 // shadow
 g.fillStyle='rgba(0,0,0,.35)';g.beginPath();g.ellipse(0,14-bob,16,5,0,0,7);g.fill();
 // cape
 g.fillStyle=a;g.globalAlpha=.9;g.beginPath();g.moveTo(-8,-28);g.quadraticCurveTo(-26-run*5,-12,-22-run*8,8);g.lineTo(-2,-8);g.closePath();g.fill();g.globalAlpha=1;
 // legs
 g.strokeStyle='#141a33';g.lineWidth=7;g.lineCap='round';g.beginPath();g.moveTo(-4,-6);g.lineTo(-4-run*8,10);g.moveTo(5,-6);g.lineTo(5+run*8,10);g.stroke();
 g.strokeStyle=b;g.lineWidth=3;g.beginPath();g.moveTo(-4-run*8,8);g.lineTo(-4-run*8,11);g.moveTo(5+run*8,8);g.lineTo(5+run*8,11);g.stroke();
 // body
 const gr=g.createLinearGradient(0,-34,0,-4);gr.addColorStop(0,a);gr.addColorStop(1,shade(a,-40));g.fillStyle=gr;g.beginPath();g.roundRect(-11,-34,22,30,8);g.fill();
 g.fillStyle=b;g.beginPath();g.moveTo(0,-28);g.lineTo(6,-21);g.lineTo(0,-14);g.lineTo(-6,-21);g.closePath();g.fill();
 g.fillStyle='rgba(255,255,255,.25)';g.fillRect(-11,-10,22,3);
 // arms
 g.strokeStyle=a;g.lineWidth=6;g.beginPath();g.moveTo(9,-28);g.lineTo(o.aim?18:14+run*4,o.aim?-26:-14);g.moveTo(-9,-28);g.lineTo(-14-run*4,-14);g.stroke();
 // head
 g.fillStyle='#f2cba8';g.beginPath();g.arc(0,-47,13,0,7);g.fill();
 const hg=g.createLinearGradient(0,-62,0,-44);hg.addColorStop(0,shade(a,30));hg.addColorStop(1,a);g.fillStyle=hg;g.beginPath();g.arc(0,-49,14,Math.PI*1.02,-.02);g.lineTo(14,-44);g.lineTo(-14,-44);g.closePath();g.fill();
 g.fillStyle='#0a0f22';g.beginPath();g.roundRect(-10,-51,20,8,4);g.fill();
 g.fillStyle=b;g.shadowColor=b;g.shadowBlur=8;g.fillRect(-8,-48.5,16,2.5);g.shadowBlur=0;
 if(sk.shine){g.fillStyle='rgba(255,255,255,.5)';g.beginPath();g.arc(-5,-56,3,0,7);g.fill();}
 g.restore();}
function shade(hex,amt){const n=parseInt(hex.slice(1),16);let r=(n>>16)+amt,gg=((n>>8)&255)+amt,bb=(n&255)+amt;r=clamp(r,0,255);gg=clamp(gg,0,255);bb=clamp(bb,0,255);return '#'+((1<<24)|(r<<16)|(gg<<8)|bb).toString(16).slice(1);}

/* ---------- input ---------- */
addEventListener('pointermove',e=>{AR.parallax=e.clientX/innerWidth;},{passive:true});window.GH3Don=()=>!!document.querySelector('#bg.is3d');
(function(){if(window.GH3D||document.getElementById('gh3dS'))return;const sc=document.createElement('script');sc.id='gh3dS';sc.async=true;sc.src='../vendor/gh3d.js';document.head.appendChild(sc);addEventListener('gh3d-ready',()=>{try{if(window.MK&&MK.clearCache)MK.clearCache();if(AR._bgCh0)setBg(AR._bgCh0);}catch(e){console.warn(e)}});})();
const keys={};addEventListener('keydown',e=>{keys[e.key.toLowerCase()]=true;if(AR.onKey&&!paused)AR.onKey(e.key.toLowerCase());if(['arrowup','arrowdown','arrowleft','arrowright',' '].includes(e.key.toLowerCase()))e.preventDefault();});
addEventListener('keyup',e=>{keys[e.key.toLowerCase()]=false;});
const stick={on:false,x:0,y:0,ox:0,oy:0};let sw=null;
function bindPointer(){
 cv.addEventListener('pointerdown',e=>{ac();if(paused)return;sw={x:e.clientX,y:e.clientY,t:performance.now()};if(AR.useStick){stick.on=true;stick.ox=e.clientX;stick.oy=e.clientY;stick.x=stick.y=0;const s=$('arStick');s.style.left=e.clientX+'px';s.style.top=e.clientY+'px';s.style.display='block';}
  if(AR.onDown)AR.onDown(e.clientX,e.clientY);});
 addEventListener('pointermove',e=>{if(stick.on){let dx=e.clientX-stick.ox,dy=e.clientY-stick.oy;const d=Math.hypot(dx,dy),m=45;if(d>m){dx*=m/d;dy*=m/d;}stick.x=dx/m;stick.y=dy/m;$('arStick').firstChild.style.transform=`translate(${dx}px,${dy}px)`;}
  if(AR.onMove&&!paused)AR.onMove(e.clientX,e.clientY);});
 addEventListener('pointerup',e=>{if(stick.on){stick.on=false;stick.x=stick.y=0;$('arStick').style.display='none';}
  if(sw&&!paused){const dx=e.clientX-sw.x,dy=e.clientY-sw.y,dt=performance.now()-sw.t;if(Math.hypot(dx,dy)>28&&dt<600&&AR.onSwipe){AR.onSwipe(Math.abs(dx)>Math.abs(dy)?(dx>0?'right':'left'):(dy>0?'down':'up'));}
   else if(AR.onTap&&Math.hypot(dx,dy)<14)AR.onTap(e.clientX,e.clientY);}
  sw=null;if(AR.onUp)AR.onUp(e.clientX,e.clientY);});}

/* ---------- background ---------- */
let bgL=[],bgOff=0,bgSpeed=.2;
function setBg(chId){AR._bgCh0=chId;if(AR.G&&AR.G.bgFor){const mm=/c(\d+)$/.exec(chId||'');if(mm){const r=AR.G.bgFor(+mm[1]-1);if(r)chId=r;}}if(AR.G&&AR.G.ownBg&&!(AR.G.bg3d&&window.GH3D&&GH3D.ok))chId='-';let host=$('bg');if(!host){host=el('div');host.id='bg';document.body.prepend(host);}host.innerHTML='';bgL=[];AR._bgCh=chId;if(window.GH3D&&GH3D.ok&&chId!=='-'&&!(AR.G&&AR.G.no3d)){const tm=/^(t\d)/.exec(chId)||[0,(AR.G&&AR.G.track)||'t1'],sn=/c(\d+)$/.exec(chId);const lk=((sn?+sn[1]-1:0)+hashS((AR.G&&AR.G.id)||'x'))%8;try{GH3D.backdrop(host,tm[1],lk);host.classList.add('is3d');host.appendChild(el('div','sh'));const cr0=$('arCredit');if(cr0)cr0.textContent='';return;}catch(e){console.warn(e)}}host.classList.remove('is3d');
 const m=(window.GH_BG||{})[chId];if(m&&m.kind==='layers')m.layers.forEach((s,i)=>{const d=el('div','ly');d.style.backgroundImage=`url(../${s})`;host.appendChild(d);bgL.push({d,f:(i+1)/m.layers.length});});
 else if(m){const d=el('div','st');d.style.backgroundImage=`url(../${m.src})`;host.appendChild(d);}
 host.appendChild(el('div','sh'));let cr=$('arCredit');if(!cr){cr=el('div','credit');cr.id='arCredit';document.body.appendChild(cr);}cr.textContent=m&&m.credit?'Art: '+m.credit:'';}
/* ---------- 🎓 LEARNING LAYER: per-stage look, fact drops, knowledge gate, progress, next teaser ---------- */
const LOOKS=[
 {n:'Sunrise',e:'🌅',f:'saturate(1.12) brightness(1.06)',t:'linear-gradient(180deg,rgba(255,140,70,.26),rgba(255,90,120,.08) 45%,transparent 70%)',p:'dust'},
 {n:'Clear Sky',e:'☀️',f:'saturate(1.05)',t:'radial-gradient(circle at 82% 6%,rgba(255,240,170,.32),transparent 38%)',p:'spark'},
 {n:'Rain Storm',e:'🌧️',f:'brightness(.78) saturate(.8)',t:'linear-gradient(180deg,rgba(30,60,105,.42),rgba(8,16,36,.25))',p:'rain'},
 {n:'Golden Dusk',e:'🌇',f:'hue-rotate(-14deg) saturate(1.25)',t:'linear-gradient(180deg,rgba(140,50,200,.3),rgba(255,130,50,.2))',p:'fly'},
 {n:'Midnight',e:'🌙',f:'brightness(.72) saturate(.95)',t:'linear-gradient(180deg,rgba(16,26,96,.45),rgba(4,6,20,.2))',p:'star'},
 {n:'Snowfall',e:'❄️',f:'brightness(1.04) saturate(.65)',t:'linear-gradient(180deg,rgba(210,235,255,.26),transparent 65%)',p:'snow'},
 {n:'Neon Grid',e:'🌐',f:'hue-rotate(38deg) saturate(1.4)',t:'linear-gradient(180deg,rgba(0,255,210,.14),rgba(255,0,190,.16))',p:'code'},
 {n:'Aurora',e:'🌌',f:'brightness(.66)',t:'aurora',p:'ember'}];
function hashS(s){let h=7;for(const c of String(s))h=(h*31+c.charCodeAt(0))>>>0;return h;}
function lookFor(i){return LOOKS[(i+hashS(G.id||'x'))%LOOKS.length];}
function stageLook(i){const L=lookFor(i);document.querySelectorAll('#bg .st,#bg .ly').forEach(d=>d.style.filter=L.f||'');
 let a=$('atmo');if(a)a.remove();a=el('div');a.id='atmo';a.className='atmo p-'+L.p+(AR.G&&AR.G.ownBg?' over':'');
 if(L.t==='aurora')a.innerHTML='<div class="aur"></div>';else a.style.background=L.t;
 const n=LOW?12:26,ch='01{}<>#$';let h='';
 for(let k=0;k<n;k++){const x=Math.random()*100,y=Math.random()*100,d=(L.p==='rain'?.6:L.p==='code'?3:L.p==='star'?2:6)+Math.random()*(L.p==='rain'?.5:5),dl=-Math.random()*d,s=.5+Math.random();
  h+=`<i style="left:${x.toFixed(1)}%;top:${L.p==='star'||L.p==='spark'||L.p==='fly'?y.toFixed(1)+'%':'-8%'};animation-duration:${d.toFixed(2)}s;animation-delay:${dl.toFixed(2)}s;--s:${s.toFixed(2)}">${L.p==='code'?ch[k%ch.length]:''}</i>`;}
 a.insertAdjacentHTML('beforeend',h);(AR.G&&AR.G.ownBg?document.body:($('bg')||document.body)).appendChild(a);return L;}
function factPool(s){const out=[];const L=exLists(s);const add=x=>{if(Array.isArray(x)&&x[2])out.push([x[0]||'💡',String(x[1]),String(x[2])]);};
 if(L){(L.a||[]).forEach(add);(L.b||[]).forEach(add);(L.pairs||[]).forEach(p=>out.push(['🔗',String(p[1]),String(p[2])]));}
 (Array.isArray(s.learn)?s.learn:[]).forEach(t=>out.push(['📘','',String(t)]));
 if(!out.length&&Array.isArray(G.facts))G.facts.forEach(t=>out.push(['💡','',String(t)]));return out;}
function gameDone(){let n=0;for(let k=0;k<G.stages.length;k++)if(SV.stars[G.id+k])n++;return n;}
function pctNow(){return Math.round(gameDone()/G.stages.length*100);}
function nextInfo(i){const s=G.stages[i+1];if(!s)return null;const L=lookFor(i+1);
 return {name:s.name||'',goal:s.goal||'',ic:s.ic||'🎮',learn:Array.isArray(s.learn)&&s.learn[0]?String(s.learn[0]):'',look:L.e+' '+L.n};}
/* in-play learning: a fact card now and then, plus one Knowledge Gate per stage */
const LS={t:0,nextFact:9,facts:[],gate:null};
function learnStart(i){const s=G.stages[i]||{};LS.t=0;LS.nextFact=7+(i%3)*2;LS.facts=factPool(s).sort(()=>Math.random()-.5);
 const ck=stageCheck(i,chapOf(i)),q=(ck.quiz||[])[Math.floor(Math.random()*Math.max(1,(ck.quiz||[]).length))];
 LS.gate=(q&&!G.noGate)?{at:14+(i%4)*5,q,done:false}:null;}
function learnTick(dt){if(mode!=='stage'||paused)return;LS.t+=dt;
 if(LS.gate&&!LS.gate.done&&LS.t>=LS.gate.at){LS.gate.done=true;openGate(LS.gate.q);return;}
 if(LS.t>=LS.nextFact&&LS.facts.length){LS.nextFact=LS.t+22;const f=LS.facts.shift();LS.facts.push(f);factCard(f);}}
function factCard(f){let c=$('arFact');if(!c){c=el('div');c.id='arFact';document.body.appendChild(c);}
 c.innerHTML=`<b>${esc(f[0])} DID YOU KNOW?</b>${f[1]?`<em>${esc(f[1])}</em>`:''}<span>${esc(f[2])}</span>`;c.classList.remove('on');void c.offsetWidth;c.classList.add('on');
 clearTimeout(c._t);c._t=setTimeout(()=>c.classList.remove('on'),5200);}
function openGate(q){const opts=q[1].slice().sort(()=>Math.random()-.5),ans=q[1][0];sfx('coin');hush();
 screen(`<div class="k">🧠 KNOWLEDGE GATE</div><div class="logo" style="font-size:clamp(20px,5.5vw,30px)">ANSWER TO POWER UP!</div>
 <div class="gq">${esc(q[0])}</div><div class="gopts">${opts.map((o,k)=>`<button class="go" data-k="${k}">${esc(o)}</button>`).join('')}</div><div class="gwhy" id="gW"></div>
 <div class="sub" style="font-size:13px">Right answer = +25 🪙 and a hero boost. Wrong is OK, you still learn!</div>`);
 let lock=false;scr.querySelectorAll('.go').forEach(b=>b.onclick=()=>{if(lock)return;lock=true;const ok=b.textContent===ans;
  scr.querySelectorAll('.go').forEach(o=>{if(o.textContent===ans)o.classList.add('ok');else if(o===b)o.classList.add('no');});
  $('gW').innerHTML=(ok?'✅ ':'💡 ')+esc(q[2]||'');sfx(ok?'power':'hit');
  if(ok){SV.coins+=25;save();track('gate',1);}post({type:'gate',file:FILE,stage:curStage,ok});
  setTimeout(()=>{closeScreen();paused=false;if(ok){banner('+25 🪙 KNOWLEDGE BOOST','🧠 SMART HERO');if(G.onGate)try{G.onGate(true)}catch(e){}}else banner('KEEP GOING!','💡 NOW YOU KNOW');},ok?1500:2600);});}
function endLearnHTML(i,before){const s=G.stages[i]||{},nx=nextInfo(i),after=pctNow(),f=factPool(s).filter(x=>x[1]).slice(0,2);
 return `<div class="lprog"><div class="lph"><span>🎓 GAME MASTERY</span><b id="lpN">${before}%</b></div><div class="lpb"><i id="lpB" style="width:${before}%" data-to="${after}"></i></div><small>${gameDone()} of ${G.stages.length} levels cleared</small></div>
 <div class="k" style="margin-top:10px">📘 WHAT YOU LEARNED</div><ul class="learn">${(s.learn||[]).map(x=>`<li>${esc(x)}</li>`).join('')}</ul>
 ${f.length?`<div class="lfacts">${f.map(x=>`<div><b>${esc(x[0])} ${esc(x[1])}</b><span>${esc(x[2])}</span></div>`).join('')}</div>`:''}
 ${nx?`<div class="lnext"><div class="lnk2">🔓 NEXT LEVEL UNLOCKED · ${esc(nx.look)}</div><div class="lnn">${esc(nx.ic)} ${esc(nx.name.toUpperCase())}</div><div class="lng">🎯 ${esc(nx.goal)}</div>${nx.learn?`<div class="lnl">You'll learn: <b>${esc(nx.learn)}</b></div>`:''}</div>`:''}`;}
function animProg(){const b=$('lpB'),n=$('lpN');if(!b)return;const to=+b.dataset.to,from=parseFloat(b.style.width)||0;
 setTimeout(()=>{b.style.width=to+'%';const t0=performance.now();(function st(t){const k=Math.min(1,(t-t0)/1100);n.textContent=Math.round(from+(to-from)*k)+'%';if(k<1)requestAnimationFrame(st);})(t0);},350);}

(function bgLoop(){if(LOW&&bgL.length){bgOff+=bgSpeed*3;for(const l of bgL)l.d.style.backgroundPositionX=(-bgOff*l.f*l.f).toFixed(0)+'px';setTimeout(()=>requestAnimationFrame(bgLoop),90);return;}bgOff+=bgSpeed;for(const l of bgL)l.d.style.backgroundPositionX=(-bgOff*l.f*l.f).toFixed(1)+'px';requestAnimationFrame(bgLoop);})();

/* ---------- screens ---------- */
let scr=null;function screen(html){if(!scr){scr=el('div','scr');document.body.appendChild(scr);}scr.innerHTML=`<div class="box">${html}</div>`;scr.classList.add('on');paused=true;return scr;}
function closeScreen(){if(scr)scr.classList.remove('on');}
function banner(t,sub){const b=el('div','banner',`${sub?`<small>${esc(sub)}</small>`:''}${esc(t)}`);document.body.appendChild(b);setTimeout(()=>b.remove(),1700);}
let tipT=0;function toastTip(html,ms){let t=$('arTip');if(!t){t=el('div','tip');t.id='arTip';document.body.appendChild(t);}t.innerHTML=html;t.classList.add('on');clearTimeout(tipT);tipT=setTimeout(()=>t.classList.remove('on'),ms||3200);}
const on=(id,f)=>{const e=$(id);if(e)e.onclick=()=>{sfx('click');f();};};

/* ---------- game flow ---------- */
let G=null,curStage=0,mode='stage';
const CH=Q.get('id')||'';const startStage=Q.get('stage')?(+Q.get('stage')-1):null;
function init(game){G=game;AR.G=game;document.documentElement.style.setProperty('--acc',game.acc);
 document.body.appendChild(cv);const st=el('div','stick','<i></i>');st.id='arStick';document.body.appendChild(st);bindPointer();
 addEventListener('resize',resize);resize();daily();setBg(game.track+'c1');
 if(startStage!=null&&game.stages[startStage]){curStage=startStage;stageIntro(curStage);}else menu();}
function menu(){if(typeof helpBtn==='function')helpBtn(false);musicStop();paused=true;setBg(G.track+'c'+(curStage+1));const d=daily(),ready=d.m.filter(m=>m.done&&!m.cl).length;
 screen(`<div class="k">GAMINGHERO ARCADE</div><div class="logo">${G.title}</div><div class="sub">${esc(G.tag)}</div>
 <button class="big" id="mPlay">▶ PLAY ${U()} ${curStage+1}</button>
 <div class="stages">${G.stages.map((s,i)=>`<button class="st ${i===curStage?'cur':''}" data-i="${i}">${i+1}<div class="s">${'★'.repeat(SV.stars[G.id+i]||0)}${'☆'.repeat(3-(SV.stars[G.id+i]||0))}</div><small>${esc(s.name)}</small></button>`).join('')}</div>
 ${G.noEndless?'':`<button class="mb acc" id="mEnd">∞ ENDLESS MODE · BEST ${SV.best[G.id]||0}</button>`}
 <div class="row"><button class="mb" id="mShop">🛒 SHOP</button><button class="mb" id="mMis">🎯 MISSIONS${ready?` (${ready}!)`:''}</button></div>
 <div class="coins">🪙 ${SV.coins}</div>`);
 scr.querySelectorAll('.st').forEach(b=>b.onclick=()=>{sfx('click');curStage=+b.dataset.i;menu();});
 on('mPlay',()=>stageIntro(curStage));on('mEnd',()=>begin('endless'));on('mShop',()=>shop('up'));on('mMis',missions);}
const U=()=>G&&G.unit||'STAGE';
function chapOf(i){return G.chapterFor?G.chapterFor(i):G.track+'c'+(i+1);}
function gainOf(i){const s=G.stages[i];if(s.gain)return s.gain;const b=(window.BRIEF||{})[G.track+'c'+(i+1)];return b&&b.benefit;}

/* ---------- GUIDE: picture instructions, voice, first-play hints (player feedback) ---------- */
const GEST=[[/pop out|fly up from|rushing|each turn|each attacker|turns noise|is training/i,'look','👀'],[/swipe/i,'swipe','👆'],[/\bdrag|\bmove\b|\bfly\b|steer|change lanes/i,'drag','✋'],[/\bjump/i,'jump','⬆️'],[/shoot|attack|strike|throw|blast|slice|zap|fire\b/i,'act','💥'],
 [/catch|collect|grab|\beat\b|match|line up/i,'collect','⭐'],[/\btap|click|press|pick|choose|flip|build|flag|switch on/i,'tap','👆'],[/remember/i,'think','🧠'],
 [/let go|drop\b/i,'drop','⬇️'],[/\bread\b|question/i,'read','📖'],[/stop them/i,'act','🛡️']];
const AVOID=/costs? a|wrong (door|card|one)|don.?t (shoot|slice|tap)|let the bad|own tail/i;
function gestOf(t){if(AVOID.test(t))return ['','avoid','🚫'];let best=null,bi=1e9;for(const x of GEST){const m=t.search(x[0]);if(m>=0&&m<bi){bi=m;best=x;}}return best||['','tap','👉'];}
const strip=h=>String(h||'').replace(/<[^>]+>/g,'').replace(/\s+/g,' ').trim();
function howSteps(){if(!G)return[];const raw=strip(G.how);const keys=[];
 const parts=raw.replace(/([.!])\s+/g,'$1\n').split(/\n|\s·\s/).map(x=>x.trim()).filter(Boolean); // no look-behind: works on older iPhones
 return parts.slice(0,4).map(t=>{t=t.replace(/\(([^)]*)\)/g,(m,k)=>{if(/key|space|wasd|arrow|[A-Z]\/[A-Z]|↑|◀|mouse|J\b|X\b/i.test(k))keys.push(k);return '';}).replace(/\s+([.,!])/g,'$1').replace(/\s{2,}/g,' ').trim();
  if(/^keyboard:/i.test(t)){keys.push(t.replace(/^keyboard:\s*/i,''));return {t:''};}
  const m=gestOf(t);return {t:t.replace(/[.]$/,''),g:m[1],e:m[2]};}).filter(x=>x.t&&x.t.length>2).concat(keys.length?[{keys:keys.join(' · ')}]:[]);}
function stepsHTML(st){const cards=st.filter(x=>!x.keys),k=st.find(x=>x.keys);
 return `<div class="hws">${cards.map((x,i)=>`<div class="hw"><div class="hp g-${x.g}"><span>${x.e}</span><em>${i+1}</em></div><p>${esc(x.t)}</p></div>`).join('')}</div>${k?`<div class="hkeys">⌨️ Keyboard: ${esc(k.keys)}</div>`:''}`;}
function exLists(s){if(!s)return null;
 if(Array.isArray(s.cut)&&Array.isArray(s.keep))return {a:s.cut,b:s.keep,la:'✂️ SLICE THESE',lb:'🙅 LEAVE THESE'};
 if(Array.isArray(s.ok)&&Array.isArray(s.no))return {a:s.ok,b:s.no,la:'✅ GOOD THINGS',lb:'❌ BAD THINGS'};
 if(Array.isArray(s.good)&&Array.isArray(s.bad))return {a:s.good,b:s.bad,la:'✅ GOOD THINGS',lb:'❌ BAD THINGS'};
 if(Array.isArray(s.pairs))return {pairs:s.pairs};return null;}
function exHTML(s,short){const L=exLists(s);if(!L)return '';const n=short?2:3;
 if(L.pairs)return `<div class="exs"><div class="exh">🧩 MATCH LIKE THIS</div><div class="exr">${L.pairs.slice(0,2).map(r=>`<div class="ex pair"><i>${r[0]}</i><small>${esc(r[1])}</small><b>↔</b><small>${esc(r[2])}</small></div>`).join('')}</div></div>`;
 const chip=(r,c)=>`<div class="ex ${c}"><i>${r[0]}</i><small>${esc(r[1])}</small></div>`;
 return `<div class="exs"><div class="exh ok">${L.la}</div><div class="exr">${L.a.slice(0,n).map(r=>chip(r,'ok')).join('')}</div><div class="exh no">${L.lb}</div><div class="exr">${L.b.slice(0,n).map(r=>chip(r,'no')).join('')}</div></div>`;}
/* voice: reads instructions aloud (can be switched off) */
let VO=null;
function pickVoice(){try{const vs=speechSynthesis.getVoices();VO=vs.find(v=>/^en/i.test(v.lang)&&/female|samantha|zira|aria|jenny|libby|sonia|natasha|google uk english female/i.test(v.name))||vs.find(v=>/^en/i.test(v.lang))||null;}catch(e){}}
try{if('speechSynthesis' in window){pickVoice();speechSynthesis.onvoiceschanged=pickVoice;}}catch(e){}
const voiceOn=()=>SV.voice!==false&&('speechSynthesis' in window);
function say(t,force){if(!force&&!voiceOn())return;try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(strip(t).replace(/[^\p{L}\p{N}\s.,!?':%+-]/gu,' '));if(VO)u.voice=VO;u.lang=(VO&&VO.lang)||'en-US';u.rate=.98;u.pitch=1.08;speechSynthesis.speak(u);}catch(e){}}
function hush(){try{speechSynthesis.cancel();}catch(e){}}
function howSpeech(s){return `${s.name}. Your mission: ${s.goal}. How to play. `+howSteps().filter(x=>!x.keys).map(x=>x.t).join('. ')+'.';}
/* first plays: animated hint over the game for a few seconds (does not block the game) */
function coach(){if(mode!=='stage')return;SV.plays=SV.plays||{};const n=SV.plays[G.id]||0;SV.plays[G.id]=n+1;save();if(n>=2)return;
 const st=howSteps().filter(x=>!x.keys).slice(0,3);if(!st.length)return;const s=G.stages[curStage]||{};
 const c=el('div','coach');document.body.appendChild(c);let i=0;
 const show=()=>{const x=st[i];c.innerHTML=`<div class="cp g-${x.g}"><span>${x.e}</span></div><p>${esc(x.t)}</p><small>🎯 ${esc(s.goal||'')}</small><div class="cdots">${st.map((_,k)=>`<i class="${k===i?'on':''}"></i>`).join('')}</div>`;};
 show();const iv=setInterval(()=>{i++;if(i>=st.length){kill();return;}show();},2300);
 let dead=false;function kill(){if(dead)return;dead=true;clearInterval(iv);c.classList.add('out');setTimeout(()=>c.remove(),450);removeEventListener('keydown',early,true);}
 let inputs=0;function early(){if(++inputs>=4)kill();}addEventListener('keydown',early,true);
 setTimeout(kill,2300*st.length+400);}

/* ---------- Knowledge Check after EVERY stage (player feedback) ---------- */
// The app shows the quiz. Stages with a chapter quiz (quiz.js QUIZ) use that; Final Projects use QUIZX[file:stage];
// other stages (Story Adventures, Hero Quest) send their own questions built from the stage data.
const FILE=(location.pathname.split('/').pop()||'').replace(/\.html$/,'');
function stageCheck(i,ch){const s=G.stages[i]||{};const qs=[];
 if(Array.isArray(s.qs))s.qs.forEach(q=>{if(Array.isArray(q)&&q.length>=3&&Array.isArray(q[1])&&q[1].length>=2)qs.push([q[0],q[1].slice(0,3),q[2]]);});
 const L=exLists(s),T=x=>Array.isArray(x)?String(x[1]):String(x),X=x=>Array.isArray(x)&&x[2]?String(x[2]):'';
 const sh=a=>a.slice().sort(()=>Math.random()-.5),uniq=a=>new Set(a.map(T)).size===a.length;
 if(L&&L.a&&L.b){const slice=L.la.includes('SLICE');
  if(qs.length<3&&L.a.length&&L.b.length>=2){const g=sh(L.a)[0],o=[g,...sh(L.b).slice(0,2)];if(uniq(o))qs.push([slice?'Which one should you SLICE?':'Which one is the SAFE / GOOD choice?',o.map(T),X(g)||'This is the right choice in this mission.']);}
  if(qs.length<3&&L.b.length&&L.a.length>=2){const b=sh(L.b)[0],o=[b,...sh(L.a).slice(0,2)];if(uniq(o))qs.push([slice?'Which one should you LEAVE alone?':'Which one is a BAD idea?',o.map(T),X(b)||'Watch out for this one!']);}
  if(qs.length<3&&L.a.length>=2&&L.b.length){const g=sh(L.a).find(x=>T(x)!==T(qs[0]&&qs[0][1]&&qs[0][1][0]))||L.a[0],o=[g,...sh(L.b).slice(0,2)];if(uniq(o)&&o.length===3)qs.push([slice?'One more: which should you SLICE?':'One more: which one is GOOD?',o.map(T),X(g)||'Correct!']);}}
 if(L&&L.pairs&&qs.length<3){sh(L.pairs).slice(0,3-qs.length).forEach(pr=>{const others=sh(L.pairs.filter(x=>x!==pr)).slice(0,2).map(x=>String(x[2]));if(others.length===2)qs.push([`What matches "${pr[1]}"?`,[String(pr[2]),...others],`${pr[1]} ↔ ${pr[2]}`]);});}
 return {type:'stagecheck',key:FILE+':'+i,file:FILE,stage:i,chapter:ch||null,title:s.name||G.title,learn:Array.isArray(s.learn)?s.learn.slice(0,4):[],quiz:qs.slice(0,3),next:nextInfo(i),facts:factPool(s).filter(x=>x[1]).slice(0,2),pct:pctNow(),levels:G.stages.length,level:i+1};}

/* ---------- ❓ How-to-play button, always there while playing ---------- */
function howScreen(){if(paused||!G)return;paused=true;musicStop();const s=G.stages[curStage]||{};
 screen(`<div class="k">HOW TO PLAY</div><div class="mgoal"><small>YOUR MISSION</small>🎯 ${esc(s.goal||G.title)}</div>
 <div class="hsec">${stepsHTML(howSteps())}</div>${exHTML(s)}${tipsHTML(s)}
 <div class="mfoot"><button class="big" id="pR">▶ RESUME</button><div class="row"><button class="mb" id="hSay">🔊 LISTEN</button><button class="mb aria" id="hA">🤖 ASK ARIA</button><button class="mb" id="pQ">MENU</button></div></div>`);
 on('hA',askAria);
 on('hSay',()=>say(howSpeech(s),true));
 on('pR',()=>{hush();closeScreen();paused=false;musicStart(G.music);});on('pQ',()=>{hush();helpBtn(false);menu();});}
let helpB=null;function helpBtn(show){if(!helpB){helpB=el('button','helpb','❓');helpB.setAttribute('aria-label','How to play');helpB.onclick=e=>{e.stopPropagation();sfx('click');howScreen();};document.body.appendChild(helpB);}helpB.style.display=show?'':'none';}

/* ---------- Extra beginner tips per game (player feedback: "instructions still less") ---------- */
const TIPS={
catcher:['Watch the icon AND the word on each falling thing before you catch it.','Stay in the middle of the screen so you can reach both sides.','Not sure? Let it fall. Missing a good thing is safer than catching a bad one.'],
slice:['Read the mission card: it tells you WHAT to slice.','One long swipe can slice several things at once.','Wait for things to rise to the middle, they are easier to hit there.'],
whack:['Look before you tap: good and bad things pop out of the same portals.','Bad things stay only a short time, so be quick but careful.','A streak of correct taps gives bonus points.'],
shooter:['Stay near the bottom so you have time to see what is coming.','Your hero shoots by itself. You only steer.','Fly AROUND the good things, they are not targets.'],
memory:['Start by flipping cards in the corners and remember them.','Every pair is one thing + what it means.','Fewer wrong guesses = more stars.'],
flappy:['Read the question FIRST, then decide: top door or bottom door.','Short taps keep you steady. Long tapping makes you fly too high.','The answer text is written on each door.'],
snake:['Plan your turn early, the snake keeps moving.','Only eat the good things. Read each icon.','Longer snake = more points, but be careful of your tail.'],
brick:['Keep your eyes on the ball, not the paddle.','Hit the ball with the paddle edge to send it sideways.','Catch good capsules for power-ups. Dodge the bad ones.'],
'data-crush':['Look for moves near the bottom, they cause chain reactions.','Match 4 or 5 for super tiles.','Check the goal at the top: it tells you which tiles you need.'],
'guardrail-defense':['Build towers near the path corners, attackers pass them longer there.','Read each attacker\'s weakness and build the matching tower.','Save some coins for upgrades and emergencies.'],
'prompt-rush':['Read the question on the sign before the gate appears.','Change lanes early, you need time to reach the right gate.','Gold tokens give points, power-ups make it easier.'],
'cyber-survivors':['Keep moving! Standing still lets enemies surround you.','Grab blue gems to level up and choose new powers.','Read each power card, pick ones that help you survive.'],
'hero-quest':['Walk into a 📜 scroll to read and collect it.','Gates stay closed until you answer the 🗿 Oracle correctly.','The answers are in the scrolls, so read them!'],
'story-zombie':['Collect 💾 disks: each one teaches a fact you will need.','Answer the radio question to open each gate.','Lost a heart? Find a safe spot and read the tip again.'],
'story-hero':['Collect 💠 data cores: they teach what you need.','ATLAS asks questions at the gates, the answers are in the data cores.','Use your energy wave to hit enemies from far away.'],
'story-farm':['Collect 🌱 seed notes: they teach what you need.','Answer the gate questions to move forward.','Throw seeds at pests from a distance.'],
'story-grave':['Collect 📜 scrolls: they teach what you need.','The Stone Oracle asks questions, the answers are in the scrolls.','Shoot ✨ at enemies before they get close.'],
'smart-home':['Read every option before you choose, the safe one is not always the first.','Real updates come from Settings or the app store.','In Phase 3, zap the attackers closest to your devices first.'],
'robot-race':['Blurry, dark or wrong photos are BAD DATA.','Watch the green TEST line, stop when it is at its highest.','Only press OVERRIDE when the robot is really wrong.'],
'ai-studio':['Match the client\'s brief: subject, style and audience.','Flag sentences with fake numbers, fake quotes or fake people.','Turn on rules that protect privacy and stop tricks.'],
'red-blue':['Read what the attack card DOES, not just its name.','Each defence card says which attacks it stops.','A perfect block hits the enemy hard.']};
const COMMON=['❤️ You have a few hearts. A mistake costs one. Lose them all and you can just try again.','⭐ Fewer mistakes and a faster finish = more stars.','❓ Stuck while playing? Tap the yellow ❓ button (or ⏸ pause) to see these instructions again.','🧠 Win the stage to see WHAT YOU LEARNED and take a quick Knowledge Check for extra XP.'];
function tipsHTML(st){const t=(st&&st.tip?[st.tip]:[]).concat(st&&st.hint&&st.hint!==st.tip?[st.hint]:[],TIPS[FILE]||[]);return `<div class="mtips"><div class="exh">💡 TIPS FOR BEGINNERS</div><ul>${t.map(x=>`<li>${esc(x)}</li>`).join('')}${COMMON.map(x=>`<li class="c">${esc(x)}</li>`).join('')}</ul></div>`;}
function stageInfo(i){const s=G.stages[i]||{};return {type:'stage',file:FILE,stage:i,chapter:chapOf(i)||null,name:s.name||'',goal:s.goal||'',tip:s.tip||s.hint||'',learn:Array.isArray(s.learn)?s.learn.slice(0,3):[],how:strip(G.how).slice(0,300),game:strip(G.title).slice(0,60)};}
function askAria(){hush();post({type:'aria',info:stageInfo(curStage)});}
function stageIntro(i){curStage=i;post(stageInfo(i));setBg(G.track+'c'+(i+1));const LK=stageLook(i);const s=G.stages[i];hush();
 const story=String(s.intro||'');const first=(story.match(/^.*?[.!?](\s|$)/)||[story])[0].trim();const more=story.length>first.length+3;
 screen(`<div class="k">${U()} ${i+1} OF ${G.stages.length}</div><div class="lchips"><span>${LK.e} ${esc(LK.n.toUpperCase())}</span><span>🧠 KNOWLEDGE GATE</span><span>🎓 ${pctNow()}% MASTERED</span></div>
 <div class="mhead"><div class="mic">${s.ic||'🎮'}</div><div class="logo" style="font-size:clamp(22px,6vw,34px);margin:0">${esc(s.name.toUpperCase())}</div></div>
 <div class="mgoal"><small>YOUR MISSION</small>🎯 ${esc(s.goal)}</div>
 ${story?`<div class="mstory ${s.good?'good':''}"><b>${esc(s.head||'NEW THREAT')}</b> ${esc(first)}${more?` <button class="lnk" id="sMore">more ▾</button><span id="sRest" hidden> ${esc(story.slice(first.length).trim())}</span>`:''}</div>`:''}
 <div class="hsec"><div class="hh">🕹️ HOW TO PLAY</div>${stepsHTML(howSteps())}</div>
 ${exHTML(s)}
 ${tipsHTML(s)}
 ${gainOf(i)?`<details class="mgain"><summary>🎁 What you will gain</summary><p>${esc(gainOf(i))}</p></details>`:''}
 <div class="mfoot"><button class="big" id="sGo">▶ GO!</button>
 <div class="row"><button class="mb" id="sSay">🔊 LISTEN</button><button class="mb" id="sVo">${voiceOn()?'🗣️ VOICE: ON':'🔇 VOICE: OFF'}</button><button class="mb" id="sMenu">MENU</button></div></div>`);
 on('sGo',()=>{SV.seenHow=SV.seenHow||{};SV.seenHow[G.id]=1;save();hush();begin('stage');});on('sMenu',()=>{hush();menu();});
 on('sSay',()=>say(howSpeech(s),true));
 on('sVo',()=>{SV.voice=!voiceOn();save();if(!voiceOn())hush();$('sVo').textContent=voiceOn()?'🗣️ VOICE: ON':'🔇 VOICE: OFF';});
 const mo=$('sMore');if(mo)mo.onclick=()=>{$('sRest').hidden=false;mo.remove();};
 // read it aloud the first time this game is opened
 SV.heard=SV.heard||{};if(!SV.heard[G.id+i]&&voiceOn()){SV.heard[G.id+i]=1;save();setTimeout(()=>say(howSpeech(s)),500);}}
let runStart=0;
function begin(m){mode=m;closeScreen();ac();runStart=performance.now();FX.length=0;if(m==='endless')setBg(G.track+'c'+ri(1,8));
 paused=false;hush();if(m!=='endless')learnStart(curStage);else LS.gate=null;G.start(m==='endless'?null:curStage,m);musicIntensity(1);musicStart(G.music);setTimeout(coach,700);helpBtn(true);}
/* game calls end({win, score, coins, stats:[[label,value]], stars}) */
function end(r){paused=true;musicStop();helpBtn(false);const s=G.stages[curStage];
 const earned=Math.round(r.coins||0);SV.coins+=earned;if(earned)track('coins',earned);
 let nb=false;if(mode==='endless'&&r.score>(SV.best[G.id]||0)){SV.best[G.id]=r.score;nb=true;}
 const pBefore=pctNow();if(mode==='stage'&&r.win){const k=G.id+curStage;SV.stars[k]=Math.max(SV.stars[k]||0,r.stars||1);}
 save();
 post({type:'score',game:G.id,mode,score:r.score,stage:curStage+1,win:!!r.win,stars:r.stars||0});
 const shareMsg={type:'share',game:G.id,gameTitle:G.title.replace(/<br>/g,' '),mode,score:r.score,stage:curStage+1,stageName:s.name,stars:r.stars||0,win:!!r.win,best:SV.best[G.id]||0,track:G.track};
 if(r.win){sfx('win');const ch=chapOf(curStage);if(ch)post({type:'complete',chapter:ch});if(mode==='stage')post(stageCheck(curStage,ch));}else if(mode==='stage')post(Object.assign(stageInfo(curStage),{type:'lost',why:r.why||''}));
 else{sfx('lose');if(mode==='stage')post({type:'death'});}
 const stats=`<div class="stats">${(r.stats||[]).slice(0,3).map(([l,v])=>`<div><b>${v}</b><span>${esc(l)}</span></div>`).join('')}</div>`;
 setTimeout(()=>{
  if(mode==='endless'){screen(`<div class="k">ENDLESS RUN OVER</div><div class="logo">${r.score}</div>${nb?'<div class="newbest">★ NEW BEST ★</div>':`<div class="sub">Best: ${SV.best[G.id]}</div>`}${stats}
   <div class="coins" style="font-size:20px">+${earned} 🪙</div><div class="sub" style="font-size:15px">💡 ${esc(pick(G.facts))}</div><button class="big" id="rA">↻ PLAY AGAIN</button><div class="row"><button class="mb" id="rSh">📤 SHARE</button><button class="mb" id="rShop">🛒 SHOP</button><button class="mb" id="rM">MENU</button></div>`);
   on('rA',()=>begin('endless'));on('rSh',()=>post(shareMsg));on('rShop',()=>shop('up'));on('rM',menu);return;}
  if(r.win){const st=r.stars||1;screen(`<div class="k">${U()} ${curStage+1} CLEARED</div><div class="logo" style="font-size:clamp(24px,6vw,38px)">${esc(s.name.toUpperCase())}</div>
   <div class="stars">${[0,1,2].map(k=>`<i>${k<st?'★':'☆'}</i>`).join('')}</div>${stats}<div class="coins" style="font-size:20px">+${earned} 🪙</div>
   ${endLearnHTML(curStage,pBefore)}
   ${G.noNext?'<button class="big" id="rM2">✔ DONE · MORE MISSIONS</button>':curStage<G.stages.length-1?`<button class="big" id="rN">NEXT ${U()} ▶</button>`:(G.noEndless?'<button class="big" id="rM2">🏆 QUEST COMPLETE · MENU</button>':'<button class="big" id="rE">∞ TRY ENDLESS MODE</button>')}<div class="row"><button class="mb" id="rR">↻ REPLAY</button><button class="mb" id="rSh">📤 SHARE</button><button class="mb" id="rM">MENU</button></div>`);
   animProg();on('rN',()=>stageIntro(curStage+1));on('rM2',menu);on('rSh',()=>post(shareMsg));on('rE',()=>begin('endless'));}
  else{const tip=s.tip||'Read the mission again and take your time. Accuracy beats speed!',why=r.why||'';
   screen(`<div class="k">${U()} ${curStage+1} · NOT YET</div><div class="logo" style="font-size:clamp(26px,7vw,40px);background:linear-gradient(180deg,#fff,#ff3b5c);-webkit-background-clip:text;background-clip:text">${esc(r.title||'YOU\'RE NOT DONE')}</div>
   ${why?`<div class="threat"><div class="ic">🔍</div><div><b>WHAT WENT WRONG</b><p>${esc(why)}</p></div></div>`:`<div class="sub">Heroes fall. Legends get back up.</div>`}
   <div class="threat good"><div class="ic">💡</div><div><b>TRY THIS NEXT TIME</b><p>${esc(tip)}</p></div></div>
   ${exHTML(s,true)}${stats}<div class="coins">+${earned} 🪙</div>
   <div class="mfoot"><button class="big" id="rR">↻ TRY AGAIN</button><div class="row"><button class="mb" id="rHow">📖 HOW TO PLAY</button><button class="mb" id="rSay">🔊 HEAR TIP</button><button class="mb" id="rM">MENU</button></div><button class="mb aria" id="rAria">🤖 ASK ARIA FOR HELP</button></div>`);
   on('rAria',askAria);
   on('rHow',()=>stageIntro(curStage));on('rSay',()=>say((why?'What went wrong: '+why+'. ':'')+'Try this: '+tip,true));
   setTimeout(()=>say((why?why+'. ':'')+'Tip: '+tip),400);}
  on('rR',()=>{hush();begin('stage');});on('rShop',()=>shop('up'));on('rM',()=>{hush();menu();});},r.win?500:900);}
function shop(tab){const ups=G.shop;
 const body=tab==='up'?`<div class="shop">${ups.map(u=>{const lv=SV.up[G.id+u.id]||0,max=u.cost.length,c=u.cost[lv];return `<div class="it"><div class="ic">${u.ic}</div><div><b>${esc(u.n)}</b><span>${esc(u.d)}</span><div class="pips">${'■'.repeat(lv)}${'□'.repeat(max-lv)}</div></div>${lv<max?`<button class="buy" data-u="${u.id}" ${SV.coins<c?'disabled':''}>🪙 ${c}</button>`:'<span class="coins">MAX</span>'}</div>`;}).join('')}</div>`
 :`<div class="skins">${SKINS.map(s=>{const own=SV.skins.includes(s.id);return `<button class="${SV.skin===s.id?'on':''}" data-s="${s.id}"><canvas width="120" height="140" data-c="${s.id}"></canvas>${esc(s.n)}<br><span class="coins">${own?(SV.skin===s.id?'EQUIPPED':'EQUIP'):'🪙 '+s.cost}</span></button>`;}).join('')}</div>`;
 screen(`<div class="k">SHOP</div><div class="logo" style="font-size:30px">🪙 ${SV.coins}</div><div class="tabs"><button id="tU" class="${tab==='up'?'on':''}">UPGRADES</button><button id="tS" class="${tab==='skin'?'on':''}">HERO SKINS</button></div>${body}<button class="mb" id="shB">BACK</button>`);
 on('tU',()=>shop('up'));on('tS',()=>shop('skin'));on('shB',menu);
 scr.querySelectorAll('[data-u]').forEach(b=>b.onclick=()=>{const u=ups.find(x=>x.id===b.dataset.u),k=G.id+u.id,lv=SV.up[k]||0;if(SV.coins<u.cost[lv])return;SV.coins-=u.cost[lv];SV.up[k]=lv+1;save();sfx('upgrade');shop('up');});
 scr.querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>{const s=SKINS.find(x=>x.id===b.dataset.s);if(!SV.skins.includes(s.id)){if(SV.coins<s.cost){sfx('bad');return;}SV.coins-=s.cost;SV.skins.push(s.id);sfx('upgrade');}else sfx('click');SV.skin=s.id;save();shop('skin');});
 scr.querySelectorAll('canvas[data-c]').forEach(c=>{const old=SV.skin;SV.skin=c.dataset.c;drawHeroOn(c.getContext('2d'),60,118,1.5);SV.skin=old;});}
function drawHeroOn(ctx,x,y,s){const real=g;gSwap(ctx);drawHero(x,y,s,0,{});gSwap(real);}
function gSwap(c){g=c;}
function missions(){const d=daily();
 screen(`<div class="k">DAILY MISSIONS</div><div class="logo" style="font-size:28px">TODAY</div><div class="mis">${d.m.map((m,i)=>`<div class="m"><b>${esc(m.t)}</b> <span class="coins">+${m.r} 🪙</span><div class="p"><i style="width:${m.p/m.n*100}%"></i></div>
  <div style="font-size:13px;color:var(--mut);margin-top:4px">${m.p} / ${m.n}</div>${m.done&&!m.cl?`<button class="buy" data-m="${i}" style="margin-top:6px;font-family:Orbitron;padding:8px 12px;background:var(--gold);color:#05101f">CLAIM</button>`:m.cl?'<div class="coins">✔ CLAIMED</div>':''}</div>`).join('')}</div>
  <div class="sub" style="font-size:14px">New missions every day. Coins work in all 4 games.</div><button class="mb" id="miB">BACK</button>`);
 on('miB',menu);scr.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>{const m=d.m[+b.dataset.m];m.cl=true;SV.coins+=m.r;save();sfx('level');missions();});}
function pause(){if(paused)return;paused=true;musicStop();screen(`<div class="k">PAUSED</div><div class="logo" style="font-size:34px">${G.title}</div><button class="big" id="pR">▶ RESUME</button><button class="mb" id="pH">❓ HOW TO PLAY</button><button class="mb aria" id="pA">🤖 ASK ARIA</button><button class="mb" id="pQ">QUIT TO MENU</button>`);
 on('pH',()=>{paused=false;howScreen();});on('pA',askAria);on('pR',()=>{closeScreen();paused=false;musicStart(G.music);});on('pQ',menu);}
function hud(html){let h=$('arHud');if(!h){h=el('div','hud');h.id='arHud';document.body.appendChild(h);}h.innerHTML=html+`<div class="grow"></div><button class="ib" id="arMute">${muted?'🔇':'🔊'}</button><button class="ib" id="arPause">⏸</button>`;
 $('arPause').onclick=pause;$('arMute').onclick=()=>{muted=!muted;if(muted)musicStop();else musicStart(G.music);$('arMute').textContent=muted?'🔇':'🔊';};}
addEventListener('keydown',e=>{if(e.key==='Escape'||e.key==='p')pause();});
const up=id=>SV.up[G.id+id]||0;

// the app asks before leaving: pause the game while the question is open
addEventListener('message',e=>{const d=e.data;if(!d||d.src!=='cq-shell')return;if(d.cmd==='pause'&&!paused&&G&&!(scr&&scr.classList.contains('on'))){pause();}if(d.cmd==='hush')hush();if(d.cmd==='resume'){const r=$('pR');if(r)r.click();}});
window.AR={LOW,say,hush,howSteps,screen,closeScreen,setPaused:v=>{paused=v;},init,loop,hud,end,banner,toastTip,sfx,shake,hitstop,burst,ring,ftext,drawHero,keys,stick,track,up,setBg,musicIntensity,
 rnd,ri,pick,clamp,esc,$,el,get g(){return g},get W(){return W},get H(){return H},get paused(){return paused},get mode(){return mode},get stage(){return curStage},
 set bgSpeed(v){bgSpeed=v},set timeScale(v){timeScale=v},get timeScale(){return timeScale},useStick:false,skinColors,shade,save:()=>save(),SV};
})();
