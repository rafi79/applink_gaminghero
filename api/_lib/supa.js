// Tiny Supabase REST client (no npm packages). Runs only on the server (Vercel functions).
// The secret key comes from Vercel Environment Variables and is never sent to the browser.
'use strict';
const BASE = String(process.env.SUPABASE_URL || '').replace(/\/$/, '');
const KEY = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const ready = () => !!(BASE && KEY);

async function sb(path, opts) {
  opts = opts || {};
  if (!ready()) { const e = new Error('Supabase is not configured'); e.status = 500; throw e; }
  const headers = { apikey: KEY, 'Content-Type': 'application/json' };
  if (KEY.startsWith('eyJ')) headers.Authorization = 'Bearer ' + KEY; // legacy service_role key
  if (opts.prefer) headers.Prefer = opts.prefer;
  const ac = new AbortController(); const t = setTimeout(() => ac.abort(), 8000);
  try {
    const r = await fetch(BASE + '/rest/v1/' + path, { method: opts.method || 'GET', headers, body: opts.body ? JSON.stringify(opts.body) : undefined, signal: ac.signal });
    const txt = await r.text(); let j = null; try { j = txt ? JSON.parse(txt) : null; } catch (_) { j = txt; }
    if (!r.ok) { const e = new Error('Supabase ' + r.status + ': ' + (j && j.message || txt).toString().slice(0, 200)); e.status = r.status; e.code = j && j.code; throw e; }
    return j;
  } finally { clearTimeout(t); }
}
const q = encodeURIComponent;

module.exports = {
  ready, sb, q,
  async accountByEmail(email) { const r = await sb(`gh_accounts?email=eq.${q(email)}&select=*&limit=1`); return r && r[0] || null; },
  async createAccount(a) { const r = await sb('gh_accounts', { method: 'POST', body: a, prefer: 'return=representation' }); return r[0]; },
  async touchAccount(id, name) { await sb(`gh_accounts?id=eq.${q(id)}`, { method: 'PATCH', body: { name, last_at: new Date().toISOString() } }); },
  async addToken(token, accountId) {
    await sb('gh_tokens', { method: 'POST', body: { token, account_id: accountId } });
    // keep only the 5 newest sign-ins per account
    const old = await sb(`gh_tokens?account_id=eq.${q(accountId)}&select=token&order=created_at.desc&offset=5`);
    if (old && old.length) await sb(`gh_tokens?token=in.(${old.map(o => q(o.token)).join(',')})`, { method: 'DELETE' });
  },
  async accountByToken(token) {
    if (!token) return null;
    const r = await sb(`gh_tokens?token=eq.${q(token)}&select=account:gh_accounts(*)&limit=1`);
    return r && r[0] && r[0].account || null;
  },
  async usage(k, day) { const r = await sb(`gh_ai_use?k=eq.${q(k)}&day=eq.${day}&select=n`); return r && r[0] ? r[0].n : 0; },
  async spend(k, day) { return sb('rpc/gh_spend', { method: 'POST', body: { p_k: k, p_day: day } }); },
  async cacheGet(h) { const r = await sb(`gh_ai_cache?h=eq.${q(h)}&select=reply,created_at`); return r && r[0] || null; },
  async cachePut(h, reply, question) { await sb('gh_ai_cache?on_conflict=h', { method: 'POST', body: { h, reply, q: question, created_at: new Date().toISOString() }, prefer: 'resolution=merge-duplicates' }); },
};
