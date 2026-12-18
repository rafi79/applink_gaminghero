/* GamingHero title system: 38-second "PRESS START" cinematic with an original soundtrack (assets/intro/score.mp3), NEXT / SKIP buttons, then a console-style MAIN MENU
   (Continue, New Game, Change Hero, Save Game File, Load Game File, Settings, Exit). */
(function(){
const SAVE_KEYS=['cha_save','gh_arcade','mh_unlocked','gh_lb','gh_lb_pend','gh_lb_local','cha_audio','gh_lowgfx','cha_pro'];
const PROGRESS_KEYS=['cha_save','gh_arcade','mh_unlocked','gh_lb','gh_lb_pend','gh_lb_local'];
const base=location.pathname;
/* erase progress and start a brand-new game (used by the menu and by the app) */
window.GH_RESET=function(){PROGRESS_KEYS.forEach(k=>{try{localStorage.removeItem(k);}catch(e){}});location.href=base+'?newgame=1';};
window.GH_MENU=function(){location.href=base+'?menu=1';};
const Q=new URLSearchParams(location.search);
if(Q.has('nointro')||Q.has('newgame'))return;
const HEROES=[['aegis','AEGIS','The Shield of Hope','#2f6bff'],['nightwatch','NIGHTWATCH','Guardian of the Dark Web','#7b4dff'],['volt','VOLT','Faster than Malware','#ffb300'],['phoenix','PHOENIX','Rises After Every Breach','#ff4d2e'],
 ['cipher','CIPHER','Master of Secrets','#14c38e'],['titan','TITAN','The Unbreakable Wall','#8a94a8'],['frost','FROST','Cool Under Attack','#2ec8ff'],['nova','NOVA','The Star That Never Fades','#ff3fa4']];
const COL=Object.fromEntries(HEROES.map(h=>[h[0],h[3]]));
const LS=k=>{try{return JSON.parse(localStorage.getItem(k)||'null');}catch(e){return null;}};
let save=LS('cha_save');const back=!!(save&&save.hero);
const toMenu=Q.has('menu')||sessionStorage.getItem('gh_seen_cine')==='1';
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const lvlOf=xp=>Math.floor(Math.sqrt((xp||0)/150))+1;

/* ---------------- styles ---------------- */
const css=`
#gtitle{position:fixed;inset:0;z-index:300;overflow:hidden;background:#020308;color:#fff;font-family:Raj,Rajdhani,system-ui,sans-serif;user-select:none;-webkit-tap-highlight-color:transparent}
:where(#gtitle) button{font:inherit;color:inherit;border:0;background:none;cursor:pointer}
/* cinematic */
.gc{position:absolute;inset:0;cursor:pointer}
.gc .sc{position:absolute;inset:0;opacity:0;transition:opacity .5s}
.gc .sc.on{opacity:1}
.gc .sc .im{position:absolute;inset:-8%;background:center/cover no-repeat;transform:scale(1.15);transition:transform 2.2s cubic-bezier(.2,.7,.2,1)}
.gc .sc.on .im{transform:scale(1.02)}
.gc .sc .dk{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 50%,rgba(2,3,8,.2),rgba(2,3,8,.85)),linear-gradient(0deg,rgba(2,3,8,.9),transparent 50%)}
.gc .cap{position:absolute;left:6%;right:6%;bottom:16%;text-align:center;font:900 clamp(22px,4.6vw,52px) Orb,Orbitron,sans-serif;line-height:1.1;letter-spacing:.02em;text-shadow:0 4px 0 #000,0 0 30px rgba(0,0,0,.9);opacity:0;transform:translateY(24px);transition:all .55s cubic-bezier(.2,1.3,.4,1)}
.gc .sc.on .cap{opacity:1;transform:none}
.gc .cap small{display:block;font:700 clamp(11px,1.5vw,15px) Orb,Orbitron,sans-serif;letter-spacing:.3em;color:#ffd24a;margin-bottom:10px}
.gc .cap em{font-style:normal;color:#ff3b5c}.gc .cap i{font-style:normal;color:#ffd24a}
.gc .s2 .im{filter:hue-rotate(-30deg) saturate(1.4)}
.gc .s2.on .im{animation:gglitch .25s steps(2) 6}
@keyframes gglitch{50%{transform:translate(6px,-3px) scale(1.04);filter:hue-rotate(60deg) saturate(2)}}
.gc .sh .row{position:absolute;left:50%;bottom:-4%;transform:translateX(-50%);display:flex;width:min(1300px,130vw);align-items:flex-end}
.gc .sh .row img{flex:1;min-width:0;margin:0 -2%;filter:brightness(0) drop-shadow(0 0 14px var(--c));opacity:0;transform:translateY(30%);transition:all .6s cubic-bezier(.2,1.3,.4,1)}
.gc .sh.on .row img{opacity:1;transform:none;filter:brightness(.15) drop-shadow(0 0 16px var(--c))}
.gc .sh.lit .row img{filter:brightness(1) drop-shadow(0 0 18px var(--c));transition:filter .4s}
.gc .sh{justify-content:flex-start;padding-top:calc(9vh + env(safe-area-inset-top,0px))}
.gc .sl{padding:0;display:flex;align-items:center;justify-content:center;flex-direction:column;background:radial-gradient(ellipse at 50% 45%,#102154,#020308 70%)}
.gc .sl .lg{font:900 clamp(44px,10vw,124px) Orb,Orbitron,sans-serif;letter-spacing:.04em;transform:scale(3);opacity:0;transition:all .45s cubic-bezier(.2,1.4,.3,1);text-shadow:0 0 30px rgba(47,107,255,.9),0 6px 0 #000}
.gc .sl .lg b{color:#ffd24a;text-shadow:0 0 30px rgba(255,210,74,.9),0 6px 0 #000}
.gc .sl.on .lg{transform:scale(1);opacity:1}
.gc .sl .tg{margin-top:12px;font:700 clamp(14px,2.2vw,22px) Raj,Rajdhani,sans-serif;color:#dfe8ff;opacity:0;transition:opacity .5s .4s}
.gc .sl.on .tg{opacity:1}
.gc .bar{position:absolute;left:0;bottom:0;height:4px;background:linear-gradient(90deg,#2f6bff,#ffd24a);width:0}
.gc .skip,.gc .snd{position:absolute;top:calc(14px + env(safe-area-inset-top,0px));z-index:5;font:700 11px Orb,Orbitron,sans-serif;letter-spacing:.14em;padding:9px 14px;border-radius:999px;border:1px solid rgba(255,255,255,.3);background:rgba(0,0,0,.45)}
.gc .skip{right:14px}.gc .snd{left:14px}
.gflash{position:absolute;inset:0;background:#fff;pointer-events:none;opacity:0;z-index:4}
/* why panel */
@font-face{font-family:Russo;src:url(assets/fonts/russo-one-latin-400-normal.woff2) format('woff2');font-display:swap}
@font-face{font-family:Chakra;src:url(assets/fonts/chakra-petch-latin-500-normal.woff2) format('woff2');font-weight:500;font-display:swap}
@font-face{font-family:Chakra;src:url(assets/fonts/chakra-petch-latin-700-normal.woff2) format('woff2');font-weight:700;font-display:swap}
/* "WHY PLAY" panel v2: clean glass cards + custom line icons */
.gp .bx.wp{max-width:760px;padding:26px;background:radial-gradient(ellipse 80% 50% at 50% 0%,rgba(90,110,255,.22),transparent 70%),#070b1d;border:1px solid rgba(140,160,255,.22);font-family:Chakra,Rajdhani,sans-serif;letter-spacing:normal}
.wp .kk{display:flex;align-items:center;gap:10px;font:700 11.5px Chakra,sans-serif;letter-spacing:.26em;color:#8ea2ff;text-transform:uppercase}
.wp .kk i{display:inline-block;width:6px;height:6px;border-radius:50%;background:#ffd24a;box-shadow:0 0 10px #ffd24a}
.wp h2{margin:10px 0 12px;font:400 clamp(26px,4.4vw,38px)/1.1 Russo,Orbitron,sans-serif;color:#fff;letter-spacing:.005em}
.wp h2 em{font-style:normal;background:linear-gradient(90deg,#ffd24a,#ff9a3c);-webkit-background-clip:text;background-clip:text;color:transparent}
.wp p.lead{margin:0;font:500 16px/1.6 Chakra,sans-serif;color:#aab4d6}
.wp p.lead b{color:#fff;font-weight:700}
.wp .ic{flex:none;display:grid;place-items:center;width:50px;height:50px;border-radius:15px;color:var(--c);background:linear-gradient(145deg,color-mix(in srgb,var(--c) 26%,transparent),color-mix(in srgb,var(--c) 6%,transparent));box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--c) 45%,transparent),0 8px 24px -8px color-mix(in srgb,var(--c) 70%,transparent)}
.wp .ic svg{width:26px;height:26px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;filter:drop-shadow(0 0 6px color-mix(in srgb,var(--c) 80%,transparent))}
.wp .perks{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:20px}
.wp .pk{position:relative;padding:18px;border-radius:18px;background:linear-gradient(180deg,rgba(255,255,255,.045),rgba(255,255,255,.015));border:1px solid rgba(255,255,255,.08);overflow:hidden;animation:wpIn .55s cubic-bezier(.2,1,.3,1) both;animation-delay:var(--d);transition:transform .2s,border-color .2s}
.wp .pk:before{content:'';position:absolute;left:18px;right:18px;top:0;height:2px;border-radius:2px;background:linear-gradient(90deg,transparent,var(--c),transparent)}
.wp .pk:after{content:'';position:absolute;right:-40px;top:-40px;width:120px;height:120px;border-radius:50%;background:radial-gradient(circle,color-mix(in srgb,var(--c) 30%,transparent),transparent 70%);pointer-events:none}
.wp .pk:hover{transform:translateY(-2px);border-color:color-mix(in srgb,var(--c) 50%,transparent)}
@keyframes wpIn{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
.wp .pk .top{display:flex;align-items:center;gap:14px}
.wp .pk small{display:block;font:700 10.5px Chakra,sans-serif;letter-spacing:.22em;color:var(--c);text-transform:uppercase}
.wp .pk b{display:block;margin-top:2px;font:700 17px/1.2 Chakra,sans-serif;color:#fff}
.wp .pk p{margin:12px 0 0;font:500 14.5px/1.55 Chakra,sans-serif;color:#9fa9cc}
.wp .wsec{margin-top:26px}
.wp .tracks4{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-top:12px}
.wp .tr{display:flex;flex-direction:column;align-items:center;gap:10px;padding:16px 8px 14px;border-radius:16px;text-align:center;background:linear-gradient(180deg,color-mix(in srgb,var(--c) 14%,transparent),rgba(255,255,255,.015));border:1px solid color-mix(in srgb,var(--c) 30%,transparent)}
.wp .tr b{font:700 13px/1.2 Chakra,sans-serif;color:#e8ecff}
.wp .tr .ic{width:44px;height:44px;border-radius:13px}.wp .tr .ic svg{width:23px;height:23px}
.wp .quest{list-style:none;margin:12px 0 0;padding:0;display:grid;grid-template-columns:1fr 1fr;gap:10px}
.wp .quest li{display:flex;align-items:center;gap:12px;padding:12px;border-radius:14px;background:rgba(255,255,255,.03);border:1px solid rgba(255,255,255,.07);font:500 14.5px/1.4 Chakra,sans-serif;color:#9fa9cc}
.wp .quest li b{color:#fff;font-weight:700;display:block}
.wp .quest .ic{width:40px;height:40px;border-radius:12px;position:relative}.wp .quest .ic svg{width:21px;height:21px}
.wp .quest .ic em{position:absolute;right:-6px;top:-6px;width:18px;height:18px;border-radius:50%;display:grid;place-items:center;font:700 10px Chakra,sans-serif;font-style:normal;color:#071022;background:#ffd24a}
.wp .who{margin-top:12px;display:flex;align-items:center;gap:14px;padding:14px 16px;border-radius:16px;background:linear-gradient(90deg,rgba(255,95,191,.12),rgba(255,255,255,.02));border:1px solid rgba(255,95,191,.25);font:500 15px/1.5 Chakra,sans-serif;color:#c6cdea}
.wp .who b{color:#fff}
.wp .b{font:700 15px Chakra,sans-serif;letter-spacing:.14em;border-radius:14px}
@media (max-width:560px){.wp .perks,.wp .quest{grid-template-columns:1fr}.wp .tracks4{grid-template-columns:repeat(2,1fr)}.gp .bx.wp{padding:20px}}
/* teach-through-play scenes */
.gc .sb{background:radial-gradient(ellipse at 50% 40%,#1b1f2b,#06070b 75%)}
.gc .sb .books{position:relative;display:flex;gap:clamp(6px,2vw,18px);align-items:flex-end;margin-bottom:30px}.gc .sb .books span{filter:grayscale(1) brightness(.8)}
.gc .sb .books span{font-size:clamp(46px,9vw,96px);opacity:0;transform:translateY(-40px) rotate(-8deg);transition:all .45s cubic-bezier(.3,1.5,.5,1)}
.gc .sb.on .books span{opacity:1;transform:none}
.gc .sb.on .books span:nth-child(2){transition-delay:.12s}.gc .sb.on .books span:nth-child(3){transition-delay:.24s}.gc .sb.on .books span:nth-child(4){transition-delay:.4s}

.gc .sb .x{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;pointer-events:none}
.gc .sb .x b{font:900 clamp(110px,18vw,210px) Orb,Orbitron,sans-serif;color:#ff3b5c;opacity:0;transform:scale(2.4);transition:all .35s cubic-bezier(.2,1.4,.3,1);text-shadow:0 0 40px rgba(255,59,92,.7)}
.gc .sb.no .x b{opacity:.9;transform:scale(1)}
.gc .sb.no .books span{filter:grayscale(1) brightness(.35)}
.gc .sg{background:radial-gradient(ellipse at 50% 45%,#2a1260,#06070b 72%)}
.gc .sg .tiles{display:grid;grid-template-columns:repeat(5,1fr);gap:clamp(6px,1.5vw,16px);width:min(980px,94vw);margin-bottom:28px}
.gc .sg .t{padding:clamp(10px,2vw,20px) 6px;border-radius:16px;text-align:center;background:linear-gradient(180deg,color-mix(in srgb,var(--c) 45%,#0b1024),#0b1024);border:2px solid var(--c);box-shadow:0 0 30px color-mix(in srgb,var(--c) 45%,transparent);opacity:0;transform:scale(.3) rotate(-10deg);transition:all .45s cubic-bezier(.2,1.6,.4,1)}
.gc .sg.on .t{opacity:1;transform:none}
.gc .sg .t i{display:block;font-style:normal;font-size:clamp(30px,6vw,58px)}
.gc .sg .t b{display:block;font:900 clamp(9px,1.3vw,14px) Orb,Orbitron,sans-serif;letter-spacing:.06em;margin-top:6px;line-height:1.15}
.gc .sk{background:radial-gradient(ellipse at 50% 45%,#0b3a2c,#06070b 72%)}
.gc .sk .chips{display:flex;flex-direction:column;gap:12px;align-items:center;margin-bottom:26px;padding:0 4%}
.gc .sk .chips span{font:900 clamp(15px,2.6vw,28px) Orb,Orbitron,sans-serif;padding:12px 22px;border-radius:999px;background:rgba(43,229,143,.12);border:2px solid #2be58f;opacity:0;transform:translateX(-60px);transition:all .45s cubic-bezier(.2,1.4,.4,1);text-align:center}
.gc .sk.on .chips span{opacity:1;transform:none}
.gc .sk .chips span:nth-child(2){transition-delay:.35s}.gc .sk .chips span:nth-child(3){transition-delay:.7s}
.gc .sl .tg2{margin-top:10px;font:900 clamp(15px,2.6vw,28px) Orb,Orbitron,sans-serif;color:#ffd24a;letter-spacing:.12em;opacity:0;transition:opacity .5s .8s;text-align:center;padding:0 4%}
.gc .sl.on .tg2{opacity:1}
/* gorgeous story captions */
.gc .sc{display:flex;flex-direction:column;align-items:center;justify-content:flex-end;padding:0 4% calc(7vh + env(safe-area-inset-bottom,0px))}
.gc .vis{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;width:100%;min-height:0}
.story{position:relative;z-index:2;display:flex;align-items:stretch;width:min(1060px,96vw);border-radius:22px;background:linear-gradient(135deg,rgba(8,12,32,.9),rgba(8,12,32,.74));border:1px solid color-mix(in srgb,var(--c) 55%,transparent);box-shadow:0 0 0 1px rgba(255,255,255,.04) inset,0 20px 60px rgba(0,0,0,.6),0 0 50px color-mix(in srgb,var(--c) 30%,transparent);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);opacity:0;transform:translateY(40px) scale(.96);transition:all .6s cubic-bezier(.2,1.3,.4,1)}
.sc.on .story{opacity:1;transform:none}
.story:before,.story:after{content:'';position:absolute;width:26px;height:26px;border:3px solid var(--c);filter:drop-shadow(0 0 6px var(--c))}
.story:before{left:-6px;top:-6px;border-right:0;border-bottom:0;border-radius:10px 0 0 0}.story:after{right:-6px;bottom:-6px;border-left:0;border-top:0;border-radius:0 0 10px 0}
.story .shine{position:absolute;inset:0;border-radius:22px;overflow:hidden;pointer-events:none}
.story .shine:after{content:'';position:absolute;top:0;bottom:0;width:30%;left:-40%;background:linear-gradient(90deg,transparent,rgba(255,255,255,.12),transparent);transform:skewX(-20deg)}
.sc.on .story .shine:after{animation:sshine 1.6s .5s ease-out}
@keyframes sshine{to{left:130%}}
.sp{position:relative;flex:none;width:clamp(96px,13vw,170px);margin:-34px 0 0 14px;display:flex;flex-direction:column;align-items:center}
.sp .ph{position:relative;width:100%;aspect-ratio:.78;border-radius:18px 18px 14px 14px;overflow:hidden;background:radial-gradient(ellipse at 50% 30%,color-mix(in srgb,var(--c) 70%,#000),#05070f 75%);border:2px solid var(--c);box-shadow:0 0 26px var(--c),0 10px 26px rgba(0,0,0,.6)}
.sp .ph img{position:absolute;left:50%;top:4%;width:150%;transform:translateX(-50%) translateY(20px) scale(1.05);opacity:0;transition:all .7s .15s cubic-bezier(.2,1.2,.4,1);filter:drop-shadow(0 0 12px var(--c))}
.sc.on .sp .ph img{transform:translateX(-50%);opacity:1}
.sp .ph:after{content:'';position:absolute;inset:0;background:repeating-linear-gradient(0deg,rgba(255,255,255,.04) 0 2px,transparent 2px 4px)}
.sp .nm{margin:8px 0 12px;display:flex;align-items:center;gap:6px;font:900 clamp(10px,1.2vw,13px) Orb,Orbitron,sans-serif;letter-spacing:.14em;color:#fff;padding:5px 10px;border-radius:999px;background:color-mix(in srgb,var(--c) 30%,#05070f);border:1px solid var(--c);white-space:nowrap}
.sp .eq{display:inline-flex;gap:2px;align-items:flex-end;height:10px}.sp .eq i{width:2px;background:#fff;border-radius:2px;animation:seq .5s ease-in-out infinite alternate}
.sp .eq i:nth-child(2){animation-delay:.15s}.sp .eq i:nth-child(3){animation-delay:.3s}
@keyframes seq{from{height:2px}to{height:10px}}
.sbx{flex:1;min-width:0;padding:clamp(14px,2.2vw,26px) clamp(16px,2.6vw,30px)}
.kick{display:inline-flex;align-items:center;gap:8px;font:900 clamp(10px,1.2vw,13px) Orb,Orbitron,sans-serif;letter-spacing:.24em;color:var(--c);padding:6px 12px;border-radius:999px;background:color-mix(in srgb,var(--c) 14%,transparent);border:1px solid color-mix(in srgb,var(--c) 50%,transparent);margin-bottom:12px}
.kick i{font-style:normal;font-size:1.4em;letter-spacing:0}
.hl{font:900 clamp(20px,3.2vw,40px) Orb,Orbitron,sans-serif;line-height:1.25;letter-spacing:.01em;color:#fff;text-shadow:0 3px 0 rgba(0,0,0,.6)}
.hl .w{display:inline-block;opacity:0;transform:translateY(16px);filter:blur(6px)}
.sc.on .hl .w{animation:win .5s cubic-bezier(.2,1.3,.4,1) forwards}
@keyframes win{to{opacity:1;transform:none;filter:none}}
.tag{display:inline-flex;align-items:center;gap:.25em;padding:.04em .4em .08em;margin:.06em 0;border-radius:.4em;font-size:.9em;white-space:nowrap}
.tag i{font-style:normal;font-size:.9em}
.tag.r{color:#fff;background:linear-gradient(135deg,#ff3b5c,#b3123a);box-shadow:0 0 18px rgba(255,59,92,.55)}
.tag.g{color:#071022;background:linear-gradient(135deg,#ffe27a,#ffb300);box-shadow:0 0 20px rgba(255,210,74,.6);text-shadow:none}
.sub{margin-top:10px;font:700 clamp(14px,1.8vw,20px) Raj,Rajdhani,sans-serif;color:#c9d3f0;opacity:0;transition:opacity .5s 1.1s}
.sc.on .sub{opacity:1}
/* slower cinematic (v2): letterbox, slow camera, longer crossfades, sub-titles stay readable */
.gc .sc{transition:opacity 1.1s ease}
.gc .sc .im{transform:scale(1.18);transition:transform 6s cubic-bezier(.25,.6,.3,1)}
.gc .sc.on .im{transform:scale(1.02) translateX(-1.5%)}
.gc:before,.gc:after{content:'';position:absolute;left:0;right:0;height:7vh;background:#000;z-index:5;pointer-events:none;animation:lbox 1.2s ease-out both}
.gc:before{top:0}.gc:after{bottom:0;transform-origin:bottom}
@keyframes lbox{from{height:0}to{height:7vh}}
.gc .vig{position:absolute;inset:0;z-index:4;pointer-events:none;background:radial-gradient(ellipse at 50% 50%,transparent 55%,rgba(0,0,0,.65));}
.sc.on .hl .w{animation:win .8s cubic-bezier(.2,1.2,.4,1) forwards}
.sub{transition:opacity .9s 1.9s}
.sc.on .story{transition:opacity .9s .3s,transform 1.1s cubic-bezier(.2,1,.3,1) .3s}
.gc .sk .chips span{transition:all .7s cubic-bezier(.2,1.3,.4,1)}
.gc .sk .chips span:nth-child(2){transition-delay:.9s}
.gc .sk .chips span:nth-child(3){transition-delay:1.8s}
.gc .sl .lg{transition:all .9s cubic-bezier(.2,1.3,.3,1)}
.gc .sl .tg{transition:opacity .9s 1s}
.gc .next{position:absolute;z-index:7;top:calc(14px + env(safe-area-inset-top,0px));right:calc(96px + env(safe-area-inset-right,0px));font:700 11px Orb,Orbitron,sans-serif;letter-spacing:.14em;color:#fff;background:linear-gradient(135deg,rgba(47,107,255,.75),rgba(124,92,255,.75));border:1px solid rgba(200,210,255,.6);border-radius:999px;padding:9px 14px;cursor:pointer}
.gc .dots{position:absolute;z-index:7;left:50%;transform:translateX(-50%);top:calc(7vh + 10px);display:flex;gap:7px}
.gc .dots i{width:8px;height:8px;border-radius:50%;background:rgba(255,255,255,.3);transition:all .4s}.gc .dots i.on{background:#ffd24a;width:22px;border-radius:5px}
body:has(.gc) #ariaBtn,body:has(.gc) #ariaPeek{display:none!important}
/* cinematic v3: start gate, opening card, particles, grain, flare, hero light-ups, logo shockwave */
.gc .pts{position:absolute;inset:0;z-index:3;pointer-events:none;mix-blend-mode:screen}
.gc .grain{position:absolute;inset:-50%;z-index:4;pointer-events:none;opacity:.07;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");animation:grain .5s steps(4) infinite}
@keyframes grain{0%{transform:translate(0,0)}25%{transform:translate(-3%,2%)}50%{transform:translate(2%,-3%)}75%{transform:translate(-2%,-1%)}}
.gc .flare{position:absolute;inset:0;z-index:4;pointer-events:none;background:linear-gradient(105deg,transparent 35%,rgba(255,255,255,.18) 48%,rgba(160,200,255,.35) 50%,rgba(255,255,255,.18) 52%,transparent 65%);transform:translateX(-120%);mix-blend-mode:screen}
.gc .flare.go{animation:flr 1.4s cubic-bezier(.3,.6,.2,1)}
@keyframes flr{to{transform:translateX(120%)}}
.gc .sop{display:flex;flex-direction:column;align-items:center;justify-content:center;background:radial-gradient(ellipse at 50% 50%,#0b1430,#000 70%)}
.gc .sop .tm{font:900 clamp(30px,7vw,74px) Orb,Orbitron,sans-serif;color:#fff;letter-spacing:.06em;opacity:0;filter:blur(10px);text-shadow:0 0 30px rgba(120,170,255,.8)}
.gc .sop.on .tm{animation:tmIn 2.6s cubic-bezier(.2,.8,.2,1) .3s forwards}
@keyframes tmIn{0%{opacity:0;letter-spacing:.9em;filter:blur(10px)}60%{opacity:1;filter:blur(0)}100%{opacity:1;letter-spacing:.22em;filter:blur(0)}}
.gc .sop .pr{margin-top:14px;font:700 clamp(12px,2vw,18px) Orb,Orbitron,sans-serif;letter-spacing:.8em;color:#9fb6ff;opacity:0;transition:opacity 1s 1.6s}
.gc .sop.on .pr{opacity:1}
.gc .sop .aq{position:absolute;bottom:calc(7vh + 26px);font:700 11px Orb,Orbitron,sans-serif;letter-spacing:.3em;color:rgba(255,255,255,.4);opacity:0;transition:opacity 1s 2s}
.gc .sop.on .aq{opacity:1}
.gc .sop .streak{position:absolute;left:-20%;right:-20%;top:50%;height:2px;background:linear-gradient(90deg,transparent,#7fb0ff,#fff,#7fb0ff,transparent);opacity:0;transform:scaleX(0)}
.gc .sop.on .streak{animation:strk 2.4s ease-out .1s forwards}
@keyframes strk{0%{opacity:0;transform:scaleX(0)}30%{opacity:1;transform:scaleX(1)}100%{opacity:0;transform:scaleX(1.2) translateY(60px)}}
.gc .s2.on .hl{animation:rgb 1.6s steps(2) 2}
@keyframes rgb{0%,100%{text-shadow:none}50%{text-shadow:3px 0 rgba(255,0,80,.8),-3px 0 rgba(0,230,255,.8)}}
.gc .sh .row img.lt{filter:brightness(1.05) drop-shadow(0 0 22px var(--c)) !important;transform:translateY(-3%) scale(1.04) !important;transition:all .35s cubic-bezier(.2,1.4,.4,1) !important}
.gc .sl .shock{position:absolute;left:50%;top:45%;width:20px;height:20px;margin:-10px 0 0 -10px;border-radius:50%;border:3px solid rgba(160,200,255,.9);opacity:0;pointer-events:none}
.gc .sl.on .shock{animation:shk 1.4s cubic-bezier(.1,.7,.2,1) forwards}
@keyframes shk{0%{opacity:1;transform:scale(1)}100%{opacity:0;transform:scale(80);border-width:1px}}
.gc .sl .lg{position:relative}
.gc .sl.on .lg{animation:lgShine 2.4s ease-in-out 1.2s infinite}
@keyframes lgShine{0%,60%,100%{filter:brightness(1)}30%{filter:brightness(1.6) drop-shadow(0 0 24px #9fd0ff)}}
.gc .gstart{position:absolute;inset:0;z-index:20;display:flex;align-items:center;justify-content:center;background:radial-gradient(ellipse at 50% 45%,#0d1838,#000 72%);transition:opacity .8s,visibility .8s}
.gc .gstart.gone{opacity:0;visibility:hidden}
.gc .gs-in{display:flex;flex-direction:column;align-items:center;gap:18px;text-align:center;padding:20px}
.gc .gs-logo{font:900 clamp(38px,9vw,96px) Orb,Orbitron,sans-serif;color:#fff;letter-spacing:.04em;text-shadow:0 0 30px rgba(47,107,255,.9),0 6px 0 #000;animation:gsPulse 2.6s ease-in-out infinite}
.gc .gs-logo b{color:#ffd24a}
@keyframes gsPulse{50%{text-shadow:0 0 50px rgba(47,107,255,1),0 6px 0 #000}}
.gc .gs-go{font:900 clamp(16px,2.6vw,22px) Orb,Orbitron,sans-serif;letter-spacing:.14em;color:#1a1000;background:linear-gradient(135deg,#ffd24a,#ff9a2e);border:0;border-radius:999px;padding:16px 34px;box-shadow:0 0 34px rgba(255,190,60,.6);cursor:pointer;animation:gsBtn 1.4s ease-in-out infinite}
@keyframes gsBtn{50%{transform:scale(1.06);box-shadow:0 0 54px rgba(255,190,60,.9)}}
.gc .gs-h{font:700 14px Raj,Rajdhani,sans-serif;color:#b9c6ee;letter-spacing:.06em}
.gc .sh .row{top:calc(15vh + env(safe-area-inset-top,0px));bottom:auto;width:min(1150px,96vw);display:grid;grid-template-columns:repeat(8,1fr);gap:0 1%;align-items:end}
.gc .sh .row img{width:100%;height:auto;margin:0;flex:none}
@media (max-width:760px){.gc .sh .row{grid-template-columns:repeat(4,1fr);gap:8px 4%;width:88vw;top:calc(11vh + env(safe-area-inset-top,0px))}.gc .sh .row img{max-height:27vh;object-fit:contain}}
.gc .sc.sl{justify-content:center;padding-bottom:calc(7vh + 20px)}
@media (max-width:760px){.gc .sl .duo img{height:52%;bottom:auto;top:12%}.gc .sl.on .duo img:first-child,.gc .sl.on .duo img:last-child{opacity:.5}}
.gc .gs-skip{background:none;border:0;color:rgba(255,255,255,.55);font:700 12px Orb,Orbitron,sans-serif;letter-spacing:.14em;cursor:pointer;margin-top:6px}

.gc .skip,.gc .snd{z-index:7}
.sub b{color:#fff}
.story.solo{justify-content:center;text-align:center;width:min(900px,94vw)}.story.solo .sbx{padding:18px 26px}
@media (max-width:760px){.story{flex-direction:column;align-items:center;text-align:center}.sp{margin:-60px 0 0;width:104px}.sp .nm{margin:6px 0 0}.sbx{padding:12px 16px 18px}.hl{font-size:clamp(18px,5.4vw,26px)}.kick{margin-bottom:8px;letter-spacing:.16em}}
.gc .sl .duo{position:absolute;inset:0;pointer-events:none}
.gc .sl .duo img{position:absolute;bottom:-6%;height:78%;opacity:0;transition:all .8s .25s cubic-bezier(.2,1.2,.4,1)}
.gc .sl .duo img:first-child{left:2%;transform:translateX(-60px);filter:drop-shadow(0 0 22px #2ec8ff)}
.gc .sl .duo img:last-child{right:2%;transform:translateX(60px) scaleX(-1);filter:drop-shadow(0 0 22px #ff4d2e)}
.gc .sl.on .duo img:first-child{opacity:.95;transform:none}.gc .sl.on .duo img:last-child{opacity:.95;transform:scaleX(-1)}
.gc .sl .lg,.gc .sl .tg,.gc .sl .tg2,.gc .sl .tchips{position:relative;z-index:2}
.gc .sl .tchips{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;margin-top:16px;padding:0 4%}
.gc .sl .tchips span{font:900 clamp(10px,1.3vw,13px) Orb,Orbitron,sans-serif;letter-spacing:.08em;padding:8px 13px;border-radius:999px;border:1px solid var(--c);background:color-mix(in srgb,var(--c) 22%,#05070f);box-shadow:0 0 16px color-mix(in srgb,var(--c) 45%,transparent);opacity:0;transform:translateY(14px);transition:all .45s cubic-bezier(.2,1.5,.4,1)}
.gc .sl.on .tchips span{opacity:1;transform:none}
.gc .sl.on .tchips span:nth-child(1){transition-delay:.9s}.gc .sl.on .tchips span:nth-child(2){transition-delay:1s}.gc .sl.on .tchips span:nth-child(3){transition-delay:1.1s}.gc .sl.on .tchips span:nth-child(4){transition-delay:1.2s}
@media (max-width:760px){.gc .sl .duo img{height:30%;bottom:2%}.gc .sl.on .duo img:first-child,.gc .sl.on .duo img:last-child{opacity:.6}}
/* main menu */
.gm{position:absolute;inset:0;opacity:0;transition:opacity .6s}
.gm.on{opacity:1}
.gm .bg{position:absolute;inset:-5%;background:url(assets/intro/moon.webp) center/cover no-repeat;image-rendering:pixelated;animation:gkb 40s ease-in-out infinite alternate}
@keyframes gkb{to{transform:scale(1.08) translate(-1.5%,-1%)}}
.gm .shd{position:absolute;inset:0;background:linear-gradient(90deg,rgba(2,3,8,.92) 0%,rgba(2,3,8,.55) 42%,rgba(2,3,8,.1) 75%),linear-gradient(0deg,rgba(2,3,8,.85),transparent 40%)}
.gm canvas{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.gm .hero{position:absolute;right:4%;bottom:-2%;height:92%;max-height:900px;pointer-events:none;display:flex;align-items:flex-end}
.gm .hero img{height:100%;filter:drop-shadow(0 0 26px var(--hc)) drop-shadow(0 18px 30px rgba(0,0,0,.8));animation:gbob 3.4s ease-in-out infinite;transform-origin:bottom}
.gm .hero:after{content:'';position:absolute;left:10%;right:10%;bottom:0;height:18%;background:radial-gradient(ellipse at 50% 100%,var(--hc),transparent 70%);opacity:.6;filter:blur(10px)}
@keyframes gbob{50%{transform:translateY(-8px)}}
.gm .side{position:absolute;left:max(5%,calc(env(safe-area-inset-left,0px) + 16px));top:0;bottom:0;width:min(440px,92vw);display:flex;flex-direction:column;justify-content:center;gap:4px;padding:20px 0}
.gm .logo{font:900 clamp(34px,5vw,58px) Orb,Orbitron,sans-serif;letter-spacing:.04em;line-height:1;text-shadow:0 0 24px rgba(47,107,255,.8),0 5px 0 #000;margin-bottom:4px}
.gm .logo b{color:#ffd24a;text-shadow:0 0 24px rgba(255,210,74,.8),0 5px 0 #000}
.gm .tag{font-size:16px;color:#c3cce6;margin-bottom:14px;white-space:normal;overflow-wrap:break-word;max-width:min(560px,92vw)}
.gm .card{display:flex;gap:12px;align-items:center;padding:10px 12px;margin-bottom:12px;border-radius:14px;background:rgba(6,10,26,.72);border:1px solid rgba(255,255,255,.12);backdrop-filter:blur(6px)}
.gm .card img{width:52px;height:52px;border-radius:50%;object-fit:cover;object-position:top;background:#111;border:2px solid var(--hc)}
.gm .card b{display:block;font:900 15px Orb,Orbitron,sans-serif}.gm .card span{font-size:14px;color:#9fb0d8}
.gm .mi{position:relative;display:flex;align-items:center;gap:14px;width:100%;text-align:left;padding:12px 16px;font:900 clamp(15px,2vw,19px) Orb,Orbitron,sans-serif;letter-spacing:.1em;color:#cfd8f5;border-radius:12px;transition:all .15s}
.gm .mi i{font-style:normal;width:28px;text-align:center;font-size:20px;display:grid;place-items:center}.gm .mi i .ghi{width:22px;height:22px;color:#9fb0e6;transition:color .15s,filter .15s}.gm .mi.sel i .ghi{color:#1a1000}.gm .mi:not(.sel):hover i .ghi{color:#ffd24a;filter:drop-shadow(0 0 6px rgba(255,210,74,.6))}
.gm .mi small{margin-left:auto;font:600 13px Raj,Rajdhani,sans-serif;letter-spacing:0;color:#8d95ad}
.gm .mi.sel,.gm .mi:hover{color:#071022;background:linear-gradient(90deg,#ffd24a,#ffb300);transform:translateX(8px);box-shadow:0 0 24px rgba(255,210,74,.35)}
.gm .mi.sel small,.gm .mi:hover small{color:#3a2a00}
.gm .mi .alk{margin-left:auto;display:inline-flex;align-items:center;padding:3px 7px;border-radius:7px;background:#fff;box-shadow:0 1px 6px rgba(0,0,0,.4)}.gm .mi .alk img{height:17px;width:auto;display:block}
.gm .mi.sel:before{content:'▶';position:absolute;left:-18px;color:#ffd24a;font-size:14px}
.gm .mi[disabled]{opacity:.35;pointer-events:none}
.gm .ver{position:absolute;right:14px;bottom:calc(10px + env(safe-area-inset-bottom,0px));font-size:11px;color:rgba(255,255,255,.4)}
/* panels */
.gp{position:absolute;inset:0;z-index:8;display:none;align-items:center;justify-content:center;padding:14px;background:rgba(2,3,8,.75);backdrop-filter:blur(4px)}
.gp.on{display:flex}
.gp .bx{width:100%;max-width:640px;max-height:100%;overflow:auto;padding:22px;border-radius:18px;background:#0b1024;border:1px solid rgba(255,255,255,.12);box-shadow:0 30px 80px rgba(0,0,0,.7);animation:gpin .3s cubic-bezier(.2,1.3,.4,1)}
@keyframes gpin{from{transform:translateY(20px) scale(.96);opacity:0}}
.gp h2{font:900 24px Orb,Orbitron,sans-serif;margin-bottom:6px}.gp p{font-size:16px;color:#c3cce6;line-height:1.4}
.gp .k{font:700 11px Orb,Orbitron,sans-serif;letter-spacing:.24em;color:#ffd24a}
.gp .b{display:block;width:100%;margin-top:10px;padding:14px;border-radius:12px;font:900 14px Orb,Orbitron,sans-serif;letter-spacing:.1em;background:linear-gradient(135deg,#ffd24a,#ffb300);color:#071022!important}
.gp .b.alt{background:rgba(255,255,255,.08);color:#fff!important;border:1px solid rgba(255,255,255,.15)}
.gp .b.red{background:#ff3b5c;color:#fff!important}
.gp .hg{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin:14px 0}
.gp .hg button{position:relative;padding:8px 4px 10px;border-radius:14px;background:rgba(255,255,255,.04);border:2px solid rgba(255,255,255,.1);text-align:center;transition:all .15s}
.gp .hg button img{width:100%;height:120px;object-fit:contain;object-position:bottom;filter:drop-shadow(0 0 10px var(--c))}
.gp .hg button b{display:block;font:900 12px Orb,Orbitron,sans-serif;margin-top:4px}
.gp .hg button span{display:block;font-size:11px;color:#8d95ad;line-height:1.15}
.gp .hg button.on{border-color:var(--c);background:color-mix(in srgb,var(--c) 18%,transparent);transform:translateY(-3px)}
.gp .msg{min-height:22px;margin-top:8px;font-size:15px}
.gbye{position:absolute;inset:0;z-index:9;display:none;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:20px;background:radial-gradient(ellipse at 50% 60%,#0d1636,#000 75%)}
.gbye.on{display:flex;animation:gfade .8s}@keyframes gfade{from{opacity:0}}
.gbye img{height:42vh;filter:drop-shadow(0 0 24px var(--hc));margin-bottom:10px}
.gbye h2{font:900 clamp(24px,4vw,40px) Orb,Orbitron,sans-serif}.gbye p{color:#c3cce6;font-size:17px;margin:8px 0 18px}
#gtitle.out{animation:gout .7s forwards}@keyframes gout{to{opacity:0;visibility:hidden;transform:scale(1.06)}}
@media (max-width:760px){
 .gm .shd{background:linear-gradient(0deg,rgba(2,3,8,.96) 0%,rgba(2,3,8,.8) 50%,rgba(2,3,8,.25) 100%)}
 .gm .hero{right:50%;transform:translateX(50%);height:58%;bottom:auto;top:2%}
 .gm .side{left:0;right:0;width:auto;justify-content:flex-end;padding:0 18px calc(18px + env(safe-area-inset-bottom,0px))}
 .gm .logo{font-size:34px;text-align:center}.gm .tag{text-align:center;font-size:14px;margin-bottom:8px}
 .gm .mi{padding:10px 14px;font-size:14px}.gm .mi.sel,.gm .mi:hover{transform:none}.gm .mi.sel:before{display:none}
 .gp .hg{grid-template-columns:repeat(4,1fr);gap:6px}.gp .hg button img{height:84px}.gp .hg button span{display:none}
 .gp{align-items:flex-end;padding:0}.gp .bx{border-radius:20px 20px 0 0;padding-bottom:calc(20px + env(safe-area-inset-bottom,0px));max-height:92vh}}
@media (max-height:500px) and (orientation:landscape){.gm .logo{font-size:28px}.gm .tag{display:none}.gm .mi{padding:7px 12px;font-size:13px}.gm .card{display:none}.gm .hero{height:100%}}
html.low .gm .bg{animation:none}html.low .gp,html.low .gm .card{backdrop-filter:none}`;
const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
const root=document.createElement('div');root.id='gtitle';document.body.appendChild(root);document.documentElement.style.overflow='hidden';

/* ---------------- sound ---------------- */
let AC=null,sndOn=false;
function ac(){try{if(!AC)AC=new (window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume();}catch(e){}return AC;}
const muted=()=>{const p=LS('cha_audio')||{};return p.snd===false;};
function tone(f,d,type,v,slide,delay){if(!sndOn||muted())return;const a=ac();if(!a)return;const t=a.currentTime+(delay||0),o=a.createOscillator(),g=a.createGain();o.type=type||'sine';o.frequency.setValueAtTime(f,t);if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(20,f*slide),t+d);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+.01);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g);g.connect(a.destination);o.start(t);o.stop(t+d+.05);}
function noise(d,v,f,delay){if(!sndOn||muted())return;const a=ac();if(!a)return;const t=a.currentTime+(delay||0),b=a.createBuffer(1,a.sampleRate*d,a.sampleRate),x=b.getChannelData(0);for(let i=0;i<x.length;i++)x[i]=(Math.random()*2-1)*Math.pow(1-i/x.length,2);const s=a.createBufferSource(),fl=a.createBiquadFilter(),g=a.createGain();s.buffer=b;fl.type='lowpass';fl.frequency.value=f||1200;g.gain.value=v;s.connect(fl);fl.connect(g);g.connect(a.destination);s.start(t);}
const SFX={hit:()=>{tone(90,.7,'sine',.6,.4);noise(.6,.35,900);},glitch:()=>{for(let i=0;i<5;i++)tone(200+Math.random()*900,.06,'square',.06,0,i*.06);},rise:()=>{tone(110,1.2,'sawtooth',.08,4);noise(1.2,.08,3000);},
 boom:()=>{tone(130,1,'sine',.8,.3);noise(1.1,.45,2500);[523,659,784,1046].forEach((f,i)=>tone(f,.8,'triangle',.1,0,.08+i*.07));},move:()=>tone(880,.05,'square',.04),ok:()=>{tone(660,.08,'square',.06);tone(990,.12,'square',.06,0,.07);}};

