/* Adds the chapter's background art (static or moving layers) behind an existing game page. */
(function(){
 const me=document.currentScript,id=me&&me.dataset.id,m=(window.GH_BG||{})[id];if(!m)return;
 const st=document.createElement('style');st.textContent=`html{background:#05070f!important}body{background:transparent!important}
 #ghbg{position:fixed;inset:0;z-index:-1;overflow:hidden;pointer-events:none}#ghbg .ly{position:absolute;inset:0;background-repeat:repeat-x;background-size:auto 100%;image-rendering:pixelated}
 #ghbg .st{position:absolute;inset:-3%;background:center/cover;animation:ghkb 40s ease-in-out infinite alternate}@keyframes ghkb{to{transform:scale(1.07) translate(-1.5%,-1%)}}
 #ghbg .sh{position:absolute;inset:0;background:linear-gradient(180deg,rgba(3,5,14,.55),rgba(3,5,14,.35) 40%,rgba(3,5,14,.75))}`;
 document.head.appendChild(st);
 const host=document.createElement('div');host.id='ghbg';const L=[];
 if(m.kind==='layers')m.layers.forEach((s,i)=>{const d=document.createElement('div');d.className='ly';d.style.backgroundImage=`url(../${s})`;host.appendChild(d);L.push({d,f:(i+1)/m.layers.length});});
 else{const d=document.createElement('div');d.className='st';d.style.backgroundImage=`url(../${m.src})`;host.appendChild(d);}
 const sh=document.createElement('div');sh.className='sh';host.appendChild(sh);document.body.prepend(host);
 if(L.length){let o=0;const loop=()=>{o+=.25;for(const l of L)l.d.style.backgroundPositionX=(-o*l.f*l.f).toFixed(1)+'px';requestAnimationFrame(loop);};requestAnimationFrame(loop);}
})();
