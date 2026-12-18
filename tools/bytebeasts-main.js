/* ByteBeasts: Cyber Island Adventure — an original creature adventure for GamingHero (Team MARS). */
import * as THREE from 'three';
import { makeBeast, warden, vex, bytekin } from './bytebeasts-models.js';
import { initAdventure } from './bytebeasts-adventure.js';
const ICO = new THREE.IcosahedronGeometry(1, 1);
import { TRACKS, BEASTS, GLITCHES, BOSS } from './bytebeasts-data.js';
import { buildWorld, hAt, zoneAt, zoneCenter, ZA, ISL, coast } from './bytebeasts-world.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const $ = id => document.getElementById(id);
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const LOW = /Mobi|Android/i.test(navigator.userAgent) || (navigator.hardwareConcurrency || 8) <= 4;
const Q = window.QUIZ || {};
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0;[a[i], a[j]] = [a[j], a[i]]; } return a; };
const post = d => { try { parent.postMessage(Object.assign({ src: 'cq' }, d), '*'); } catch (e) { } };
const BX = Object.fromEntries(BEASTS.map(b => [b.id, b]));
const GX = Object.fromEntries(GLITCHES.map(b => [b.id, b]));
const trOf = ch => ch.slice(0, 2);
const hex = c => '#' + c.toString(16).padStart(6, '0');

/* ---------------- SAVE ---------------- */
const SKEY = 'bytebeasts_v1';
let S = null;
function fresh() { return { started: false, team: [], beasts: {}, seen: {}, cleansed: {}, boss: false, answered: {}, correct: {}, xp: 0, active: null }; }
function load() { try { S = Object.assign(fresh(), JSON.parse(localStorage.getItem(SKEY) || 'null') || {}); } catch (e) { S = fresh(); } }
function save() { try { localStorage.setItem(SKEY, JSON.stringify(S)); } catch (e) { } }
load();
function bstat(id) { return S.beasts[id]; }
function maxHp(id) { return bstat(id).stage ? 140 : 100; }

/* ---------------- AUDIO (original synth) ---------------- */
const AU = { ctx: null, master: null, on: true, mode: null, timer: null, step: 0 };
function audio() {
  if (AU.ctx) return AU.ctx;
  try { AU.ctx = new (window.AudioContext || window.webkitAudioContext)(); AU.master = AU.ctx.createGain(); AU.master.gain.value = 0.5; AU.master.connect(AU.ctx.destination); } catch (e) { }
  return AU.ctx;
}
function tone(f, t0, d, type = 'triangle', v = 0.15, slide = 0) {
  const c = AU.ctx; if (!c || !AU.on) return;
  const o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t0);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f * slide), t0 + d);
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(v, t0 + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
  o.connect(g); g.connect(AU.master); o.start(t0); o.stop(t0 + d + 0.05);
}
function sfx(n) {
  const c = audio(); if (!c) return; const t = c.currentTime;
  const S2 = {
    ok: () => [659, 880, 1319].forEach((f, i) => tone(f, t + i * 0.07, 0.25, 'triangle', 0.16)),
    no: () => { tone(220, t, 0.25, 'square', 0.08, 0.6); tone(165, t + 0.12, 0.3, 'square', 0.07, 0.6); },
    hit: () => { tone(140, t, 0.18, 'sawtooth', 0.12, 0.3); tone(900, t, 0.08, 'square', 0.05, 0.3); },
    bond: () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, t + i * 0.11, 0.5, 'triangle', 0.14)),
    evo: () => { for (let i = 0; i < 14; i++) tone(300 + i * 70, t + i * 0.08, 0.2, 'sine', 0.1); tone(1568, t + 1.2, 0.9, 'triangle', 0.16); },
    tap: () => tone(1200, t, 0.05, 'sine', 0.06),
    enc: () => { tone(392, t, 0.12, 'square', 0.07); tone(523, t + 0.1, 0.12, 'square', 0.07); tone(784, t + 0.2, 0.25, 'square', 0.07); }
  };
  (S2[n] || S2.tap)();
}
/* small original loop: pentatonic arps over a soft bass */
const SC = [0, 2, 4, 7, 9];
function music(mode) {
  if (AU.mode === mode) return; AU.mode = mode; clearInterval(AU.timer); if (!mode || !audio()) return;
  const bpm = mode === 'battle' ? 150 : mode === 'boss' ? 160 : 104, stepT = 60 / bpm / 2;
  const root = mode === 'world' ? 57 : 52, prog = mode === 'world' ? [0, 5, 7, 3] : [0, 0, 3, 5];
  AU.step = 0; let next = AU.ctx.currentTime + 0.1;
  const f = m => 440 * Math.pow(2, (m - 69) / 12);
  AU.timer = setInterval(() => {
    while (next < AU.ctx.currentTime + 0.25) {
      const s = AU.step++, bar = (s >> 4) % 4, r = root + prog[bar];
      if (s % 4 === 0) tone(f(r - 12), next, stepT * 3.5, 'triangle', mode === 'world' ? 0.09 : 0.12);
      if (mode !== 'world' && s % 2 === 1) tone(f(r - 24), next, stepT * 0.9, 'square', 0.035);
      const pat = mode === 'world' ? [0, 2, 4, 2, 3, 4, 1, 2] : [0, 4, 2, 4, 1, 4, 3, 4];
      if (mode !== 'world' || s % 2 === 0) { const d = pat[s % 8], o = Math.floor(d / 5); tone(f(r + 12 + SC[d % 5] + o * 12), next, stepT * 1.6, mode === 'world' ? 'sine' : 'triangle', mode === 'world' ? 0.05 : 0.045); }
      if (mode !== 'world' && s % 8 === 4) { const c2 = AU.ctx, n = c2.createBufferSource(), b = c2.createBuffer(1, 2205, 22050), d2 = b.getChannelData(0); for (let i = 0; i < d2.length; i++) d2[i] = (Math.random() * 2 - 1) * (1 - i / d2.length); n.buffer = b; const g = c2.createGain(); g.gain.value = 0.08; n.connect(g); g.connect(AU.master); n.start(next); }
      next += stepT;
    }
  }, 60);
}

