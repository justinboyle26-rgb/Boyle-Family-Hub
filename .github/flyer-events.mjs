// Flyer → events for the Boyle Family Hub (run by .github/workflows/flyers.yml every 5 minutes).
// The hub queues a shrunk JPEG at flyers/queue/{id}. This reads it with Claude, writes the events to flyers/jobs/{id}
// for the family to review in the hub, and deletes the photo. If someone opened the flyer screen in the last
// 15 minutes it keeps checking every 8 seconds for about 4.5 minutes so results come back quickly.
// Only writes under flyers/. Needs repo secrets GCAL_SA_KEY (Firebase service account) and ANTHROPIC_API_KEY.
import crypto from 'node:crypto';

const SA = JSON.parse(process.env.GCAL_SA_KEY || '{}');
const DB = (process.env.FIREBASE_DB_URL || '').replace(/\/$/, '');
const KEY = process.env.ANTHROPIC_API_KEY || '';
const MODEL = 'claude-opus-5-5';
if (!SA.client_email || !SA.private_key || !DB) { console.log('GCAL_SA_KEY secret not set; nothing to do.'); process.exit(0); }
let TOKEN = '';

async function getToken() {
  const now = Math.floor(Date.now() / 1000), b = o => Buffer.from(JSON.stringify(o)).toString('base64url');
  const head = b({ alg: 'RS256', typ: 'JWT' }), body = b({ iss: SA.client_email, aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600,
    scope: 'https://www.googleapis.com/auth/firebase.database https://www.googleapis.com/auth/userinfo.email' });
  const sig = crypto.sign('RSA-SHA256', Buffer.from(head + '.' + body), SA.private_key).toString('base64url');
  const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${head}.${body}.${sig}` }) });
  const j = await r.json(); if (!j.access_token) throw new Error('Google sign-in failed: ' + JSON.stringify(j)); return j.access_token;
}
async function fb(path, method = 'GET', data, q = '') {
  const r = await fetch(`${DB}/${path}.json${q}`, { method, headers: { Authorization: 'Bearer ' + TOKEN, 'content-type': 'application/json' }, body: data === undefined ? undefined : JSON.stringify(data) });
  const txt = await r.text(); if (!r.ok) throw new Error(`Firebase ${r.status} ${txt}`); return txt ? JSON.parse(txt) : null;
}

const EVENT = { type: 'object', additionalProperties: false, required: ['title', 'date', 'start', 'end', 'endDate', 'who', 'notes'], properties: {
  title: { type: 'string', description: 'Short event name, e.g. "Maya: Winter concert"' },
  date: { type: 'string', description: 'YYYY-MM-DD' },
  start: { type: 'string', description: '24-hour HH:MM, or "" if no time is given (all-day)' },
  end: { type: 'string', description: '24-hour HH:MM, or ""' },
  endDate: { type: 'string', description: 'YYYY-MM-DD last day for multi-day events, else ""' },
  who: { type: 'string', description: 'One family member name from the list if the flyer is clearly for them, else ""' },
  notes: { type: 'string', description: 'Place, what to bring, cost, etc. in one short line, or ""' } } };
const SCHEMA = { type: 'object', additionalProperties: false, required: ['events', 'note'], properties: {
  events: { type: 'array', items: EVENT }, note: { type: 'string', description: 'One short sentence if something was unclear (e.g. year guessed), else ""' } } };

async function readFlyer(q) {
  const prompt = `This is a photo of a flyer, newsletter or schedule for a family calendar. Today is ${q.today || new Date().toISOString().slice(0, 10)} (time zone ${q.tz || 'America/Chicago'}).
List every dated event, deadline or no-school day on it as a calendar entry. If the year is missing, use the next upcoming date. One entry per day for things on separate dates; use endDate only for one event that spans consecutive days.
Skip things with no date. Family members: ${(q.members || []).join(', ') || 'unknown'}.`;
  const body = { model: MODEL, max_tokens: 8000, output_config: { effort: 'low', format: { type: 'json_schema', schema: SCHEMA } }, fallbacks: 'default',
    messages: [{ role: 'user', content: [{ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: q.img } }, { type: 'text', text: prompt }] }] };
  const call = b => fetch('https://api.anthropic.com/v1/messages', { method: 'POST', body: JSON.stringify(b), headers: { 'x-api-key': KEY, 'anthropic-version': '2023-06-01',
    'content-type': 'application/json', ...(b.fallbacks ? { 'anthropic-beta': 'server-side-fallback-2026-07-01' } : {}) } });
  let r = await call(body), txt = await r.text();
  if (r.status === 400 && /fallback/i.test(txt)) { delete body.fallbacks; r = await call(body); txt = await r.text(); }
  if (!r.ok) { const e = new Error(`Claude API ${r.status}: ${txt.slice(0, 300)}`); e.status = r.status; throw e; }
  const j = JSON.parse(txt);
  if (j.stop_reason === 'refusal') throw new Error('The photo could not be read.');
  const out = JSON.parse((j.content || []).filter(c => c.type === 'text').map(c => c.text).join('') || '{}');
  const ok = s => /^\d{4}-\d{2}-\d{2}$/.test(s), hm = s => /^\d{2}:\d{2}$/.test(s) ? s : '';
  return { note: String(out.note || ''), events: (out.events || []).filter(e => e && e.title && ok(e.date)).slice(0, 40)
    .map(e => ({ title: String(e.title).slice(0, 120), date: e.date, start: hm(e.start), end: hm(e.end), endDate: ok(e.endDate) ? e.endDate : '', who: String(e.who || ''), notes: String(e.notes || '').slice(0, 300) })) };
}

async function pass() {
  const ids = Object.keys(await fb('flyers/queue', 'GET', undefined, '?shallow=true') || {});
  if (!ids.length) return 0;
  if (!KEY) { await fb('flyers/status', 'PUT', { at: Date.now(), needKey: true }); console.log('ANTHROPIC_API_KEY secret not set; flyers wait.'); return -1; }
  for (const id of ids) {
    const q = await fb('flyers/queue/' + id); if (!q || !q.img) { await fb('flyers/queue/' + id, 'DELETE'); continue; }
    const base = { at: q.at || Date.now(), by: q.by || 'family', doneAt: Date.now() };
    try { const res = await readFlyer(q); await fb('flyers/jobs/' + id, 'PUT', { ...base, status: 'ready', ...res }); console.log(`Flyer ${id}: ${res.events.length} events`); }
    catch (e) { console.error(`Flyer ${id}:`, e.message); if (e.status === 429 || e.status >= 500) continue; // try again next pass
      await fb('flyers/jobs/' + id, 'PUT', { ...base, status: 'error', error: e.status === 401 ? 'The Claude API key was rejected. Check the ANTHROPIC_API_KEY secret.' : 'Try a clearer, closer photo.' }); }
    await fb('flyers/queue/' + id, 'DELETE');
  }
  await fb('flyers/status', 'PUT', { at: Date.now(), needKey: false });
  return ids.length;
}

async function main() {
  TOKEN = await getToken();
  const start = Date.now();
  for (;;) {
    if (await pass() < 0) return;
    const wake = await fb('flyers/wake') || 0;
    if (Date.now() - wake > 15 * 60e3 || Date.now() - start > 270e3) return;
    await new Promise(r => setTimeout(r, 8000));
  }
}
main().catch(e => { console.error(e); process.exit(1); });
