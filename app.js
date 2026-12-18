/* GamingHero app layer: mobile app layout, PWA install, low graphics, leaderboards, knowledge quiz, share cards. */
(function(){
const C=window.__cha;if(!C)return;
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const el=(t,c,h)=>{const e=document.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;return e;};
const LS={get:(k,d)=>{try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v);}catch(e){return d;}},set:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}}};
const isPhone=()=>matchMedia('(max-width:760px)').matches;
const SITE=/vercel\.app$/.test(location.hostname)?location.origin:'https://gamingheros.vercel.app';
const GAMES={xp:{n:'Hero XP',ic:'⭐',u:'XP'},cs:{n:'Cyber Survivors',ic:'🛡️',u:'pts',track:'t1'},dc:{n:'Data Crush',ic:'🧩',u:'pts',track:'t2'},pr:{n:'Prompt Rush',ic:'🏃',u:'pts',track:'t3'},gd:{n:'Guardrail Defense',ic:'🏰',u:'pts',track:'t4'}};

/* ================= LOW GRAPHICS ================= */
function lowAuto(){const mem=navigator.deviceMemory||4,cores=navigator.hardwareConcurrency||4,mob=/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent);return mob&&(mem<=3||cores<=4);}
function isLow(){const v=localStorage.getItem('gh_lowgfx');return v==='1'?true:v==='0'?false:lowAuto();}
function applyLow(){document.documentElement.classList.toggle('low',isLow());}
applyLow();

/* ================= PWA ================= */
let deferredPrompt=null;
if('serviceWorker' in navigator&&location.protocol==='https:'&&!/claude|anthropic/.test(location.hostname)){
 // when a new version is deployed, the new service worker takes over and the page reloads once, so phones never stay on an old version
 const hadSW=!!navigator.serviceWorker.controller;let reloaded=false;
 navigator.serviceWorker.addEventListener('controllerchange',()=>{if(hadSW&&!reloaded){reloaded=true;location.reload();}});
 addEventListener('load',()=>{navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(r=>{r.update().catch(()=>{});document.addEventListener('visibilitychange',()=>{if(!document.hidden)r.update().catch(()=>{});});}).catch(()=>{});});}
addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferredPrompt=e;maybeInstallBanner();});
const standalone=()=>matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
const isIOS=/iPhone|iPad|iPod/i.test(navigator.userAgent);
function installApp(){if(deferredPrompt){deferredPrompt.prompt();deferredPrompt.userChoice.finally(()=>{deferredPrompt=null;$('instB')&&$('instB').classList.remove('on');});return;}
 sheet(`<button class="gh-x" data-close>✕</button><div class="gh-k">INSTALL</div><div class="gh-h">Add GamingHero to your home screen</div>
 <p class="gh-p">${isIOS?'In Safari, tap the <b>Share</b> button (square with an arrow), then <b>Add to Home Screen</b>.':'Open your browser menu (⋮) and tap <b>Install app</b> or <b>Add to Home screen</b>.'}</p>
 <p class="gh-p" style="margin-top:8px">It opens full screen like a real app and loads faster next time.</p><button class="gh-btn" data-close>GOT IT</button>`);}
function maybeInstallBanner(){if(standalone()||!isPhone()||LS.get('gh_inst_no',0)>Date.now())return;if(!deferredPrompt&&!isIOS)return;
 let b=$('instB');if(!b){b=el('div','',`<img src="assets/icons/icon-192.png" alt=""><div><b>GET THE APP</b>Install GamingHero. It's free and runs full screen.</div><button id="instY">INSTALL</button><button class="n" id="instN">✕</button>`);b.id='instB';document.body.appendChild(b);
  $('instY').onclick=installApp;$('instN').onclick=()=>{b.classList.remove('on');LS.set('gh_inst_no',Date.now()+3*86400e3);};}
 if(document.body.classList.contains('has-nav'))b.classList.add('on');}

/* ================= SHEETS ================= */
let ov=null;
function sheet(html,onClose){if(!ov){ov=el('div','gh-ov');ov.id='ghOv';document.body.appendChild(ov);ov.addEventListener('click',e=>{if(e.target===ov&&!ov.dataset.lock)closeSheet();});}
 ov.innerHTML=`<div class="gh-sh">${html}</div>`;ov.classList.add('on');ov._close=onClose;ov.querySelectorAll('[data-close]').forEach(b=>b.onclick=closeSheet);return ov.firstChild;}
function closeSheet(){if(!ov)return;ov.classList.remove('on');delete ov.dataset.lock;const f=ov._close;ov._close=null;if(f)f();}

/* ================= MOBILE APP SHELL ================= */
const NAV=[['home','home','HOME'],['learn','map','TRACKS'],['lb','trophy','RANKS'],['me','badge','ME'],['more','gear','MORE']];
const nav=el('nav','',NAV.map(([k,i,t])=>`<button data-n="${k}"><i>${window.ghIcon?ghIcon(i):''}</i>${t}</button>`).join(''));nav.id='bnav';document.body.appendChild(nav);
nav.querySelectorAll('button').forEach(b=>b.onclick=()=>{C.sfxClick&&C.sfxClick();go(b.dataset.n);});
function go(k){if(!C.S.hero)return;
 if(k==='home'){C.renderHome();C.show('s-home');scrollTo(0,0);}
 else if(k==='learn'){const t=C.lastTrack||C.TRACKS.find(t=>t.ch.some(c=>!C.S.done[c.id]))||C.TRACKS[0];if($('s-track').classList.contains('on')){C.renderHome();C.show('s-home');setTimeout(()=>{const e=$('tracks');e&&e.scrollIntoView({behavior:'smooth'});},50);}else{C.renderTrack(t);scrollTo(0,0);}}
 else if(k==='lb'){openLB();}
 else if(k==='me'){C.renderProfile();scrollTo(0,0);}
 else if(k==='more'){settings();}
 syncNav();}