/* ---------------- THREE SETUP ---------------- */
const host = $('view');
const R = new THREE.WebGLRenderer({ antialias: !LOW, powerPreference: 'high-performance' });
R.setPixelRatio(Math.min(devicePixelRatio || 1, LOW ? 1.25 : 1.75));
R.outputColorSpace = THREE.SRGBColorSpace;
R.shadowMap.type = THREE.PCFSoftShadowMap;
host.appendChild(R.domElement);
const scene = new THREE.Scene();
const cam = new THREE.PerspectiveCamera(50, 1, 0.1, 6000);
R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 0.82; R.shadowMap.enabled = true;
const W = buildWorld(scene, R, { low: LOW, shadows: true });
const { anims, COL, PROPS, fx: glitchFx } = W; const sun = glitchFx.sun;
const recolorGround = () => W.recolor(S.cleansed);
recolorGround();
function rndIn(tr, rmin = 16, rmax = 56, spread = 0.62) { for (let k = 0; k < 60; k++) { const a = ZA[tr] + (Math.random() * 2 - 1) * spread, r = rmin + Math.random() * (rmax - rmin), x = Math.cos(a) * r, z = Math.sin(a) * r; if (hAt(x, z) > 0.3 && !COL.some(c => Math.hypot(c.x - x, c.z - z) < c.r + 2)) return [x, z]; } return [Math.cos(ZA[tr]) * 30, Math.sin(ZA[tr]) * 30]; }
function clearArena(c, camP) { if (ADV && ADV.inCave()) { ADV.hideWalls(c, true); return; } W.hideNear(c, camP, distSeg); PROPS.forEach(g => { const d = Math.hypot(g.position.x - c.x, g.position.z - c.z); const dc = distSeg(g.position, c, camP); g.visible = !(d < 9 || dc < 4); }); }
function distSeg(p, a, b) { const abx = b.x - a.x, abz = b.z - a.z, l = abx * abx + abz * abz || 1; let t = ((p.x - a.x) * abx + (p.z - a.z) * abz) / l; t = Math.max(0, Math.min(1, t)); return Math.hypot(p.x - (a.x + abx * t), p.z - (a.z + abz * t)); }
anims.push(t => { glitchFx.core.rotation.y = t * 0.7; glitchFx.core.position.y = 9 + Math.sin(t * 2) * 0.3; glitchFx.keys.forEach((k, i) => { k.visible = !!S.cleansed[Object.keys(ZA)[i]]; k.rotation.y = t * 2; }); const won = S.boss; glitchFx.core.material.color.set(won ? 0xffe066 : 0xff2a9a); glitchFx.core.material.emissive.set(won ? 0xffc000 : 0xff2a9a); glitchFx.coreLight.color.set(won ? 0xffd060 : 0xff3aa8); for (const tr in ZA) { const f = glitchFx['fog' + tr]; f.visible = !S.cleansed[tr]; f.material.opacity = 0.55 + Math.sin(t * 2.5) * 0.25; f.rotation.y = Math.sin(t * 0.15) * 0.02; } });
/* post-processing */
const composer = new EffectComposer(R, new THREE.WebGLRenderTarget(1, 1, { samples: LOW ? 0 : 4, type: THREE.HalfFloatType }));
const rpass = new RenderPass(scene, cam); composer.addPass(rpass);
const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), LOW ? 0.28 : 0.34, 0.4, 1.15); composer.addPass(bloom);
composer.addPass(new OutputPass());
function resize() { const w = host.clientWidth, h = host.clientHeight; R.setSize(w, h); composer.setSize(w, h); bloom.resolution.set(w / 2, h / 2); cam.aspect = w / h; cam.fov = w / h < 0.8 ? 62 : 50; cam.updateProjectionMatrix(); }
addEventListener('resize', resize);
/* ---------------- ACTORS ---------------- */
function addRing(g, color) { const r = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.15, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.6 })); r.position.y = 0.05; g.add(r); return r; }
const player = { o: warden(), pos: new THREE.Vector3(0, 0, 6), yaw: Math.PI, state: 'idle' };
scene.add(player.o.g);
let follower = null;
function setFollower() {
  if (follower) scene.remove(follower.g);
  follower = null; const id = S.active; if (!id || !bstat(id)) return;
  const b = BX[id]; follower = makeBeast(id, bstat(id).stage, b.pal); follower.id = id; follower.pos = player.pos.clone().add(new THREE.Vector3(1.5, 0, 1.5)); follower.g.scale.multiplyScalar(0.8); scene.add(follower.g);
}
const wilds = [];
function spawnWorld() {
  wilds.forEach(w => scene.remove(w.o.g)); wilds.length = 0;
  for (const b of BEASTS) {
    if (bstat(b.id)) continue;
    const [x, z] = rndIn(b.tr, 20, 52, 0.5); const o = makeBeast(b.id, 0, b.pal);
    const w = { kind: 'wild', id: b.id, o, pos: new THREE.Vector3(x, 0, z), home: new THREE.Vector3(x, 0, z), tgt: null, wait: 0, cool: 0 };
    w.mark = makeMark('!', TRACKS[b.tr].c); o.g.add(w.mark); w.mark.position.y = o.h + 0.6;
    scene.add(o.g); wilds.push(w);
  }
  for (const gl of GLITCHES) {
    if (S.cleansed[gl.tr]) continue;
    const c = zoneCenter(gl.tr, 50); const o = makeBeast(gl.id); o.g.scale.multiplyScalar(1.15);
    const w = { kind: 'glitch', id: gl.id, o, pos: c.clone(), home: c.clone(), tgt: null, wait: 0, cool: 0 };
    addRing(o.g, 0xff2a9a); w.mark = makeMark('☠', '#ff2a9a'); o.g.add(w.mark); w.mark.position.y = o.h + 0.9;
    scene.add(o.g); wilds.push(w);
  }
  if (!S.boss && Object.keys(S.cleansed).length >= 4) {
    const o = makeBeast('nulltyrant'); const w = { kind: 'boss', id: 'nulltyrant', o, pos: new THREE.Vector3(0, 0, -6), home: new THREE.Vector3(0, 0, -6), cool: 0, wait: 1e9 };
    addRing(o.g, 0xff2a9a); scene.add(o.g); wilds.push(w);
  }
}
function makeMark(txt, col) {
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
  x.fillStyle = col; x.beginPath(); x.arc(32, 32, 28, 0, 7); x.fill(); x.lineWidth = 5; x.strokeStyle = '#12121e'; x.stroke();
  x.fillStyle = '#fff'; x.font = 'bold 34px system-ui'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, 32, 34);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false })); s.scale.setScalar(0.7); s.renderOrder = 9; return s;
}

