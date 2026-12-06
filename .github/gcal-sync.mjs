// Two-way Google Calendar sync for the Boyle Family Hub (run by .github/workflows/gcal.yml).
// Google → hub: reads every calendar listed in Firebase gcal/calendars and writes gcal/events.
// Hub → Google: copies hub events (tasks whose kind is "event") to the calendar marked "send hub events here".
// Only writes under gcal/ in Firebase. Never changes tasks/.
import crypto from 'node:crypto';
import fs from 'node:fs';
import { createRequire } from 'node:module';
const { churchDays } = createRequire(import.meta.url)('../js/church.js'); // 2019 BCP feasts, same list the hub shows

const SA = JSON.parse(process.env.GCAL_SA_KEY || '{}');
const DB = (process.env.FIREBASE_DB_URL || '').replace(/\/$/, '');
if (!SA.client_email || !SA.private_key || !DB) { console.log('GCAL_SA_KEY secret not set yet; nothing to do.'); process.exit(0); }

const PAST_DAYS = 31, FUTURE_DAYS = 120, MAX_SPAN = 31, CHURCH_DAYS = 400;
const CAL = 'https://www.googleapis.com/calendar/v3';
let TOKEN = '';

async function getToken() {
  const now = Math.floor(Date.now() / 1000), b = o => Buffer.from(JSON.stringify(o)).toString('base64url');
  const head = b({ alg: 'RS256', typ: 'JWT' }), body = b({ iss: SA.client_email, aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600,
    scope: 'https://www.googleapis.com/auth/calendar https://www.googleapis.com/auth/firebase.database https://www.googleapis.com/auth/userinfo.email' });
  const sig = crypto.sign('RSA-SHA256', Buffer.from(head + '.' + body), SA.private_key).toString('base64url');
  const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${head}.${body}.${sig}` }) });
  const j = await r.json(); if (!j.access_token) throw new Error('Google sign-in failed: ' + JSON.stringify(j)); return j.access_token;
}
async function api(url, opt = {}) {
  const r = await fetch(url, { ...opt, headers: { Authorization: 'Bearer ' + TOKEN, 'content-type': 'application/json', ...(opt.headers || {}) } });
  if (r.status === 204) return null;
  const txt = await r.text(); const j = txt ? JSON.parse(txt) : null;
  if (!r.ok) { const e = new Error(`${r.status} ${(j && j.error && (j.error.message || j.error)) || txt}`); e.status = r.status; throw e; }
  return j;
}
const fb = (path, method = 'GET', data) => api(`${DB}/${path}.json`, { method, body: data === undefined ? undefined : JSON.stringify(data) });

// The hub's own event-vs-todo rules, read straight from js/glance.js so they never drift.
const html = fs.readFileSync(new URL('../js/glance.js', import.meta.url), 'utf8');
const rx = ['SCHOOL_RE', 'CHORE_RE', 'ERRAND_RE', 'EVENT_RE'].map(n => html.match(new RegExp(`^const ${n}=.*$`, 'm'))[0]).join('\n');
const fn = html.match(/^function taskKind\(t\)\{[\s\S]*?\n\}/m)[0];
const taskKind = new Function(`${rx}\n${fn}\nreturn taskKind;`)();

const pad = n => String(n).padStart(2, '0');
const dayAdd = (ds, n) => { const d = new Date(ds + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const dayDiff = (a, b) => Math.round((new Date(b + 'T12:00:00Z') - new Date(a + 'T12:00:00Z')) / 864e5);
function local(iso, tz) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
    .formatToParts(new Date(iso)).map(x => [x.type, x.value]));
  return { d: `${p.year}-${p.month}-${p.day}`, t: `${p.hour}:${p.minute}` };
}
const DUR = { '5m': 5, '10m': 10, '15m': 15, '30m': 30, '45m': 45, '1h': 60, '90m': 90, '2h': 120, '3h': 180, '4h': 240, '6h': 360 };
const addMin = (t, m) => { const [h, mi] = t.split(':').map(Number), e = h * 60 + mi + m; return `${pad(Math.floor(e / 60) % 24)}:${pad(e % 60)}`; };
const RRULE = { daily: 'RRULE:FREQ=DAILY', weekdays: 'RRULE:FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR', weekly: 'RRULE:FREQ=WEEKLY', biweekly: 'RRULE:FREQ=WEEKLY;INTERVAL=2', monthly: 'RRULE:FREQ=MONTHLY', yearly: 'RRULE:FREQ=YEARLY' };

function toGoogle(t, tz, once) {
  const sd = t.dueDate, ed = t.endDate && t.endDate > sd ? t.endDate : sd;
  const ev = { summary: t.title || '(No title)', description: [t.notes || '', 'Added from the Boyle Family Hub'].filter(Boolean).join('\n\n'),
    extendedProperties: { private: { hubTask: String(t.id) } } };
  if (t.allDay || !t.dueTime) { ev.start = { date: sd }; ev.end = { date: dayAdd(ed, 1) }; }
  else {
    let et = t.endTime || (DUR[t.duration] ? addMin(t.dueTime, DUR[t.duration]) : addMin(t.dueTime, 60));
    let eday = ed; if (eday === sd && et <= t.dueTime) { eday = et < t.dueTime ? dayAdd(sd, 1) : sd; if (et === t.dueTime) et = addMin(t.dueTime, 60); }
    ev.start = { dateTime: `${sd}T${t.dueTime}:00`, timeZone: tz }; ev.end = { dateTime: `${eday}T${et}:00`, timeZone: tz };
  }
  // A finished recurring task has already spawned its next copy in the hub, so only the live copy repeats.
  if (t.recurrence && RRULE[t.recurrence] && !t.completed && !once) ev.recurrence = [RRULE[t.recurrence]];
  return ev;
}

async function main() {
  TOKEN = await getToken();
  const errors = [];
  const [cfg, calsRaw, oldEvents, pushedRaw, tasksRaw, churchRaw] = await Promise.all([fb('config'), fb('gcal/calendars'), fb('gcal/events'), fb('gcal/pushed'), fb('tasks'), fb('gcal/church')]);
  let cals = Object.values(calsRaw || {}).filter(c => c && c.id);
  if (!cals.length && cfg && cfg.gcalId) cals = [{ id: cfg.gcalId, member: 'family', push: false }];
  if (!cals.length) { await fb('gcal/status', 'PUT', { at: new Date().toISOString(), ok: false, sa: SA.client_email, errors: ['No calendars added yet. Add one in Settings → Google Calendar.'] }); return; }

  const today = new Date().toISOString().slice(0, 10);
  const tMin = new Date(Date.now() - PAST_DAYS * 864e5).toISOString(), tMax = new Date(Date.now() + FUTURE_DAYS * 864e5).toISOString();
  const events = {}; const tz = {};

  // Google → hub
  for (const c of cals) {
    try {
      const meta = await api(`${CAL}/calendars/${encodeURIComponent(c.id)}`); tz[c.id] = meta.timeZone || 'America/New_York';
      let page = '', n = 0;
      do {
        const j = await api(`${CAL}/calendars/${encodeURIComponent(c.id)}/events?singleEvents=true&orderBy=startTime&maxResults=2500&timeMin=${tMin}&timeMax=${tMax}${page ? '&pageToken=' + page : ''}`);
        for (const ev of j.items || []) {
          if (ev.status === 'cancelled' || !ev.start) continue;
          if (ev.extendedProperties && ev.extendedProperties.private && ev.extendedProperties.private.hubTask) continue; // came from the hub already
          if (ev.extendedProperties && ev.extendedProperties.private && ev.extendedProperties.private.hubChurch) continue; // the hub draws its own church layer
          const all = !!ev.start.date; let sd, st = '', ed, et = '';
          if (all) { sd = ev.start.date; ed = dayAdd(ev.end && ev.end.date || dayAdd(sd, 1), -1); }
          else { const s = local(ev.start.dateTime, tz[c.id]), e = local(ev.end && ev.end.dateTime || ev.start.dateTime, tz[c.id]); sd = s.d; st = s.t; ed = e.d; et = e.t; if (ed > sd && et === '00:00') { ed = dayAdd(ed, -1); et = '23:59'; } }
          if (ed < sd) ed = sd;
          const days = Math.min(MAX_SPAN, dayDiff(sd, ed) + 1);
          for (let i = 0; i < days; i++) {
            const key = `${ev.id}_${i}`.replace(/[.#$\[\]\/]/g, '_');
            events[key] = { id: key, date: dayAdd(sd, i), time: !all && i === 0 ? st : '', end: !all && i === days - 1 ? et : '', allDay: all,
              day: i + 1, days, title: ev.summary || '(No title)', loc: ev.location || '', member: c.member || 'family', cal: meta.summary || c.id, calId: c.id, link: ev.htmlLink || '' };
            n++;
          }
        }
        page = j.nextPageToken || '';
      } while (page);
      console.log(`${c.id}: ${n} event-days`);
    } catch (e) {
      errors.push(`${c.id}: ${e.status === 404 ? 'not shared with ' + SA.client_email + ' yet' : e.message}`);
      for (const [k, v] of Object.entries(oldEvents || {})) if (v && v.calId === c.id) events[k] = v; // keep what we had
    }
  }

  // Hub → Google
  let pushedN = 0;
  const pushed = pushedRaw || {}, tasks = tasksRaw || {};
  const target = t => cals.find(c => c.push && String(c.member) === String(t.member)) || cals.find(c => c.push && (!c.member || c.member === 'family'));
  if (tasksRaw && cals.some(c => c.push)) {
    const cutoff = dayAdd(today, -PAST_DAYS);
    // Identical hub events (same title, start and repeat) go to Google once, so copies can't stack up.
    const seen = new Set(), dupes = new Set();
    // Like the hub: several live copies of one repeating activity repeat only from the newest copy.
    const rkey = t => { const r = t.recurrence, d = new Date(t.dueDate + 'T12:00:00Z'); return [String(t.title || '').trim().toLowerCase(), t.dueTime || '', r, r === 'weekly' || r === 'biweekly' ? d.getUTCDay() : r === 'monthly' ? d.getUTCDate() : r === 'yearly' ? t.dueDate.slice(5) : ''].join('|'); };
    const newest = {}, shadow = new Set();
    for (const t of Object.values(tasks)) if (t && t.id && t.recurrence && t.dueDate && !t.completed) { const k = rkey(t), b = newest[k]; if (!b || t.dueDate > b.dueDate || (t.dueDate === b.dueDate && String(t.id) > String(b.id))) newest[k] = t; }
    for (const t of Object.values(tasks)) if (t && t.id && t.recurrence && t.dueDate && !t.completed && newest[rkey(t)] !== t) shadow.add(String(t.id));
    for (const t of Object.values(tasks).filter(t => t && t.id && t.dueDate && taskKind(t) === 'event').sort((a, b) => (a.completed ? 1 : 0) - (b.completed ? 1 : 0) || String(a.id).localeCompare(String(b.id)))) {
      const k = [String(t.title || '').trim().toLowerCase(), t.dueDate, t.dueTime || '', t.completed ? '' : t.recurrence || ''].join('|');
      if (seen.has(k)) dupes.add(String(t.id)); else seen.add(k);
    }
    for (const t of Object.values(tasks)) {
      if (!t || !t.id || !t.dueDate || String(t.member) === 'groceries' || taskKind(t) !== 'event' || dupes.has(String(t.id))) continue;
      if (t.dueDate < cutoff && !t.recurrence && !pushed[t.id]) continue;
      const c = target(t); if (!c) continue;
      try {
        if (!tz[c.id]) tz[c.id] = (await api(`${CAL}/calendars/${encodeURIComponent(c.id)}`)).timeZone || 'America/New_York';
        const body = toGoogle(t, tz[c.id], shadow.has(String(t.id))), sig = crypto.createHash('sha1').update(c.id + JSON.stringify(body)).digest('hex');
        const p = pushed[t.id];
        if (p && p.cal === c.id && p.sig === sig) continue;
        if (p && p.cal !== c.id) { await api(`${CAL}/calendars/${encodeURIComponent(p.cal)}/events/${p.gid}`, { method: 'DELETE' }).catch(() => {}); }
        let res = null;
        if (p && p.cal === c.id) res = await api(`${CAL}/calendars/${encodeURIComponent(c.id)}/events/${p.gid}`, { method: 'PUT', body: JSON.stringify(body) }).catch(e => { if (e.status === 404 || e.status === 410) return null; throw e; });
        if (!res) res = await api(`${CAL}/calendars/${encodeURIComponent(c.id)}/events`, { method: 'POST', body: JSON.stringify(body) });
        await fb(`gcal/pushed/${t.id}`, 'PUT', { gid: res.id, cal: c.id, sig }); pushedN++;
      } catch (e) { errors.push(`Sending "${t.title}": ${e.status === 403 ? c.id + ' needs "Make changes to events" for ' + SA.client_email : e.message}`); }
    }
    // A hub event that was deleted (or turned into a to-do) comes off Google too.
    if (Object.keys(tasks).length) for (const [id, p] of Object.entries(pushed)) {
      const t = tasks[id]; if (t && taskKind(t) === 'event' && !dupes.has(String(id))) continue;
      try { await api(`${CAL}/calendars/${encodeURIComponent(p.cal)}/events/${p.gid}`, { method: 'DELETE' }); } catch (e) { if (e.status !== 404 && e.status !== 410) { errors.push(`Removing ${id}: ${e.message}`); continue; } }
      await fb(`gcal/pushed/${id}`, 'DELETE'); pushedN++;
    }
  }

  // Church calendar → Google: major feasts only (google:true in js/church.js). Each feast has a fixed Google event id
  // made from its year and name, so a lost record or a rerun updates the same event instead of adding another.
  const church = churchRaw || {}, churchPushed = church.pushed || {};
  const cc = cals.find(c => c.push && (!c.member || c.member === 'family'));
  const want = {};
  if (cc && !church.off && church.google !== false) for (const e of churchDays(dayAdd(today, -7), dayAdd(today, CHURCH_DAYS))) if (e.google) want['hubch' + Buffer.from(e.key).toString('hex')] = e;
  for (const [gid, e] of Object.entries(want)) {
    try {
      const body = { id: gid, status: 'confirmed', summary: e.title, start: { date: e.date }, end: { date: dayAdd(e.date, 1) }, transparency: 'transparent',
        description: 'Church calendar (2019 Book of Common Prayer), from the Boyle Family Hub.', extendedProperties: { private: { hubChurch: e.key } } };
      const sig = crypto.createHash('sha1').update(cc.id + JSON.stringify(body)).digest('hex'), p = churchPushed[gid];
      if (p && p.cal === cc.id && p.sig === sig) continue;
      if (p && p.cal !== cc.id) await api(`${CAL}/calendars/${encodeURIComponent(p.cal)}/events/${gid}`, { method: 'DELETE' }).catch(() => {});
      const url = `${CAL}/calendars/${encodeURIComponent(cc.id)}/events`;
      await api(`${url}/${gid}`, { method: 'PUT', body: JSON.stringify(body) }).catch(err => { if (err.status === 404) return api(url, { method: 'POST', body: JSON.stringify(body) }); throw err; });
      await fb(`gcal/church/pushed/${gid}`, 'PUT', { cal: cc.id, sig, date: e.date }); pushedN++;
    } catch (err) { errors.push(`Sending "${e.title}": ${err.message}`); }
  }
  // Past feasts just drop off the list; feasts that were turned off (or the calendar changed) come off Google.
  for (const [gid, p] of Object.entries(churchPushed)) {
    if (want[gid]) continue;
    const keep = cc && !church.off && church.google !== false && p.date < dayAdd(today, -7) && p.cal === cc.id;
    if (!keep) try { await api(`${CAL}/calendars/${encodeURIComponent(p.cal)}/events/${gid}`, { method: 'DELETE' }); } catch (err) { if (err.status !== 404 && err.status !== 410) { errors.push(`Removing church ${gid}: ${err.message}`); continue; } }
    await fb(`gcal/church/pushed/${gid}`, 'DELETE'); pushedN++;
  }

  await fb('gcal/events', 'PUT', events);
  await fb('gcal/status', 'PUT', { at: new Date().toISOString(), ok: !errors.length, events: Object.keys(events).length, changed: pushedN, sa: SA.client_email, errors: errors.slice(0, 8) });
  console.log(`Done: ${Object.keys(events).length} event-days, ${pushedN} sent to Google, ${errors.length} problems`); errors.forEach(e => console.log(' - ' + e));
}
main().catch(async e => { console.error(e); try { await fb('gcal/status/ok', 'PUT', false); await fb('gcal/status/errors', 'PUT', [String(e.message || e)]); } catch {} process.exit(1); });
