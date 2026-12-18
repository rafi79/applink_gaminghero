/* ByteBeasts graphics helpers: noise, PBR materials, metaball sculpting, procedural textures. */
import * as THREE from 'three';
import { MarchingCubes } from 'three/addons/objects/MarchingCubes.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

/* ---------- noise ---------- */
const P = new Uint8Array(512); { const p = [...Array(256).keys()]; let s = 1337; for (let i = 255; i > 0; i--) { s = (s * 16807) % 2147483647; const j = s % (i + 1);[p[i], p[j]] = [p[j], p[i]]; } for (let i = 0; i < 512; i++) P[i] = p[i & 255]; }
const fade = t => t * t * t * (t * (t * 6 - 15) + 10), lerp = (a, b, t) => a + (b - a) * t;
function grad2(h, x, y) { const v = h & 3; return ((v & 1) ? -x : x) + ((v & 2) ? -y : y); }
export function noise2(x, y) { const X = Math.floor(x) & 255, Y = Math.floor(y) & 255; x -= Math.floor(x); y -= Math.floor(y); const u = fade(x), v = fade(y), a = P[X] + Y, b = P[X + 1] + Y; return lerp(lerp(grad2(P[a], x, y), grad2(P[b], x - 1, y), u), lerp(grad2(P[a + 1], x, y - 1), grad2(P[b + 1], x - 1, y - 1), u), v); }
export function fbm(x, y, o = 4) { let s = 0, a = 0.5, f = 1; for (let i = 0; i < o; i++) { s += a * noise2(x * f, y * f); f *= 2; a *= 0.5; } return s; }
function grad3(h, x, y, z) { const v = h & 15, u = v < 8 ? x : y, w = v < 4 ? y : (v === 12 || v === 14 ? x : z); return ((v & 1) ? -u : u) + ((v & 2) ? -w : w); }
export function noise3(x, y, z) { const X = Math.floor(x) & 255, Y = Math.floor(y) & 255, Z = Math.floor(z) & 255; x -= Math.floor(x); y -= Math.floor(y); z -= Math.floor(z); const u = fade(x), v = fade(y), w = fade(z); const A = P[X] + Y, AA = P[A] + Z, AB = P[A + 1] + Z, B = P[X + 1] + Y, BA = P[B] + Z, BB = P[B + 1] + Z; return lerp(lerp(lerp(grad3(P[AA], x, y, z), grad3(P[BA], x - 1, y, z), u), lerp(grad3(P[AB], x, y - 1, z), grad3(P[BB], x - 1, y - 1, z), u), v), lerp(lerp(grad3(P[AA + 1], x, y, z - 1), grad3(P[BA + 1], x - 1, y, z - 1), u), lerp(grad3(P[AB + 1], x, y - 1, z - 1), grad3(P[BB + 1], x - 1, y - 1, z - 1), u), v), w); }

/* ---------- canvas textures ---------- */
export function canvasTex(w, h, draw, { repeat = 1, srgb = true, nearest = false } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat); if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (nearest) { t.magFilter = t.minFilter = THREE.NearestFilter; } else t.anisotropy = 4;
  t.userData.canvas = c; return t;
}
/* tileable noise height -> normal map */
export function noiseNormal(size = 256, scale = 8, strength = 2.5, oct = 4) {
  const h = new Float32Array(size * size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const u = x / size * Math.PI * 2, v = y / size * Math.PI * 2, r = scale / (Math.PI * 2);
    let s = 0, a = 0.5, f = 1; for (let o = 0; o < oct; o++) { s += a * noise3(Math.cos(u) * r * f + 10, Math.sin(u) * r * f, Math.cos(v) * r * f + Math.sin(v) * r * f * 0.7 + o * 7); f *= 2; a *= 0.5; }
    h[y * size + x] = s;
  }
  return canvasTex(size, size, (g) => {
    const img = g.createImageData(size, size);
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const i = y * size + x, l = h[y * size + (x + size - 1) % size], r = h[y * size + (x + 1) % size], d = h[((y + size - 1) % size) * size + x], u2 = h[((y + 1) % size) * size + x];
      let nx = (l - r) * strength, ny = (d - u2) * strength, nz = 1; const ln = Math.hypot(nx, ny, nz); nx /= ln; ny /= ln; nz /= ln;
      img.data[i * 4] = (nx * 0.5 + 0.5) * 255; img.data[i * 4 + 1] = (ny * 0.5 + 0.5) * 255; img.data[i * 4 + 2] = (nz * 0.5 + 0.5) * 255; img.data[i * 4 + 3] = 255;
    }
    g.putImageData(img, 0, 0);
  }, { srgb: false });
}
let FUZZ = null;
export function fuzzNormal() { return FUZZ || (FUZZ = noiseNormal(128, 22, 1.6, 3)); }