/* ---------------- PORTRAITS (rendered once from the 3D models) ---------------- */
const PORT = {};
function portraits() {
  const N = +(new URLSearchParams(location.search).get('pn')) || 176, PR = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  PR.setSize(N, N); PR.setPixelRatio(1); PR.toneMapping = THREE.ACESFilmicToneMapping; PR.toneMappingExposure = 1.0; PR.outputColorSpace = THREE.SRGBColorSpace; PR.setClearColor(0x000000, 0);
  const sc = new THREE.Scene(); const pm = new THREE.PMREMGenerator(PR); sc.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; sc.environmentIntensity = 0.7;
  const dl = new THREE.DirectionalLight(0xfff2e0, 2.6); dl.position.set(2, 4, 5); sc.add(dl); const rim = new THREE.DirectionalLight(0x9fd0ff, 2); rim.position.set(-3, 2, -4); sc.add(rim);
  const pc = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
  const one = (key, o) => {
    sc.add(o.g); o.g.rotation.y = -0.5; if (o.A.anim) o.A.anim(0.5, 'idle', 0); o.g.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(o.g), ctr = box.getCenter(new THREE.Vector3()), sz = box.getSize(new THREE.Vector3());
    const d = Math.max(sz.x, sz.y, sz.z) * 1.85; pc.position.set(ctr.x + d * 0.18, ctr.y + d * 0.12, ctr.z + d); pc.lookAt(ctr);
    PR.render(sc, pc); PORT[key] = PR.domElement.toDataURL(); sc.remove(o.g);
  };
  for (const b of BEASTS) { one(b.id, makeBeast(b.id, 0)); one(b.id + '+', makeBeast(b.id, 1)); }
  for (const g of GLITCHES) one(g.id, makeBeast(g.id)); one('nulltyrant', makeBeast('nulltyrant')); one('warden', warden()); one('vex', vex()); one('bytekin', bytekin());
  pm.dispose(); PR.dispose(); PR.forceContextLoss();
}
const portOf = id => id === 'nulltyrant' || GX[id] ? PORT[id] : PORT[id + (bstat(id) && bstat(id).stage ? '+' : '')];
const nameOf = id => BX[id] ? (bstat(id) && bstat(id).stage ? BX[id].evo : BX[id].n) : (GX[id] || BOSS).n;

/* ---------------- INPUT ---------------- */
const key = {}; addEventListener('keydown', e => { key[e.key.toLowerCase()] = true; if (e.key === 'j' && mode === 'world') openJournal(); }); addEventListener('keyup', e => key[e.key.toLowerCase()] = false);
const stick = { x: 0, y: 0, id: null, ox: 0, oy: 0 };
const joy = $('joy'), knob = $('knob');
host.addEventListener('pointerdown', e => { if (mode !== 'world') return; stick.id = e.pointerId; stick.ox = e.clientX; stick.oy = e.clientY; joy.style.left = e.clientX + 'px'; joy.style.top = e.clientY + 'px'; joy.classList.add('on'); });
addEventListener('pointermove', e => { if (e.pointerId !== stick.id) return; let dx = e.clientX - stick.ox, dy = e.clientY - stick.oy; const l = Math.hypot(dx, dy), m = 50; if (l > m) { dx *= m / l; dy *= m / l; } stick.x = dx / m; stick.y = dy / m; knob.style.transform = `translate(${dx}px,${dy}px)`; });
const endStick = e => { if (e.pointerId !== stick.id) return; stick.id = null; stick.x = stick.y = 0; knob.style.transform = ''; joy.classList.remove('on'); };
addEventListener('pointerup', endStick); addEventListener('pointercancel', endStick);

/* ---------------- UI HELPERS ---------------- */
let mode = 'title';
function show(id, on = true) { $(id).classList.toggle('on', on); }
function hud() {
  const z = ADV && ADV.inCave() ? null : zoneAt(player.pos.x, player.pos.z);
  if (ADV && ADV.inCave()) { const tr = ADV.state.cave.tr; $('zone').innerHTML = `<i style="background:${TRACKS[tr].c}"></i>🕳️ ${TRACKS[tr].zone.toUpperCase()} CAVE`; }
  else   $('zone').innerHTML = z ? `<i style="background:${TRACKS[z].c}"></i>${TRACKS[z].ic} ${TRACKS[z].zone.toUpperCase()}${S.cleansed[z] ? ' · ✔ SAFE' : ' · ⚠ GLITCHED'}` : '🏝️ CORE PLAZA';
  $('keys').innerHTML = Object.keys(TRACKS).map(t => `<span class="${S.cleansed[t] ? 'got' : ''}" style="--c:${TRACKS[t].c}" title="${TRACKS[t].zone}">${TRACKS[t].ic}</span>`).join('');
  $('team').innerHTML = S.team.map(id => { const b = bstat(id); return `<button class="tm${id === S.active ? ' act' : ''}" data-id="${id}" style="--c:${TRACKS[BX[id].tr].c}"><img src="${portOf(id)}" alt=""><i style="width:${Math.max(0, b.hp / maxHp(id) * 100)}%"></i></button>`; }).join('');
  $('team').querySelectorAll('.tm').forEach(b => b.onclick = () => { S.active = b.dataset.id; save(); setFollower(); hud(); sfx('tap'); });
  const tot = Object.keys(S.answered).length, mast = Math.round((Object.keys(S.beasts).length / 8 * 0.5 + Object.keys(S.cleansed).length / 4 * 0.35 + (S.boss ? 0.15 : 0)) * 100);
  $('mast').textContent = mast + '%';
}
function say(lines, done) {
  let i = 0; mode = 'talk'; show('talk');
  const next = () => { if (i >= lines.length) { show('talk', false); mode = 'world'; done && done(); return; } const [who, txt] = lines[i++]; $('tkN').textContent = who; $('tkT').innerHTML = txt; $('tkP').src = who === 'ARIA' ? '../assets/aria-face.webp' : (portOf(who.toLowerCase()) || PORT.warden); sfx('tap'); };
  $('talk').onclick = next; next();
}
function toast(html, ms = 2600) { const t = $('toast'); t.innerHTML = html; t.classList.remove('on'); void t.offsetWidth; t.classList.add('on'); clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove('on'), ms); }