/* ---------------- CINEMATIC (about 5 seconds) ---------------- */
function cinematic(done){
 /* GamingHero story cinematic, 90 s: Earth -> Cyber-IQ falls -> threats -> boring lessons -> heroes on a far planet -> they come to Earth -> games -> skills -> IQ rises -> heroes -> no need to worry -> logo.
    (older notes) "PRESS START" cinematic, 38.6 s, timed to the original soundtrack assets/intro/score.mp3
    0 play icon pulses · 3.6 gaming icons burst out · 8.4 icons glitch into threats · 13.4 boring school · 16 shatter
    18.6 learning becomes a game · 23.6 achievements pop (learning while playing) · 28.4 every player becomes a hero · 33.6 logo */
 const DUR=90000;
 const css=`
.gx{--ux:.85vmin;--uy:1vmin;position:absolute;inset:0;overflow:hidden;background:#02030a;color:#fff;cursor:pointer;font-family:Raj,Rajdhani,system-ui,sans-serif}
.gx .sc{position:absolute;inset:0;opacity:0;transition:opacity .9s ease;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:9vh 5vw}
.gx .sc.on{opacity:1}
.gx .hd{position:relative;z-index:6;font:900 clamp(26px,5.4vw,74px)/1.08 Orb,Orbitron,sans-serif;letter-spacing:.02em;text-shadow:0 6px 0 #000,0 0 40px rgba(0,0,0,.9);max-width:1300px}
.gx .hd .w{display:inline-block;opacity:0;transform:translateY(30px) scale(.9);filter:blur(8px)}
.gx .sc.on .hd .w{animation:gxw .7s cubic-bezier(.2,1.3,.4,1) forwards}
@keyframes gxw{to{opacity:1;transform:none;filter:blur(0)}}
.gx .hd em{font-style:normal;color:var(--a,#ffd24a);text-shadow:0 6px 0 #000,0 0 30px var(--a,#ffd24a)}
.gx .sb{position:relative;z-index:6;margin-top:16px;font:700 clamp(15px,2.2vw,26px) Raj,Rajdhani,sans-serif;color:#cfd8ff;opacity:0;transition:opacity .8s 1.3s;max-width:900px}
.gx .sc.on .sb{opacity:1}
.gx .floor{position:absolute;left:-50%;right:-50%;bottom:-10%;height:55%;background-image:linear-gradient(rgba(90,140,255,.35) 2px,transparent 2px),linear-gradient(90deg,rgba(90,140,255,.35) 2px,transparent 2px);background-size:80px 80px;transform:perspective(500px) rotateX(70deg);transform-origin:50% 100%;animation:gxfl 1.2s linear infinite;mask-image:linear-gradient(transparent,#000 60%);-webkit-mask-image:linear-gradient(transparent,#000 60%)}
@keyframes gxfl{to{background-position:0 80px}}
.gx .sky{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 40%,var(--g,#1b2a6b) 0%,#02030a 65%)}
/* 0 play icon */
.gx .play{position:relative;z-index:5;width:clamp(110px,18vmin,190px);aspect-ratio:1;border-radius:32%;display:grid;place-items:center;background:linear-gradient(145deg,#2f6bff,#7c5cff);box-shadow:0 0 60px rgba(80,120,255,.8),inset 0 0 0 3px rgba(255,255,255,.25);font-size:clamp(48px,8vmin,86px);transform:scale(0);animation:gxpl .9s cubic-bezier(.2,1.5,.4,1) .3s forwards,gxhb .92s ease-in-out 1.3s infinite}
@keyframes gxpl{to{transform:scale(1)}}
@keyframes gxhb{0%,100%{transform:scale(1)}12%{transform:scale(1.12)}24%{transform:scale(1)}36%{transform:scale(1.07)}}
.gx .c0x .q{position:relative;z-index:6;margin-top:34px;font:700 clamp(16px,2.4vw,28px) Orb,Orbitron,sans-serif;letter-spacing:.12em;color:#a9bcff;opacity:0;transition:opacity 1s 1.2s}
.gx .c0x.on .q{opacity:1}
/* 1 gaming icons burst out */
.gx .ico{position:absolute;left:50%;top:40%;width:clamp(54px,9vmin,104px);aspect-ratio:1;margin:calc(clamp(54px,9vmin,104px)/-2);border-radius:26%;display:grid;place-items:center;font-size:clamp(28px,5vmin,58px);background:linear-gradient(145deg,color-mix(in srgb,var(--c) 75%,#fff 0%),color-mix(in srgb,var(--c) 40%,#05070f));box-shadow:0 0 30px color-mix(in srgb,var(--c) 70%,transparent),inset 0 0 0 2px rgba(255,255,255,.3);opacity:0;transform:translate(0,0) scale(.1) rotate(0deg)}
.gx .sc.on .ico{animation:gxb 1.3s cubic-bezier(.12,.9,.25,1.15) var(--d) forwards,gxfloat 3s ease-in-out calc(var(--d) + 1.3s) infinite alternate}
@keyframes gxb{0%{opacity:0;transform:translate(0,0) scale(.1) rotate(0deg);filter:blur(10px)}25%{opacity:1}100%{opacity:1;transform:translate(var(--x),var(--y)) scale(var(--s)) rotate(var(--r));filter:blur(0)}}
@keyframes gxfloat{from{transform:translate(var(--x),var(--y)) scale(var(--s)) rotate(var(--r))}to{transform:translate(var(--x),calc(var(--y) - 14px)) scale(var(--s)) rotate(calc(var(--r) * -1))}}
.gx .c6 .hd,.gx .c2 .hd{margin-top:46vh}
@media (min-aspect-ratio:4/3){.gx{--ux:1.7vmin;--uy:.92vmin}}
.gx .ring{position:absolute;left:50%;top:40%;width:30px;height:30px;margin:-15px;border-radius:50%;border:3px solid #9fc0ff;opacity:0}
.gx .c6.on .ring{animation:gxr 1.4s cubic-bezier(.1,.7,.2,1) forwards}
@keyframes gxr{0%{opacity:1;transform:scale(1)}100%{opacity:0;transform:scale(60)}}
/* 2 icons turn into threats */
.gx .c2 .im{position:absolute;inset:-6%;background:url(assets/bg/aisec.webp) center/cover;filter:brightness(.35) saturate(1.4);transform:scale(1.15);transition:transform 6s}
.gx .c2.on .im{transform:scale(1.02)}
.gx .c2 .ico{--c:#ff3355}
.gx .c2.on .ico{animation:gxb 1s cubic-bezier(.12,.9,.25,1.15) var(--d) forwards,gxgl .5s steps(2) calc(var(--d) + 1s) 4}
@keyframes gxgl{50%{transform:translate(calc(var(--x) + 8px),var(--y)) scale(var(--s));filter:hue-rotate(80deg) saturate(3)}}
.gx .c2.on .hd{animation:gxrgb 1.4s steps(2) .5s 2}
@keyframes gxrgb{50%{text-shadow:4px 0 rgba(255,0,80,.9),-4px 0 rgba(0,230,255,.9)}}
/* 3 boring school */
.gx .c3 .desk{position:relative;z-index:5;display:flex;gap:clamp(10px,2vw,26px);font-size:clamp(46px,9vmin,110px);filter:grayscale(1) brightness(.75)}
.gx .c3 .desk span{opacity:0;transform:translateY(20px);transition:all .8s}
.gx .c3.on .desk span{opacity:1;transform:none}
.gx .c3.on .desk span:nth-child(2){transition-delay:.25s}.gx .c3.on .desk span:nth-child(3){transition-delay:.5s}.gx .c3.on .desk span:nth-child(4){transition-delay:.75s}
.gx .c3 .crack{position:absolute;inset:0;z-index:7;pointer-events:none;opacity:0;background:
 linear-gradient(115deg,transparent 49.6%,rgba(255,255,255,.9) 50%,transparent 50.4%),linear-gradient(35deg,transparent 49.7%,rgba(255,255,255,.8) 50%,transparent 50.3%),linear-gradient(160deg,transparent 49.8%,rgba(255,255,255,.7) 50%,transparent 50.2%)}
.gx .c3.no .crack{opacity:1;transition:opacity .05s}
.gx .c3.no .desk{animation:gxsh .5s ease-out forwards}
@keyframes gxsh{to{transform:scale(1.4) rotate(-6deg);opacity:0;filter:blur(6px) grayscale(1)}}
.gx .c3 .hd{margin-top:5vh}
/* 4 learning becomes a game */
.gx .worlds{position:relative;z-index:5;display:grid;grid-template-columns:repeat(4,1fr);gap:clamp(8px,1.6vw,22px);width:min(1100px,92vw);margin-bottom:5vh}
.gx .wd{border-radius:18px;padding:clamp(10px,2vw,22px) 6px;background:linear-gradient(180deg,color-mix(in srgb,var(--c) 50%,#0b1024),#0b1024);border:2px solid var(--c);box-shadow:0 0 40px color-mix(in srgb,var(--c) 55%,transparent);opacity:0;transform:perspective(600px) translateZ(500px) rotateX(25deg)}
.gx .wd i{display:block;font-style:normal;font-size:clamp(30px,5vmin,60px)}
.gx .wd b{display:block;margin-top:8px;font:900 clamp(9px,1.3vw,16px) Orb,Orbitron,sans-serif;letter-spacing:.06em}
.gx .c7.on .wd{animation:gxwd .8s cubic-bezier(.2,1.2,.3,1) forwards}
.gx .c7.on .wd:nth-child(2){animation-delay:.5s}.gx .c7.on .wd:nth-child(3){animation-delay:1s}.gx .c7.on .wd:nth-child(4){animation-delay:1.5s}
@keyframes gxwd{to{opacity:1;transform:none}}
.gx .xp{position:relative;z-index:6;margin-top:22px;width:min(560px,80vw);height:16px;border-radius:9px;background:rgba(255,255,255,.12);overflow:hidden;box-shadow:0 0 0 2px rgba(255,255,255,.2)}
.gx .xp i{position:absolute;inset:0;width:0;background:linear-gradient(90deg,#3ce8a0,#ffd24a)}
.gx .c7.on .xp i{animation:gxxp 3.4s cubic-bezier(.4,.1,.2,1) 1.2s forwards}
@keyframes gxxp{to{width:100%}}
.gx .lvl{position:relative;z-index:6;margin-top:12px;font:900 clamp(14px,2vw,22px) Orb,Orbitron,sans-serif;letter-spacing:.2em;color:#ffd24a;opacity:0}
.gx .c7.on .lvl{animation:gxlv .5s cubic-bezier(.2,1.6,.4,1) 4.4s forwards}
@keyframes gxlv{from{opacity:0;transform:scale(2.4)}to{opacity:1;transform:none}}
/* 5 achievements pop while you play */
.gx .toasts{position:relative;z-index:6;display:flex;flex-direction:column;gap:12px;width:min(620px,90vw);margin-top:3vh}
.gx .ts{display:flex;align-items:center;gap:14px;text-align:left;padding:12px 16px;border-radius:16px;background:linear-gradient(90deg,rgba(14,20,48,.95),rgba(14,20,48,.75));border:1px solid color-mix(in srgb,var(--c) 70%,transparent);box-shadow:0 0 26px color-mix(in srgb,var(--c) 40%,transparent);opacity:0;transform:translateX(120px)}
.gx .ts i{flex:none;width:52px;height:52px;border-radius:14px;display:grid;place-items:center;font-style:normal;font-size:28px;background:color-mix(in srgb,var(--c) 35%,#0b1024)}
.gx .ts small{display:block;font:900 11px Orb,Orbitron,sans-serif;letter-spacing:.18em;color:var(--c)}
.gx .ts b{display:block;font:700 clamp(16px,2vw,21px) Raj,Rajdhani,sans-serif;color:#fff}
.gx .c8.on .ts{animation:gxts .55s cubic-bezier(.2,1.3,.4,1) forwards}
.gx .c8.on .ts:nth-child(2){animation-delay:.95s}.gx .c8.on .ts:nth-child(3){animation-delay:1.9s}.gx .c8.on .ts:nth-child(4){animation-delay:2.85s}
@keyframes gxts{to{opacity:1;transform:none}}
/* 6 every player becomes a hero */
.gx .c9 .im{position:absolute;inset:-6%;background:url(assets/intro/moon.webp) center/cover;filter:brightness(.4);transform:scale(1.1);transition:transform 6s}
.gx .c9.on .im{transform:scale(1)}
.gx .row{position:relative;z-index:5;display:grid;grid-template-columns:repeat(8,1fr);gap:0 1%;width:min(1250px,96vw);align-items:end;margin-bottom:3vh}
.gx .hr{position:relative;display:flex;flex-direction:column;align-items:center}
.gx .hr img{width:100%;height:auto;filter:brightness(0) drop-shadow(0 0 12px var(--c));opacity:.0;transform:translateY(40px);transition:all .5s cubic-bezier(.2,1.3,.4,1)}
.gx .c9.on .hr img{opacity:1;transform:none}
.gx .hr.lt img{filter:brightness(1.05) drop-shadow(0 0 22px var(--c))}
.gx .hr:before{content:'';position:absolute;left:10%;right:10%;bottom:0;height:140%;background:linear-gradient(0deg,color-mix(in srgb,var(--c) 60%,transparent),transparent);opacity:0;filter:blur(8px);transition:opacity .3s}
.gx .hr.lt:before{opacity:.55;animation:gxbeam .6s ease-out}
@keyframes gxbeam{from{opacity:1;transform:scaleY(1.6)}to{opacity:.55;transform:none}}
.gx .hr b{margin-top:4px;font:900 clamp(7px,1vw,12px) Orb,Orbitron,sans-serif;letter-spacing:.1em;color:var(--c);opacity:0;transition:opacity .3s}
.gx .hr.lt b{opacity:1}
/* 7 logo */
.gx .duo img{position:absolute;bottom:0;height:86%;opacity:0;transition:all 1s .3s cubic-bezier(.2,1.2,.4,1)}
.gx .duo img:first-child{left:3%;transform:translateX(-80px);filter:drop-shadow(0 0 26px #2ec8ff)}
.gx .duo img:last-child{right:3%;transform:translateX(80px);filter:drop-shadow(0 0 26px #ff4d2e)}
.gx .c11.on .duo img{opacity:.95;transform:none}
.gx .lg{position:relative;z-index:6;font:900 clamp(44px,10vw,132px) Orb,Orbitron,sans-serif;letter-spacing:.04em;text-shadow:0 0 36px rgba(47,107,255,.95),0 8px 0 #000;transform:scale(3);opacity:0;transition:all .8s cubic-bezier(.2,1.3,.3,1)}
.gx .lg b{color:#ffd24a}
.gx .c11.on .lg{transform:none;opacity:1}
.gx .tg{position:relative;z-index:6;margin-top:14px;font:700 clamp(15px,2.3vw,26px) Raj,Rajdhani,sans-serif;color:#e3e9ff;opacity:0;transition:opacity .8s 1s}
.gx .c11.on .tg{opacity:1}
.gx .ps{position:relative;z-index:6;margin-top:26px;font:900 clamp(16px,2.6vw,28px) Orb,Orbitron,sans-serif;letter-spacing:.3em;color:#ffd24a;opacity:0}
.gx .c11.on .ps{animation:gxps 1s steps(2) 1.8s infinite}
@keyframes gxps{50%{opacity:1}}
.gx .shock{position:absolute;left:50%;top:50%;width:20px;height:20px;margin:-10px;border-radius:50%;border:3px solid rgba(170,210,255,.95);opacity:0}
.gx .c11.on .shock{animation:gxr 1.5s cubic-bezier(.1,.7,.2,1) forwards}
@media (max-width:760px){
 .gx .row{grid-template-columns:repeat(4,1fr);gap:10px 4%;width:88vw}.gx .hr img{max-height:24vh;object-fit:contain}
 .gx .worlds{grid-template-columns:repeat(2,1fr);width:82vw}
 .gx .duo img{height:50%;bottom:auto;top:10%}.gx .c11.on .duo img{opacity:.45}
 .gx .c6 .hd,.gx .c2 .hd{margin-top:40vh}}
/* shared layers */
.gx .pts{position:absolute;inset:0;z-index:4;pointer-events:none;mix-blend-mode:screen}
.gx .grain{position:absolute;inset:-50%;z-index:8;pointer-events:none;opacity:.07;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");animation:grain .5s steps(4) infinite}
.gx .vig{position:absolute;inset:0;z-index:8;pointer-events:none;background:radial-gradient(ellipse at 50% 50%,transparent 55%,rgba(0,0,0,.7))}
.gx:before,.gx:after{content:'';position:absolute;left:0;right:0;height:6vh;background:#000;z-index:9;pointer-events:none}
.gx:before{top:0}.gx:after{bottom:0}
.gx .flash{position:absolute;inset:0;z-index:9;background:#fff;opacity:0;pointer-events:none}
.gx .bar{position:absolute;left:0;bottom:0;height:3px;z-index:10;background:linear-gradient(90deg,#2f6bff,#ffd24a);width:0}
.gx .ctl{position:absolute;z-index:11;top:calc(12px + env(safe-area-inset-top,0px));font:700 11px Orb,Orbitron,sans-serif;letter-spacing:.14em;color:#fff;padding:9px 14px;border-radius:999px;border:1px solid rgba(255,255,255,.3);background:rgba(0,0,0,.45);cursor:pointer}
.gx .snd{left:14px}.gx .next{right:96px;background:linear-gradient(135deg,rgba(47,107,255,.75),rgba(124,92,255,.75))}.gx .skip{right:14px}
.gx .gstart{position:absolute;inset:0;z-index:20;display:flex;align-items:center;justify-content:center;background:radial-gradient(ellipse at 50% 45%,#0d1838,#000 72%);transition:opacity .8s,visibility .8s}
.gx .gstart.gone{opacity:0;visibility:hidden}
.gx .gs-in{display:flex;flex-direction:column;align-items:center;gap:18px;text-align:center;padding:20px}
.gx .gs-ic{font-size:clamp(40px,7vmin,70px);letter-spacing:.2em;filter:drop-shadow(0 0 18px rgba(120,160,255,.8))}
.gx .gs-go{font:900 clamp(16px,2.6vw,22px) Orb,Orbitron,sans-serif;letter-spacing:.14em;color:#1a1000;background:linear-gradient(135deg,#ffd24a,#ff9a2e);border:0;border-radius:999px;padding:16px 34px;box-shadow:0 0 34px rgba(255,190,60,.6);cursor:pointer;animation:gsBtn 1.4s ease-in-out infinite}
@keyframes gsBtn{50%{transform:scale(1.06);box-shadow:0 0 54px rgba(255,190,60,.9)}}
.gx .gs-h{font:700 14px Raj,Rajdhani,sans-serif;color:#b9c6ee;letter-spacing:.06em}
.gx .gs-skip{background:none;border:0;color:rgba(255,255,255,.55);font:700 12px Orb,Orbitron,sans-serif;letter-spacing:.14em;cursor:pointer}
body:has(.gx) #ariaBtn,body:has(.gx) #ariaPeek{display:none!important}

.gx .g3d{position:absolute;inset:0;z-index:0}.gx .g3dc{display:block;width:100%;height:100%;visibility:hidden}
.gx.g3d .c0 .earth,.gx.g3d .c0 .stars2,.gx.g3d .c4 .stars2,.gx.g3d .c4 .moon2,.gx.g3d .c4 .edot,.gx.g3d .c4 .alien,.gx.g3d .c5 .stars2,.gx.g3d .c5 .earth,.gx.g3d .c5 .cmt,.gx.g3d .c10 .stars2,.gx.g3d .c10 .earth{display:none}
.gx.g3d .sky{opacity:.72}.gx.g3d .c11 .sky{opacity:0}.gx.g3d .c2 .im{opacity:.8}
.gx.g3d .c4 .squad img{filter:brightness(.08) drop-shadow(0 0 14px rgba(200,150,255,.95))}
.gx.g3d .c0 .hd,.gx.g3d .c4 .hd,.gx.g3d .c5 .hd,.gx.g3d .c10 .hd{text-shadow:0 4px 0 #000,0 0 30px rgba(0,0,0,.95)}
/* ===== v4 story: Earth, Cyber-IQ, heroes from another planet ===== */
.gx .sc{transition:opacity 1.3s ease}
.gx .sc.on .hd .w{animation:gxw .9s cubic-bezier(.2,1.2,.4,1) forwards}
.gx .sb{transition:opacity 1s 2s}
.gx .stars2{position:absolute;inset:0;background-image:radial-gradient(1.5px 1.5px at 20% 30%,#fff,transparent),radial-gradient(1px 1px at 70% 20%,#cfe,transparent),radial-gradient(1.2px 1.2px at 40% 80%,#fff,transparent),radial-gradient(1px 1px at 85% 65%,#fff,transparent),radial-gradient(1.4px 1.4px at 10% 75%,#bdf,transparent),radial-gradient(1px 1px at 55% 50%,#fff,transparent);background-size:260px 260px;opacity:.7;animation:gxst 40s linear infinite}
@keyframes gxst{to{background-position:-260px 130px}}
.gx .earth{position:absolute;left:50%;top:48%;width:min(62vmin,640px);aspect-ratio:1;border-radius:50%;transform:translate(-50%,-50%) scale(.75);overflow:hidden;
 background:radial-gradient(circle at 32% 30%,#7fd0ff 0%,#2a7fd8 28%,#0b3d8c 60%,#04173a 100%);box-shadow:0 0 70px 14px rgba(80,170,255,.55),inset -40px -30px 80px rgba(0,0,0,.85)}
.gx .earth:before{content:'';position:absolute;inset:0;background:
 radial-gradient(ellipse 18% 12% at 20% 40%,#3fa34d 60%,transparent 62%),radial-gradient(ellipse 12% 20% at 35% 62%,#4bb35a 60%,transparent 62%),radial-gradient(ellipse 22% 10% at 62% 30%,#3c9a4a 60%,transparent 62%),radial-gradient(ellipse 10% 16% at 75% 58%,#4aa856 60%,transparent 62%),radial-gradient(ellipse 14% 9% at 92% 42%,#3fa34d 60%,transparent 62%),
 radial-gradient(ellipse 18% 12% at 120% 40%,#3fa34d 60%,transparent 62%),radial-gradient(ellipse 12% 20% at 135% 62%,#4bb35a 60%,transparent 62%);
 background-size:200% 100%;opacity:.85;animation:gxsp 30s linear infinite;mix-blend-mode:screen}
.gx .earth:after{content:'';position:absolute;inset:0;border-radius:50%;background:radial-gradient(circle at 75% 70%,rgba(0,0,0,.75),transparent 55%),radial-gradient(circle at 30% 25%,rgba(255,255,255,.35),transparent 30%)}
@keyframes gxsp{to{background-position:-200% 0}}
.gx .c0.on .earth{animation:gxez 7s ease-out forwards}
@keyframes gxez{to{transform:translate(-50%,-50%) scale(1)}}
.gx .c0 .hd{margin-top:62vh}
.gx .lbl{position:relative;z-index:6;font:900 clamp(12px,1.6vw,18px) Orb,Orbitron,sans-serif;letter-spacing:.5em;color:#8fd0ff;opacity:0;transition:opacity 1.2s .6s;margin-bottom:10px}
.gx .sc.on .lbl{opacity:1}
/* Cyber-IQ meter */
.gx .iq{position:relative;z-index:6;width:min(760px,90vw);padding:18px 22px;border-radius:20px;background:rgba(8,12,30,.85);border:2px solid var(--m,#ff3355);box-shadow:0 0 40px color-mix(in srgb,var(--m,#ff3355) 45%,transparent);text-align:left}
.gx .iq .top{display:flex;justify-content:space-between;align-items:baseline;font:900 clamp(13px,1.7vw,20px) Orb,Orbitron,sans-serif;letter-spacing:.14em;color:#cfd8ff}
.gx .iq .num{font:900 clamp(40px,7vw,86px) Orb,Orbitron,sans-serif;color:var(--m,#ff3355);text-shadow:0 0 24px var(--m,#ff3355);letter-spacing:0}
.gx .iq .meter{margin-top:10px;height:18px;border-radius:10px;background:rgba(255,255,255,.1);overflow:hidden}
.gx .iq .meter i{display:block;height:100%;width:100%;background:linear-gradient(90deg,var(--m,#ff3355),color-mix(in srgb,var(--m,#ff3355) 50%,#ffd24a));transition:width .9s cubic-bezier(.3,.8,.3,1)}
.gx .warns{position:relative;z-index:6;display:grid;grid-template-columns:1fr 1fr;gap:10px;width:min(760px,90vw);margin-top:14px}
.gx .wn{padding:10px 14px;border-radius:12px;text-align:left;font:700 clamp(14px,1.7vw,19px) Raj,Rajdhani,sans-serif;background:rgba(60,8,20,.85);border:1px solid rgba(255,80,110,.6);color:#ffd6de;opacity:0;transform:scale(.8)}
.gx .wn.on{animation:gxwn .5s cubic-bezier(.2,1.5,.4,1) forwards}
.gx .ok .wn{background:rgba(8,50,34,.85);border-color:rgba(60,232,160,.6);color:#d6ffe9}
@keyframes gxwn{to{opacity:1;transform:none}}
.gx .c1 .hd,.gx .c8 .hd{margin-bottom:3vh;font-size:clamp(22px,4.2vw,58px)}
/* alien planet */
.gx .alien{position:absolute;left:50%;bottom:-62vmin;width:130vmin;aspect-ratio:1;margin-left:-65vmin;border-radius:50%;background:radial-gradient(circle at 50% 10%,#b58cff 0%,#5b2fb0 30%,#1e0b4a 65%);box-shadow:0 0 90px 20px rgba(160,110,255,.45)}
.gx .alien:before{content:'';position:absolute;inset:6% 0 0;border-radius:50%;background:repeating-radial-gradient(circle at 50% 0%,rgba(255,255,255,.06) 0 10px,transparent 10px 30px)}
.gx .moon2{position:absolute;right:12%;top:16%;width:9vmin;aspect-ratio:1;border-radius:50%;background:radial-gradient(circle at 35% 30%,#ffd9a8,#c06a2a);box-shadow:0 0 30px rgba(255,170,90,.6)}
.gx .edot{position:absolute;left:18%;top:22%;width:2.2vmin;aspect-ratio:1;border-radius:50%;background:radial-gradient(circle at 35% 30%,#9fe0ff,#1d6fd0);box-shadow:0 0 18px 6px rgba(90,180,255,.7);animation:gxed 1.2s ease-in-out infinite alternate}
@keyframes gxed{to{box-shadow:0 0 30px 10px rgba(90,180,255,.95)}}
.gx .squad{position:absolute;left:50%;bottom:16vh;transform:translateX(-50%);display:flex;align-items:flex-end;gap:1vw;width:min(900px,92vw);z-index:5}
.gx .squad img{flex:1;min-width:0;height:auto;max-height:34vh;object-fit:contain;filter:brightness(.12) drop-shadow(0 0 12px rgba(180,140,255,.9));opacity:0;transform:translateY(30px);transition:all 1.2s cubic-bezier(.2,1,.3,1)}
.gx .c4.on .squad img{opacity:1;transform:none}
.gx .c4 .squad img:nth-child(odd){transition-delay:.3s}.gx .c4 .squad img:nth-child(3n){transition-delay:.6s}
.gx .c4 .hd{margin-top:-40vh}
/* heroes travel to Earth */
.gx .earth.big{top:auto;bottom:-46vmin;width:110vmin;transform:translate(-50%,0)}
.gx .c5.on .earth.big{animation:none}
.gx .cmt{position:absolute;right:-20%;top:-20%;width:34vmin;height:4px;border-radius:4px;background:linear-gradient(90deg,transparent,var(--c),#fff);box-shadow:0 0 18px var(--c);transform:rotate(145deg);opacity:0;z-index:5}
.gx .c5.on .cmt{animation:gxcm 2.2s cubic-bezier(.5,0,.8,.6) var(--d) forwards}
@keyframes gxcm{0%{opacity:0;transform:translate(0,0) rotate(145deg)}10%{opacity:1}100%{opacity:1;transform:translate(var(--tx),var(--ty)) rotate(145deg)}}
.gx .c5 .hd{margin-top:-30vh}
/* "no need to worry" */
.gx .c10 .earth{top:56%;transform:translate(-50%,-50%) scale(1)}
.gx .c10 .pair{position:absolute;inset:0;z-index:5;pointer-events:none}
.gx .c10 .pair img{position:absolute;bottom:4vh;height:62vh;opacity:0;transition:all 1.4s cubic-bezier(.2,1,.3,1)}
.gx .c10 .pair img:first-child{left:8%;transform:translateX(-60px);filter:drop-shadow(0 0 24px #2f6bff)}
.gx .c10 .pair img:last-child{right:8%;transform:translateX(60px);filter:drop-shadow(0 0 24px #ff3fa4)}
.gx .c10.on .pair img{opacity:1;transform:none}
.gx .c10 .hd{margin-top:-46vh}
@media (max-width:760px){
 .gx .warns{grid-template-columns:1fr}.gx .c4 .hd{margin-top:-30vh}.gx .c4 .lbl{display:none}.gx .squad{flex-wrap:wrap;justify-content:center;bottom:12vh}.gx .squad img{flex:0 0 22%;max-height:18vh}
 .gx .c10 .pair img{height:34vh;bottom:8vh}.gx .c10 .pair img:first-child{left:-4%}.gx .c10 .pair img:last-child{right:-4%}.gx .c10 .hd{margin-top:-40vh}
 .gx .c0 .hd{margin-top:54vh}}
`;
 const st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
 // icons that burst out of the PLAY button (target offsets in vmin)
 const GAMEI=[['🎮','#7c5cff',-30,-14],['🕹️','#ff5fbf',28,-16],['👾','#3ce8a0',-44,4],['🏆','#ffd24a',42,2],['⚔️','#ff8a2b',-16,-28],['🛡️','#2f8bff',14,-30],['⭐','#ffd24a',-20,14],['💎','#2ec8ff',20,14],['❤️','#ff4d6d',-56,-22],['🚀','#a04dff',56,-24],['🔑','#ffb300',-36,20],['🧩','#14d39a',38,20]];
 const THREAT=[['🎣','PHISHING'],['🦠','MALWARE'],['🕵️','HACKERS'],['🤖','FAKE AI'],['🔓','STOLEN PASSWORDS'],['📰','FAKE NEWS']];
 const ico=(list,danger)=>list.map((g,i)=>{const [e,c,x,y]=danger?[g[0],'#ff3355',GAMEI[i*2][2],GAMEI[i*2][3]]:g;return `<div class="ico" style="--c:${c};--x:calc(${x} * var(--ux));--y:calc(${y} * var(--uy));--s:${(1+(i%3)*.12).toFixed(2)};--r:${((i%2?1:-1)*(6+i%4*3))}deg;--d:${(i*.06).toFixed(2)}s">${e}</div>`;}).join('');
 const words=t=>t.split(/(\s+)/).map(w=>/^\s+$/.test(w)?w:`<span class="w">${w}</span>`).join('');
 const hd=(t,a)=>`<div class="hd" style="--a:${a||'#ffd24a'}">${t}</div>`;
 const c=document.createElement('div');c.className='gx';
 const WARN=['⚠ Clicked a fake "You won!" link','⚠ Told an OTP to a "bank" caller','⚠ Believed a fake AI video','⚠ Password: 123456'];
 const GOOD=['✅ Spots phishing in 2 seconds','✅ Uses strong passphrases','✅ Checks if AI is telling the truth','✅ Never shares OTP or PIN'];
 const COMETS=HEROES.map((h,i)=>`<div class="cmt" style="--c:${h[3]};--d:${(i*.18).toFixed(2)}s;--tx:${-60-i*6}vw;--ty:${70+i*3}vh;top:${-30+i*4}%"></div>`).join('');
 c.innerHTML=`
 <div class="sc c0"><div class="stars2"></div><div class="earth"></div><div class="lbl">PLANET EARTH · TODAY</div>${hd(words('Billions of people live')+' <em class="w">online.</em>','#7fd0ff')}<div class="sb">We chat, shop, pay and learn on our phones every single day.</div></div>
 <div class="sc c1"><div class="sky" style="--g:#3a0b18"></div>${hd(words('But day by day, people are getting')+' <em class="w">easier to fool.</em>','#ff3355')}<div class="iq" id="iqA" style="--m:#ff3355"><div class="top"><span>HUMAN CYBER-IQ</span><span class="num" id="iqN">100</span></div><div class="meter"><i id="iqB"></i></div></div><div class="warns">${WARN.map(w=>`<div class="wn">${w}</div>`).join('')}</div></div>
 <div class="sc c2"><div class="im"></div>${ico(THREAT,true)}${hd(words('Scams, hackers and fake AI are')+' <em class="w">everywhere.</em>','#ff3355')}<div class="sb">Every day, millions of people lose money, passwords and the truth.</div></div>
 <div class="sc c3"><div class="sky" style="--g:#1a1a22"></div><div class="desk"><span>📚</span><span>📖</span><span>📝</span><span>😴</span></div>${hd(words('And school lessons about it feel like')+' <em class="w">homework.</em>','#ff6b6b')}<div class="crack"></div></div>
 <div class="sc c4"><div class="stars2"></div><div class="moon2"></div><div class="edot"></div><div class="alien"></div><div class="squad">${HEROES.map(h=>`<img src="assets/heroes/${h[0]}.webp" alt="">`).join('')}</div><div class="lbl">MEANWHILE · FAR BEYOND THE STARS</div>${hd(words('A team of heroes was')+' <em class="w">watching Earth.</em>','#b58cff')}</div>
 <div class="sc c5"><div class="stars2"></div><div class="earth big"></div>${COMETS}${hd(words('They came to Earth with a')+' <em class="w">mission.</em>','#7fd0ff')}<div class="sb">Make every human smart enough to beat scams, hackers and fake AI.</div></div>
 <div class="sc c6"><div class="sky" style="--g:#1d1f6e"></div><div class="floor"></div><div class="ring"></div>${ico(GAMEI)}${hd(words('Their secret weapon?')+' <em class="w">GAMES.</em>')}<div class="sb">Learning that feels like playing.</div></div>
 <div class="sc c7"><div class="sky" style="--g:#2a1660"></div><div class="floor"></div><div class="worlds"><div class="wd" style="--c:#2f8bff"><i>🛡️</i><b>CYBERSECURITY</b></div><div class="wd" style="--c:#14d39a"><i>🧩</i><b>MACHINE LEARNING</b></div><div class="wd" style="--c:#ff8a2b"><i>💬</i><b>GENERATIVE AI</b></div><div class="wd" style="--c:#a04dff"><i>🤖</i><b>AI SECURITY</b></div></div>${hd(words('Four worlds. 32 missions. Every level a')+' <em class="w">real skill.</em>')}<div class="xp"><i></i></div><div class="lvl">⬆ LEVEL UP!</div></div>
 <div class="sc c8"><div class="sky" style="--g:#0f3a40"></div><div class="floor"></div>${hd(words('Every game makes you')+' <em class="w">smarter.</em>','#3ce8a0')}<div class="iq" style="--m:#3ce8a0"><div class="top"><span>HUMAN CYBER-IQ</span><span class="num" id="iqN2">38</span></div><div class="meter"><i id="iqB2" style="width:38%"></i></div></div><div class="warns ok">${GOOD.map(w=>`<div class="wn">${w}</div>`).join('')}</div></div>
 <div class="sc c9"><div class="im"></div><div class="row">${HEROES.map(h=>`<div class="hr" style="--c:${h[3]}"><img src="assets/heroes/${h[0]}.webp" alt=""><b>${h[1]}</b></div>`).join('')}</div>${hd(words('Now every player can become a')+' <em class="w">hero.</em>')}</div>
 <div class="sc c10"><div class="stars2"></div><div class="earth"></div><div class="pair"><img src="assets/heroes/aegis.webp" alt=""><img src="assets/heroes/nova.webp" alt=""></div>${hd(words('No need to worry.')+'<br>'+words('The heroes are')+' <em class="w">here.</em>','#7fd0ff')}</div>
 <div class="sc c11"><div class="sky" style="--g:#13245e"></div><div class="duo"><img src="assets/heroes/frost.webp" alt=""><img src="assets/heroes/phoenix.webp" alt=""></div><div class="shock"></div><div class="lg">GAMING<b>HERO</b></div><div class="tg">Play games. Learn real skills. Become a hero.</div><div class="ps">▶ PRESS START</div></div>
 <canvas class="pts"></canvas><div class="grain"></div><div class="vig"></div><div class="flash"></div><div class="bar"></div>
 <button class="ctl snd" id="gcSnd">🔊 SOUND ON</button><button class="ctl next" id="gcNext">NEXT ›</button><button class="ctl skip" id="gcSkip">SKIP ›</button>
 <div class="gstart" id="gcStart"><div class="gs-in"><div class="gs-ic">🌍 🦸 🎮</div><button class="gs-go" id="gcGo">▶ TAP TO START</button><div class="gs-h">🎧 Best with sound on</div><button class="gs-skip" id="gcSkip0">Skip intro ›</button></div></div>`;
 c.querySelectorAll('.hd').forEach(h=>h.querySelectorAll('.w').forEach((w,i)=>w.style.animationDelay=(.4+i*.17)+'s'));
 const g3h=document.createElement('div');g3h.className='g3d';c.insertBefore(g3h,c.firstChild);
 root.appendChild(c);
 // real-time 3D space scenes (three.js); the CSS planets stay as a fallback if WebGL is not available
 let g3=null;(function load3d(){const go=()=>{try{window.Intro3D.init(g3h,{colors:HEROES.map(h=>h[3])}).then(x=>{if(ended){x.dispose();return;}g3=x;c.classList.add('g3d');}).catch(()=>{});}catch(e){}};
  if(window.Intro3D)go();else{const sc=document.createElement('script');sc.src='vendor/intro3d.js';sc.onload=go;document.head.appendChild(sc);}})();
 const scenes=[...c.querySelectorAll('.sc')],bar=c.querySelector('.bar'),fl=c.querySelector('.flash'),heroes=[...c.querySelectorAll('.hr')];let ended=false,timers=[];
 const music=new Audio('assets/intro/score.mp3');music.preload='auto';let musicOK=true,muted=false;music.onerror=()=>{musicOK=false;};
 const fx=k=>{if(!musicOK&&sndOn&&SFX[k])SFX[k]();};
 const playAt=ms=>{if(!musicOK||muted)return;try{music.currentTime=ms/1000;const p=music.play();if(p&&p.catch)p.catch(()=>{});}catch(e){}};
 const show=i=>scenes.forEach((s,k)=>s.classList.toggle('on',k===i));
 const shake=(p=7)=>c.animate([{transform:'translate(0)'},{transform:`translate(${-p}px,${p*.6}px)`},{transform:`translate(${p*.8}px,${-p*.7}px)`},{transform:`translate(${-p*.4}px,${p*.3}px)`},{transform:'translate(0)'}],{duration:420});
 const flash=(o=.9,d=600)=>fl.animate([{opacity:o},{opacity:0}],{duration:d});
 const DUR2=90000;
 const START=[0,6000,15000,22000,29000,36000,42000,49000,58000,69000,77000,82000];
 const iq=(nEl,bEl,from,to,ms)=>{const n=c.querySelector(nEl),b=c.querySelector(bEl);const t1=performance.now();const tk=()=>{const k=Math.min(1,(performance.now()-t1)/ms);const v=Math.round(from+(to-from)*k);n.textContent=v;b.style.width=v+'%';if(k<1)timers.push(setTimeout(tk,40));};tk();};
 const warns=(sel,t0w)=>[...c.querySelectorAll(sel)].map((w,k)=>[t0w+k*1700,()=>w.classList.add('on')]);
 const EV=[[0,()=>show(0)],
  [6000,()=>{show(1);fx('hit');}],[7600,()=>iq('#iqN','#iqB',100,82,900)],[9300,()=>iq('#iqN','#iqB',82,64,900)],[11000,()=>iq('#iqN','#iqB',64,49,900)],[12700,()=>{iq('#iqN','#iqB',49,38,900);shake(4);}],...warns('.c1 .wn',7600),
  [15000,()=>{show(2);flash(.5,300);shake(8);fx('glitch');}],[22000,()=>{show(3);fx('move');}],[27000,()=>{scenes[3].classList.add('no');flash(.6,300);shake(10);fx('hit');}],
  [29000,()=>{show(4);fx('rise');}],[36000,()=>{show(5);fx('rise');}],[41000,()=>{flash(.9,700);shake(10);fx('boom');}],
  [42000,()=>{show(6);flash(.8,500);shake(8);fx('boom');}],[49000,()=>{show(7);fx('rise');}],
  [58000,()=>{show(8);fx('rise');}],[59000,()=>iq('#iqN2','#iqB2',38,100,8000)],...warns('.c8 .wn',59400),
  [69000,()=>{show(9);fx('rise');}],...heroes.map((h,k)=>[70000+k*800,()=>{h.classList.add('lt');shake(3);}]),
  [77000,()=>{show(10);flash(.4,500);}],[82000,()=>{show(11);flash(1,900);shake(12);fx('boom');}],[DUR2,()=>finish()]];
 let t0=0,barA=null,started=false;
 function run(off){timers.forEach(clearTimeout);timers=[];t0=performance.now()-off;playAt(off);
  if(barA)barA.cancel();barA=bar.animate([{width:'0%'},{width:'100%'}],{duration:DUR2,easing:'linear',fill:'forwards'});barA.currentTime=off;
  scenes[3].classList.toggle('no',off>=27000);heroes.forEach((h,k)=>h.classList.toggle('lt',off>=70000+k*800));c.querySelectorAll('.c1 .wn').forEach((w,k)=>w.classList.toggle('on',off>=7600+k*1700));c.querySelectorAll('.c8 .wn').forEach((w,k)=>w.classList.toggle('on',off>=59400+k*1700));if(off>=15000){c.querySelector('#iqN').textContent='38';c.querySelector('#iqB').style.width='38%';}
  const cur=START.filter(x=>x<=off).length-1;if(off>0)show(cur);
  EV.forEach(([t,f])=>{if(t>off||(t===0&&off===0))timers.push(setTimeout(f,t-off));});}
 const sync=setInterval(()=>{if(!started||ended||!musicOK||muted||music.paused)return;const want=(performance.now()-t0)/1000;if(Math.abs(music.currentTime-want)>.3)music.currentTime=want;},1500);
 const cv=c.querySelector('.pts'),g2=cv.getContext('2d');let pr=0;const P=[...Array(70)].map(()=>({x:Math.random(),y:Math.random(),r:.5+Math.random()*2.2,v:.02+Math.random()*.05,a:Math.random()*6.28}));
 function draw(){pr=requestAnimationFrame(draw);if(g3&&started)try{g3.render(performance.now()-t0);}catch(e){}const w=cv.width=c.clientWidth,h=cv.height=c.clientHeight;g2.clearRect(0,0,w,h);const i=Math.max(0,START.filter(x=>x<=performance.now()-t0).length-1);
  g2.fillStyle=['#9fd0ff','#ff6b8a','#ff6b8a','#9aa0b5','#c9a8ff','#9fd0ff','#b9a0ff','#ffd24a','#3ce8a0','#ffd24a','#9fd0ff','#9fd0ff'][i]||'#fff';
  for(const p of P){p.y-=p.v/60;p.a+=.01;if(p.y<-.02){p.y=1.02;p.x=Math.random();}g2.globalAlpha=.25+.35*Math.sin(p.a*3)**2;g2.beginPath();g2.arc((p.x+Math.sin(p.a)*.01)*w,p.y*h,p.r,0,6.3);g2.fill();}}
 draw();
 function begin(){if(started)return;started=true;sndOn=true;ac();c.querySelector('#gcStart').classList.add('gone');run(0);}
 c.querySelector('#gcGo').onclick=e=>{e.stopPropagation();begin();};
 c.querySelector('#gcStart').onclick=e=>{e.stopPropagation();begin();};
 c.querySelector('#gcSkip0').onclick=e=>{e.stopPropagation();finish();};
 window.__seek=ms=>{if(started)run(ms);};   // used by our preview/recording scripts
 c.querySelector('#gcNext').onclick=e=>{e.stopPropagation();const now=performance.now()-t0;const nx=START.find(x=>x>now+50);if(nx==null){finish();return;}run(nx);};
 function finish(){if(ended)return;ended=true;timers.forEach(clearTimeout);clearInterval(sync);cancelAnimationFrame(pr);try{g3&&g3.dispose();}catch(e){}
  try{const v0=music.volume;const s0=performance.now();const fo=()=>{const k=(performance.now()-s0)/700;if(k>=1){music.pause();return;}music.volume=v0*(1-k);requestAnimationFrame(fo);};if(!music.paused)fo();}catch(e){}
  sessionStorage.setItem('gh_seen_cine','1');c.animate([{opacity:1},{opacity:0}],{duration:600,fill:'forwards'});setTimeout(()=>{c.remove();st.remove();done();},580);}
 c.querySelector('#gcSkip').onclick=e=>{e.stopPropagation();finish();};
 c.querySelector('#gcSnd').onclick=e=>{e.stopPropagation();muted=!muted;e.target.textContent=muted?'🔇 MUTED':'🔊 SOUND ON';if(muted)music.pause();else playAt(performance.now()-t0);};}

