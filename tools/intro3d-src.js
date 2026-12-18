// SOURCE of vendor/intro3d.js. Rebuild: npm i three@0.187.0 esbuild && npx esbuild tools/intro3d-src.js --bundle --minify --format=iife --target=es2019 --legal-comments=none --outfile=vendor/intro3d.js
// GamingHero intro: real-time 3D space scenes (three.js) behind the HTML story.
// Deterministic: everything is a function of the intro time t (ms), so NEXT/seek and video capture work.
import {
  WebGLRenderer, Scene, PerspectiveCamera, SphereGeometry, Mesh, ShaderMaterial, TextureLoader, SRGBColorSpace,
  Vector3, Color, BackSide, AdditiveBlending, BufferGeometry, Float32BufferAttribute, Points, Group, RingGeometry,
  DoubleSide, CanvasTexture, Sprite, SpriteMaterial, ACESFilmicToneMapping, Vector2, MathUtils, LinearSRGBColorSpace
} from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const lerp = MathUtils.lerp, clamp = MathUtils.clamp;
const ease = x => x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x);
const easeOut = x => 1 - Math.pow(1 - clamp(x, 0, 1), 3);
const win = (t, a, b) => t >= a && t <= b;

function loadTex(url, srgb = true) {
  return new Promise((res, rej) => new TextureLoader().load(url, t => { t.colorSpace = srgb ? SRGBColorSpace : LinearSRGBColorSpace; t.anisotropy = 4; res(t); }, undefined, rej));
}
function glowTexture(stops) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128); stops.forEach(([o, col]) => gr.addColorStop(o, col));
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256); const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; return t;
}
function ringTexture() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 8; const g = c.getContext('2d');
  for (let x = 0; x < 1024; x++) {
    const u = x / 1024; let a = 0.25 + 0.35 * Math.sin(u * 80) * Math.sin(u * 13 + 1) + 0.25 * Math.sin(u * 211);
    a *= Math.sin(Math.PI * u) ** 0.6; if (u > 0.42 && u < 0.47) a *= 0.1;
    const r = 210 + 40 * Math.sin(u * 9), gg = 150 + 50 * Math.sin(u * 5 + 1), b = 255;
    g.fillStyle = `rgba(${r | 0},${gg | 0},${b},${clamp(a, 0, 1).toFixed(3)})`; g.fillRect(x, 0, 1, 8);
  }
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; return t;
}

