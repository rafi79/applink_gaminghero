/* ByteBeasts v2 models: smooth sculpted (metaball) creatures with PBR materials. All designs are original. */
import * as THREE from 'three';
import { sculpt, chain, curve, mirror, mesh, fur, gloss, glow, metal, std, eyeTex, canvasTex, noise3, noiseNormal, surf } from './bytebeasts-gfx.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const SPH = new THREE.SphereGeometry(1, 40, 28), SPHL = new THREE.SphereGeometry(1, 16, 12);
const VC = { vc: true };
function blob(key, balls, mat, res = 44) { return mesh(sculpt(key, balls, res), mat); }
function furM(o = {}) { return fur(0xffffff, Object.assign({ vc: true }, o)); }
const EYEM = new Map();
function eye(parent, p, s, iris, rotY = 0, rotX = 0) {
  if (!EYEM.has(iris)) EYEM.set(iris, new THREE.MeshPhysicalMaterial({ map: eyeTex(iris), roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.02 }));
  const e = mesh(SPH, EYEM.get(iris), p, [s * 0.82, s, s * 0.6], [rotX, rotY, 0]); e.castShadow = false; parent.add(e); return e;
}
function eyes2(parent, x, y, z, s, iris, yaw = 0.32, on = null) {
  s *= 1.4;
  if (!on) on = parent.children.find(c => c.isMesh && c.geometry.attributes.color);
  return [-1, 1].map(sx => {
    let p = [sx * x, y, z], ry = sx * yaw, rx = 0;
    if (on) { const h = surf(on.geometry, new THREE.Vector3(sx * x * 0.7, y, z + 3), new THREE.Vector3(sx * x * 0.3, 0, -3)); if (h) { const q = h.p.clone().addScaledVector(h.n, -s * 0.16); p = [q.x, q.y, q.z]; ry = Math.atan2(h.n.x, h.n.z); rx = -Math.asin(Math.max(-1, Math.min(1, h.n.y))) * 0.6; } }
    return eye(parent, p, s, iris, ry, rx);
  });
}
function blush(parent, x, y, z, s) { const m = new THREE.MeshBasicMaterial({ color: 0xff7aa0, transparent: true, opacity: 0.32, depthWrite: false }); for (const sx of [-1, 1]) { const b = new THREE.Mesh(SPHL, m); b.position.set(sx * x, y, z); b.scale.set(s, s * 0.55, s * 0.25); b.rotation.y = sx * 0.5; parent.add(b); } }
function group(parent, p = [0, 0, 0]) { const g = new THREE.Group(); g.position.set(...p); parent.add(g); return g; }
const HEX = new THREE.CylinderGeometry(1, 1, 0.18, 6);
function crystalM(c, i = 1.2) { return new THREE.MeshPhysicalMaterial({ color: c, emissive: c, emissiveIntensity: i, roughness: 0.08, metalness: 0.1, clearcoat: 1, transparent: true, opacity: 0.9, iridescence: 0.5 }); }

