/* GH3D: shared 3D graphics engine for GamingHero arcade games.
   - token(emoji, color): pre-rendered glossy 3D token (cached canvas)
   - heroFrame(a, b, pose, phase): pre-rendered 3D hero sprite frames
   - prop(kind, color): pre-rendered 3D props (brick, gem, virus, shield, coin, bomb, heart, block, robot)
   - backdrop(host, track, look): live 3D environment behind the game canvas */
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { sculpt, chain, mirror, mesh, fur, gloss, glow, metal, std, eyeTex, canvasTex, noiseNormal, fbm, noise3, surf } from './bytebeasts-gfx.js';

const LOW = /Mobi|Android/i.test(navigator.userAgent) || (navigator.hardwareConcurrency || 8) <= 4;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

/* ================= OFFSCREEN STUDIO (one renderer for all sprites) ================= */
let PR, studio, scam, ocam;
function studioInit() {
  PR = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  PR.setPixelRatio(1); PR.toneMapping = THREE.ACESFilmicToneMapping; PR.toneMappingExposure = 1.05; PR.outputColorSpace = THREE.SRGBColorSpace; PR.setClearColor(0, 0);
  studio = new THREE.Scene(); const pm = new THREE.PMREMGenerator(PR); studio.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; studio.environmentIntensity = 0.85; pm.dispose();
  const key = new THREE.DirectionalLight(0xfff2e0, 2.6); key.position.set(2, 4, 5); studio.add(key);
  const rim = new THREE.DirectionalLight(0x9fd0ff, 2.4); rim.position.set(-4, 2, -3); studio.add(rim);
  scam = new THREE.PerspectiveCamera(28, 1, 0.1, 100);
  ocam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
}
function snap(obj, size, cam, fit, hh) {
  const H = hh || size; PR.setSize(size, H, false); if (cam.isPerspectiveCamera) { cam.aspect = size / H; cam.updateProjectionMatrix(); } studio.add(obj); obj.updateMatrixWorld(true);
  if (fit) fit(); PR.render(studio, cam); studio.remove(obj);
  const c = document.createElement('canvas'); c.width = size; c.height = H; c.getContext('2d').drawImage(PR.domElement, 0, 0); if (cam.isPerspectiveCamera) { cam.aspect = 1; cam.updateProjectionMatrix(); } return c;
}
function fitPersp(obj, pad = 1.25, tilt = 0.12) { const b = new THREE.Box3().setFromObject(obj), c = b.getCenter(V()), s = b.getSize(V()); const d = Math.max(s.x, s.y) * pad / (2 * Math.tan(THREE.MathUtils.degToRad(scam.fov / 2))) + s.z / 2; scam.position.set(c.x, c.y + d * tilt, c.z + d); scam.lookAt(c); }

/* ================= TOKENS (3D glossy coin with the emoji) ================= */
const emojiTex = new Map();
function emojiTexture(e) {
  if (emojiTex.has(e)) return emojiTex.get(e);
  const t = canvasTex(256, 256, (g, w) => { g.clearRect(0, 0, w, w); g.font = '170px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(e, w / 2, w / 2 + 12); }, { repeat: 1 });
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; emojiTex.set(e, t); return t;
}
let coinGeo = null;
function coin() {
  if (coinGeo) return coinGeo;
  const prof = []; const R = 1, T = 0.22, b = 0.12;
  prof.push(V(0, -T)); for (let i = 0; i <= 8; i++) { const a = -Math.PI / 2 + i / 8 * Math.PI; prof.push(new THREE.Vector2(R - b + Math.cos(a) * b, Math.sin(a) * T)); } prof.push(new THREE.Vector2(0, T));
  coinGeo = new THREE.LatheGeometry(prof.map(p => new THREE.Vector2(p.x, p.y)), 64); coinGeo.rotateX(Math.PI / 2); return coinGeo;
}
const tokCache = new Map();
export function token(e, col, size = 128) {
  const k = e + '|' + col + '|' + size; if (tokCache.has(k)) return tokCache.get(k);
  const g = new THREE.Group(), c = new THREE.Color(col || '#7fb6ff');
  g.add(mesh(coin(), new THREE.MeshPhysicalMaterial({ color: c, metalness: 0.55, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.05, emissive: c, emissiveIntensity: 0.12 })));
  g.add(mesh(new THREE.CylinderGeometry(0.82, 0.82, 0.02, 64).rotateX(Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: 0xf4f7ff, roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.1, sheen: 0.4 }), [0, 0, 0.215]));
  const em = mesh(new THREE.PlaneGeometry(1.5, 1.5), new THREE.MeshBasicMaterial({ map: emojiTexture(e), transparent: true, toneMapped: false }), [0, 0.02, 0.232]); g.add(em);
  g.add(mesh(new THREE.CircleGeometry(0.8, 48), new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.08, roughness: 0, clearcoat: 1 }), [0, 0, 0.24]));
  g.rotation.set(-0.12, 0.28, 0);
  const cv = snap(g, size, scam, () => fitPersp(g, 1.12, 0.05)); tokCache.set(k, cv); return cv;
}

