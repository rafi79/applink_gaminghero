/* ByteBeasts world: realistic-stylised island with PBR terrain, instanced grass, trees, rocks, water shader and sky. */
import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { fbm, noise2, noise3, canvasTex, noiseNormal, gloss, glow, metal, std } from './bytebeasts-gfx.js';

export const ISL = 64;
export const ZA = { t1: -Math.PI / 4, t2: Math.PI / 4, t3: 3 * Math.PI / 4, t4: -3 * Math.PI / 4 };
export const ZCOL = { t1: [0x3f7f4a, 0x2a5f4a], t2: [0x4f8a2a, 0x356a22], t3: [0x7a9a2a, 0xa08a32], t4: [0x5a6a42, 0x4e5048] };
const ZTINT = { t1: 0x4aa0ff, t2: 0x2affa0, t3: 0xffa04a, t4: 0xa070ff };
export function zoneAt(x, z) { if (Math.hypot(x, z) < 13) return null; const a = Math.atan2(z, x); let best = 't1', bd = 9; for (const k in ZA) { const d = Math.abs(((a - ZA[k]) + Math.PI * 3) % (Math.PI * 2) - Math.PI); if (d < bd) { bd = d; best = k; } } return best; }
export const zoneCenter = (tr, r = 36) => new THREE.Vector3(Math.cos(ZA[tr]) * r, 0, Math.sin(ZA[tr]) * r);
export function coast(x, z) { const a = Math.atan2(z, x); return ISL - 4 + fbm(Math.cos(a) * 2 + 5, Math.sin(a) * 2, 3) * 9; }
export function hAt(x, z) {
  const r = Math.hypot(x, z), c = coast(x, z);
  let h = 0.6 + fbm(x * 0.035, z * 0.035, 4) * 3.2 + Math.max(0, fbm(x * 0.02 + 9, z * 0.02, 3)) * 4;
  /* guard ridge is hillier */
  const zn = zoneAt(x, z); if (zn === 't4') h += Math.max(0, fbm(x * 0.06, z * 0.06, 3)) * 5 * Math.min(1, (r - 14) / 10);
  if (zn === 't2') { const lc = zoneCenter('t2', 38), d = Math.hypot(x - lc.x, z - lc.z); h -= Math.max(0, 1 - d / 9) * 2.6; }
  const plaza = Math.max(0, Math.min(1, (r - 12) / 6)); h = 0.35 + (h - 0.35) * plaza;
  const shore = Math.max(0, Math.min(1, (c - r) / 7)); h = h * shore + (1 - shore) * (-1.6 + (c - r + 7) / 7 * 1.8);
  return h;
}