/* ---------------- QUESTIONS ---------------- */
function pickQ(chs, used) {
  const pool = [];
  for (const ch of chs) (Q[ch] || []).forEach((q, i) => { const k = ch + ':' + i; if (!used.has(k)) pool.push({ ch, i, k, q }); });
  if (!pool.length) { used.clear(); return pickQ(chs, used); }
  /* prefer questions the player got wrong before, then unseen ones (spaced practice) */
  pool.sort((a, b) => ((S.answered[a.k] === 0 ? -2 : S.answered[a.k] == null ? -1 : 0) - (S.answered[b.k] === 0 ? -2 : S.answered[b.k] == null ? -1 : 0)) || Math.random() - 0.5);
  const p = pool[0]; used.add(p.k); return p;
}
const MOVES = { t1: ['Shield Up', 'Lock Down', 'Scan Pulse'], t2: ['Pattern Beam', 'Data Wave', 'Train Strike'], t3: ['Prompt Spark', 'Dream Burst', 'Token Storm'], t4: ['Guard Rail', 'Vault Seal', 'Trust Check'] };

/* ---------------- BATTLE ---------------- */
let BT = null;
const tmpV = new THREE.Vector3();
function startBattle(w) {
  const alive = S.team.filter(id => bstat(id).hp > 0);
  if (!alive.length) { healAll(); return say([['ARIA', 'Your team is tired! Rest at the Core Plaza first. 💤 (I healed everyone.)']]); }
  if (!alive.includes(S.active)) S.active = alive[0];
  const info = w.kind === 'wild' ? BX[w.id] : (w.kind === 'glitch' || w.kind === 'cave') ? GX[w.id] : BOSS;
  const chs = w.kind === 'boss' ? Object.keys(Q).filter(k => /^t\dc\d$/.test(k)) : (w.chs || info.ch);
  const hp = w.kind === 'wild' ? 70 : w.kind === 'cave' ? 90 : info.hp;
  S.seen[w.id] = 1; save();
  BT = { w, info, chs, hp, max: hp, used: new Set(), turn: 0, busy: false, streak: 0, right: 0, asked: 0 };
  mode = 'battle'; sfx('enc'); music(w.kind === 'boss' ? 'boss' : 'battle');
  /* stage the arena where we stand */
  const ang = Math.atan2(w.pos.x - player.pos.x, w.pos.z - player.pos.z);
  BT.center = player.pos.clone().lerp(w.pos, 0.5);
  BT.dir = new THREE.Vector3(Math.sin(ang), 0, Math.cos(ang));
  w.pos.copy(BT.center).addScaledVector(BT.dir, w.kind === 'boss' ? 5 : 3.2);
  setFollower(); follower.pos.copy(BT.center).addScaledVector(BT.dir, -2.6);
  player.pos.copy(BT.center).addScaledVector(BT.dir, -5).add(new THREE.Vector3(BT.dir.z, 0, -BT.dir.x).multiplyScalar(1.6));
  clearArena(BT.center, battleCam()); document.body.classList.add('inb');
  show('battle'); $('bFlash').classList.remove('go'); void $('bFlash').offsetWidth; $('bFlash').classList.add('go');
  $('enemyP').src = portOf(w.id); $('enemyN').textContent = info.n.toUpperCase();
  $('enemyT').textContent = w.kind === 'boss' ? 'ALL 4 WORLDS' : (w.kind === 'glitch' ? 'GLITCH GUARDIAN · ' : w.kind === 'cave' ? 'CAVE GUARDIAN · ' : 'WILD BEAST · ') + (w.kind === 'boss' ? '' : TRACKS[info.tr].name);
  $('enemyT').style.color = w.kind === 'boss' ? '#ff6ad0' : TRACKS[info.tr].c;
  bars(); intro();
}
function intro() {
  const w = BT.w, i = BT.info;
  const txt = w.kind === 'wild' ? `A wild <b>${i.n}</b> appears! It knows about <b>${esc(i.concept)}</b>. Answer its questions to earn its trust.`
    : w.kind === 'cave' ? `<b>${i.n}</b> guards the Memory Shard deep in this cave! ${esc(i.desc)} Answer its questions to win.`
    : w.kind === 'glitch' ? `<b>${i.n}</b> blocks the way! ${esc(i.desc)} Beat it to cleanse <b>${TRACKS[i.tr].zone}</b>.`
      : `<b>NULL TYRANT</b> awakens! Its questions come from <b>all four worlds</b>. Switch to the beast that matches each question for a <b>SYNC ×2</b> hit!`;
  card(`<div class="bmsg">${txt}</div><button class="bgo" id="bGo">⚔️ BATTLE!</button>`);
  $('bGo').onclick = () => { sfx('tap'); askQ(); };
}
function bars() {
  const id = S.active, b = bstat(id);
  $('allyP').src = portOf(id); $('allyN').textContent = nameOf(id).toUpperCase();
  $('allyT').textContent = TRACKS[BX[id].tr].name; $('allyT').style.color = TRACKS[BX[id].tr].c;
  $('allyB').style.width = Math.max(0, b.hp / maxHp(id) * 100) + '%'; $('allyH').textContent = Math.max(0, b.hp) + '/' + maxHp(id);
  $('enemyB').style.width = Math.max(0, BT.hp / BT.max * 100) + '%'; $('enemyH').textContent = Math.max(0, BT.hp) + '/' + BT.max;
  $('swap').innerHTML = S.team.map(t => `<button data-id="${t}" class="${t === S.active ? 'act' : ''}${bstat(t).hp <= 0 ? ' ko' : ''}" style="--c:${TRACKS[BX[t].tr].c}"><img src="${portOf(t)}" alt=""><span>${TRACKS[BX[t].tr].short}</span></button>`).join('');
  $('swap').querySelectorAll('button').forEach(x => x.onclick = () => { if (BT.busy || bstat(x.dataset.id).hp <= 0 || x.dataset.id === S.active) return; S.active = x.dataset.id; sfx('tap'); setFollower(); follower.pos.copy(BT.center).addScaledVector(BT.dir, -2.6); bars(); if (BT.cur) syncTag(); });
}
function battleCam() { if (ADV && ADV.inCave()) return BT.center.clone().addScaledVector(BT.dir, -7.5).add(new THREE.Vector3(BT.dir.z * 2.5, 9.5, -BT.dir.x * 2.5)); const side = new THREE.Vector3(BT.dir.z, 0, -BT.dir.x), big = BT.w.kind === 'boss' ? 1.6 : 1, por = innerWidth / innerHeight < 0.8; return BT.center.clone().addScaledVector(side, -(por ? 14 : 9) * big).addScaledVector(BT.dir, -0.3).add(new THREE.Vector3(0, (por ? 4 : 3.6) * big, 0)); }
function card(html) { $('bCard').innerHTML = html; }
function syncTag() {
  const tr = trOf(BT.cur.ch), m = BX[S.active].tr === tr;
  const el = $('bSync'); if (!el) return;
  el.innerHTML = m ? `⚡ SYNC ×2 — ${nameOf(S.active)} knows ${TRACKS[tr].short}!` : `Tip: a <b style="color:${TRACKS[tr].c}">${TRACKS[tr].short}</b> beast would hit ×2`;
  el.className = 'bsync' + (m ? ' on' : '');
}
function askQ() {
  const p = BT.cur = pickQ(BT.chs, BT.used), q = p.q, tr = trOf(p.ch), mv = MOVES[BX[S.active].tr];
  const opts = shuffle(q[1].map((t, k) => ({ t, ok: k === 0 })));
  card(`<div class="qtop"><span class="qtr" style="--c:${TRACKS[tr].c}">${TRACKS[tr].ic} ${TRACKS[tr].name}</span><span class="qn">Q${++BT.asked}</span></div>
   <div class="qq">${esc(q[0])}</div><div class="qo">${opts.map((o, k) => `<button data-k="${k}"><em>${esc(mv[k % 3])}</em>${esc(o.t)}</button>`).join('')}</div><div class="bsync" id="bSync"></div>`);
  syncTag();
  $('bCard').querySelectorAll('.qo button').forEach(b => b.onclick = () => answer(opts[+b.dataset.k].ok, b));
}
function answer(ok, btn) {
  if (BT.busy) return; BT.busy = true;
  const p = BT.cur, tr = trOf(p.ch), sync = BX[S.active].tr === tr;
  $('bCard').querySelectorAll('.qo button').forEach((b, k) => { b.disabled = true; });
  btn.classList.add(ok ? 'ok' : 'no');
  if (!ok) $('bCard').querySelectorAll('.qo button').forEach(b => { if (b.textContent.endsWith(p.q[1][0])) b.classList.add('ok'); });
  S.answered[p.k] = ok ? 1 : 0;
  const me = bstat(S.active);
  if (ok) {
    BT.right++; BT.streak++; S.xp += 10; me.correct = (me.correct || 0) + 1;
    const dmg = Math.round((24 + (me.stage ? 10 : 0)) * (sync ? 2 : 1) * (BT.streak >= 3 ? 1.25 : 1));
    BT.hp -= dmg; sfx('ok'); lunge(follower, BT.w.o, () => { sfx('hit'); hitFx(BT.w.o.g, sync ? 0xffd23a : 0xffffff); }); float(BT.w.o, `-${dmg}${sync ? ' SYNC!' : ''}`, sync ? '#ffd23a' : '#fff');
  } else {
    BT.streak = 0; const dmg = BT.w.kind === 'boss' ? 30 : BT.w.kind === 'glitch' ? 26 : 20;
    me.hp -= dmg; sfx('no'); lunge(BT.w.o, follower, () => { sfx('hit'); hitFx(follower.g, 0xff2a9a); }); float(follower, `-${dmg}`, '#ff6a8a');
  }
  save(); bars();
  setTimeout(() => {
    $('bCard').insertAdjacentHTML('beforeend', `<div class="why ${ok ? 'g' : 'b'}">${ok ? '✅ Correct!' : '💡 Now you know:'} ${esc(p.q[2])}</div><button class="bgo" id="bNx">${BT.hp <= 0 ? '✨ FINISH' : me.hp <= 0 ? '😵 NEXT' : 'NEXT ▶'}</button>`);
    $('bNx').onclick = () => { sfx('tap'); BT.busy = false; afterTurn(); };
  }, 650);
}
function afterTurn() {
  if (BT.hp <= 0) return win();
  if (bstat(S.active).hp <= 0) {
    const alive = S.team.filter(id => bstat(id).hp > 0);
    if (!alive.length) return lose();
    toast(`😵 ${nameOf(S.active)} needs a rest! ${nameOf(alive[0])}, go!`); S.active = alive[0]; setFollower(); follower.pos.copy(BT.center).addScaledVector(BT.dir, -2.6); bars();
  }
  askQ();
}
function win() {
  const w = BT.w; S.xp += 30;
  if (w.kind === 'wild') {
    /* bond moment: one last question from the beast's own topic */
    const b = BX[w.id], p = pickQ(b.ch, BT.used), opts = shuffle(p.q[1].map((t, k) => ({ t, ok: k === 0 })));
    card(`<div class="bond"><img src="${PORT[w.id]}" alt=""><div><div class="bk">💞 BOND MOMENT</div><div class="bm">${b.n} looks at you… Prove you understand <b>${esc(b.concept)}</b>!</div></div></div>
     <div class="qq">${esc(p.q[0])}</div><div class="qo">${opts.map((o, k) => `<button data-k="${k}">${esc(o.t)}</button>`).join('')}</div>`);
    $('bCard').querySelectorAll('.qo button').forEach(x => x.onclick = () => {
      $('bCard').querySelectorAll('.qo button').forEach(y => y.disabled = true);
      const ok = opts[+x.dataset.k].ok; x.classList.add(ok ? 'ok' : 'no'); S.answered[p.k] = ok ? 1 : 0;
      if (ok) {
        sfx('bond'); S.beasts[w.id] = { hp: 100, stage: 0, correct: 0 }; S.team.push(w.id); save();
        setTimeout(() => lessonCard(w.id, true, () => endBattle(true)), 700);
      } else {
        sfx('no'); $('bCard').insertAdjacentHTML('beforeend', `<div class="why b">💡 ${esc(p.q[2])}</div><div class="bmsg">${b.n} runs off… but it will remember you. Find it again!</div><button class="bgo" id="bNx">OK</button>`);
        $('bNx').onclick = () => endBattle(false);
      }
    });
  } else if (w.kind === 'cave') {
    sfx('bond'); healAll();
    card(`<div class="clean" style="--c:${TRACKS[BT.info.tr].c}"><div class="ck">⚔️ GUARDIAN DEFEATED</div><div class="cn">THE SHARD IS FREE!</div><p>Walk to the glowing <b>💎 Memory Shard</b> to learn Vex's secret.</p><p class="cs">You answered ${BT.right} of ${BT.asked} right.</p></div><button class="bgo" id="bNx">CONTINUE</button>`);
    $('bNx').onclick = () => endBattle(true);
  } else if (w.kind === 'glitch') {
    S.cleansed[BT.info.tr] = 1; save(); recolorGround(); sfx('bond');
    const t = TRACKS[BT.info.tr];
    card(`<div class="clean" style="--c:${t.c}"><div class="ck">✨ ZONE CLEANSED</div><div class="cn">${t.zone.toUpperCase()}</div><p>You earned the <b>${t.ic} ${t.short} Core Key</b> (${Object.keys(S.cleansed).length}/4). Your team is fully healed!</p><p class="cs">You answered ${BT.right} of ${BT.asked} right.</p></div><button class="bgo" id="bNx">CONTINUE</button>`);
    healAll(); $('bNx').onclick = () => endBattle(true);
  } else {
    S.boss = true; save(); sfx('evo');
    card(`<div class="clean" style="--c:#ffd23a"><div class="ck">🏆 ISLAND SAVED</div><div class="cn">YOU ARE A BEAST WARDEN</div><p>You used Cybersecurity, Machine Learning, Generative AI and AI Security <b>together</b> to beat the Null Tyrant. That is how real experts work!</p><p class="cs">Score: ${BT.right}/${BT.asked} correct.</p></div><button class="bgo" id="bNx">CELEBRATE 🎉</button>`);
    post({ type: 'complete', chapter: 'xbb', title: 'ByteBeasts' }); post({ type: 'win', stage: 'ISLAND SAVED', title: 'ByteBeasts', xp: 300 });
    $('bNx').onclick = () => endBattle(true);
  }
}
function lose() {
  sfx('no'); healAll();
  card(`<div class="bmsg">😵 Your team needs a rest. Don't worry: every wrong answer showed you the right one.<br><br>💡 <b>Tip:</b> read the "Now you know" notes, then try again. Use a beast whose world matches the question for ×2!</div><button class="bgo" id="bNx">BACK TO PLAZA</button>`);
  $('bNx').onclick = () => { endBattle(false); player.pos.set(0, 0, 6); };
}
function healAll() { S.team.forEach(id => bstat(id).hp = maxHp(id)); save(); }
function endBattle(won) {
  show('battle', false); mode = 'world'; music('world'); PROPS.forEach(g => g.visible = true); W.restore(); if (ADV) ADV.hideWalls(null, false); document.body.classList.remove('inb');
  const w = BT.w; w.cool = 6;
  if (won && w.kind !== 'cave') { w.o.g.parent && w.o.g.parent.remove(w.o.g); const wi = wilds.indexOf(w); if (wi >= 0) wilds.splice(wi, 1); }
  if (ADV) ADV.onBattleEnd(w, won);
  else if (w.home) { w.pos.copy(w.home); }
  BT = null; setFollower(); hud();
  /* evolution check */
  const ev = S.team.find(id => !bstat(id).stage && (bstat(id).correct || 0) >= 4);
  if (ev) return evolve(ev);
  if (won && Object.keys(S.cleansed).length >= 4 && !S.boss && !wilds.some(x => x.kind === 'boss')) {
    spawnWorld(); say([['ARIA', 'All four Core Keys! 🔑🔑🔑🔑 The <b>Null Tyrant</b> has woken up at the Core Plaza.'], ['ARIA', 'Its questions mix <b>all four worlds</b>. Bring a full team and switch beasts to match each question!']]);
  } else if (won && S.boss) { say([['ARIA', '🏆 You did it, Warden! The island is safe. Keep exploring to evolve every beast and fill your Journal 100%.']]); }
  else if (won && w.kind === 'wild' && S.team.length === 2) say([['ARIA', 'Two beasts! Tap their faces at the top to choose who walks with you. Matching a question\'s world gives ×2 power. ⚡']]);
}
function evolve(id) {
  mode = 'talk'; const b = BX[id]; sfx('evo'); show('evo');
  $('evo').innerHTML = `<div class="evi"><div class="evk">✨ EVOLUTION ✨</div><div class="evs"><img src="${PORT[id]}" class="a" alt=""><img src="${PORT[id + '+']}" class="b" alt=""></div><div class="evn">${b.n} → <b>${b.evo}</b></div><p>${b.n} got 4 answers right with you. Deep knowledge = new power!</p><button class="bgo" id="evOk">AWESOME!</button></div>`;
  S.beasts[id].stage = 1; S.beasts[id].hp = 140; save();
  $('evOk').onclick = () => { show('evo', false); mode = 'world'; setFollower(); hud(); };
}
/* battle juice */
const fx = [];
function lunge(a, b, hit) { if (!a) return; const dir = b.g.position.clone().sub(a.g.position).multiplyScalar(0.55); dir.y = 0; a.off = new THREE.Vector3(); let done = 0; fx.push({ t: 0, d: 0.5, f: k => { const s = k < 0.5 ? k * 2 : (1 - k) * 2; a.off.copy(dir).multiplyScalar(s); if (k > 0.5 && !done) { done = 1; hit(); } }, end: () => a.off.set(0, 0, 0) }); }
function hitFx(g, col) { const p = new THREE.Mesh(ICO, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.9 })); p.position.copy(g.position).add(new THREE.Vector3(0, 1, 0)); scene.add(p); fx.push({ t: 0, d: 0.45, f: k => { p.scale.setScalar(0.3 + k * 2.2); p.material.opacity = 0.9 * (1 - k); p.rotation.y = k * 4; }, end: () => scene.remove(p) }); shake = 0.35; }
function float(o, txt, col) { const e = document.createElement('div'); e.className = 'fnum'; e.textContent = txt; e.style.color = col; document.body.appendChild(e); const v = o.g.position.clone().add(new THREE.Vector3(0, o.h * o.g.scale.y + 0.5, 0)); fx.push({ t: 0, d: 1.1, f: k => { const s = v.clone().add(new THREE.Vector3(0, k * 1.2, 0)).project(cam); e.style.left = (s.x * 0.5 + 0.5) * innerWidth + 'px'; e.style.top = (-s.y * 0.5 + 0.5) * innerHeight + 'px'; e.style.opacity = 1 - k * k; }, end: () => e.remove() }); }
let shake = 0;