/* ================= PROPS ================= */
const propCache = new Map();
const builders = {
  brick: (c) => { const g = new THREE.Group(); const geo = new THREE.BoxGeometry(2, 0.8, 0.8, 4, 2, 2); const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); const k = 0.06; p.setXYZ(i, x - Math.sign(x) * k * (Math.abs(y) > 0.35 && Math.abs(z) > 0.35 ? 1 : 0), y, z); } geo.computeVertexNormals(); g.add(mesh(geo, new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.08, emissive: c, emissiveIntensity: 0.15 }))); g.add(mesh(new THREE.BoxGeometry(1.7, 0.06, 0.02), glow(0xffffff, 1.2), [0, 0.18, 0.41])); g.rotation.set(-0.2, 0.25, 0); return g; },
  gem: (c) => { const g = new THREE.Group(); g.add(mesh(new THREE.OctahedronGeometry(1, 0), new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.05, metalness: 0.1, clearcoat: 1, iridescence: 0.7, emissive: c, emissiveIntensity: 0.35, transparent: true, opacity: 0.95 }), [0, 0, 0], [0.8, 1.15, 0.8])); g.rotation.set(0.2, 0.6, 0); return g; },
  virus: (c) => { const g = new THREE.Group(); const bm = new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.25, clearcoat: 1, sheen: 0.8, sheenColor: new THREE.Color(0xff8ad0), emissive: c, emissiveIntensity: 0.2, normalMap: noiseNormal(64, 8, 3, 3) }); g.add(mesh(new THREE.IcosahedronGeometry(0.8, 4), bm)); const sp = new THREE.IcosahedronGeometry(1, 1).attributes.position; const seen = new Set(); for (let i = 0; i < sp.count; i++) { const v = V(sp.getX(i), sp.getY(i), sp.getZ(i)).normalize(); const k = v.toArray().map(n => n.toFixed(2)).join(); if (seen.has(k)) continue; seen.add(k); const st = mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.35, 6), bm); st.position.copy(v.clone().multiplyScalar(0.92)); st.lookAt(v.clone().multiplyScalar(2)); st.rotateX(Math.PI / 2); g.add(st); const tip = mesh(new THREE.SphereGeometry(0.1, 12, 8), glow(0xffe066, 1.4)); tip.position.copy(v.clone().multiplyScalar(1.12)); g.add(tip); } const ey = mesh(new THREE.SphereGeometry(0.14, 16, 12), glow(0xffffff, 2)); ey.position.set(-0.22, 0.12, 0.74); g.add(ey); const ey2 = ey.clone(); ey2.position.x = 0.22; g.add(ey2); return g; },
  shield: (c) => { const g = new THREE.Group(); const s = new THREE.Shape(); s.moveTo(0, 1); s.quadraticCurveTo(0.9, 0.9, 0.9, 0.6); s.quadraticCurveTo(0.9, -0.4, 0, -1); s.quadraticCurveTo(-0.9, -0.4, -0.9, 0.6); s.quadraticCurveTo(-0.9, 0.9, 0, 1); const geo = new THREE.ExtrudeGeometry(s, { depth: 0.22, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.08, bevelSegments: 4 }); geo.center(); g.add(mesh(geo, metal(0xdfe8ff, 0.25))); const inner = new THREE.ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 3 }); inner.center(); inner.scale(0.8, 0.8, 1); g.add(mesh(inner, new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.2, clearcoat: 1, emissive: c, emissiveIntensity: 0.25 }), [0, 0, 0.16])); g.rotation.set(-0.1, 0.3, 0); return g; },
  coin: (c) => { const g = new THREE.Group(); g.add(mesh(coin(), metal(c || 0xffc23a, 0.22))); g.add(mesh(new THREE.TorusGeometry(0.62, 0.06, 12, 48), metal(0xfff0a0, 0.2), [0, 0, 0.2])); g.rotation.set(-0.1, 0.45, 0); return g; },
  heart: (c) => { const g = new THREE.Group(); const s = new THREE.Shape(); s.moveTo(0, -0.9); s.bezierCurveTo(-1.4, 0, -0.9, 1.1, 0, 0.45); s.bezierCurveTo(0.9, 1.1, 1.4, 0, 0, -0.9); const geo = new THREE.ExtrudeGeometry(s, { depth: 0.35, bevelEnabled: true, bevelThickness: 0.2, bevelSize: 0.18, bevelSegments: 6, curveSegments: 24 }); geo.center(); g.add(mesh(geo, new THREE.MeshPhysicalMaterial({ color: c || 0xff3a5c, roughness: 0.15, clearcoat: 1, emissive: c || 0xff3a5c, emissiveIntensity: 0.15 }))); g.rotation.set(0, 0.3, 0); return g; },
  bomb: (c) => { const g = new THREE.Group(); g.add(mesh(new THREE.SphereGeometry(0.8, 40, 28), new THREE.MeshPhysicalMaterial({ color: 0x1a1d2a, roughness: 0.3, clearcoat: 1, metalness: 0.3 }))); g.add(mesh(new THREE.CylinderGeometry(0.22, 0.25, 0.25, 20), metal(0x8890a8, 0.3), [0, 0.82, 0])); g.add(mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(V(0, 0.9, 0), V(0.1, 1.25, 0), V(0.4, 1.3, 0)), 12, 0.04, 6), std(0xd8b080, 0.9))); g.add(mesh(new THREE.SphereGeometry(0.12, 12, 8), glow(0xffb02a, 3), [0.42, 1.3, 0])); g.add(mesh(new THREE.SphereGeometry(0.16, 12, 8), glow(c || 0xff2a6a, 1.6), [-0.3, 0.1, 0.72])); return g; },
  block: (c) => { const g = new THREE.Group(); const geo = new THREE.BoxGeometry(1.6, 1.6, 1.6, 3, 3, 3); g.add(mesh(geo, new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.15, clearcoat: 1, transmission: 0, emissive: c, emissiveIntensity: 0.25, transparent: true, opacity: 0.92, iridescence: 0.4 }))); g.add(mesh(new THREE.BoxGeometry(1.0, 1.0, 1.62), glow(0xffffff, 0.6), [0, 0, 0], 1)); g.rotation.set(0.5, 0.65, 0); return g; },
  portal: (c) => { const g = new THREE.Group(); g.add(mesh(new THREE.CylinderGeometry(1.15, 1.25, 0.3, 48), new THREE.MeshStandardMaterial({ color: 0x2a3046, metalness: 0.7, roughness: 0.35 }), [0, -0.12, 0])); g.add(mesh(new THREE.CylinderGeometry(0.98, 0.98, 0.32, 48), new THREE.MeshBasicMaterial({ color: 0x02030a }), [0, -0.1, 0])); const r = mesh(new THREE.TorusGeometry(1.03, 0.07, 12, 64), glow(c, 3.2), [0, 0.05, 0], 1, [Math.PI / 2, 0, 0]); g.add(r); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; g.add(mesh(new THREE.BoxGeometry(0.14, 0.12, 0.1), metal(0xc8d0e8, 0.3), [Math.cos(a) * 1.2, 0.04, Math.sin(a) * 1.2], 1, [0, -a, 0])); } g.rotation.set(0.95, 0, 0); return g; },
  robot: (c) => { const g = new THREE.Group(); const m = gloss(c || 0xd8e0f0, { rough: 0.25, metal: 0.4 }); g.add(mesh(new THREE.BoxGeometry(1.1, 0.9, 0.9, 3, 3, 3), m, [0, 0.9, 0])); g.add(mesh(new THREE.BoxGeometry(0.85, 0.55, 0.05), glow(0x0a1430, 0.2), [0, 0.92, 0.46])); for (const x of [-0.2, 0.2]) g.add(mesh(new THREE.SphereGeometry(0.09, 12, 8), glow(0x3affff, 2.5), [x, 0.95, 0.5])); g.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.35, 8), metal(0xb0b8c8, 0.3), [0, 1.5, 0])); g.add(mesh(new THREE.SphereGeometry(0.08, 12, 8), glow(0xff3a6a, 2.5), [0, 1.7, 0])); g.add(mesh(new THREE.BoxGeometry(0.9, 0.7, 0.7, 2, 2, 2), m, [0, 0.15, 0])); g.rotation.set(0, 0.4, 0); return g; }
};
export function prop(kind, col, size = 128) {
  const k = kind + '|' + col + '|' + size; if (propCache.has(k)) return propCache.get(k);
  const o = builders[kind](new THREE.Color(col || '#7fb6ff').getHex());
  const cv = snap(o, size, scam, () => fitPersp(o, 1.15, 0.1)); propCache.set(k, cv); return cv;
}

