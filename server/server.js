// GamingHero backend: Applink Subscription + OTP + SMS integration.
// Zero dependencies. Needs Node.js 18 or newer.  Run:  node server/server.js
//
// What it does
//   - Web sign-up: phone number -> Applink OTP -> verified subscription (consent recorded)
//   - Subscription state mirrored locally, kept fresh by Applink's subscriber notifications
//   - SMS: welcome message, certificate alerts, and keyword replies (JOIN / STOP / STATUS / HELP)
//   - Unsubscribe in-app or by texting STOP
//   - Serves the game website itself, so one URL (ngrok or your server) runs everything
//
// APPLINK_MODE=mock runs without Applink (OTP is always 123456) for local testing.

'use strict';
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

// ---------------- config ----------------
function loadEnv(file) {
  if (!fs.existsSync(file)) return;
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}
loadEnv(path.join(__dirname, '.env'));

const CFG = {
  mode: (process.env.APPLINK_MODE || 'mock').toLowerCase(),           // 'live' or 'mock'
  appId: process.env.APPLINK_APP_ID || '',
  password: process.env.APPLINK_PASSWORD || '',
  base: (process.env.APPLINK_BASE_URL || 'https://api.applink.com.bd').replace(/\/$/, ''),
  port: Number(process.env.PORT || 8080),
  publicUrl: process.env.PUBLIC_URL || '',
  priceText: process.env.SUB_PRICE_TEXT || 'BDT 2 per day (+VAT)',
  shortcode: process.env.SMS_SHORTCODE || '',
  keyword: process.env.SMS_KEYWORD || '',
  smsEnabled: (process.env.SMS_ENABLED || 'true') === 'true',
  smsWelcome: (process.env.SMS_WELCOME || 'true') === 'true',
  adminKey: process.env.ADMIN_KEY || '',
  corsOrigins: (process.env.CORS_ORIGINS || '').split(',').map(s => s.trim()).filter(Boolean),
  webRoot: path.resolve(__dirname, '..'),
  dataFile: path.join(__dirname, 'data', 'db.json'),
};
if (CFG.mode === 'live' && (!CFG.appId || !CFG.password)) {
  console.error('APPLINK_MODE=live needs APPLINK_APP_ID and APPLINK_PASSWORD in server/.env');
  process.exit(1);
}

// ---------------- tiny JSON store ----------------
fs.mkdirSync(path.dirname(CFG.dataFile), { recursive: true });
let DB = { users: {}, bySub: {}, seen: {}, sms: [] };
try { DB = Object.assign(DB, JSON.parse(fs.readFileSync(CFG.dataFile, 'utf8'))); } catch (_) {}
let saveTimer = null;
function save() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    const tmp = CFG.dataFile + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(DB, null, 1));
    fs.renameSync(tmp, CFG.dataFile);
  }, 200);
}

// ---------------- helpers ----------------
const now = () => new Date().toISOString();
const token = () => crypto.randomBytes(24).toString('base64url');
const mask = (sub) => { const d = String(sub || '').replace(/\D/g, ''); return d ? '***' + d.slice(-3) : '***'; };
const ACTIVE = new Set(['REGISTERED', 'TRIAL']);
function log(...a) { console.log(new Date().toISOString().slice(11, 19), ...a); }