/* ---------- anime eye texture (original drawing) ---------- */
const EYE = new Map();
export function eyeTex(iris = '#2a6bff', pupil = '#0a1030') {
  const k = iris + pupil; if (EYE.has(k)) return EYE.get(k);
  const t = canvasTex(256, 256, (g, w) => {
    g.fillStyle = '#fbfdff'; g.fillRect(0, 0, w, w);
    const c = w / 2, cy = c + 6, R = 92;
    let gr = g.createRadialGradient(c, cy - 30, 8, c, cy, R); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.25, iris); gr.addColorStop(0.85, iris); gr.addColorStop(1, pupil);
    g.fillStyle = gr; g.beginPath(); g.ellipse(c, cy, R * 0.82, R, 0, 0, 7); g.fill();
    /* iris streaks */
    g.globalAlpha = 0.35; g.strokeStyle = '#ffffff'; g.lineWidth = 2;
    for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2; g.beginPath(); g.moveTo(c + Math.cos(a) * 30, cy + Math.sin(a) * 36); g.lineTo(c + Math.cos(a) * 70, cy + Math.sin(a) * 84); g.stroke(); }
    g.globalAlpha = 1;
    gr = g.createLinearGradient(0, cy - R, 0, cy + R); gr.addColorStop(0, 'rgba(0,0,0,.55)'); gr.addColorStop(0.45, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.beginPath(); g.ellipse(c, cy, R * 0.82, R, 0, 0, 7); g.fill();
    g.fillStyle = pupil; g.beginPath(); g.ellipse(c, cy + 4, 30, 40, 0, 0, 7); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.ellipse(c - 28, cy - 34, 22, 26, -0.4, 0, 7); g.fill();
    g.beginPath(); g.arc(c + 30, cy + 36, 10, 0, 7); g.fill();
    g.globalAlpha = 0.7; g.beginPath(); g.arc(c + 12, cy - 52, 6, 0, 7); g.fill(); g.globalAlpha = 1;
  }, { repeat: 1 });
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.repeat.set(4.2, 2.3); t.offset.set(0.5 - 0.25 * 4.2, 0.5 - 0.5 * 2.3); EYE.set(k, t); return t;
}

/* ---------- materials ---------- */
const MC = new Map();
export function fur(color, o = {}) {
  const k = 'f' + color + JSON.stringify(o); if (MC.has(k)) return MC.get(k);
  const m = new THREE.MeshPhysicalMaterial({ color, roughness: o.rough ?? 0.72, metalness: 0, sheen: o.sheen ?? 0.35, sheenRoughness: 0.5, sheenColor: new THREE.Color(o.sheenColor ?? 0xffffff), normalMap: fuzzNormal(), normalScale: new THREE.Vector2(0.25, 0.25), vertexColors: !!o.vc, emissive: o.emis ?? 0, emissiveIntensity: o.ei ?? 0 });
  MC.set(k, m); return m;
}
export function gloss(color, o = {}) {
  const k = 'g' + color + JSON.stringify(o); if (MC.has(k)) return MC.get(k);
  const m = new THREE.MeshPhysicalMaterial({ color, roughness: o.rough ?? 0.25, metalness: o.metal ?? 0, clearcoat: o.cc ?? 1, clearcoatRoughness: 0.08, emissive: o.emis ?? 0, emissiveIntensity: o.ei ?? 0, iridescence: o.irid ?? 0, transparent: !!o.op, opacity: o.op ?? 1, vertexColors: !!o.vc });
  MC.set(k, m); return m;
}
export function glow(color, i = 2) { const k = 'e' + color + i; if (!MC.has(k)) MC.set(k, new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: i, roughness: 0.4 })); return MC.get(k); }
export function metal(color, rough = 0.3) { const k = 'm' + color + rough; if (!MC.has(k)) MC.set(k, new THREE.MeshStandardMaterial({ color, metalness: 1, roughness: rough })); return MC.get(k); }
export function std(color, rough = 0.8, o = {}) { const k = 's' + color + rough + JSON.stringify(o); if (!MC.has(k)) MC.set(k, new THREE.MeshStandardMaterial(Object.assign({ color, roughness: rough }, o))); return MC.get(k); }