/* glossy rounded slab: bricks, tiles, cards, snake segments */
const slabCache = new Map();
export function slab(col, aspect = 1, size = 96, o = {}) {
  aspect = Math.round(aspect * 4) / 4; const k = col + '|' + aspect + '|' + size + JSON.stringify(o); if (slabCache.has(k)) return slabCache.get(k);
  const c = new THREE.Color(col), g = new THREE.Group();
  g.add(mesh(new RoundedBoxGeometry(2 * aspect, 2, 0.9, 5, 0.32), new THREE.MeshPhysicalMaterial({ color: c, roughness: o.rough ?? 0.4, metalness: o.metal ?? 0.1, clearcoat: 0.6, clearcoatRoughness: 0.25, emissive: c, emissiveIntensity: o.glow ?? 0.12, envMapIntensity: 0.22 })));
  g.add(mesh(new RoundedBoxGeometry(2 * aspect - 0.5, 0.12, 0.1, 2, 0.05), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.22 }), [0, 0.74, 0.46]));
  g.rotation.set(-0.18, 0, 0);
  const W = Math.round(size * aspect), cam = scam; scam.fov = 18;
  const cv = snap(g, W, cam, () => { const b = new THREE.Box3().setFromObject(g), ct = b.getCenter(V()), sz = b.getSize(V()); scam.aspect = W / size; scam.updateProjectionMatrix(); const d = (sz.y * 1.02) / (2 * Math.tan(THREE.MathUtils.degToRad(scam.fov / 2))) + sz.z / 2; scam.position.set(ct.x, ct.y + d * 0.04, ct.z + d); scam.lookAt(ct); }, size);
  scam.fov = 28; scam.updateProjectionMatrix(); slabCache.set(k, cv); return cv;
}