function syncNav(){const on=id=>$(id)&&$(id).classList.contains('on');const cur=on('s-home')?'home':on('s-track')?'learn':on('s-lb')?'lb':on('s-prof')?'me':'';
 nav.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.n===cur));
 document.body.classList.toggle('has-nav',!!C.S.hero&&!on('s-onb'));nav.style.display=(!C.S.hero||on('s-onb'))?'none':'';}
window.syncNav=syncNav;
new MutationObserver(()=>{syncNav();decorateTrack();decorateProfile();try{decorateHome();}catch(e){}}).observe(document.querySelector('.wrap'),{subtree:true,attributes:true,attributeFilter:['class'],childList:true});
setTimeout(()=>{syncNav();maybeInstallBanner();try{decorateHome();}catch(e){}},400);

// header leaderboard + main-menu buttons (desktop)
(function(){const p=document.querySelector('#top .pills');if(!p||$('bLb'))return;
 const m=el('button','ibtn','<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M4 6h16M4 12h16M4 18h16"/></svg>');m.id='bMenu';m.title='Main menu';m.onclick=()=>{window.GH_MENU&&window.GH_MENU();};p.insertBefore(m,$('bProf'));const b=el('button','ibtn','<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/></svg>');b.id='bLb';b.title='Leaderboards';b.onclick=()=>{C.sfxClick&&C.sfxClick();openLB();};p.insertBefore(b,$('bProf'));})();

// settings sheet ("More")
function readAudio(){return LS.get('cha_audio',{});}
function settings(){const a=readAudio();const row=(id,ic,t,s,on)=>`<div class="gh-set"><i>${ic}</i><div><b>${t}</b><span>${s}</span></div><button class="gh-tg ${on?'on':''}" id="${id}" aria-label="${t}"></button></div>`;
 sheet(`<button class="gh-x" data-close>✕</button><div class="gh-k">SETTINGS</div><div class="gh-h">More</div>
  ${row('stMus','🎵','Music','Background music',a.bgm!==false)}${row('stSnd','🔊','Sound effects','Clicks, hits and wins',a.snd!==false)}
  ${row('stLow','⚡','Low graphics mode','Smoother on budget phones. Fewer effects.',isLow())}
  <div class="gh-set"><i>📲</i><div><b>Install the app</b><span>${standalone()?'Installed ✔':'Full screen, faster, works offline'}</span></div><button class="lb-me" style="padding:0;border:0;background:none"><span class="gh-btn" style="margin:0;padding:9px 12px;font-size:11px" id="stInst">${standalone()?'DONE':'INSTALL'}</span></button></div>
  <div class="gh-set"><i>💎</i><div><b>GamingHero PRO</b><span>AI Coach (coming soon). All games stay free.</span></div><button class="gh-tg" style="visibility:hidden"></button></div>
  <div class="gh-set"><i>☰</i><div><b>Main menu</b><span>Continue, new game, change hero, save or load a game file</span></div><button class="gh-btn" style="margin:0;width:auto;padding:9px 12px;font-size:11px" id="stMenu">OPEN</button></div>
  <div class="gh-set"><i>🔄</i><div><b>New game</b><span>Start over with a new hero. Erases progress on this device.</span></div><button class="gh-btn" style="margin:0;width:auto;padding:9px 12px;font-size:11px;background:#ff3b5c;color:#fff" id="stNew">NEW GAME</button></div>
  <div class="gh-row"><button class="gh-btn alt" id="stPro">PRO</button><button class="gh-btn alt" id="stShareMe">📤 SHARE MY HERO</button></div>`);
 $('stNew').onclick=confirmNew;$('stMenu').onclick=()=>{window.GH_MENU&&window.GH_MENU();};
 $('stMus').onclick=()=>{$('bBgm').click();setTimeout(settings,60);};
 $('stSnd').onclick=()=>{$('bSnd').click();setTimeout(settings,60);};
 $('stLow').onclick=()=>{localStorage.setItem('gh_lowgfx',isLow()?'0':'1');applyLow();C.toast(isLow()?'Low graphics ON: smoother games':'Low graphics OFF: full effects');settings();};
 $('stInst').onclick=()=>{if(!standalone())installApp();};
 $('stPro').onclick=()=>{closeSheet();$('bPro').click();};
 $('stShareMe').onclick=()=>{closeSheet();shareHero();};}

// full screen games on phones
const _open=C.openChapter;
document.addEventListener('click',e=>{if(e.target&&e.target.id==='brGo'&&isPhone()){try{const d=document.documentElement;(d.requestFullscreen||d.webkitRequestFullscreen||function(){}).call(d);}catch(err){}}},true);
$('bExit').addEventListener('click',()=>{setTimeout(()=>{if(document.getElementById('qConf'))return; /* still asking 'leave?' */ try{if(document.fullscreenElement)document.exitFullscreen();}catch(e){}setTimeout(syncNav,50);},0);});