// Accepts 01XXXXXXXXX, 8801XXXXXXXXX, +8801XXXXXXXXX, 1XXXXXXXXX  ->  tel:8801XXXXXXXXX
function toTel(raw) {
  let d = String(raw || '').replace(/\D/g, '');
  if (d.startsWith('880')) d = d.slice(3);
  if (d.startsWith('0')) d = d.slice(1);
  if (!/^1[3-9]\d{8}$/.test(d)) return null;
  return 'tel:880' + d;
}
function safeEqual(a, b) {
  const x = Buffer.from(String(a || '')), y = Buffer.from(String(b || ''));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

// simple fixed-window rate limiter
const buckets = new Map();
function limited(key, max, windowMs) {
  const t = Date.now(); const b = buckets.get(key);
  if (!b || t > b.reset) { buckets.set(key, { n: 1, reset: t + windowMs }); return false; }
  b.n++; return b.n > max;
}

// ---------------- Applink client ----------------
const FRIENDLY = {
  E1313: 'Applink rejected our credentials. Check APPLINK_APP_ID and APPLINK_PASSWORD.',
  E1303: 'Applink blocked this server\'s IP. Add it to Allowed Host Addresses in the portal.',
  E1309: 'This Applink service is not enabled for the app yet.',
  E1343: 'This number is not whitelisted yet (test mode). Add it in the Applink portal.',
  E1301: 'This app is not approved for the operator yet.',
  E1850: 'That code is not correct. Please try again.',
  E1851: 'That code has expired. Please request a new one.',
  E1855: 'That code request is no longer valid. Please request a new one.',
  E1603: 'Applink is busy right now. Please try again in a moment.',
  E1318: 'Too many requests right now. Please wait a few seconds.',
  E1319: 'Daily message limit reached. Please try again tomorrow.',
};
const friendly = (r) => FRIENDLY[r && r.statusCode] || (r && r.statusDetail) || 'Something went wrong. Please try again.';

async function applink(p, body) {
  const payload = Object.assign({ applicationId: CFG.appId, password: CFG.password }, body);
  if (CFG.mode !== 'live') return mockApplink(p, payload);
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 15000);
  try {
    const res = await fetch(CFG.base + p, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json;charset=utf-8', Accept: 'application/json' },
      body: JSON.stringify(payload),
      signal: ctrl.signal,
    });
    const text = await res.text();
    let json; try { json = JSON.parse(text); } catch (_) { json = { statusCode: 'HTTP' + res.status, statusDetail: text.slice(0, 200) }; }
    log('applink', p, '->', json.statusCode, json.statusDetail || '');
    return json;
  } catch (e) {
    log('applink', p, 'network error:', e.cause ? e.cause.code || e.cause.message : e.message);
    return { statusCode: 'NETWORK', statusDetail: 'Could not reach Applink (' + (e.cause ? e.cause.code || e.message : e.message) + ')' };
  } finally { clearTimeout(timer); }
}

// mock mode: answers like the published samples. OTP is always 123456.
const mockRefs = new Map();
function mockApplink(p, b) {
  const ok = { version: '1.0', statusCode: 'S1000', statusDetail: 'Success' };
  log('[mock]', p);
  if (p === '/otp/request') { const ref = String(Date.now()) + Math.floor(Math.random() * 1e5); mockRefs.set(ref, b.subscriberId); return { ...ok, referenceNo: ref }; }
  if (p === '/otp/verify') {
    if (!mockRefs.has(b.referenceNo)) return { version: '1.0', statusCode: 'E1855', statusDetail: 'Invalid reference number' };
    if (b.otp !== '123456') return { version: '1.0', statusCode: 'E1850', statusDetail: 'Invalid OTP' };
    const sub = mockRefs.get(b.referenceNo); mockRefs.delete(b.referenceNo);
    return { ...ok, subscriptionStatus: 'REGISTERED', subscriberId: sub };
  }
  if (p === '/subscription/send') return { ...ok, subscriptionStatus: b.action === '1' ? 'REGISTERED' : 'UNREGISTERED' };
  if (p === '/subscription/query-base') return { ...ok, baseSize: String(Object.values(DB.users).filter(u => ACTIVE.has(u.status)).length) };
  if (p === '/subscription/getSubscriberChargingInfo') return { ...ok, destinationResponses: (b.subscriberIds || []).map(s => ({ subscriberId: s, subscriptionStatus: (DB.users[DB.bySub[s]] || {}).status || 'UNREGISTERED', statusCode: 'S1000' })) };
  if (p === '/sms/send') return { ...ok, requestId: 'MOCK' + Date.now(), destinationResponses: (b.destinationAddresses || []).map(a => ({ address: a, statusCode: 'S1000', statusDetail: 'Success' })) };
  return { version: '1.0', statusCode: 'E1309', statusDetail: 'not provisioned (mock)' };
}

async function sendSms(subscriberId, message) {
  if (!CFG.smsEnabled || !subscriberId) return null;
  const r = await applink('/sms/send', { version: '1.0', message, destinationAddresses: [subscriberId], deliveryStatusRequest: '1' });
  DB.sms.push({ at: now(), to: mask(subscriberId), status: r.statusCode, requestId: r.requestId || null });
  if (DB.sms.length > 500) DB.sms.splice(0, DB.sms.length - 500);
  save();
  return r;
}