/* ================= HERO (3D sculpted, rendered as sprite frames) ================= */
function heroModel(a, b) {
  const g = new THREE.Group(), A = {};
  const SK = 0xf2cba8, D = 0x141a33, F = (c, o = {}) => fur(c, Object.assign({ sheen: 0.3, rough: 0.7 }, o));
  const ca = new THREE.Color(a).getHex(), cb = new THREE.Color(b).getHex();
  const torso = A.torso = new THREE.Group(); torso.position.y = 0.78; g.add(torso);
  torso.add(mesh(sculpt('h3-torso', chain([0, -0.14, 0], [0, 0.22, 0], 0.22, 0.2, 4, 0xffffff), 40), F(ca)));
  torso.add(mesh(new THREE.OctahedronGeometry(0.09), glow(cb, 2.2), [0, 0.1, 0.2], [1, 1.2, 0.4]));
  torso.add(mesh(new THREE.TorusGeometry(0.22, 0.03, 8, 30), metal(0xdfe6f4, 0.3), [0, -0.12, 0], 1, [Math.PI / 2, 0, 0]));
  /* cape */
  const capeG = new THREE.PlaneGeometry(0.55, 0.75, 6, 8); capeG.translate(0, -0.375, 0); const cape = A.cape = mesh(capeG, new THREE.MeshPhysicalMaterial({ color: ca, roughness: 0.6, sheen: 0.8, sheenColor: new THREE.Color(0xffffff), side: THREE.DoubleSide }), [0, 0.3, -0.2]); torso.add(cape);
  const head = A.head = new THREE.Group(); head.position.y = 1.36; g.add(head);
  head.add(mesh(sculpt('h3-head', [[0, 0, 0, 0.3, 0xffffff], [0, -0.1, 0.07, 0.22, 0xffffff]], 40), F(SK, { sheen: 0.1, rough: 0.55 })));
  head.add(mesh(sculpt('h3-helm', [[0, 0.1, -0.04, 0.33, 0xffffff], [0, 0.02, -0.14, 0.3, 0xffffff], ...mirror([[0.24, -0.02, -0.06, 0.16, 0xffffff]])], 40), gloss(ca, { rough: 0.22, metal: 0.35 })));
  head.add(mesh(new THREE.BoxGeometry(0.5, 0.12, 0.12, 2, 2, 2), new THREE.MeshPhysicalMaterial({ color: 0x0a0f22, roughness: 0.05, clearcoat: 1, metalness: 0.3 }), [0, 0.0, 0.26]));
  head.add(mesh(new THREE.BoxGeometry(0.42, 0.03, 0.02), glow(cb, 3), [0, 0.0, 0.33]));
  A.arms = []; A.legs = [];
  for (const sx of [-1, 1]) { const ar = new THREE.Group(); ar.position.set(sx * 0.27, 1.02, 0); ar.add(mesh(sculpt('h3-arm', chain([0, 0, 0], [0, -0.36, 0.02], 0.085, 0.07, 4, 0xffffff), 32), F(ca))); ar.add(mesh(new THREE.SphereGeometry(0.075, 14, 10), gloss(cb, { rough: 0.3 }), [0, -0.42, 0.03])); g.add(ar); A.arms.push(ar); }
  for (const sx of [-1, 1]) { const lg = new THREE.Group(); lg.position.set(sx * 0.11, 0.58, 0); lg.add(mesh(sculpt('h3-leg', chain([0, 0, 0], [0, -0.42, 0], 0.1, 0.085, 4, 0xffffff), 32), F(D))); lg.add(mesh(new THREE.SphereGeometry(1, 16, 10), gloss(cb, { rough: 0.3 }), [0, -0.48, 0.05], [0.1, 0.07, 0.15])); g.add(lg); A.legs.push(lg); }
  A.pose = (pose, ph) => {
    const r = pose === 'run' ? Math.sin(ph * Math.PI * 2) : 0;
    A.legs[0].rotation.x = r * 0.8; A.legs[1].rotation.x = -r * 0.8;
    A.arms[0].rotation.x = -r * 0.9; A.arms[1].rotation.x = pose === 'aim' ? -1.45 : r * 0.9;
    if (pose === 'idle') { A.arms.forEach(x => x.rotation.x = 0); }
    const bob = pose === 'run' ? Math.abs(Math.sin(ph * Math.PI * 2)) * 0.05 : Math.sin(ph * Math.PI * 2) * 0.012;
    torso.position.y = 0.78 + bob; head.position.y = 1.36 + bob;
    const cp = A.cape.geometry.attributes.position; for (let i = 0; i < cp.count; i++) { const y = cp.getY(i); cp.setZ(i, (y * y) * (pose === 'run' ? -0.9 : -0.25) + Math.sin(ph * 6.28 + y * 6) * 0.03 * -y); } cp.needsUpdate = true; A.cape.geometry.computeVertexNormals();
  };
  return { g, A };
}
const heroCache = new Map();
export function heroFrame(a, b, pose = 'idle', phase = 0, size = 160) {
  const n = pose === 'run' ? 8 : 4, f = Math.floor(((phase % 1) + 1) % 1 * n), k = a + b + pose + f + size;
  if (heroCache.has(k)) return heroCache.get(k);
  const key = a + b; let H = heroCache.get(key); if (!H) { H = heroModel(a, b); heroCache.set(key, H); }
  H.A.pose(pose, f / n); H.g.rotation.y = 0.55;
  ocam.left = -1.15; ocam.right = 1.15; ocam.top = 2.1; ocam.bottom = -0.2; ocam.updateProjectionMatrix(); ocam.position.set(0, 1.4, 6); ocam.lookAt(0, 0.95, 0);
  const cv = snap(H.g, size, ocam); heroCache.set(k, cv); return cv;
}