/* ---------------- MAIN MENU ---------------- */
let menuEl=null,sel=0,items=[];
const MI={continue:'play',new:'spark',why:'help',pro:'crown',hero:'swap',save:'save',load:'load',settings:'gear',exit:'power'};
function heroOf(){return HEROES.find(h=>save&&h[0]===save.hero)||HEROES[0];}
function menu(){
 save=LS('cha_save');const hasSave=!!(save&&save.hero),h=heroOf();
 const badges=hasSave?Object.keys(save.done||{}).length:0,arc=LS('gh_arcade')||{};
 if(menuEl)menuEl.remove();menuEl=document.createElement('div');menuEl.className='gm';menuEl.style.setProperty('--hc',h[3]);
 items=[['continue','▶','CONTINUE',hasSave?`${h[1]} · LV ${lvlOf(save.xp)}`:'No saved game',!hasSave],['new','✦','NEW GAME','',false],['why','❓','WHY PLAY THIS GAME?','',false],['pro','⭐','GO PRO','',false,'<span class="alk"><img src="assets/applink.webp" alt="AppLink"></span>'],['hero','🦸','CHANGE HERO',hasSave?h[1]:'',false],
  ['save','💾','SAVE GAME FILE','Download',!hasSave],['load','📂','LOAD GAME FILE','From a file',false],['settings','⚙️','SETTINGS','',false],['exit','⏻','EXIT','',false]];
 if(!hasSave)sel=1;else sel=0;
 menuEl.innerHTML=`<div class="bg"></div><canvas></canvas><div class="shd"></div><div class="hero"><img src="assets/heroes/${h[0]}.webp" alt=""></div>
 <div class="side"><div class="logo">GAMING<b>HERO</b></div><div class="tag">Don't like studying? Just play. Learn cybersecurity, machine learning and AI through games.</div>
 ${hasSave?`<div class="card"><img src="assets/heroes/${h[0]}.webp" alt=""><div><b>${esc(save.name||h[1])}</b><span>${h[1]} · Level ${lvlOf(save.xp)} · ${save.xp||0} XP · ${badges} badges · 🪙 ${arc.coins||0}</span></div></div>`:''}
 <nav>${items.map((it,i)=>`<button class="mi ${i===sel?'sel':''}" data-i="${i}" ${it[4]?'disabled':''}><i>${MI[it[0]]&&window.ghIcon?ghIcon(MI[it[0]]):it[1]}</i>${it[2]}${it[3]?`<small>${esc(it[3])}</small>`:''}${it[5]||''}</button>`).join('')}</nav></div>
 <div class="ver">GamingHero · AppQuest 2.0 · ↑ ↓ to choose, Enter to select</div>
 <div class="gp" id="gp"><div class="bx" id="gpb"></div></div><div class="gbye" id="gbye"></div>`;
 root.appendChild(menuEl);requestAnimationFrame(()=>menuEl.classList.add('on'));
 menuEl.querySelectorAll('.mi').forEach(b=>{b.onmouseenter=()=>{setSel(+b.dataset.i);};b.onclick=()=>{sndOn=true;ac();act(items[+b.dataset.i][0]);};});
 fireflies(menuEl.querySelector('canvas'));}
