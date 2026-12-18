/* GamingHero STORY ADVENTURE engine.
   One engine, four worlds (Zombie / Farm / Graveyard / Hero). Each world file defines window.WORLD
   with its art, cast and 6 teaching stages. Stage modes: collect, keys, rescue, defend, boss. */
(function(){
const A=AR,{rnd,ri,pick,clamp,esc}=A;
const WD=window.WORLD,MT=window.SMETA||{},BASE='../assets/story/';
const IM={};
function img(k){if(!IM[k]){const i=new Image();i.src=k.startsWith('../')?k:BASE+k+'.webp';IM[k]=i;}return IM[k];}
JSON.stringify(WD).replace(/"((?:z|f|g|h|common)\/[\w-]+|\.\.\/assets\/[\w\/.-]+\.webp)"/g,(m,k)=>{img(k);return m;});
const PT=k=>k.startsWith('../')?k:BASE+'pt/'+k+'.webp';
/* ---------------- DOM: pads, talk bubble ---------------- */
document.body.insertAdjacentHTML('beforeend',`<div class="pad l"><button id="pL" aria-label="Left">◀</button><button id="pR" aria-label="Right">▶</button></div>
<div class="pad r"><button class="big atk" id="pA" aria-label="Attack">${WD.atkIc||'💥'}</button><button class="big" id="pJ" aria-label="Jump">JUMP</button></div>
<div class="talk" id="talk">${esc(WD.oracle.n)}</div><div class="rot" id="rot">🔄 Turn your phone sideways for a wider view</div>`);
const $=id=>document.getElementById(id);
/* ---------------- state ---------------- */
const GY=11;let T=16,camX=0,camY=0,L=null,P=null,si=0,ST=null,over=false,tt=0,score=0,kills=0,lives=3,maxLives=3,firstTry=true,shots=[],eshots=[],fx=[],talkTarget=null,boss=null,keysDown={},jumpBuf=0,coyote=0,lastGood=null,defend=null;
function view(){T=Math.max(18,Math.min(A.H/13.2,A.W/13.5));}
A.onResize=view;
function mulberry(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
const FOE=k=>WD.foes[k];
/* ---------------- level builder ---------------- */
function build(i){const S0=WD.stages[i],R=mulberry(i*977+WD.id.length*131+7);const r=(a,b)=>a+R()*(b-a),rI=(a,b)=>Math.floor(r(a,b+1)),pk=a=>a[Math.floor(R()*a.length)];
 const S=[],dec=[],scr=[],ors=[],gates=[],ens=[],spikes=[],spots=[],hi=[];let x=0;
 const kinds=k=>S0.foes.filter(f=>FOE(f).kind===k);
 const foe=(kind,ex,ey,range)=>{let list=kinds(kind);if(!list.length)list=kinds('walker');if(!list.length)return;const id=pk(list),F=FOE(id);
  ens.push({id,kind:F.kind,x:ex,y:ey,ay:ey,x0:ex-(range||3),x1:ex+(range||3),vx:R()<.5?1:-1,vy:0,hp:F.hp||2,cd:r(1,2.5),t:R()*6,dead:false,on:true});};
 const ground=w=>{S.push({x,y:GY,w,h:4,k:'ground'});for(let q=2;q<w-1;q+=3)spots.push({x:x+q,y:GY});const n=Math.floor(w/6);for(let q=0;q<n;q++)if(R()<.75)dec.push({t:pk(S0.decor||WD.decor||['none']),x:x+1+q*6+r(0,3),y:GY,s:r(.8,1.2)});x+=w;};
 const plat=(px,py,w,k)=>{S.push({x:px,y:py,w,h:.5,k:k||'plat'});spots.push({x:px+w/2,y:py});if(py<GY-4)hi.push({x:px+w/2,y:py});};
 const scroll=(sx,sy)=>{if(scr.length<4)scr.push({x:sx,y:sy,got:false,i:scr.length});};
 ground(12);
 const dens=1+i*.12,boss=S0.mode==='boss';
 const segs=boss?['run','gap','high','oracle','step','spike','oracle','run']:['run','gap','step','high','oracle','spike','run','gap','high','step','oracle','run','high'];
 for(const sg of segs){
  if(sg==='run'){const w=rI(9,13),ex=x+w/2;ground(w);foe(R()<.65?'walker':R()<.5?'jumper':'shooter',ex,GY,w/2-1.5);if(R()<.5*dens)foe('flyer',ex+2,GY-4.5,4);}
  else if(sg==='gap'){const g=rI(3,4);x+=g;plat(x-g-1.5+g/2-1,GY-2.6,6);if(R()<.4)scroll(x-g/2,GY-5);ground(rI(6,9));if(R()<.6)foe('walker',x-3,GY,2);}
  else if(sg==='step'){ground(3);const h=rI(2,3);S.push({x,y:GY-h,w:5,h:h+4,k:'block'});spots.push({x:x+2.5,y:GY-h});scroll(x+2.5,GY-h-1.4);x+=5;ground(4);foe(R()<.5?'walker':'shooter',x-2,GY,1.5);}
  else if(sg==='high'){const w=16;ground(w);const bx=x-w+2;plat(bx,GY-3,7.8,'bridge');plat(bx+6.5,GY-5.8,6);scroll(bx+9.5,GY-7.2);foe('flyer',bx+8,GY-5,4);foe(R()<.6?'walker':'jumper',x-4,GY,3);}
  else if(sg==='spike'){const w=12;ground(w);spikes.push({x:x-w/2-1.2,w:2.4});if(R()<.6)foe('flyer',x-w/2,GY-4,3);}
  else if(sg==='oracle'){const w=12;ground(w);ors.push({x:x-w+3,q:ors.length,done:false});gates.push({x:x-w+8.5,open:0,q:ors.length-1});}}
 let arena=null,base=null;
 if(boss){const w=30;ground(w);arena={x0:x-w,x1:x};}
 if(S0.mode==='defend'){const w=30;ground(w);base={x:x-15,hp:S0.defend.hp||10,max:S0.defend.hp||10,prog:0,on:false,done:false,spawn:1};}
 ground(10);const exitX=x-6;
 while(scr.length<4){const p=spots.filter(s=>s.y<GY);const s=p[(scr.length*3)%Math.max(1,p.length)]||{x:10+scr.length*9,y:GY};scroll(s.x,s.y-1.4);}
 // mode objects
 const items=[],rescues=[];const used=new Set();const takeSpot=(pref)=>{const pool=(pref||spots).filter(s=>!used.has(s)&&s.x>6&&s.x<exitX-4&&(!base||Math.abs(s.x-base.x)>16)&&(!arena||s.x<arena.x0));const s=pool.length?pool[Math.floor(R()*pool.length)]:spots[Math.floor(R()*spots.length)];used.add(s);return s;};
 if(S0.mode==='collect'){const good=S0.good.map(g=>({e:g[0],l:g[1],why:g[2],sp:g[3],good:true})),bad=S0.bad.map(b=>({e:b[0],l:b[1],why:b[2],sp:b[3],good:false}));
  const ng=Math.min(spots.length-6,(S0.need||6)+3),nb=Math.min(5,bad.length+1);for(let q=0;q<ng;q++){const s=takeSpot();items.push(Object.assign({x:s.x,y:s.y-1.1,got:false,ph:R()*6},good[q%good.length]));}
  for(let q=0;q<nb;q++){const s=takeSpot();items.push(Object.assign({x:s.x,y:s.y-1.1,got:false,ph:R()*6},bad[q%bad.length]));}}
 if(S0.mode==='keys')S0.keys.forEach((k,q)=>{const s=takeSpot(hi.length>q?hi:null);items.push({x:s.x,y:s.y-1.2,got:false,ph:R()*6,e:k[0],l:k[1],why:k[2],key:true,good:true});});
 if(S0.mode==='rescue')S0.rescue.list.forEach((k,q)=>{const s=takeSpot(spots.filter(p=>p.y===GY));rescues.push({x:s.x,y:GY,got:false,l:k[0],why:k[1],e:k[2],t:R()*6});});
 return {S,dec,scr,ors,gates,ens,spikes,exitX,len:x,arena,base,items,rescues};}
/* ---------------- start ---------------- */
function start(i){si=i;ST=WD.stages[i];view();L=build(i);over=false;tt=0;score=0;kills=0;shots=[];eshots=[];fx=[];boss=null;firstTry=true;lastGood=null;
 maxLives=3+A.up('hp');lives=maxLives;P={x:2,y:GY,vx:0,vy:0,on:true,face:1,inv:0,atk:0,atkCd:0,cp:{x:2,y:GY},jumps:0,t:0,shoot:0};camX=0;
 document.documentElement.style.setProperty('--acc',WD.acc);
 A.hud(`<div class="pill" id="hH"></div><div class="pill">${WD.scrollIc||'📜'} <b id="hS">0</b>/4</div><div class="pill" id="hM"></div><div class="pill">SCORE <b id="hP">0</b></div>`);
 $('rot').classList.add('show');setTimeout(()=>$('rot').classList.remove('show'),5000);
 ui();dialog(ST.talk,'STAGE '+(i+1)+' OF 6 · '+ST.name.toUpperCase(),'START ▶',()=>{A.banner('STAGE '+(i+1),ST.name.toUpperCase());if(ST.hint)A.toastTip('🎯 '+ST.hint,4600);});}
function dialog(lines,title,btn,then){if(!lines||!lines.length){then&&then();return;}A.setPaused(true);
 const html=lines.map(([w,t],k)=>{const c=WD.cast[w]||{n:w,pt:'oracle'};return `<div class="dl ${c.right?'r':''}" style="animation-delay:${k*.35}s"><img src="${PT(c.pt)}" alt=""><div><b>${esc(c.n)}</b>${esc(t)}</div></div>`;}).join('');
 const s=A.screen(`<div class="chap">${esc(WD.name.toUpperCase())}</div><div class="k">${esc(title)}</div><div class="dlg">${html}</div><button class="big" id="dlGo">${btn}</button>`);
 $('dlGo').onclick=()=>{A.sfx('click');A.closeScreen();A.setPaused(false);then&&then();};}
function need(){const m=ST.mode;
 if(m==='collect'){const n=L.items.filter(q=>q.got&&q.good).length,nd=ST.need||6;return {ok:n>=nd,txt:`${ST.itemIc||'✅'} <b>${n}</b>/${nd}`,msg:`Collect ${nd-n} more ${ST.itemName||'good items'} first!`};}
 if(m==='keys'){const n=L.items.filter(q=>q.got).length;return {ok:n>=ST.keys.length,txt:`🔑 <b>${n}</b>/${ST.keys.length}`,msg:`Find all ${ST.keys.length} ${ST.keyName||'keys'} to open the exit!`};}
 if(m==='rescue'){const n=L.rescues.filter(q=>q.got).length,nd=L.rescues.length;return {ok:n>=nd,txt:`${ST.rescue.ic||'🙋'} <b>${n}</b>/${nd}`,msg:`${ST.rescue.verb||'Rescue'} all ${nd} ${ST.rescue.n} first!`};}
 if(m==='defend'){const b=L.base;return {ok:b.done,txt:b.on||b.done?`${ST.defend.ic||'🛡️'} <b>${Math.floor(b.prog*100)}%</b>`:`${ST.defend.ic||'🛡️'} GO`,msg:`Protect the ${ST.defend.n} until it reaches 100%!`};}
 if(m==='boss'){return {ok:!!(boss&&boss.hp<=0),txt:boss?`${WD.boss.ic||'👹'} <b>${Math.max(0,Math.ceil(boss.hp))}</b>`:`${WD.boss.ic||'👹'} BOSS`,msg:'Defeat the boss first!'};}
 return {ok:true,txt:'🚪',msg:''};}
function ui(){const h=$('hH');if(!h||!L)return;h.textContent='❤️'.repeat(Math.max(0,lives))+'🖤'.repeat(Math.max(0,maxLives-lives));$('hS').textContent=L.scr.filter(s=>s.got).length;$('hM').innerHTML=need().txt;$('hP').textContent=score;}
/* ---------------- input ---------------- */
const key=k=>A.keys[k];const left=()=>key('a')||key('arrowleft')||keysDown.l,right=()=>key('d')||key('arrowright')||keysDown.r;
A.onKey=k=>{if(over||!P)return;if(['w','arrowup',' ','k'].includes(k))jumpBuf=.14;if(['j','x','enter','f'].includes(k))attack();};
[['pL','l'],['pR','r']].forEach(([id,k])=>{const b=$(id);const on=e=>{e.preventDefault();keysDown[k]=true;b.classList.add('on');},off=()=>{keysDown[k]=false;b.classList.remove('on');};
 b.addEventListener('pointerdown',on);b.addEventListener('pointerup',off);b.addEventListener('pointerleave',off);b.addEventListener('pointercancel',off);});
$('pJ').addEventListener('pointerdown',e=>{e.preventDefault();jumpBuf=.14;});
let holdA=false;$('pA').addEventListener('pointerdown',e=>{e.preventDefault();holdA=true;attack();});['pointerup','pointerleave','pointercancel'].forEach(ev=>$('pA').addEventListener(ev,()=>holdA=false));
if(matchMedia('(pointer:coarse)').matches||'ontouchstart' in window)document.documentElement.classList.add('touch');
const melee=WD.hero.kind==='drawHero';
function attack(){if(A.paused||over||!P||P.atkCd>0)return;
 if(melee){P.atk=.2;P.atkCd=.3;A.sfx('whoosh');shots.push({x:P.x+P.face*.8,y:P.y-1,vx:P.face*15,t:.45,wave:1});}
 else{P.shoot=.18;P.atkCd=Math.max(.12,.3-A.up('rate')*.05);A.sfx('shoot');const gy=P.y-(WD.hero.gunY||1);shots.push({x:P.x+P.face*(WD.hero.gunX||.9),y:gy,vx:P.face*20,t:.55});}}
/* ---------------- physics ---------------- */
function solidAt(x,y,oneway,prevY){for(const s of L.S){if(x<s.x||x>s.x+s.w)continue;
  if(s.k==='plat'||s.k==='bridge'){if(oneway&&y>=s.y&&prevY<=s.y+.05&&y<=s.y+.6)return s;continue;}
  if(y>s.y&&y<s.y+s.h)return s;}
 for(const g of L.gates){if(g.open>=1)continue;if(x>g.x-.4&&x<g.x+.4&&y>GY-5*(1-g.open)&&y<=GY)return {x:g.x-.4,y:GY-5,w:.8,h:5,k:'gate'};}
 return null;}
const sx=x=>(x-camX)*T,sy=y=>(y-camY)*T;
function update(dt){if(!L||over)return;tt+=dt;P.t+=dt;if(holdA&&!melee)attack();
 const acc=(right()?1:0)-(left()?1:0);P.vx+=(acc*7.2-P.vx)*Math.min(1,dt*(P.on?14:6));if(acc)P.face=acc;
 jumpBuf-=dt;coyote=P.on?.1:coyote-dt;
 if(jumpBuf>0&&(coyote>0||(A.up('dj')&&P.jumps<2))){P.vy=-17.6;jumpBuf=0;coyote=0;P.jumps++;P.on=false;A.sfx('jump');A.burst(sx(P.x),sy(P.y),'#fff',5,80);}
 P.vy+=48*dt;if(P.vy>26)P.vy=26;
 let nx=P.x+P.vx*dt;const hw=.35;
 if(solidAt(nx+hw*Math.sign(P.vx||1),P.y-.1)||solidAt(nx+hw*Math.sign(P.vx||1),P.y-1.6))nx=P.x;
 P.x=Math.max(.5,Math.min(L.len-.5,nx));
 const py=P.y;let ny=P.y+P.vy*dt;P.on=false;
 if(P.vy>=0){const s=solidAt(P.x-hw,ny,true,py)||solidAt(P.x+hw,ny,true,py);if(s){ny=s.y;P.vy=0;P.on=true;P.jumps=0;}}
 else if(solidAt(P.x-hw,ny-1.8)||solidAt(P.x+hw,ny-1.8)){P.vy=0;ny=py;}
 P.y=ny;if(P.inv>0)P.inv-=dt;if(P.atk>0)P.atk-=dt;if(P.atkCd>0)P.atkCd-=dt;if(P.shoot>0)P.shoot-=dt;
 if(P.y>16)hurt(WD.fallMsg||'You fell! Jump across the gaps.',true);
 for(const sp of L.spikes)if(P.x>sp.x&&P.x<sp.x+sp.w&&P.y>GY-.4&&P.on){hurt(WD.spikeMsg||'Ouch! Jump over the hazard.');P.vy=-14;}
 // scrolls
 for(const s of L.scr)if(!s.got&&Math.abs(P.x-s.x)<.9&&Math.abs(P.y-1-s.y)<1.3){s.got=true;score+=200;A.sfx('level');A.ftext(sx(s.x),sy(s.y),(WD.scrollIc||'📜')+' +200','#ffd24a',20);
  A.toastTip(`${WD.scrollIc||'📜'} <b>${esc(WD.scrollName||'Knowledge Scroll')} ${L.scr.filter(q=>q.got).length}/4:</b> ${esc(ST.scrolls[s.i])}`,5600);ui();}
 // items (collect + keys)
 for(const it of L.items){if(it.got)continue;if(Math.abs(P.x-it.x)<.9&&Math.abs(P.y-1-it.y)<1.3){it.got=true;
   if(it.good){if(ST.variety&&lastGood===it.e){it.got=false;it.x+=P.face*-2;hurt('Same example twice in a row! SproutBot starts MEMORISING instead of learning. Pick a different kind next.');lastGood=null;continue;}
    lastGood=it.e;score+=it.key?400:150;A.sfx(it.key?'power':'coin');A.burst(sx(it.x),sy(it.y),'#7dffb2',16,220);A.ftext(sx(it.x),sy(it.y)-20,it.key?'KEY FOUND!':'+150','#7dffb2',18);
    A.toastTip('✅ <b>'+esc(it.l)+'</b>: '+esc(it.why),it.key?5000:3200);if(need().ok&&ST.mode!=='defend')A.banner(ST.doneBanner||'EXIT UNLOCKED!','HEAD TO THE EXIT ▶');}
   else{A.burst(sx(it.x),sy(it.y),'#ff3b5c',18,240);hurt('<b>'+esc(it.l)+'</b>: '+esc(it.why),false,true);}
   ui();}}
 // rescues
 for(const q of L.rescues){q.t+=dt;if(!q.got&&Math.abs(P.x-q.x)<1&&Math.abs(P.y-q.y)<1.5){q.got=true;score+=300;A.sfx('level');A.burst(sx(q.x),sy(q.y-1),'#ffd24a',24,260);A.ring(sx(q.x),sy(q.y-1),'#ffd24a',80);
   A.toastTip(`${ST.rescue.ic||'🙋'} <b>${esc(q.l)}</b>: ${esc(q.why)}`,5200);if(need().ok)A.banner(ST.doneBanner||'ALL DONE!','HEAD TO THE EXIT ▶');ui();}}
 // oracles
 talkTarget=null;for(const o of L.ors){const g=L.gates[o.q];if(g.open>=1||g.opening)continue;if(Math.abs(P.x-o.x)<2.2){talkTarget=o;if(!o.prompted){o.prompted=true;askOracle(o);}}else if(Math.abs(P.x-o.x)>4)o.prompted=false;}
 for(const g of L.gates)if(g.opening&&g.open<1)g.open=Math.min(1,g.open+dt*1.2);
 // defend
 if(L.base)updDefend(dt);
 // attacks vs enemies
 const ax0=P.face>0?P.x:P.x-1.9,ax1=P.face>0?P.x+1.9:P.x;
 const hitE=(e,d)=>{e.hp-=d;e.hit=.12;A.sfx('hit');e.x+=P.face*.25;if(e.hp<=0&&!e.dead){e.dead=true;kills++;score+=60;A.sfx('kill');fx.push({x:e.x,y:e.y-(e.kind==='flyer'?0:.8),t:0});
  const F=FOE(e.id);if(F.tip&&Math.random()<.35)A.toastTip(`💥 <b>${esc(F.n)}</b> defeated. ${esc(F.tip)}`,3400);}};
 for(const e of L.ens){if(e.dead)continue;e.t+=dt;if(e.hit>0)e.hit-=dt;const F=FOE(e.id),sp=(F.sp||1.8);
  if(e.target){const dx=e.target.x-e.x;e.vx=Math.sign(dx);e.x+=e.vx*sp*dt;if(e.kind==='flyer')e.y+=((GY-1.5)-e.y)*dt*.8;
   if(Math.abs(dx)<1){e.dead=true;fx.push({x:e.x,y:e.y-.8,t:0});L.base.hp--;A.sfx('hurt');A.shake(6);A.toastTip(`⚠️ <b>${esc(F.n)}</b> reached the ${esc(ST.defend.n)}! ${esc(F.tip||'')}`,2600);if(L.base.hp<=0){finish(false,ST.defend.fail);return;}continue;}}
  else if(e.kind==='walker'){e.x+=e.vx*sp*dt;if(e.x<e.x0||e.x>e.x1)e.vx*=-1;e.x=clamp(e.x,e.x0,e.x1);}
  else if(e.kind==='jumper'){e.vy+=40*dt;e.y+=e.vy*dt;if(e.y>=e.ay){e.y=e.ay;e.vy=0;e.on=true;}e.cd-=dt;if(e.on&&e.cd<=0&&Math.abs(P.x-e.x)<9){e.cd=r2(1.1,1.8);e.vy=-14;e.on=false;e.vx=Math.sign(P.x-e.x);}
   if(!e.on){e.x+=e.vx*3.2*dt;e.x=clamp(e.x,e.x0-2,e.x1+2);}}
  else if(e.kind==='flyer'){const d=Math.abs(P.x-e.x);if(d<6&&Math.abs(P.y-e.ay)<8){e.x+=Math.sign(P.x-e.x)*sp*1.4*dt;e.y+=((P.y-1.2)-e.y)*dt*1.2;e.vx=Math.sign(P.x-e.x);}else{e.x+=Math.cos(e.t)*1.6*dt;e.y=e.ay+Math.sin(e.t*2)*.8;e.vx=Math.cos(e.t)>0?1:-1;}}
  else if(e.kind==='shooter'){e.vx=Math.sign(P.x-e.x)||1;e.cd-=dt;if(e.cd<=0&&Math.abs(P.x-e.x)<10){e.cd=2.6;const dx=P.x-e.x,dy=(P.y-1)-(e.y-1.2),l=Math.hypot(dx,dy)||1;eshots.push({x:e.x,y:e.y-1.2,vx:dx/l*5,vy:dy/l*5,t:4,txt:F.shot||'✖'});A.sfx('shoot');}}
  const ey=e.kind==='flyer'?e.y:e.y-.8;
  if(P.atk>0&&e.x>ax0-.4&&e.x<ax1+.4&&Math.abs(ey-(P.y-1))<1.6)hitE(e,1+A.up('pow'));
  for(const s of shots)if(s.t>0&&Math.abs(s.x-e.x)<.8&&Math.abs(s.y-ey)<(F.h||2)*.5){if(!s.wave)s.t=0;hitE(e,(s.wave?1:1)+A.up('pow')*.5);}
  if(!e.dead){const dx=Math.abs(P.x-e.x),dy=(P.y-.9)-ey;if(dx<.8&&Math.abs(dy)<1.2){if(P.vy>2&&dy<-.3){hitE(e,2);P.vy=-12;}else hurt(`${esc(F.n)}! ${esc(F.hurt||'Shoot it or jump on it.')}`);}}}
 L.ens=L.ens.filter(e=>!e.dead||e.kind!=='x');
 for(const s of shots){s.x+=s.vx*dt;s.t-=dt;}shots=shots.filter(s=>s.t>0&&!solidAt(s.x,s.y));
 for(const b of eshots){b.x+=b.vx*dt;b.y+=b.vy*dt;b.t-=dt;if(Math.abs(b.x-P.x)<.6&&Math.abs(b.y-(P.y-1))<.9){b.t=0;hurt('Hit by "'+esc(b.txt)+'"! Jump over them or shoot them.');}
  for(const s of shots)if(Math.abs(s.x-b.x)<.6&&Math.abs(s.y-b.y)<.6){s.t=0;b.t=0;A.burst(sx(b.x),sy(b.y),'#fff',6,120);}}
 eshots=eshots.filter(b=>b.t>0);for(const f of fx)f.t+=dt;fx=fx.filter(f=>f.t<.6);
 // boss
 if(L.arena&&!boss&&P.x>L.arena.x0+3){const B=WD.boss;boss={x:L.arena.x0+14,y:GY-(B.float?4:0),hp:B.hp,max:B.hp,st:'enter',t:0,cd:2,asked:false,hit:0,locked:0,face:-1};A.banner(B.n,'BOSS BATTLE');A.shake(16);A.sfx('boom');A.musicIntensity&&A.musicIntensity(1.3);
  L.S.push({x:L.arena.x0-.5,y:GY-7,w:.5,h:11,k:'ground',wall:true});if(B.talk)dialog(B.talk,'BOSS · '+B.n,'FIGHT! ⚔️');}
 if(boss&&boss.hp>0)updBoss(dt,ax0,ax1);
 const nd=need();
 if(Math.abs(P.x-L.exitX)<1.2&&P.on){if(nd.ok){win();return;}else if(!P.exitNag||tt-P.exitNag>3){P.exitNag=tt;A.toastTip('🔒 '+nd.msg,2600);A.sfx('bad');}}
 camX+=((P.x-A.W/T*.4)-camX)*Math.min(1,dt*6);camX=clamp(camX,0,Math.max(0,L.len-A.W/T));camY=GY+(document.documentElement.classList.contains('touch')?3.9:2.6)-A.H/T;
 if(Math.floor(tt*4)!==Math.floor((tt-dt)*4))ui();
 const t=$('talk');if(talkTarget){t.style.display='block';t.style.left=sx(talkTarget.x)+'px';t.style.top=sy(GY-4.8)+'px';}else t.style.display='none';}
const r2=(a,b)=>a+Math.random()*(b-a);
function updDefend(dt){const b=L.base,D=ST.defend;
 if(!b.on&&!b.done&&P.x>b.x-7){b.on=true;b.t=0;A.banner(D.start||'DEFEND!',(D.n||'').toUpperCase());A.sfx('boom');A.toastTip('🛡️ '+esc(D.how),5200);
  L.S.push({x:b.x-15.5,y:GY-7,w:.5,h:11,k:'ground',wall:true});L.S.push({x:b.x+14.5,y:GY-7,w:.5,h:11,k:'ground',wall:true});}
 if(!b.on||b.done)return;b.t+=dt;b.prog=Math.min(1,b.t/(D.time||30));b.spawn-=dt;
 if(b.spawn<=0){b.spawn=Math.max(.8,1.7-b.prog*.8);const side=Math.random()<.5?-1:1,list=ST.foes.filter(f=>FOE(f).kind!=='shooter'),id=pick(list),F=FOE(id);
  const fy=F.kind==='flyer'?GY-4.5:GY;L.ens.push({id,kind:F.kind==='jumper'?'walker':F.kind,x:b.x+side*14,y:fy,ay:fy,x0:0,x1:0,vx:-side,vy:0,hp:F.hp||2,cd:2,t:0,dead:false,on:true,target:b});}
 if(D.heal&&Math.random()<dt*.12&&!L.items.some(q=>q.heal&&!q.got)){L.items.push({x:b.x+r2(-10,10),y:GY-r2(1.2,3.5),got:false,ph:0,e:D.heal[0],l:D.heal[1],why:D.heal[2],good:true,heal:true});}
 for(const q of L.items)if(q.heal&&q.got&&!q.used){q.used=true;b.hp=Math.min(b.max,b.hp+2);A.ftext(sx(b.x),sy(GY-4),'+2 '+D.n,'#7dffb2',16);}
 if(b.prog>=1){b.done=true;b.on=false;for(const e of L.ens)if(e.target&&!e.dead){e.dead=true;fx.push({x:e.x,y:e.y-.8,t:0});}L.S=L.S.filter(s=>!s.wall);score+=800;A.sfx('win');A.banner(D.done||'COMPLETE!','HEAD TO THE EXIT ▶');A.toastTip('✅ '+esc(D.doneTip||''),5600);A.burst(sx(b.x),sy(GY-2),'#7dffb2',60,400,8);}}
function updBoss(dt,ax0,ax1){const b=boss,B=WD.boss;b.t+=dt;if(b.hit>0)b.hit-=dt;if(b.locked>0)b.locked-=dt;const by=B.float?GY-4:GY;b.face=Math.sign(P.x-b.x)||-1;
 if(b.st==='enter'){if(b.t>1.2){b.st='move';b.t=0;}}
 else if(b.st==='move'){b.x+=Math.sign(P.x-b.x)*(B.sp||1.6)*dt;if(B.float)b.y=by+Math.sin(b.t*2)*.8;b.cd-=dt;if(b.cd<=0){b.st=pick(['volley','slam','summon','volley']);b.t=0;}}
 else if(b.st==='volley'){if(b.t>.4&&!b.v1){b.v1=1;const oy=b.y-(B.float?0:B.h*.55);for(let i=-1;i<=1;i++){const dx=P.x-b.x,dy=(P.y-1)-oy,a=Math.atan2(dy,dx)+i*.25;eshots.push({x:b.x,y:oy,vx:Math.cos(a)*6.5,vy:Math.sin(a)*6.5,t:4,txt:pick(B.shots)});}A.sfx('shoot');}
  if(b.t>1.2){b.st='move';b.cd=r2(1.2,2);b.v1=0;}}
 else if(b.st==='slam'){if(b.t<.6){b.y+=((by-3)-b.y)*dt*4;b.x+=(P.x-b.x)*dt*1.6;}else if(b.t<.9){b.y+=(by-b.y)*dt*12;}else if(!b.s1){b.s1=1;b.y=by;A.shake(18);A.sfx('boom');if(P.on&&Math.abs(P.x-b.x)<5)hurt('Shockwave! Jump when the boss slams down.');A.ring(sx(b.x),sy(GY),B.c||'#ff3b5c',220);}
  if(b.t>1.6){b.st='move';b.cd=r2(1.2,2);b.s1=0;}}
 else if(b.st==='summon'){if(b.t>.5&&!b.m1){b.m1=1;const fl=ST.foes.filter(f=>FOE(f).kind==='flyer');for(let i=0;i<2;i++){const id=fl.length?pick(fl):pick(ST.foes),F=FOE(id);L.ens.push({id,kind:F.kind==='flyer'?'flyer':'walker',x:b.x+(i?2:-2),y:GY-5,ay:F.kind==='flyer'?GY-5:GY,x0:b.x-6,x1:b.x+6,vx:1,vy:0,hp:1,cd:1,t:i*3,dead:false,on:true});}A.sfx('power');}if(b.t>1.1){b.st='move';b.cd=r2(1,1.8);b.m1=0;}}
 b.x=clamp(b.x,L.arena.x0+2,L.arena.x1-2);
 if(!b.asked&&b.hp<=b.max/2){b.asked=true;bossQuestion();}
 const R=B.r||1.7,cy=b.y-(B.float?0:B.h*.45);
 if(P.atk>0&&b.x>ax0-R&&b.x<ax1+R&&Math.abs(cy-(P.y-1))<R+.8&&b.hit<=0){b.hp-=(1+A.up('pow'))*(b.locked>0?0:1);b.hit=.25;A.sfx(b.locked>0?'bad':'hit');A.shake(4);if(b.locked>0)A.ftext(sx(b.x),sy(cy-2),'SHIELDED','#ffd24a',16);}
 for(const s of shots)if(s.t>0&&Math.abs(s.x-b.x)<R&&Math.abs(s.y-cy)<R+.4){s.t=0;if(b.locked>0){A.ftext(sx(b.x),sy(cy-2),'SHIELDED','#ffd24a',14);continue;}b.hp-=s.wave?1:.5+A.up('pow')*.25;b.hit=.12;A.sfx('hit');}
 if(Math.abs(P.x-b.x)<1.3&&Math.abs((P.y-1)-cy)<R)hurt(B.n+' hits hard! Keep your distance.');
 if(b.hp<=0){b.hp=0;score+=1500;kills++;A.shake(28);A.hitstop(220);A.sfx('boom');A.banner(B.n+' DEFEATED','VICTORY');A.burst(sx(b.x),sy(cy),B.c||'#fff',70,420);for(let k=0;k<5;k++)fx.push({x:b.x+r2(-1.5,1.5),y:cy+r2(-1.5,1.5),t:-k*.1});
  L.S=L.S.filter(s=>!s.wall);for(const e of L.ens)e.dead=true;eshots=[];A.toastTip('🚪 The exit is open. Walk to it to finish the adventure!',4000);ui();}}
function hurt(why,fell,silentHtml){if(P.inv>0||over)return;lives--;P.inv=1.2;A.sfx('hurt');A.shake(10);A.hitstop(70);P.vx=-P.face*6;P.vy=-9;firstTry=false;
 if(why)A.toastTip((silentHtml?'❌ ':'💥 ')+why,silentHtml?4800:2600);
 if(fell||lives<=0){P.x=P.cp.x;P.y=P.cp.y;P.vx=0;P.vy=0;}
 ui();if(lives<=0)finish(false);}
function shuffle(a){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function ask(q,title,onRight,onWrong){A.setPaused(true);const opts=shuffle(q[1]),O=WD.cast[WD.oracle.who]||{pt:'oracle'};
 const s=A.screen(`<div class="k">${title}</div><div class="oracle"><img src="${PT(O.pt)}" alt=""><p>${esc(q[0])}</p></div><div class="qbox">${opts.map((o,i)=>`<button class="o" data-i="${i}">${esc(o)}</button>`).join('')}</div>`);
 s.querySelectorAll('.o').forEach(b=>b.onclick=()=>{const ok=opts[+b.dataset.i]===q[1][0];
  if(ok){A.sfx('level');A.screen(`<div class="k">${title}</div><div class="logo" style="font-size:30px">CORRECT!</div><div class="story">✅ ${esc(q[2])}</div><button class="big" id="qOk">CONTINUE ▶</button>`);$('qOk').onclick=()=>{A.closeScreen();A.setPaused(false);onRight();};}
  else{A.sfx('bad');firstTry=false;A.screen(`<div class="k">${title}</div><div class="logo" style="font-size:28px;background:linear-gradient(180deg,#fff,#ff6b7a);-webkit-background-clip:text;background-clip:text">NOT QUITE</div><div class="story">💡 ${esc(q[2])}</div><button class="big" id="qAg">TRY AGAIN</button>`);$('qAg').onclick=()=>{if(onWrong)onWrong();ask(q,title,onRight,onWrong);};}});}
function askOracle(o){const q=ST.qs[o.q];ask(q,`${WD.oracle.ic||'🗿'} ${esc(WD.oracle.n)} · GATE ${o.q+1} OF 2`,()=>{const g=L.gates[o.q];g.opening=true;o.done=true;P.cp={x:o.x,y:GY};lives=Math.min(maxLives,lives+1);score+=300;A.banner('GATE OPENING','CHECKPOINT SAVED');ui();});}
function bossQuestion(){const q=ST.qs[2];if(!q)return;ask(q,'⚡ '+esc(WD.boss.n)+' ASKS A TRICK QUESTION',()=>{boss.hp-=boss.max*.22;boss.locked=0;A.banner('CRITICAL HIT!','YOU SAW THROUGH THE TRICK');A.shake(14);},()=>{boss.hp=Math.min(boss.max,boss.hp+2);boss.locked=2;});}
function win(){if(over)return;over=true;$('talk').style.display='none';const sc=L.scr.filter(s=>s.got).length;score+=lives*100;
 const stars=1+(sc>=4?1:0)+(firstTry?1:0);const done=()=>A.end({win:true,score,coins:Math.round(50+si*15+score/40),stars,stats:[[WD.scrollName||'Scrolls',sc+'/4'],['Defeated',kills],['Hearts',lives+'/'+maxLives]]});
 if(ST.outro)dialog(ST.outro,'STAGE '+(si+1)+' COMPLETE','CONTINUE ▶',done);else done();}
function finish(w,why){if(over)return;over=true;$('talk').style.display='none';
 A.end({win:false,score,coins:Math.round(score/60),title:WD.failTitle||'NOT THIS TIME',why:why||WD.failWhy||'Every hero falls sometimes. Upgrade in the shop and try again!',stats:[[WD.scrollName||'Scrolls',L.scr.filter(s=>s.got).length+'/4'],['Defeated',kills],['Stage',si+1+'/6']]});}
/* ---------------- drawing ---------------- */
function spr(g,k,fr,cx,fy,hu,flip,o){const i=img(k);if(!i.complete||!i.naturalWidth)return false;const m=MT[k]||[1,i.naturalWidth,i.naturalHeight];const n=m[0],fw=m[1],fh=m[2],f=((Math.floor(fr)%n)+n)%n,s=hu*T/fh,w=fw*s,h=fh*s;
 g.save();g.translate(cx,fy);if(o&&o.rot)g.rotate(o.rot);if(flip)g.scale(-1,1);if(o&&o.sq)g.scale(1/o.sq,o.sq);if(o&&o.alpha!=null)g.globalAlpha=o.alpha;if(o&&o.flash)g.filter='brightness(2.6)';
 g.drawImage(i,f*fw,0,fw,fh,-w/2,-h,w,h);g.restore();return true;}
function layer(g,L0){const i=img(L0.k);if(!i.complete||!i.naturalWidth)return;const W=A.W,H=A.H,gy=sy(GY);let s,y,h;
 if(L0.fit==='b'){s=(L0.sc||.5)*H/i.naturalHeight;h=i.naturalHeight*s;y=gy+(L0.yo||0)*T-h;}else{s=H/i.naturalHeight;h=H;y=0;}
 const w=i.naturalWidth*s;let ox=-((camX*T*L0.f)%w);if(ox>0)ox-=w;if(L0.alpha!=null)g.globalAlpha=L0.alpha;for(let x=ox;x<W;x+=w-1)g.drawImage(i,x,y,w,h);g.globalAlpha=1;}
function drawGround(g,s){const x=sx(s.x),w=s.w*T,y=sy(s.y),G=ST.ground||WD.ground,H=A.H;
 if(s.wall){g.fillStyle='rgba(255,40,80,.25)';g.fillRect(x,y,w,s.h*T);g.fillStyle='rgba(255,40,80,.7)';g.fillRect(x,y,2,s.h*T);return;}
 if(s.k==='ground'||s.k==='block'){const gr=g.createLinearGradient(0,y,0,y+3*T);gr.addColorStop(0,G.body[0]);gr.addColorStop(1,G.body[1]);g.fillStyle=gr;g.fillRect(x,y,w,(s.k==='block'?s.h*T:H-y));
  if(G.tile){const ti=img(G.tile[0]);if(ti.complete&&ti.naturalWidth){const [k,tx,ty,tw,th]=G.tile,dh=(G.tileH||2)*T,dw=tw/th*dh;g.save();g.beginPath();g.rect(x,y-.4*T,w,dh+.4*T);g.clip();for(let q=x;q<x+w;q+=dw-1)g.drawImage(ti,tx,ty,tw,th,q,y-(G.tileOff||.3)*T,dw,dh);g.restore();}}
  else{g.fillStyle=G.top;g.fillRect(x,y-.15*T,w,.42*T);g.fillStyle=G.edge||'rgba(255,255,255,.15)';g.fillRect(x,y-.15*T,w,.08*T);
   if(G.style==='grass'){g.fillStyle=G.top;for(let q=0;q<s.w;q+=.5){const hh=(.15+((q*7.3+s.x)%1)*.3)*T;g.fillRect(x+q*T,y-.15*T-hh,.12*T,hh);}g.fillStyle='rgba(0,0,0,.18)';for(let q=.7;q<s.w;q+=1.9)g.fillRect(x+q*T,y+(.8+(q*3.1%1))*T,.35*T,.22*T);}
   else if(G.style==='asphalt'){g.fillStyle='rgba(255,210,80,.55)';for(let q=.5;q<s.w-1;q+=3)g.fillRect(x+q*T,y+1.1*T,1.2*T,.12*T);g.fillStyle='rgba(255,255,255,.05)';for(let q=0;q<s.w;q+=2)g.fillRect(x+q*T,y+.27*T,.06*T,.5*T);}
   else if(G.style==='metal'){g.strokeStyle='rgba(255,255,255,.07)';g.lineWidth=1;for(let q=0;q<s.w;q+=2){g.strokeRect(x+q*T,y+.3*T,2*T,1.4*T);}g.save();g.shadowColor=WD.acc;g.shadowBlur=12;g.fillStyle=WD.acc;g.fillRect(x,y-.15*T,w,.07*T);g.restore();}}
  if(s.k==='block'){g.strokeStyle='rgba(0,0,0,.35)';g.lineWidth=2;g.strokeRect(x+1,y+1,w-2,s.h*T-2);}}
 else{const P2=G.plat||{};if(P2.tile){const ti=img(P2.tile[0]);if(ti.complete&&ti.naturalWidth){const [k,tx,ty,tw,th]=P2.tile,dh=(P2.h||1)*T,dw=tw/th*dh;g.save();g.beginPath();g.rect(x,y-.3*T,w,dh+.3*T);g.clip();for(let q=x;q<x+w;q+=dw-1)g.drawImage(ti,tx,ty,tw,th,q,y-(P2.off||.2)*T,dw,dh);g.restore();return;}}
  g.fillStyle=P2.col||G.top;g.beginPath();g.roundRect(x,y-.1*T,w,.5*T,.12*T);g.fill();g.fillStyle=P2.under||'rgba(0,0,0,.35)';g.fillRect(x+.15*T,y+.4*T,w-.3*T,.18*T);
  if(P2.post){g.fillStyle=P2.under||'#000';g.fillRect(x+.3*T,y+.4*T,.18*T,.9*T);g.fillRect(x+w-.48*T,y+.4*T,.18*T,.9*T);}}}
function drawDecor(g,d){const x=sx(d.x),y=sy(d.y),D=WD.decorDef[d.t];if(!D||x<-8*T||x>A.W+8*T)return;
 if(D.k){const i=img(D.k);if(!i.complete||!i.naturalWidth)return;const [tx,ty,tw,th]=D.r||[0,0,i.naturalWidth,i.naturalHeight],h=D.h*T*d.s,w=tw/th*h;g.globalAlpha=D.a||1;g.drawImage(i,tx,ty,tw,th,x-w/2,y-h+(D.yo||0)*T,w,h);g.globalAlpha=1;return;}
 if(D.draw)D.draw(g,x,y,T,tt,d);}
function bubble(g,x,y,e,l,col,sc,spk){sc=sc||1;const r=.55*T*sc;g.save();g.shadowColor=col;g.shadowBlur=14;g.fillStyle='rgba(255,255,255,.92)';g.beginPath();g.arc(x,y,r,0,7);g.fill();g.restore();
 g.strokeStyle=col;g.lineWidth=2;g.beginPath();g.arc(x,y,r,0,7);g.stroke();
 if(spk){const i=img(spk[0]);if(i.complete){const [tx,ty,tw,th]=spk.slice(1);const h=r*1.6,w=tw/th*h;g.imageSmoothingEnabled=false;g.drawImage(i,tx,ty,tw,th,x-w/2,y-h/2,w,h);}}
 else{g.font=`${r*1.15}px serif`;g.textAlign='center';g.textBaseline='middle';g.fillStyle='#000';g.fillText(e,x,y+r*.08);}
 if(l){g.font=`700 ${Math.max(11,T*.42)}px Rajdhani,sans-serif`;const tw=g.measureText(l).width;g.fillStyle='rgba(5,9,24,.88)';g.beginPath();g.roundRect(x-tw/2-6,y+r+3,tw+12,T*.55,6);g.fill();g.fillStyle='#fff';g.textBaseline='middle';g.fillText(l,x,y+r+3+T*.28);}}
function drawFoe(g,e){const F=FOE(e.id),x=sx(e.x),y=sy(e.y);if(x<-4*T||x>A.W+4*T)return;
 const flip=(F.face||1)*(e.vx||1)<0,fr=e.t*(F.fps||8),o={flash:e.hit>0};
 if(F.shamble){o.rot=Math.sin(e.t*3.2)*.07;o.sq=1+Math.sin(e.t*6.4)*.03;}
 const fy=e.kind==='flyer'?y+(F.h||2)*T*.5:y+(F.yo||0)*T;
 if(!spr(g,F.img,fr,x,fy,F.h||2,flip,o)){g.font=T*1.4+'px serif';g.textAlign='center';g.fillText(F.e||'👾',x,fy-.6*T);}
 if(e.target){g.fillStyle='#ff3b5c';g.font=`900 ${T*.35}px Orbitron`;g.textAlign='center';g.fillText('!',x,fy-(F.h||2)*T-4);}}
function drawPlayer(g){const x=sx(P.x),y=sy(P.y);if(P.inv>0&&Math.floor(P.inv*14)%2)return;const H=WD.hero;
 if(H.kind==='drawHero'){A.drawHero(x,y,T/40*1.15,P.t,{run:Math.abs(P.vx)>.5&&P.on,flip:P.face<0,aim:P.atk>0});
  if(P.atk>0){g.save();g.strokeStyle=WD.acc;g.shadowColor=WD.acc;g.shadowBlur=18;g.lineWidth=T*.18;g.beginPath();g.arc(x+P.face*.6*T,y-1.1*T,1.3*T,P.face>0?-1.2:Math.PI-.2+0,P.face>0?.3:Math.PI+1.2);g.stroke();g.restore();}return;}
 let a='idle',fps=8;if(!P.on){a=P.vy<0||!H.anim.fall?'jump':'fall';}else if(Math.abs(P.vx)>.6)a='run';if(P.shoot>0&&P.on&&Math.abs(P.vx)<.6&&H.anim.shoot)a='shoot';
 const A2=H.anim[a]||H.anim.idle,frame=a==='jump'||a==='fall'?(P.vy<0?0:(MT[A2[0]]||[1])[0]-1):P.t*(A2[1]||10);
 spr(g,A2[0],frame,x+(H.xo||0)*T*P.face,y+(H.yo||0)*T,H.h,P.face<0!==(H.face===-1),{});
 if(P.shoot>0){g.save();g.globalAlpha=P.shoot*5;g.fillStyle='#fff6a0';g.beginPath();g.arc(x+P.face*(H.gunX||.9)*T*1.15,sy(P.y-(H.gunY||1)),T*.22,0,7);g.fill();g.restore();}}
function drawBoss(g){const b=boss,B=WD.boss,x=sx(b.x),y=sy(b.y);const k=b.st==='enter'?Math.min(1,b.t/1.2):1;
 g.save();g.globalAlpha=k;if(b.locked>0){g.save();g.strokeStyle='#ffd24a';g.shadowColor='#ffd24a';g.shadowBlur=20;g.lineWidth=4;g.beginPath();g.arc(x,y-(B.float?0:B.h*.45*T),B.h*.6*T,0,7);g.stroke();g.restore();}
 const o={flash:b.hit>0};if(B.shamble){o.rot=Math.sin(b.t*2)*.05;o.sq=1+Math.sin(b.t*4)*.03;}
 spr(g,B.img,b.t*(B.fps||6),x,y+(B.float?B.h*T*.5:0),B.h,(B.face||1)*b.face<0,o);g.restore();
 // HP bar
 const bw=Math.min(A.W*.6,520),bx=A.W/2-bw/2,byy=78;g.fillStyle='rgba(0,0,0,.6)';g.fillRect(bx-2,byy-2,bw+4,16);g.fillStyle=B.c||'#ff3b5c';g.fillRect(bx,byy,bw*Math.max(0,b.hp)/b.max,12);
 g.font=`900 12px Orbitron`;g.fillStyle='#fff';g.textAlign='center';g.fillText(B.n,A.W/2,byy-8);}
function draw(g){const W=A.W,H=A.H;g.imageSmoothingEnabled=false;
 const bgName=(ST||WD.stages[0]).bg,BG=WD.bgs[bgName];if(window.GH3Don&&GH3Don()){g.clearRect(0,0,W,H);}else{g.fillStyle=WD.sky||'#0b1430';g.fillRect(0,0,W,H);
 for(const l of BG)layer(g,l);
 if(WD.tint){g.fillStyle=(ST&&ST.tint)||WD.tint;g.fillRect(0,0,W,H);}}
 if(!L)return;
 for(const d of L.dec)drawDecor(g,d);
 // exit
 const nd=need(),ex=sx(L.exitX),ey=sy(GY);
 if(WD.drawExit)WD.drawExit(g,ex,ey,T,tt,nd.ok);
 else{g.fillStyle='rgba(0,0,0,.5)';g.fillRect(ex-1.4*T,ey-4*T,2.8*T,4*T);}
 const gr=g.createRadialGradient(ex,ey-2*T,4,ex,ey-2*T,2.4*T);gr.addColorStop(0,nd.ok?'rgba(255,255,255,.95)':'rgba(255,80,100,.5)');gr.addColorStop(.4,nd.ok?A.shade(WD.acc,40)+'cc':'rgba(120,20,40,.5)');gr.addColorStop(1,'rgba(0,0,0,0)');
 g.fillStyle=gr;g.beginPath();g.ellipse(ex,ey-1.9*T,1.15*T*(1+.06*Math.sin(tt*5)),1.85*T,0,0,7);g.fill();
 g.fillStyle='#fff';g.font=`900 ${Math.max(11,T*.5)}px Orbitron`;g.textAlign='center';g.textBaseline='alphabetic';g.fillText(nd.ok?'EXIT':'🔒 LOCKED',ex,ey-4.4*T);
 for(const s of L.S){const x=sx(s.x);if(x>W+T||x+s.w*T<-T)continue;drawGround(g,s);}
 for(const sp of L.spikes){const x=sx(sp.x);if(WD.drawSpike){WD.drawSpike(g,x,sy(GY),sp.w*T,T,tt);continue;}for(let i=0;i<sp.w;i+=.8){g.fillStyle='#c8d0dc';g.beginPath();g.moveTo(x+i*T,sy(GY)+.05*T);g.lineTo(x+(i+.4)*T,sy(GY)-.9*T);g.lineTo(x+(i+.8)*T,sy(GY)+.05*T);g.fill();}}
 // gates
 for(const gt of L.gates){if(gt.open>=1)continue;const x=sx(gt.x),hh=5*(1-gt.open);g.save();g.beginPath();g.rect(x-1.2*T,sy(GY-5),2.4*T,5*T);g.clip();
  if(WD.drawGate)WD.drawGate(g,x,sy(GY-hh),T,tt,gt);else{g.fillStyle=WD.gateCol||'#556';for(let i=-1;i<=1;i++)g.fillRect(x+i*.4*T-.08*T,sy(GY-hh),.16*T,5*T);g.fillRect(x-.8*T,sy(GY-hh)+.3*T,1.6*T,.18*T);g.fillRect(x-.8*T,sy(GY-hh)+2.5*T,1.6*T,.18*T);}
  g.restore();g.fillStyle=`rgba(${gt.opening?'43,229,143':'255,59,92'},.22)`;g.fillRect(x-.5*T,sy(GY-hh),T,hh*T);if(!gt.opening){g.font=`${T*.9}px serif`;g.textAlign='center';g.fillText('🔒',x,sy(GY-5.6));}}
 // oracles
 for(const o of L.ors){const x=sx(o.x),y=sy(GY),O=WD.oracle;if(O.img)spr(g,O.img,tt*(O.fps||4),x,y,O.h||2.4,O.flip,{});else if(O.draw)O.draw(g,x,y,T,tt);
  if(!o.done){g.fillStyle='rgba(255,210,74,.9)';g.font=`${T*.8}px serif`;g.textAlign='center';g.fillText('❔',x,y-(O.h||2.4)*T-6+Math.sin(tt*4)*4);}}
 // scrolls
 for(const s of L.scr){if(s.got)continue;const x=sx(s.x),y=sy(s.y)+Math.sin(tt*3+s.i)*.15*T;g.save();g.shadowColor='#ffd24a';g.shadowBlur=20;g.font=`${T*1.05}px serif`;g.textAlign='center';g.textBaseline='middle';g.fillText(WD.scrollIc||'📜',x,y);g.restore();}
 // items
 for(const it of L.items){if(it.got)continue;const x=sx(it.x),y=sy(it.y)+Math.sin(tt*2.5+it.ph)*.12*T;if(x<-3*T||x>W+3*T)continue;bubble(g,x,y,it.e,it.l,it.key?'#ffd24a':WD.itemCol||'#9ad7ff',it.key?1.25:1,it.sp);
  if(it.key){g.save();g.globalAlpha=.4+.3*Math.sin(tt*5);g.strokeStyle='#ffd24a';g.lineWidth=3;g.beginPath();g.arc(x,y,T*(.9+.1*Math.sin(tt*5)),0,7);g.stroke();g.restore();}}
 // rescues
 for(const q of L.rescues){if(q.got)continue;const x=sx(q.x),y=sy(q.y),R0=ST.rescue;
  if(R0.img)spr(g,R0.img,q.t*(R0.fps||6),x,y,R0.h||2,R0.flip,{});else if(R0.draw)R0.draw(g,x,y,T,q.t,q);else{g.font=T*1.5+'px serif';g.textAlign='center';g.fillText(q.e||'🙋',x,y-.3*T);}
  g.font=`900 ${Math.max(10,T*.36)}px Orbitron`;g.fillStyle='#ffd24a';g.textAlign='center';g.fillText(R0.call||'HELP!',x,y-(R0.h||2)*T-10+Math.sin(q.t*5)*3);
  g.font=`700 ${Math.max(11,T*.4)}px Rajdhani`;g.fillStyle='#fff';g.fillText(q.l,x,y+.6*T);}
 // defend base
 if(L.base){const b=L.base,D=ST.defend,x=sx(b.x),y=sy(GY);if(D.img)spr(g,D.img,tt*(D.fps||6),x,y,D.h||3,false,{});else if(D.draw)D.draw(g,x,y,T,tt,b);
  const bw=4*T;g.fillStyle='rgba(0,0,0,.6)';g.fillRect(x-bw/2,y-(D.h||3)*T-28,bw,8);g.fillStyle='#ff3b5c';g.fillRect(x-bw/2,y-(D.h||3)*T-28,bw*b.hp/b.max,8);
  g.fillStyle='rgba(0,0,0,.6)';g.fillRect(x-bw/2,y-(D.h||3)*T-16,bw,8);g.fillStyle='#2be58f';g.fillRect(x-bw/2,y-(D.h||3)*T-16,bw*b.prog,8);
  g.font=`900 ${Math.max(10,T*.34)}px Orbitron`;g.fillStyle='#fff';g.textAlign='center';g.fillText((D.label||'PROGRESS')+' '+Math.floor(b.prog*100)+'%',x,y-(D.h||3)*T-34);}
 for(const e of L.ens)if(!e.dead)drawFoe(g,e);
 if(boss&&boss.hp>0)drawBoss(g);
 drawPlayer(g);
 // shots
 g.save();g.shadowColor=WD.acc;g.shadowBlur=12;for(const s of shots){if(s.wave){g.strokeStyle=WD.acc;g.lineWidth=T*.2;g.beginPath();g.arc(sx(s.x),sy(s.y),.8*T,s.vx>0?-1:Math.PI-1,s.vx>0?1:Math.PI+1);g.stroke();}else{g.fillStyle=WD.bullet||'#ffe27a';g.fillRect(sx(s.x)-.3*T,sy(s.y)-.07*T,.6*T,.14*T);}}g.restore();
 for(const b of eshots){const x=sx(b.x),y=sy(b.y);g.fillStyle='rgba(255,59,92,.9)';g.font=`900 ${Math.max(11,T*.42)}px Orbitron`;const tw=g.measureText(b.txt).width;g.beginPath();g.roundRect(x-tw/2-6,y-T*.35,tw+12,T*.7,T*.35);g.fill();g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';g.fillText(b.txt,x,y+1);}
 for(const f of fx){if(f.t<0)continue;spr(g,'common/boom',f.t*10,sx(f.x),sy(f.y)+T,2,false,{});}}
/* ---------------- run ---------------- */
const STAGES=WD.stages.map((s,i)=>Object.assign({head:'STAGE '+(i+1)+' OF 6',good:i<5},s));
A.init({bg3d:true,id:WD.id,title:WD.title,tag:WD.tag,track:WD.track,acc:WD.acc,music:WD.music||'epic',stages:STAGES,ownBg:true,noEndless:true,unit:'STAGE',
 shop:[{id:'hp',n:'Extra Heart',ic:'❤️',d:'+1 max heart per level',cost:[120,280,500]},{id:'pow',n:'Power Shot',ic:'💥',d:'+damage per level',cost:[150,320]},{id:'rate',n:'Rapid Fire',ic:'⚡',d:'Shoot faster',cost:[140,300]},{id:'dj',n:'Double Jump',ic:'🦘',d:'Jump again in mid-air',cost:[250]}],
 facts:WD.stages.flatMap(s=>s.scrolls),how:WD.how,chapterFor:i=>i===5?WD.chapter:null,start:i=>start(i)});
A.loop(update,draw);
window.__story={get L(){return L},get P(){return P},get boss(){return boss},need};
})();