/* ================= LIVE BACKDROPS ================= */
const LOOK = [ /* sky top, horizon, fog, sun color, sun intensity, ambient */
  [0x3a6ad8, 0xffb88a, 0xf0b090, 0xffc890, 2.4, 0.5], [0x2f7fe0, 0xcfe6f6, 0xbcd8ee, 0xfff0dc, 3.0, 0.6],
  [0x2a3a52, 0x6a7a8a, 0x5a6a7a, 0xb0c0d0, 1.2, 0.55], [0x4a2a8a, 0xff8a5a, 0xd08a7a, 0xffa060, 2.2, 0.45],
  [0x050a24, 0x1a2a5a, 0x101a3a, 0x8aa8ff, 0.8, 0.35], [0x8ab0d8, 0xeaf2fa, 0xdfe8f2, 0xffffff, 2.2, 0.75],
  [0x0a0a2a, 0x3a1a6a, 0x1a1040, 0xff4ad0, 1.0, 0.4], [0x061030, 0x1a3a4a, 0x0a1a30, 0x7affd0, 0.9, 0.4]];
let BD = null;
export function backdrop(host, track = 't1', look = 1) {
  if (BD) { BD.dispose(); BD = null; }
  const cv = document.createElement('canvas'); cv.className = 'g3d'; host.prepend(cv);
  const R = new THREE.WebGLRenderer({ canvas: cv, antialias: false, powerPreference: 'low-power' });
  const scale = LOW ? 0.5 : 0.75; R.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5) * scale);
  R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 0.95; R.outputColorSpace = THREE.SRGBColorSpace; R.shadowMap.enabled = !LOW;
  const scene = new THREE.Scene(), L = LOOK[look % 8];
  const cam = new THREE.PerspectiveCamera(55, 1, 0.1, 800);
  const sunDir = V(-0.4, 0.55, -0.7).normalize();
  /* sky dome */
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(500, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color(L[0]) }, hor: { value: new THREE.Color(L[1]) }, sd: { value: sunDir }, sc: { value: new THREE.Color(L[3]) } },
    vertexShader: 'varying vec3 vp;void main(){vp=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w;}',
    fragmentShader: `uniform vec3 top,hor,sd,sc;varying vec3 vp;void main(){float h=max(vp.y,0.);vec3 c=mix(hor,top,pow(smoothstep(0.,.6,h),.7));float s=max(dot(vp,sd),0.);c+=sc*(pow(s,10.)*.35+pow(s,600.)*.9);gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` })));
  scene.fog = new THREE.FogExp2(L[2], 0.018);
  const pm = new THREE.PMREMGenerator(R); scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = L[5]; pm.dispose();
  const sun = new THREE.DirectionalLight(L[3], L[4]); sun.position.copy(sunDir).multiplyScalar(60); scene.add(sun);
  if (!LOW) { sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); const sc = sun.shadow.camera; sc.left = sc.bottom = -40; sc.right = sc.top = 40; sc.far = 200; sun.shadow.bias = -0.0005; }
  scene.add(new THREE.HemisphereLight(L[1], 0x202030, 0.4));
  const anims = []; const night = look === 4 || look === 6 || look === 7;
  const rnd = (() => { let s = 99 + look * 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  const add = (m) => { m.castShadow = true; m.receiveShadow = true; scene.add(m); return m; };
  function ground(color, rough = 0.9, metalness = 0, grid = null) {
    const geo = new THREE.PlaneGeometry(400, 400, 160, 160); geo.rotateX(-Math.PI / 2); const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), far = Math.max(0, (-z - 25) / 60); p.setY(i, fbm(x * 0.03, z * 0.03, 4) * 2 * far + Math.max(0, fbm(x * 0.012 + 3, z * 0.012, 3)) * 18 * far); }
    geo.computeVertexNormals();
    const m = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness, normalMap: noiseNormal(128, 10, 2.5, 4), normalScale: new THREE.Vector2(0.7, 0.7) }); m.normalMap.repeat.set(40, 40);
    if (grid) { m.emissiveMap = canvasTex(256, 256, (g, w) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, w); g.strokeStyle = '#fff'; g.lineWidth = 3; g.strokeRect(0, 0, w, w); }, { repeat: 80 }); m.emissive = new THREE.Color(grid); m.emissiveIntensity = night ? 1.2 : 0.5; }
    const gm = new THREE.Mesh(geo, m); gm.receiveShadow = true; scene.add(gm); return gm;
  }
  const T = { t1: cyber, t2: lagoon, t3: meadow, t4: ridge }[track] || cyber;
  T();
  /* ---------- t1: cyber city ---------- */
  function cyber() {
    ground(0x1a2030, 0.35, 0.6, 0x2a7fff);
    const towerM = new THREE.MeshStandardMaterial({ color: 0x1c2436, roughness: 0.35, metalness: 0.75 });
    const winTex = canvasTex(64, 128, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); for (let y = 4; y < h; y += 8) for (let x = 4; x < w; x += 8) { if (Math.random() < 0.45) { g.fillStyle = Math.random() < 0.7 ? '#4ab8ff' : '#ffd23a'; g.fillRect(x, y, 4, 4); } } }, { repeat: 1 });
    for (let i = 0; i < 46; i++) { const x = (rnd() - 0.5) * 220, z = -30 - rnd() * 160, h = 8 + rnd() * 40, w = 4 + rnd() * 7; const tm = towerM.clone(); tm.emissiveMap = winTex.clone(); tm.emissiveMap.needsUpdate = true; tm.emissiveMap.repeat.set(w / 6, h / 10); tm.emissive = new THREE.Color(0xffffff); tm.emissiveIntensity = night ? 1.6 : 0.5; const t = add(new THREE.Mesh(new THREE.BoxGeometry(w, h, w), tm)); t.position.set(x, h / 2, z); if (rnd() < 0.4) { const b = new THREE.Mesh(new THREE.BoxGeometry(w * 1.02, 0.3, w * 1.02), glow(rnd() < 0.5 ? 0x2affd0 : 0xff3ab0, 2)); b.position.set(x, h * (0.3 + rnd() * 0.6), z); scene.add(b); } }
    /* server racks nearby */
    for (let i = 0; i < 10; i++) { const x = (i - 4.5) * 7 + (rnd() - 0.5) * 2, z = -14 - rnd() * 10; const r = add(new THREE.Mesh(new THREE.BoxGeometry(2.2, 5, 1.6), new THREE.MeshStandardMaterial({ color: 0x20283a, roughness: 0.3, metalness: 0.8 }))); r.position.set(x, 2.5, z); for (let j = 0; j < 7; j++) { const l = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.08, 0.05), glow(j % 3 ? 0x2a9bff : 0x3affa0, 2.2)); l.position.set(x, 0.8 + j * 0.6, z + 0.82); scene.add(l); anims.push(t => l.material === l.material && (l.visible = Math.sin(t * (2 + j) + i) > -0.7)); } }
    /* shield dome */
    const dome = new THREE.Mesh(new THREE.SphereGeometry(60, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x2a9bff, transparent: true, opacity: 0.05, side: THREE.DoubleSide, depthWrite: false, wireframe: true })); dome.position.z = -70; scene.add(dome); anims.push(t => dome.rotation.y = t * 0.02);
    particles(0x6ad0ff, 300, 60);
  }
  /* ---------- t2: data lagoon ---------- */
  function lagoon() {
    ground(0x3a6a32, 0.9);
    water(0x0a5a7a, 0x2ac8c8);
    const leaf = new THREE.MeshStandardMaterial({ color: 0x3a8a3a, roughness: 0.8, normalMap: noiseNormal(64, 12, 3, 3) });
    const bark = new THREE.MeshStandardMaterial({ color: 0x5a4030, roughness: 0.95 });
    const crown = (() => { const parts = []; for (let i = 0; i < 5; i++) { const b = new THREE.IcosahedronGeometry(1.4, 2); const p = b.attributes.position; for (let k = 0; k < p.count; k++) { const v = V(p.getX(k), p.getY(k), p.getZ(k)); v.multiplyScalar(1 + noise3(v.x + i, v.y, v.z) * 0.2); p.setXYZ(k, v.x, v.y, v.z); } b.computeVertexNormals(); const a = i / 5 * 6.28; b.translate(Math.cos(a) * (i ? 1 : 0), 5 + (i ? 0 : 0.8), Math.sin(a) * (i ? 1 : 0)); parts.push(b); } return mergeGeometries(parts); })();
    for (let i = 0; i < 40; i++) { const x = (rnd() - 0.5) * 140, z = -12 - rnd() * 90; if (Math.abs(x) < 26 && z > -40) continue; const s = 0.7 + rnd() * 0.8; const tr = add(new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.4, 5, 8), bark)); tr.position.set(x, 2.5 * s, z); tr.scale.setScalar(s); const cr = add(new THREE.Mesh(crown, leaf)); cr.position.set(x, 0, z); cr.scale.setScalar(s); }
    /* neural network in the sky */
    const nodes = []; for (let l = 0; l < 4; l++) for (let i = 0; i < 5; i++) { const n = new THREE.Mesh(new THREE.SphereGeometry(0.7, 20, 14), glow(l % 2 ? 0x3affd0 : 0xffe066, 2.2)); n.position.set((l - 1.5) * 14, 22 + (i - 2) * 5, -70); scene.add(n); nodes.push([l, n]); }
    const lineM = new THREE.LineBasicMaterial({ color: 0x6affe0, transparent: true, opacity: 0.35 }); const pts = [];
    for (const [l, a] of nodes) for (const [l2, b] of nodes) if (l2 === l + 1) pts.push(a.position, b.position);
    scene.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), lineM));
    anims.push(t => nodes.forEach(([l, n], i) => n.material.emissiveIntensity = 1.4 + Math.sin(t * 3 - l * 1.2 + i * 0.3) * 1.2));
    for (let i = 0; i < 16; i++) { const c = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshPhysicalMaterial({ color: 0x7fffe0, emissive: 0x2affd0, emissiveIntensity: 1.2, roughness: 0.1, clearcoat: 1, transparent: true, opacity: 0.85 })); c.position.set((rnd() - 0.5) * 60, 2 + rnd() * 6, -20 - rnd() * 40); scene.add(c); const y0 = c.position.y; anims.push(t => { c.position.y = y0 + Math.sin(t + i) * 0.8; c.rotation.set(t * 0.4 + i, t * 0.6, 0); }); }
    particles(0xffe066, 200, 40);
  }
  /* ---------- t3: dream meadow ---------- */
  function meadow() {
    ground(0x6a9a3a, 0.85);
    const petal = new THREE.SphereGeometry(1, 16, 10); petal.scale(1.1, 0.16, 0.5); petal.translate(1.05, 0, 0);
    const cols = [0xff6ab0, 0xffd23a, 0xff8a4a, 0xb69bff, 0xff5a7a];
    for (let i = 0; i < 60; i++) { const x = (rnd() - 0.5) * 160, z = -10 - rnd() * 100; if (Math.abs(x) < 18 && z > -30) continue; const h = 2 + rnd() * 6, s = 0.8 + h * 0.15; const st = add(new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, h, 8), std(0x4a8a3a, 0.7))); st.position.set(x, h / 2, z); const head = new THREE.Group(); head.position.set(x, h, z); head.rotation.set(0.4, rnd() * 6, 0); scene.add(head); const pm = gloss(cols[i % 5], { rough: 0.45, cc: 0.4, irid: 0.3 }); for (let j = 0; j < 7; j++) { const p = add(new THREE.Mesh(petal, pm)); p.scale.setScalar(s); p.rotation.set(0, j / 7 * 6.28, 0.25); head.add(p); } head.add(add(new THREE.Mesh(new THREE.SphereGeometry(0.4 * s, 16, 12), std(0xffd23a, 0.9)))); anims.push(t => head.rotation.z = Math.sin(t * 0.8 + i) * 0.06); }
    const pc = new THREE.MeshPhysicalMaterial({ color: 0xffb0e0, roughness: 0.05, clearcoat: 1, iridescence: 1, emissive: 0xff6ab0, emissiveIntensity: 0.45, transparent: true, opacity: 0.9 });
    for (let i = 0; i < 12; i++) { const c = new THREE.Mesh(new THREE.OctahedronGeometry(1.4, 0), pc); c.scale.set(0.8, 1.8, 0.8); c.position.set((rnd() - 0.5) * 120, 6 + rnd() * 14, -30 - rnd() * 80); scene.add(c); const y0 = c.position.y; anims.push(t => { c.rotation.y = t * 0.4 + i; c.position.y = y0 + Math.sin(t * 0.7 + i) * 1.2; }); }
    /* floating islands */
    for (let i = 0; i < 5; i++) { const isl = add(new THREE.Mesh(new THREE.ConeGeometry(5 + rnd() * 4, 7, 9), std(0x8a6a4a, 0.9))); isl.rotation.x = Math.PI; isl.position.set((rnd() - 0.5) * 140, 26 + rnd() * 18, -80 - rnd() * 60); const top = add(new THREE.Mesh(new THREE.CylinderGeometry(isl.geometry.parameters.radius, isl.geometry.parameters.radius, 0.8, 9), std(0x6aaa4a, 0.8))); top.position.copy(isl.position).add(V(0, 3.8, 0)); const y0 = isl.position.y; anims.push(t => { const d = Math.sin(t * 0.3 + i) * 1.2; isl.position.y = y0 + d; top.position.y = y0 + 3.8 + d; }); }
    particles(0xffb0e0, 260, 50);
  }
  /* ---------- t4: guard ridge ---------- */
  function ridge() {
    ground(0x4a4a5a, 0.92);
    const rockM = new THREE.MeshStandardMaterial({ color: 0x6a6878, roughness: 0.9, normalMap: noiseNormal(128, 10, 3.5, 4) });
    for (let i = 0; i < 40; i++) { const x = (rnd() - 0.5) * 160, z = -14 - rnd() * 100; if (Math.abs(x) < 20 && z > -30) continue; const g = new THREE.IcosahedronGeometry(1, 3), p = g.attributes.position; for (let k = 0; k < p.count; k++) { const v = V(p.getX(k), p.getY(k), p.getZ(k)); v.multiplyScalar(1 + noise3(v.x * 1.2 + i, v.y * 1.2, v.z * 1.2) * 0.3); p.setXYZ(k, v.x, v.y, v.z); } g.computeVertexNormals(); const r = add(new THREE.Mesh(g, rockM)); const s = 1 + rnd() * 4; r.scale.set(s, s * (0.6 + rnd()), s); r.position.set(x, s * 0.3, z); }
    /* fortress wall with towers */
    const wallM = new THREE.MeshStandardMaterial({ color: 0x5a5470, roughness: 0.75, normalMap: noiseNormal(128, 14, 2, 3) }); wallM.normalMap.repeat.set(8, 2);
    const wall = add(new THREE.Mesh(new THREE.BoxGeometry(160, 10, 4), wallM)); wall.position.set(0, 5, -60);
    for (let i = 0; i < 7; i++) { const x = (i - 3) * 24; const t = add(new THREE.Mesh(new THREE.CylinderGeometry(3.5, 4, 18, 12), wallM)); t.position.set(x, 9, -58); const roof = add(new THREE.Mesh(new THREE.ConeGeometry(4.6, 6, 12), gloss(0x5a2aaa, { rough: 0.35 }))); roof.position.set(x, 21, -58); const em = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 0.2, 6), glow(0xffd23a, 2)); em.rotation.x = Math.PI / 2; em.position.set(x, 12, -54.4); scene.add(em); }
    /* guard beams */
    for (let i = 0; i < 4; i++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 1.6, 60, 12, 1, true), new THREE.MeshBasicMaterial({ color: 0xa07aff, transparent: true, opacity: 0.12, depthWrite: false, side: THREE.DoubleSide })); b.position.set((i - 1.5) * 40, 30, -58); scene.add(b); anims.push(t => b.rotation.z = Math.sin(t * 0.5 + i) * 0.35); }
    particles(0xb08aff, 220, 50);
  }
  function water(deep, shallow) {
    const u = { t: { value: 0 }, sd: { value: sunDir }, deep: { value: new THREE.Color(deep) }, sh: { value: new THREE.Color(shallow) }, sky: { value: new THREE.Color(L[1]) } };
    const w = new THREE.Mesh(new THREE.PlaneGeometry(60, 40).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: u, transparent: true,
      vertexShader: 'varying vec3 wp;void main(){vec4 w=modelMatrix*vec4(position,1.);wp=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
      fragmentShader: `uniform float t;uniform vec3 sd,deep,sh,sky;varying vec3 wp;float h(vec2 p){return sin(p.x*.5+t)*.5+sin(p.y*.6-t*.8)*.5+sin((p.x+p.y)*1.1+t*1.6)*.25;}
void main(){vec2 p=wp.xz;float e=.1;vec3 n=normalize(vec3(h(p-vec2(e,0.))-h(p+vec2(e,0.)),2.,h(p-vec2(0.,e))-h(p+vec2(0.,e))));vec3 v=normalize(cameraPosition-wp);float fr=pow(1.-max(dot(n,v),0.),4.);vec3 c=mix(deep,sh,.5);c=mix(c,sky,fr*.6);c+=pow(max(dot(reflect(-sd,n),v),0.),120.)*1.5;gl_FragColor=vec4(c,.9);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` }));
    w.position.set(0, 0.15, -40); scene.add(w); anims.push(t => u.t.value = t);
  }
  function particles(col, n, spread) {
    const arr = []; for (let i = 0; i < n; i++) arr.push((rnd() - 0.5) * spread * 2, rnd() * 25, -rnd() * spread * 2);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3));
    const tex = canvasTex(32, 32, (x) => { const gr = x.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 32, 32); });
    const p = new THREE.Points(g, new THREE.PointsMaterial({ color: col, size: 0.5, map: tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: night ? 0.9 : 0.5 }));
    scene.add(p); anims.push(t => { p.position.y = Math.sin(t * 0.3) * 0.8; p.rotation.y = Math.sin(t * 0.05) * 0.1; });
  }
  /* post */
  const comp = new EffectComposer(R); comp.addPass(new RenderPass(scene, cam)); const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), night ? 0.7 : 0.35, 0.5, night ? 0.6 : 0.95); comp.addPass(bloom); comp.addPass(new OutputPass());
  let w = 0, h = 0, run = true, last = 0, par = 0;
  const fps = LOW ? 24 : 40;
  function size() { const W = host.clientWidth || innerWidth, H = host.clientHeight || innerHeight; if (W === w && H === h) return; w = W; h = H; R.setSize(w, h, false); comp.setSize(w, h); cam.aspect = w / h; cam.fov = w / h < 0.8 ? 70 : 55; cam.updateProjectionMatrix(); }
  const t0 = performance.now();
  function loop(now) {
    if (!run) return; requestAnimationFrame(loop); if (now - last < 1000 / fps || document.hidden) return; last = now; size();
    const t = (now - t0) / 1000; anims.forEach(f => f(t));
    const px = (window.AR && AR.parallax != null ? AR.parallax : 0.5) - 0.5; par += (px - par) * 0.05;
    cam.position.set(Math.sin(t * 0.05) * 4 + par * 6, 6 + Math.sin(t * 0.08) * 0.6, 22); cam.lookAt(par * 3, 5, -40);
    comp.render();
  }
  requestAnimationFrame(loop);
  BD = { dispose() { run = false; try { R.dispose(); R.forceContextLoss(); } catch (e) { } cv.remove(); } };
  return BD;
}

/* ================= INIT ================= */
let ok = false;
export function init() { if (!ok) { studioInit(); ok = true; } return true; }
window.GH3D = { init, token, prop, slab, heroFrame, backdrop, get ok() { return ok; }, LOW };
init();
window.dispatchEvent(new Event('gh3d-ready'));
