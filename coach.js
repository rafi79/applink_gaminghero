/* Aria: the GamingHero AI Coach. Animated avatar + chat. Talks to the GamingHero server (/api/coach).
   API keys are NEVER here: they live on the server in server/ai.env. */
(function(){
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const $=id=>document.getElementById(id);
const ACC={get(){try{return JSON.parse(localStorage.getItem('gh_acct')||'null');}catch(e){return null;}},set(v){try{localStorage.setItem('gh_acct',JSON.stringify(v));}catch(e){}}};
const proTok=()=>{try{return (JSON.parse(localStorage.getItem('cha_pro')||'{}').token)||'';}catch(e){return '';}};
function hdrs(){const h={'Content-Type':'application/json','ngrok-skip-browser-warning':'1'};const a=ACC.get();if(a&&a.acct)h['X-Account']=a.acct;const t=proTok();if(t)h.Authorization='Bearer '+t;return h;}
async function call(path,opts){opts=opts||{};let last=null;for(const base of (window.CH_API_LIST||[window.CH_API||''])){const ac=new AbortController(),tm=setTimeout(()=>ac.abort(),opts.timeout||15000);
 try{const r=await fetch(base+path,{method:opts.method||'GET',headers:hdrs(),body:opts.body?JSON.stringify(opts.body):undefined,signal:ac.signal});clearTimeout(tm);let j={};try{j=await r.json();}catch(e){last={error:'bad'};continue;}
  if(r.status===502||r.status===530){last=j;continue;}j.__status=r.status;return j;}catch(e){clearTimeout(tm);last={error:'net'};}}return Object.assign({__status:0},last||{});}
// Aria is now a realistic portrait (assets/aria.webp). Small round spots use the face crop.
const AV=(id)=>{const small=id==='ab'||id==='pk';return `<span class="aph${small?' sm':''}" id="${id}ph"><img src="assets/${small?'aria-face':'aria'}.webp" alt="" draggable="false"><span class="awv" id="${id}wv"><i></i><i></i><i></i><i></i><i></i></span></span>`;};
/* ---------- avatar animation ---------- */
function Avatar(root,id){const ph=root.querySelector('#'+id+'ph');
 const S={t:0,talking:false,mood:'idle',wave:0,happy:0};let raf=0,last=0;
 function frame(ts){raf=requestAnimationFrame(frame);const dt=Math.min(.05,(ts-last)/1000||.016);last=ts;S.t+=dt;const t=S.t;if(!ph)return;
  S.happy=Math.max(0,S.happy-dt*.5);
  const breathe=Math.sin(t*1.7),sway=Math.sin(t*.65),nod=S.talking?Math.sin(t*5.2)*1.6:0;
  const tilt=sway*1.4+(S.mood==='think'?4:0)+(S.mood==='listen'?-2.5:0);
  let hop=0;if(S.wave>0){S.wave-=dt;hop=Math.abs(Math.sin(S.wave*7))*8*Math.min(1,S.wave);}
  ph.style.transform=`translate(${sway*2}px,${breathe*1.6+nod-hop}px) rotate(${tilt}deg) scale(${1+S.happy*.03+(S.talking?.01:0)})`;
  ph.classList.toggle('talk',S.talking);ph.classList.toggle('think',S.mood==='think');ph.classList.toggle('happy',S.happy>.2);
 }
 return {start(){if(!raf){last=performance.now();raf=requestAnimationFrame(frame);}},stop(){cancelAnimationFrame(raf);raf=0;},
  talk(on){S.talking=on;if(on)S.mood='talk';else if(S.mood==='talk')S.mood='idle';},mood(m){S.mood=m;},wave(){S.wave=1.6;S.happy=1;},happy(){S.happy=1;}};}
/* ---------- voice ---------- */
let voiceOn=true;try{voiceOn=localStorage.getItem('gh_aria_voice')!=='0';}catch(e){}
let voices=[];const loadV=()=>{try{voices=speechSynthesis.getVoices();}catch(e){}};if('speechSynthesis' in window){loadV();speechSynthesis.onvoiceschanged=loadV;}
function pickVoice(bn){if(!voices.length)return null;if(bn)return voices.find(v=>/^bn/i.test(v.lang))||null;
 const en=voices.filter(v=>/^en/i.test(v.lang));const fem=/female|zira|samantha|aria|jenny|libby|sonia|natasha|google uk english female|google us english|karen|moira|tessa|serena|ava|allison|susan|hazel/i;
 return en.find(v=>fem.test(v.name)&&/natural|online|neural/i.test(v.name))||en.find(v=>fem.test(v.name))||en[0]||null;}
function speak(text,av,onEnd){const clean=text.replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu,'').replace(/[*_#`>]/g,'');
 const bn=/[ঀ-৿]/.test(clean);if(!voiceOn||!('speechSynthesis' in window)){fakeTalk(clean,av,onEnd);return;}
 const v=pickVoice(bn);if(bn&&!v){fakeTalk(clean,av,onEnd);return;}
 try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(clean.slice(0,900));if(v){u.voice=v;u.lang=v.lang;}u.rate=1.04;u.pitch=1.18;
  u.onstart=()=>av.talk(true);u.onend=u.onerror=()=>{av.talk(false);onEnd&&onEnd();};av.talk(true);speechSynthesis.speak(u);
  setTimeout(()=>{if(!speechSynthesis.speaking){av.talk(false);}},clean.length*90+3000);}catch(e){fakeTalk(clean,av,onEnd);}}
let fakeT=0;function fakeTalk(text,av,onEnd){clearTimeout(fakeT);av.talk(true);fakeT=setTimeout(()=>{av.talk(false);onEnd&&onEnd();},Math.min(9000,600+text.length*38));}
function hush(av){try{speechSynthesis.cancel();}catch(e){}clearTimeout(fakeT);av&&av.talk(false);}
/* ---------- chat ---------- */
let device='';try{device=localStorage.getItem('gh_aria_dev')||'';if(!device){device='d'+Math.random().toString(36).slice(2,12)+Date.now().toString(36);localStorage.setItem('gh_aria_dev',device);}}catch(e){device='anon';}
let hist=[],openedAt=0,lastCtxKey='';try{hist=JSON.parse(sessionStorage.getItem('gh_aria_hist')||'[]');}catch(e){}
const saveHist=()=>{try{sessionStorage.setItem('gh_aria_hist',JSON.stringify(hist.slice(-16)));}catch(e){}};
// What the student is looking at right now, so Aria can answer about THIS stage / game / track.
function kbIdOf(n,pid){if(n&&/^t[1-4]c[1-8]$/.test(n.chapter||''))return n.chapter;if(!pid)return '';
 if(/^t[1-4]s$/.test(pid)&&n)return pid+':s'+(n.stage+1);if(/^t[1-4]a$/.test(pid)&&n)return pid+':p'+(n.stage+1);return pid;}
function ctx(){const C=window.__cha;const o={where:'Home',track:''};try{
 const sc=[...document.querySelectorAll('.screen.on,section.on,[id^="s-"].on')].map(e=>e.id).join(',');o.where=sc||o.where;const t=C&&C.lastTrack;if(t){o.track=t.name||'';o.trackId=t.id||'';}
 const pl=C&&C.playing,n=C&&C.now,inGame=!!document.querySelector('#s-play.on');
 if(inGame&&pl){o.where='Playing a game';o.trackId=(pl.track&&pl.track.id)||String(pl.id).slice(0,2);o.track=(pl.track&&pl.track.name)||o.track;
  const fresh=n&&n.pid===pl.id;o.stageId=kbIdOf(fresh?n:null,pl.id);o.chapterName=pl.n||'';
  if(fresh){o.stageName=n.name;o.goal=n.goal;o.tip=n.tip;o.learn=n.learn;o.how=n.how;o.game=n.game;o.stageNo=n.stage+1;}}
 else if(document.querySelector('#brief.on')&&C.briefCh){const c=C.briefCh;o.where='Mission briefing';o.stageId=c.id;o.chapterName=c.n||'';o.trackId=(c.track&&c.track.id)||o.trackId;o.track=(c.track&&c.track.name)||o.track;}
}catch(e){}return o;}
function chips(){const c=ctx();const t=c.track||'';
 if(c.stageId){const nm=c.stageName||c.chapterName||'this stage';return [`How do I play ${nm}?`,'Give me a hint for this stage 💡',`What will I learn in ${nm}?`,'Quiz me on this stage 🎯'];}
 const base={'CYBERSECURITY':['How do I make a strong password?','What is phishing?','What is 2-step login?'],'MACHINE LEARNING':['What is machine learning?','What is overfitting?','What is AI bias?'],'GENERATIVE AI':['How does ChatGPT write?','How do I write a good prompt?','What is a hallucination?'],'AI SECURITY':['What is prompt injection?','What is a jailbreak?','What should I never tell a chatbot?']};
 const k=Object.keys(base).find(x=>t.toUpperCase().includes(x.split(' ')[0]));return (k?base[k]:['What will I learn here?','Explain AI like I\'m 10','How do I stay safe online?']).concat(['Give me a quick quiz! 🎯']);}
async function ask(text){if(!srv&&!(await check()))return {error:"I'm offline right now 😴 The GamingHero coach server can't be reached. Please try again in a little while!"};
 const j=await call('/api/coach',{method:'POST',timeout:40000,body:{device,message:text,history:hist.slice(-6),context:ctx()}});
 if(j.__status===401&&j.signin){openGate();return {error:j.error};}
 if(j.reply)return j;return {error:j.error&&j.error!=='net'&&j.error!=='bad'?j.error:"I can't reach the GamingHero server right now. Please try again in a moment.",quota:j.quota};}
/* ---------- UI ---------- */
function build(){if($('ariaBtn'))return;
 const b=document.createElement('button');b.id='ariaBtn';b.setAttribute('aria-label','Ask Aria, your AI coach');b.innerHTML=`<span class="face">${AV('ab')}</span><span class="t">ASK ARIA</span>`;document.body.appendChild(b);
 const mini=Avatar(b,'ab');mini.start();
 const w=document.createElement('div');w.id='ariaWrap';w.innerHTML=`<div id="aria" role="dialog" aria-label="Aria AI Coach"><div class="stage"><div class="ring"></div><div class="av">${AV('aa')}</div>
  <div class="top"><div class="nm"><i></i>ARIA<small>YOUR AI COACH</small><span class="qp" id="ariaQ"></span></div><div><button class="ib" id="ariaV" aria-label="Voice on/off">🔊</button><button class="ib" id="ariaX" aria-label="Close">✕</button></div></div></div>
  <div class="log" id="ariaLog"></div><div class="chips" id="ariaChips"></div><div class="note">Aria is an AI and can make mistakes. Never share passwords, codes or personal info.</div>
  <form id="ariaF" autocomplete="off"><input id="ariaIn" maxlength="600" placeholder="Ask Aria anything about AI or staying safe…" enterkeyhint="send"><button id="ariaS" aria-label="Send">➤</button></form></div>`;
 document.body.appendChild(w);
 const av=Avatar(w,'aa');
 const log=$('ariaLog'),inp=$('ariaIn'),send=$('ariaS');
 const vb=$('ariaV');const setV=()=>{vb.textContent=voiceOn?'🔊':'🔇';vb.classList.toggle('off',!voiceOn);};setV();
 vb.onclick=()=>{voiceOn=!voiceOn;try{localStorage.setItem('gh_aria_voice',voiceOn?'1':'0');}catch(e){}setV();if(!voiceOn)hush(av);};
 function add(role,text,cls){const d=document.createElement('div');d.className='m '+(role==='user'?'u':'a')+(cls?' '+cls:'');d.textContent=text;log.appendChild(d);log.scrollTop=log.scrollHeight;return d;}
 function typeOut(el,text){return new Promise(res=>{let i=0;const step=()=>{i=Math.min(text.length,i+2);el.textContent=text.slice(0,i);log.scrollTop=log.scrollHeight;if(i<text.length)setTimeout(step,18);else res();};step();});}
 function renderChips(list){$('ariaChips').innerHTML=(list||chips()).map(c=>`<button class="chip" type="button">${esc(c)}</button>`).join('');$('ariaChips').querySelectorAll('.chip').forEach(c=>c.onclick=()=>go(c.textContent));}
 function showQuota(q){const e=$('ariaQ');if(!e||!q)return;e.textContent=q.limit>0?`🧠 AI ${q.left}/${q.limit} left today`:(window.__ghApplink?'📚 Game answers free · 📱 add number for AI':'📚 Game answers always free');e.classList.toggle('low',q.limit>0&&q.left<=1);}
 window.__ariaQuota=showQuota;
 let busy=false;
 async function go(text){text=String(text||'').trim();if(!text||busy)return;busy=true;send.disabled=true;inp.value='';hush(av);add('user',text);av.mood('think');
  const think=add('a','');think.innerHTML='<span class="dots"><span></span><span></span><span></span></span>';
  const r=await ask(text);think.remove();av.mood('idle');
  if(r.reply){hist.push({role:'user',content:text},{role:'assistant',content:r.reply});saveHist();const el=add('a','',r.source==='safety'||r.source==='limit'?'warn':'');av.happy();speak(r.reply,av);await typeOut(el,r.reply);
   const src={kb:'📚 GamingHero guide · free',cache:'♻️ Saved answer · free',ai:'🧠 AI answer',safety:'🛡️ Safety check',limit:''}[r.source];if(src){const t=document.createElement('div');t.className='src';t.textContent=src;el.appendChild(t);}
   if(r.needPhone){const pb=document.createElement('button');pb.type='button';pb.className='bl';pb.innerHTML='📱 Connect Banglalink number';pb.onclick=openApplink;el.appendChild(pb);}
   if(r.quota)showQuota(r.quota);if(r.suggest&&r.suggest.length)renderChips(r.suggest);}
  else{const el=add('a','','err');av.mood('think');await typeOut(el,r.error);speak(r.error,av);setTimeout(()=>av.mood('idle'),1500);if(r.quota)showQuota(r.quota);}
  busy=false;send.disabled=false;}
 $('ariaF').onsubmit=e=>{e.preventDefault();go(inp.value);};
 inp.addEventListener('focus',()=>av.mood('listen'));inp.addEventListener('blur',()=>av.mood('idle'));
 inp.addEventListener('input',()=>{av.mood('listen');});
 const close=()=>{w.classList.remove('on');hush(av);av.stop();b.classList.remove('hide');};
 $('ariaX').onclick=close;w.addEventListener('click',e=>{if(e.target===w)close();});document.addEventListener('keydown',e=>{if(e.key==='Escape'&&w.classList.contains('on'))close();});
 b.onclick=()=>{try{window.__cha&&window.__cha.sfxClick&&window.__cha.sfxClick();}catch(e){}openedAt=Date.now();
  w.classList.add('on');b.classList.add('hide');const avEl=w.querySelector('.av');avEl.style.animation='none';void avEl.offsetWidth;avEl.style.animation='';av.start();renderChips();
  if(!log.children.length){if(hist.length){for(const h of hist)add(h.role,h.content);}
   const nm=(window.__cha&&window.__cha.S&&window.__cha.S.name)||'';const hi=`Hi${nm?' '+nm:''}! I'm Aria, your AI coach. 👋 Ask me anything about cybersecurity, AI, or the games. What do you want to learn today?`;
   setTimeout(()=>{av.wave();const el=add('a','');speak(hi,av);typeOut(el,hi);},650);}
  else setTimeout(()=>av.wave(),500);
  {const c=ctx();if(c.stageId&&c.where!=='Home'){const nm=c.stageName||c.chapterName;const k=c.stageId+'|'+nm;if(k!==lastCtxKey){lastCtxKey=k;
   const msg=`📍 I see you're ${c.where==='Playing a game'?'playing':'looking at'} "${nm}"${c.track?' in '+c.track:''}.${c.goal?'\n🎯 Goal: '+c.goal+'.':''}\nAsk me how to play it, for a hint, or what you'll learn. I'll answer about THIS stage! 😊`;
   setTimeout(()=>{const el=add('a','');typeOut(el,msg);},log.children.length?300:1900);}}}
  setTimeout(()=>{if(matchMedia('(pointer:fine)').matches)inp.focus();},900);};
 window.__ariaOpen=()=>b.click();
 // hide while a game is playing
 const sync=()=>{const playing=document.querySelector('#s-play.on');b.style.display=playing?'none':'';};
 setInterval(sync,800);}
/* ---------- sign-in gate (name + email) and Banglalink button ---------- */
function openApplink(){try{const C=window.__cha;if(C&&C.proModal){C.proModal('intro');return;}}catch(e){}const b=document.getElementById('bPro');if(b)b.click();}
function syncBl(q){const b=$('blBtn');if(!b)return;const tier=q&&q.tier;const connected=tier==='phone'||tier==='pro'||!!proTok();b.style.display=ACC.get()&&window.__ghApplink===true?'':'none';
 b.classList.toggle('on',connected);b.querySelector('.t').innerHTML=connected?(tier==='pro'?'PRO ✓ · 50 AI/day':'Connected · 5 AI/day'):'Connect number<small>5 free AI chats/day</small>';}
function buildBl(){if($('blBtn'))return;const b=document.createElement('button');b.id='blBtn';b.setAttribute('aria-label','Connect your Banglalink number with Applink');
 b.innerHTML='<span class="ic">📱</span><span class="t"></span>';b.onclick=()=>{if(b.classList.contains('on')){const bp=document.getElementById('bPro');if(bp)bp.click();return;}openApplink();};document.body.appendChild(b);syncBl(null);}
let gateOpen=false;
function openGate(){if(gateOpen||$('ghGate'))return;gateOpen=true;const a=ACC.get()||{};const C=window.__cha;const nm=a.name||(C&&C.S&&C.S.name)||'';
 const g=document.createElement('div');g.id='ghGate';g.innerHTML=`<form class="gbox" autocomplete="on"><div class="gav">${AV('ga')}</div><div class="gk">WELCOME, HERO!</div><h2>Join GamingHero</h2>
 <p>Tell me your name and email to start playing. I'm Aria, your AI coach. 👋</p>
 <label>Your name<input id="gName" name="name" autocomplete="name" maxlength="40" required value="${esc(nm)}" placeholder="e.g. Rafi"></label>
 <label>Your email<input id="gMail" name="email" type="email" autocomplete="email" maxlength="254" required value="${esc(a.email||'')}" placeholder="you@example.com"></label>
 <div class="gerr" id="gErr"></div><button class="gbtn" id="gGo">START PLAYING ▶</button>
 <div class="gnote">We only use this for your account. We never show your email to other players.</div></form>`;
 document.body.appendChild(g);const av=Avatar(g,'ga');av.start();setTimeout(()=>av.wave(),500);
 g.querySelector('form').onsubmit=async e=>{e.preventDefault();const name=$('gName').value.trim(),email=$('gMail').value.trim().toLowerCase(),err=$('gErr');
  if(name.length<2){err.textContent='Please type your name.';return;}if(!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(email)){err.textContent='Please type a valid email.';return;}
  $('gGo').disabled=true;$('gGo').textContent='…';const j=await call('/api/auth/email',{method:'POST',body:{name,email}});
  if(j.acct){ACC.set({acct:j.acct,name,email});}else if(j.__status&&j.__status<500&&j.error){err.textContent=j.error;$('gGo').disabled=false;$('gGo').textContent='START PLAYING ▶';return;}
  else ACC.set({acct:'',name,email,pending:true}); // server offline: keep locally, sync later
  try{if(C&&C.S){if(!C.S.name||C.S.name==='Hero'){C.S.name=name;C.save&&C.save();}}}catch(e){}
  av.stop();g.classList.add('out');setTimeout(()=>{g.remove();gateOpen=false;},400);buildBl();syncBl(null);check();};
 setTimeout(()=>{try{$('gName').focus();}catch(e){}},400);}
async function syncAccount(){const a=ACC.get();if(a&&a.pending&&a.name&&a.email){const j=await call('/api/auth/email',{method:'POST',body:{name:a.name,email:a.email}});if(j.acct)ACC.set({acct:j.acct,name:a.name,email:a.email});}}
window.__ghAccount={get:()=>ACC.get(),openGate};
// Aria is always visible. A green dot = coach server online; grey = offline (she explains why).
let srv=false;
async function check(){for(const base of (window.CH_API_LIST||[window.CH_API||''])){try{const ac=new AbortController(),tm=setTimeout(()=>ac.abort(),8000);
  const r=await fetch(base+'/api/coach/status',{headers:hdrs(),signal:ac.signal});clearTimeout(tm);const j=await r.json();if(j&&j.enabled){srv=true;mark();window.__ghApplink=j.applink!==false;if(j.quota&&window.__ariaQuota)window.__ariaQuota(j.quota);syncBl(j.quota);return true;}}catch(e){}}srv=false;mark();return false;}
function mark(){document.documentElement.classList.toggle('aria-off',!srv);}
function whenIntroDone(fn){const t0=Date.now();const tick=()=>{const gt=document.getElementById('gtitle');const ready=!gt||gt.querySelector('.gm')||!document.body.contains(gt)||Date.now()-t0>120000;if(ready)setTimeout(fn,400);else setTimeout(tick,500);};tick();}
async function boot(){build();mark();if(!ACC.get())whenIntroDone(openGate);else{buildBl();await syncAccount();}await check();setInterval(()=>{if(!srv)check();},45000);}
/* ---------- Aria pops up at every stage: "I can help!" ---------- */
// Small bubble (not the full chat) so it never blocks the game. Tap = open Aria about this stage. 🔕 = never show again.
const PK={seen:{},lastLost:0};let pkT=0;
const peekOff=()=>{try{return localStorage.getItem('gh_aria_peek')==='off';}catch(e){return false;}};
function peek(kind,info){if(peekOff())return;if($('ariaWrap')&&$('ariaWrap').classList.contains('on'))return;
 const nm=(info&&info.name)||'this stage';
 if(kind==='stage'){const k=(info&&info.file)+':'+(info&&info.stage);if(PK.seen[k])return;PK.seen[k]=1;}
 if(kind==='lost'){if(Date.now()-PK.lastLost<45000)return;PK.lastLost=Date.now();}
 const msg=kind==='lost'?`Tough one! 💪 Want a hint for <b>${esc(nm)}</b>? I can help!`:`Hi! I'm Aria 👋 Stuck on <b>${esc(nm)}</b>? Tap me, I can help!`;
 let e=$('ariaPeek');if(!e){e=document.createElement('div');e.id='ariaPeek';document.body.appendChild(e);}
 e.innerHTML=`<button class="pk-main" type="button"><span class="pk-face">${AV('pk')}</span><span class="pk-t">${msg}</span></button><button class="pk-x" type="button" aria-label="Close">✕</button><button class="pk-off" type="button">🔕 Don't show again</button>`;
 e.className='on'+(kind==='lost'?' lost':'');clearTimeout(pkT);pkT=setTimeout(hidePeek,kind==='lost'?12000:9000);
 e.querySelector('.pk-main').onclick=()=>{hidePeek();try{const f=document.getElementById('frame');if(f&&document.querySelector('#s-play.on'))f.contentWindow.postMessage({src:'cq-shell',cmd:'pause'},'*');}catch(x){}
  try{const C=window.__cha;if(C&&info)C.now=Object.assign({},info,{at:Date.now(),pid:C.playing&&C.playing.id});}catch(x){}
  window.__aria.open();setTimeout(()=>{try{const ch=document.querySelectorAll('#ariaChips .chip');if(kind==='lost'&&ch[1])ch[1].click();}catch(x){}},kind==='lost'?2600:0);};
 e.querySelector('.pk-x').onclick=hidePeek;
 e.querySelector('.pk-off').onclick=()=>{try{localStorage.setItem('gh_aria_peek','off');}catch(x){}hidePeek();};}
function hidePeek(){const e=$('ariaPeek');if(e)e.className='';clearTimeout(pkT);}
window.__aria={online:()=>srv,check,peek,hidePeek,peekOn:v=>{try{localStorage.setItem('gh_aria_peek',v?'on':'off');}catch(e){}},open:()=>{hidePeek();build();window.__ariaOpen&&window.__ariaOpen();}};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
})();