export function buildWorld(scene, R, Q) {
  const LOW = Q.low, anims = [], COL = [], PROPS = [], fx = {}, INST = [];
  const rnd = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();

  /* ---------- sky + sun + environment ---------- */
  const sky = new Sky(); sky.scale.setScalar(4000);
  const su = sky.material.uniforms; su.turbidity.value = 5.5; su.rayleigh.value = 1.4; su.mieCoefficient.value = 0.004; su.mieDirectionalG.value = 0.82;
  const sunDir = new THREE.Vector3().setFromSphericalCoords(1, THREE.MathUtils.degToRad(52), THREE.MathUtils.degToRad(215));
  su.sunPosition.value.copy(sunDir);
  const pm = new THREE.PMREMGenerator(R); const envScene = new THREE.Scene(); const sk2 = sky.clone(); envScene.add(sk2);
  scene.environment = pm.fromScene(envScene, 0, 0.1, 5000).texture; scene.environmentIntensity = 0.45; pm.dispose();
  const dome = new THREE.Mesh(new THREE.SphereGeometry(3000, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { sd: { value: sunDir }, top: { value: new THREE.Color(0x2f7fe0) }, hor: { value: new THREE.Color(0xcfe6f6) }, bot: { value: new THREE.Color(0x9ec8e8) } },
    vertexShader: 'varying vec3 vp;void main(){vp=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w;}',
    fragmentShader: `uniform vec3 sd,top,hor,bot;varying vec3 vp;void main(){float h=vp.y;vec3 c=h>0.?mix(hor,top,pow(smoothstep(0.,.55,h),.7)):mix(hor,bot,smoothstep(0.,-.2,h));float s=max(dot(vp,normalize(sd)),0.);c+=vec3(1.,.85,.6)*(pow(s,8.)*.25+pow(s,900.)*.9);gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` }));
  dome.renderOrder = -1; scene.add(dome); anims.push(() => {}); fx.dome = dome;
  scene.fog = new THREE.FogExp2(0xb4d0e6, LOW ? 0.0065 : 0.0052);
  const sun = new THREE.DirectionalLight(0xfff0dc, 3.2); sun.position.copy(sunDir).multiplyScalar(80); scene.add(sun); scene.add(sun.target);
  const hemi = new THREE.HemisphereLight(0xcfe6ff, 0x4a5a2a, 0.35); scene.add(hemi);
  if (!LOW || Q.shadows) { sun.castShadow = true; sun.shadow.mapSize.set(LOW ? 1024 : 2048, LOW ? 1024 : 2048); const sc = sun.shadow.camera; sc.left = sc.bottom = -30; sc.right = sc.top = 30; sc.near = 1; sc.far = 200; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03; sun.shadow.radius = 3; }
  fx.sun = sun; fx.sunDir = sunDir;

  /* ---------- terrain ---------- */
  const seg = LOW ? 150 : 260, size = ISL * 2 + 24;
  const tg = new THREE.PlaneGeometry(size, size, seg, seg); tg.rotateX(-Math.PI / 2);
  const tp = tg.attributes.position; const cols = new Float32Array(tp.count * 3);
  for (let i = 0; i < tp.count; i++) { const x = tp.getX(i), z = tp.getZ(i); tp.setY(i, hAt(x, z)); }
  tg.computeVertexNormals();
  const ground = new THREE.Mesh(tg, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0, map: canvasTex(256, 256, (g, w) => { const img = g.createImageData(w, w); for (let i = 0; i < w * w; i++) { const x = i % w, y = (i / w) | 0; const v = 150 + (noise2(x * 0.09, y * 0.09) * 0.5 + noise2(x * 0.31, y * 0.31) * 0.35 + Math.random() * 0.3) * 55; img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = Math.max(0, Math.min(255, v)); img.data[i * 4 + 3] = 255; } g.putImageData(img, 0, 0); }, { repeat: 36 }), normalMap: noiseNormal(256, 10, 3, 4), normalScale: new THREE.Vector2(0.8, 0.8) }));
  ground.material.normalMap.repeat.set(30, 30);
  ground.receiveShadow = true; scene.add(ground);
  const recolor = (cleansed) => {
    const c = new THREE.Color(), d = new THREE.Color(), n = tg.attributes.normal;
    for (let i = 0; i < tp.count; i++) {
      const x = tp.getX(i), y = tp.getY(i), z = tp.getZ(i), r = Math.hypot(x, z), zn = zoneAt(x, z), slope = 1 - n.getY(i);
      const v = fbm(x * 0.08, z * 0.08, 3);
      if (y < -0.3) c.set(0xc9b48a).lerp(d.set(0x8a7a5a), Math.min(1, -y / 1.6));
      else if (y < 0.25 && r > 30) c.set(0xc8ae78).lerp(d.set(0xb89a64), v + 0.5);
      else if (r < 12.6) c.set(0xa8a294);
      else if (!zn) c.set(0x7aa85a);
      else { c.set(ZCOL[zn][0]).lerp(d.set(ZCOL[zn][1]), Math.max(0, Math.min(1, v + 0.5))); c.lerp(d.set(ZTINT[zn]), 0.08); if (!cleansed[zn]) c.lerp(d.set(0x4a2a5a), 0.38); }
      if (slope > 0.22 && y > 0.3) c.lerp(d.set(0x8a8478), Math.min(1, (slope - 0.22) * 3));
      c.multiplyScalar(0.92 + v * 0.18);
      cols[i * 3] = c.r; cols[i * 3 + 1] = c.g; cols[i * 3 + 2] = c.b;
    }
    tg.setAttribute('color', new THREE.BufferAttribute(cols, 3)); tg.attributes.color.needsUpdate = true;
    if (fx.grass) recolorGrass(cleansed);
  };

  /* ---------- water ---------- */
  const wu = { t: { value: 0 }, sunDir: { value: sunDir }, deep: { value: new THREE.Color(0x05304f) }, shallow: { value: new THREE.Color(0x16a0b0) }, skyc: { value: new THREE.Color(0x7ab0dc) }, isl: { value: ISL } };
  const water = new THREE.Mesh(new THREE.PlaneGeometry(900, 900, 1, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
    uniforms: Object.assign(THREE.UniformsUtils.clone(THREE.UniformsLib.fog), wu), transparent: true, fog: true,
    vertexShader: `varying vec3 wp;
#include <fog_pars_vertex>
void main(){vec4 w=modelMatrix*vec4(position,1.);wp=w.xyz;vec4 mvPosition=viewMatrix*w;gl_Position=projectionMatrix*mvPosition;
#include <fog_vertex>
}`,
    fragmentShader: `uniform float t,isl;uniform vec3 sunDir,deep,shallow,skyc;varying vec3 wp;
#include <fog_pars_fragment>
float h(vec2 p){return sin(p.x*.35+t*1.1)*.5+sin(p.y*.42-t*.9)*.5+sin((p.x+p.y)*.8+t*1.7)*.25+sin((p.x-p.y)*1.6-t*2.1)*.12;}
void main(){vec2 p=wp.xz;float e=.15;vec3 n=normalize(vec3(h(p-vec2(e,0.))-h(p+vec2(e,0.)),2.2,h(p-vec2(0.,e))-h(p+vec2(0.,e))));
vec3 v=normalize(cameraPosition-wp);float fr=pow(1.-max(dot(n,v),0.),4.);
float r=length(p);float sh=smoothstep(isl+14.,isl-6.,r);
vec3 col=mix(deep,shallow,sh*.85);col=mix(col,skyc,fr*.45);
float sp=pow(max(dot(reflect(-sunDir,n),v),0.),180.);col+=vec3(1.,.95,.85)*sp*2.2;
float foam=smoothstep(.55,1.,sin(r*1.6-t*1.8)*.5+.5)*smoothstep(isl+6.,isl-3.,r)*smoothstep(isl-10.,isl-5.,r);
col=mix(col,vec3(1.),foam*.7);
gl_FragColor=vec4(col,mix(.82,.96,fr));
#include <tonemapping_fragment>
#include <colorspace_fragment>
#include <fog_fragment>
}`
  }));
  water.position.y = -0.55; scene.add(water); anims.push(t => wu.t.value = t);
  fx.water = water;

  /* ---------- helpers ---------- */
  const free = (x, z, r) => !COL.some(c => Math.hypot(c.x - x, c.z - z) < c.r + r);
  function spot(tr, rmin, rmax, spread, rr = 2) { for (let k = 0; k < 60; k++) { const a = ZA[tr] + (rnd() * 2 - 1) * spread, r = rmin + rnd() * (rmax - rmin), x = Math.cos(a) * r, z = Math.sin(a) * r; if (r < coast(x, z) - 8 && free(x, z, rr)) return [x, z]; } return null; }
  const place = (g, x, z, r, rot = rnd() * 6.28, sink = 0) => { g.position.set(x, hAt(x, z) - sink, z); g.rotation.y = rot; scene.add(g); if (r) COL.push({ x, z, r }); if (r && r < 3) PROPS.push(g); return g; };
  const shadow = m => { m.castShadow = true; m.receiveShadow = true; return m; };

  /* ---------- reusable geometries ---------- */
  function blobGeo(detail, amp, freq, seed = 0) { const g = new THREE.IcosahedronGeometry(1, detail); const p = g.attributes.position, v = new THREE.Vector3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = noise3(v.x * freq + seed, v.y * freq, v.z * freq) * amp; v.multiplyScalar(1 + n); p.setXYZ(i, v.x, v.y, v.z); } g.computeVertexNormals(); return g; }
  function vcol(g, base, varAmt = 0.15, seed = 0) { const c = new THREE.Color(base), p = g.attributes.position, a = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const k = 1 + noise3(p.getX(i) * 2 + seed, p.getY(i) * 2, p.getZ(i) * 2) * varAmt * 2 + (p.getY(i) * 0.08); a[i * 3] = c.r * k; a[i * 3 + 1] = c.g * k; a[i * 3 + 2] = c.b * k; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; }
  const barkN = noiseNormal(128, 6, 4, 3); barkN.repeat.set(1, 3);
  const barkM = new THREE.MeshStandardMaterial({ color: 0x6a5038, roughness: 0.95, normalMap: barkN, normalScale: new THREE.Vector2(1.2, 1.2) });
  const leafN = noiseNormal(128, 14, 3, 3);
  const leafM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, normalMap: leafN, normalScale: new THREE.Vector2(0.9, 0.9) });
  function trunkGeo(h = 3, r = 0.3, bend = 0.4) { const g = new THREE.CylinderGeometry(r * 0.55, r, h, 9, 6); g.translate(0, h / 2, 0); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) / h; p.setX(i, p.getX(i) + Math.sin(y * 2.2) * bend * y); } g.computeVertexNormals(); return g; }
  /* broadleaf tree prototypes */
  function treeProto(seed, leaf) {
    const parts = [];
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + seed, rr = i === 0 ? 0 : 1.1; const b = blobGeo(2, 0.22, 1.3, seed + i); b.scale(1.3, 1.05, 1.3); b.translate(Math.cos(a) * rr, 3.6 + (i === 0 ? 0.9 : rnd() * 0.6), Math.sin(a) * rr); parts.push(vcol(b, leaf, 0.18, seed + i)); }
    return { trunk: trunkGeo(3.6, 0.32, 0.35), crown: mergeGeometries(parts) };
  }
  function instanced(geo, mat, list, castShadow = true) { const m = new THREE.InstancedMesh(geo, mat, list.length); INST.push({ m, list }); const o = new THREE.Object3D(); list.forEach((t, i) => { o.position.set(t[0], t[1], t[2]); o.rotation.set(0, t[3], 0); o.scale.setScalar(t[4]); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.castShadow = castShadow; m.receiveShadow = true; scene.add(m); return m; }

  /* ---------- plaza + core ---------- */
  {
    const tile = canvasTex(512, 512, (g, w) => { g.fillStyle = '#6a665e'; g.fillRect(0, 0, w, w); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const v = 120 + Math.random() * 30; g.fillStyle = `rgb(${v},${v - 4},${v - 14})`; g.fillRect(x * 64 + 2, y * 64 + 2, 60, 60); } g.globalAlpha = 0.15; for (let i = 0; i < 2000; i++) { g.fillStyle = Math.random() > 0.5 ? '#000' : '#fff'; g.fillRect(Math.random() * w, Math.random() * w, 2, 2); } }, { repeat: 6 });
    const plaza = new THREE.Mesh(new THREE.CylinderGeometry(12.4, 12.8, 0.6, 64), new THREE.MeshStandardMaterial({ map: tile, roughness: 0.85, normalMap: noiseNormal(128, 12, 1.5, 3) }));
    plaza.position.y = 0.12; plaza.receiveShadow = true; scene.add(plaza);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(11.4, 0.12, 8, 96), glow(0x5ab0ff, 1.6)); ring.rotation.x = Math.PI / 2; ring.position.y = 0.44; scene.add(ring);
    for (const tr in ZA) { const a = ZA[tr]; const s = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.06, 1.2), glow({ t1: 0x2f8bff, t2: 0x14d39a, t3: 0xff8a2b, t4: 0xa04dff }[tr], 1.4)); s.position.set(Math.cos(a) * 10.3, 0.44, Math.sin(a) * 10.3); s.rotation.y = -a; scene.add(s); }
    const core = new THREE.Group();
    const stone = new THREE.MeshStandardMaterial({ color: 0x6a6a82, roughness: 0.55, metalness: 0.35, normalMap: noiseNormal(128, 8, 2, 3) });
    core.add(shadow(new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.8, 1.4, 8), stone))).position.y = 0.7;
    const col = shadow(new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.5, 6.5, 8), stone)); col.position.y = 4.4; core.add(col);
    for (let i = 0; i < 3; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(1.3 - i * 0.12, 0.07, 8, 40), glow(0xff3aa8, 2)); r.rotation.x = Math.PI / 2; r.position.y = 2.5 + i * 2; core.add(r); }
    const cr = new THREE.Mesh(new THREE.OctahedronGeometry(1.3, 0), new THREE.MeshPhysicalMaterial({ color: 0xff2a9a, emissive: 0xff2a9a, emissiveIntensity: 1.5, roughness: 0.1, clearcoat: 1, metalness: 0.2 }));
    cr.scale.set(1, 1.4, 1); cr.position.y = 9; core.add(cr); fx.core = cr;
    fx.keys = Object.keys(ZA).map(tr => { const k = new THREE.Mesh(new THREE.OctahedronGeometry(0.4, 0), glow({ t1: 0x2f8bff, t2: 0x14d39a, t3: 0xff8a2b, t4: 0xa04dff }[tr], 2.5)); const a = ZA[tr]; k.position.set(Math.cos(a) * 2.6, 2.2, Math.sin(a) * 2.6); core.add(k); return k; });
    core.position.y = 0.3; scene.add(core); COL.push({ x: 0, z: 0, r: 2.8 });
    fx.coreLight = new THREE.PointLight(0xff3aa8, 18, 18, 2); fx.coreLight.position.set(0, 9, 0); scene.add(fx.coreLight);
  }

  /* ---------- zone: t1 Shield Grove (crystal pines + server monoliths) ---------- */
  const N = LOW ? 0.55 : 1;
  {
    const pine = [];
    for (let i = 0; i < 4; i++) { const c = new THREE.ConeGeometry(1.5 - i * 0.3, 1.8, 9, 1); c.translate(0, 2.2 + i * 1.05, 0); pine.push(vcol(c, 0x2f6a5a, 0.15, i)); }
    const pg = mergeGeometries(pine), tr = trunkGeo(2.6, 0.22, 0.05); const L = [];
    for (let i = 0; i < 40 * N; i++) { const s = spot('t1', 15, 56, 0.7, 1.2); if (!s) continue; const sc = 0.8 + rnd() * 0.7; L.push([s[0], hAt(s[0], s[1]) - 0.1, s[1], rnd() * 6, sc]); COL.push({ x: s[0], z: s[1], r: 0.7 * sc }); }
    instanced(pg, leafM, L); instanced(tr, barkM, L);
    const crys = new THREE.MeshPhysicalMaterial({ color: 0x8fe6ff, roughness: 0.08, metalness: 0.1, clearcoat: 1, emissive: 0x2aa8ff, emissiveIntensity: 0.6, transparent: true, opacity: 0.88, iridescence: 0.6 });
    for (let i = 0; i < 12 * N; i++) { const s = spot('t1', 16, 54, 0.7, 1.5); if (!s) continue; const g = new THREE.Group(); for (let j = 0; j < 4; j++) { const m = shadow(new THREE.Mesh(new THREE.OctahedronGeometry(0.5, 0), crys)); m.scale.set(0.6, 1.8 + rnd() * 1.6, 0.6); m.position.set((rnd() - 0.5) * 1.2, 1, (rnd() - 0.5) * 1.2); m.rotation.set((rnd() - 0.5) * 0.6, rnd() * 3, (rnd() - 0.5) * 0.6); g.add(m); } place(g, s[0], s[1], 1.2); }
    const mono = new THREE.MeshStandardMaterial({ color: 0x252c3a, roughness: 0.35, metalness: 0.7 });
    for (let i = 0; i < 7 * N; i++) { const s = spot('t1', 20, 50, 0.6, 2); if (!s) continue; const g = new THREE.Group(); g.add(shadow(new THREE.Mesh(new THREE.BoxGeometry(1.4, 4, 1.1), mono))).position.y = 2; for (let j = 0; j < 6; j++) { const l = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.07, 0.05), glow(j % 2 ? 0x3affc8 : 0x2f8bff, 2.4)); l.position.set(0, 0.8 + j * 0.55, 0.58); g.add(l); const lb = l.clone(); lb.position.z = -0.58; g.add(lb); } place(g, s[0], s[1], 1.2); }
  }
  /* ---------- zone: t2 Data Lagoon (lagoon, oaks, data cubes) ---------- */
  {
    const lc = zoneCenter('t2', 38);
    const lag = water.clone(); lag.geometry = new THREE.CircleGeometry(9.5, 48).rotateX(-Math.PI / 2); lag.position.set(lc.x, -0.6, lc.z); scene.add(lag); COL.push({ x: lc.x, z: lc.z, r: 6.5 });
    for (let i = 0; i < 9; i++) { const c = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), new THREE.MeshPhysicalMaterial({ color: 0x7fffe0, emissive: 0x2affd0, emissiveIntensity: 1.4, roughness: 0.1, transparent: true, opacity: 0.85, clearcoat: 1 })); const a = i / 9 * Math.PI * 2; c.position.set(lc.x + Math.cos(a) * 4.5, 1.4, lc.z + Math.sin(a) * 4.5); scene.add(c); anims.push(t => { c.position.y = 1.2 + Math.sin(t * 1.4 + i) * 0.5; c.rotation.set(t * 0.6 + i, t * 0.8, 0); }); }
    const protos = [treeProto(1, 0x4a9a3a), treeProto(4, 0x5aaa44), treeProto(7, 0x3e8a3a)];
    const lists = [[], [], []];
    for (let i = 0; i < 46 * N; i++) { const s = spot('t2', 15, 56, 0.72, 1.6); if (!s) continue; const sc = 0.75 + rnd() * 0.6; lists[i % 3].push([s[0], hAt(s[0], s[1]) - 0.1, s[1], rnd() * 6, sc]); COL.push({ x: s[0], z: s[1], r: 0.6 * sc }); }
    protos.forEach((p, k) => { instanced(p.crown, leafM, lists[k]); instanced(p.trunk, barkM, lists[k]); });
    for (let i = 0; i < 5 * N; i++) { const s = spot('t2', 18, 52, 0.6, 2); if (!s) continue; const g = new THREE.Group(); [1.2, 2.2, 3.1, 1.7].forEach((h, j) => { const b = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.62, h, 0.62), gloss([0x14d39a, 0x2f8bff, 0xffd23a, 0xff8a2b][j], { rough: 0.3 }))); b.position.set((j - 1.5) * 0.75, h / 2, 0); g.add(b); }); place(g, s[0], s[1], 1.8); }
  }
  /* ---------- zone: t3 Dream Meadow (giant flowers, pastel crystals) ---------- */
  {
    const petal = new THREE.SphereGeometry(1, 16, 10); petal.scale(1.1, 0.16, 0.5); petal.translate(1.05, 0, 0);
    const stemM = std(0x4a8a3a, 0.7);
    const cols = [0xff6ab0, 0xffd23a, 0xff8a4a, 0xb69bff, 0xff5a7a];
    for (let i = 0; i < 26 * N; i++) {
      const s = spot('t3', 15, 56, 0.72, 1); if (!s) continue; const g = new THREE.Group(), h = 1.6 + rnd() * 2.2, c = cols[i % cols.length];
      const st = shadow(new THREE.Mesh(trunkGeo(h, 0.1, 0.25), stemM)); g.add(st);
      const head = new THREE.Group(); head.position.set(0.25 * h / 3, h, 0); head.rotation.z = -0.25; g.add(head);
      const pm2 = gloss(c, { rough: 0.45, cc: 0.4, irid: 0.3 });
      for (let j = 0; j < 7; j++) { const p = shadow(new THREE.Mesh(petal, pm2)); p.rotation.set(0, j / 7 * Math.PI * 2, 0.25); p.scale.setScalar(0.55 + h * 0.08); head.add(p); }
      head.add(shadow(new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 12), std(0xffd23a, 0.9))));
      const leaf = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 8), stemM)); leaf.scale.set(1, 0.08, 0.35); leaf.position.set(0.4, h * 0.4, 0); leaf.rotation.z = 0.5; g.add(leaf);
      place(g, s[0], s[1], 0.5); anims.push(t => head.rotation.x = Math.sin(t * 0.9 + i) * 0.08);
    }
    const pc = new THREE.MeshPhysicalMaterial({ color: 0xffb0e0, roughness: 0.05, transmission: LOW ? 0 : 0.6, thickness: 1, clearcoat: 1, iridescence: 1, emissive: 0xff6ab0, emissiveIntensity: 0.35, transparent: LOW, opacity: LOW ? 0.85 : 1 });
    for (let i = 0; i < 7 * N; i++) { const s = spot('t3', 18, 52, 0.6, 1.5); if (!s) continue; const c = new THREE.Mesh(new THREE.OctahedronGeometry(0.8, 0), pc); c.scale.set(0.8, 1.6, 0.8); c.castShadow = true; const g = new THREE.Group(); g.add(c); place(g, s[0], s[1], 1); anims.push(t => { c.position.y = 2.2 + Math.sin(t + i) * 0.3; c.rotation.y = t * 0.6 + i; }); }
  }
  /* ---------- zone: t4 Guard Ridge (rocks, fences, towers) ---------- */
  {
    const rockGeos = [0, 1, 2].map(k => vcol(blobGeo(3, 0.28, 1.1, k * 5), 0x6a655c, 0.22, k));
    const rockM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, normalMap: noiseNormal(128, 10, 3.5, 4), normalScale: new THREE.Vector2(1, 1) });
    const RL = [[], [], []];
    for (let i = 0; i < 40 * N; i++) { const s = spot('t4', 15, 58, 0.75, 1.4); if (!s) continue; const sc = 0.7 + rnd() * 1.4; RL[i % 3].push([s[0], hAt(s[0], s[1]) + sc * 0.2, s[1], rnd() * 6, sc]); COL.push({ x: s[0], z: s[1], r: sc * 0.95 }); }
    RL.forEach((l, k) => { const m = instanced(rockGeos[k], rockM, l); m.instanceMatrix.needsUpdate = true; });
    /* scattered rocks everywhere on the island too */
    const SR = []; for (let i = 0; i < 40 * N; i++) { const a = rnd() * 6.28, r = 16 + rnd() * 40, x = Math.cos(a) * r, z = Math.sin(a) * r; if (zoneAt(x, z) === 't4' || !free(x, z, 1)) continue; SR.push([x, hAt(x, z), z, rnd() * 6, 0.25 + rnd() * 0.4]); }
    instanced(rockGeos[1], rockM, SR);
    const wood = new THREE.MeshStandardMaterial({ color: 0x7a5a3a, roughness: 0.9, normalMap: barkN });
    for (let i = 0; i < 7 * N; i++) { const s = spot('t4', 20, 52, 0.6, 2.2); if (!s) continue; const g = new THREE.Group(); for (let j = 0; j < 4; j++) { const p = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 1.3, 7), wood)); p.position.set((j - 1.5) * 1.2, 0.6, 0); g.add(p); } for (const y of [0.45, 0.95]) { const r = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.07, 0.07), glow(0x9a6aff, 2.2)); r.position.y = y; g.add(r); } place(g, s[0], s[1], 2); }
    const twS = new THREE.MeshStandardMaterial({ color: 0x6a6280, roughness: 0.8, normalMap: noiseNormal(128, 12, 2, 3) });
    for (let i = 0; i < 2; i++) { const s = spot('t4', 30, 50, 0.5, 3); if (!s) continue; const g = new THREE.Group(); g.add(shadow(new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.5, 7, 10), twS))).position.y = 3.5; const roof = shadow(new THREE.Mesh(new THREE.ConeGeometry(2.1, 2.4, 10), gloss(0x6a3aaa, { rough: 0.4 }))); roof.position.y = 8.2; g.add(roof); const em = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.12, 6), glow(0xffd23a, 1.8)); em.rotation.x = Math.PI / 2; em.position.set(0, 5.2, 1.3); g.add(em); place(g, s[0], s[1], 2); }
  }
  /* ---------- palms on the beach ---------- */
  {
    const frond = (() => { const g = new THREE.PlaneGeometry(3.2, 0.7, 8, 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) + 1.6, y = p.getY(i); p.setXYZ(i, x, -x * x * 0.09, y * (1 - x / 3.4)); } g.computeVertexNormals(); return g; })();
    const fm = new THREE.MeshStandardMaterial({ color: 0x3a8a3a, roughness: 0.75, side: THREE.DoubleSide });
    const fronds = []; for (let j = 0; j < 7; j++) { const f = frond.clone(); f.rotateZ(0.35); f.rotateY(j / 7 * Math.PI * 2); f.translate(0, 4.6, 0); fronds.push(f); }
    const crown = mergeGeometries(fronds), trunk = trunkGeo(4.8, 0.22, 0.9); const L = [];
    for (let i = 0; i < 26 * N; i++) { const a = rnd() * 6.28, c = coast(Math.cos(a), Math.sin(a)); const r = c - 9 - rnd() * 4, x = Math.cos(a) * r, z = Math.sin(a) * r; if (!free(x, z, 1)) continue; L.push([x, hAt(x, z) - 0.1, z, rnd() * 6, 0.8 + rnd() * 0.4]); COL.push({ x, z, r: 0.5 }); }
    instanced(crown, fm, L); instanced(trunk, barkM, L);
  }
  /* ---------- grass (instanced blades with wind) ---------- */
  {
    const blade = new THREE.BufferGeometry(); blade.setAttribute('position', new THREE.Float32BufferAttribute([-0.05, 0, 0, 0.05, 0, 0, -0.035, 0.25, 0, 0.035, 0.25, 0, 0, 0.5, 0], 3)); blade.setIndex([0, 1, 2, 2, 1, 3, 2, 3, 4]); blade.computeVertexNormals();
    const n = LOW ? 14000 : 42000; const gm = new THREE.MeshStandardMaterial({ roughness: 0.85, side: THREE.DoubleSide });
    gm.onBeforeCompile = sh => { sh.uniforms.uT = { value: 0 }; gm.userData.sh = sh; sh.vertexShader = 'uniform float uT;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vec4 ip=instanceMatrix*vec4(0.,0.,0.,1.);float k=position.y*2.;float w=sin(uT*1.8+ip.x*.35+ip.z*.25)*.5+sin(uT*3.1+ip.x*.9)*.2;transformed.x+=w*k*k*.35;transformed.z+=w*k*k*.15;`);
      sh.vertexShader = sh.vertexShader.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nobjectNormal=vec3(0.,1.,0.);'); };
    const grass = new THREE.InstancedMesh(blade, gm, n); const o = new THREE.Object3D(), c = new THREE.Color(); let k = 0; const pos = [];
    while (k < n) { const a = rnd() * 6.28, r = 12.8 + Math.sqrt(rnd()) * 52, x = Math.cos(a) * r, z = Math.sin(a) * r, y = hAt(x, z); if (y < 0.35 || r > coast(x, z) - 8) continue; const lc = zoneCenter('t2', 38); if (Math.hypot(x - lc.x, z - lc.z) < 9.5) continue; o.position.set(x, y - 0.02, z); o.rotation.set((rnd() - 0.5) * 0.3, rnd() * 6.28, (rnd() - 0.5) * 0.3); o.scale.set(1, 0.6 + rnd() * 0.9, 1); o.updateMatrix(); grass.setMatrixAt(k, o.matrix); pos.push(x, z); k++; }
    grass.receiveShadow = true; scene.add(grass); fx.grass = grass; fx.grassPos = pos;
    anims.push(t => { if (gm.userData.sh) gm.userData.sh.uniforms.uT.value = t; });
  }
  function recolorGrass(cleansed) { const g = fx.grass, c = new THREE.Color(), d = new THREE.Color(); for (let i = 0; i < g.count; i++) { const x = fx.grassPos[i * 2], z = fx.grassPos[i * 2 + 1], zn = zoneAt(x, z), v = fbm(x * 0.1, z * 0.1, 2); c.set(zn ? ZCOL[zn][0] : 0x7aa85a).lerp(d.set(zn ? ZCOL[zn][1] : 0x5a8a3a), v + 0.5).multiplyScalar(0.62 + v * 0.22); if (zn && !cleansed[zn]) c.lerp(d.set(0x5a2a6a), 0.4); g.setColorAt(i, c); } g.instanceColor.needsUpdate = true; }
  /* ---------- clouds (soft sprites) ---------- */
  {
    const ct = canvasTex(256, 128, (g, w, h) => { for (let i = 0; i < 26; i++) { const x = 40 + Math.random() * 176, y = 50 + Math.random() * 40 - Math.abs(x - 128) * 0.15, r = 18 + Math.random() * 30; const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); } }, { repeat: 1 });
    ct.wrapS = ct.wrapT = THREE.ClampToEdgeWrapping;
    for (let i = 0; i < 14; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: ct, transparent: true, opacity: 0.92, depthWrite: false, fog: false })); s.scale.set(60 + rnd() * 50, 26 + rnd() * 14, 1); s.position.set((rnd() * 2 - 1) * 220, 55 + rnd() * 35, (rnd() * 2 - 1) * 220); scene.add(s); anims.push((t, dt) => { s.position.x += dt * 2; if (s.position.x > 260) s.position.x = -260; }); }
  }
  /* ---------- glitch fog particles ---------- */
  const fogTex = canvasTex(64, 64, (g) => { const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,120,255,1)'); gr.addColorStop(0.4, 'rgba(190,70,255,.5)'); gr.addColorStop(1, 'rgba(120,40,200,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); });
  for (const tr in ZA) {
    const arr = []; for (let i = 0; i < (LOW ? 70 : 160); i++) { const s = spot(tr, 14, 60, 0.75, 0) || [0, 0]; arr.push(s[0], hAt(s[0], s[1]) + 0.4 + rnd() * 4, s[1]); }
    const pts = new THREE.BufferGeometry(); pts.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3));
    const f = new THREE.Points(pts, new THREE.PointsMaterial({ map: fogTex, size: 1.1, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.8 }));
    scene.add(f); fx['fog' + tr] = f;
  }
  const o3 = new THREE.Object3D();
  function setInst(e, i, sc) { const t = e.list[i]; o3.position.set(t[0], t[1], t[2]); o3.rotation.set(0, t[3], 0); o3.scale.setScalar(sc); o3.updateMatrix(); e.m.setMatrixAt(i, o3.matrix); e.m.instanceMatrix.needsUpdate = true; }
  const hidden = [];
  function hideNear(c, camP, dseg) { restore(); for (const e of INST) e.list.forEach((t, i) => { const d = Math.hypot(t[0] - c.x, t[2] - c.z), ds = dseg({ x: t[0], z: t[2] }, c, camP); if (d < 9 || ds < 4.5) { setInst(e, i, 0.0001); hidden.push([e, i]); } }); }
  function restore() { while (hidden.length) { const [e, i] = hidden.pop(); setInst(e, i, e.list[i][4]); } }
  return { anims, COL, PROPS, fx, recolor, ground, hAt, zoneAt, hideNear, restore };
}