/* ================= LEADERBOARDS ================= */
function me(){let p=LS.get('gh_lb',null);if(!p||!p.pid){const r=()=>Array.from(crypto.getRandomValues(new Uint8Array(12)),b=>(b%36).toString(36)).join('');p={pid:r()+r().slice(0,8),key:r()+r()+r(),name:(C.S.name||'Hero').split(' ')[0].slice(0,18),school:''};LS.set('gh_lb',p);}return p;}
function pending(){return LS.get('gh_lb_pend',{});}
function submit(game,score){score=Math.floor(score||0);if(!(game in GAMES)||score<=0)return;const p=pending();if(score>(p[game]||0)){p[game]=score;LS.set('gh_lb_pend',p);}
 const loc=LS.get('gh_lb_local',{});if(score>(loc[game]||0)){loc[game]=score;LS.set('gh_lb_local',loc);}flush();}
let flushing=false;
async function flush(){if(flushing)return;flushing=true;const P=me(),p=pending();
 try{for(const g of Object.keys(p)){const r=await C.api('/api/lb/submit',{method:'POST',body:{pid:P.pid,key:P.key,name:P.name,school:P.school,hero:C.S.hero,game:g,score:p[g]}});const q=pending();if((q[g]||0)<=p[g]){delete q[g];LS.set('gh_lb_pend',q);}}}
 catch(e){if(e&&e.status===400&&/name/i.test(e.message||''))C.toast('Leaderboard: '+e.message);}
 flushing=false;}
function syncXP(){if(C.S.xp>0)submit('xp',C.S.xp);}
setTimeout(syncXP,1500);
let LBS={game:'xp',period:'week',scope:'all'};
function ensureLBSection(){let s=$('s-lb');if(!s){s=el('section','scr');s.id='s-lb';document.querySelector('.wrap').appendChild(s);}return s;}
async function openLB(){const s=ensureLBSection();C.show('s-lb');C.setBg&&C.setBg('home');scrollTo(0,0);renderLB(null,true);flush();
 const P=me();try{const q=`/api/lb/top?game=${LBS.game}&period=${LBS.period}${LBS.scope==='school'&&P.school?'&school='+encodeURIComponent(P.school):''}&pid=${P.pid}`;const r=await C.api(q);renderLB(r);}catch(e){renderLB({offline:true,err:e.message});}}
function renderLB(r,loading){const s=ensureLBSection(),P=me(),G=GAMES[LBS.game],H=C.H();
 const row=(x,i)=>`<div class="lb-r ${x.me?'me':''} r${i+1}"><div class="rk">${i===0?'🥇':i===1?'🥈':i===2?'🥉':i+1}</div><img src="${C.PT(x.hero||'aegis')}" alt="" loading="lazy"><div class="nm"><b>${esc(x.name)}${x.me?' (you)':''}</b><span>${x.school?'🏫 '+esc(x.school):'&nbsp;'}</span></div><div class="sc">${(x.score||0).toLocaleString()}</div></div>`;
 let body='';
 if(loading)body='<div class="lb-empty">Loading the rankings…</div>';
 else if(r&&r.offline){const loc=LS.get('gh_lb_local',{});body=`<div class="lb-empty">📡 <b>Can't reach the leaderboard server right now.</b><br>Your scores are saved and will be sent automatically when you're back online.<br><br>Your best ${esc(G.n)}: <b style="color:#ffd24a">${(LBS.game==='xp'?C.S.xp:(loc[LBS.game]||0)).toLocaleString()}</b></div>`;}
 else if(r&&!r.top.length)body=`<div class="lb-empty">No scores here yet. ${LBS.scope==='school'?'Invite your classmates with your school code!':'Be the first hero on this board!'}</div>`;
 else if(r)body=r.top.map(row).join('');
 const pin=r&&r.me&&r.me.rank>50?`<div class="lb-pin">${row(r.me,r.me.rank-1).replace(`<div class="rk">${r.me.rank}</div>`,`<div class="rk">${r.me.rank}</div>`)}</div>`:'';
 const myRank=r&&r.me?`#${r.me.rank} of ${r.total}`:'Not ranked yet';
 s.innerHTML=`<div class="lbhead"><div style="flex:1"><div class="gh-k">COMPETE</div><div class="gh-h" style="margin:2px 0 0">🏆 LEADERBOARDS</div></div></div>
 <div class="lb-me"><img src="${C.PT(H.id)}" alt=""><div class="t"><b>${esc(P.name)}</b><span>${P.school?'🏫 '+esc(P.school)+' · ':''}${myRank}</span></div><button id="lbEdit">EDIT</button></div>
 <div class="lb-tabs">${Object.entries(GAMES).map(([k,g])=>`<button data-g="${k}" class="${LBS.game===k?'on':''}">${g.ic} ${g.n}</button>`).join('')}</div>
 <div class="lb-seg"><button data-p="week" class="${LBS.period==='week'?'on':''}">THIS WEEK</button><button data-p="all" class="${LBS.period==='all'?'on':''}">ALL TIME</button><button data-s="all" class="${LBS.scope==='all'?'on':''}">🌍 EVERYONE</button><button data-s="school" class="${LBS.scope==='school'?'on':''}">🏫 MY SCHOOL</button></div>
 <div class="lb-list">${body}</div>${pin}
 <div class="lb-cta">${LBS.game!=='xp'?`<button class="gh-btn" id="lbPlay">▶ PLAY ENDLESS</button>`:''}${r&&r.me?`<button class="gh-btn alt" id="lbShare">📤 SHARE RANK</button>`:''}</div>
 <p class="gh-p" style="font-size:13px;color:#8d95ad;margin-top:10px">${LBS.game==='xp'?'Earn XP by clearing stages and quizzes.':'Boards use your best score in <b>Endless mode</b>.'} Weekly boards reset every Monday. Be kind: offensive names are blocked.</p>`;
 s.querySelectorAll('[data-g]').forEach(b=>b.onclick=()=>{LBS.game=b.dataset.g;openLB();});
 s.querySelectorAll('[data-p]').forEach(b=>b.onclick=()=>{LBS.period=b.dataset.p;openLB();});
 s.querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>{if(b.dataset.s==='school'&&!me().school){editMe(true);return;}LBS.scope=b.dataset.s;openLB();});
 $('lbEdit').onclick=()=>editMe(false);
 if($('lbPlay'))$('lbPlay').onclick=()=>{const tr=C.TRACKS.find(t=>t.id===G.track);const f={t1:'cyber-survivors',t2:'data-crush',t3:'prompt-rush',t4:'guardrail-defense'}[G.track];const c=Object.assign({},tr.ch[0],{n:G.n+' · Endless',game:`games/${f}.html`,id:'endless-'+LBS.game});openRaw(c);};
 if($('lbShare'))$('lbShare').onclick=()=>shareCard({kicker:(LBS.period==='week'?'THIS WEEK':'ALL TIME')+(LBS.scope==='school'?' · '+P.school:''),title:'RANK #'+r.me.rank,big:r.me.score.toLocaleString()+' '+G.u,sub:G.n+' leaderboard',color:'#ffd24a',text:`I'm ranked #${r.me.rank} on the ${G.n} leaderboard in GamingHero! Can you beat me?`});}