/* ---------------- JOURNAL / LESSONS ---------------- */
function lessonCard(id, isNew, done) {
  const b = BX[id], t = TRACKS[b.tr]; show('lesson');
  $('lesson').innerHTML = `<div class="ls" style="--c:${t.c}"><div class="lk">${isNew ? '💞 NEW TEAM MEMBER!' : '📖 BEAST JOURNAL'}</div><img src="${portOf(id)}" alt=""><div class="ln">${nameOf(id)}</div><div class="lt">${t.ic} ${t.name} · ${esc(b.concept)}</div>
   <ul>${b.learn.map(x => `<li>${esc(x)}</li>`).join('')}</ul><div class="ll"><b>🇧🇩 IN REAL LIFE</b>${esc(b.life)}</div>
   ${bstat(id) ? `<div class="lp">⭐ ${bstat(id).correct || 0}/4 answers to evolve${bstat(id).stage ? ' · EVOLVED!' : ''}</div>` : ''}<button class="bgo" id="lsOk">${isNew ? 'WELCOME TO THE TEAM!' : 'CLOSE'}</button></div>`;
  $('lsOk').onclick = () => { show('lesson', false); sfx('tap'); done && done(); };
}
function openJournal() {
  if (mode !== 'world') return; mode = 'journal'; show('journal'); sfx('tap');
  const per = {}; for (const k in S.answered) { const tr = k.slice(0, 2); per[tr] = per[tr] || [0, 0]; per[tr][1]++; if (S.answered[k]) per[tr][0]++; }
  $('jBody').innerHTML = `<div class="jm">${Object.keys(TRACKS).map(tr => { const tot = Object.keys(Q).filter(k => k.startsWith(tr + 'c')).reduce((s, k) => s + Q[k].length, 0), r = per[tr] ? per[tr][0] : 0; return `<div class="jt" style="--c:${TRACKS[tr].c}"><b>${TRACKS[tr].ic} ${TRACKS[tr].short}</b><i><u style="width:${Math.round(r / tot * 100)}%"></u></i><span>${r}/${tot} learned</span></div>`; }).join('')}</div>
   <div class="jg">${BEASTS.map(b => { const own = bstat(b.id), seen = S.seen[b.id]; return `<button class="jc${own ? ' own' : seen ? ' seen' : ''}" data-id="${b.id}" style="--c:${TRACKS[b.tr].c}"><img src="${PORT[b.id + (own && own.stage ? '+' : '')]}" alt=""><b>${own || seen ? nameOf(b.id) : '???'}</b><span>${own ? '💞 In team' : seen ? '👀 Seen' : TRACKS[b.tr].zone}</span></button>`; }).join('')}</div>
   <div class="jg2">${GLITCHES.map(g => `<div class="jx${S.cleansed[g.tr] ? ' done' : ''}"><img src="${PORT[g.id]}" alt=""><b>${g.n}</b><span>${S.cleansed[g.tr] ? '✔ Cleansed' : TRACKS[g.tr].zone}</span></div>`).join('')}<div class="jx${S.boss ? ' done' : ''}"><img src="${PORT.nulltyrant}" alt=""><b>Null Tyrant</b><span>${S.boss ? '🏆 Defeated' : 'Core Plaza'}</span></div></div>`;
  $('jBody').querySelectorAll('.jc.own').forEach(x => x.onclick = () => lessonCard(x.dataset.id, false));
}
$('jX').onclick = () => { show('journal', false); mode = 'world'; sfx('tap'); };
$('bJ').onclick = openJournal;
$('bSnd').onclick = () => { AU.on = !AU.on; $('bSnd').textContent = AU.on ? '🔊' : '🔇'; if (!AU.on) music(null); else music(mode === 'battle' ? 'battle' : 'world'); };

