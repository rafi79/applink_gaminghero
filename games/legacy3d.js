/* GamingHero: adds the shared live 3D backdrop behind older standalone games. */
(function(){
 var tr=document.currentScript&&document.currentScript.dataset.track||'t1';
 var look=(new Date().getHours()>=18||new Date().getHours()<6)?4:1;
 var host=document.createElement('div');host.id='bg3dL';host.style.cssText='position:fixed;inset:0;z-index:-1;pointer-events:none;overflow:hidden';
 var shade=document.createElement('div');shade.style.cssText='position:absolute;inset:0;background:linear-gradient(180deg,rgba(3,5,14,.35),rgba(3,5,14,.15) 40%,rgba(3,5,14,.6))';
 function mount(){try{GH3D.backdrop(host,tr,look);host.appendChild(shade);document.documentElement.classList.add('gh3d-on');window.GH3Don=function(){return true};}catch(e){console.warn(e)}}
 function boot(){document.body.prepend(host);if(window.GH3D&&GH3D.ok)return mount();addEventListener('gh3d-ready',mount);var s=document.createElement('script');s.src='../vendor/gh3d.js';s.async=true;document.head.appendChild(s);}
 if(document.body)boot();else addEventListener('DOMContentLoaded',boot);
 var st=document.createElement('style');st.textContent='html.gh3d-on,html.gh3d-on body{background:transparent!important}#bg3dL canvas.g3d{position:absolute;inset:0;width:100%;height:100%}';document.head.appendChild(st);
})();