// ---------------- user state ----------------
function upsertBySub(subscriberId, patch) {
  let tok = DB.bySub[subscriberId];
  if (!tok) { tok = token(); DB.bySub[subscriberId] = tok; DB.users[tok] = { subscriberId, createdAt: now(), events: [] }; }
  Object.assign(DB.users[tok], patch, { updatedAt: now() });
  save();
  return tok;
}
function publicUser(u) {
  return { status: u.status || 'UNREGISTERED', active: ACTIVE.has(u.status), phone: mask(u.subscriberId), since: u.consent ? u.consent.at : null, priceText: CFG.priceText };
}
function authUser(req) {
  const m = String(req.headers.authorization || '').match(/^Bearer\s+(.+)$/);
  return m && DB.users[m[1]] ? { tok: m[1], u: DB.users[m[1]] } : null;
}

// ---------------- OTP sessions (referenceNo never leaves the server) ----------------
const pending = new Map(); // pendingId -> { referenceNo, subscriberId, expires, tries }
setInterval(() => { const t = Date.now(); for (const [k, v] of pending) if (v.expires < t) pending.delete(k); }, 60000).unref();

// ---------------- HTTP plumbing ----------------
function send(res, code, obj, extra) {
  const body = JSON.stringify(obj);
  res.writeHead(code, Object.assign({ 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }, extra || {}));
  res.end(body);
}
const ACK = { statusCode: 'S1000', statusDetail: 'Success' };
function readJson(req, limit = 32 * 1024) {
  return new Promise((resolve) => {
    let size = 0; const chunks = [];
    req.on('data', c => { size += c.length; if (size > limit) { req.destroy(); resolve(null); } else chunks.push(c); });
    req.on('end', () => { try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}')); } catch (_) { resolve(null); } });
    req.on('error', () => resolve(null));
  });
}
function clientIp(req) {
  const sock = String(req.socket.remoteAddress || '').replace(/^::ffff:/, '');
  const fromProxy = sock === '127.0.0.1' || sock === '::1';
  const xff = String(req.headers['x-forwarded-for'] || '').split(',').map(x => x.trim()).filter(Boolean);
  // Only trust X-Forwarded-For from a local reverse proxy (Caddy / tunnel); use the entry the proxy added (last).
  return (fromProxy && xff.length) ? xff[xff.length - 1] : sock;
}
function cors(req, res) {
  const o = req.headers.origin;
  const okOrigin = o && CFG.corsOrigins.some(p => p === '*' || p === o || (p.includes('*') && new RegExp('^' + p.split('*').map(x => x.replace(/[.?+^$()[\]{}|\\/]/g, '\\$&')).join('[a-z0-9-]+') + '$').test(o)));
  if (okOrigin) {
    res.setHeader('Access-Control-Allow-Origin', o);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Account, ngrok-skip-browser-warning');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  }
}

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.ico': 'image/x-icon', '.txt': 'text/plain; charset=utf-8', '.md': 'text/plain; charset=utf-8' };
function serveStatic(req, res, pathname) {
  let rel = decodeURIComponent(pathname);
  if (rel.endsWith('/')) rel += 'index.html';
  const file = path.resolve(CFG.webRoot, '.' + rel);
  const blocked = !file.startsWith(CFG.webRoot + path.sep) || file.startsWith(path.join(CFG.webRoot, 'server')) || file.startsWith(path.join(CFG.webRoot, 'tools')) || /DEPLOY-ORACLE\.md$/.test(file) || /[\\/]\.(git|env)/.test(file);
  if (blocked) { res.writeHead(404); return res.end('Not found'); }
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) { res.writeHead(404); return res.end('Not found'); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    fs.createReadStream(file).pipe(res);
  });
}