/* ======================= FLAREWALL (firewall fox) ======================= */
function flarewall(st) {
  const g = new THREE.Group(), A = {}, k = st ? 1.32 : 1;
  const C = 0x2aa8e0, W = 0xf7f2ea, D = 0x123a5c, F = furM();
  g.add(blob('fw-body', [...chain([0, 0.62, -0.32], [0, 0.68, 0.22], 0.25, 0.27, 5, C), [0, 0.55, 0.36, 0.2, W], [0, 0.46, 0.28, 0.16, W], [0, 0.5, 0, 0.19, W], [0, 0.86, 0.36, 0.17, C]], F));
  const head = A.head = group(g, [0, 1.02, 0.44]);
  head.add(blob('fw-head', [[0, 0, 0, 0.3, C], [0, 0.07, -0.07, 0.27, C], ...mirror([[0.21, -0.1, 0.05, 0.15, W], [0.31, -0.13, -0.01, 0.09, W]]), [0, -0.11, 0.24, 0.14, W], [0, -0.12, 0.34, 0.09, W], ...mirror(chain([0.15, 0.2, -0.04], [0.3, 0.56, -0.08], 0.11, 0.035, 6, C))], F));
  for (const sx of [-1, 1]) { const ear = mesh(new THREE.ConeGeometry(0.07, 0.26, 12), glow(0x5ae0ff, 1.6), [sx * 0.24, 0.38, 0.0], 1, [0.1, 0, -sx * 0.38]); head.add(ear); }
  head.add(mesh(SPHL, gloss(0x15151f, { rough: 0.2 }), [0, -0.07, 0.43], [0.055, 0.042, 0.04]));
  A.eyes = eyes2(head, 0.135, 0.03, 0.235, 0.1, '#24b8ff');
  blush(head, 0.21, -0.08, 0.25, 0.06);
  A.legs = [];
  for (const [x, z, b] of [[0.16, 0.3, 0], [-0.16, 0.3, 0], [0.18, -0.3, 1], [-0.18, -0.3, 1]]) { const lg = group(g, [x, 0.58, z]); lg.add(blob('fw-leg' + b, [...chain([0, 0, 0], [0, -0.46, b ? -0.04 : 0.04], b ? 0.14 : 0.1, 0.07, 5, C), [0, -0.52, b ? -0.02 : 0.08, 0.08, D]], F)); A.legs.push(lg); }
  const tail = A.tail = group(g, [0, 0.72, -0.5]);
  tail.add(blob('fw-tail', [...curve([[0, 0, 0], [0, 0.15, -0.35], [0, 0.45, -0.5]], 0.13, 0.09, 7, C), [0, 0.52, -0.52, 0.08, W]], F));
  const n = st ? 5 : 3; A.panels = [];
  for (let i = 0; i < n; i++) { const a = (i - (n - 1) / 2) * 0.45; const p = mesh(HEX, crystalM(0x3ad0ff, 1.6), [Math.sin(a) * 0.42, 0.55 + Math.cos(a) * 0.3, -0.55], [0.2, 1, 0.2], [Math.PI / 2 - 0.3, 0, a]); tail.add(p); A.panels.push(p); }
  if (st) {
    for (const sx of [-1, 1]) g.add(mesh(HEX, gloss(0x1a5a9a, { metal: 0.6, rough: 0.25, emis: 0x2aa8ff, ei: 0.35 }), [sx * 0.3, 0.86, 0.15], [0.2, 1, 0.24], [0, 0, sx * 1.2]));
    head.add(mesh(new THREE.TorusGeometry(0.2, 0.025, 10, 40), glow(0x7fe8ff, 2.2), [0, 0.38, -0.05], 1, [Math.PI / 2 - 0.2, 0, 0]));
    g.add(mesh(new THREE.TorusGeometry(0.17, 0.03, 10, 30), metal(0xd8e8ff, 0.25), [0, 0.84, 0.36], 1, [Math.PI / 2 + 0.4, 0, 0]));
  }
  g.scale.setScalar(k);
  A.anim = (t, s) => {
    tail.rotation.y = Math.sin(t * 2.6) * 0.3; A.panels.forEach((p, i) => p.material.emissiveIntensity = 1.2 + Math.sin(t * 4 + i) * 0.5);
    head.rotation.z = Math.sin(t * 1.3) * 0.06; head.rotation.x = Math.sin(t * 1.7) * 0.04;
    A.legs.forEach((l, i) => l.rotation.x = s === 'walk' ? Math.sin(t * 12 + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.55 : 0);
  };
  return { g, A, h: 1.55 * k };
}
/* ======================= HOOTGUARD (scam-spotting owl) ======================= */
function hootguard(st) {
  const g = new THREE.Group(), A = {}, k = st ? 1.3 : 1;
  const C = 0xa84ad0, W = 0xfbe9ff, Y = 0xffb02a, F = furM({ sheenColor: 0xffd8ff });
  const body = A.body = group(g);
  body.add(blob('hg-body', [...chain([0, 0.55, 0], [0, 1.12, 0.02], 0.42, 0.36, 5, C), [0, 0.58, 0.22, 0.3, W], [0, 0.8, 0.26, 0.24, W], ...mirror([[0.15, 1.1, 0.24, 0.2, W]]), ...mirror(chain([0.2, 1.3, 0], [0.4, 1.72, -0.06], 0.13, 0.04, 7, C))], F, 52));
  body.add(mesh(new THREE.ConeGeometry(0.05, 0.13, 14), gloss(Y, { rough: 0.3 }), [0, 1.0, 0.4], 1, [Math.PI / 2 + 0.35, 0, 0]));
  A.eyes = eyes2(body, 0.15, 1.13, 0.33, 0.13, '#ffcf3a', 0.28);
  /* monocle scanner */
  const mono = A.mono = group(body, [0.15, 1.13, 0.43]);
  mono.add(mesh(new THREE.TorusGeometry(0.15, 0.022, 12, 40), metal(0xffd23a, 0.25)));
  mono.add(mesh(new THREE.CircleGeometry(0.14, 32), new THREE.MeshPhysicalMaterial({ color: 0xfff2a0, emissive: 0xffd23a, emissiveIntensity: 0.5, transparent: true, opacity: 0.3, roughness: 0, clearcoat: 1 }), [0, 0, 0.005]));
  A.wings = [];
  for (const sx of [-1, 1]) { const w = group(g, [sx * 0.38, 0.98, -0.02]); w.add(blob('hg-wing', [...chain([0, 0, 0], [0.1, -0.52, -0.06], 0.2, 0.07, 6, C), ...chain([0.02, -0.08, -0.1], [0.12, -0.5, -0.14], 0.14, 0.05, 5, 0x7a2aa0)], F)); w.scale.x = sx; A.wings.push(w); if (st) for (let i = 0; i < 3; i++) w.add(mesh(SPHL, crystalM(0xffd23a, 1.4), [0.12, -0.12 - i * 0.14, 0.08], 0.045)); }
  for (const sx of [-1, 1]) g.add(blob('hg-foot', [...chain([0, 0.12, 0.05], [0, 0.05, 0.16], 0.07, 0.05, 3, Y)], gloss(0xffffff, { rough: 0.35, cc: 0.4, vc: true }))).position.x = sx * 0.17;
  if (st) for (let i = 0; i < 3; i++) body.add(mesh(new THREE.OctahedronGeometry(0.08), crystalM(0xffd23a, 1.6), [(i - 1) * 0.2, 1.55 + (i === 1 ? 0.1 : 0), 0], [1, 1.5, 1]));
  g.scale.setScalar(k);
  A.anim = (t, s) => {
    body.rotation.z = Math.sin(t * 1.7) * 0.05; mono.rotation.z = t * 1.5;
    A.wings.forEach((w, i) => w.rotation.z = (i ? 1 : -1) * (s === 'walk' ? Math.abs(Math.sin(t * 14)) * 0.7 : Math.sin(t * 2) * 0.06));
    g.position.y = s === 'walk' ? Math.abs(Math.sin(t * 7)) * 0.1 : 0;
    const bl = Math.sin(t * 0.9) > 0.985 ? 0.12 : 1; A.eyes.forEach(e => { e.userData.sy = e.userData.sy || e.scale.y; e.scale.y = e.userData.sy * bl; });
  };
  return { g, A, h: 1.75 * k };
}
/* ======================= DATAFIN (sky whale that learns patterns) ======================= */
function datafin(st) {
  const g = new THREE.Group(), A = {}, k = st ? 1.28 : 1;
  const C = 0x1aa890, W = 0xeafff6, F = gloss(0xffffff, { rough: 0.38, cc: 0.6, vc: true });
  const b = A.body = group(g, [0, 1.0, 0]);
  b.add(blob('df-body', [[0, 0, 0.52, 0.33, C], [0, 0.03, 0.2, 0.4, C], [0, 0.01, -0.2, 0.36, C], [0, 0.03, -0.55, 0.26, C], [0, 0.06, -0.82, 0.16, C], [0, 0.08, -1.0, 0.1, C], ...chain([0, -0.17, 0.5], [0, -0.14, -0.45], 0.2, 0.16, 6, W), ...mirror(chain([0.33, -0.08, 0.15], [0.62, -0.22, -0.02], 0.1, 0.05, 5, C))], F, 52));
  const tail = A.tail = group(b, [0, 0.08, -1.02]);
  tail.add(blob('df-tail', [...mirror(chain([0.03, 0, -0.02], [0.36, 0.04, -0.2], 0.08, 0.04, 5, C))], F));
  A.eyes = eyes2(b, 0.22, 0.07, 0.62, 0.085, '#3affd0', 0.6);
  blush(b, 0.27, -0.04, 0.66, 0.05);
  A.bits = [];
  const nb = st ? 12 : 7;
  for (let i = 0; i < nb; i++) { const d = mesh(SPHL, glow(i % 3 ? 0x6affe0 : 0xffe066, 2), [Math.sin(i * 2.4) * 0.12, 0.38 - (i % 4) * 0.02, 0.45 - i * (0.95 / nb)], 0.035); b.add(d); A.bits.push(d); }
  if (st) { b.add(blob('df-dorsal', chain([0, 0.38, -0.1], [0, 0.62, -0.32], 0.09, 0.03, 5, C), F)); A.ring = group(g, [0, 1.0, 0]); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; A.ring.add(mesh(new THREE.BoxGeometry(0.12, 0.12, 0.12), crystalM(i % 2 ? 0x6affe0 : 0xffe066, 1.4), [Math.cos(a) * 1.15, 0, Math.sin(a) * 1.15], 1, [0.6, a, 0])); } }
  g.scale.setScalar(k);
  A.anim = (t) => { b.position.y = 1.0 + Math.sin(t * 1.8) * 0.12; b.rotation.z = Math.sin(t * 1.3) * 0.06; b.rotation.x = Math.sin(t * 1.8) * 0.05; tail.rotation.x = Math.sin(t * 2.6) * 0.35; A.bits.forEach((x, i) => x.material.emissiveIntensity = 1.4 + Math.sin(t * 5 + i) * 0.8); if (A.ring) A.ring.rotation.y = t * 0.7; };
  return { g, A, h: 1.75 * k };
}
/* ======================= LABELBUG (data-label beetle) ======================= */
function labelbug(st) {
  const g = new THREE.Group(), A = {}, k = st ? 1.32 : 1;
  const Y = 0xffbf2a, D = 0x2a2433, O = 0xff6a3a, F = furM({ rough: 0.6, sheen: 0.4 });
  g.add(blob('lb-under', [[0, 0.28, -0.02, 0.3, D], [0, 0.3, 0.28, 0.24, D]], F));
  const head = A.head = group(g, [0, 0.34, 0.52]); head.add(blob('lb-head', [[0, 0, 0, 0.2, D], [0, -0.04, 0.1, 0.14, D]], F));
  A.eyes = eyes2(head, 0.1, 0.06, 0.15, 0.085, '#ffa03a', 0.4);
  const shellM = new THREE.MeshPhysicalMaterial({ color: Y, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.03, sheen: 0.3, iridescence: 0.25 });
  const half = new THREE.SphereGeometry(1, 36, 18, 0, Math.PI, 0, Math.PI / 2);
  A.shell = [];
  for (const sx of [-1, 1]) { const p = group(g, [sx * 0.01, 0.34, -0.02]); const m = mesh(half, shellM, [0, 0, 0], [0.42, 0.4, 0.58], [0, sx > 0 ? -Math.PI / 2 : Math.PI / 2, 0]); p.add(m); for (let i = 0; i < 3; i++) p.add(mesh(SPHL, gloss(D, { rough: 0.2 }), [sx * (0.17 + (i % 2) * 0.06), 0.32 - i * 0.04, 0.22 - i * 0.22], [0.07, 0.03, 0.08], [0, 0, sx * 0.5])); A.shell.push(p); }
  /* label-tag wings */
  const tagShape = new THREE.Shape(); tagShape.moveTo(0, -0.09); tagShape.lineTo(0.3, -0.09); tagShape.lineTo(0.38, 0); tagShape.lineTo(0.3, 0.09); tagShape.lineTo(0, 0.09); tagShape.lineTo(0, -0.09);
  const tagGeo = new THREE.ExtrudeGeometry(tagShape, { depth: 0.015, bevelEnabled: true, bevelSize: 0.01, bevelThickness: 0.006, bevelSegments: 2 });
  A.tags = [];
  for (const sx of [-1, 1]) { const p = group(g, [sx * 0.15, 0.62, -0.05]); const t = mesh(tagGeo, std(0xfff5d8, 0.7), [0, 0, 0], 1, [Math.PI / 2, 0, sx > 0 ? 0.3 : Math.PI - 0.3]); p.add(t); t.add(mesh(SPHL, glow(O, 1.2), [0.28, 0, 0.02], 0.035)); A.tags.push(p); }
  for (const sx of [-1, 1]) { const c = new THREE.QuadraticBezierCurve3(V(sx * 0.06, 0.12, 0.08), V(sx * 0.18, 0.45, 0.2), V(sx * 0.26, 0.42, 0.36)); head.add(mesh(new THREE.TubeGeometry(c, 16, 0.012, 6), std(D, 0.5))); head.add(mesh(SPHL, glow(O, 1.5), [sx * 0.26, 0.42, 0.36], 0.04)); }
  A.legs = [];
  for (let i = 0; i < 3; i++) for (const sx of [-1, 1]) { const c = new THREE.QuadraticBezierCurve3(V(0, 0, 0), V(sx * 0.22, 0.08, 0), V(sx * 0.3, -0.2, 0.05)); const l = group(g, [sx * 0.2, 0.22, 0.3 - i * 0.26]); l.add(mesh(new THREE.TubeGeometry(c, 10, 0.02, 6), std(D, 0.5))); A.legs.push(l); }
  if (st) { head.add(mesh(new THREE.ConeGeometry(0.06, 0.34, 14), gloss(O, { rough: 0.2 }), [0, 0.2, 0.12], 1, [0.6, 0, 0])); A.orb = group(g, [0, 0.62, 0]); [0xff5a5a, 0x3ab0ff, 0x3cff8a, 0xffe03a].forEach((c, i) => { const a = i / 4 * Math.PI * 2; A.orb.add(mesh(tagGeo, std(c, 0.5, { emissive: c, emissiveIntensity: 0.5 }), [Math.cos(a) * 0.95, 0.25, Math.sin(a) * 0.95], 1, [Math.PI / 2, 0, a])); }); }
  g.scale.setScalar(k);
  A.anim = (t, s) => {
    const fly = s === 'walk'; A.shell.forEach((p, i) => p.rotation.z = (i ? -1 : 1) * (fly ? 0.35 : 0.02));
    A.tags.forEach((p, i) => p.rotation.x = fly ? Math.sin(t * 30 + i) * 0.4 : Math.sin(t * 2 + i) * 0.05);
    A.legs.forEach((l, i) => l.rotation.x = fly ? Math.sin(t * 16 + i) * 0.5 : 0);
    head.rotation.y = Math.sin(t * 1.1) * 0.15; if (A.orb) A.orb.rotation.y = t;
  };
  return { g, A, h: 1.05 * k };
}
/* ======================= PROMPTLING (word-cloud sprite) ======================= */
function promptling(st) {
  const g = new THREE.Group(), A = {}, k = st ? 1.32 : 1;
  const L = 0xb69bff, W = 0xffffff, F = furM({ rough: 0.9, sheen: 0.8, sheenColor: 0xe8dcff });
  const b = A.body = group(g, [0, 0.95, 0]);
  b.add(blob('pl-body', [[0, 0, 0, 0.36, W], ...mirror([[0.3, -0.05, 0, 0.26, W], [0.18, 0.22, -0.04, 0.25, W], [0.44, -0.12, -0.05, 0.18, W]]), [0, 0.3, -0.08, 0.24, W], [0, -0.2, 0.04, 0.26, L], ...mirror([[0.22, -0.22, 0, 0.18, L]]), ...curve([[0.18, -0.36, 0.05], [0.3, -0.52, 0.05], [0.42, -0.62, 0.05]], 0.12, 0.03, 6, L)], F, 52));
  A.eyes = eyes2(b, 0.12, 0.04, 0.3, 0.085, '#7a4aff', 0.3);
  blush(b, 0.22, -0.06, 0.3, 0.055);
  b.add(mesh(new THREE.TorusGeometry(0.045, 0.012, 8, 20, Math.PI), std(0x5a2a6a, 0.4), [0, -0.08, 0.36], 1, [0, 0, Math.PI]));
  A.sparks = []; const sm = [0xffd23a, 0xff6ab0, 0x6ad8ff];
  for (let i = 0; i < (st ? 7 : 4); i++) { const s = mesh(new THREE.OctahedronGeometry(0.06), glow(sm[i % 3], 2.2)); g.add(s); A.sparks.push(s); }
  if (st) { b.add(mesh(new THREE.TorusGeometry(0.3, 0.03, 10, 40), metal(0xffd23a, 0.2), [0, 0.6, -0.05], 1, [Math.PI / 2, 0, 0])); for (const sx of [-1, 1]) { const w = mesh(new THREE.CircleGeometry(0.35, 24), new THREE.MeshPhysicalMaterial({ color: 0xe0d4ff, emissive: 0xb69bff, emissiveIntensity: 0.6, transparent: true, opacity: 0.45, side: THREE.DoubleSide, iridescence: 1 }), [sx * 0.55, 0.15, -0.2], [1, 0.6, 1], [0, sx * 0.6, sx * 0.4]); b.add(w); } }
  g.scale.setScalar(k);
  A.anim = (t) => { b.position.y = 0.95 + Math.sin(t * 2.2) * 0.1; b.rotation.y = Math.sin(t * 1.1) * 0.15; A.sparks.forEach((s, i) => { const a = t * 1.4 + i / A.sparks.length * Math.PI * 2; s.position.set(Math.cos(a) * 0.85, 1.0 + Math.sin(t * 3 + i) * 0.25, Math.sin(a) * 0.85); s.rotation.y = t * 3; }); };
  return { g, A, h: 1.55 * k };
}
/* ======================= PIXMOTH (image-AI moth) ======================= */
function pixTex() {
  const cols = ['#ff9a3c', '#ffd23a', '#ff5ab0', '#7a5cff', '#3ac8ff', '#ffffff', '#ff7a2a'];
  const t = canvasTex(32, 32, (x) => { for (let i = 0; i < 32; i++) for (let j = 0; j < 32; j++) { x.fillStyle = cols[(Math.random() * cols.length) | 0]; x.fillRect(i, j, 1, 1); } }, { nearest: true });
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.userData.cols = cols; return t;
}
function wingGeo(w, h) { const s = new THREE.Shape(); s.moveTo(0, 0); s.bezierCurveTo(w * 0.3, h * 0.9, w * 0.95, h * 0.85, w, h * 0.2); s.bezierCurveTo(w * 1.02, -h * 0.25, w * 0.4, -h * 0.35, 0, 0); const g = new THREE.ShapeGeometry(s, 24); const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w, (p.getY(i) + h * 0.35) / (h * 1.25)); return g; }
function pixmoth(st) {
  const g = new THREE.Group(), A = {}, k = st ? 1.32 : 1;
  const W = 0xfff1dc, O = 0xff9a3c, F = furM({ rough: 0.95, sheen: 1, sheenColor: 0xfff0d0 });
  const b = A.body = group(g, [0, 1.0, 0]);
  b.add(blob('pm-body', [...chain([0, -0.02, -0.38], [0, 0.04, 0.12], 0.12, 0.17, 5, W), ...mirror([[0.1, 0.12, 0.16, 0.1, 0xffffff], [0, 0.14, 0.22, 0.12, 0xffffff]]), [0, 0.16, 0.3, 0.17, W]], F, 48));
  const head = A.head = group(b, [0, 0.16, 0.3]);
  A.eyes = eyes2(head, 0.09, 0.02, 0.12, 0.075, '#ff7a2a', 0.45);
  for (const sx of [-1, 1]) { const c = new THREE.QuadraticBezierCurve3(V(sx * 0.05, 0.12, 0.05), V(sx * 0.12, 0.38, 0.12), V(sx * 0.3, 0.42, 0.2)); head.add(mesh(new THREE.TubeGeometry(c, 14, 0.012, 6), std(0x7a2f12, 0.6))); for (let i = 0; i < 5; i++) { const pt = c.getPoint(0.45 + i * 0.12); head.add(mesh(SPHL, std(O, 0.8), [pt.x, pt.y, pt.z], [0.03, 0.012, 0.05])); } }
  A.px = pixTex();
  const wm = new THREE.MeshPhysicalMaterial({ map: A.px, side: THREE.DoubleSide, roughness: 0.4, iridescence: 1, iridescenceIOR: 1.6, sheen: 0.5, emissive: 0x552200, emissiveIntensity: 0.25, transparent: true, alphaTest: 0.01 });
  const ws = st ? 1.4 : 1; A.wings = [];
  for (const sx of [-1, 1]) for (const [y, s, z] of [[0.06, 1, 0.05], [-0.06, 0.66, -0.12]]) { const p = group(b, [sx * 0.08, y, z]); const w = mesh(wingGeo(0.75 * s * ws, 0.55 * s * ws), wm, [0, 0, 0], [sx, 1, 1], [-Math.PI / 2 + 0.25, 0, y < 0 ? -0.55 * sx : 0.2 * sx]); w.castShadow = true; p.add(w); p.userData.sx = sx; A.wings.push(p); }
  g.scale.setScalar(k); let acc = 0;
  A.anim = (t, s, dt = 0.016) => {
    b.position.y = 1.0 + Math.sin(t * 2.8) * 0.12;
    A.wings.forEach(p => p.rotation.z = p.userData.sx * Math.sin(t * (s === 'walk' ? 16 : 5)) * 0.5);
    acc += dt; if (acc > 0.2) { acc = 0; const c = A.px.userData.canvas.getContext('2d'); for (let n = 0; n < 12; n++) { c.fillStyle = A.px.userData.cols[(Math.random() * 7) | 0]; c.fillRect((Math.random() * 32) | 0, (Math.random() * 32) | 0, 1, 1); } A.px.needsUpdate = true; }
  };
  return { g, A, h: 1.7 * k };
}
/* ======================= CRYPTOISE (vault tortoise) ======================= */
function hexTex(c1, c2) { return canvasTex(256, 256, (g, w) => { g.fillStyle = c1; g.fillRect(0, 0, w, w); g.strokeStyle = c2; g.lineWidth = 6; const r = 30; for (let y = -1; y < 7; y++) for (let x = -1; x < 6; x++) { const cx = x * r * 1.73 + (y % 2) * r * 0.866, cy = y * r * 1.5; g.beginPath(); for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + i * Math.PI / 3; g.lineTo(cx + Math.cos(a) * r * 0.95, cy + Math.sin(a) * r * 0.95); } g.closePath(); g.stroke(); } }, { repeat: 1 }); }
function cryptoise(st) {
  const g = new THREE.Group(), A = {}, k = st ? 1.28 : 1;
  const S = 0x9ad8a4, F = furM({ rough: 0.65, sheen: 0.3 });
  const prof = []; for (let i = 0; i <= 16; i++) { const a = i / 16 * Math.PI / 2; prof.push(new THREE.Vector2(Math.cos(a) * 0.68 + (i === 0 ? 0.04 : 0), Math.sin(a) * 0.5)); }
  const shellM = new THREE.MeshPhysicalMaterial({ color: 0xffffff, map: hexTex('#3a4ad8', '#8a9aff'), roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.05, normalMap: noiseNormal(128, 6, 1.2, 3), normalScale: new THREE.Vector2(0.3, 0.3) });
  shellM.map.repeat.set(3, 1.5);
  g.add(mesh(new THREE.LatheGeometry(prof, 40), shellM, [0, 0.26, 0], [1, 1, 1.12]));
  g.add(mesh(new THREE.TorusGeometry(0.69, 0.05, 12, 48), metal(0xffc23a, 0.3), [0, 0.27, 0], [1, 1.12, 1], [Math.PI / 2, 0, 0]));
  g.add(blob('cr-under', [[0, 0.22, 0, 0.5, 0xd8c898], [0, 0.22, 0.25, 0.4, 0xd8c898]], F));
  const head = A.head = group(g, [0, 0.36, 0.72]);
  head.add(blob('cr-head', [[0, 0, 0, 0.22, S], [0, -0.03, 0.1, 0.17, S], [0, -0.1, -0.2, 0.15, S]], F));
  A.eyes = eyes2(head, 0.1, 0.06, 0.17, 0.075, '#3a4ab8', 0.45);
  blush(head, 0.15, -0.04, 0.18, 0.045);
  A.legs = [];
  for (const [x, z] of [[0.4, 0.38], [-0.4, 0.38], [0.42, -0.36], [-0.42, -0.36]]) { const l = group(g, [x, 0.22, z]); l.add(blob('cr-leg', chain([0, 0, 0], [0, -0.16, 0.03], 0.14, 0.12, 3, S), F)); A.legs.push(l); }
  const lock = A.lock = group(g, [0, 0.82, 0]);
  lock.add(mesh(new THREE.BoxGeometry(0.3, 0.24, 0.14, 2, 2, 2), metal(0xffc23a, 0.28)));
  lock.add(mesh(new THREE.TorusGeometry(0.1, 0.028, 12, 30, Math.PI), metal(0xe0e6f0, 0.2), [0, 0.12, 0]));
  lock.add(mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.02, 16), std(0x1a1a24, 0.4), [0, 0.02, 0.075], 1, [Math.PI / 2, 0, 0]));
  if (st) { A.keys = group(g, [0, 0.7, 0]); for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2, kk = group(A.keys, [Math.cos(a) * 1.0, 0, Math.sin(a) * 1.0]); kk.add(mesh(new THREE.TorusGeometry(0.07, 0.02, 10, 24), metal(0xffc23a, 0.25))); kk.add(mesh(new THREE.BoxGeometry(0.03, 0.22, 0.03), metal(0xffc23a, 0.25), [0, -0.17, 0])); kk.add(mesh(new THREE.BoxGeometry(0.06, 0.03, 0.03), metal(0xffc23a, 0.25), [0.03, -0.26, 0])); kk.rotation.y = -a; } for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; g.add(mesh(new THREE.ConeGeometry(0.06, 0.18, 10), metal(0xffc23a, 0.3), [Math.cos(a) * 0.42, 0.66, Math.sin(a) * 0.48], 1, [Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5])); } }
  g.scale.setScalar(k);
  A.anim = (t, s) => { lock.rotation.y = Math.sin(t * 1.4) * 0.4; lock.position.y = 0.82 + Math.sin(t * 2.6) * 0.03; head.position.z = 0.72 + Math.sin(t * 1.2) * 0.03; A.legs.forEach((l, i) => l.rotation.x = s === 'walk' ? Math.sin(t * 8 + i * 1.6) * 0.45 : 0); if (A.keys) A.keys.rotation.y = t * 0.8; };
  return { g, A, h: 1.2 * k };
}
/* ======================= RAILMITE (guardrail stone sprite) ======================= */
function stoneGeo(key, balls) { const geo = sculpt(key, balls, 44).clone(); const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = noise3(x * 5, y * 5, z * 5) * 0.025; p.setXYZ(i, x * (1 + n), y * (1 + n), z * (1 + n)); } geo.computeVertexNormals(); return geo; }
function railmite(st) {
  const g = new THREE.Group(), A = {}, k = st ? 1.32 : 1;
  const C = 0x8a80b0, SM = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, normalMap: noiseNormal(128, 9, 2.5, 4), normalScale: new THREE.Vector2(0.8, 0.8) });
  const b = A.body = group(g);
  b.add(mesh(stoneGeo('rm-body', [[0, 0.55, 0, 0.46, C], [0, 0.82, 0.02, 0.36, C], [0, 0.32, 0.05, 0.36, 0x6a6090]]), SM));
  for (let i = 0; i < 3; i++) b.add(mesh(new THREE.TorusGeometry(0.43 - i * 0.03, 0.012, 6, 40, Math.PI * 0.7), glow(0xa07aff, 2.2), [0, 0.42 + i * 0.12, 0.02], 1, [Math.PI / 2 + 0.05, 0, Math.PI * 0.15]));
  A.eyes = eyes2(b, 0.13, 0.78, 0.33, 0.09, '#b08aff', 0.35);
  blush(b, 0.24, 0.66, 0.36, 0.05);
  const cr = group(b, [0, 1.12, 0]);
  for (let i = 0; i < 5; i++) cr.add(mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.26, 8), metal(0xd8d0ff, 0.3), [(i - 2) * 0.12, 0.08, 0]));
  cr.add(mesh(new THREE.BoxGeometry(0.58, 0.035, 0.04), glow(0xffd23a, 2), [0, 0.16, 0])); cr.add(mesh(new THREE.BoxGeometry(0.58, 0.03, 0.035), glow(0xa07aff, 2), [0, 0.04, 0]));
  A.arms = [];
  for (const sx of [-1, 1]) { const a = group(g, [sx * 0.42, 0.62, 0.05]); a.add(mesh(stoneGeo('rm-arm', chain([0, 0, 0], [0.06, -0.26, 0.04], 0.11, 0.09, 3, C)), SM)); a.scale.x = sx; A.arms.push(a); }
  for (const sx of [-1, 1]) g.add(mesh(stoneGeo('rm-foot', [[0, 0.1, 0.02, 0.13, 0x5a5080]]), SM, [sx * 0.2, 0, 0]));
  if (st) { A.fence = group(g, [0, 0.15, 0]); for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; A.fence.add(mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.6, 8), metal(0xd8d0ff, 0.3), [Math.cos(a) * 1.05, 0.3, Math.sin(a) * 1.05])); } A.fence.add(mesh(new THREE.TorusGeometry(1.05, 0.02, 8, 80), glow(0xa07aff, 2.4), [0, 0.5, 0], 1, [Math.PI / 2, 0, 0])); A.fence.add(mesh(new THREE.TorusGeometry(1.05, 0.02, 8, 80), glow(0xffd23a, 2), [0, 0.25, 0], 1, [Math.PI / 2, 0, 0])); for (const sx of [-1, 1]) b.add(mesh(HEX, gloss(0x5a4aa0, { metal: 0.5, rough: 0.3, emis: 0xa07aff, ei: 0.3 }), [sx * 0.46, 0.85, 0], [0.2, 1, 0.24], [0, 0, sx * 1.3])); }
  g.scale.setScalar(k);
  A.anim = (t, s) => { b.scale.y = 1 + Math.sin(t * 2.6) * 0.012; A.arms.forEach((a, i) => a.rotation.x = s === 'walk' ? Math.sin(t * 10 + i * Math.PI) * 0.6 : Math.sin(t * 1.8 + i) * 0.08); g.position.y = s === 'walk' ? Math.abs(Math.sin(t * 10)) * 0.06 : 0; if (A.fence) A.fence.rotation.y = -t * 0.5; };
  return { g, A, h: 1.35 * k };
}

