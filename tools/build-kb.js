// Builds server/kb/kb.json: every track, chapter, game, mission, story stage, adventure phase, quiz,
// concept and FAQ in GamingHero, plus a graph of how they connect.
// Usage: node tools/build-kb.js   (writes server/kb/kb.json and api/_lib/kb.json)
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, '..')), OUT = path.resolve(process.argv[3] || path.join(ROOT, 'server', 'kb', 'kb.json'));
fs.mkdirSync(path.dirname(OUT), { recursive: true });
const rd = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const GLOSS = require('./glossary.js');

// ---------- helpers ----------
function sandbox(extra) { const w = {}; const ctx = Object.assign({ window: w, localStorage: { getItem: () => null }, console, Math, JSON, location: { search: '', hostname: '' } }, extra || {}); ctx.self = w; vm.createContext(ctx); return ctx; }
function balanced(src, i) { // src[i] is [ or {
  const open = src[i], close = open === '[' ? ']' : '}'; let d = 0, q = null;
  for (let k = i; k < src.length; k++) { const c = src[k];
    if (q) { if (c === '\\') { k++; continue; } if (c === q) q = null; continue; }
    if (c === "'" || c === '"' || c === '`') { q = c; continue; }
    if (c === '[' || c === '{' || c === '(') d++; else if (c === ']' || c === '}' || c === ')') { d--; if (d === 0) return src.slice(i, k + 1); } }
  throw new Error('unbalanced');
}
function grabConst(src, name, ctxExtra) {
  const m = new RegExp('(?:const|let|var)\\s+' + name + '\\s*=\\s*').exec(src); if (!m) return null;
  let i = m.index + m[0].length; while (src[i] !== '[' && src[i] !== '{') i++;
  const lit = balanced(src, i); const ctx = sandbox(ctxExtra);
  return vm.runInContext('(' + lit + ')', ctx);
}
const strip = s => String(s || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
const docs = [], edges = [];
const add = d => { d.text = strip([d.title, d.text].join(' · ')); docs.push(d); return d; };
const link = (a, b, rel) => edges.push([a, b, rel]);

// ---------- briefs, quizzes ----------
const bctx = sandbox(); vm.runInContext(rd('briefs.js'), bctx); vm.runInContext(rd('quiz.js'), bctx);
const W = bctx.window; const BRIEF = W.BRIEF || {}, GAMEINFO = W.GAMEINFO || {}, ENGINES = W.ENGINES || {}, CHGAME = W.CHGAME || {}, QUIZ = W.QUIZ || {};

// ---------- tracks + chapters from index.html ----------
const idx = rd('index.html');
const TR = {}; const trRe = /\{id:'(t\d)',no:'(\d+)',name:'([^']+)',game:'([^']+)'[^}]*?desc:'([^']+)',cert:'([^']+)'/g; let m;
while ((m = trRe.exec(idx))) TR[m[1]] = { id: m[1], no: m[2], name: m[3], game: m[4], desc: m[5], cert: m[6] };
const CH = {}; const chRe = /C_\('(t\dc\d)',(?:'((?:[^'\\]|\\.)*)'|"([^"]*)"),'((?:[^'\\]|\\.)*)'/g;
while ((m = chRe.exec(idx))) CH[m[1]] = { id: m[1], name: (m[2] || m[3]).replace(/\\'/g, "'"), topic: m[4].replace(/\\'/g, "'") };
const extra = []; const exRe = /(AV_|STO_|FULL_|HQ_|B_)\('(t\d[a-z0-9]*)','((?:[^'\\]|\\.)*)'(?:,'((?:[^'\\]|\\.)*)')?/g;
while ((m = exRe.exec(idx))) extra.push({ kind: m[1], id: m[2], name: m[3].replace(/\\'/g, "'"), topic: (m[4] || '').replace(/\\'/g, "'") });

for (const t of Object.values(TR)) {
  add({ id: t.id, type: 'track', title: t.name + ' track', names: [t.name.toLowerCase(), t.name.toLowerCase() + ' track'],
    text: `${t.desc}. Certificate: ${t.cert}. 8 stages, each a different game, plus a story adventure and a final project.`,
    answer: `🛡️ The ${cap(t.name)} track: ${t.desc}. It has 8 stages, and every stage is a different game. There's also a 6-stage story adventure and a final project. Clear all 8 stages to earn the "${t.cert}" certificate! 🏅` });
}
function cap(s) { return s.toLowerCase().replace(/\b\w/g, c => c.toUpperCase()); }

// ---------- game engines' stage data ----------
const engStages = {};
for (const f of ['catcher', 'whack', 'snake', 'brick', 'flappy', 'memory', 'slice', 'shooter']) {
  try { engStages[f] = grabConst(rd('games/' + f + '.html'), 'STAGES', {}); } catch (e) { console.warn('engine', f, e.message); }
}
const bigStages = {};
for (const f of ['cyber-survivors', 'data-crush', 'prompt-rush', 'guardrail-defense']) {
  try { bigStages[f] = grabConst(rd('games/' + f + '.html'), 'STAGES', {}); } catch (e) { console.warn('big', f, e.message); }
}
function itemsText(s) {
  const lists = ['ok', 'no', 'good', 'bad', 'cut', 'keep', 'bricks', 'pairs', 'q'].filter(k => Array.isArray(s[k]));
  return lists.map(k => s[k].map(r => Array.isArray(r) ? r.filter(x => typeof x === 'string').join(' ') : '').join('; ')).join(' | ');
}

for (const id of Object.keys(CH).sort()) {
  const c = CH[id], tr = TR[id.slice(0, 2)], B = BRIEF[id] || {}, map = CHGAME[id] || [], E = ENGINES[map[0]] || GAMEINFO[id.slice(0, 2)] || {};
  const n = +id.slice(3), eng = map[0], stIdx = (map[1] || 1) - 1;
  const S = (engStages[eng] || bigStages[eng] || [])[engStages[eng] ? stIdx : n - 1] || {};
  const Q = (QUIZ[id] || []).map(q => ({ q: q[0], a: q[1][0], opts: q[1], why: q[2] }));
  const learn = (B.learn || S.learn || []).slice(0, 4);
  const d = add({ id, type: 'chapter', title: `${c.name} (${cap(tr.name)} stage ${n})`, names: [...new Set([c.name.toLowerCase(), S.name && S.name.toLowerCase()].filter(Boolean))],
    track: tr.id, stage: n, game: E.name, gtype: E.type, controls: E.controls, goal: S.goal, tip: S.tip, intro: strip(S.intro), learn, benefit: B.benefit, play: B.play, quiz: Q,
    text: `${c.topic}. ${B.play || ''} ${strip(S.intro)} Goal: ${S.goal || ''}. Tip: ${S.tip || ''}. Learn: ${learn.join(' ')} ${itemsText(S)} ${Q.map(q => q.q + ' ' + q.a + ' ' + q.why).join(' ')}` });
  link(tr.id, id, 'has_stage'); link(id, 'game:' + eng, 'played_in');
  Q.forEach((q, k) => add({ id: id + ':q' + k, type: 'quiz', title: q.q, parent: id, track: tr.id, opts: q.opts, why: q.why, text: q.q + ' ' + q.a, answer: `✅ ${q.a}. ${q.why}` }));
}
for (const [k, E] of Object.entries(ENGINES)) {
  add({ id: 'game:' + k, type: 'game', title: E.name + ' (' + E.type + ')', names: [E.name.toLowerCase()], text: E.controls,
    answer: `${E.ic || '🎮'} ${E.name} is a ${E.type.toLowerCase()}. How to play: ${E.controls}` });
}

// ---------- final-project adventures ----------
const ADV = { t1: ['smart-home', 'Smart Home Defender'], t2: ['robot-race', 'Robot Race Trainer'], t3: ['ai-studio', 'AI Creative Studio'], t4: ['red-blue', 'Red vs Blue'] };
for (const [tr, [f, nm]] of Object.entries(ADV)) {
  const src = rd('games/' + f + '.html'); let ST = []; try { ST = grabConst(src, 'STAGES', {}) || []; } catch (e) { console.warn(f, e.message); }
  const B = BRIEF[tr + 'a'] || {}; const id = tr + 'a';
  add({ id, type: 'adventure', title: nm + ' (final project)', names: [nm.toLowerCase()], track: tr, controls: B.ctl, play: B.play, learn: B.learn, benefit: B.benefit,
    text: `${B.play || ''} ${(B.learn || []).join(' ')} ${ST.map(s => s.name + ' ' + strip(s.intro) + ' ' + (s.goal || '') + ' ' + (s.tip || '')).join(' ')}` });
  link(tr, id, 'has_project');
  ST.forEach((s, k) => { const pid = id + ':p' + (k + 1);
    add({ id: pid, type: 'phase', title: `${nm} · phase ${k + 1}: ${s.name}`, names: [s.name.toLowerCase()], parent: id, goal: s.goal, tip: s.tip, intro: strip(s.intro), learn: s.learn,
      text: `${strip(s.intro)} Goal: ${s.goal}. Tip: ${s.tip}. ${(s.learn || []).join(' ')}` }); link(id, pid, 'has_phase'); });
  // extra content lists
  const extraLists = { 'smart-home': ['DEV'], 'ai-studio': ['ARTS', 'TESTS'], 'red-blue': ['ATK'] }[f] || [];
  for (const L of extraLists) { let v = null; try { v = grabConst(src, L, {}); } catch (e) {} if (!v) continue;
    const arr = Array.isArray(v) ? v : Object.values(v);
    arr.forEach((x, k) => { const t = JSON.stringify(x).replace(/["{}\[\]]/g, ' ');
      add({ id: id + ':' + L.toLowerCase() + k, type: 'detail', title: nm + ' detail', parent: id, text: t.slice(0, 900) }); });
  }
}

// ---------- story adventures ----------
const STORY = { t1: 'story-zombie', t2: 'story-farm', t3: 'story-grave', t4: 'story-hero' };
for (const [tr, f] of Object.entries(STORY)) {
  const src = rd('games/' + f + '.html'); const blocks = [...src.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(x => x[1]);
  const ctx = sandbox(); try { vm.runInContext(blocks[0], ctx); } catch (e) { console.warn(f, e.message); continue; }
  const WD = ctx.window.WORLD; const id = tr + 's', B = BRIEF[id] || {};
  add({ id, type: 'story', title: WD.name + ' (story adventure)', names: [WD.name.toLowerCase()], track: tr, controls: B.ctl, play: B.play, learn: B.learn, benefit: B.benefit,
    text: `${B.play || ''} ${(B.learn || []).join(' ')} Boss: ${WD.boss.n}. ${WD.stages.map(s => s.name).join(', ')}` });
  link(tr, id, 'has_story');
  WD.stages.forEach((s, k) => { const sid = id + ':s' + (k + 1);
    const how = { collect: `collect ${s.need || 6} ${s.itemName || 'good items'} and avoid the bad ones`, keys: `find all ${(s.keys || []).length} ${s.keyName || 'keys'} on the high platforms`, rescue: `${(s.rescue && s.rescue.verb || 'rescue').toLowerCase()} all ${(s.rescue && s.rescue.list || []).length} ${s.rescue && s.rescue.n || ''}`, defend: `protect the ${s.defend && s.defend.n} until it reaches 100%`, boss: `defeat ${WD.boss.n}` }[s.mode] || 'reach the exit';
    add({ id: sid, type: 'storystage', title: `${WD.name} stage ${k + 1}: ${s.name}`, names: [s.name.toLowerCase()], parent: id, goal: s.goal, tip: s.tip, intro: strip(s.intro), learn: s.learn, mission: how,
      scrolls: s.scrolls, quiz: (s.qs || []).map(q => ({ q: q[0], a: q[1][0], why: q[2] })),
      text: `${strip(s.intro)} Mission: ${how}. Goal: ${s.goal}. Tip: ${s.tip}. ${(s.scrolls || []).join(' ')} ${(s.learn || []).join(' ')} ${itemsText(s)} ${(s.qs || []).map(q => q[0] + ' ' + q[1][0] + ' ' + q[2]).join(' ')}` });
    link(id, sid, 'has_stage');
    (s.qs || []).forEach((q, j) => add({ id: sid + ':q' + j, type: 'quiz', title: q[0], parent: sid, track: tr, opts: q[1], why: q[2], text: q[0] + ' ' + q[1][0], answer: `✅ ${q[1][0]}. ${q[2]}` }));
  });
}

// ---------- bonus games (Full games, Hero Quest, classics) ----------
for (const x of extra.filter(e => e.kind === 'B_' || e.kind === 'HQ_' || e.kind === 'FULL_')) {
  if (x.kind === 'HQ_') { x.id = x.id + 'q'; x.name = 'Hero Quest: ' + x.name; x.topic = 'The classic platformer adventure with Knowledge Scrolls, Oracle riddles and a boss.'; }
  if (x.kind === 'FULL_') { x.id = x.id + 'f'; x.name = x.name + ': Full Game'; x.topic = 'All 8 stages of the original big game plus endless mode.'; }
  add({ id: x.id, type: 'bonus', title: x.name + ' (bonus game)', names: [x.name.toLowerCase()], track: x.id.slice(0, 2), text: x.topic || 'Bonus game',
    answer: `${x.name} is a bonus game in the ${cap(TR[x.id.slice(0, 2)].name)} track. ${x.topic || ''} Find it under Bonus on the track page. 🎮` });
  link(x.id.slice(0, 2), x.id, 'has_bonus');
}

// ---------- glossary concepts + FAQ ----------
for (const g of GLOSS.concepts) {
  const id = 'c:' + g.k;
  add({ id, type: 'concept', title: g.k, names: [g.k.toLowerCase(), ...(g.aka || [])], track: g.t, text: g.d + ' ' + (g.ex || ''), def: g.d, ex: g.ex, rel: g.rel || [] });
  if (g.t) link(g.t, id, 'teaches');
  for (const r of g.rel || []) link(id, 'c:' + r, 'related');
}
for (const f of GLOSS.faq) add({ id: 'faq:' + f.k, type: 'faq', title: f.q[0], names: f.q.map(x => x.toLowerCase()), text: f.q.join(' ') + ' ' + f.a, answer: f.a });

// concept ↔ stage edges by text match
const stageDocs = docs.filter(d => ['chapter', 'storystage', 'phase'].includes(d.type));
for (const g of docs.filter(d => d.type === 'concept')) {
  const terms = g.names.filter(n => n.length > 3 && !/[ঀ-৿]/.test(n));
  for (const s of stageDocs) { const t = s.text.toLowerCase(); let hits = 0; for (const n of terms) if (t.includes(n)) hits++; if (hits) link(g.id, s.id, 'practised_in'); }
}
const out = { version: new Date().toISOString(), tracks: TR, docs, edges };
fs.mkdirSync(path.dirname(OUT), { recursive: true }); fs.writeFileSync(OUT, JSON.stringify(out));
// Vercel functions read their own copy
if (fs.existsSync(path.join(ROOT, 'api', '_lib'))) fs.writeFileSync(path.join(ROOT, 'api', '_lib', 'kb.json'), JSON.stringify(out));
const cnt = {}; docs.forEach(d => cnt[d.type] = (cnt[d.type] || 0) + 1);
console.log('docs', docs.length, JSON.stringify(cnt), 'edges', edges.length, 'bytes', fs.statSync(OUT).size);