/* ---------------- START / STARTER ---------------- */
function begin() {
  document.body.classList.remove('ttl');
  audio(); if (AU.ctx && AU.ctx.state === 'suspended') AU.ctx.resume();
  show('title', false); music('world');
  if (!S.started || !S.team.length) return chooseStarter();
  mode = 'world'; setFollower(); spawnWorld(); hud();
  say([['ARIA', `Welcome back, Warden! ${S.team.length}/8 beasts, ${Object.keys(S.cleansed).length}/4 zones cleansed. Let's go! 🐾`]]);
}
function chooseStarter() {
  mode = 'talk'; show('starter');
  $('stList').innerHTML = BEASTS.filter(b => b.starter).map(b => `<button data-id="${b.id}" style="--c:${TRACKS[b.tr].c}"><img src="${PORT[b.id]}" alt=""><b>${b.n}</b><span>${TRACKS[b.tr].ic} ${TRACKS[b.tr].short}</span><small>${esc(b.concept)}</small></button>`).join('');
  $('stList').querySelectorAll('button').forEach(x => x.onclick = () => {
    const id = x.dataset.id; S.started = true; S.beasts[id] = { hp: 100, stage: 0, correct: 0 }; S.team = [id]; S.active = id; save(); sfx('bond'); show('starter', false);
    setFollower(); spawnWorld(); hud();
    lessonCard(id, true, () => say([
      ['ARIA', 'Glitch monsters have broken into <b>Cyber Island</b>! 😱 Each of the 4 worlds is covered in purple glitch fog.'],
      ['ARIA', `Walk into wild beasts (<b>!</b>) to meet them. Answer questions to win their trust and they join your team.`],
      ['ARIA', 'Beat the glitch guardian (<b>☠</b>) in each world to get a <b>Core Key</b>. With all 4 keys, we face the boss: the Null Tyrant.'],
      ['ARIA', 'Here is the secret: <b>match the beast to the question</b>. A Cyber beast hits ×2 on Cyber questions, and so on. Real experts combine all four worlds! 🌍']
    ]));
  });
}
$('btStart').onclick = () => { sfx('tap'); begin(); };
$('btReset').onclick = () => { if (confirmReset()) { S = fresh(); save(); location.reload(); } };
function confirmReset() { const b = $('btReset'); if (b.dataset.sure) return true; b.dataset.sure = 1; b.textContent = 'TAP AGAIN TO RESET'; return false; }