/* ======================= GLITCHES ======================= */
function veinTex() { return canvasTex(256, 256, (g, w) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, w); g.strokeStyle = '#ff2aa0'; g.lineCap = 'round'; for (let i = 0; i < 26; i++) { g.lineWidth = 1 + Math.random() * 3; g.beginPath(); let x = Math.random() * w, y = Math.random() * w; g.moveTo(x, y); for (let j = 0; j < 7; j++) { x += (Math.random() - 0.5) * 50; y += (Math.random() - 0.5) * 50; g.lineTo(x, y); } g.stroke(); } }, { repeat: 1 }); }
let GM = null;
function glitchM() { return GM || (GM = new THREE.MeshPhysicalMaterial({ color: 0x1c0d2c, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.1, emissive: 0xffffff, emissiveMap: veinTex(), emissiveIntensity: 1.6, sheen: 0.6, sheenColor: new THREE.Color(0xff3ad0), iridescence: 0.4, vertexColors: true })); }
function gEyes(parent, pts) { const m = glow(0xff3ad0, 3); return pts.map(([x, y, z, s, r = 0]) => { const e = mesh(SPHL, m, [x, y, z], [s, s * 0.5, s * 0.35], [0, 0, r]); parent.add(e); return e; }); }
function bits(g, n, r, y) { const list = []; for (let i = 0; i < n; i++) { const b = mesh(new THREE.BoxGeometry(0.1, 0.1, 0.1), glow(i % 2 ? 0xff2a9a : 0x8a3aff, 2.6)); g.add(b); list.push(b); } return t => list.forEach((b, i) => { const a = t * (0.6 + i * 0.05) + i; b.position.set(Math.cos(a) * r, y + Math.sin(t * 2 + i) * 0.5, Math.sin(a) * r); b.rotation.set(t * 2, t, 0); b.visible = Math.sin(t * 9 + i * 3) > -0.6; }); }
const DK = 0x2a1440, DK2 = 0x3a1a5a;
function phishblob() {
  const g = new THREE.Group(), A = {}, M = glitchM();
  const b = A.body = group(g); b.add(blob('gb-phish', [[0, 0.7, 0, 0.75, DK], [0, 1.15, -0.05, 0.5, DK], ...mirror([[0.5, 0.45, 0.1, 0.35, DK], [0.35, 0.18, 0.35, 0.16, DK2]]), [0, 0.2, 0.45, 0.2, DK2], [-0.2, 0.08, 0.5, 0.12, DK2]], M, 48));
  gEyes(b, [[-0.25, 1.05, 0.55, 0.13, 0.3], [0.25, 1.05, 0.55, 0.13, -0.3]]);
  b.add(mesh(new THREE.TorusGeometry(0.22, 0.04, 8, 24, Math.PI), glow(0xff2a9a, 2.5), [0, 0.8, 0.66], 1, [0, 0, Math.PI]));
  const rod = A.rod = group(b, [0.1, 1.55, 0.1]);
  rod.add(mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(V(0, 0, 0), V(0.1, 0.6, 0.3), V(0.25, 0.7, 0.75)), 16, 0.025, 6), std(0x4a2a6a, 0.4)));
  const lure = group(rod, [0.25, 0.45, 0.75]);
  lure.add(mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.25, 4), std(0xffffff, 0.3), [0, 0.12, 0]));
  const env = mesh(new THREE.BoxGeometry(0.32, 0.22, 0.03), new THREE.MeshStandardMaterial({ color: 0xffe066, emissive: 0xffc000, emissiveIntensity: 1.6 }));
  env.add(mesh(new THREE.ConeGeometry(0.16, 0.1, 4), std(0xffd040, 0.5), [0, 0.05, 0.02], [1, 1, 0.1], [0, Math.PI / 4, Math.PI]));
  lure.add(env); A.env = env;
  A.bits = bits(g, 8, 1.5, 1);
  A.anim = (t) => { b.scale.set(1 + Math.sin(t * 3) * 0.04, 1 - Math.sin(t * 3) * 0.04, 1); rod.rotation.x = Math.sin(t * 2) * 0.2; env.rotation.y = t * 2; M.emissiveIntensity = 1.2 + Math.sin(t * 7) * 0.6; A.bits(t); };
  return { g, A, h: 2.1 };
}
function membrane(w, h, fingers) { const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(w, h * 0.35); for (let i = 0; i < fingers; i++) { const x = w * (1 - (i + 0.5) / fingers), y = -h * (0.2 + 0.5 * Math.sin((i + 0.5) / fingers * Math.PI)); s.quadraticCurveTo(x + w / fingers * 0.3, y * 0.4, x, y); } s.lineTo(0, -h * 0.15); s.lineTo(0, 0); return new THREE.ShapeGeometry(s, 16); }
function biasbat() {
  const g = new THREE.Group(), A = {}, M = glitchM();
  const b = A.body = group(g, [0, 1.45, 0]);
  b.add(blob('gb-bat', [[0, 0, 0, 0.42, DK], [0, 0.32, 0.05, 0.32, DK], ...mirror(chain([0.16, 0.5, 0], [0.3, 0.95, -0.05], 0.12, 0.03, 6, DK2))], M, 46));
  gEyes(b, [[-0.13, 0.36, 0.3, 0.09, 0.4], [0.13, 0.36, 0.3, 0.09, -0.4]]);
  for (const sx of [-1, 1]) b.add(mesh(new THREE.ConeGeometry(0.025, 0.08, 8), std(0xffffff, 0.3), [sx * 0.06, 0.2, 0.36], 1, [Math.PI, 0, 0]));
  const memM = new THREE.MeshPhysicalMaterial({ color: 0x3a1050, emissive: 0xff2a9a, emissiveIntensity: 0.25, roughness: 0.5, transparent: true, opacity: 0.85, side: THREE.DoubleSide, sheen: 0.6, sheenColor: new THREE.Color(0xff4ad0) });
  A.w = [];
  for (const [sx, s] of [[-1, 1.7], [1, 0.55]]) { const p = group(b, [sx * 0.3, 0.1, 0]); const m = mesh(membrane(1.1 * s, 0.9 * s, 4), memM, [0, 0, 0], [sx, 1, 1]); p.add(m); p.userData.sx = sx; A.w.push(p); }
  A.bits = bits(g, 8, 1.6, 1.4);
  A.anim = (t) => { b.position.y = 1.45 + Math.sin(t * 3) * 0.2; b.rotation.z = -0.15 + Math.sin(t * 2) * 0.08; A.w.forEach(p => p.rotation.y = p.userData.sx * Math.sin(t * 9) * 0.55); A.bits(t); };
  return { g, A, h: 2.4 };
}
function hallucinoid() {
  const g = new THREE.Group(), A = {}, M = glitchM();
  const b = A.body = group(g, [0, 1.35, 0]);
  b.add(blob('gb-hal', [[0, 0, 0, 0.62, DK], [-0.55, 0.3, -0.1, 0.42, DK], [0.55, 0.25, -0.1, 0.46, DK], [0, 0.6, -0.2, 0.42, DK2], [0.28, -0.45, 0.1, 0.36, DK2], [-0.3, -0.38, 0.05, 0.3, DK]], M, 50));
  const em = new THREE.MeshPhysicalMaterial({ map: eyeTex('#ff2ad0', '#2a0020'), roughness: 0.1, clearcoat: 1, emissive: 0xff2ad0, emissiveIntensity: 0.15 });
  A.eyes = [[0, 0.05, 0.6, 0.24], [-0.6, 0.38, 0.32, 0.15], [0.62, 0.32, 0.38, 0.17], [0.05, 0.72, 0.18, 0.12], [0.32, -0.42, 0.44, 0.12], [-0.34, -0.36, 0.34, 0.1]].map(([x, y, z, s]) => { const e = mesh(SPH, em, [x, y, z], [s * 0.85, s, s * 0.6], [0, Math.atan2(x, 1), 0]); b.add(e); e.userData.s = s; return e; });
  A.bits = bits(g, 10, 1.7, 1.35);
  A.anim = (t) => { b.position.y = 1.35 + Math.sin(t * 1.6) * 0.2; b.rotation.y = Math.sin(t * 0.8) * 0.35; A.eyes.forEach((e, i) => { e.scale.y = e.userData.s * (Math.sin(t * 2.4 + i * 2) > 0.96 ? 0.1 : 1); e.rotation.x = Math.sin(t * 1.3 + i) * 0.3; }); A.bits(t); };
  return { g, A, h: 2.5 };
}
function injectopus() {
  const g = new THREE.Group(), A = {}, M = glitchM();
  const head = A.body = group(g, [0, 1.3, 0]);
  head.add(blob('gb-oct', [[0, 0.2, -0.05, 0.62, DK], [0, 0.62, -0.2, 0.48, DK], [0, -0.15, 0.08, 0.5, DK2]], M, 48));
  gEyes(head, [[-0.24, 0.05, 0.5, 0.14, 0.2], [0.24, 0.05, 0.5, 0.14, -0.2]]);
  A.t = [];
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2, p = group(g, [Math.cos(a) * 0.4, 0.9, Math.sin(a) * 0.4]); p.rotation.y = -a; p.add(blob('gb-ten' + (i % 2), curve([[0, 0, 0], [0.55, -0.55, 0], [0.75 + (i % 2) * 0.15, -0.2, 0.2]], 0.16, 0.05, 9, i % 2 ? DK : DK2), M)); p.add(mesh(new THREE.TorusGeometry(0.07, 0.02, 6, 6), glow(0x3affff, 2.8), [0.78 + (i % 2) * 0.15, -0.18, 0.2])); A.t.push(p); }
  A.bits = bits(g, 8, 1.7, 1.4);
  A.anim = (t) => { head.position.y = 1.3 + Math.sin(t * 2) * 0.1; A.t.forEach((p, i) => { p.rotation.z = Math.sin(t * 2.6 + i) * 0.3; p.rotation.x = Math.cos(t * 2 + i) * 0.15; }); A.bits(t); };
  return { g, A, h: 2.4 };
}
function nulltyrant() {
  const g = new THREE.Group(), A = {};
  const shard = new THREE.MeshPhysicalMaterial({ color: 0x1a0c2c, roughness: 0.08, metalness: 0.3, clearcoat: 1, iridescence: 0.8, iridescenceIOR: 1.8, emissive: 0x5a0a4a, emissiveIntensity: 0.35 });
  const b = A.body = group(g, [0, 2.3, 0]);
  const torso = new THREE.IcosahedronGeometry(1, 1); const tp = torso.attributes.position; for (let i = 0; i < tp.count; i++) { const v = V(tp.getX(i), tp.getY(i), tp.getZ(i)); v.multiplyScalar(1 + noise3(v.x * 2, v.y * 2, v.z * 2) * 0.25); tp.setXYZ(i, v.x, v.y, v.z); } torso.computeVertexNormals();
  b.add(mesh(torso, shard, [0, 0, 0], [1.25, 1.55, 1.05]));
  b.add(mesh(new THREE.OctahedronGeometry(0.5), glow(0xff2a9a, 3.2), [0, 0.05, 0.85], [0.6, 0.7, 0.3]));
  for (let i = 0; i < 7; i++) b.add(mesh(new THREE.ConeGeometry(0.13, 0.75, 5), shard, [(i - 3) * 0.26, 1.55 - Math.abs(i - 3) * 0.12, 0], 1, [0, 0, (i - 3) * -0.18]));
  gEyes(b, [[-0.32, 0.55, 0.92, 0.17, 0.3], [0.32, 0.55, 0.92, 0.17, -0.3]]);
  A.arms = [];
  for (const sx of [-1, 1]) { const a = group(g, [sx * 1.5, 2.6, 0.1]); for (let i = 0; i < 3; i++) a.add(mesh(new THREE.OctahedronGeometry(0.4), shard, [sx * 0.15 * i, -0.5 * i, 0.1 * i], [0.7, 1.2, 0.7], [0, i, sx * 0.4])); A.arms.push(a); }
  A.cores = [0x2f8bff, 0x14d39a, 0xff8a2b, 0xa04dff].map(c => { const m = mesh(new THREE.OctahedronGeometry(0.32), crystalM(c, 2.4), [0, 0, 0], [1, 1.5, 1]); g.add(m); return m; });
  A.bits = bits(g, 14, 3, 2.2);
  A.anim = (t) => { b.rotation.y = Math.sin(t * 0.6) * 0.25; b.position.y = 2.3 + Math.sin(t * 1.4) * 0.15; A.arms.forEach((a, i) => a.rotation.z = Math.sin(t * 1.2 + i) * 0.15); A.cores.forEach((c, i) => { const a = t * 0.8 + i / 4 * Math.PI * 2; c.position.set(Math.cos(a) * 2.4, 2.4 + Math.sin(t * 2 + i) * 0.3, Math.sin(a) * 2.4); c.rotation.y = t * 2; }); A.bits(t); };
  return { g, A, h: 4.4 };
}

