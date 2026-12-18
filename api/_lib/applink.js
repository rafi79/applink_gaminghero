// Banglalink Applink for Vercel + Supabase: OTP sign-up, PRO subscription, SMS, callbacks, leaderboard.
// Applink only accepts calls from the IP in "Allowed Host Address". Vercel has no fixed IP, so calls can go
// through a static-IP proxy: set APPLINK_PROXY_URL (e.g. Fixie, QuotaGuard, or your own small proxy).
'use strict';
const crypto = require('node:crypto');
const http = require('node:http'), https = require('node:https'), tls = require('node:tls'), net = require('node:net');
const { sb, q } = require('./supa');

// Read a setting and drop stray spaces / quotes that sneak in when pasting into Vercel.
const env = (k, d) => { const v = String(process.env[k] == null ? '' : process.env[k]).trim().replace(/^["']|["']$/g, '').trim(); return v === '' ? (d || '') : v; };
// Accept the proxy URL with or without its scheme, e.g. Fixie shows "fixie:PASS@host:1080" (no socks5://).
function fixProxy(v) {
  if (!v) return '';
  if (!/^[a-z0-9+.-]+:\/\//i.test(v)) v = (/:1080\/?$/.test(v) || /socks|usefixie/i.test(v) ? 'socks5://' : 'http://') + v;
  try { const u = new URL(v); return u.hostname ? v : ''; } catch (_) { return ''; }
}
const proxyInfo = v => { try { const u = new URL(v); return u.protocol.replace(':', '') + '://' + u.hostname + ':' + (u.port || (u.protocol.startsWith('socks') ? 1080 : 80)); } catch (_) { return 'invalid'; } };
const CFG = {
  mode: env('APPLINK_MODE').toLowerCase(),             // 'live', 'mock', or '' (= Applink off)
  appId: env('APPLINK_APP_ID', ''),
  password: String(process.env.APPLINK_PASSWORD || '').replace(/^\s+|\s+$/g, ''), // only spaces trimmed: a password may start or end with ' or "
  base: (env('APPLINK_BASE_URL', 'https://api.applink.com.bd')).replace(/\/$/, ''),
  proxy: fixProxy(env('APPLINK_PROXY_URL', '')),
  publicUrl: env('PUBLIC_URL', ''),
  priceText: env('SUB_PRICE_TEXT', 'BDT 2 per day (+VAT)'),
  shortcode: env('SMS_SHORTCODE', ''),
  keyword: env('SMS_KEYWORD', ''),
  smsEnabled: (env('SMS_ENABLED', 'true')) === 'true',
  smsWelcome: (env('SMS_WELCOME', 'true')) === 'true',
  adminKey: env('ADMIN_KEY', ''),
  cronSecret: env('CRON_SECRET', ''),
};
const enabled = () => CFG.mode === 'mock' || (CFG.mode === 'live' && !!CFG.appId && !!CFG.password);
const ACTIVE = new Set(['REGISTERED', 'TRIAL']);
const now = () => new Date().toISOString();
const token = () => crypto.randomBytes(24).toString('base64url');
const mask = (sub) => { const d = String(sub || '').replace(/\D/g, ''); return d ? '***' + d.slice(-3) : '***'; };
const log = (...a) => console.log('[applink]', ...a);
function toTel(raw) {
  let d = String(raw || '').replace(/\D/g, '');
  if (d.startsWith('880')) d = d.slice(3);
  if (d.startsWith('0')) d = d.slice(1);
  if (!/^1[3-9]\d{8}$/.test(d)) return null;
  return 'tel:880' + d;
}
function safeEqual(a, b) { const x = Buffer.from(String(a || '')), y = Buffer.from(String(b || '')); return x.length === y.length && crypto.timingSafeEqual(x, y); }
const RL = new Map();
function limited(key, max, ms) { const t = Date.now(); let e = RL.get(key); if (!e || t > e.reset) { e = { n: 0, reset: t + ms }; RL.set(key, e); } e.n++; if (RL.size > 5000) RL.clear(); return e.n > max; }
const clientIp = req => String(req.headers['x-real-ip'] || String(req.headers['x-forwarded-for'] || '').split(',')[0] || '').trim();

// ---------- HTTPS POST, optionally through an HTTP CONNECT proxy (no npm packages) ----------
function postJson(urlStr, payload, timeoutMs, method) {
  return new Promise((resolve, reject) => {
    const u = new URL(urlStr); const body = JSON.stringify(payload); const port = Number(u.port || 443);
    let done = false; const fail = e => { if (!done) { done = true; reject(e); } };
    const timer = setTimeout(() => fail(Object.assign(new Error('timeout'), { code: 'ETIMEDOUT' })), timeoutMs);
    const send = (sock) => {
      const opts = { method: method || 'POST', hostname: u.hostname, port, path: u.pathname + u.search, servername: u.hostname,
        headers: method === 'GET' ? { Accept: 'application/json' } : { 'Content-Type': 'application/json;charset=utf-8', Accept: 'application/json', 'Content-Length': Buffer.byteLength(body) } };
      if (sock) { opts.createConnection = () => sock; } // no agent option: Node must use this tunnelled socket
      const r = https.request(opts, res => { const ch = []; res.on('data', c => ch.push(c)); res.on('end', () => { clearTimeout(timer); done = true; resolve({ status: res.statusCode, text: Buffer.concat(ch).toString('utf8') }); }); });
      r.on('error', fail); r.end(method === 'GET' ? undefined : body);
    };
    if (!CFG.proxy) return send(null);
    const p = new URL(CFG.proxy);
    if (/^socks5h?:$/.test(p.protocol)) return socks5(p, u.hostname, port).then(sock => {
      const t = tls.connect({ socket: sock, servername: u.hostname }); t.on('error', fail); t.once('secureConnect', () => send(t));
    }, e => { e.where = e.where || 'proxy'; fail(e); });
    const hdr = { Host: u.hostname + ':' + port };
    if (p.username) hdr['Proxy-Authorization'] = 'Basic ' + Buffer.from(decodeURIComponent(p.username) + ':' + decodeURIComponent(p.password)).toString('base64');
    const cr = http.request({ host: p.hostname, port: Number(p.port || 80), method: 'CONNECT', path: u.hostname + ':' + port, headers: hdr });
    cr.on('connect', (res, socket) => {
      if (res.statusCode !== 200) { socket.destroy(); return fail(Object.assign(new Error('proxy said ' + res.statusCode), { code: 'PROXY' + res.statusCode })); }
      const t = tls.connect({ socket, servername: u.hostname }); t.on('error', fail); t.once('secureConnect', () => send(t));
    });
    cr.on('error', e => { e.where = 'proxy'; fail(e); }); cr.end();
  });
}

// SOCKS5 with username/password (RFC 1928 + 1929), e.g. Fixie SOCKS: socks5://fixie:PASS@xxx.usefixie.com:1080
function socks5(p, host, port) {
  return new Promise((resolve, reject) => {
    const user = Buffer.from(decodeURIComponent(p.username || '')), pass = Buffer.from(decodeURIComponent(p.password || ''));
    const sock = net.connect(Number(p.port || 1080), p.hostname);
    let step = 0, buf = Buffer.alloc(0);
    const bad = m => { sock.destroy(); reject(Object.assign(new Error('SOCKS: ' + m), { code: 'SOCKS' })); };
    sock.on('error', reject);
    sock.on('connect', () => sock.write(Buffer.from(user.length ? [5, 1, 2] : [5, 1, 0])));
    const onData = d => {
      buf = Buffer.concat([buf, d]);
      if (step === 0) {
        if (buf.length < 2) return; const m = buf[1]; buf = buf.slice(2);
        if (m === 2) { step = 1; sock.write(Buffer.concat([Buffer.from([1, user.length]), user, Buffer.from([pass.length]), pass])); }
        else if (m === 0) { step = 2; connectReq(); } else return bad('no accepted auth method');
      }
      if (step === 1) { if (buf.length < 2) return; if (buf[1] !== 0) return bad('wrong username or password'); buf = buf.slice(2); step = 2; connectReq(); }
      if (step === 3) {
        if (buf.length < 5) return; if (buf[1] !== 0) return bad('connect failed (code ' + buf[1] + ')');
        const len = buf[3] === 1 ? 10 : buf[3] === 4 ? 22 : 7 + buf[4]; if (buf.length < len) return;
        sock.removeListener('data', onData); if (buf.length > len) sock.unshift(buf.slice(len)); resolve(sock);
      }
    };
    function connectReq() { const h = Buffer.from(host); step = 3; sock.write(Buffer.concat([Buffer.from([5, 1, 0, 3, h.length]), h, Buffer.from([port >> 8, port & 255])])); }
    sock.on('data', onData);
  });
}

// ---------- Applink client ----------
const FRIENDLY = {
  E1325: 'Applink did not accept the number format.',
  E1313: 'Applink rejected our credentials. Check APPLINK_APP_ID and APPLINK_PASSWORD.',
  E1303: 'Applink blocked our server address. The proxy IP must be in Allowed Host Addresses in the portal.',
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
const friendly = (r) => {
  const base = FRIENDLY[r && r.statusCode] || (r && r.statusDetail) || 'Something went wrong. Please try again.';
  // add Applink's own words for setup problems, so the real reason is visible
  const det = r && r.statusDetail && FRIENDLY[r.statusCode] && !/^E18/.test(r.statusCode) ? String(r.statusDetail).slice(0, 120) : '';
  return det && det !== base ? `${base} [${r.statusCode}: ${det}]` : base;
};

async function applink(p, body) {
  const payload = Object.assign({ applicationId: CFG.appId, password: CFG.password }, body);
  if (CFG.mode !== 'live') return mockApplink(p, payload);
  try {
    const r = await postJson(CFG.base + p, payload, 9000); // answer before the page gives up (12 s)
    let json; try { json = JSON.parse(r.text); } catch (_) { json = { statusCode: 'HTTP' + r.status, statusDetail: r.text.slice(0, 200) }; }
    log(p, '->', json.statusCode, json.statusDetail || '');
    return json;
  } catch (e) {
    log(p, 'network error:', e.code || e.message);
    const at = e.where === 'proxy' ? ' at the proxy ' + proxyInfo(CFG.proxy) : '';
    const why = e.code === 'SOCKS' ? 'proxy login failed, check APPLINK_PROXY_URL' : e.code === 'ETIMEDOUT' ? 'timed out' : (e.code || e.message);
    return { statusCode: 'NETWORK', statusDetail: 'Could not reach Applink (' + why + at + '). Please try again.' };
  }
}
// mock mode: like the published samples. The OTP is always 123456.
function mockApplink(p, b) {
  const ok = { version: '1.0', statusCode: 'S1000', statusDetail: 'Success' };
  if (p === '/otp/request') return { ...ok, referenceNo: String(Date.now()) + Math.floor(Math.random() * 1e5) };
  if (p === '/otp/verify') return b.otp === '123456' ? { ...ok, subscriptionStatus: 'REGISTERED' } : { version: '1.0', statusCode: 'E1850', statusDetail: 'Invalid OTP' };
  if (p === '/subscription/send') return { ...ok, subscriptionStatus: b.action === '1' ? 'REGISTERED' : 'UNREGISTERED' };
  if (p === '/subscription/query-base') return { ...ok, baseSize: '0' };
  if (p === '/subscription/getSubscriberChargingInfo') return { ...ok, destinationResponses: (b.subscriberIds || []).map(id => ({ subscriberId: id, subscriptionStatus: 'REGISTERED', lastChargedDate: new Date().toISOString().slice(0, 19).replace('T', ' '), lastChargedAmount: '2.00 BDT', numberType: 'prepaid', statusCode: 'S1000', statusDetail: 'Success' })) };
  if (p === '/sms/send') return { ...ok, requestId: 'MOCK' + Date.now(), destinationResponses: (b.destinationAddresses || []).map(a => ({ address: a, statusCode: 'S1000' })) };
  return { version: '1.0', statusCode: 'E1309', statusDetail: 'not provisioned (mock)' };
}

// ---------- storage (Supabase) ----------
// Storage. gh_subs = our mirror of AppLink's subscription state (one row per subscriber).
// Every change also goes to gh_sub_events, and every opt-in to gh_consents (see supabase/subscriptions-v2.sql).
const NEWCOLS = ['account_id', 'status_source', 'status_at', 'last_charged_at', 'last_charged_amount', 'number_type', 'phone_mask', 'last_check_code', 'subscribed_at', 'unsubscribed_at'];
let v2 = true; // false if the v2 SQL has not been run yet: then only the old columns are written
const S = {
  async bySub(sub) { const r = await sb(`gh_subs?sub=eq.${q(sub)}&select=*&limit=1`); return r && r[0] || null; },
  async byToken(tok) { if (!tok) return null; const r = await sb(`gh_subs?token=eq.${q(tok)}&select=*&limit=1`); return r && r[0] || null; },
  // patch: fields to save. meta: { source, event, detail, accountId, phoneMask }
  async upsert(sub, patch, meta) {
    meta = meta || {};
    const cur = await S.bySub(sub);
    const row = Object.assign({}, patch);
    if (row.status) {
      row.status_at = now(); row.status_source = meta.source || 'app';
      if (ACTIVE.has(row.status) && (!cur || !cur.subscribed_at || (cur.status && !ACTIVE.has(cur.status)))) row.subscribed_at = now();
      if (row.status === 'UNREGISTERED' && (!cur || cur.status !== 'UNREGISTERED')) row.unsubscribed_at = now();
    }
    if (meta.accountId) row.account_id = meta.accountId;
    if (meta.phoneMask) row.phone_mask = meta.phoneMask;
    const write = async body => cur
      ? (await sb(`gh_subs?sub=eq.${q(sub)}`, { method: 'PATCH', body: Object.assign({}, body, { updated_at: now() }), prefer: 'return=representation' }))[0]
      : (await sb('gh_subs?on_conflict=sub', { method: 'POST', body: Object.assign({ sub, token: token() }, body), prefer: 'resolution=merge-duplicates,return=representation' }))[0];
    let out;
    try { out = await write(v2 ? row : stripNew(row)); }
    catch (e) { if (v2 && (e.code === 'PGRST204' || /column/i.test(e.message))) { v2 = false; log('subscriptions-v2.sql not run yet: using old columns'); out = await write(stripNew(row)); } else throw e; }
    if (meta.event || (patch.status && (!cur || cur.status !== patch.status))) S.event(sub, meta.event || meta.source || 'update', cur && cur.status, patch.status || (cur && cur.status), meta.detail);
    return out;
  },
  event(sub, event, from, to, detail) { if (!v2) return; sb('gh_sub_events', { method: 'POST', body: { sub, event, status_from: from || null, status_to: to || null, detail: detail ? String(detail).slice(0, 200) : null } }).catch(() => {}); },
  consent(row) { if (!v2) return Promise.resolve(); return sb('gh_consents', { method: 'POST', body: row }).catch(e => log('consent not saved', e.message)); },
  async seen(k) { const r = await sb('gh_seen?on_conflict=k', { method: 'POST', body: { k }, prefer: 'resolution=ignore-duplicates,return=representation' }); return !(r && r.length); },
  async smsLog(row) { await sb('gh_sms', { method: 'POST', body: row }).catch(() => {}); },
};
function stripNew(o) { const c = Object.assign({}, o); for (const k of NEWCOLS) delete c[k]; return c; }

async function sendSms(sub, message) {
  if (!CFG.smsEnabled || !sub) return null;
  const r = await applink('/sms/send', { version: '1.0', message, destinationAddresses: [sub], deliveryStatusRequest: '1' });
  const d = Array.isArray(r.destinationResponses) ? r.destinationResponses[0] : null;
  const st = d && d.statusCode ? d.statusCode : r.statusCode; // the per-number result is the one that counts
  if (st !== 'S1000') log('sms not sent', mask(sub), st, (d && d.statusDetail) || r.statusDetail || '');
  // a delivery report may refer to the requestId or the messageId, so keep both
  const ids = [r.requestId, d && d.messageId].filter(Boolean).filter((x, i, a) => a.indexOf(x) === i).join('|');
  await S.smsLog({ to_mask: mask(sub), status: st, request_id: ids || null });
  return r;
}
const statusOf = s => String(s || '').replace(/\.$/, '').toUpperCase();
// Subscription lifecycle (Applink docs): INITIAL, REG_PENDING, TRIAL, REGISTERED, UNREGISTERED, TEMPORARY_BLOCKED
// Per Applink's own guide: REG_PENDING = wait for the notification; INITIAL / UNREGISTERED = show re-subscribe (fresh opt-in).
const PENDING = new Set(['REG_PENDING', 'PENDING', 'PENDING_CHARGE', 'PENDING CHARGE']);
const NOTE = {
  INITIAL: 'Banglalink did not start this subscription. Please tap SUBSCRIBE AGAIN to get a new code.',
  REG_PENDING: 'Banglalink is trying to charge your first day. Make sure you have at least BDT 3 balance, then tap CHECK AGAIN.',
  TEMPORARY_BLOCKED: 'Your daily charge failed (low balance?). Recharge and PRO will start again automatically.',
  UNREGISTERED: 'This number is not subscribed. Tap SUBSCRIBE AGAIN to get PRO.',
  TRIAL: 'You are on a free trial.',
};
// Applink may return a private subscriber id (not the real number), so show the number the student typed.
function publicUser(u) { const st = u.status || 'UNREGISTERED'; const ch = Object.assign({}, (u.consent && u.consent.charge) || {}, u.last_charged_at ? { lastChargedDate: u.last_charged_at, lastChargedAmount: u.last_charged_amount } : {}, u.last_check_code ? { lastResult: u.last_check_code } : {}, u.status_at ? { checkedAt: u.status_at } : {});
  // Docs: INITIAL = "request might not be completed ... not even the charging call is made". If it stays that way, start again.
  const since = Date.parse((u.consent && u.consent.at) || u.updated_at || 0) || 0;
  const stuck = PENDING.has(st) && Date.now() - since > 30 * 60e3;
  const checkErr = ch.lastResult && ch.lastResult !== 'S1000' ? ch.lastResult : '';
  const note = stuck ? 'This request did not finish at Banglalink. Please tap SUBSCRIBE AGAIN to get a new code.' : (NOTE[st] || '');
  return { status: st, active: ACTIVE.has(st), pending: PENDING.has(st), stuck, blocked: st === 'TEMPORARY_BLOCKED', note, checkError: checkErr ? (FRIENDLY[checkErr] ? `${checkErr}: ${FRIENDLY[checkErr]}` : checkErr + (ch.lastDetail ? ': ' + ch.lastDetail : '')) : '',
    phone: u.phone_mask || (u.consent && u.consent.phone) || mask(u.sub), since: u.subscribed_at || (u.consent ? u.consent.at : null), source: u.status_source || null, priceText: CFG.priceText,
    lastCharged: ch.lastChargedDate ? { date: ch.lastChargedDate, amount: ch.lastChargedAmount || '' } : null, checkedAt: ch.checkedAt || null }; }
// Ask Applink for the real, current status (POST /subscription/getSubscriberChargingInfo). Works even if a notification was missed.
async function refreshSub(u, force, source) {
  if (!u || !enabled() || !u.sub) return u;
  const last = Date.parse(u.status_at || (u.consent && u.consent.charge && u.consent.charge.checkedAt) || 0) || 0;
  const wait = PENDING.has(u.status) || u.status === 'TEMPORARY_BLOCKED' ? 8e3 : 6 * 3600e3;
  if (!force && Date.now() - last < wait) return u;
  if (limited('chk:' + u.sub, 6, 60e3)) return u;
  // subscriberId is opaque (masked): send it back exactly as Applink gave it.
  const r = await applink('/subscription/getSubscriberChargingInfo', { subscriberIds: [String(u.sub).trim()] });
  const x = r && Array.isArray(r.destinationResponses) ? r.destinationResponses[0] : null;
  const d = x || null, used = '';
  const consent = Object.assign({}, u.consent || {});
  consent.charge = Object.assign({}, consent.charge || {}, { checkedAt: now(), lastResult: (d && d.statusCode) || (r && r.statusCode) || '', lastDetail: String((d && d.statusDetail) || (r && r.statusDetail) || '').slice(0, 120) }, used ? { idForm: used } : {});
  const patch = { consent, last_check_code: (d && d.statusCode) || (r && r.statusCode) || null };
  if (d && d.statusCode === 'S1000' && d.subscriptionStatus) {
    patch.status = statusOf(d.subscriptionStatus);
    if (d.lastChargedDate) { consent.charge.lastChargedDate = d.lastChargedDate; patch.last_charged_at = d.lastChargedDate; }
    if (d.lastChargedAmount) { consent.charge.lastChargedAmount = d.lastChargedAmount; patch.last_charged_amount = d.lastChargedAmount; }
    if (d.numberType) { consent.charge.numberType = d.numberType; patch.number_type = d.numberType; }
    if (patch.status !== u.status) log('charging info', mask(u.sub), u.status, '->', patch.status, d.lastChargedAmount || '');
  } else log('charging info failed', mask(u.sub), r && r.statusCode, r && r.statusDetail);
  try { return await S.upsert(u.sub, patch, { source: source || 'check', event: patch.status && patch.status !== u.status ? (source || 'check') : null, detail: patch.last_check_code }); } catch (_) { return u; }
}
async function authUser(req) { const m = String(req.headers.authorization || '').match(/^Bearer\s+([\w-]{20,80})$/); return m ? S.byToken(m[1]) : null; }
const accToken = (req, b) => String(req.headers['x-account'] || (b && b.acct) || '').replace(/[^\w-]/g, '').slice(0, 80);
const ACK = { statusCode: 'S1000', statusDetail: 'Success' };
// Applink's checklist: acknowledge callbacks before doing real work. On Vercel this keeps the work running after the reply.
function later(work) {
  try { const ctx = globalThis[Symbol.for('@vercel/request-context')]; const c = ctx && ctx.get && ctx.get(); if (c && typeof c.waitUntil === 'function') { c.waitUntil(work().catch(e => log('callback work failed', e.message))); return null; } } catch (_) {}
  return work().catch(e => log('callback work failed', e.message)); // fallback: finish before replying
}
const off = [503, { error: 'Banglalink sign-up is not switched on yet.' }];

// ---------- leaderboard helpers ----------
const LB_GAMES = { xp: 5e6, cs: 3e6, dc: 3e6, pr: 3e6, gd: 3e6 };
const LB_HEROES = new Set(['aegis', 'nightwatch', 'volt', 'phoenix', 'cipher', 'titan', 'frost', 'nova']);
const BAD_WORDS = ['fuck', 'shit', 'bitch', 'cunt', 'dick', 'porn', 'sex', 'nigg', 'fag', 'rape', 'magi', 'chod', 'khanki', 'bal'];
function weekId(t) { const d = new Date((t || Date.now()) + 6 * 3600e3); const day = (d.getUTCDay() + 6) % 7; return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - day)).toISOString().slice(0, 10); }
function cleanName(n) { n = String(n || '').normalize('NFKC').replace(/[^\p{L}\p{N} ._-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 18); if (n.length < 2) return null; const low = n.toLowerCase().replace(/[^a-z]/g, ''); return BAD_WORDS.some(w => low.includes(w)) ? null : n; }
function cleanSchool(c) { c = String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12); return c.length >= 3 ? c : ''; }
const hashKey = k => crypto.createHash('sha256').update(String(k)).digest('hex');

// ---------- routes ----------
const R = {
  'GET config': async () => [200, { mode: enabled() ? CFG.mode : 'off', priceText: CFG.priceText, shortcode: CFG.shortcode, keyword: CFG.keyword,
    // setup help (names only, never values)
    setup: enabled() ? 'ok' : !CFG.mode ? 'APPLINK_MODE is not set for this deployment (add it in Vercel for Production, then Redeploy)'
      : !['mock', 'live'].includes(CFG.mode) ? 'APPLINK_MODE must be mock or live' : 'live mode needs APPLINK_APP_ID and APPLINK_PASSWORD',
    proxy: CFG.proxy ? proxyInfo(CFG.proxy) : (env('APPLINK_PROXY_URL') ? 'invalid APPLINK_PROXY_URL' : 'none') }],

  'POST otp-request': async (req, b) => {
    if (!enabled()) return off;
    if (!b) return [400, { error: 'Bad request.' }];
    const sub = toTel(b.phone);
    if (!sub) return [400, { error: 'Enter a valid Bangladeshi mobile number, e.g. 019XXXXXXXX.' }];
    if (b.consent !== true) return [400, { error: 'Please accept the subscription terms first.' }];
    if (limited('otp-ip:' + clientIp(req), 10, 10 * 60e3)) return [429, { error: 'Too many code requests. Please wait a few minutes.' }];
    const since = new Date(Date.now() - 10 * 60e3).toISOString();
    const recent = await sb(`gh_pending?sub=eq.${q(sub)}&created_at=gt.${q(since)}&select=id`);
    if (recent && recent.length >= 3) return [429, { error: 'Too many code requests. Please wait a few minutes.' }];
    const r = await applink('/otp/request', { subscriberId: sub, applicationMetaData: { client: 'WEBAPP', device: 'browser', os: String(req.headers['user-agent'] || 'web').slice(0, 60), appCode: CFG.publicUrl || 'https://gaminghero.app' } });
    if (r.statusCode !== 'S1000' || !r.referenceNo) return [400, { error: friendly(r), code: r.statusCode }];
    const id = token();
    await sb('gh_pending', { method: 'POST', body: { id, reference_no: r.referenceNo, sub, expires_at: new Date(Date.now() + 5 * 60e3).toISOString() } });
    sb(`gh_pending?created_at=lt.${q(new Date(Date.now() - 86400e3).toISOString())}`, { method: 'DELETE' }).catch(() => {});
    return [200, { pending: id, phone: mask(sub), expiresIn: 300, mock: CFG.mode !== 'live' }];
  },

  'POST otp-verify': async (req, b) => {
    if (!enabled()) return off;
    const id = String(b && b.pending || '').replace(/[^\w-]/g, '').slice(0, 64);
    const rows = id ? await sb(`gh_pending?id=eq.${q(id)}&select=*`) : [];
    const p = rows && rows[0];
    if (!p || p.used || Date.parse(p.expires_at) < Date.now()) return [400, { error: 'This code has expired. Please request a new one.', expired: true }];
    if (!/^\d{4,8}$/.test(String(b.otp || ''))) return [400, { error: 'Enter the code from the SMS.' }];
    if (p.tries >= 5) { await sb(`gh_pending?id=eq.${q(id)}`, { method: 'PATCH', body: { used: true } }); return [429, { error: 'Too many wrong tries. Please request a new code.', expired: true }]; }
    await sb(`gh_pending?id=eq.${q(id)}`, { method: 'PATCH', body: { tries: p.tries + 1 } });
    const r = await applink('/otp/verify', { referenceNo: p.reference_no, otp: String(b.otp) });
    if (r.statusCode !== 'S1000') {
      const dead = ['E1851', 'E1855'].includes(r.statusCode);
      if (dead) await sb(`gh_pending?id=eq.${q(id)}`, { method: 'PATCH', body: { used: true } });
      return [400, { error: friendly(r), code: r.statusCode, expired: dead }];
    }
    await sb(`gh_pending?id=eq.${q(id)}`, { method: 'PATCH', body: { used: true } });
    const sub = r.subscriberId || p.sub;
    const status = statusOf(r.subscriptionStatus || 'REGISTERED');
    const accTok = accToken(req, b); let accountId = null;
    if (accTok) { const t = await sb(`gh_tokens?token=eq.${q(accTok)}&select=account_id&limit=1`).catch(() => null); if (t && t[0]) accountId = t[0].account_id; }
    const u = await S.upsert(sub, { status, consent: { at: now(), channel: 'web-otp', priceText: CFG.priceText, ip: clientIp(req), phone: mask(p.sub) } },
      { source: 'otp', event: 'otp_verified', accountId, phoneMask: mask(p.sub), detail: 'subscriptionStatus ' + status });
    await S.consent({ sub, account_id: accountId, channel: 'web-otp', price_text: CFG.priceText, wording: `I agree to subscribe to GamingHero PRO for ${CFG.priceText}. I can cancel any time.`, ip: clientIp(req) });
    // connect this number to the signed-in name+email account (for Aria's quota)
    if (accountId) await sb(`gh_accounts?id=eq.${q(accountId)}`, { method: 'PATCH', body: { sub } }).catch(() => {});
    log('subscribed', mask(p.sub), 'applinkId', mask(sub), 'status', status);
    const fresh = u; // wait for Applink's subscription notification (or CHECK AGAIN); no extra call here
    if (ACTIVE.has(fresh.status) && CFG.smsWelcome) await sendSms(sub, `Welcome to GamingHero PRO! All tracks and certificates are unlocked. ${CFG.priceText}. To stop, reply STOP${CFG.shortcode ? ' to ' + CFG.shortcode : ''} or unsubscribe in the app.`).catch(() => {});
    return [200, { token: u.token, user: publicUser(fresh) }];
  },

  'GET me': async (req, b, query) => { let u = await authUser(req); if (!u) return [401, { error: 'Not subscribed on this device.' }];
    if (query && query.refresh === '1') u = await refreshSub(u, true).catch(() => u); // explicit CHECK AGAIN only
    return [200, { user: publicUser(u) }]; },

  'POST unsubscribe': async (req) => {
    if (!enabled()) return off;
    const u = await authUser(req);
    if (!u) return [401, { error: 'Not subscribed on this device.' }];
    const r = await applink('/subscription/send', { subscriberId: u.sub, action: '0' });
    if (r.statusCode !== 'S1000') return [400, { error: friendly(r), code: r.statusCode }];
    const n = await S.upsert(u.sub, { status: statusOf(r.subscriptionStatus || 'UNREGISTERED') }, { source: 'app', event: 'app_unsubscribe' });
    return [200, { user: publicUser(n) }];
  },

  'POST event': async (req, b) => {
    const u = await authUser(req);
    if (!u || !ACTIVE.has(u.status)) return [401, { error: 'PRO subscription needed.' }];
    if (!b || !['cert', 'chapter'].includes(b.type)) return [400, { error: 'Bad event.' }];
    const ev = Array.isArray(u.events) ? u.events : [];
    if (ev.filter(e => Date.parse(e.at) > Date.now() - 86400e3).length >= 6) return [200, { sms: false }];
    const name = String(b.name || '').replace(/[^\w .:'-]/g, '').slice(0, 40);
    await S.upsert(u.sub, { events: ev.concat({ at: now(), type: b.type, name }).slice(-50) });
    if (b.type !== 'cert') return [200, { sms: false }];
    const r = await sendSms(u.sub, `Congratulations, hero! You earned the "${name}" certificate at GamingHero. Keep going, the city needs you.`);
    return [200, { sms: !!r && r.statusCode === 'S1000' }];
  },

  // ---------- Applink callbacks (always answer S1000) ----------
  'POST cb-subscription': async (req, b) => {
    if (!b || !b.subscriberId || !b.status) return [200, ACK];
    if (CFG.mode === 'live' && (b.applicationId !== CFG.appId || !safeEqual(b.password, CFG.password))) { log('subscription notify rejected: wrong applicationId or password', mask(b.subscriberId)); return [200, ACK]; }
    const p = later(async () => {
      if (await S.seen('sub:' + b.subscriberId + ':' + b.status + ':' + b.timeStamp)) return;
      const cur = await S.bySub(b.subscriberId).catch(() => null);
      const consent = Object.assign({}, (cur && cur.consent) || {}); consent.charge = Object.assign({}, consent.charge || {}, { checkedAt: now(), by: 'notification' });
      await S.upsert(b.subscriberId, { status: statusOf(b.status), frequency: b.frequency || null, consent }, { source: 'notification', event: 'notify', detail: (b.frequency || '') + ' ' + (b.timeStamp || '') });
      log('subscription notify', mask(b.subscriberId), b.status, b.frequency || '');
    });
    if (p) await p;
    return [200, ACK];
  },
  'POST cb-sms': async (req, b) => {
    if (!b || !b.sourceAddress || !b.requestId) return [200, ACK];
    if (CFG.mode === 'live' && b.applicationId !== CFG.appId) return [200, ACK];
    const p = later(async () => { if (await S.seen('mo:' + b.requestId)) return; await handleMo(b); });
    if (p) await p;
    return [200, ACK];
  },
  'POST cb-sms-report': async (req, b) => {
    if (b && b.requestId && /^[\w.:-]{1,80}$/.test(b.requestId)) await sb(`gh_sms?request_id=like.${q('*' + b.requestId + '*')}`, { method: 'PATCH', body: { delivery: String(b.deliveryStatus || '').slice(0, 40) } }).catch(() => {});
    return [200, ACK];
  },
  'GET cb-subscription': async () => [200, ACK], 'GET cb-sms': async () => [200, ACK], 'GET cb-sms-report': async () => [200, ACK],

  // ---------- leaderboard ----------
  'POST lb-submit': async (req, b) => {
    if (!b) return [400, { error: 'Bad request.' }];
    const pid = String(b.pid || ''), key = String(b.key || '');
    if (!/^[a-z0-9]{16,40}$/.test(pid) || key.length < 16 || key.length > 80) return [400, { error: 'Bad player id.' }];
    const game = String(b.game || ''); if (!(game in LB_GAMES)) return [400, { error: 'Unknown board.' }];
    const score = Math.floor(Number(b.score)); if (!Number.isFinite(score) || score < 0 || score > LB_GAMES[game]) return [400, { error: 'Score out of range.' }];
    const name = cleanName(b.name); if (!name) return [400, { error: 'Please choose another display name (2-18 letters).' }];
    if (limited('lb-ip:' + clientIp(req), 60, 10 * 60e3) || limited('lb-pid:' + pid, 20, 60e3)) return [429, { error: 'Slow down a little.' }];
    const pl = (await sb(`gh_lb_players?pid=eq.${q(pid)}&select=key_hash`))[0];
    if (pl && pl.key_hash !== hashKey(key)) return [403, { error: 'This player id belongs to someone else.' }];
    await sb('gh_lb_players?on_conflict=pid', { method: 'POST', body: { pid, key_hash: hashKey(key), name, school: cleanSchool(b.school), hero: LB_HEROES.has(b.hero) ? b.hero : 'aegis', seen: now() }, prefer: 'resolution=merge-duplicates' });
    const row = (await sb(`gh_lb_rows?game=eq.${q(game)}&pid=eq.${q(pid)}&select=*`))[0] || { game, pid, best: 0, wk: {} };
    const wk = weekId(); let improved = false; const w = Object.assign({}, row.wk || {});
    if (score > row.best) { row.best = score; row.best_at = now(); improved = true; }
    if (score > (w[wk] || 0)) { w[wk] = score; improved = true; }
    const cut = weekId(Date.now() - 35 * 86400e3); for (const k of Object.keys(w)) if (k < cut) delete w[k];
    if (improved) await sb('gh_lb_rows?on_conflict=game,pid', { method: 'POST', body: { game, pid, best: row.best, best_at: row.best_at || null, wk: w }, prefer: 'resolution=merge-duplicates' });
    return [200, { ok: true, improved, best: row.best, week: w[wk] || 0 }];
  },
  'GET lb-top': async (req, b, query) => {
    const game = String(query.game || 'xp'); if (!(game in LB_GAMES)) return [400, { error: 'Unknown board.' }];
    const period = query.period === 'all' ? 'all' : 'week';
    const school = cleanSchool(query.school); const pid = String(query.pid || '');
    if (limited('lbq:' + clientIp(req), 120, 60e3)) return [429, { error: 'Slow down a little.' }];
    const wk = weekId();
    const rows = await sb(`gh_lb_rows?game=eq.${q(game)}&select=pid,best,wk,p:gh_lb_players(name,school,hero)&limit=5000`);
    const list = [];
    for (const r of rows || []) { const p = r.p; if (!p) continue; if (school && p.school !== school) continue;
      const sc = period === 'all' ? r.best : ((r.wk || {})[wk] || 0); if (sc > 0) list.push({ pid: r.pid, name: p.name, school: p.school, hero: p.hero, score: sc }); }
    list.sort((a, c) => c.score - a.score);
    const meIdx = list.findIndex(x => x.pid === pid);
    const strip = x => ({ name: x.name, school: x.school, hero: x.hero, score: x.score, me: x.pid === pid });
    return [200, { game, period, week: wk, school, total: list.length, top: list.slice(0, 50).map(strip), me: meIdx >= 0 ? Object.assign(strip(list[meIdx]), { rank: meIdx + 1 }) : null }];
  },

  // Which IP does Applink see? Calls an IP-echo service through the same proxy (uses 1 proxy request).
  'GET admin-ip': async (req, b, query) => {
    if (!CFG.adminKey || !safeEqual(query.key, CFG.adminKey)) return [401, { error: 'Admin key required.' }];
    try { const r = await postJson('https://api.ipify.org/?format=json', {}, 9000, 'GET'); let ip = r.text; try { ip = JSON.parse(r.text).ip; } catch (_) {}
      return [200, { outboundIp: ip, viaProxy: CFG.proxy ? proxyInfo(CFG.proxy) : 'none (direct from Vercel, IP changes!)', addTheseToApplink: ['3.224.144.155', '3.223.196.67'] }]; }
    catch (e) { return [200, { error: 'Could not check: ' + (e.code || e.message), viaProxy: CFG.proxy ? proxyInfo(CFG.proxy) : 'none' }]; }
  },
  // Daily reconciliation (Vercel Cron): AppLink's guide says use getSubscriberChargingInfo as a scheduled sweep,
  // never on page loads. Up to 10 subscribers per call; stale rows first.
  'GET cron-sweep': async (req, b, query) => {
    const auth = String(req.headers.authorization || '');
    if (!(CFG.cronSecret && safeEqual(auth, 'Bearer ' + CFG.cronSecret)) && !(CFG.adminKey && safeEqual(query.key, CFG.adminKey))) return [401, { error: 'Not allowed.' }];
    if (!enabled() || CFG.mode !== 'live') return [200, { skipped: 'Applink not live' }];
    const dayAgo = new Date(Date.now() - 20 * 3600e3).toISOString(), pendAgo = new Date(Date.now() - 15 * 60e3).toISOString();
    let rows = [];
    // rows AppLink already said it cannot read (E1325, e.g. old masked ids) are left out, so they can't spoil the batch
    try { rows = await sb(`gh_subs?select=*&or=(status_at.is.null,status_at.lt.${q(dayAgo)},and(status.in.(REG_PENDING,INITIAL,TEMPORARY_BLOCKED),status_at.lt.${q(pendAgo)}))&status=neq.UNREGISTERED&or=(last_check_code.is.null,last_check_code.neq.E1325)&order=status_at.asc.nullsfirst&limit=10`); }
    catch (e) { rows = await sb(`gh_subs?select=*&status=neq.UNREGISTERED&order=updated_at.asc&limit=10`); } // before the v2 SQL
    if (!rows.length) return [200, { checked: 0 }];
    let r = await applink('/subscription/getSubscriberChargingInfo', { subscriberIds: rows.map(x => String(x.sub).trim()) });
    let list = r && Array.isArray(r.destinationResponses) ? r.destinationResponses : [];
    if (r && r.statusCode !== 'S1000' && rows.length > 1 && r.statusCode === 'E1325') { // one bad id failed the batch: check one by one
      list = [];
      for (const u of rows) { const one = await applink('/subscription/getSubscriberChargingInfo', { subscriberIds: [String(u.sub).trim()] });
        const x = one && Array.isArray(one.destinationResponses) && one.destinationResponses[0];
        list.push(x || { subscriberId: u.sub, statusCode: one && one.statusCode, statusDetail: one && one.statusDetail }); }
      r = { statusCode: 'PER_NUMBER' };
    }
    const changes = [];
    for (const u of rows) {
      const d = list.find(x => x && x.subscriberId === u.sub) || (list.length === 1 && rows.length === 1 ? list[0] : null);
      const patch = { last_check_code: (d && d.statusCode) || r.statusCode || null };
      if (d && d.statusCode === 'S1000' && d.subscriptionStatus) {
        patch.status = statusOf(d.subscriptionStatus);
        if (d.lastChargedDate) patch.last_charged_at = d.lastChargedDate;
        if (d.lastChargedAmount) patch.last_charged_amount = d.lastChargedAmount;
        if (d.numberType) patch.number_type = d.numberType;
      } // on a failed check keep the last known good state (status_at is not touched)
      await S.upsert(u.sub, patch, { source: 'sweep', event: patch.status && patch.status !== u.status ? 'sweep' : null, detail: patch.last_check_code }).catch(e => log('sweep save failed', e.message));
      if (patch.status && patch.status !== u.status) changes.push({ phone: publicUser(u).phone, from: u.status, to: patch.status });
    }
    log('sweep checked', rows.length, 'changed', changes.length, r && r.statusCode);
    return [200, { checked: rows.length, result: r && r.statusCode, changes }];
  },
  'GET admin-sub': async (req, b, query) => {
    if (!CFG.adminKey || !safeEqual(query.key, CFG.adminKey)) return [401, { error: 'Admin key required.' }];
    const rows = await sb('gh_subs?select=*&order=updated_at.desc&limit=5'); const out = [];
    for (const u of rows || []) { const f = await refreshSub(u, true).catch(() => u); const id = String(f.sub); out.push({ phone: publicUser(f).phone, status: f.status, idShape: id.slice(0, 7) + '…(' + id.length + ' chars' + (/%[0-9A-F]{2}/i.test(id) ? ', url-encoded' : '') + ')', charge: (f.consent || {}).charge || null, createdAt: f.created_at }); }
    return [200, { mode: CFG.mode || 'off', latest: out }];
  },
  'GET admin-stats': async (req, b, query) => {
    if (!CFG.adminKey || !safeEqual(query.key, CFG.adminKey)) return [401, { error: 'Admin key required.' }];
    const base = enabled() ? await applink('/subscription/query-base', {}) : { statusCode: 'OFF' };
    const users = await sb('gh_subs?select=sub,status,consent,events,created_at&order=created_at.desc&limit=500');
    const sms = await sb('gh_sms?select=*&order=id.desc&limit=10');
    return [200, { mode: CFG.mode || 'off', proxy: !!CFG.proxy, applinkBaseSize: base.statusCode === 'S1000' ? Number(base.baseSize) : null, applinkStatus: base.statusCode,
      local: { total: users.length, active: users.filter(u => ACTIVE.has(u.status)).length },
      users: users.map(u => ({ phone: mask(u.sub), status: u.status, since: u.consent ? u.consent.at : u.created_at, events: (u.events || []).length })), lastSms: sms }];
  },
};

// MO SMS keywords: JOIN / START, STOP / UNSUB / OFF, STATUS, HELP
async function handleMo(b) {
  const words = String(b.message || '').trim().toUpperCase().split(/\s+/);
  if (CFG.keyword && words[0] === CFG.keyword.toUpperCase()) words.shift();
  const cmd = words[0] || 'HELP'; const sub = b.sourceAddress;
  if (['STOP', 'UNSUB', 'OFF', 'CANCEL'].includes(cmd)) {
    const r = await applink('/subscription/send', { subscriberId: sub, action: '0' });
    await S.upsert(sub, { status: statusOf(r.subscriptionStatus || 'UNREGISTERED') }, { source: 'sms', event: 'sms_stop' });
    // Applink itself sends the 'you have unsubscribed' SMS, so we don't send a second one.
  } else if (['JOIN', 'START', 'PRO', 'REG'].includes(cmd)) {
    const r = await applink('/subscription/send', { subscriberId: sub, action: '1' });
    const status = statusOf(r.subscriptionStatus);
    await S.upsert(sub, { status, consent: { at: now(), channel: 'sms-mo', priceText: CFG.priceText } }, { source: 'sms', event: 'sms_join' });
    await S.consent({ sub, channel: 'sms-join', price_text: CFG.priceText, wording: 'User sent ' + cmd + ' to ' + (CFG.shortcode || 'the shortcode') });
    if (ACTIVE.has(status) || status === 'REG_PENDING') await sendSms(sub, `Welcome to GamingHero PRO (${CFG.priceText}). Open ${CFG.publicUrl || 'the app'} and log in with this number. Reply STOP to cancel.`);
  } else if (cmd === 'STATUS') {
    let u = await S.bySub(sub);
    if (u) u = await refreshSub(u, true, 'sms').catch(() => u);
    await sendSms(sub, u && ACTIVE.has(u.status) ? `Your GamingHero PRO is active (${CFG.priceText}). Reply STOP to cancel.` : 'You are not subscribed to GamingHero PRO. Reply JOIN to subscribe.');
  } else {
    await sendSms(sub, `GamingHero: reply JOIN to get PRO (${CFG.priceText}), STATUS to check, STOP to cancel. Play at ${CFG.publicUrl || 'our website'}.`);
  }
}

// One Vercel function serves every route (keeps the function count low). vercel.json rewrites set ?r=<route>.
async function handler(req, res) {
  const query = req.query || {}; const route = String(query.r || '');
  const isCb = route.startsWith('cb-');
  res.setHeader('Cache-Control', 'no-store');
  if (isCb) { res.setHeader('Access-Control-Allow-Origin', '*'); res.setHeader('Access-Control-Allow-Headers', 'Content-Type'); res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS'); }
  if (req.method === 'OPTIONS') return res.status(204).end();
  const fn = R[req.method + ' ' + route];
  if (!fn) return isCb ? res.status(200).json(ACK) : res.status(404).json({ error: 'Not found' });
  let b = req.body; if (typeof b === 'string') { try { b = JSON.parse(b); } catch (_) { b = null; } }
  try { const [code, body] = await fn(req, b || null, query); res.status(code).json(body); }
  catch (e) { console.error('route', route, e.message); res.status(isCb ? 200 : 500).json(isCb ? ACK : { error: 'Server error. Please try again.' }); }
}
module.exports = { handler, enabled, authUser, bySub: S.bySub, ACTIVE, _test: { postJson, CFG } };
