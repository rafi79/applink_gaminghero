/* MiniKit: shared helpers for the GamingHero mini-games (one new game type per stage).
   Every mini-game has the same rules for players: good things help you, bad things cost a heart,
   and every mistake shows a short "why" so you learn while you play. */
(function(){
const A=AR,{rnd,ri,pick,clamp,esc}=A;
const TC={t1:'#2f8bff',t2:'#14d39a',t3:'#ff8a2b',t4:'#a04dff'};
const MK={TC};
/* ---------- item sprites (emoji + label), cached ---------- */
const cache={};
function sprite(e,l,col){const k=e+'|'+l+'|'+(col||'');if(cache[k])return cache[k];
 const c=document.createElement('canvas'),x=c.getContext('2d'),f='700 26px Rajdhani,Inter,sans-serif';x.font=f;
 const tw=l?Math.min(300,x.measureText(l).width):0,w=Math.max(84,tw+28),h=l?118:84;c.width=w;c.height=h;
 x.font=f;const cx=w/2;
 if(window.GH3D&&GH3D.ok){try{const tk=GH3D.token(e,col||'#7fb6ff');x.save();x.shadowColor='rgba(0,0,0,.45)';x.shadowBlur=10;x.shadowOffsetY=4;x.drawImage(tk,cx-42,-2,84,84);x.restore();}catch(er){}}
 else{
 // glow disc
 const gr=x.createRadialGradient(cx,40,6,cx,40,40);gr.addColorStop(0,'rgba(255,255,255,.95)');gr.addColorStop(.7,'rgba(220,230,255,.85)');gr.addColorStop(1,'rgba(150,170,220,.0)');
 x.fillStyle=gr;x.beginPath();x.arc(cx,40,38,0,7);x.fill();
 x.strokeStyle=col||'rgba(255,255,255,.9)';x.lineWidth=3;x.beginPath();x.arc(cx,40,33,0,7);x.stroke();
 x.font='44px serif';x.textAlign='center';x.textBaseline='middle';x.fillText(e,cx,43);}
 if(l){x.font=f;x.fillStyle='rgba(5,9,24,.88)';x.beginPath();x.roundRect(cx-tw/2-10,80,tw+20,34,10);x.fill();
  x.strokeStyle='rgba(255,255,255,.35)';x.lineWidth=1.5;x.stroke();x.fillStyle='#fff';x.textBaseline='middle';
  let s=l;while(x.measureText(s).width>300&&s.length>3)s=s.slice(0,-2);x.fillText(s===l?s:s+'…',cx,98);}
 c.r=36;cache[k]=c;return c;}
MK.sprite=sprite;MK.slab=(g,x,y,w,h,col,o)=>{if(!(window.GH3D&&GH3D.ok))return false;try{const im=GH3D.slab(col,w/h,Math.min(128,Math.max(48,h*1.6|0)),o||{});g.drawImage(im,x-h*.04,y-h*.04,w+h*.08,h*1.08);return true;}catch(e){return false;}};MK.clearCache=()=>{for(const k in cache)delete cache[k];};
/* draw an item centred on (x,y). s = scale */
MK.drawItem=function(g,x,y,it,s,rot){const c=sprite(it.e,it.l,it.col);s=s||1;g.save();g.translate(x,y);if(rot)g.rotate(rot);g.scale(s*.62,s*.62);g.drawImage(c,-c.width/2,-40);g.restore();};
MK.itemW=it=>sprite(it.e,it.l,it.col).width*.62;
/* turn content rows [emoji,label,why] into items */
MK.items=(rows,good)=>(rows||[]).map(r=>({e:r[0],l:r[1],why:r[2]||'',good}));
/* ---------- run state ---------- */
const S=MK.S={};
MK.reset=function(st,endless,o){o=o||{};Object.assign(S,{st,endless,score:0,combo:0,got:0,bad:0,t:0,
 goal:endless?Infinity:(o.goal||10),hearts:(o.hearts||3)+A.up('life'),maxH:(o.hearts||3)+A.up('life'),limit:endless?0:(o.time||0),over:false,miss:[],diff:1});
 document.documentElement.style.setProperty('--acc',TC[st.tr]||'#2f8bff');
 A.hud(`<div class="pill" id="mkH"></div><div class="pill" id="mkG"></div>${S.limit?'<div class="pill" id="mkT"></div>':''}<div class="pill">SCORE <b id="mkS">0</b></div>`);
 A.banner(endless?'ENDLESS':st.name.toUpperCase(),endless?'HOW LONG CAN YOU LAST?':st.goal);MK.ui();};
MK.ui=function(){const h=A.$('mkH');if(!h)return;h.textContent='❤️'.repeat(Math.max(0,S.hearts))+'🖤'.repeat(Math.max(0,S.maxH-S.hearts));
 A.$('mkG').innerHTML=S.endless?`🎯 <b>${S.got}</b>`:`🎯 <b>${S.got}</b>/${S.goal}`;A.$('mkS').textContent=S.score;
 const t=A.$('mkT');if(t){const r=Math.max(0,Math.ceil(S.limit-S.t));t.innerHTML=`⏱ <b>${r}</b>s`;t.style.color=r<=10?'#ff3b5c':'';}};
MK.good=function(x,y,it,pts){if(S.over)return;S.combo++;S.got++;const p=Math.round((pts||100)*(1+Math.min(S.combo,20)*.1)*(1+A.up('mult')*.1));S.score+=p;
 A.sfx(S.combo%5===0?'level':'coin');A.burst(x,y,'#7dffb2',14,220);A.ring(x,y,'#7dffb2',60);A.ftext(x,y-30,'+'+p,'#7dffb2',20);
 if(S.combo>1&&S.combo%5===0)A.ftext(x,y-60,S.combo+' COMBO!','#ffd24a',24);
 if(it&&it.why&&Math.random()<.35)A.toastTip('✅ <b>'+esc(it.l||'')+'</b>: '+esc(it.why),2600);
 A.track('kills',1);MK.ui();if(S.got>=S.goal)MK.finish(true);};
MK.bad=function(x,y,why,label){if(S.over)return;S.combo=0;S.hearts--;S.bad++;A.sfx('hurt');A.shake(10);A.hitstop(60);A.burst(x,y,'#ff3b5c',18,260);A.ftext(x,y-30,'✖','#ff3b5c',30);
 if(why){A.toastTip('❌ '+(label?'<b>'+esc(label)+'</b>: ':'')+esc(why),4200);if(S.miss.length<3)S.miss.push(why);}
 MK.ui();if(S.hearts<=0)MK.finish(false);};
MK.tick=function(dt){if(S.over)return false;S.t+=dt;S.diff=1+(S.endless?S.t/40:0);
 if(S.limit&&S.t>=S.limit){MK.finish(S.got>=S.goal);return false;}
 if(Math.floor(S.t*4)!==Math.floor((S.t-dt)*4))MK.ui();return true;};
MK.finish=function(win){if(S.over)return;S.over=true;const lost=S.maxH-S.hearts;const stars=win?(lost===0?3:lost===1?2:1):0;
 if(win){A.banner('MISSION CLEAR!','★'.repeat(stars));A.sfx('win');}
 setTimeout(()=>A.end({win,score:S.score,coins:Math.round(S.score/25)+(win?30:5),stars,
  title:S.limit&&S.t>=S.limit&&!win?'TIME UP!':'OUT OF HEARTS',why:S.miss[0]||'',
  stats:[['Score',S.score],[S.endless?'Correct':'Goal',S.endless?S.got:S.got+'/'+S.goal],['Hearts left',Math.max(0,S.hearts)]]}),win?900:500);};
/* ---------- background veil + hero helpers ---------- */
MK.veil=function(g,a){a=a==null?.35:a;if(window.GH3D&&GH3D.ok&&document.querySelector('#bg.is3d'))a*=.45;g.fillStyle=`rgba(3,6,18,${a})`;g.fillRect(0,0,A.W,A.H);};
MK.hero=(x,y,s,t,o)=>A.drawHero(x,y,s,t,o||{});
/* ---------- run a mini game ---------- */
const SHOP=[{id:'life',n:'Extra Heart',ic:'❤️',d:'+1 heart in every mission',cost:[150,350]},
 {id:'slow',n:'Calm Mode',ic:'🐢',d:'Things move 8% slower per level',cost:[100,220,400]},
 {id:'mult',n:'Score Booster',ic:'✖️',d:'+10% score per level',cost:[120,250,450]}];
MK.speed=()=>Math.max(.6,1-A.up('slow')*.08);
MK.run=function(cfg){const ST=cfg.stages;
 ST.forEach(s=>{const b=(window.BRIEF||{})[s.id];if(b&&!s.gain)s.gain=b.benefit;});
 const P=new URLSearchParams(location.search),id=P.get('id');
 if(id){const k=ST.findIndex(s=>s.id===id);if(k>=0&&P.get('stage')!=String(k+1)){P.set('stage',k+1);history.replaceState(null,'','?'+P.toString());location.reload();return;}}
 const G={id:cfg.id,title:cfg.title,tag:cfg.tag,acc:TC[ST[0].tr],music:cfg.music||'drive',stages:ST,shop:cfg.shop||SHOP,
  facts:ST.flatMap(s=>s.learn),how:cfg.how,unit:'MISSION',noNext:true,
  get track(){const s=ST[A.stage]||ST[0];return s.tr;},
  bgFor:i=>ST[i]?ST[i].id:null,chapterFor:i=>ST[i]?ST[i].id:null,
  start:(i,m)=>{const st=i==null?pick(ST):ST[i];if(i==null)A.setBg(st.id);cfg.start(st,i==null);}};
 A.init(G);A.loop(cfg.update,cfg.draw);};
window.MK=MK;
})();