/* ======================= WARDEN (player hero) ======================= */
export function warden() {
  const g = new THREE.Group(), A = {};
  const SK = 0xffd6bc, HR = 0x2a2f5a, JK = 0x2a5bd8, PT = 0x23263a, F = furM({ rough: 0.8, sheen: 0.6 });
  const torso = A.torso = group(g, [0, 0.72, 0]);
  torso.add(blob('wd-torso', [...chain([0, -0.12, 0], [0, 0.26, 0], 0.24, 0.22, 4, JK), [0, 0.05, 0.12, 0.17, 0x3a6be8], [0, 0.36, 0, 0.12, SK]], F));
  torso.add(mesh(new THREE.TorusGeometry(0.17, 0.07, 12, 30), furM({ rough: 0.9 }), [0, 0.34, 0], 1, [Math.PI / 2, 0, 0])).material = fur(0xff3a6a, { rough: 0.9 });
  torso.add(mesh(new THREE.BoxGeometry(0.34, 0.4, 0.18, 2, 2, 2), gloss(0xff8a2b, { rough: 0.5, cc: 0.3 }), [0, 0.05, -0.27]));
  torso.add(mesh(new THREE.BoxGeometry(0.4, 0.05, 0.02), glow(0xffd23a, 1.4), [0, -0.02, 0.23]));
  const head = A.head = group(g, [0, 1.38, 0]);
  head.add(blob('wd-head', [[0, 0, 0, 0.33, SK], [0, -0.12, 0.08, 0.24, SK], ...mirror([[0.32, -0.02, 0, 0.06, SK]])], furM({ rough: 0.55, sheen: 0.2, sheenColor: 0xffe0d0 }), 48));
  const hairM = gloss(0xffffff, { rough: 0.45, cc: 0.5, vc: true });
  head.add(blob('wd-hair', [[0, 0.17, -0.08, 0.3, HR], [0, 0.05, -0.2, 0.27, HR], ...mirror([[0.2, 0.1, -0.06, 0.19, HR], [0.27, -0.06, -0.12, 0.13, HR]]), ...[-0.2, -0.08, 0.05, 0.17].map((x, i) => [x, 0.22 - Math.abs(x) * 0.25, 0.2, 0.085, HR]), ...chain([0.05, 0.4, -0.05], [0.16, 0.66, -0.22], 0.11, 0.025, 5, HR), ...chain([-0.12, 0.36, -0.12], [-0.3, 0.56, -0.32], 0.1, 0.025, 5, HR), ...chain([0.2, 0.28, -0.2], [0.42, 0.36, -0.42], 0.09, 0.02, 4, HR), ...chain([0, 0.2, -0.3], [0, 0.22, -0.6], 0.1, 0.025, 4, HR)], hairM, 48));
  A.eyes = eyes2(head, 0.125, -0.04, 0.26, 0.085, '#2a6bff', 0.32);
  blush(head, 0.19, -0.14, 0.26, 0.05);
  head.add(mesh(new THREE.TorusGeometry(0.03, 0.008, 6, 16, Math.PI), std(0x8a3a3a, 0.5), [0, -0.2, 0.31], 1, [0, 0, Math.PI]));
  head.add(mesh(new THREE.TorusGeometry(0.34, 0.025, 8, 48, Math.PI * 1.2), glow(0x14d39a, 1.8), [0, 0.12, -0.02], 1, [Math.PI / 2 - 0.3, 0, -Math.PI * 0.1]));
  A.arms = []; A.legs = [];
  for (const sx of [-1, 1]) { const a = group(g, [sx * 0.27, 1.02, 0]); a.add(blob('wd-arm', [...chain([0, 0, 0], [0.04, -0.36, 0.02], 0.09, 0.075, 4, JK), [0.04, -0.44, 0.03, 0.07, SK]], F)); a.scale.x = sx; A.arms.push(a); }
  for (const sx of [-1, 1]) { const l = group(g, [sx * 0.12, 0.52, 0]); l.add(blob('wd-leg', chain([0, 0, 0], [0, -0.4, 0], 0.11, 0.09, 4, PT), F)); l.add(mesh(SPHL, gloss(0xf4f4f8, { rough: 0.35 }), [0, -0.47, 0.05], [0.1, 0.07, 0.15])); A.legs.push(l); }
  A.anim = (t, s) => {
    const w = s === 'walk';
    A.arms.forEach((a, i) => a.rotation.x = w ? Math.sin(t * 11 + i * Math.PI) * 0.8 : Math.sin(t * 2 + i) * 0.05);
    A.legs.forEach((l, i) => l.rotation.x = w ? Math.sin(t * 11 + i * Math.PI + Math.PI) * 0.75 : 0);
    const bob = w ? Math.abs(Math.sin(t * 11)) * 0.05 : Math.sin(t * 2) * 0.012;
    torso.position.y = 0.72 + bob; head.position.y = 1.38 + bob; head.rotation.z = Math.sin(t * 1.4) * 0.03;
    const bl = Math.sin(t * 0.8) > 0.985 ? 0.1 : 1; A.eyes.forEach(e => { e.userData.sy = e.userData.sy || e.scale.y; e.scale.y = e.userData.sy * bl; });
  };
  return { g, A, h: 2.0 };
}
const B = { flarewall, hootguard, datafin, labelbug, promptling, pixmoth, cryptoise, railmite, phishblob, biasbat, hallucinoid, injectopus, nulltyrant };
export function makeBeast(id, stage = 0) { const o = B[id](stage); o.g.traverse(m => { if (m.isMesh) { m.castShadow = true; } }); return o; }