/* ---------- metaball sculpting ---------- */
const SC = new Map();
let MCU = null;
/* balls: [x,y,z,r,colorHex]; returns smooth BufferGeometry with vertex colors in model units */
export function sculpt(key, balls, res = 48) {
  if (SC.has(key)) return SC.get(key);
  let mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9];
  for (const b of balls) for (let k = 0; k < 3; k++) { mn[k] = Math.min(mn[k], b[k] - b[3] * 1.6); mx[k] = Math.max(mx[k], b[k] + b[3] * 1.6); }
  const ctr = mn.map((v, k) => (v + mx[k]) / 2), S = Math.max(mx[0] - mn[0], mx[1] - mn[1], mx[2] - mn[2]) / 2 * 1.08;
  if (!MCU || MCU.resolution !== res) MCU = new MarchingCubes(res, new THREE.MeshBasicMaterial(), false, true, 90000);
  const m = MCU; m.reset();
  const col = new THREE.Color();
  for (const b of balls) {
    const r = b[3] / (2 * S); col.set(b[4] ?? 0xffffff); col.convertSRGBToLinear();
    m.addBall((b[0] - ctr[0]) / (2 * S) + 0.5, (b[1] - ctr[1]) / (2 * S) + 0.5, (b[2] - ctr[2]) / (2 * S) + 0.5, (80 + 12) * r * r, 12, col.clone());
  }
  m.update();
  const n = m.count, src = m.geometry.attributes;
  const pos = new Float32Array(n * 3), colr = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) { pos[i * 3 + k] = src.position.array[i * 3 + k] * S + ctr[k]; colr[i * 3 + k] = src.color.array[i * 3 + k]; } }
  let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(colr, 3));
  g = mergeVertices(g, 1e-4); g.computeVertexNormals(); g.computeBoundingSphere();
  { const pp = g.attributes.position, uv = new Float32Array(pp.count * 2), c = g.boundingSphere.center; for (let i = 0; i < pp.count; i++) { const x = pp.getX(i) - c.x, y = pp.getY(i) - c.y, z = pp.getZ(i) - c.z, r = Math.hypot(x, y, z) || 1; uv[i * 2] = (Math.atan2(z, x) / (Math.PI * 2) + 0.5) * 3; uv[i * 2 + 1] = (Math.acos(Math.max(-1, Math.min(1, y / r))) / Math.PI) * 2; } g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); }
  SC.set(key, g); return g;
}
/* chain of balls between two points with radius ramp */
export function chain(a, b, r0, r1, n, color) { const out = []; for (let i = 0; i <= n; i++) { const t = i / n; out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t, r0 + (r1 - r0) * t, color]); } return out; }
/* curved chain through control points (quadratic) */
export function curve(pts, r0, r1, n, color) { const out = []; const [a, c, b] = pts; for (let i = 0; i <= n; i++) { const t = i / n, u = 1 - t; out.push([u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1], u * u * a[2] + 2 * u * t * c[2] + t * t * b[2], r0 + (r1 - r0) * t, color]); } return out; }
export function mirror(balls) { const o = []; for (const b of balls) { o.push(b); if (Math.abs(b[0]) > 1e-4) o.push([-b[0], b[1], b[2], b[3], b[4]]); } return o; }
export function mesh(geo, mat, p = [0, 0, 0], s = 1, r = [0, 0, 0]) { const m = new THREE.Mesh(geo, mat); m.position.set(...p); if (Array.isArray(s)) m.scale.set(...s); else m.scale.setScalar(s); m.rotation.set(...r); m.castShadow = true; m.receiveShadow = true; return m; }

/* find a point on a sculpted surface (local space) by casting a ray */
const RC = new THREE.Raycaster();
export function surf(geo, origin, dir) { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })); m.updateMatrixWorld(true); RC.set(origin, dir.clone().normalize()); const h = RC.intersectObject(m, false)[0]; return h ? { p: h.point, n: h.face.normal.clone() } : null; }