function openRaw(c){// open an arcade game directly (endless) using the normal player
 const f=$('frame');$('pTitle').textContent=c.n.toUpperCase();f.src=c.game;$('s-play').classList.add('on');}
function editMe(forSchool){const P=me();sheet(`<button class="gh-x" data-close>✕</button><div class="gh-k">YOUR LEADERBOARD NAME</div><div class="gh-h">How should others see you?</div>
 <p class="gh-p">Use a nickname. Don't use your full name or phone number.</p><input class="gh-in" id="lbN" maxlength="18" value="${esc(P.name)}" placeholder="Nickname">
 <p class="gh-p" style="margin-top:14px">🏫 <b>School / club code</b> (optional). Everyone who types the same code shares a private board. Example: <b>IDEAL7B</b></p>
 <input class="gh-in" id="lbS" maxlength="12" value="${esc(P.school)}" placeholder="e.g. DHAKA01" style="text-transform:uppercase">
 <div id="lbErr" class="gh-p" style="color:#ff6b7a;min-height:20px;margin-top:6px"></div><button class="gh-btn" id="lbSave">SAVE</button>`);
 if(forSchool)setTimeout(()=>$('lbS').focus(),100);
 $('lbSave').onclick=()=>{const n=$('lbN').value.trim(),sc=$('lbS').value.toUpperCase().replace(/[^A-Z0-9]/g,'');
  if(n.length<2){$('lbErr').textContent='Name needs at least 2 letters.';return;}if(sc&&sc.length<3){$('lbErr').textContent='School code needs at least 3 letters or numbers.';return;}
  P.name=n;P.school=sc;LS.set('gh_lb',P);const loc=LS.get('gh_lb_local',{});const pd=pending();Object.assign(pd,loc);if(C.S.xp)pd.xp=C.S.xp;LS.set('gh_lb_pend',pd);
  if(forSchool&&sc)LBS.scope='school';closeSheet();flush().then(openLB);};}

/* ================= KNOWLEDGE QUIZ ================= */
const QQ=[];
// A quiz job = {id, qs:[[q,[right,wrong,wrong],why]], title, learn:[...]}. Shown after EVERY stage win (player feedback):
// chapter quiz from quiz.js, Final Project phases from QUIZX, Story/Hero Quest stages from the game's own questions.
let lastCheck={id:null,t:0};
function queueQuiz(id,job){if(!job){const Q=(window.QUIZ||{})[id];if(!Q)return;job={id,qs:Q};}
 if(!job.qs||!job.qs.length)return;if(QQ.some(j=>j.id===job.id))return;QQ.push(job);waitQuiz();}
function stageCheck(d){const ch=d.chapter,QX=(window.QUIZX||{})[d.key];
 const qs=(ch&&(window.QUIZ||{})[ch])||QX||d.quiz;if(!qs||!qs.length)return;
 lastCheck={id:ch,t:Date.now()};const id=(ch&&(window.QUIZ||{})[ch])?ch:'x:'+d.key;
 QQ.splice(0,QQ.length,...QQ.filter(j=>j.id!==ch));queueQuiz(id,{id,qs:qs.slice(0,3),title:d.title,learn:d.learn||[],next:d.next||null,facts:d.facts||[],pct:d.pct,level:d.level,levels:d.levels});}