/* ======================= VEX, the Glitch Weaver (original villain) ======================= */
export function vex() {
  const g = new THREE.Group(), A = {};
  const cloakM = new THREE.MeshPhysicalMaterial({ color: 0x1a1230, roughness: 0.6, sheen: 1, sheenColor: new THREE.Color(0x9a3aff), sheenRoughness: 0.4, vertexColors: true });
  const b = A.body = group(g, [0, 0.3, 0]);
  b.add(blob('vx-cloak', [...chain([0, 0.2, 0], [0, 1.5, 0], 0.55, 0.3, 7, 0x2a1a4a), ...mirror([[0.42, 0.25, 0, 0.32, 0x1a1030], [0.3, 1.25, 0, 0.26, 0x2a1a4a]]), [0, 1.85, -0.05, 0.36, 0x221438], [0, 2.05, -0.12, 0.26, 0x221438]], cloakM, 52));
  /* mask */
  const mask = mesh(new THREE.SphereGeometry(0.24, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.62), new THREE.MeshPhysicalMaterial({ color: 0xe8e4f4, roughness: 0.2, clearcoat: 1, metalness: 0.4 }), [0, 1.78, 0.14], [1, 1.15, 0.7], [Math.PI / 2 + 0.25, 0, 0]);
  b.add(mask);
  A.eyes = [-1, 1].map(sx => { const e = mesh(new THREE.BoxGeometry(0.11, 0.03, 0.02), glow(sx < 0 ? 0x3affff : 0xff2ad0, 4), [sx * 0.08, 1.8, 0.33], 1, [0, 0, sx * 0.25]); b.add(e); return e; });
  b.add(mesh(new THREE.BoxGeometry(0.02, 0.24, 0.02), glow(0xff2ad0, 3), [0, 1.66, 0.32]));
  A.hands = [-1, 1].map(sx => { const h = mesh(new THREE.SphereGeometry(0.09, 16, 12), new THREE.MeshPhysicalMaterial({ color: 0xd8d0f0, roughness: 0.3, clearcoat: 1 }), [sx * 0.62, 1.05, 0.25]); b.add(h); return h; });
  /* staff with corrupted crystal */
  const staff = A.staff = group(b, [0.62, 1.05, 0.25]);
  staff.add(mesh(new THREE.CylinderGeometry(0.025, 0.03, 1.9, 8), metal(0x3a3050, 0.35), [0, 0.1, 0]));
  staff.add(mesh(new THREE.OctahedronGeometry(0.18), new THREE.MeshPhysicalMaterial({ color: 0xff2a9a, emissive: 0xff2a9a, emissiveIntensity: 2.5, roughness: 0.05, clearcoat: 1 }), [0, 1.15, 0], [1, 1.6, 1]));
  A.bits = bits(g, 12, 1.2, 1.4);
  A.anim = (t) => { b.position.y = 0.3 + Math.sin(t * 1.6) * 0.15; b.rotation.y = Math.sin(t * 0.7) * 0.2; A.hands.forEach((h, i) => h.position.y = 1.05 + Math.sin(t * 2 + i * 2) * 0.06); staff.rotation.z = Math.sin(t * 1.3) * 0.1; A.eyes.forEach((e, i) => e.material.emissiveIntensity = 3 + Math.sin(t * 8 + i) * 1.5); A.bits(t); };
  g.traverse(m => { if (m.isMesh) m.castShadow = true; });
  return { g, A, h: 2.6 };
}
/* ======================= BUGBOT minion (original) ======================= */
export function bugbot(col = 0xff2a9a) {
  const g = new THREE.Group(), A = {};
  const shell = new THREE.MeshPhysicalMaterial({ color: 0x241634, roughness: 0.2, clearcoat: 1, metalness: 0.5, iridescence: 0.4 });
  const b = A.body = group(g, [0, 0.42, 0]);
  b.add(mesh(new THREE.SphereGeometry(0.34, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.6), shell, [0, 0, 0], [1, 0.8, 1.15]));
  b.add(mesh(new THREE.CylinderGeometry(0.33, 0.3, 0.1, 24), metal(0x4a3a6a, 0.3), [0, -0.02, 0], [1, 1, 1.12]));
  A.eye = mesh(new THREE.SphereGeometry(0.09, 16, 12), glow(col, 4), [0, 0.06, 0.34]); b.add(A.eye);
  b.add(mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.3, 6), metal(0x9a90b0, 0.3), [0.12, 0.35, -0.05], 1, [0.3, 0, -0.3]));
  b.add(mesh(new THREE.SphereGeometry(0.04, 10, 8), glow(col, 3), [0.17, 0.5, -0.1]));
  A.legs = [];
  for (let i = 0; i < 4; i++) { const a = (i + 0.5) / 4 * Math.PI * 2, l = group(g, [Math.cos(a) * 0.26, 0.38, Math.sin(a) * 0.3]); l.rotation.y = -a; l.add(mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(V(0, 0, 0), V(0.25, 0.12, 0), V(0.32, -0.38, 0)), 8, 0.025, 6), metal(0x6a5a8a, 0.3))); A.legs.push(l); }
  A.anim = (t, s) => { A.legs.forEach((l, i) => l.rotation.z = Math.sin(t * (s === 'walk' ? 22 : 3) + i * 1.6) * (s === 'walk' ? 0.35 : 0.05)); b.position.y = 0.42 + (s === 'walk' ? Math.abs(Math.sin(t * 22)) * 0.04 : 0); A.eye.material.emissiveIntensity = 3 + Math.sin(t * 6) * 1; };
  g.traverse(m => { if (m.isMesh) m.castShadow = true; });
  return { g, A, h: 0.9 };
}
/* small glowing data-sprite NPC */
export function bytekin(col = 0x6ad8ff) {
  const g = new THREE.Group(), A = {};
  const b = A.body = group(g, [0, 0.9, 0]);
  b.add(mesh(new THREE.SphereGeometry(0.32, 32, 20), new THREE.MeshPhysicalMaterial({ color: col, emissive: col, emissiveIntensity: 0.5, roughness: 0.1, transmission: 0, clearcoat: 1, transparent: true, opacity: 0.85, iridescence: 1 })));
  eyes2(b, 0.1, 0.04, 0.27, 0.07, '#ffffff', 0.3, null).forEach(e => e.material = new THREE.MeshPhysicalMaterial({ map: eyeTex('#1a2a6a'), roughness: 0.1, clearcoat: 1 }));
  for (const sx of [-1, 1]) b.add(mesh(new THREE.ConeGeometry(0.06, 0.25, 10), glow(col, 2), [sx * 0.2, 0.32, 0], 1, [0, 0, -sx * 0.4]));
  A.anim = (t) => { b.position.y = 0.9 + Math.sin(t * 2.4) * 0.12; b.rotation.y = Math.sin(t) * 0.3; };
  return { g, A, h: 1.4 };
}
