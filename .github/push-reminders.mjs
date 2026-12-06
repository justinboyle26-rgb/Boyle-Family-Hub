// Phone reminders for the Boyle Family Hub (run by .github/workflows/gcal.yml every 10 minutes).
// Each phone signs up in Settings → Phone reminders, which writes push/devices/{id}. This sends Firebase Cloud Messaging
// web pushes: time to leave before timed events, a morning list of chores due today, and new "Need now" groceries.
// push/sent/{id} records what each device already got, so nothing repeats. Only writes under push/.
import crypto from 'node:crypto';
import fs from 'node:fs';

const SA = JSON.parse(process.env.GCAL_SA_KEY || '{}');
const DB = (process.env.FIREBASE_DB_URL || '').replace(/\/$/, '');
if (!SA.client_email || !SA.private_key || !DB) { console.log('GCAL_SA_KEY secret not set yet; nothing to do.'); process.exit(0); }
const PROJECT = SA.project_id || 'boyle-family-hub-2533b';
const DEFAULT_TZ = 'America/Chicago';
let TOKEN = '';

async function getToken() {
  const now = Math.floor(Date.now() / 1000), b = o => Buffer.from(JSON.stringify(o)).toString('base64url');
  const head = b({ alg: 'RS256', typ: 'JWT' }), body = b({ iss: SA.client_email, aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600,
    scope: 'https://www.googleapis.com/auth/firebase.messaging https://www.googleapis.com/auth/firebase.database https://www.googleapis.com/auth/userinfo.email' });
  const sig = crypto.sign('RSA-SHA256', Buffer.from(head + '.' + body), SA.private_key).toString('base64url');
  const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${head}.${body}.${sig}` }) });
  const j = await r.json(); if (!j.access_token) throw new Error('Google sign-in failed: ' + JSON.stringify(j)); return j.access_token;
}
async function api(url, opt = {}) {
  const r = await fetch(url, { ...opt, headers: { Authorization: 'Bearer ' + TOKEN, 'content-type': 'application/json', ...(opt.headers || {}) } });
  if (r.status === 204) return null;
  const txt = await r.text(); let j = null; try { j = txt ? JSON.parse(txt) : null; } catch {}
  if (!r.ok) { const e = new Error(`${r.status} ${(j && j.error && (j.error.message || j.error)) || txt}`); e.status = r.status; e.body = txt; throw e; }
  return j;
}
const fb = (path, method = 'GET', data) => api(`${DB}/${path}.json`, { method, body: data === undefined ? undefined : JSON.stringify(data) });

// The hub's own event/chore rules and repeat rules, read from its scripts so they never drift.
const src = f => fs.readFileSync(new URL('../js/' + f, import.meta.url), 'utf8');
const glance = src('glance.js'), cal = src('calendar.js');
const rx = ['SCHOOL_RE', 'CHORE_RE', 'ERRAND_RE', 'EVENT_RE'].map(n => glance.match(new RegExp(`^const ${n}=.*$`, 'm'))[0]).join('\n');
const fns = glance.match(/^function taskKind\(t\)\{[\s\S]*?\n\}/m)[0] + '\n' + cal.match(/^function occursOnDate\(task,ds\)\{[\s\S]*?\n\}/m)[0];
const { taskKind, occursOnDate } = new Function(`${rx}\n${fns}\nreturn { taskKind, occursOnDate };`)();

const pad = n => String(n).padStart(2, '0');
function nowIn(tz) {
  let f; try { f = new Intl.DateTimeFormat('en-CA', { timeZone: tz || DEFAULT_TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }); }
  catch { f = new Intl.DateTimeFormat('en-CA', { timeZone: DEFAULT_TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }); }
  const p = Object.fromEntries(f.formatToParts(new Date()).map(x => [x.type, x.value]));
  return { d: `${p.year}-${p.month}-${p.day}`, h: +p.hour, min: +p.hour * 60 + +p.minute };
}
const toMin = t => { const [h, m] = String(t).split(':').map(Number); return h * 60 + (m || 0); };
const fmt = t => { const [h, m] = String(t).split(':').map(Number); return `${h % 12 || 12}:${pad(m || 0)} ${h < 12 ? 'AM' : 'PM'}`; };
const list = (a, n = 6) => a.slice(0, n).join(', ') + (a.length > n ? ` +${a.length - n} more` : '');
const forDev = (member, dev) => !dev.member || dev.member === 'family' || !member || String(member) === 'family' || String(member) === String(dev.member);

async function main() {
  TOKEN = await getToken();
  const devices = await fb('push/devices') || {};
  const ids = Object.keys(devices).filter(id => devices[id] && devices[id].token);
  if (!ids.length) { await fb('push/status', 'PUT', { at: new Date().toISOString(), ok: true, devices: 0, sent: 0 }); console.log('No devices signed up.'); return; }
  const [tasksRaw, gevRaw, itemsRaw, sentRaw] = await Promise.all([fb('tasks'), fb('gcal/events'), fb('groceries/items'), fb('push/sent')]);
  const tasks = Object.values(tasksRaw || {}).filter(t => t && t.id && String(t.member) !== 'groceries');
  const gevs = Object.values(gevRaw || {}).filter(e => e && e.date);
  const need = Object.values(itemsRaw || {}).filter(i => i && i.name && i.status === 'need');
  const errors = []; let sentN = 0;

  for (const id of ids) {
    const dev = devices[id], sent = { ...(sentRaw && sentRaw[id] || {}) }, before = JSON.stringify(sent);
    const now = nowIn(dev.tz), d = now.d, msgs = [];
    const on = (t, day) => !t.completed && (t.dueDate === day || occursOnDate(t, day));

    if (dev.test) msgs.push({ key: '', title: '🔔 Reminders are on', body: 'This device will get Boyle Family Hub reminders.', tag: 'test' });

    // Time to leave: timed events today, once each, from "lead" minutes before until 5 minutes after the start.
    const lead = +dev.lead || 0;
    if (lead > 0) {
      const evs = [...tasks.filter(t => t.dueTime && !t.allDay && taskKind(t) === 'event' && on(t, d)).map(t => ({ k: 't' + t.id, title: t.title, time: t.dueTime, loc: '', member: t.member })),
        ...gevs.filter(e => e.date === d && e.time && !e.allDay).map(e => ({ k: 'g' + e.id, title: e.title, time: e.time, loc: e.loc, member: e.member }))];
      for (const e of evs) {
        const until = toMin(e.time) - now.min, key = `e_${d}_${e.k}`.replace(/[.#$\[\]\/]/g, '_');
        if (until > lead || until < -5 || sent[key] || !forDev(e.member, dev)) continue;
        msgs.push({ key, title: `⏰ ${e.title || 'Event'}`, body: (until > 0 ? `Starts at ${fmt(e.time)}, in ${until} min. Time to head out.` : `Starting now (${fmt(e.time)}).`) + (e.loc ? `\n📍 ${e.loc}` : ''), tag: 'ev-' + e.k });
      }
    }
    // Chores due today: one list a day, from the chosen hour until 9 PM.
    const ch = dev.choreHour === undefined ? 7 : +dev.choreHour;
    if (ch >= 0 && now.h >= ch && now.h < 21 && !sent['c_' + d]) {
      const chores = tasks.filter(t => taskKind(t) === 'chore' && on(t, d) && forDev(t.member, dev)).map(t => t.title || 'Chore');
      if (chores.length) msgs.push({ key: 'c_' + d, title: `🧹 ${chores.length} chore${chores.length > 1 ? 's' : ''} due today`, body: list(chores), tag: 'chores' });
      else sent['c_' + d] = Date.now();
    }
    // New "Need now" groceries, 7 AM to 9 PM; an item counts again only after it's marked Need now again.
    for (const k of Object.keys(sent)) if (k.startsWith('g_') && !need.some(i => 'g_' + i.id === k)) delete sent[k];
    if (dev.groc !== false && now.h >= 7 && now.h < 21) {
      const fresh = need.filter(i => sent['g_' + i.id] !== String(i.updatedAt || '1'));
      if (fresh.length) msgs.push({ key: fresh.map(i => 'g_' + i.id), vals: fresh.map(i => String(i.updatedAt || '1')), title: `🛒 Need now: ${list(fresh.map(i => i.name), 4)}`, body: `${need.length} item${need.length > 1 ? 's' : ''} on the Need now list.`, tag: 'groc' });
    }

    let gone = false;
    for (const m of msgs) {
      try {
        await api(`https://fcm.googleapis.com/v1/projects/${PROJECT}/messages:send`, { method: 'POST', body: JSON.stringify({ message: { token: dev.token,
          data: { title: m.title, body: m.body, tag: m.tag || '', url: './' }, webpush: { headers: { Urgency: 'high', TTL: '1800' } } } }) });
        sentN++;
        if (m.tag === 'test') await fb(`push/devices/${id}/test`, 'DELETE');
        else if (Array.isArray(m.key)) m.key.forEach((k, i) => { sent[k] = m.vals[i]; });
        else sent[m.key] = Date.now();
      } catch (e) {
        if (e.status === 404 || /UNREGISTERED|registration token is not a valid/i.test(e.body || '')) { gone = true; break; }
        errors.push(`${dev.label || 'Device'}: ${e.status === 403 ? 'Firebase Cloud Messaging API is off or not allowed for ' + SA.client_email : e.message}`.slice(0, 300));
        break;
      }
    }
    if (gone) { console.log(`Removing ${id}: token no longer valid`); await fb(`push/devices/${id}`, 'DELETE'); await fb(`push/sent/${id}`, 'DELETE'); continue; }
    // Keep the log small: drop event and chore marks older than 3 days.
    for (const [k, v] of Object.entries(sent)) if (!k.startsWith('g_') && Date.now() - +v > 3 * 864e5) delete sent[k];
    if (JSON.stringify(sent) !== before) await fb(`push/sent/${id}`, 'PUT', Object.keys(sent).length ? sent : null);
  }
  await fb('push/status', 'PUT', { at: new Date().toISOString(), ok: !errors.length, devices: ids.length, sent: sentN, errors: [...new Set(errors)].slice(0, 5) });
  console.log(`Done: ${ids.length} devices, ${sentN} reminders sent, ${errors.length} problems`); errors.forEach(e => console.log(' - ' + e));
}
main().catch(async e => { console.error(e); try { await fb('push/status', 'PUT', { at: new Date().toISOString(), ok: false, errors: [String(e.message || e)] }); } catch {} process.exit(1); });