function setSel(i){if(i===sel)return;sel=i;SFX.move();menuEl.querySelectorAll('.mi').forEach((b,k)=>b.classList.toggle('sel',k===i));}
function move(d){let i=sel;for(let n=0;n<items.length;n++){i=(i+d+items.length)%items.length;if(!items[i][4])break;}setSel(i);}
function panel(html){const p=menuEl.querySelector('#gp');menuEl.querySelector('#gpb').className='bx';menuEl.querySelector('#gpb').innerHTML=html;p.classList.add('on');p.onclick=e=>{if(e.target===p)closePanel();};return menuEl.querySelector('#gpb');}
function closePanel(){menuEl.querySelector('#gp').classList.remove('on');}
const panelOpen=()=>menuEl&&menuEl.querySelector('#gp').classList.contains('on');
function act(k){SFX.ok();
 if(k==='continue')return leave();
 if(k==='pro'){leave();setTimeout(()=>{const b=document.getElementById('bPro');if(b)b.click();},750);return;}
 if(k==='new'){if(!(save&&save.hero)){return leave();}
  const b=panel(`<div class="k">NEW GAME</div><h2>Start a new game?</h2><p>Your current hero, XP, badges, certificates, coins and stars on this device will be erased. <b>Tip:</b> use <b>Save Game File</b> first to keep a backup.</p>
  <button class="b" id="nSave">💾 SAVE A BACKUP FIRST</button><button class="b red" id="nYes">YES, START A NEW GAME</button><button class="b alt" id="nNo">CANCEL</button>`);
  b.querySelector('#nSave').onclick=()=>{exportSave();};b.querySelector('#nYes').onclick=()=>window.GH_RESET();b.querySelector('#nNo').onclick=closePanel;return;}
 if(k==='why'){const hs=!!(save&&save.hero);
  const I={
   pad:'<path d="M6 9h4M8 7v4"/><circle cx="15.5" cy="9.5" r=".6"/><circle cx="17.5" cy="11.5" r=".6"/><path d="M7 4h10a5 5 0 0 1 5 5v2.5a5.5 5.5 0 0 1-9.9 3.3L11 13.5h-1L8.9 14.8A5.5 5.5 0 0 1 2 11.5V9a5 5 0 0 1 5-5z"/>',
   shield:'<path d="M12 3l7.5 3v5.5c0 4.6-3.2 8.3-7.5 9.5-4.3-1.2-7.5-4.9-7.5-9.5V6z"/><path d="M8.8 12.2l2.2 2.2 4.3-4.6"/>',
   chip:'<rect x="6.5" y="6.5" width="11" height="11" rx="2.5"/><path d="M9.5 2.5v4M14.5 2.5v4M9.5 17.5v4M14.5 17.5v4M2.5 9.5h4M2.5 14.5h4M17.5 9.5h4M17.5 14.5h4"/><path d="M10 14.5l2-5 2 5M10.7 12.8h2.6"/>',
   trophy:'<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4"/><path d="M12 13v4M8.5 20.5h7M9.5 17.5h5"/>',
   lock:'<rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/><circle cx="12" cy="15.5" r="1.3"/>',
   net:'<circle cx="5" cy="7" r="2"/><circle cx="5" cy="17" r="2"/><circle cx="12" cy="12" r="2.2"/><circle cx="19" cy="6" r="2"/><circle cx="19" cy="18" r="2"/><path d="M6.8 7.9l3.3 2.9M6.8 16.1l3.3-2.9M14 11l3.2-3.6M14 13l3.2 3.6"/>',
   spark:'<path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4 3.5V17h0a2.5 2.5 0 0 1-2-2.5z"/><path d="M12 7.5l.9 2.1 2.1.9-2.1.9-.9 2.1-.9-2.1-2.1-.9 2.1-.9z"/>',
   bot:'<rect x="5" y="8" width="14" height="11" rx="3"/><path d="M12 4.5V8M9.5 13h.01M14.5 13h.01M9.5 16h5"/><circle cx="12" cy="3.6" r=".9"/><path d="M2.5 12v3M21.5 12v3"/>',
   user:'<circle cx="12" cy="8" r="3.5"/><path d="M5 20a7 7 0 0 1 14 0"/>',
   map:'<path d="M9 4L3.5 6v14L9 18l6 2 5.5-2V4L15 6z"/><path d="M9 4v14M15 6v14"/>',
   doc:'<path d="M7 3.5h7l4 4V20a.5.5 0 0 1-.5.5h-10A.5.5 0 0 1 7 20z"/><path d="M14 3.5v4h4M9.5 12h6M9.5 15h6M9.5 18h3.5"/>',
   check:'<circle cx="12" cy="12" r="8.5"/><path d="M8.3 12.3l2.5 2.5 5-5.2"/>',
   medal:'<circle cx="12" cy="14.5" r="5.5"/><path d="M8.5 10L6 3.5h4l2 4 2-4h4L15.5 10"/><path d="M12 12.3l.8 1.6 1.7.2-1.2 1.2.3 1.7-1.6-.8-1.6.8.3-1.7-1.2-1.2 1.7-.2z"/>',
   people:'<circle cx="9" cy="8.5" r="3"/><circle cx="17" cy="9.5" r="2.3"/><path d="M3.5 19a5.5 5.5 0 0 1 11 0M14.5 14.6A4.5 4.5 0 0 1 21 18.5"/>'};
  const ic=(k,c)=>`<span class="ic" style="--c:${c}"><svg viewBox="0 0 24 24" aria-hidden="true">${I[k]}</svg></span>`;
  const b=panel(`<div class="kk"><i></i>Why play this game?</div><h2>Not just a game.<br>A <em>smarter</em> way to learn.</h2>
  <p class="lead">Hackers, scams and fake AI trick millions of people every day, and most people never learn how to stay safe, because learning it feels like boring homework. <b>GamingHero turns every lesson into a game</b>, so you learn by playing, not by studying.</p>
  <div class="perks">
   <div class="pk" style="--c:#8f7bff;--d:.04s"><div class="top">${ic('pad','#8f7bff')}<div><small>Play to learn</small><b>Learn without studying</b></div></div><p>No long lectures or thick books. Every level is a fun game that quietly teaches you a real skill.</p></div>
   <div class="pk" style="--c:#4aa3ff;--d:.12s"><div class="top">${ic('shield','#4aa3ff')}<div><small>Real life</small><b>Skills you'll actually use</b></div></div><p>Stop scams, protect your bKash PIN and passwords, spot fake news, and keep your family safe online.</p></div>
   <div class="pk" style="--c:#ff6fc4;--d:.2s"><div class="top">${ic('chip','#ff6fc4')}<div><small>Future skills</small><b>Understand AI</b></div></div><p>Learn how ChatGPT, video feeds and face unlock really work, and how to use AI smartly and safely.</p></div>
   <div class="pk" style="--c:#ffc23a;--d:.28s"><div class="top">${ic('trophy','#ffc23a')}<div><small>Rewards</small><b>Free, fun and rewarding</b></div></div><p>Earn XP, badges and certificates, climb the leaderboard and challenge your friends. 100% free.</p></div>
  </div>
  <div class="wsec"><div class="kk"><i></i>What you will learn</div>
  <div class="tracks4"><div class="tr" style="--c:#2f8bff">${ic('lock','#4aa3ff')}<b>Cybersecurity</b></div><div class="tr" style="--c:#14d39a">${ic('net','#2be0a6')}<b>Machine Learning</b></div><div class="tr" style="--c:#ff8a2b">${ic('spark','#ff9b45')}<b>Generative AI</b></div><div class="tr" style="--c:#a04dff">${ic('bot','#b07bff')}<b>AI Security</b></div></div></div>
  <div class="wsec"><div class="kk"><i></i>How it works</div>
  <ol class="quest">${[['user','#8f7bff','Choose your hero','from 8 heroes'],['map','#4aa3ff','Pick a track','and a mission'],['doc','#2be0a6','Read the 30-second briefing','what you learn and why'],['pad','#ff9b45','Play the game','the lesson is built in'],['check','#ff6fc4','Pass the 3-question check','prove you learned it'],['medal','#ffc23a','Earn your certificate','when you finish a track']].map((x,i)=>`<li>${ic(x[0],x[1]).replace('</svg></span>',`</svg><em>${i+1}</em></span>`)}<span><b>${x[2]}</b>${x[3]}</span></li>`).join('')}</ol></div>
  <div class="wsec"><div class="kk"><i></i>Who is it for?</div>
  <div class="who">${ic('people','#ff6fc4')}<span>Students, parents, teachers, and <b>anyone who does not love studying but loves to play</b>. Each mission takes 2–4 minutes, on your phone or PC.</span></div></div>
  <button class="b" id="wPlay">▶ ${hs?'CONTINUE PLAYING':'START PLAYING'}</button><button class="b alt" id="wIntro">WATCH THE INTRO AGAIN</button><button class="b alt" id="wBack">BACK</button>`);
  b.classList.add('wp');
  b.querySelector('#wPlay').onclick=()=>{closePanel();leave();};
  b.querySelector('#wIntro').onclick=()=>{closePanel();if(menuEl){menuEl.remove();menuEl=null;}cinematic(menu);};
  b.querySelector('#wBack').onclick=closePanel;b.scrollTop=0;return;}
 if(k==='hero'){if(!(save&&save.hero))return leave();let pick=save.hero;
  const b=panel(`<div class="k">CHANGE HERO</div><h2>Choose your hero</h2><p>Your progress stays. Only your hero changes.</p><div class="hg">${HEROES.map(h=>`<button data-h="${h[0]}" class="${h[0]===pick?'on':''}" style="--c:${h[3]}"><img src="assets/heroes/${h[0]}.webp" alt=""><b>${h[1]}</b><span>${h[2]}</span></button>`).join('')}</div>
  <button class="b" id="hOk">✔ USE THIS HERO</button><button class="b alt" id="hNo">CANCEL</button>`);
  b.querySelectorAll('[data-h]').forEach(x=>x.onclick=()=>{pick=x.dataset.h;SFX.move();b.querySelectorAll('[data-h]').forEach(y=>y.classList.toggle('on',y===x));});
  b.querySelector('#hOk').onclick=()=>{const s=LS('cha_save');s.hero=pick;localStorage.setItem('cha_save',JSON.stringify(s));location.href=base+'?menu=1';};b.querySelector('#hNo').onclick=closePanel;return;}
 if(k==='save'){exportSave(true);return;}
 if(k==='load'){const b=panel(`<div class="k">LOAD GAME FILE</div><h2>Load a saved game</h2><p>Choose a <b>.ghsave</b> file you saved before. It will replace the progress on this device.</p>
  <button class="b" id="lPick">📂 CHOOSE FILE</button><input type="file" id="lFile" accept=".ghsave,.json,application/json" hidden><div class="msg" id="lMsg"></div><button class="b alt" id="lNo">CANCEL</button>`);
  const f=b.querySelector('#lFile');b.querySelector('#lPick').onclick=()=>f.click();b.querySelector('#lNo').onclick=closePanel;
  f.onchange=()=>{const file=f.files[0];if(!file)return;if(file.size>2e6){b.querySelector('#lMsg').textContent='❌ That file is too big to be a GamingHero save.';return;}
   const r=new FileReader();r.onload=()=>{try{const d=JSON.parse(r.result);if(!d||d.app!=='GamingHero'||!d.data||!d.data.cha_save)throw 0;const cs=JSON.parse(d.data.cha_save);if(!cs||!cs.hero)throw 0;
     SAVE_KEYS.forEach(k=>{if(typeof d.data[k]==='string')localStorage.setItem(k,d.data[k]);});b.querySelector('#lMsg').innerHTML=`✅ Loaded <b>${esc(cs.name||'hero')}</b> (${esc(cs.hero.toUpperCase())}, ${cs.xp||0} XP). Restarting…`;
     setTimeout(()=>location.href=base+'?menu=1',1100);}catch(e){b.querySelector('#lMsg').textContent='❌ This is not a valid GamingHero save file.';}};r.readAsText(file);};return;}
 if(k==='settings'){const a=LS('cha_audio')||{},low=localStorage.getItem('gh_lowgfx');
  const b=panel(`<div class="k">SETTINGS</div><h2>Settings</h2>
  <button class="b alt" id="sMus">🎵 MUSIC: ${a.bgm===false?'OFF':'ON'}</button><button class="b alt" id="sSnd">🔊 SOUND EFFECTS: ${a.snd===false?'OFF':'ON'}</button>
  <button class="b alt" id="sLow">⚡ LOW GRAPHICS: ${low==='1'?'ON':low==='0'?'OFF':'AUTO'}</button><button class="b" id="sOk">DONE</button>`);
  const setA=(k)=>{const o=LS('cha_audio')||{};o[k]=o[k]===false;localStorage.setItem('cha_audio',JSON.stringify(o));act('settings');};
  b.querySelector('#sMus').onclick=()=>setA('bgm');b.querySelector('#sSnd').onclick=()=>setA('snd');
  b.querySelector('#sLow').onclick=()=>{const v=localStorage.getItem('gh_lowgfx');localStorage.setItem('gh_lowgfx',v==='1'?'0':'1');document.documentElement.classList.toggle('low',v!=='1');act('settings');};
  b.querySelector('#sOk').onclick=()=>{closePanel();};return;}
 if(k==='exit'){const h=heroOf(),y=menuEl.querySelector('#gbye');y.style.setProperty('--hc',h[3]);
  y.innerHTML=`<img src="assets/heroes/${h[0]}.webp" alt=""><h2>See you next mission${save&&save.name?', '+esc(String(save.name).split(' ')[0]):''}!</h2><p>Your progress is saved on this device.</p><button class="gp b" style="display:block;position:static;width:auto;padding:14px 26px;background:linear-gradient(135deg,#ffd24a,#ffb300);color:#071022;border-radius:12px;font:900 14px Orb,Orbitron" id="yBack">◀ BACK TO MENU</button>`;
  y.classList.add('on');y.querySelector('#yBack').onclick=()=>{y.classList.remove('on');};
  setTimeout(()=>{try{window.close();}catch(e){}},900);return;}}