const EARTH_VS = `varying vec2 vUv; varying vec3 vN; varying vec3 vW;
void main(){ vUv=uv; vN=normalize(mat3(modelMatrix)*normal); vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
const EARTH_FS = `uniform sampler2D day,night,water,clouds; uniform vec3 sunDir; uniform float cloudShift;
varying vec2 vUv; varying vec3 vN; varying vec3 vW;
void main(){
  vec3 N=normalize(vN), L=normalize(sunDir), V=normalize(cameraPosition-vW);
  float ndl=dot(N,L);
  vec3 d=texture2D(day,vUv).rgb, n=texture2D(night,vUv).rgb;
  float w=texture2D(water,vUv).r;
  float cl=texture2D(clouds,vUv+vec2(cloudShift,0.)).r;
  float dayK=smoothstep(-.18,.22,ndl);
  vec3 col=d*(max(ndl,0.)*1.35+.015)*(1.-cl*.35);
  vec3 R=reflect(-L,N); float sp=pow(max(dot(R,V),0.),46.)*w*smoothstep(0.,.2,ndl);
  col+=vec3(1.,.93,.8)*sp*.55;
  col+=n*vec3(1.,.78,.45)*(1.-dayK)*2.2*(1.-cl*.8);
  float fres=pow(1.-max(dot(N,V),0.),3.);
  col+=vec3(.25,.55,1.)*fres*(.25+.9*smoothstep(-.3,.6,ndl));
  float term=exp(-abs(ndl)*14.)*.35; col+=vec3(1.,.45,.2)*term*fres*2.;
  gl_FragColor=vec4(col,1.);
}`;
const CLOUD_FS = `uniform sampler2D clouds; uniform vec3 sunDir; uniform float cloudShift; varying vec2 vUv; varying vec3 vN; varying vec3 vW;
void main(){ vec3 N=normalize(vN); float ndl=dot(N,normalize(sunDir)); float a=texture2D(clouds,vUv+vec2(cloudShift,0.)).r;
  vec3 c=vec3(1.)*(max(ndl,0.)*1.25+.02)+vec3(1.,.5,.3)*exp(-abs(ndl)*10.)*.25; gl_FragColor=vec4(c,a*.92*smoothstep(-.35,.1,ndl+.2)); }`;
const ATM_VS = `varying vec3 vN; varying vec3 vW; varying vec3 vNv; void main(){ vN=normalize(mat3(modelMatrix)*normal); vNv=normalize(normalMatrix*normal); vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;
const ATM_FS = `uniform vec3 sunDir; uniform vec3 tint; uniform float power; uniform float limb; varying vec3 vN; varying vec3 vW; varying vec3 vNv;
void main(){ float d=-normalize(vNv).z; float k=pow(smoothstep(0.,limb,d),power);
  float lit=.25+.95*smoothstep(-.45,.6,dot(normalize(vN),normalize(sunDir))); gl_FragColor=vec4(tint*k*lit*1.5,k); }`;
const ALIEN_FS = `uniform vec3 sunDir; uniform float time; varying vec2 vUv; varying vec3 vN; varying vec3 vW;
float h(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*n3(p);p*=2.03;a*=.5;}return s;}
void main(){ vec3 N=normalize(vN), V=normalize(cameraPosition-vW); vec3 p=N*3.;
  float band=sin(N.y*18.+fbm(p+vec3(time*.02,0,0))*6.)*.5+.5; float f=fbm(p*1.7);
  vec3 c=mix(vec3(.16,.05,.36),vec3(.62,.32,.95),band); c=mix(c,vec3(.95,.45,.85),smoothstep(.55,.8,f)*.6);
  float ndl=dot(N,normalize(sunDir)); c*=max(ndl,0.)*1.3+.04;
  float fres=pow(1.-max(dot(N,V),0.),3.); c+=vec3(.75,.35,1.)*fres*(.3+.8*max(ndl+.3,0.));
  gl_FragColor=vec4(c,1.); }`;
const PTS_VS = `attribute float size; attribute float alpha; attribute vec3 color; varying float vA; varying vec3 vC; uniform float pr; uniform float k; uniform float maxF;
void main(){ vA=alpha; vC=color; vec4 mv=modelViewMatrix*vec4(position,1.); gl_PointSize=size*pr*min(k/-mv.z,maxF); gl_Position=projectionMatrix*mv; }`;
const PTS_FS = `varying float vA; varying vec3 vC; void main(){ vec2 d=gl_PointCoord-.5; float r=length(d); float a=smoothstep(.5,0.,r); gl_FragColor=vec4(vC*a*1.4,a*vA); }`;

export async function init(host, opts = {}) {
  const base = opts.base || 'assets/intro/';
  const canvas = document.createElement('canvas'); canvas.className = 'g3dc'; host.appendChild(canvas);
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
  const pr = Math.min(window.devicePixelRatio || 1, opts.maxPR || 1.5); renderer.setPixelRatio(pr);
  renderer.toneMapping = ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  const scene = new Scene(); scene.background = new Color(0x02030a);
  const cam = new PerspectiveCamera(38, 1, 0.05, 4000);
  const [day, night, water, clouds] = await Promise.all([loadTex(base + 'earth-day.webp'), loadTex(base + 'earth-night.webp'), loadTex(base + 'earth-water.webp', false), loadTex(base + 'earth-clouds.webp', false)]);
  const sunDir = new Vector3(-1, 0.35, 0.55).normalize();
  // stars
  const NS = 7000, sp = [], ss = [], sa = [], sc = [];
  for (let i = 0; i < NS; i++) { const u = Math.random() * 2 - 1, th = Math.random() * Math.PI * 2, r = 900; const s = Math.sqrt(1 - u * u);
    sp.push(r * s * Math.cos(th), r * u, r * s * Math.sin(th)); const big = Math.random() < 0.03; ss.push(big ? 6 + Math.random() * 6 : 1.5 + Math.random() * 3); sa.push(0.35 + Math.random() * 0.65);
    const tint = Math.random(); sc.push(tint < 0.15 ? 0.7 : 1, tint < 0.15 ? 0.8 : tint > 0.9 ? 0.85 : 1, tint > 0.9 ? 0.7 : 1); }
  const sg = new BufferGeometry(); sg.setAttribute('position', new Float32BufferAttribute(sp, 3)); sg.setAttribute('size', new Float32BufferAttribute(ss, 1)); sg.setAttribute('alpha', new Float32BufferAttribute(sa, 1)); sg.setAttribute('color', new Float32BufferAttribute(sc, 3));
  const ptsMat = (k = 300, maxF = 99) => new ShaderMaterial({ vertexShader: PTS_VS, fragmentShader: PTS_FS, uniforms: { pr: { value: pr }, k: { value: k }, maxF: { value: maxF } }, transparent: true, depthWrite: false, blending: AdditiveBlending });
  const stars = new Points(sg, ptsMat()); scene.add(stars);
  // Earth
  const earth = new Group(); scene.add(earth);
  const eU = { day: { value: day }, night: { value: night }, water: { value: water }, clouds: { value: clouds }, sunDir: { value: sunDir }, cloudShift: { value: 0 } };
  const eMesh = new Mesh(new SphereGeometry(1, 128, 96), new ShaderMaterial({ vertexShader: EARTH_VS, fragmentShader: EARTH_FS, uniforms: eU })); earth.add(eMesh);
  const cMesh = new Mesh(new SphereGeometry(1.008, 128, 96), new ShaderMaterial({ vertexShader: EARTH_VS, fragmentShader: CLOUD_FS, uniforms: eU, transparent: true, depthWrite: false })); earth.add(cMesh);
  const atm = new Mesh(new SphereGeometry(1.055, 96, 64), new ShaderMaterial({ vertexShader: ATM_VS, fragmentShader: ATM_FS, uniforms: { sunDir: { value: sunDir }, tint: { value: new Color(0.3, 0.62, 1.0) }, power: { value: 1.6 }, limb: { value: 0.32 } }, side: BackSide, transparent: true, blending: AdditiveBlending, depthWrite: false }));
  atm.scale.setScalar(1.0); earth.add(atm);
  earth.rotation.z = 0.41;
  // sun
  const sunTex = glowTexture([[0, 'rgba(255,255,255,1)'], [0.08, 'rgba(255,246,220,1)'], [0.2, 'rgba(255,210,150,.55)'], [0.5, 'rgba(255,170,90,.12)'], [1, 'rgba(255,150,80,0)']]);
  const sun = new Sprite(new SpriteMaterial({ map: sunTex, blending: AdditiveBlending, depthWrite: false, transparent: true })); sun.scale.setScalar(60); scene.add(sun);
  // alien planet with rings
  const alien = new Group(); scene.add(alien);
  const aU = { sunDir: { value: new Vector3(0.6, 0.5, 0.4).normalize() }, time: { value: 0 } };
  alien.add(new Mesh(new SphereGeometry(1, 128, 96), new ShaderMaterial({ vertexShader: EARTH_VS, fragmentShader: ALIEN_FS, uniforms: aU })));
  const aAtm = new Mesh(new SphereGeometry(1.06, 96, 64), new ShaderMaterial({ vertexShader: ATM_VS, fragmentShader: ATM_FS, uniforms: { sunDir: aU.sunDir, tint: { value: new Color(0.8, 0.35, 1.0) }, power: { value: 1.6 }, limb: { value: 0.33 } }, side: BackSide, transparent: true, blending: AdditiveBlending, depthWrite: false }));
  aAtm.scale.setScalar(1.0); alien.add(aAtm);
  const ring = new Mesh(new RingGeometry(1.35, 2.4, 256, 1), new ShaderMaterial({
    uniforms: { map: { value: ringTexture() } }, transparent: true, side: DoubleSide, depthWrite: false,
    vertexShader: `varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform sampler2D map; varying vec3 vP; void main(){ float r=(length(vP.xy)-1.35)/1.05; vec4 c=texture2D(map,vec2(r,.5)); gl_FragColor=vec4(c.rgb*1.1,c.a*.85); }` }));
  ring.rotation.x = Math.PI / 2.35; ring.rotation.y = 0.25; alien.add(ring);
  const moon = new Mesh(new SphereGeometry(1, 48, 32), new ShaderMaterial({ vertexShader: EARTH_VS, uniforms: { sunDir: aU.sunDir },
    fragmentShader: `uniform vec3 sunDir; varying vec3 vN; void main(){ float l=max(dot(normalize(vN),normalize(sunDir)),0.); gl_FragColor=vec4(vec3(1.,.72,.45)*(l*1.2+.03),1.); }` }));
  scene.add(moon);
  // comets (8 hero colours), trails of glowing points
  const HC = (opts.colors || ['#2f8bff', '#a04dff', '#ffd24a', '#ff4d2e', '#14d39a', '#c0c6d8', '#9fe0ff', '#ff3fa4']).map(c => new Color(c));
  const TL = 46, NC = HC.length;
  const cg = new BufferGeometry(); const cpos = new Float32Array(NC * TL * 3), csz = new Float32Array(NC * TL), cal = new Float32Array(NC * TL), ccol = new Float32Array(NC * TL * 3);
  for (let k = 0; k < NC; k++) for (let i = 0; i < TL; i++) { const j = k * TL + i; ccol.set([HC[k].r, HC[k].g, HC[k].b], j * 3); csz[j] = i === 0 ? 16 : 9 * (1 - i / TL) + 1.5; }
  cg.setAttribute('position', new Float32BufferAttribute(cpos, 3)); cg.setAttribute('size', new Float32BufferAttribute(csz, 1)); cg.setAttribute('alpha', new Float32BufferAttribute(cal, 1)); cg.setAttribute('color', new Float32BufferAttribute(ccol, 3));
  const comets = new Points(cg, ptsMat(34, 2.6)); comets.frustumCulled = false; scene.add(comets);
  const CS = [...Array(NC)].map((_, k) => ({ s: new Vector3(5 + k * 0.9, 5.5 - k * 0.25, -26 - k * 2), e: new Vector3(-0.6 + k * 0.17, 0.97, -0.25 - (k % 3) * 0.08).normalize().multiplyScalar(1.01), t0: 36800 + k * 400, dur: 2500 }));

  // post
  const composer = new EffectComposer(renderer); composer.addPass(new RenderPass(scene, cam));
  const bloom = new UnrealBloomPass(new Vector2(256, 256), 0.85, 0.55, 0.72); composer.addPass(bloom); composer.addPass(new OutputPass());
  function resize() { const w = host.clientWidth || innerWidth, h = host.clientHeight || innerHeight; renderer.setSize(w, h, false); composer.setSize(w, h); cam.aspect = w / h; cam.updateProjectionMatrix(); }
  resize(); addEventListener('resize', resize);
  const portrait = () => cam.aspect < 0.9;

  // ------------------------------------------------------------ shots
  const tmp = new Vector3();
  function shotEarthIntro(t) {               // 0 - 6.6 s: slow push-in on a rotating Earth, sun behind left
    const k = easeOut(t / 6600), d = lerp(portrait() ? 9.5 : 7.4, portrait() ? 6.4 : 4.6, k);
    earth.position.set(0, portrait() ? 0.25 : 0.18, 0); earth.scale.setScalar(1); earth.visible = true;
    eMesh.rotation.y = cMesh.rotation.y = -1.9 + t * 0.00006; cMesh.rotation.y += t * 0.00002;
    cam.position.set(lerp(-0.6, 0.25, k), lerp(0.55, 0.3, k), d); cam.lookAt(0, portrait() ? -0.15 : 0.05, 0);
    sun.position.copy(sunDir).multiplyScalar(700); sun.scale.setScalar(110);
  }
  function shotAlien(t) {                    // 29 - 36.6 s: on the alien world's horizon, Earth a blue dot far away
    const u = (t - 29000) / 7600, k = ease(u); alien.visible = moon.visible = true; earth.visible = true;
    alien.position.set(0, -1.0, 0); alien.scale.setScalar(1); alien.rotation.y = t * 0.00003;
    aU.time.value = t / 1000;
    cam.position.set(lerp(-0.25, 0.25, k), lerp(0.35, 0.42, k), lerp(2.25, 2.05, k)); cam.lookAt(0, 0.62, -2);
    earth.position.set(portrait() ? -1.2 : -3.6, 3.2, -14); earth.scale.setScalar(0.42); eMesh.rotation.y = cMesh.rotation.y = 1.2 + t * 0.00008;
    moon.position.set(portrait() ? 2.0 : 4.6, 2.6, -11); moon.scale.setScalar(0.5);
    sun.position.set(30, 18, -60); sun.scale.setScalar(26);
    sunDir.set(0.35, 0.25, 0.9).normalize();
  }
  function shotArrival(t) {                  // 36 - 42.6 s: Earth fills the bottom, 8 heroes streak in
    const u = (t - 36000) / 6600, k = ease(u); earth.visible = true; earth.scale.setScalar(1);
    earth.position.set(0, 0, 0); eMesh.rotation.y = cMesh.rotation.y = 0.6 + t * 0.00004;
    const p = portrait();
    cam.position.set(lerp(0.2, -0.05, k), lerp(p ? 2.3 : 1.62, p ? 2.15 : 1.5, k), lerp(p ? 2.6 : 1.5, p ? 2.4 : 1.35, k)); cam.lookAt(0, p ? 1.45 : 1.25, -1.5);
    sunDir.set(-0.9, 0.55, 0.2).normalize(); sun.position.copy(sunDir).multiplyScalar(700); sun.scale.setScalar(90);
    comets.visible = true; const pa = cg.attributes.position, al = cg.attributes.alpha;
    for (let c = 0; c < NC; c++) { const C = CS[c];
      for (let i = 0; i < TL; i++) { const j = c * TL + i; const uu = (t - i * 22 - C.t0) / C.dur;
        if (uu < 0 || uu > 1) { al.array[j] = 0; pa.array[j * 3 + 1] = 99; continue; }
        const e = uu * uu; tmp.lerpVectors(C.s, C.e, e); tmp.y += Math.sin(uu * Math.PI) * 0.6;
        pa.array.set([tmp.x, tmp.y, tmp.z], j * 3); al.array[j] = (i === 0 ? 1 : (1 - i / TL) * 0.85) * (uu > 0.97 ? (1 - uu) / 0.03 : 1); } }
    pa.needsUpdate = al.needsUpdate = true;
  }
  function shotSunrise(t) {                  // 77 - 82.6 s: sunrise over the curve of Earth, slow push-in
    const u = (t - 77000) / 5600, k = ease(u); earth.visible = true; earth.position.set(0, 0, 0); earth.scale.setScalar(1);
    eMesh.rotation.y = cMesh.rotation.y = 2.4 + t * 0.00003;
    const p = portrait();
    cam.position.set(0, lerp(p ? 1.95 : 1.42, p ? 1.9 : 1.36, k), lerp(p ? 3.2 : 2.1, p ? 3.0 : 1.95, k)); cam.lookAt(0, p ? 1.05 : 0.95, -2);
    sunDir.set(0.0, 0.18 + 0.12 * k, -1).normalize(); sun.position.set(0, lerp(1.0, 2.2, k), -12); sun.scale.setScalar(lerp(7, 9, k));
  }
  function shotLogo(t) {                     // 82 - 90 s: pull back from the sunrise, Earth glowing under the logo
    const u = (t - 82000) / 8000, k = easeOut(u); earth.visible = true; earth.position.set(0, 0, 0); earth.scale.setScalar(1);
    eMesh.rotation.y = cMesh.rotation.y = 2.4 + t * 0.00003; const p = portrait();
    cam.position.set(0, lerp(p ? 2.4 : 1.6, p ? 2.9 : 2.05, k), lerp(p ? 3.6 : 2.3, p ? 4.6 : 3.2, k)); cam.lookAt(0, p ? 1.5 : 1.25, -2);
    sunDir.set(0.0, 0.32, -1).normalize(); sun.position.set(0, 2.6, -12); sun.scale.setScalar(lerp(9, 6, k));
  }
  function shotSpace(t) {                    // every other scene: a slow drift through the stars behind the story
    cam.position.set(0, 0, 0.01); cam.lookAt(Math.sin(t * 0.00004) * 10, Math.cos(t * 0.00003) * 3, -100);
    sun.position.set(-300, 120, -700); sun.scale.setScalar(40);
  }
  const WINDOWS = [[0, 999999, shotSpace], [0, 6700, shotEarthIntro], [28800, 36700, shotAlien], [35900, 42700, shotArrival], [76800, 82700, shotSunrise], [81900, 999999, shotLogo]];
  let lastOn = false;
  return {
    canvas,
    render(t) {
      const w = WINDOWS.filter(([a, b]) => win(t, a, b)).pop();
      if (!w) { if (lastOn) { canvas.style.visibility = 'hidden'; lastOn = false; } return false; }
      if (!lastOn) { canvas.style.visibility = 'visible'; lastOn = true; }
      earth.visible = alien.visible = moon.visible = comets.visible = false; sunDir.set(-1, 0.35, 0.55).normalize();
      w[2](t);
      eU.cloudShift.value = t * 0.0000012;
      stars.rotation.y = t * 0.000004;
      composer.render(); return true;
    },
    resize, dispose() { removeEventListener('resize', resize); renderer.dispose(); canvas.remove(); }
  };
}
window.Intro3D = { init };