// ---------------- leaderboards ----------------
// Boards: xp (total hero XP) + endless high scores for each arcade game. Weekly (Mon-Sun, Dhaka time) and all-time.
const LB_GAMES = { xp: 5e6, cs: 3e6, dc: 3e6, pr: 3e6, gd: 3e6 };
const LB_HEROES = new Set(['aegis', 'nightwatch', 'volt', 'phoenix', 'cipher', 'titan', 'frost', 'nova']);
const BAD_WORDS = ['fuck', 'shit', 'bitch', 'cunt', 'dick', 'porn', 'sex', 'nigg', 'fag', 'rape', 'magi', 'chod', 'khanki', 'bal'];
function weekId(t) {
  const d = new Date((t || Date.now()) + 6 * 3600e3);           // Asia/Dhaka (UTC+6)
  const day = (d.getUTCDay() + 6) % 7;                          // Monday = 0
  const mon = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - day));
  return mon.toISOString().slice(0, 10);
}
function cleanName(n) {
  n = String(n || '').normalize('NFKC').replace(/[^\p{L}\p{N} ._-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 18);
  if (n.length < 2) return null;
  const low = n.toLowerCase().replace(/[^a-z]/g, '');
  if (BAD_WORDS.some(w => low.includes(w))) return null;
  return n;
}
function cleanSchool(c) { c = String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12); return c.length >= 3 ? c : ''; }
const hashKey = k => crypto.createHash('sha256').update(String(k)).digest('hex');
function lbDb() { if (!DB.lb) DB.lb = { players: {}, rows: {} }; return DB.lb; }