function exportSave(fromMenu){const data={};SAVE_KEYS.forEach(k=>{const v=localStorage.getItem(k);if(v!=null)data[k]=v;});const s=LS('cha_save')||{};
 const file={app:'GamingHero',version:1,saved:new Date().toISOString(),hero:s.hero,name:s.name,xp:s.xp,data};
 const blob=new Blob([JSON.stringify(file,null,1)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');
 const nm=String(s.name||'hero').replace(/[^A-Za-z0-9]+/g,'-').slice(0,20)||'hero';a.href=url;a.download=`gaminghero-${nm}-${new Date().toISOString().slice(0,10)}.ghsave`;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(url);a.remove();},1000);
 if(fromMenu){const b=panel(`<div class="k">SAVE GAME FILE</div><h2>💾 Game saved to a file</h2><p>Your save file <b>${esc(a.download)}</b> was downloaded. Keep it safe! Use <b>Load Game File</b> on any phone or PC to continue exactly where you left off.</p><button class="b" id="svOk">OK</button>`);b.querySelector('#svOk').onclick=closePanel;}}
function leave(){sndOn=true;ac();removeEventListener('keydown',keys);root.classList.add('out');try{document.dispatchEvent(new PointerEvent('pointerdown'));}catch(e){}
 setTimeout(()=>{root.remove();st.remove();document.documentElement.style.overflow='';},700);}