/* ---------------- LOOP ---------------- */
const clock = new THREE.Clock(); let T = 0;
const camPos = new THREE.Vector3(0, 14, 22), camLook = new THREE.Vector3();
function moveActor(a, dt) { a.o.g.position.set(a.pos.x, gY(a.pos.x, a.pos.z), a.pos.z); }
const gY = (x, z) => ADV ? ADV.groundY(x, z) : hAt(x, z);
let ADV = null;
function collide(p) {
  const r = Math.hypot(p.x, p.z), lim = coast(p.x, p.z) - 7.5; if (r > lim) p.multiplyScalar(lim / r);
  for (const c of COL) { const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz); if (d < c.r + 0.5 && d > 0.001) { p.x = c.x + dx / d * (c.r + 0.5); p.z = c.z + dz / d * (c.r + 0.5); } }
}
function frame() {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, clock.getDelta()); T += dt;
  anims.forEach(f => f(T, dt));
  /* player */
  let mx = 0, mz = 0;
  if (mode === 'world') {
    mx = stick.x + ((key.d || key.arrowright) ? 1 : 0) - ((key.a || key.arrowleft) ? 1 : 0);
    mz = stick.y + ((key.s || key.arrowdown) ? 1 : 0) - ((key.w || key.arrowup) ? 1 : 0);
  }
  const ml = Math.hypot(mx, mz);
  if (ml > 0.12) {
    const sp = 9 * Math.min(1, ml) * (ADV ? ADV.useDash(dt) : 1); player.pos.x += mx / Math.max(1, ml) * sp * dt; player.pos.z += mz / Math.max(1, ml) * sp * dt; if (ADV && ADV.inCave()) ADV.caveCollide(player.pos); else collide(player.pos);
    const ty = Math.atan2(mx, mz); let d = ty - player.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); player.yaw += d * Math.min(1, dt * 12); player.state = 'walk';
  } else player.state = 'idle';
  if (mode === 'battle' && BT) { player.yaw = Math.atan2(BT.dir.x, BT.dir.z); }
  player.o.g.rotation.y = player.yaw; moveActor(player, dt); player.o.A.anim(T, player.state);
  /* follower */
  if (follower) {
    if (mode !== 'battle') {
      const tgt = player.pos.clone().add(new THREE.Vector3(Math.sin(player.yaw + 2.4) * 2, 0, Math.cos(player.yaw + 2.4) * 2));
      const d = tgt.clone().sub(follower.pos); const l = d.length(); const st = l > 0.4 ? 'walk' : 'idle';
      if (l > 0.4) { follower.pos.addScaledVector(d, Math.min(1, dt * 4)); follower.g.rotation.y = Math.atan2(d.x, d.z); }
      follower.A.anim(T, st, dt);
    } else { follower.g.rotation.y = Math.atan2(BT.dir.x, BT.dir.z); follower.A.anim(T, 'idle', dt); }
    follower.g.position.set(follower.pos.x, gY(follower.pos.x, follower.pos.z), follower.pos.z); if (follower.off) follower.g.position.add(follower.off);
  }
  /* wilds */
  for (const w of wilds) {
    w.cool = Math.max(0, w.cool - dt);
    let st = 'idle';
    if (ADV && ADV.inCave()) { w.o.A.anim(T, 'idle', dt); continue; }
    if (mode === 'world' && w.kind !== 'boss') {
      if (!w.tgt || w.wait > 0) { w.wait -= dt; if (w.wait <= 0 && !w.tgt) { w.tgt = w.home.clone().add(new THREE.Vector3((Math.random() * 2 - 1) * 6, 0, (Math.random() * 2 - 1) * 6)); } }
      if (w.tgt) { const d = w.tgt.clone().sub(w.pos); const l = d.length(); if (l < 0.3) { w.tgt = null; w.wait = 1 + Math.random() * 3; } else { w.pos.addScaledVector(d.normalize(), dt * (w.kind === 'glitch' ? 1.2 : 2)); w.o.g.rotation.y = Math.atan2(d.x, d.z); st = 'walk'; } }
      if (w.cool <= 0 && w.pos.distanceTo(player.pos) < (w.kind === 'glitch' ? 3.2 : 2.6)) { if (S.team.length) startBattle(w); }
    } else if (mode === 'world' && w.kind === 'boss' && w.pos.distanceTo(player.pos) < 5 && w.cool <= 0) startBattle(w);
    if (mode === 'battle' && BT && BT.w === w) w.o.g.rotation.y = Math.atan2(-BT.dir.x, -BT.dir.z);
    w.o.g.position.set(w.pos.x, hAt(w.pos.x, w.pos.z), w.pos.z); if (w.o.off) w.o.g.position.add(w.o.off);
    if (w.mark) { w.mark.visible = mode === 'world'; w.mark.position.y = w.o.h + 0.6 + Math.sin(T * 4) * 0.12; }
    w.o.A.anim(T, st, dt);
  }
  if (ADV && mode !== 'title') ADV.tick(dt, T);
  /* fx */
  for (let i = fx.length - 1; i >= 0; i--) { const f = fx[i]; f.t += dt; const k = Math.min(1, f.t / f.d); f.f(k); if (k >= 1) { f.end && f.end(); fx.splice(i, 1); } }
  /* camera */
  if (mode === 'battle' && BT) {
    camPos.lerp(battleCam(), Math.min(1, dt * 3));
    camLook.lerp(BT.center.clone().add(new THREE.Vector3(0, innerWidth / innerHeight < 0.8 ? -1.2 : 0.4, 0)), Math.min(1, dt * 3));
  } else if (mode === 'title') {
    camPos.set(Math.cos(T * 0.08) * 70, 34, Math.sin(T * 0.08) * 70); camLook.set(0, 0, 0);
  } else {
    const portrait = innerWidth / innerHeight < 0.8;
    camPos.lerp(player.pos.clone().add(new THREE.Vector3(0, portrait ? 8.5 : 6.5, portrait ? 12 : 12.5)), Math.min(1, dt * 4));
    camLook.lerp(player.pos.clone().add(new THREE.Vector3(0, 1.6, -2)), Math.min(1, dt * 6));
  }
  cam.position.copy(camPos); if (shake > 0) { shake -= dt; cam.position.x += (Math.random() - 0.5) * shake; cam.position.y += (Math.random() - 0.5) * shake; }
  cam.lookAt(camLook);
  sun.position.copy(camLook).addScaledVector(glitchFx.sunDir, 80); sun.target.position.copy(camLook);
  if (mode === 'world' && (T * 4 | 0) !== ((T - dt) * 4 | 0)) hud();
  composer.render(dt);
}
resize(); portraits(); spawnWorld(); document.body.classList.add('ttl');
ADV = initAdventure({ scene, rpass, cam, player, S, save, say, toast, sfx, hud, hAt, COL, ZA, zoneCenter, coast, TRACKS, BEASTS, pickQ, startBattle, $, esc, mode: () => mode, setMode: m => { mode = m; }, follower: () => follower, bstat, BX, GLITCHES, Q, rndIn, collide, healAll, shake: v => { shake = v; }, makeMark, composer, caveBattle: gd => startBattle(gd) });
$('btStart').textContent = S.started && S.team.length ? '▶ CONTINUE' : '▶ START ADVENTURE';
$('btReset').style.display = S.started ? '' : 'none';
$('ttImgs').innerHTML = BEASTS.map(b => `<img src="${PORT[b.id]}" alt="" style="--c:${TRACKS[b.tr].c}">`).join('');
$('load').classList.add('gone');
frame();
window.__bb = { get ADV() { return ADV; }, PORT, bloom, W, scene, R, cam, S, BX, startBattle: id => { const w = wilds.find(x => x.id === id); if (w) startBattle(w); }, wilds, player, begin };