let waitT=null;function waitQuiz(){clearTimeout(waitT);waitT=setTimeout(()=>{if(C.cineOn||(ov&&ov.classList.contains('on'))){waitQuiz();return;}const j=QQ.shift();if(j)runQuiz(j);},700);}
function shuffle(a){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function runQuiz(job){const id=job.id,ch0=C.ALLCH.find(c=>c.id===id),ch=ch0||{n:job.title||'This stage'};const N=job.qs.length,TT=N*10;
 const Q=job.qs.map(([q,o,why])=>({q,why,ans:o[0],opts:shuffle(o)}));let i=0,right=0,res=[],tLeft=TT,tm=null,locked=false;
 const learned=(job.learn||[]).filter(Boolean);
 const intro=()=>{sheet(`<div class="gh-k">⭐ STAGE CLEAR · ${esc(ch.n.toUpperCase())}</div>
  ${learned.length?`<div class="gh-h" style="font-size:20px">📘 WHAT YOU LEARNED</div><ul class="qz-learn">${learned.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:''}
  ${(()=>{const tr=ch.track;if(!tr||!tr.ch)return '';const dn=tr.ch.filter(c=>C.S.done&&C.S.done[c.id]).length,tp=Math.round(dn/tr.ch.length*100);
   return `<div class="qz-prog"><div><span>🎓 ${esc(tr.name||'TRACK')} MASTERY</span><b>${tp}%</b></div><i><u style="width:${tp}%;background:${tr.c||'#2f6bff'}"></u></i><small>${dn} of ${tr.ch.length} stages done${job.levels?` · this game: level ${job.level}/${job.levels}`:''}</small></div>`;})()}
  ${(job.facts||[]).length?`<div class="qz-facts">${job.facts.map(f=>`<div><b>${esc(f[0])} ${esc(f[1])}</b><span>${esc(f[2])}</span></div>`).join('')}</div>`:''}
  ${job.next?`<div class="qz-tease"><small>🔓 NEXT LEVEL · ${esc(job.next.look||'')}</small><b>${esc(job.next.ic||'')} ${esc(job.next.name)}</b><span>🎯 ${esc(job.next.goal)}</span>${job.next.learn?`<span>You'll learn: <em>${esc(job.next.learn)}</em></span>`:''}</div>`:''}
  <div class="qz-next"><b>🧠 KNOWLEDGE CHECK</b><span>${N} quick question${N>1?'s':''} about what you just played. +40 XP for every right answer!</span></div>
  <div class="gh-row"><button class="gh-btn alt" id="qzSkip">LATER</button><button class="gh-btn" id="qzGo">▶ START QUIZ</button></div>`);ov.dataset.lock=1;
  $('qzGo').onclick=()=>{tm=setInterval(tick,250);draw();};$('qzSkip').onclick=()=>{delete ov.dataset.lock;closeSheet();if(QQ.length)waitQuiz();};};
 const draw=()=>{const x=Q[i];sheet(`<div class="gh-k">🧠 KNOWLEDGE CHECK · ${esc(ch?ch.n.toUpperCase():'')}</div>
  <div class="qz-dots">${Q.map((_,k)=>`<i class="${k<i?(res[k]?'ok':'no'):k===i?'cur':''}"></i>`).join('')}</div><div class="qz-time"><i id="qzT" style="width:${tLeft/TT*100}%"></i></div>
  <div class="qz-q">${esc(x.q)}</div>${x.opts.map((o,k)=>`<button class="qz-o" data-k="${k}">${esc(o)}</button>`).join('')}<div class="qz-why" id="qzW"></div>
  <div class="gh-p" style="font-size:13px;color:#8d95ad;margin-top:6px">Question ${i+1} of ${N} · ${TT} seconds in total · +40 XP per right answer</div>`);ov.dataset.lock=1;locked=false;
  ov.querySelectorAll('.qz-o').forEach(b=>b.onclick=()=>answer(b));};
 const answer=b=>{if(locked)return;locked=true;const x=Q[i],pick=b?b.textContent:null,ok=pick===x.ans;res[i]=ok;if(ok)right++;
  ov.querySelectorAll('.qz-o').forEach(o=>{if(o.textContent===x.ans)o.classList.add('ok');else if(o===b)o.classList.add('no');});
  $('qzW').innerHTML=(ok?'✅ ':b?'❌ ':'⏱ Time! ')+esc(x.why);try{(ok?C.sfxClick:C.sfxClick)();}catch(e){}
  setTimeout(()=>{i++;if(i<Q.length&&tLeft>0)draw();else done();},ok?1100:1900);};
 const done=()=>{clearInterval(tm);for(let k=i;k<Q.length;k++)res[k]=false;C.S.quiz=C.S.quiz||{};const prev=C.S.quiz[id]||0;const gain=Math.max(0,right-prev)*40;
  if(right>prev)C.S.quiz[id]=right;C.save();if(gain){C.gainXP(gain);syncXP();}C.pills&&C.pills();
  const msg=right===N?'PERFECT! You really learned this.':right>=N-1&&right>0?'Great job! Almost perfect.':right>0?'Good start. Replay to learn more!':'Keep going. Read the hints and try again!';
  sheet(`<div class="gh-k">🧠 KNOWLEDGE CHECK · RESULT</div><div class="gh-h">${esc(ch?ch.n:'')}</div><div class="qz-big">${'🧠'.repeat(right)}${'<span style="opacity:.2">🧠</span>'.repeat(N-right)}</div>
  <p class="gh-p" style="text-align:center;font-size:18px"><b>${right} / ${N} correct</b> · ${msg}</p>${gain?`<p class="gh-p" style="text-align:center;color:#ffd24a;font-weight:700">+${gain} XP</p>`:''}
  <div class="gh-row"><button class="gh-btn alt" id="qzShare">📤 SHARE</button><button class="gh-btn" data-close>CONTINUE</button></div>`);delete ov.dataset.lock;
  $('qzShare').onclick=()=>{const tr=ch&&ch.track;shareCard({kicker:(tr?tr.name:'')+' · KNOWLEDGE CHECK',title:ch?ch.n:'',big:right+' / '+N,sub:right===N?'Perfect score! 🧠🧠🧠':'Knowledge check',color:tr?tr.c:'#2f6bff',text:`I scored ${right}/${N} on "${ch?ch.n:''}" in GamingHero, the free game that teaches cybersecurity and AI. Try it!`});};
  if(QQ.length)waitQuiz();};
 const tick=()=>{tLeft-=.25;const t=$('qzT');if(t)t.style.width=Math.max(0,tLeft/TT*100)+'%';if(tLeft<=0){clearInterval(tm);if(!locked)answer(null);}};intro();}
function decorateTrack(){const s=$('s-track');if(!s||!s.classList.contains('on'))return;s.querySelectorAll('.ch[data-c]').forEach(card=>{const id=card.dataset.c,q=(C.S.quiz||{})[id];const a=card.querySelector('.art');if(!a||a.querySelector('.kq')||q==null)return;a.appendChild(el('span','kq','🧠 '+q+'/3'));});}

/* ================= SHARE CARDS ================= */
function loadImg(src){return new Promise(r=>{const i=new Image();i.onload=()=>r(i);i.onerror=()=>r(null);i.src=src;});}
async function makeCard(o){await (document.fonts&&document.fonts.ready);const W=1080,H=1350,cv=document.createElement('canvas');cv.width=W;cv.height=H;const g=cv.getContext('2d');const col=o.color||'#2f6bff';
 const bg=g.createLinearGradient(0,0,0,H);bg.addColorStop(0,'#0a0f26');bg.addColorStop(1,'#04060d');g.fillStyle=bg;g.fillRect(0,0,W,H);
 const gl=g.createRadialGradient(W*.75,H*.55,40,W*.75,H*.55,700);gl.addColorStop(0,col+'88');gl.addColorStop(1,col+'00');g.fillStyle=gl;g.fillRect(0,0,W,H);
 g.strokeStyle='rgba(255,255,255,.05)';g.lineWidth=2;for(let x=0;x<W;x+=60){g.beginPath();g.moveTo(x,0);g.lineTo(x,H);g.stroke();}for(let y=0;y<H;y+=60){g.beginPath();g.moveTo(0,y);g.lineTo(W,y);g.stroke();}
 const hero=await loadImg(C.PT(C.S.hero||'aegis'));if(hero){const hh=860,hw=hero.width*hh/hero.height;g.globalAlpha=.95;g.drawImage(hero,W-hw+80,H-hh-150,hw,hh);g.globalAlpha=1;}
 const fade=g.createLinearGradient(0,0,W*.8,0);fade.addColorStop(0,'rgba(4,6,13,.92)');fade.addColorStop(.6,'rgba(4,6,13,.55)');fade.addColorStop(1,'rgba(4,6,13,0)');g.fillStyle=fade;g.fillRect(0,0,W,H-150);
 // logo
 g.fillStyle='#ffd24a';g.font='900 44px Orb, sans-serif';g.fillText('GAMING',70,120);const lw=g.measureText('GAMING').width;g.fillStyle='#fff';g.fillText('HERO',70+lw,120);
 g.fillStyle=col;g.fillRect(70,150,120,8);
 const wrap=(t,x,y,mw,lh,max)=>{const ws=String(t).split(' ');let line='',n=0;for(const w of ws){const tt=line?line+' '+w:w;if(g.measureText(tt).width>mw&&line){g.fillText(line,x,y);y+=lh;line=w;if(++n>=max-1)break;}else line=tt;}g.fillText(line,x,y);return y;};
 g.fillStyle=col;g.font='700 34px Orb, sans-serif';wrap(o.kicker||'',70,300,880,44,2);
 g.fillStyle='#fff';g.font='900 82px Orb, sans-serif';let y=wrap((o.title||'').toUpperCase(),70,420,620,92,3);
 g.fillStyle='#ffd24a';g.font='900 120px Orb, sans-serif';g.shadowColor='rgba(255,210,74,.5)';g.shadowBlur=30;g.fillText(o.big||'',70,y+170);g.shadowBlur=0;
 g.fillStyle='#c3cce6';g.font='600 44px Raj, sans-serif';wrap(o.sub||'',70,y+250,620,52,3);
 // bottom bar
 g.fillStyle='rgba(255,255,255,.06)';g.fillRect(0,H-150,W,150);g.fillStyle=col;g.fillRect(0,H-150,W,6);
 g.fillStyle='#fff';g.font='700 38px Orb, sans-serif';g.fillText((C.S.name||'Hero')+' · '+(C.H().name||''),70,H-85);
 g.fillStyle='#9fb0d8';g.font='600 32px Raj, sans-serif';g.fillText('Play free: '+SITE.replace('https://',''),70,H-40);
 return new Promise(r=>cv.toBlob(b=>r({blob:b,url:cv.toDataURL('image/png')}),'image/png'));}
async function shareCard(o){sheet(`<div class="gh-k">SHARE</div><div class="gh-h">Making your card…</div>`);const {blob,url}=await makeCard(o);const text=(o.text||'Play GamingHero, the free game that teaches cybersecurity and AI!')+' '+SITE;
 const file=blob?new File([blob],'gaminghero.png',{type:'image/png'}):null;const canFile=!!(file&&navigator.canShare&&navigator.canShare({files:[file]}));
 sheet(`<button class="gh-x" data-close>✕</button><div class="gh-k">SHARE YOUR WIN</div><img class="sh-img" src="${url}" alt="Share card">
  <div class="sh-grid">${canFile?'<button class="sh-main" id="shN">📤 SHARE IMAGE</button>':''}
  <a class="sh-wa" href="https://wa.me/?text=${encodeURIComponent(text)}" target="_blank" rel="noopener">WhatsApp</a>
  <a class="sh-fb" href="https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(SITE)}&quote=${encodeURIComponent(text)}" target="_blank" rel="noopener">Facebook</a>
  <a class="sh-dl" href="${url}" download="gaminghero.png">⬇ SAVE IMAGE</a><button class="sh-cp" id="shC">🔗 COPY LINK</button></div>
  <p class="gh-p" style="font-size:13px;color:#8d95ad;margin-top:10px">Tip: save the image, then post it to your Facebook story or WhatsApp status.</p>`);
 if($('shN'))$('shN').onclick=async()=>{try{await navigator.share({files:[file],text,title:'GamingHero'});}catch(e){}};
 $('shC').onclick=async()=>{try{await navigator.clipboard.writeText(text);C.toast('Link copied!');}catch(e){C.toast(SITE);}};}
function shareHero(){const S=C.S,b=Object.keys(S.done).length,c=Object.keys(S.certs||{}).length,q=Object.values(S.quiz||{}).reduce((a,v)=>a+v,0);
 shareCard({kicker:'MY HERO CARD',title:C.H().name,big:'LV '+C.lvlOf(S.xp),sub:`${S.xp.toLocaleString()} XP · ${b} badges · ${q} 🧠 · ${c} certificates`,color:C.H().c1,text:`I'm level ${C.lvlOf(S.xp)} in GamingHero with ${b} badges! Learn cybersecurity and AI by playing.`});}
function decorateProfile(){const s=$('s-prof');if(!s||!s.classList.contains('on'))return;
 s.querySelectorAll('.cert').forEach(cert=>{if(cert.nextElementSibling&&cert.nextElementSibling.classList.contains('certsh'))return;const tid=cert.id.replace('cert-',''),t=C.TRACKS.find(x=>x.id===tid);if(!t)return;
  const b=el('button','gh-btn certsh','📤 SHARE THIS CERTIFICATE');b.style.maxWidth='420px';b.style.margin='10px auto 24px';b.onclick=()=>shareCard({kicker:'CERTIFICATE · '+t.name,title:t.cert,big:'🏅 EARNED',sub:`${C.S.name} completed every mission in the ${t.name} track. ID ${C.S.certs[tid].id}`,color:t.c,text:`I earned the ${t.cert} certificate in GamingHero! 🏅`});cert.after(b);});
 if(!s.querySelector('.herosh')){const h=s.querySelector('.badges');if(h){const b=el('button','gh-btn alt herosh','📤 SHARE MY HERO CARD');b.style.margin='12px 0';b.onclick=shareHero;h.after(b);}}
 if(!s.querySelector('.mmenu')){const b=el('button','gh-btn alt mmenu','☰ MAIN MENU · SAVE / LOAD GAME FILE');b.style.cssText='margin:30px auto 0;max-width:420px';b.onclick=()=>window.GH_MENU&&window.GH_MENU();s.appendChild(b);}
 if(!s.querySelector('.newg')){const b=el('button','gh-btn alt newg','🔄 START A NEW GAME');b.style.cssText='margin:30px auto 10px;max-width:420px;border-color:rgba(255,59,92,.5);color:#ff8a9b';b.onclick=confirmNew;s.appendChild(b);}
 s.querySelectorAll('.badges .bd:not(.lock)').forEach(bd=>{if(bd.dataset.sh)return;bd.dataset.sh=1;bd.style.cursor='pointer';bd.title='Share this badge';bd.onclick=()=>{const name=bd.querySelector('b').textContent;shareCard({kicker:'BADGE UNLOCKED',title:name,big:'🏅',sub:'Earned by clearing the mission in GamingHero',color:C.H().c1,text:`I unlocked the "${name}" badge in GamingHero!`});};});}


function confirmNew(){sheet(`<button class="gh-x" data-close>✕</button><div class="gh-k">NEW GAME</div><div class="gh-h">Start a new game?</div>
 <p class="gh-p">Your hero, XP, badges, certificates, quiz scores, coins, upgrades and stars <b>on this device</b> will be erased. You will choose a new hero and start from the beginning. This cannot be undone.</p>
 <button class="gh-btn" style="background:#ff3b5c;color:#fff" id="ngYes">YES, START A NEW GAME</button><button class="gh-btn alt" data-close>CANCEL</button>`);
 $('ngYes').onclick=()=>{if(window.GH_RESET)window.GH_RESET();else{['cha_save','gh_arcade','mh_unlocked','gh_lb','gh_lb_pend','gh_lb_local'].forEach(k=>localStorage.removeItem(k));location.href=location.pathname+'?nointro';}};}
/* ================= HOME: ADVENTURES ================= */
function decorateHome(){const tr=$('tracks');if(!tr||!$('s-home').classList.contains('on'))return;let box=$('advHome');
 const html=`<div class="advh-k">⭐ EXTRA · FINAL PROJECTS</div><h2 class="advh-t">🛠️ BONUS ADVENTURES</h2><p class="advh-p">One big "build it yourself" project per track. Secure your own smart home, train and race a robot AI, run an AI creative studio, and win a Red vs Blue AI security card battle. Plays on phone and PC.</p>
 <div class="advh-g">${C.TRACKS.map(t=>{const c=t.ch.find(x=>x.adv&&!x.story);if(!c)return '';const d=C.S.done[c.id];return `<button class="advh-c" style="--c2:${t.c}" data-advh="${c.id}"><span class="advh-a" style="background-image:url(assets/adv/thumb-${c.id}.webp);image-rendering:auto"></span><span class="advh-b"><small>${t.name}</small><b>${esc(c.n)}</b><em>${d?'✔ COMPLETED':'FINAL PROJECT · 3 PHASES'}</em></span></button>`;}).join('')}</div>`;
 const html2=`<div class="advh-k">📖 EXTRA · STORY ADVENTURES</div><h2 class="advh-t">🎬 STORY ADVENTURES</h2><p class="advh-p">Four full stories with 6 stages each. Survive a zombie outbreak (Cybersecurity), save a farm with your own robot (Machine Learning), uncover a haunted graveyard (Generative AI), and protect a neon city (AI Security).</p>
 <div class="advh-g">${C.TRACKS.map(t=>{const c=t.ch.find(x=>x.story);if(!c)return '';const d=C.S.done[c.id];return `<button class="advh-c" style="--c2:${t.c}" data-advh="${c.id}"><span class="advh-a" style="background-image:url(assets/adv/thumb-${c.id}.webp);image-rendering:pixelated"></span><span class="advh-b"><small>${t.name}</small><b>${esc(c.n)}</b><em>${d?'✔ COMPLETED':'6 STAGES · BOSS BATTLE'}</em></span></button>`;}).join('')}</div>`;
 let sb=document.getElementById('storyHome');if(!sb){sb=el('section','advh');sb.id='storyHome';tr.after(sb);}
 if(sb.dataset.h!==html2){sb.dataset.h=html2;sb.innerHTML=html2;sb.querySelectorAll('[data-advh]').forEach(b=>b.onclick=()=>C.openBrief(C.ALLCH.find(c=>c.id===b.dataset.advh)));}
 if(!box){box=el('section','advh');box.id='advHome';(document.getElementById('storyHome')||tr).after(box);}
 if(box.dataset.h!==html){box.dataset.h=html;box.innerHTML=html;box.querySelectorAll('[data-advh]').forEach(b=>b.onclick=()=>C.openBrief(C.ALLCH.find(c=>c.id===b.dataset.advh)));}}
/* ================= GAME MESSAGES ================= */
addEventListener('message',e=>{const d=e.data;if(!d||d.src!=='cq')return;
 if(d.type==='score'){if(d.mode==='endless')submit(d.game,d.score);}
 else if(d.type==='complete'){const id=d.chapter||(C.playing&&C.playing.id);setTimeout(syncXP,800);if(id)setTimeout(()=>{if(lastCheck.id===id&&Date.now()-lastCheck.t<3000)return;queueQuiz(id);},400);}
 else if(d.type==='stagecheck'){stageCheck(d);}
 else if(d.type==='stage'){C.now=Object.assign({},d,{at:Date.now(),pid:C.playing&&C.playing.id});setTimeout(()=>{try{window.__aria&&window.__aria.peek&&window.__aria.peek('stage',d);}catch(e){}},1800);}
 else if(d.type==='lost'){C.now=Object.assign({},d,{at:Date.now(),pid:C.playing&&C.playing.id});setTimeout(()=>{try{window.__aria&&window.__aria.peek&&window.__aria.peek('lost',d);}catch(e){}},1600);}
 else if(d.type==='aria'){if(d.info)C.now=Object.assign({},d.info,{at:Date.now(),pid:C.playing&&C.playing.id});try{window.__aria&&window.__aria.open&&window.__aria.open();}catch(e){}}
 else if(d.type==='share'){const g=Object.values(GAMES).find(x=>x.track===d.track)||{};const tr=C.TRACKS.find(t=>t.id===d.track);
  if(d.mode==='endless')shareCard({kicker:(d.gameTitle||'')+' · ENDLESS',title:d.score>=d.best?'New high score':'High score run',big:(d.score||0).toLocaleString(),sub:`Best: ${(d.best||0).toLocaleString()} points`,color:tr?tr.c:'#2f6bff',text:`I scored ${(d.score||0).toLocaleString()} in ${d.gameTitle} on GamingHero! Can you beat it?`});
  else shareCard({kicker:(d.gameTitle||'')+' · STAGE '+d.stage+(d.win?' CLEARED':''),title:d.stageName||'',big:d.win?'★'.repeat(d.stars)+'☆'.repeat(3-d.stars):'TRY AGAIN',sub:`Score ${(d.score||0).toLocaleString()} · ${tr?tr.name:''}`,color:tr?tr.c:'#2f6bff',text:`I cleared "${d.stageName}" in ${d.gameTitle} on GamingHero with ${d.stars} stars! Learn cybersecurity and AI by playing.`});}});
addEventListener('online',flush);
window.__app={confirmNew,openLB,shareCard,runQuiz,submit,settings,isLow};
})();
