// Aria's knowledge base: answers game questions WITHOUT calling an AI model (zero tokens).
// Data: server/kb/kb.json (built by tools/build-kb.js from the game files).
// Search = phrase matching on known names + BM25 text ranking + graph boost (track -> stage -> concept links).
'use strict';

// require() so Vercel bundles the JSON with the function
let KB = { docs: [], edges: [], tracks: {} };
try { KB = require('./kb.json'); } catch (e) { console.error('Aria KB missing: api/_lib/kb.json'); }
const BYID = new Map(KB.docs.map(d => [d.id, d]));
const NB = new Map(); // graph neighbours
for (const [a, b, rel] of KB.edges) { (NB.get(a) || NB.set(a, []).get(a)).push([b, rel]); (NB.get(b) || NB.set(b, []).get(b)).push([a, rel]); }
const TRACK_NAMES = { t1: 'Cybersecurity', t2: 'Machine Learning', t3: 'Generative AI', t4: 'AI Security' };

// ---------- text helpers ----------
const STOP = new Set('a an the is are was were be been am i me my you your we our it its this that these those of to in on for with and or but if then so do does did how what why when where which who whom can could should would will shall may might must about into from at by as up out not no yes please tell explain give show want know learn mean meaning help hi hello hey aria ok okay thanks thank just really some any more most very much many there here than too also get got make makes like'.split(' '));
const norm = s => String(s || '').toLowerCase().normalize('NFKC').replace(/[’'`]/g, "'").replace(/[^\p{L}\p{N}' ]+/gu, ' ').replace(/\s+/g, ' ').trim();
const stem = w => w.length > 4 ? w.replace(/(ings|ing|ers|ies|ied|es|ed|s)$/, (m) => m === 'ies' || m === 'ied' ? 'y' : '') : w;
const toks = s => norm(s).split(' ').filter(w => w && !STOP.has(w)).map(stem);

// ---------- BM25 index ----------
const N = KB.docs.length, DF = new Map(), DOCT = [];
let avgLen = 0;
for (const d of KB.docs) {
  const tf = new Map();
  const bag = [...toks(d.text)];
  for (let r = 0; r < 3; r++) bag.push(...toks(d.title), ...toks((d.names || []).join(' ')));
  for (const t of bag) tf.set(t, (tf.get(t) || 0) + 1);
  for (const t of tf.keys()) DF.set(t, (DF.get(t) || 0) + 1);
  DOCT.push({ d, tf, len: bag.length }); avgLen += bag.length;
}
avgLen /= Math.max(1, N);
const idf = t => Math.log(1 + (N - (DF.get(t) || 0) + .5) / ((DF.get(t) || 0) + .5));
function bm25(qt) {
  const out = [];
  for (const x of DOCT) { let s = 0;
    for (const t of qt) { const f = x.tf.get(t); if (!f) continue; s += idf(t) * (f * 2.2) / (f + 1.2 * (.25 + .75 * x.len / avgLen)); }
    if (s > 0) out.push([x.d, s]); }
  return out.sort((a, b) => b[1] - a[1]);
}

// ---------- phrase (entity) index ----------
const ALIASES = [];
for (const d of KB.docs) for (const n of new Set([...(d.names || [])].map(norm))) if (n.length >= 3) ALIASES.push([n, d]);
ALIASES.sort((a, b) => b[0].length - a[0].length);
function entities(q) {
  const nq = ' ' + norm(q) + ' ', found = []; const used = [];
  for (const [n, d] of ALIASES) {
    const i = nq.indexOf(' ' + n + ' '); if (i < 0) continue;
    if (used.some(([a, b]) => i + 1 < b && i + 1 + n.length > a)) continue; // overlapped by a longer match
    used.push([i + 1, i + 1 + n.length]); found.push(d);
  }
  return found;
}

// ---------- intents ----------
const INTENT = [
  ['quiz', /\b(quiz me|test me|give me a quiz|quick quiz|ask me a question|quiz)\b/i],
  ['howto', /\b(how (do|can|to|should) (i |we )?(play|win|beat|pass|clear|finish|complete|move|shoot|jump|control)|controls?|stuck|can'?t (win|pass|beat)|keep (dying|losing)|tips?|hints?|trick to|strategy)\b/i],
  ['learn', /\b(what (will|do|can) (i|we) learn|what does (it|this|.+) teach|teach(es)?|lesson|what is .+ about|why play|benefit|skills?)\b/i],
  ['list', /\b(which|what|list|all) (the )?(games|stages|levels|missions|adventures|tracks|chapters)\b/i],
  ['define', /\b(what (is|are|does|do)|define|meaning of|means?|explain|tell me about|ki|কী|কি)\b/i],
];
const intentOf = q => (INTENT.find(([, re]) => re.test(q)) || ['any'])[0];

// ---------- answer builders ----------
const trn = id => TRACK_NAMES[String(id || '').slice(0, 2)] || '';
const bullets = a => (a || []).slice(0, 3).map(x => '• ' + x).join('\n');
function practisedIn(id, n = 2) {
  const out = []; for (const [b, rel] of NB.get(id) || []) { if (rel !== 'practised_in') continue; const d = BYID.get(b); if (d) out.push(d); }
  return out.sort((a, b) => (a.type === 'chapter' ? 0 : 1) - (b.type === 'chapter' ? 0 : 1)).slice(0, n);
}
function shortName(d) { return d.type === 'chapter' ? `${d.title.split(' (')[0]} (${trn(d.id)} stage ${d.stage})` : d.title.replace(/ \(.*\)$/, ''); }
function answerFor(d, intent) {
  switch (d.type) {
    case 'chapter':
      if (intent === 'howto') return `🎮 ${shortName(d)} is a ${String(d.gtype || 'game').toLowerCase()} called ${d.game}.\nHow to play: ${d.controls}\n🎯 Goal: ${d.goal || 'finish the mission'}.\n💡 Tip: ${d.tip || 'read each item before you act.'}`;
      if (intent === 'learn') return `📚 In ${shortName(d)} you learn:\n${bullets(d.learn)}\n${d.benefit ? '🌍 ' + d.benefit : ''}`.trim();
      return `🎮 ${shortName(d)}: ${d.play || d.intro}\n🎯 Goal: ${d.goal || ''}\n📚 You learn:\n${bullets(d.learn)}`;
    case 'storystage':
      if (intent === 'learn') return `📚 In ${d.title} you learn:\n${bullets(d.learn || d.scrolls)}`;
      return `📖 ${d.title}\nMission: ${d.mission}.\n🎯 ${d.goal}.\n💡 Tip: ${d.tip}${intent === 'howto' ? '' : '\n📚 You learn: ' + (d.learn || []).join(' ')}`;
    case 'phase': return `🛠️ ${d.title}\n${d.intro}\n🎯 Goal: ${d.goal}.\n💡 Tip: ${d.tip}`;
    case 'adventure': case 'story':
      if (intent === 'howto') return `🕹️ ${d.title}: ${d.controls}`;
      if (intent === 'learn') return `📚 ${d.title} teaches you:\n${bullets(d.learn)}\n🌍 ${d.benefit || ''}`.trim();
      return `${d.type === 'story' ? '📖' : '🛠️'} ${d.title}: ${d.play}\n📚 You learn:\n${bullets(d.learn)}`;
    case 'concept': {
      const p = practisedIn(d.id);
      return `💡 ${d.def}${d.ex ? '\n🌟 Example: ' + d.ex : ''}${p.length ? '\n🎮 Practise it in: ' + p.map(shortName).join(', ') + '.' : ''}`;
    }
    case 'track': case 'game': case 'faq': case 'bonus': case 'quiz': return d.answer;
    case 'detail': { const p = BYID.get(d.parent); return p ? answerFor(p, intent) : null; }
  }
  return null;
}
function suggestFor(d) {
  const s = [];
  if (d.type === 'chapter') { s.push(`How do I play ${d.title.split(' (')[0]}?`, `What will I learn in ${d.title.split(' (')[0]}?`); }
  if (d.type === 'concept') { for (const r of (d.rel || []).slice(0, 2)) s.push(`What is ${r}?`); const p = practisedIn(d.id, 1)[0]; if (p && p.type === 'chapter') s.push(`How do I play ${p.title.split(' (')[0]}?`); }
  if (d.type === 'storystage' || d.type === 'story') s.push('Give me a quick quiz! 🎯');
  if (d.type === 'track') { const st = (NB.get(d.id) || []).filter(([, r]) => r === 'has_stage').map(([b]) => BYID.get(b)).filter(Boolean)[0]; if (st) s.push(`How do I play ${st.title.split(' (')[0]}?`); }
  return s.slice(0, 3);
}

// ---------- quiz ----------
const pendingQuiz = new Map(); // device -> {d, order, at}
const LET = ['A', 'B', 'C', 'D'];
function quiz(device, track) {
  const pool = KB.docs.filter(d => d.type === 'quiz' && d.opts && (!track || d.track === track));
  const d = pool[Math.floor(Math.random() * pool.length)]; if (!d) return null;
  const order = d.opts.map((o, i) => i).sort(() => Math.random() - .5);
  pendingQuiz.set(device, { d, order, at: Date.now() });
  return `🎯 Quiz time!\n${d.title}\n${order.map((o, i) => `${LET[i]}) ${d.opts[o]}`).join('\n')}\nReply with ${LET.slice(0, order.length).join(', ')}.`;
}
function gradeQuiz(device, q) {
  const p = pendingQuiz.get(device); if (!p || Date.now() - p.at > 15 * 60e3) return null;
  const m = norm(q).match(/^(?:answer |it'?s |option )?([abcd])$/); if (!m) return null;
  pendingQuiz.delete(device); const pick = p.order[LET.indexOf(m[1].toUpperCase())];
  const right = pick === 0, correct = LET[p.order.indexOf(0)];
  return `${right ? '🎉 Correct!' : `❌ Not quite. The answer is ${correct}) ${p.d.opts[0]}.`} ${p.d.why}\nWant another one? Say "quiz me"!`;
}


// ---------- "this stage" questions ----------
// Vague questions are about whatever the student is playing right now.
const CTXQ = /\b(this|here|current|now|stage|level|mission|game|phase|round|stuck|hint|help|tips?|controls?|how (do|can|to|should) (i |we )?(play|win|beat|pass|clear|finish|complete|move|shoot|jump|do)|what (do|should|must) (i|we) do|what (will|do|can) (i|we) learn|what('?s| is) the (goal|point|aim)|lose|losing|dying|hard|difficult|explain it)\b/i;
const isContextual = q => CTXQ.test(q);
// game names ("Hero Catch", "Memory Match"...) so "how do I play <other game>" is not treated as "this stage"
const GAMEN = [...new Set(KB.docs.filter(d => d.game).map(d => norm(d.game)).concat(KB.docs.filter(d => d.type === 'game').flatMap(d => (d.names || []).map(norm))))].filter(n => n.length >= 4);
const GWORD = { memory: 'mind match', cards: 'mind match', snake: 'data snake', flappy: 'gate glide', flying: 'gate glide', brick: 'bias breaker', breakout: 'bias breaker', paddle: 'bias breaker', shooter: 'sky defender', spaceship: 'sky defender', slice: 'hero slice', slicing: 'hero slice', whack: 'threat whack', catcher: 'hero catch', catching: 'hero catch', runner: 'prompt rush', tower: 'guardrail defense', 'match 3': 'data crush', survivors: 'cyber survivors' };
const namesOtherGame = (q, doc) => { const nq = ' ' + norm(q) + ' '; const mine = doc && doc.game ? norm(doc.game) : ''; if (!mine) return false;
  if (GAMEN.some(n => n !== mine && nq.includes(' ' + n + ' '))) return true;
  return Object.entries(GWORD).some(([w, g]) => g !== mine && nq.includes(' ' + w + ' ')); };
function stageQuiz(device, stageId) {
  const pool = KB.docs.filter(d => d.type === 'quiz' && d.opts && d.id.startsWith(stageId + ':q'));
  if (!pool.length) return null;
  const d = pool[Math.floor(Math.random() * pool.length)];
  const order = d.opts.map((o, i) => i).sort(() => Math.random() - .5);
  pendingQuiz.set(device, { d, order, at: Date.now() });
  return `🎯 Quiz on this stage!\n${d.title}\n${order.map((o, i) => `${LET[i]}) ${d.opts[o]}`).join('\n')}\nReply with ${LET.slice(0, order.length).join(', ')}.`;
}
// A stage the app told us about but the KB has no doc for (or extra live details from the game).
function liveDoc(info) {
  if (!info || !(info.stageName || info.goal)) return null;
  return { id: 'live', type: 'live', title: info.stageName || info.chapterName || 'this stage', goal: info.goal, tip: info.tip, how: info.how, learn: info.learn || [], chapter: info.chapterName, track: info.trackId };
}
function stageAnswer(doc, live, intent, q) {
  const nm = (live && live.title) || (doc && (doc.type === 'chapter' ? doc.title.split(' (')[0] : doc.title)) || 'this stage';
  const goal = (live && live.goal) || (doc && doc.goal);
  const tip = (live && live.tip) || (doc && doc.tip);
  const how = (live && live.how) || (doc && (doc.controls || (doc.parent && BYID.get(doc.parent) && BYID.get(doc.parent).controls)));
  const learn = (live && live.learn && live.learn.length ? live.learn : null) || (doc && (doc.learn || doc.scrolls)) || [];
  const hint = /\b(hint|stuck|lose|losing|dying|hard|difficult|tips?)\b/i.test(q);
  if (hint) return `💡 Hint for "${nm}":\n${tip ? '• ' + tip + '\n' : ''}${goal ? '• Focus on the goal: ' + goal + '.\n' : ''}• Read each item before you act. A wrong pick costs a heart.\n• Tap ❓ in the game to see the picture instructions again.\nYou've got this! 💪`;
  if (intent === 'learn') return `📚 In "${nm}" you learn:\n${bullets(learn)}${doc && doc.benefit ? '\n🌍 ' + doc.benefit : ''}`;
  if (intent === 'howto' || /\b(help|play|controls?|what (do|should|must) (i|we) do|goal|point|aim)\b/i.test(q)) return `🎮 How to play "${nm}":\n${how ? how + '\n' : ''}${goal ? '🎯 Goal: ' + goal + '.\n' : ''}${tip ? '💡 Tip: ' + tip : ''}`.trim();
  if (doc) { const a = answerFor(doc, intent); if (a) return a; }
  return `🎮 "${nm}"${goal ? '\n🎯 Goal: ' + goal + '.' : ''}${learn.length ? '\n📚 You learn:\n' + bullets(learn) : ''}${tip ? '\n💡 Tip: ' + tip : ''}`;
}

/** Try to answer from the knowledge base.
 *  returns { answer, confident, docs:[top docs for AI context], suggest } */
function ask(q, opts) {
  opts = opts || {}; const device = opts.device || 'anon', track = opts.track || null;
  const g = gradeQuiz(device, q); if (g) return { answer: g, confident: true, docs: [], suggest: [] };
  const intent = intentOf(q);
  const qt = toks(q);
  const stageDoc = opts.stage ? (BYID.get(opts.stage) || BYID.get(String(opts.stage).split(':')[0]) || null) : null;
  const live = liveDoc(opts.info);
  const here = stageDoc || live;
  const ents = entities(q);
  const otherPlace = namesOtherGame(q, stageDoc) || ents.some(d => ['chapter', 'storystage', 'phase', 'adventure', 'story', 'track', 'bonus'].includes(d.type) && (!stageDoc || (d.id !== stageDoc.id && !stageDoc.id.startsWith(d.id + ':'))));
  const stageSuggest = here ? ['Give me a hint for this stage 💡', 'What will I learn here?', 'Quiz me on this stage 🎯'] : [];
  if (intent === 'quiz' && qt.length <= 5) {
    const a = (opts.stage && !otherPlace && stageQuiz(device, opts.stage)) || (opts.stage && !otherPlace && stageQuiz(device, String(opts.stage).split(':')[0])) || quiz(device, track);
    if (a) return { answer: a, confident: true, docs: here && stageDoc ? [stageDoc] : [], suggest: [], stageDoc };
  }
  // vague "this stage" question -> answer about the stage on screen
  if (here && !otherPlace && isContextual(q) && !ents.some(d => d.type === 'concept') && qt.length <= 9 && !/(why|compare|difference|write|code|essay|story about|poem|translate)/i.test(q)) {
    return { answer: stageAnswer(stageDoc, live, intent, q), confident: true, docs: stageDoc ? [stageDoc] : [], suggest: stageSuggest, stageDoc };
  }
  // stage number reference: "stage 3" + current track
  const sm = norm(q).match(/\b(?:stage|level|mission|chapter) ?(\d)\b/);
  if (sm && track && !ents.some(d => d.type === 'chapter')) { const d = BYID.get(track + 'c' + sm[1]); if (d) ents.unshift(d); }
  // rank
  let ranked = bm25(qt);
  const boost = new Map();
  for (const e of ents) { boost.set(e.id, (boost.get(e.id) || 0) + 8); for (const [b] of NB.get(e.id) || []) boost.set(b, (boost.get(b) || 0) + 1.5); }
  if (track) for (const [b] of NB.get(track) || []) boost.set(b, (boost.get(b) || 0) + .6);
  if (stageDoc) { boost.set(stageDoc.id, (boost.get(stageDoc.id) || 0) + 3); for (const [b] of NB.get(stageDoc.id) || []) boost.set(b, (boost.get(b) || 0) + 1.2); }
  const seen = new Set(ranked.map(([d]) => d.id)); for (const e of ents) if (!seen.has(e.id)) ranked.push([e, 0]);
  ranked = ranked.map(([d, s]) => [d, s + (boost.get(d.id) || 0) + (intent === 'define' && d.type === 'concept' ? 2 : 0) + (intent === 'howto' && (d.type === 'chapter' || d.type === 'storystage') ? 1.5 : 0) - (d.type === 'detail' ? 1 : 0)]).sort((a, b) => b[1] - a[1]);
  let top = ranked.slice(0, 4).map(x => x[0]);
  if (stageDoc && !top.includes(stageDoc)) top = [stageDoc, ...top.slice(0, 3)];
  const best = ranked[0], second = ranked[1];
  const strongEntity = ents.length && best && ents.includes(best[0]);
  const qLen = qt.length;
  // FAQ / quiz-question near-exact matches
  const faqHit = best && (best[0].type === 'faq' || best[0].type === 'quiz') && best[1] > 7 && (!second || best[1] > second[1] * 1.25);
  let confident = false;
  if (strongEntity && (intent !== 'any' || qLen <= 4)) confident = true;
  else if (strongEntity && best[0].type === 'concept') confident = true;
  else if (faqHit) confident = true;
  else if (best && best[1] > 11 && qLen <= 7 && (!second || best[1] > second[1] * 1.5)) confident = true;
  // questions that clearly need reasoning beyond the KB
  if (/\b(why|compare|difference|vs|versus|should i|write (me|a|an|my)|code|essay|story about|poem|translate|calculate|news|today|weather)\b/i.test(q) && !faqHit) confident = confident && strongEntity && intent !== 'any' && qLen <= 6;
  const concepts = ents.filter(d => d.type === 'concept');
  if (concepts.length >= 2 && /\b(difference|compare|vs|versus|between|and)\b/i.test(q)) {
    const [a, b] = concepts; return { answer: `💡 ${a.title}: ${a.def}\n💡 ${b.title}: ${b.def}${a.ex ? '\n🌟 ' + a.ex : ''}`, confident: true, docs: [a, b], suggest: suggestFor(a) };
  }
  const trk = ents.find(d => d.type === 'track') || (intent === 'list' && track ? BYID.get(track) : null);
  if (trk && intent === 'list') {
    const st = (NB.get(trk.id) || []).filter(([, r]) => r === 'has_stage').map(([b]) => BYID.get(b)).filter(Boolean).sort((x, y) => x.stage - y.stage);
    const extra = (NB.get(trk.id) || []).filter(([, r]) => r === 'has_story' || r === 'has_project').map(([b]) => BYID.get(b)).filter(Boolean);
    return { answer: `🗺️ ${trk.title}:\n${st.map(d => `${d.stage}. ${d.title.split(' (')[0]}: ${d.game}`).join('\n')}\nPlus: ${extra.map(d => d.title).join(' and ')}.`, confident: true, docs: [trk], suggest: st[0] ? [`How do I play ${st[0].title.split(' (')[0]}?`] : [] };
  }
  let answer = null;
  if (best) { answer = answerFor(best[0], intent); if (answer === 'QUIZ') { const a = quiz(device, track); answer = a; confident = !!a; } }
  return { answer, confident: confident && !!answer, docs: top, suggest: best ? suggestFor(best[0]) : stageSuggest, stageDoc };
}
/** compact facts for the AI model (keeps prompts small) */
function context(docs, max = 1100) {
  let out = '';
  for (const d of docs) { const a = answerFor(d, 'any') || d.text; const line = `[${d.title}] ${String(a).replace(/\s+/g, ' ')}\n`; if (out.length + line.length > max) break; out += line; }
  return out.trim();
}
function graph(id) { const d = BYID.get(id); if (!d) return null; return { node: { id: d.id, type: d.type, title: d.title }, links: (NB.get(id) || []).slice(0, 40).map(([b, rel]) => ({ id: b, rel, title: (BYID.get(b) || {}).title })) }; }
function stats() { const c = {}; for (const d of KB.docs) c[d.type] = (c[d.type] || 0) + 1; return { version: KB.version, docs: KB.docs.length, edges: KB.edges.length, types: c }; }
module.exports = { ask, context, graph, stats, norm, isContextual };