function keys(e){if(!menuEl)return;if(panelOpen()){if(e.key==='Escape')closePanel();return;}const y=menuEl.querySelector('#gbye');if(y&&y.classList.contains('on')){if(e.key==='Escape'||e.key==='Enter')y.classList.remove('on');return;}
 if(e.key==='ArrowDown'||e.key==='s'){move(1);e.preventDefault();}else if(e.key==='ArrowUp'||e.key==='w'){move(-1);e.preventDefault();}else if(e.key==='Enter'||e.key===' '){e.preventDefault();sndOn=true;act(items[sel][0]);}}
function fireflies(cv){const g=cv.getContext('2d');let W,H;const rs=()=>{W=cv.width=innerWidth;H=cv.height=innerHeight;};rs();addEventListener('resize',rs);
 const P=Array.from({length:document.documentElement.classList.contains('low')?25:60},()=>({x:Math.random(),y:Math.random(),z:Math.random(),s:Math.random()*6}));
 (function f(t){if(!cv.isConnected)return;g.clearRect(0,0,W,H);for(const p of P){p.y-=.0004+.0006*p.z;if(p.y<-.05){p.y=1.05;p.x=Math.random();}const x=p.x*W+Math.sin(t/900+p.s)*12,y=p.y*H,a=.3+.6*Math.abs(Math.sin(t/600+p.s)),r=1+p.z*2.5;
  const gr=g.createRadialGradient(x,y,0,x,y,r*5);gr.addColorStop(0,`rgba(255,220,120,${a})`);gr.addColorStop(1,'rgba(255,220,120,0)');g.fillStyle=gr;g.beginPath();g.arc(x,y,r*5,0,7);g.fill();}requestAnimationFrame(f);})(0);}
addEventListener('keydown',keys);
if(toMenu)menu();else cinematic(menu);
})();