// ---------------- routes ----------------
const routes = {
  'GET /health': async () => [200, { ok: true, mode: CFG.mode }],

  'GET /api/config': async () => [200, { mode: CFG.mode, priceText: CFG.priceText, shortcode: CFG.shortcode, keyword: CFG.keyword }],

  // Step 1: user types number and agrees to the charge -> Applink sends a PIN by SMS
  'POST /api/otp/request': async (req, b) => {
    if (!b) return [400, { error: 'Bad request.' }];
    const sub = toTel(b.phone);
    if (!sub) return [400, { error: 'Enter a valid Bangladeshi mobile number, e.g. 019XXXXXXXX.' }];
    if (b.consent !== true) return [400, { error: 'Please accept the subscription terms first.' }];
    const ip = clientIp(req);
    if (limited('otp-ip:' + ip, 10, 10 * 60e3) || limited('otp-sub:' + sub, 3, 10 * 60e3)) return [429, { error: 'Too many code requests. Please wait a few minutes.' }];
    const r = await applink('/otp/request', {
      subscriberId: sub,
      applicationMetaData: { client: 'WEBAPP', device: 'browser', os: String(req.headers['user-agent'] || 'web').slice(0, 60), appCode: CFG.publicUrl || 'https://gaminghero.app' },
    });
    if (r.statusCode !== 'S1000' || !r.referenceNo) return [502, { error: friendly(r), code: r.statusCode }];
    const id = token();
    pending.set(id, { referenceNo: r.referenceNo, subscriberId: sub, expires: Date.now() + 5 * 60e3, tries: 0 });
    log('otp requested for', mask(sub));
    return [200, { pending: id, phone: mask(sub), expiresIn: 300, mock: CFG.mode !== 'live' }];
  },

  // Step 2: user types the PIN -> Applink activates the subscription
  'POST /api/otp/verify': async (req, b) => {
    const p = b && pending.get(b.pending);
    if (!p || p.expires < Date.now()) return [400, { error: 'This code has expired. Please request a new one.', expired: true }];
    if (!/^\d{4,8}$/.test(String(b.otp || ''))) return [400, { error: 'Enter the code from the SMS.' }];
    if (++p.tries > 5) { pending.delete(b.pending); return [429, { error: 'Too many wrong tries. Please request a new code.', expired: true }]; }
    const r = await applink('/otp/verify', { referenceNo: p.referenceNo, otp: String(b.otp) });
    if (r.statusCode !== 'S1000') {
      const dead = ['E1851', 'E1855'].includes(r.statusCode);
      if (dead) pending.delete(b.pending);
      return [400, { error: friendly(r), code: r.statusCode, expired: dead }];
    }
    pending.delete(b.pending);
    const subscriberId = r.subscriberId || p.subscriberId;
    const status = String(r.subscriptionStatus || 'REGISTERED').toUpperCase();
    const tok = upsertBySub(subscriberId, { status, consent: { at: now(), channel: 'web-otp', priceText: CFG.priceText, ip: clientIp(req) } });
    coach.linkPhone(req, b, H, subscriberId); // connect this number to the signed-in name+email account
    log('subscribed', mask(subscriberId), status);
    if (ACTIVE.has(status) && CFG.smsWelcome) {
      sendSms(subscriberId, `Welcome to GamingHero PRO! All tracks and certificates are unlocked. ${CFG.priceText}. To stop, reply STOP${CFG.shortcode ? ' to ' + CFG.shortcode : ''} or unsubscribe in the app.`).catch(() => {});
    }
    return [200, { token: tok, user: publicUser(DB.users[tok]) }];
  },

  'GET /api/me': async (req) => {
    const a = authUser(req);
    if (!a) return [401, { error: 'Not subscribed on this device.' }];
    return [200, { user: publicUser(a.u) }];
  },

  'POST /api/unsubscribe': async (req) => {
    const a = authUser(req);
    if (!a) return [401, { error: 'Not subscribed on this device.' }];
    const r = await applink('/subscription/send', { subscriberId: a.u.subscriberId, action: '0' });
    if (r.statusCode !== 'S1000') return [502, { error: friendly(r), code: r.statusCode }];
    upsertBySub(a.u.subscriberId, { status: String(r.subscriptionStatus || 'UNREGISTERED').replace(/\.$/, '').toUpperCase() });
    log('unsubscribed (app)', mask(a.u.subscriberId));
    return [200, { user: publicUser(a.u) }];
  },

  // Game events that trigger an SMS (certificate earned, track finished)
  'POST /api/event': async (req, b) => {
    const a = authUser(req);
    if (!a || !ACTIVE.has(a.u.status)) return [401, { error: 'PRO subscription needed.' }];
    if (!b || !['cert', 'chapter'].includes(b.type)) return [400, { error: 'Bad event.' }];
    if (limited('evt:' + a.tok, 6, 24 * 3600e3)) return [200, { sms: false }];
    const name = String(b.name || '').replace(/[^\w .:'-]/g, '').slice(0, 40);
    a.u.events = (a.u.events || []).concat({ at: now(), type: b.type, name }).slice(-50); save();
    if (b.type !== 'cert') return [200, { sms: false }];
    const r = await sendSms(a.u.subscriberId, `Congratulations, hero! You earned the "${name}" certificate at GamingHero. Keep going, the city needs you.`);
    return [200, { sms: !!r && r.statusCode === 'S1000' }];
  },

  // ---------- Applink callbacks (always answer S1000) ----------
  'POST /applink/subscription': async (req, b) => {
    if (!b || !b.subscriberId || !b.status) return [200, ACK];
    if (CFG.mode === 'live' && (b.applicationId !== CFG.appId || !safeEqual(b.password, CFG.password))) { log('subscription notify rejected (bad app/password)'); return [200, ACK]; }
    const key = 'sub:' + b.subscriberId + ':' + b.status + ':' + b.timeStamp;
    if (DB.seen[key]) return [200, ACK];
    DB.seen[key] = 1;
    upsertBySub(b.subscriberId, { status: String(b.status).replace(/\.$/, '').toUpperCase(), frequency: b.frequency || null });
    log('subscription notify', mask(b.subscriberId), b.status);
    return [200, ACK];
  },

  'POST /applink/sms': async (req, b) => {
    if (!b || !b.sourceAddress || !b.requestId) return [200, ACK];
    if (CFG.mode === 'live' && b.applicationId !== CFG.appId) return [200, ACK];
    if (DB.seen['mo:' + b.requestId]) return [200, ACK];
    DB.seen['mo:' + b.requestId] = 1; save();
    // acknowledge first, work second
    setImmediate(() => handleMo(b).catch(e => log('MO error', e.message)));
    return [200, ACK];
  },

  'POST /applink/sms/report': async (req, b) => {
    if (b && b.requestId) { const s = DB.sms.find(x => x.requestId === b.requestId); if (s) { s.delivery = String(b.deliveryStatus || ''); save(); } }
    return [200, ACK];
  },

  // ---------- admin (for the demo) ----------

  // Leaderboard: submit a score. Players are anonymous: a random id + secret key created on the device.
  'POST /api/lb/submit': async (req, b) => {
    if (!b) return [400, { error: 'Bad request.' }];
    const pid = String(b.pid || ''), key = String(b.key || '');
    if (!/^[a-z0-9]{16,40}$/.test(pid) || key.length < 16 || key.length > 80) return [400, { error: 'Bad player id.' }];
    const game = String(b.game || ''); if (!(game in LB_GAMES)) return [400, { error: 'Unknown board.' }];
    const score = Math.floor(Number(b.score)); if (!Number.isFinite(score) || score < 0 || score > LB_GAMES[game]) return [400, { error: 'Score out of range.' }];
    const name = cleanName(b.name); if (!name) return [400, { error: 'Please choose another display name (2-18 letters).' }];
    const ip = clientIp(req);
    if (limited('lb-ip:' + ip, 60, 10 * 60e3) || limited('lb-pid:' + pid, 20, 60e3)) return [429, { error: 'Slow down a little.' }];
    const L = lbDb();
    const pl = L.players[pid];
    if (pl && pl.key !== hashKey(key)) return [403, { error: 'This player id belongs to someone else.' }];
    L.players[pid] = { key: hashKey(key), name, school: cleanSchool(b.school), hero: LB_HEROES.has(b.hero) ? b.hero : 'aegis', seen: now() };
    const rk = game + '|' + pid, wk = weekId();
    const row = L.rows[rk] || (L.rows[rk] = { pid, game, best: 0, wk: {} });
    let improved = false;
    if (score > row.best) { row.best = score; row.bestAt = now(); improved = true; }
    if (score > (row.wk[wk] || 0)) { row.wk[wk] = score; improved = true; }
    for (const w of Object.keys(row.wk)) if (w < weekId(Date.now() - 35 * 86400e3)) delete row.wk[w];   // keep ~5 weeks
    if (improved) save();
    return [200, { ok: true, improved, best: row.best, week: row.wk[wk] || 0 }];
  },

  // Leaderboard: top 50 + your own rank. ?game=cs&period=week|all&school=CODE&pid=...
  'GET /api/lb/top': async (req, b, url) => {
    const game = url.searchParams.get('game') || 'xp'; if (!(game in LB_GAMES)) return [400, { error: 'Unknown board.' }];
    const period = url.searchParams.get('period') === 'all' ? 'all' : 'week';
    const school = cleanSchool(url.searchParams.get('school'));
    const pid = String(url.searchParams.get('pid') || '');
    if (limited('lbq:' + clientIp(req), 120, 60e3)) return [429, { error: 'Slow down a little.' }];
    const L = lbDb(), wk = weekId();
    const list = [];
    for (const r of Object.values(L.rows)) {
      if (r.game !== game) continue;
      const p = L.players[r.pid]; if (!p) continue;
      if (school && p.school !== school) continue;
      const sc = period === 'all' ? r.best : (r.wk[wk] || 0);
      if (sc > 0) list.push({ pid: r.pid, name: p.name, school: p.school, hero: p.hero, score: sc });
    }
    list.sort((a, c) => c.score - a.score);
    const meIdx = list.findIndex(x => x.pid === pid);
    const strip = x => ({ name: x.name, school: x.school, hero: x.hero, score: x.score, me: x.pid === pid });
    return [200, { game, period, week: wk, school, total: list.length, top: list.slice(0, 50).map(strip), me: meIdx >= 0 ? Object.assign(strip(list[meIdx]), { rank: meIdx + 1 }) : null }];
  },

  'GET /api/admin/stats': async (req, b, url) => {
    if (!CFG.adminKey || !safeEqual(url.searchParams.get('key'), CFG.adminKey)) return [401, { error: 'Admin key required.' }];
    const base = await applink('/subscription/query-base', {});
    const users = Object.values(DB.users);
    return [200, {
      mode: CFG.mode,
      applinkBaseSize: base.statusCode === 'S1000' ? Number(base.baseSize) : null,
      applinkStatus: base.statusCode,
      local: { total: users.length, active: users.filter(u => ACTIVE.has(u.status)).length },
      users: users.map(u => ({ phone: mask(u.subscriberId), status: u.status, since: u.consent ? u.consent.at : u.createdAt, events: (u.events || []).length })),
      lastSms: DB.sms.slice(-10),
    }];
  },
};

// MO SMS keywords: JOIN / START, STOP / UNSUB / OFF, STATUS, HELP
async function handleMo(b) {
  const words = String(b.message || '').trim().toUpperCase().split(/\s+/);
  if (CFG.keyword && words[0] === CFG.keyword.toUpperCase()) words.shift();
  const cmd = words[0] || 'HELP';
  const sub = b.sourceAddress;
  const u = DB.users[DB.bySub[sub]];
  log('MO from', mask(sub), 'cmd', cmd);
  if (['STOP', 'UNSUB', 'OFF', 'CANCEL'].includes(cmd)) {
    const r = await applink('/subscription/send', { subscriberId: sub, action: '0' });
    upsertBySub(sub, { status: String(r.subscriptionStatus || 'UNREGISTERED').replace(/\.$/, '').toUpperCase() });
    await sendSms(sub, 'You have unsubscribed from GamingHero PRO. You will not be charged again. Free missions are still open for you.');
  } else if (['JOIN', 'START', 'PRO', 'REG'].includes(cmd)) {
    const r = await applink('/subscription/send', { subscriberId: sub, action: '1' });
    const status = String(r.subscriptionStatus || '').replace(/\.$/, '').toUpperCase();
    upsertBySub(sub, { status, consent: { at: now(), channel: 'sms-mo', priceText: CFG.priceText } });
    if (ACTIVE.has(status) || status === 'REG_PENDING') await sendSms(sub, `Welcome to GamingHero PRO (${CFG.priceText}). Open ${CFG.publicUrl || 'the app'} and log in with this number. Reply STOP to cancel.`);
  } else if (cmd === 'STATUS') {
    await sendSms(sub, u && ACTIVE.has(u.status) ? `Your GamingHero PRO is active (${CFG.priceText}). Reply STOP to cancel.` : 'You are not subscribed to GamingHero PRO. Reply JOIN to subscribe.');
  } else {
    await sendSms(sub, `GamingHero: reply JOIN to get PRO (${CFG.priceText}), STATUS to check, STOP to cancel. Play at ${CFG.publicUrl || 'our website'}.`);
  }
}

// ---------- AI Coach "Aria": knowledge base + AI (keys in server/ai.env) and name+email accounts ----------
const coach = require('./coach');
const H = { get DB() { return DB; }, save, authUser, ACTIVE, clientIp, limited, log };
Object.assign(routes, coach.routes(H));

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  cors(req, res);
  if (req.method === 'OPTIONS') { res.writeHead(204); return res.end(); }
  // Applink callbacks: allow any origin, so a URL check from the portal page is not blocked by the browser
  if (url.pathname.startsWith('/applink/')) {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  }
  if (req.method === 'OPTIONS') { res.writeHead(204); return res.end(); }
  const route = routes[req.method + ' ' + url.pathname];
  if (route) {
    const isCallback = url.pathname.startsWith('/applink/');
    if (isCallback && limited('cb:' + clientIp(req), 300, 60e3)) return send(res, 200, ACK);
    const body = req.method === 'POST' ? await readJson(req) : null;
    try {
      const [code, obj] = await route(req, body, url);
      return send(res, code, obj);
    } catch (e) {
      log('error', url.pathname, e.message);
      return send(res, isCallback ? 200 : 500, isCallback ? ACK : { error: 'Server error. Please try again.' });
    }
  }
  if ((req.method === 'GET' || req.method === 'HEAD') && url.pathname.startsWith('/applink/')) return send(res, 200, ACK);
  if (req.method === 'GET' || req.method === 'HEAD') return serveStatic(req, res, url.pathname);
  send(res, 404, { error: 'Not found' });
});

server.listen(CFG.port, process.env.HOST || '0.0.0.0', () => {
  log(`GamingHero backend on http://localhost:${CFG.port}  mode=${CFG.mode}${CFG.mode !== 'live' ? '  (mock: OTP is 123456)' : ''}`);
  log('Applink callback URLs to register in the portal (use your public HTTPS address):');
  log('  Subscription notification:  /applink/subscription');
  log('  SMS receive (MO):           /applink/sms');
  log('  SMS delivery report:        /applink/sms/report');
  const cc = coach.config();
  log(`Aria AI Coach: knowledge base ${cc.kb.docs} items, ${cc.kb.edges} links · AI ${cc.groq || cc.openrouter ? 'ON' : 'OFF (add keys to server/ai.env)'}  groq=${cc.groq ? cc.groqModel : 'no key'}  openrouter=${cc.openrouter ? cc.orModel : 'no key'}`);
});
