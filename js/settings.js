// ══════════════════════════════════════
// IMPORT
// ══════════════════════════════════════
let importParsedRows=[],importHeaders=[];
function renderImport(){
  document.getElementById('view-tabs').style.display='none';
  document.getElementById('topbar-title').textContent='Import Tasks';
  document.getElementById('topbar-color').style.background='var(--accent)';
  const memberOpts='<option value="family">All Family</option>'+assignablePeople().map(m=>`<option value="${m.id}">${escHtml(m.name)}</option>`).join('');
  const listOpts='<option value="">No list</option>'+state.lists.map(l=>`<option value="${l.id}">${l.emoji} ${escHtml(l.name)}</option>`).join('');
  document.getElementById('main-content').innerHTML=`<div style="max-width:720px">
  <div style="font-family:'Outfit',serif;font-size:1.45rem;margin-bottom:4px">Import Tasks</div>
  <div style="font-size:.82rem;color:var(--text3);margin-bottom:22px">Upload a CSV or paste a Google Sheets URL to bulk-import tasks.</div>
  <div style="display:flex;gap:0;border-bottom:1px solid var(--border);margin-bottom:20px">
    <button id="imp-tab-csv" onclick="importSwitchTab('csv')" style="padding:9px 20px;background:transparent;border:none;border-bottom:2px solid var(--accent);color:var(--accent);font-family:inherit;font-size:.86rem;font-weight:600;cursor:pointer">📄 Upload CSV</button>
    <button id="imp-tab-sheets" onclick="importSwitchTab('sheets')" style="padding:9px 20px;background:transparent;border:none;border-bottom:2px solid transparent;color:var(--text3);font-family:inherit;font-size:.86rem;font-weight:600;cursor:pointer">📊 Google Sheets</button>
  </div>
  <div id="imp-panel-csv">
    <div class="import-zone" id="import-dropzone" onclick="document.getElementById('csv-file-input').click()" ondragover="importDragOver(event)" ondragleave="importDragLeave(event)" ondrop="importDrop(event)">
      <span class="import-icon">📂</span><p><strong>Click to browse</strong> or drag & drop your CSV</p><small>Supports .csv files from Excel, Google Sheets, or any task manager</small>
      <input type="file" id="csv-file-input" accept=".csv,text/csv" style="display:none" onchange="importHandleFile(event)">
    </div>
    <div style="margin:16px 0;text-align:center;color:var(--text3);font-size:.8rem">— or paste CSV text —</div>
    <div style="display:flex;gap:8px;align-items:flex-start">
      <textarea id="csv-paste-area" rows="4" placeholder="Paste CSV content here…" style="flex:1;padding:10px 13px;background:var(--surface2);border:1px solid var(--border);border-radius:10px;color:var(--text);font-family:monospace;font-size:.8rem;outline:none;resize:vertical"></textarea>
      <button class="btn btn-ghost btn-sm" style="flex-shrink:0;margin-top:2px" onclick="importParsePastedCSV()">Parse</button>
    </div>
  </div>
  <div id="imp-panel-sheets" style="display:none">
    <div class="sheets-banner"><svg width="20" height="20" viewBox="0 0 48 48"><rect width="48" height="48" rx="4" fill="#0f9d58"/><rect x="10" y="14" width="28" height="3" rx="1.5" fill="white"/><rect x="10" y="21" width="28" height="3" rx="1.5" fill="white"/><rect x="10" y="28" width="20" height="3" rx="1.5" fill="white"/></svg><div>Sheet must be shared as <a href="https://support.google.com/docs/answer/183965" target="_blank">"Anyone with the link can view"</a>. Paste the share URL below.</div></div>
    <div class="form-group"><label>Google Sheets Share URL</label><input type="url" id="sheets-url-input" placeholder="https://docs.google.com/spreadsheets/d/YOUR_ID/edit?usp=sharing"></div>
    <button class="btn btn-primary btn-sm" onclick="importFetchSheets()">Fetch Sheet Data</button>
    <div id="sheets-status" style="margin-top:10px;font-size:.82rem;color:var(--text3)"></div>
  </div>
  <div id="import-mapping-section" style="display:none;margin-top:20px">
    <div style="font-size:.75rem;font-weight:700;color:var(--accent5);letter-spacing:.08em;text-transform:uppercase;margin-bottom:10px">Step 2 — Map Columns</div>
    <div class="import-col-map" id="col-map-grid"></div>
    <div style="font-size:.75rem;font-weight:700;color:var(--accent5);letter-spacing:.08em;text-transform:uppercase;margin:16px 0 10px">Step 3 — Defaults</div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:14px">
      <div class="form-group" style="margin:0"><label>Default Assigned To</label><select id="imp-default-member">${memberOpts}</select></div>
      <div class="form-group" style="margin:0"><label>Default Priority</label><select id="imp-default-priority"><option value="none">None</option><option value="low">🟢 Low</option><option value="medium">🟡 Medium</option><option value="high">🔴 High</option></select></div>
      <div class="form-group" style="margin:0"><label>Default List</label><select id="imp-default-list">${listOpts}</select></div>
      <div class="form-group" style="margin:0"><label>First row is header?</label><select id="imp-skip-header"><option value="yes">Yes</option><option value="no">No</option></select></div>
    </div>
    <div style="font-size:.75rem;font-weight:700;color:var(--accent5);letter-spacing:.08em;text-transform:uppercase;margin-bottom:10px">Preview (first 5 rows)</div>
    <div class="import-preview" id="import-preview-table"></div>
    <div style="display:flex;gap:10px;margin-top:18px">
      <button class="btn btn-ghost" onclick="importReset()">← Start Over</button>
      <button class="btn btn-primary" onclick="importExecute()">⬆ Import All Tasks</button>
    </div>
  </div>
  </div>`;
}
function importSwitchTab(tab){document.getElementById('imp-panel-csv').style.display=tab==='csv'?'':'none';document.getElementById('imp-panel-sheets').style.display=tab==='sheets'?'':'none';document.getElementById('imp-tab-csv').style.borderBottomColor=tab==='csv'?'var(--accent)':'transparent';document.getElementById('imp-tab-csv').style.color=tab==='csv'?'var(--accent)':'var(--text3)';document.getElementById('imp-tab-sheets').style.borderBottomColor=tab==='sheets'?'var(--accent)':'transparent';document.getElementById('imp-tab-sheets').style.color=tab==='sheets'?'var(--accent)':'var(--text3)';}
function importDragOver(e){e.preventDefault();document.getElementById('import-dropzone').classList.add('dragover');}
function importDragLeave(){document.getElementById('import-dropzone').classList.remove('dragover');}
function importDrop(e){e.preventDefault();document.getElementById('import-dropzone').classList.remove('dragover');const f=e.dataTransfer.files[0];if(f)importReadFile(f);}
function importHandleFile(e){const f=e.target.files[0];if(f)importReadFile(f);}
function importReadFile(file){if(!file.name.toLowerCase().endsWith('.csv')&&file.type!=='text/csv'){toast('Please upload a .csv file','error');return;}const r=new FileReader();r.onload=e=>importParseCSV(e.target.result);r.readAsText(file);}
function importParsePastedCSV(){const t=document.getElementById('csv-paste-area').value.trim();if(!t){toast('Paste some CSV first','error');return;}importParseCSV(t);}
function importParseCSV(text){
  const lines=text.replace(/\r\n/g,'\n').replace(/\r/g,'\n').split('\n').filter(l=>l.trim());if(lines.length<1){toast('CSV is empty','error');return;}
  function parseCSVLine(line){const result=[];let cur='';let inQ=false;for(let i=0;i<line.length;i++){const ch=line[i];if(ch==='"'){if(inQ&&line[i+1]==='"'){cur+='"';i++;}else inQ=!inQ;}else if(ch===','&&!inQ){result.push(cur.trim());cur='';}else cur+=ch;}result.push(cur.trim());return result;}
  importHeaders=parseCSVLine(lines[0]);importParsedRows=lines.slice(1).map(l=>parseCSVLine(l));importShowMapping();
}
async function importFetchSheets(){
  const url=document.getElementById('sheets-url-input').value.trim();if(!url){toast('Paste a Sheets URL','error');return;}
  const st=document.getElementById('sheets-status');st.textContent='Fetching…';st.style.color='var(--accent5)';
  const match=url.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);if(!match){toast('Could not find spreadsheet ID','error');st.textContent='';return;}
  const sheetId=match[1];
  try{const resp=await fetch(`https://docs.google.com/spreadsheets/d/${sheetId}/export?format=csv&id=${sheetId}`);if(!resp.ok)throw new Error('HTTP '+resp.status);const text=await resp.text();st.textContent='✅ Sheet fetched!';st.style.color='var(--accent3)';importParseCSV(text);}
  catch(e){st.innerHTML='❌ Could not fetch. Make sure it is shared publicly.';st.style.color='var(--accent2)';toast('Failed to fetch Google Sheet','error');}
}
function importShowMapping(){
  if(!importHeaders.length){toast('No headers found','error');return;}
  document.getElementById('import-mapping-section').style.display='';
  const fieldMap={title:['title','task','name','todo','item','subject','summary'],notes:['notes','note','detail','description','body','comment'],dueDate:['due','duedate','due date','date','deadline','end date'],priority:['priority','prio','importance','urgent'],member:['assigned','assignee','member','person','owner','who'],listId:['list','category','group','project','bucket']};
  const FIELDS=['title','notes','dueDate','priority','member','listId'];
  const LABELS={title:'Task Title *',notes:'Notes',dueDate:'Due Date',priority:'Priority',member:'Assigned To',listId:'List'};
  function autoDetect(f){const kw=fieldMap[f]||[];for(let i=0;i<importHeaders.length;i++){const h=importHeaders[i].toLowerCase().trim();if(kw.some(k=>h===k||h.includes(k)))return String(i);}return'';}
  const hOpts='<option value="">— Skip —</option>'+importHeaders.map((h,i)=>`<option value="${i}">${escHtml(h)}</option>`).join('');
  document.getElementById('col-map-grid').innerHTML=FIELDS.map(f=>`<div class="map-row"><div style="font-size:.83rem;font-weight:600;color:var(--text2)">${LABELS[f]}</div><div class="map-arrow">→</div><select id="map-${f}">${hOpts}</select></div>`).join('');
  FIELDS.forEach(f=>{const sel=document.getElementById('map-'+f);if(sel){const v=autoDetect(f);if(v!=='')sel.value=v;}});
  document.getElementById('import-preview-table').innerHTML=`<table><thead><tr>${importHeaders.map(h=>`<th>${escHtml(h)}</th>`).join('')}</tr></thead><tbody>${importParsedRows.slice(0,5).map(row=>`<tr>${importHeaders.map((_,i)=>`<td>${escHtml(row[i]||'')}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
}
async function importExecute(){
  const tc=document.getElementById('map-title')?.value;if(tc===''){toast('Map the Title column first','error');return;}
  const getCol=f=>document.getElementById('map-'+f)?.value;
  const dm=document.getElementById('imp-default-member')?.value||'family';
  const dp=document.getElementById('imp-default-priority')?.value||'none';
  const dl=document.getElementById('imp-default-list')?.value||'';
  const nc=getCol('notes')!==''?parseInt(getCol('notes')):-1;const dc=getCol('dueDate')!==''?parseInt(getCol('dueDate')):-1;
  const pc=getCol('priority')!==''?parseInt(getCol('priority')):-1;const mc=getCol('member')!==''?parseInt(getCol('member')):-1;const lc=getCol('listId')!==''?parseInt(getCol('listId')):-1;
  function normP(v){if(!v)return dp;const s=v.toLowerCase().trim();if(s==='high'||s==='h'||s==='urgent')return'high';if(s==='medium'||s==='med'||s==='m'||s==='normal')return'medium';if(s==='low'||s==='l')return'low';return dp;}
  function normD(v){if(!v||!v.trim())return'';if(/^\d{4}-\d{2}-\d{2}$/.test(v.trim()))return v.trim();const d=new Date(v);return isNaN(d.getTime())?'':d.toISOString().split('T')[0];}
  function resolveM(v){if(!v||!v.trim())return dm;if(v.trim().toLowerCase()==='groceries')return'groceries';const f=state.members.find(m=>m.name.toLowerCase()===v.trim().toLowerCase());return f?f.id:dm;}
  function resolveL(v){if(!v||!v.trim())return dl;const f=state.lists.find(l=>l.name.toLowerCase()===v.trim().toLowerCase());return f?f.id:dl;}
  let imported=0,skipped=0;const tci=parseInt(tc);
  for(const row of importParsedRows){const title=(row[tci]||'').trim();if(!title){skipped++;continue;}await pushTask(makeTask(title,{notes:nc>=0?(row[nc]||'').trim():'',dueDate:dc>=0?normD(row[dc]):'',priority:pc>=0?normP(row[pc]):dp,member:mc>=0?resolveM(row[mc]):dm,listId:lc>=0?resolveL(row[lc]):dl}),'add');imported++;}
  toast(`✅ Imported ${imported} task${imported!==1?'s':''}${skipped?` (${skipped} skipped)`:''}!`,'success');
  importParsedRows=[];importHeaders=[];
  setTimeout(()=>{state.mainView='tasks';state.currentMember='family';selectMember('family',document.querySelector('[data-member="family"]'));},800);
}
function importReset(){importParsedRows=[];importHeaders=[];renderImport();}
// ══════════════════════════════════════
// SETTINGS
// ══════════════════════════════════════
function renderSettings(){
  document.getElementById('view-tabs').style.display='none';
  document.getElementById('main-content').innerHTML=`
  <div class="settings-section"><h4>🎨 Appearance</h4>
    <div class="settings-row"><div><div class="settings-row-label">Glance is Home</div><div class="settings-row-sub">The hub opens on Glance. Tell it a task or groceries, snap the fridge, or tap empty space for the rest of the hub. Home in the sidebar brings Glance back.</div></div></div>
    <div class="settings-row"><div><div class="settings-row-label">Glance Screen When Idle</div><div class="settings-row-sub">Shows a big today/tomorrow view after the screen sits idle (this device only)</div></div><button class="toggle ${glanceCfg.enabled?'on':''}" onclick="setGlanceEnabled()"></button></div>
    <div class="settings-row"><div><div class="settings-row-label">Glance Screen Delay</div><div class="settings-row-sub">Minutes of no touches before it appears</div></div><div style="display:flex;gap:8px;align-items:center"><select onchange="setGlanceMinutes(this.value)" style="padding:8px 10px;border-radius:10px;border:1px solid var(--border);background:var(--surface2);color:var(--text);font-family:inherit">${[1,3,5,10,15,30].map(n=>`<option value="${n}"${+glanceCfg.minutes===n?' selected':''}>${n} min</option>`).join('')}</select><button class="btn btn-ghost btn-sm" onclick="showGlance()">Show now</button></div></div>
    <div class="settings-row"><div><div class="settings-row-label">Fullscreen Mode</div><div class="settings-row-sub">Expand the app to fill the entire screen (also the ⤢ button up top)</div></div><button class="toggle ${isFullscreen()?'on':''}" onclick="toggleFullscreen()"></button></div>
  </div>
  <div class="settings-section"><h4>🗄️ Firebase</h4>
    <div style="background:rgba(24,201,122,.08);border:1px solid rgba(24,201,122,.2);border-radius:10px;padding:10px 14px;font-size:.82rem;color:var(--accent3)">Signed in as <b>${escHtml((currentUser()&&currentUser().email)||'family account')}</b>. Data syncs only after this sign-in.</div>
    <div class="settings-row" style="margin-top:10px"><div><div class="settings-row-label">This device</div><div class="settings-row-sub">Stays signed in until you sign out. Use the same family email on every tablet and phone.</div></div><button class="btn btn-ghost btn-sm" onclick="authSignOut()">Sign out</button></div>
  </div>
  <div class="settings-section"><h4>🌤️ Weather</h4>
    <div class="settings-row"><div><div class="settings-row-label">Weather on the Glance screen</div><div class="settings-row-sub">${state.weatherLoc?'Showing weather for <b>'+escHtml(state.weatherLoc.name)+'</b> (shared with every device)':'Enter your city to show today\u2019s weather and a 5-day forecast'}</div></div></div>
    <div class="wx-row" style="margin-top:8px"><input type="text" id="s-wx-city" placeholder="City, State — e.g. Bella Vista, AR" value="" style="flex:1;min-width:200px;padding:10px 12px;background:var(--surface2);border:1px solid var(--border);border-radius:12px;color:var(--text);font-family:inherit;font-size:.9rem;outline:none" onkeydown="if(event.key==='Enter')saveWeatherLoc()"><button class="btn btn-primary btn-sm" onclick="saveWeatherLoc()">Set location</button>${state.weatherLoc?'<button class="btn btn-ghost btn-sm" onclick="clearWeatherLoc()">Remove</button>':''}</div>
  </div>
  <div class="settings-section"><h4>ℹ️ About</h4>
    <div class="settings-row"><div><div class="settings-row-label">Hub version</div><div class="settings-row-sub">${HUB_BUILD} · screens update themselves within ~10 minutes of a new version</div></div></div>
  </div>
  <div class="settings-section"><h4>💬 Ask and fridge photo</h4>
    <div class="settings-row"><div><div class="settings-row-label">Gemini API key</div><div class="settings-row-sub">Used on this family account to read a fridge photo and, if you turn it on below, to answer in Ask. Get a free key at Google AI Studio. Without a key, Ask still handles simple questions and adds, and you can type what the photo shows.</div></div></div>
    <div class="form-group"><label>API Key</label><input type="password" id="s-gemini-key" value="${escHtml(state.geminiKey||'')}" placeholder="AIza..." autocomplete="off"></div>
    <button class="btn btn-primary btn-sm" onclick="saveGeminiKey()">Save key</button>
    <div class="settings-row" style="margin-top:10px"><div><div class="settings-row-label">AI answers in Ask</div><div class="settings-row-sub">Sends each question to Google with the family’s names, calendar, to-dos, groceries, meals and workouts. Google may use what is sent on a free key to improve its products. Weigh-ins, links and passwords are not sent. Applies to every device.${(state.geminiKey||'').trim()?'':' Needs a key above.'}</div></div><button class="toggle ${state.askAi?'on':''}" aria-label="AI answers in Ask" onclick="askSetAi(!state.askAi)"></button></div>
  </div>
  <div class="settings-section"><h4>📅 Google Calendar</h4>
    <div class="settings-row"><div><div class="settings-row-label">Two-way sync</div><div class="settings-row-sub">Every 10 minutes the hub pulls in each calendar below in that person's color. Hub events go to the calendar marked "Send hub events here" (a person's own one first, otherwise the Everyone one). Share each calendar with ${state.gcalStatus&&state.gcalStatus.sa?`<b style="user-select:all">${escHtml(state.gcalStatus.sa)}</b>`:'the sync account'} and pick "Make changes to events".</div></div></div>
    ${gcalStatusHtml()}
    <div class="settings-row"><div><div class="settings-row-label">⛪ Church calendar</div><div class="settings-row-sub">Feasts, holy days and fasts from the 2019 Book of Common Prayer as all-day events on the hub calendar and Glance</div></div><button class="toggle ${churchOn()?'on':''}" onclick="setChurch('off',churchOn())"></button></div>
    <div class="settings-row"><div><div class="settings-row-label">Major feasts to Google</div><div class="settings-row-sub">Christmas, Epiphany, Easter, Ascension, Pentecost, Trinity, All Saints, feasts of our Lord, Ash Wednesday, Holy Week and Advent Sunday go to the Everyone calendar marked "Send hub events here"</div></div><button class="toggle ${churchOn()&&state.church.google!==false?'on':''}" onclick="setChurch('google',!(churchOn()&&state.church.google!==false))"></button></div>
    <div class="gcal-cals">${(state.gcalCals&&state.gcalCals.length?state.gcalCals:[{id:state.gcalId||'',member:'family',push:false}]).map(gcalCalRow).join('')}</div>
    <div style="display:flex;gap:8px;margin-top:8px"><button class="btn btn-ghost btn-sm" onclick="gcalAddRow()">+ Add calendar</button><button class="btn btn-primary btn-sm" onclick="saveGcalCals()">Save calendars</button></div>
    <details style="margin-top:12px"><summary style="font-size:.8rem;color:var(--text3);cursor:pointer">Old read-only setup (API key)</summary>
    <div class="form-group" style="margin-top:8px"><label>API Key</label><input type="text" id="s-gcal-key" value="${escHtml(state.gcalKey)}" placeholder="AIza..."></div>
    <div class="form-group"><label>Calendar ID</label><input type="text" id="s-gcal-id" value="${escHtml(state.gcalId)}" placeholder="family@group.calendar.google.com"></div>
    <button class="btn btn-ghost btn-sm" onclick="saveGcal()">Save</button></details>
  </div>
  ${pushSettingsHtml()}
  <div class="settings-section"><h4>👨‍👩‍👧‍👦 Family Members</h4>
    ${state.members.map((m,i)=>`<div class="settings-row"><div style="display:flex;align-items:center;gap:10px"><span style="width:32px;height:32px;border-radius:50%;background:${m.color}22;color:${m.color};display:flex;align-items:center;justify-content:center;overflow:hidden">${memberAvatarHtml(m,32)}</span><div><div class="settings-row-label">${escHtml(m.name)}</div><div class="settings-row-sub">${state.tasks.filter(t=>String(t.member)===String(m.id)&&!t.completed).length} active tasks</div></div></div><div style="display:flex;gap:7px"><button class="btn btn-ghost btn-sm" onclick="openEditMember(${i})">Edit</button><button class="btn btn-ghost btn-sm" style="color:var(--accent2)" onclick="removeMemberSetting(${i})">Remove</button></div></div>`).join('')}
    <div class="settings-row"><div style="display:flex;align-items:center;gap:10px"><span style="width:32px;height:32px;border-radius:50%;background:${GROCERIES.color}22;color:${GROCERIES.color};display:flex;align-items:center;justify-content:center">🛒</span><div><div class="settings-row-label">Groceries</div><div class="settings-row-sub">Built-in assignee · ${state.tasks.filter(t=>String(t.member)==='groceries'&&!t.completed).length} items to get</div></div></div><span style="font-size:.72rem;color:var(--text3)">Always available</span></div>
    <div style="display:flex;gap:8px;margin-top:12px"><input type="text" id="settings-new-member" placeholder="New member name" maxlength="24" style="flex:1;padding:9px 12px;background:var(--surface2);border:1px solid var(--border);border-radius:8px;color:var(--text);font-family:inherit;font-size:.88rem;outline:none"><button class="btn btn-ghost btn-sm" onclick="addMemberSetting()">+ Add</button></div>
  </div>
  <div class="settings-section"><h4>⚠️ Danger Zone</h4>
    <div class="settings-row"><div><div class="settings-row-label">Reset Local Cache</div><div class="settings-row-sub">Forces fresh pull from Firebase (your data is safe in the cloud)</div></div><button class="btn btn-sm" style="background:var(--accent2);color:#fff" onclick="resetAll()">Reset</button></div>
  </div>`;
}
function gcalStatusHtml(){const st=state.gcalStatus;if(!st)return`<div style="font-size:.78rem;color:var(--text3);margin:6px 0">Sync hasn't run yet.${state.gcalEvents.length?` ${state.gcalEvents.length} events loaded the old way.`:''}</div>`;return`<div style="font-size:.78rem;margin:6px 0;color:${st.ok?'var(--text3)':'var(--accent2)'}">${st.ok?'✓':'⚠️'} Last sync ${st.at?timeAgo(new Date(st.at)):'never'}${st.events!=null?` · ${st.events} event-days`:''}${(st.errors||[]).map(e=>`<div>• ${escHtml(e)}</div>`).join('')}</div>`;}
function gcalCalRow(c){const opts=[`<option value="family"${!c.member||c.member==='family'?' selected':''}>👥 Everyone</option>`].concat(state.members.map(m=>`<option value="${m.id}"${String(c.member)===String(m.id)?' selected':''}>${escHtml(m.name)}</option>`)).join('');return`<div class="gcal-cal" style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:6px 0"><input type="text" class="gc-id" value="${escHtml(c.id||'')}" placeholder="Calendar ID or Gmail address" style="flex:1 1 220px;min-width:0;padding:8px 10px;background:var(--surface2);border:1px solid var(--border);border-radius:8px;color:var(--text);font:inherit;font-size:.85rem"><select class="gc-m" style="padding:8px;border-radius:8px;border:1px solid var(--border);background:var(--surface2);color:var(--text);font:inherit;font-size:.85rem">${opts}</select><label style="font-size:.8rem;display:flex;gap:4px;align-items:center"><input type="checkbox" class="gc-p"${c.push?' checked':''}> Send hub events here</label><button class="icon-btn" onclick="this.closest('.gcal-cal').remove()" aria-label="Remove calendar">✕</button></div>`;}
function gcalAddRow(){const w=document.querySelector('.gcal-cals');if(w)w.insertAdjacentHTML('beforeend',gcalCalRow({id:'',member:'family',push:false}));}
function saveGcalCals(){if(!requireAuth())return;const db=getDb();if(!db)return;const cals=[...document.querySelectorAll('.gcal-cal')].map(r=>({id:r.querySelector('.gc-id').value.trim(),member:r.querySelector('.gc-m').value,push:r.querySelector('.gc-p').checked})).filter(c=>c.id);db.ref('gcal/calendars').set(cals).then(()=>toast('Calendars saved. They sync within 10 minutes.','success')).catch(e=>{console.error(e);toast('Failed to save','error');});}
function setChurch(k,v){if(!requireAuth())return;const db=getDb();if(!db)return;const u={[k]:v};if(k==='google'&&v)u.off=false;db.ref('gcal/church').update(u).then(()=>toast(k==='off'?(v?'Church calendar hidden':'Church calendar on'):(v?'Major feasts go to Google within 10 minutes':'Feasts come off Google within 10 minutes'),'success')).catch(e=>toast('Could not save: '+e.message,'error'));}
function saveGcal(){state.gcalKey=document.getElementById('s-gcal-key').value.trim();state.gcalId=document.getElementById('s-gcal-id').value.trim();saveConfigToFirebase();toast('Saved','success');if(state.gcalKey&&state.gcalId)fetchGoogleCalendarEvents();}
function saveGeminiKey(){state.geminiKey=(document.getElementById('s-gemini-key')||{}).value||'';state.geminiKey=String(state.geminiKey).trim();saveConfigToFirebase();toast(state.geminiKey?'Gemini key saved':'Gemini key cleared','success');}
function addMemberSetting(){const name=document.getElementById('settings-new-member').value.trim();if(!name||state.members.length>=9)return;state.members.push({name,color:COLORS[state.members.length%COLORS.length],id:genId(),avatar:null});saveConfigToFirebase();renderSidebar();renderSettings();toast(`${name} added!`,'success');}
function removeMemberSetting(i){if(!confirm(`Remove ${state.members[i].name}?`))return;state.members.splice(i,1);saveConfigToFirebase();renderSidebar();renderSettings();}
function resetAll(){if(!confirm('Reset local data and reload? (Your tasks and family stay safe in the cloud and will re-download.)'))return;localStorage.removeItem('familyhub_v2');window.location.reload();}
// ══════════════════════════════════════
// FIREBASE SYNC
// ══════════════════════════════════════
async function pushTask(task,action){
  if(!requireAuth())return;
  const db=getDb();if(!db)return;
  try{if(action==='delete')await db.ref('tasks/'+task.id).remove();else await db.ref('tasks/'+task.id).set(task);}
  catch(e){console.error('pushTask error:',e);toast('Failed to save','error');}
}
function saveConfigToFirebase(){
  if(!currentUser())return;
  const db=getDb();if(!db)return;
  persistLocalConfig();
  db.ref('config').set({members:state.members.map(m=>({id:m.id,name:m.name,color:m.color,avatar:m.avatar||null,links:m.links||[]})),lists:state.lists,gcalKey:state.gcalKey,gcalId:state.gcalId,geminiKey:state.geminiKey||'',theme:state.theme,familyLinks:state.familyLinks||[],weatherLoc:state.weatherLoc||null}).catch(e=>console.error('Config sync:',e));
}
// Offline: replay the last-known copy of a path right away (so Glance has data with no Wi-Fi), then listen live and keep the copy fresh.
var _offReplay=false;
function offOn(db,p,h,err){const k='familyhub_off_'+p;try{const c=localStorage.getItem(k);if(c){_offReplay=true;try{h({val:()=>JSON.parse(c)});}finally{_offReplay=false;}}}catch(e){console.warn('offline cache',p,e);}db.ref(p).on('value',s=>{try{localStorage.setItem(k,JSON.stringify(s.val()));}catch(_){}h(s);},err);}
function startFirebaseListener(){
  if(_fbListening)return;if(!currentUser())return;const db=getDb();if(!db)return;_fbListening=true;setSyncStatus('syncing');
  offOn(db,'tasks',snap=>{
    const data=snap.val();
    state.tasks=data?Object.values(data).map(t=>Object.assign({},t,{completed:t.completed===true||t.completed==='true',addedToCal:t.addedToCal===true||t.addedToCal==='true'})).sort((a,b)=>new Date(b.createdAt)-new Date(a.createdAt)):[];
    updateCounts();renderView();renderSidebarLists();if(typeof glanceOpen==='function'&&glanceOpen())renderGlance();if(!_offReplay){state.lastSync=new Date();setSyncStatus('ok');}autoRollTick();if(document.getElementById('kid-overlay')&&document.getElementById('kid-overlay').classList.contains('open'))renderKidMode();
  },err=>{console.error(err);setSyncStatus('error');});
  db.ref('config').on('value',snap=>{
    const data=snap.val();
    if(data){
      let changed=false;
      if(data.members&&JSON.stringify(data.members)!==JSON.stringify(state.members)){state.members=data.members;changed=true;}
      if(data.lists&&JSON.stringify(data.lists)!==JSON.stringify(state.lists)){state.lists=data.lists;changed=true;}
      if(JSON.stringify(data.familyLinks||[])!==JSON.stringify(state.familyLinks||[])){state.familyLinks=data.familyLinks||[];changed=true;}
      if(data.gcalKey!==undefined)state.gcalKey=data.gcalKey;if(data.gcalId!==undefined)state.gcalId=data.gcalId;if(data.geminiKey!==undefined)state.geminiKey=data.geminiKey;
      {const wl=data.weatherLoc||null;if(JSON.stringify(wl)!==JSON.stringify(state.weatherLoc||null)){state.weatherLoc=wl;weatherTick();}}
      if(data.theme&&data.theme!==state.theme){state.theme=data.theme;applyTheme(state.theme);}
      persistLocalConfig();
      if(changed){renderSidebar();renderSidebarLists();renderView();}
    }else saveConfigToFirebase();
  });
  db.ref('workout/weights').on('value',snap=>{const d=snap.val();state.weights=d?Object.values(d):[];if(state.mainView==='workout'&&!amrap)renderWorkout();},e=>console.error('weights',e));
  db.ref('workout/sessions').on('value',snap=>{const d=snap.val();state.sessions=d?Object.values(d):[];updateCounts();if(state.mainView==='workout'&&!amrap)renderWorkout();else if(state.mainView==='overview'||state.mainView==='calendar'||(state.mainView==='tasks'&&state.currentView==='myday'))renderView();if(typeof glanceOpen==='function'&&glanceOpen())renderGlance();const kid=document.getElementById('kid-overlay');if(kid&&kid.classList.contains('open')&&typeof renderKidMode==='function')renderKidMode();},e=>console.error('sessions',e));
  offOn(db,'meals',snap=>{const d=snap.val()||{};state.meals={plan:d.plan||{},library:d.library||{},freezer:d.freezer||{}};state.mealsReady=true;if(glanceOpen())renderGlance();if(state.mainView==='meals'&&!document.getElementById('meal-modal'))renderMeals();dinnerShopTick();},e=>console.error('meals',e));
  offOn(db,'groceries',snap=>{const d=snap.val()||{};state.groc={items:d.items||{}};state.grocReady=true;if(state.mainView==='groceries'&&!document.getElementById('groc-modal'))renderGroceries();if(document.getElementById('groc-modal'))renderGrocPicker();if(glanceOpen())renderGlance();if(state.mainView==='overview')renderOverview();if(storeOpen())renderStoreMode();dinnerShopTick();},e=>console.error('groceries',e));
  offOn(db,'gcal',snap=>{const d=snap.val()||{};state.gcalCals=Object.values(d.calendars||{}).filter(c=>c&&c.id);state.gcalStatus=d.status||null;state.church=d.church||{};state.gcalSynced=!!(d.events||d.status&&d.status.events!=null);if(state.gcalSynced)state.gcalEvents=Object.values(d.events||{});if(state.mainView==='calendar')renderCalendar();else if(state.mainView==='overview'||state.mainView==='tasks')renderView();if(state.mainView==='settings'&&!document.activeElement?.closest?.('.gcal-cals'))renderSettings();if(glanceOpen())renderGlance();},e=>console.error('gcal',e));
  db.ref('ask').on('value',snap=>{state.askAi=!!(snap.val()||{}).ai;if(askOpen())askKeepScroll();if(state.mainView==='settings'&&!document.activeElement?.closest?.('.settings-section'))renderSettings();},e=>console.error('ask',e));
  db.ref('workout/meta').on('value',snap=>{state.workoutMeta=snap.val()||{};if(state.mainView==='workout'&&!amrap)renderWorkout();},e=>console.error('wmeta',e));
}
function setSyncStatus(s){const dot=document.getElementById('sync-dot'),txt=document.getElementById('sync-text');if(!dot)return;dot.className='sync-dot'+(s==='syncing'?' syncing':s==='error'?' error':'');txt.textContent=s==='syncing'?'Syncing…':s==='error'?'Sync error':state.lastSync?'Synced '+timeAgo(state.lastSync):'Connected';}
// ══════════════════════════════════════
// MASS UPDATE
// ══════════════════════════════════════
function openMassUpdate(){
  const ex=document.getElementById('mass-update-modal');if(ex)ex.remove();
  const mo='<option value="">— Any member —</option>'+assignablePeople().map(m=>`<option value="${m.id}">${escHtml(m.name)}</option>`).join('');
  const lo='<option value="">— Any list —</option>'+state.lists.map(l=>`<option value="${l.id}">${l.emoji} ${escHtml(l.name)}</option>`).join('');
  document.body.insertAdjacentHTML('beforeend',`<div class="modal-overlay open" id="mass-update-modal" style="z-index:2000"><div class="modal" style="width:600px;max-width:96vw">
  <h3>⚡ Mass Update Tasks</h3>
  <p style="font-size:.82rem;color:var(--text3);margin-bottom:18px">Filter, select, then apply an action.</p>
  <div style="background:var(--surface2);border-radius:10px;padding:14px;margin-bottom:16px">
    <div style="font-size:.7rem;font-weight:700;color:var(--accent5);letter-spacing:.08em;text-transform:uppercase;margin-bottom:10px">Filter</div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
      <div class="form-group" style="margin:0"><label>Member</label><select id="mu-filter-member">${mo}</select></div>
      <div class="form-group" style="margin:0"><label>Priority</label><select id="mu-filter-priority"><option value="">— Any —</option><option value="high">🔴 High</option><option value="medium">🟡 Medium</option><option value="low">🟢 Low</option><option value="none">None</option></select></div>
      <div class="form-group" style="margin:0"><label>List</label><select id="mu-filter-list">${lo}</select></div>
      <div class="form-group" style="margin:0"><label>Status</label><select id="mu-filter-status"><option value="active">Active</option><option value="completed">Completed</option><option value="all">All</option></select></div>
    </div>
    <div style="display:flex;gap:8px;margin-top:10px"><input type="text" id="mu-filter-search" placeholder="Search title…" style="flex:1;padding:8px 12px;background:var(--surface3);border:1px solid var(--border);border-radius:8px;color:var(--text);font-family:inherit;font-size:.88rem;outline:none"><button class="btn btn-ghost btn-sm" onclick="massUpdateRunFilter()">Apply</button></div>
  </div>
  <div style="max-height:260px;overflow-y:auto;border:1px solid var(--border);border-radius:10px;margin-bottom:14px" id="mu-task-list"><div style="padding:20px;text-align:center;color:var(--text3);font-size:.84rem">Apply a filter to see tasks</div></div>
  <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px"><span id="mu-selected-count" style="font-size:.8rem;color:var(--text3)">0 tasks selected</span><div style="display:flex;gap:8px"><button class="btn btn-ghost btn-sm" onclick="massSelectAll()">Select All</button><button class="btn btn-ghost btn-sm" onclick="massSelectNone()">Select None</button></div></div>
  <div style="background:var(--surface2);border-radius:10px;padding:14px">
    <div style="font-size:.7rem;font-weight:700;color:var(--accent5);letter-spacing:.08em;text-transform:uppercase;margin-bottom:10px">Action</div>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
      <div class="form-group" style="margin:0"><label>Action Type</label><select id="mu-action-type" onchange="massUpdateToggleActionFields()"><option value="">— Choose —</option><option value="reassign">Reassign</option><option value="priority">Change priority</option><option value="due">Set due date</option><option value="duration">Set duration</option><option value="starton">Set start on</option><option value="list">Move to list</option><option value="status">Change status</option><option value="complete">Mark complete</option><option value="incomplete">Mark incomplete</option><option value="kind">Set type (Event / School / Chore / To-do)</option><option value="delete">🗑️ Delete</option></select></div>
      <div class="form-group" style="margin:0" id="mu-action-value-wrap"></div>
    </div>
  </div>
  <div class="modal-actions"><button class="btn btn-ghost" onclick="closeMassUpdate()">Cancel</button><button class="btn btn-primary" onclick="massUpdateApply()">Apply to Selected</button></div>
  </div></div>`);
  document.getElementById('mass-update-modal').addEventListener('click',e=>{if(e.target===document.getElementById('mass-update-modal')&&window._downEl===e.target)closeMassUpdate();});
  massUpdateRunFilter();
}
function closeMassUpdate(){const m=document.getElementById('mass-update-modal');if(m)m.remove();}
function massUpdateRunFilter(){
  const fm=document.getElementById('mu-filter-member')?.value||'';const fp=document.getElementById('mu-filter-priority')?.value||'';const fl=document.getElementById('mu-filter-list')?.value||'';const fs=document.getElementById('mu-filter-status')?.value||'active';const fq=(document.getElementById('mu-filter-search')?.value||'').toLowerCase().trim();
  let tasks=[...state.tasks];if(fm)tasks=tasks.filter(t=>String(t.member)===fm);if(fp)tasks=tasks.filter(t=>(t.priority||'none')===fp);if(fl)tasks=tasks.filter(t=>(t.listId||'')===fl);if(fs==='active')tasks=tasks.filter(t=>!t.completed);if(fs==='completed')tasks=tasks.filter(t=>t.completed);if(fq)tasks=tasks.filter(t=>t.title.toLowerCase().includes(fq));
  const container=document.getElementById('mu-task-list');if(!tasks.length){container.innerHTML='<div style="padding:20px;text-align:center;color:var(--text3);font-size:.84rem">No tasks match</div>';massUpdateSelectedCount();return;}
  const today=todayStr();
  container.innerHTML=tasks.map(t=>{const m=findMember(t.member);const lst=t.listId?state.lists.find(l=>l.id===t.listId):null;const ov=!t.completed&&t.dueDate&&t.dueDate<today;
  return`<label style="display:flex;align-items:center;gap:10px;padding:9px 12px;border-bottom:1px solid var(--border);cursor:pointer" onmouseover="this.style.background='var(--surface3)'" onmouseout="this.style.background=''">
    <input type="checkbox" class="mu-task-cb" data-id="${t.id}" style="width:15px;height:15px;cursor:pointer;flex-shrink:0" onchange="massUpdateSelectedCount()">
    <span style="flex:1;min-width:0">
      <span style="font-size:.87rem;font-weight:500;${t.completed?'text-decoration:line-through;opacity:.5':''}">${escHtml(t.title)}</span>
      <span style="display:flex;gap:5px;flex-wrap:wrap;margin-top:2px">
        ${m?`<span style="font-size:.7rem;background:${m.color}22;color:${m.color};padding:1px 7px;border-radius:10px">${escHtml(m.name)}</span>`:''}
        ${lst?`<span style="font-size:.7rem;background:${lst.color}22;color:${lst.color};padding:1px 7px;border-radius:10px">${lst.emoji} ${escHtml(lst.name)}</span>`:''}
        ${t.duration?`<span style="font-size:.7rem;background:rgba(76,140,158,.15);color:#3F7A8A;padding:1px 7px;border-radius:10px">⏱ ${durationLabel(t.duration)}</span>`:''}
        ${t.startOn?`<span style="font-size:.7rem;background:rgba(56,178,172,.15);color:#38b2ac;padding:1px 7px;border-radius:10px">📆 ${startOnLabel(t.startOn)}</span>`:''}
        ${t.dueDate?`<span style="font-size:.7rem;color:${ov?'var(--accent2)':'var(--text3)'}">${ov?'⚠':'📅'} ${formatDate(t.dueDate)}</span>`:''}
      </span>
    </span>
  </label>`;}).join('');
  massUpdateSelectedCount();
}
function massUpdateSelectedCount(){const cbs=document.querySelectorAll('.mu-task-cb:checked');const el=document.getElementById('mu-selected-count');if(el)el.textContent=cbs.length+' task'+(cbs.length!==1?'s':'')+' selected';}
function massSelectAll(){document.querySelectorAll('.mu-task-cb').forEach(cb=>cb.checked=true);massUpdateSelectedCount();}
function massSelectNone(){document.querySelectorAll('.mu-task-cb').forEach(cb=>cb.checked=false);massUpdateSelectedCount();}
function massUpdateToggleActionFields(){
  const type=document.getElementById('mu-action-type')?.value;const wrap=document.getElementById('mu-action-value-wrap');if(!wrap)return;
  const mo=assignablePeople().map(m=>`<option value="${m.id}">${escHtml(m.name)}</option>`).join('');
  const lo='<option value="">No list</option>'+state.lists.map(l=>`<option value="${l.id}">${l.emoji} ${escHtml(l.name)}</option>`).join('');
  const dro=DURATIONS.map(d=>`<option value="${d.v}">${d.label}</option>`).join('');
  const sto=STARTONS.map(s=>`<option value="${s.v}">${s.label}</option>`).join('');
  const fields={kind:`<label>Type</label><select id="mu-action-val"><option value="event">📅 Event</option><option value="school">📚 School to-do</option><option value="chore">🧹 Chore to-do</option><option value="todo">✅ Other to-do</option><option value="">Auto (from title)</option></select>`,reassign:`<label>Assign To</label><select id="mu-action-val"><option value="family">All Family</option>${mo}</select>`,priority:`<label>Priority</label><select id="mu-action-val"><option value="none">None</option><option value="low">🟢 Low</option><option value="medium">🟡 Medium</option><option value="high">🔴 High</option></select>`,due:`<label>Due Date</label><input type="date" id="mu-action-val">`,duration:`<label>Duration</label><select id="mu-action-val"><option value="">— None —</option>${dro}</select>`,starton:`<label>Start On</label><select id="mu-action-val"><option value="">— None —</option>${sto}</select>`,list:`<label>List</label><select id="mu-action-val">${lo}</select>`,status:`<label>Status</label><select id="mu-action-val"><option value="notstarted">⬜ Not Started</option><option value="inprogress">🔵 In Progress</option><option value="complete">✅ Complete</option></select>`,complete:'',incomplete:'',delete:''};
  if(type&&fields[type]!==undefined)wrap.innerHTML=fields[type]?`<div class="form-group" style="margin:0">${fields[type]}</div>`:`<div style="display:flex;align-items:flex-end;padding-bottom:4px"><span style="font-size:.8rem;color:var(--text3)">No extra value needed</span></div>`;else wrap.innerHTML='';
}
async function massUpdateApply(){
  const type=document.getElementById('mu-action-type')?.value;if(!type){toast('Choose an action','error');return;}
  const ids=[...document.querySelectorAll('.mu-task-cb:checked')].map(cb=>cb.dataset.id);if(!ids.length){toast('No tasks selected','error');return;}
  if(type==='delete'&&!confirm(`Delete ${ids.length} task${ids.length!==1?'s':''}?`))return;
  const av=document.getElementById('mu-action-val')?.value??'';let n=0;
  for(const id of ids){const t=state.tasks.find(x=>String(x.id)===String(id));if(!t)continue;if(type==='delete'){await pushTask({id},'delete');}else{const u=Object.assign({},t);if(type==='reassign')u.member=av;if(type==='kind')u.kind=av;if(type==='priority')u.priority=av;if(type==='due')u.dueDate=av;if(type==='duration')u.duration=av;if(type==='starton')u.startOn=av;if(type==='list')u.listId=av;if(type==='status'){u.status=av;u.completed=av==='complete';u.completedAt=av==='complete'?new Date().toISOString():'';}if(type==='complete'){u.completed=true;u.completedAt=new Date().toISOString();u.status='complete';}if(type==='incomplete'){u.completed=false;u.completedAt='';u.status='notstarted';}await pushTask(u,'update');}n++;}
  const lbl={kind:'Type set',reassign:'Reassigned',priority:'Priority updated',due:'Due date set',duration:'Duration set',starton:'Start-on set',list:'Moved',status:'Status updated',complete:'Marked complete',incomplete:'Marked incomplete',delete:'Deleted'};
  toast(`${lbl[type]}: ${n} task${n!==1?'s':''}`, 'success');closeMassUpdate();
}
// ══════════════════════════════════════
// RENDER VIEW
// ══════════════════════════════════════
function renderView(){
  if(state.mainView==='overview')renderOverview();
  else if(state.mainView==='calendar')renderCalendar();
  else if(state.mainView==='settings')renderSettings();
  else if(state.mainView==='import')renderImport();
  else if(state.mainView==='office')renderOffice();
  else if(state.mainView==='links')renderFamilyLinksHub();
  else if(state.mainView==='meals')renderMeals();
  else if(state.mainView==='groceries')renderGroceries();
  else if(state.mainView==='workout'&&!amrap)renderWorkout();
  else if(state.mainView==='list'&&state.currentListId)renderListView(state.currentListId);
  else if(state.mainView==='tasks'&&state.currentView==='links')renderLinks(state.currentMember);
  else renderTasksView();
}
// ══════════════════════════════════════
// QUICK LINKS (per-member + family)
// ══════════════════════════════════════
function getLinks(scope){
  if(scope==='family')return state.familyLinks||[];
  const m=state.members.find(x=>String(x.id)===String(scope));
  return m?(m.links||[]):[];
}
function linksArrayRef(scope){
  if(scope==='family'){if(!Array.isArray(state.familyLinks))state.familyLinks=[];return state.familyLinks;}
  const m=state.members.find(x=>String(x.id)===String(scope));if(!m)return null;if(!Array.isArray(m.links))m.links=[];return m.links;
}
function linkHost(url){try{return new URL(url).hostname.replace(/^www\./,'');}catch(_){return'';}}
function linkTileHtml(scope,l,color){
  const host=linkHost(l.url);
  const fav=host?`https://www.google.com/s2/favicons?domain=${encodeURIComponent(host)}&sz=64`:'';
  const icoInner=fav?`<img src="${escHtml(fav)}" alt="" onerror="this.style.display='none';this.nextElementSibling.style.display='flex'"><span class="link-emoji" style="display:none">${l.icon||'🔗'}</span>`:`<span class="link-emoji">${l.icon||'🔗'}</span>`;
  return `<div class="link-tile" style="--lc:${color}" onclick="openLink('${scope}','${l.id}')">
    <div class="link-actions">
      <button class="link-act" onclick="event.stopPropagation();editLink('${scope}','${l.id}')" title="Edit">✏️</button>
      <button class="link-act del" onclick="event.stopPropagation();deleteLink('${scope}','${l.id}')" title="Remove">🗑️</button>
    </div>
    <div class="link-ico">${icoInner}</div>
    <div class="link-name">${escHtml(l.title)}</div>
    ${host?`<div class="link-host">${escHtml(host)}</div>`:''}
  </div>`;
}
function linkGridHtml(scope,links,color,prefix){
  return '<div class="link-grid">'+(prefix||'')+links.map(l=>linkTileHtml(scope,l,color)).join('')+'</div>';
}
function renderLinks(scope){
  state.linkScope=scope;
  const isFamily=scope==='family';
  const m=isFamily?null:state.members.find(x=>String(x.id)===String(scope));
  if(!isFamily&&!m){selectMember('family',document.querySelector('[data-member="family"]'));return;}
  const links=getLinks(scope);
  const color=isFamily?'var(--accent)':m.color;
  const who=!isFamily?wkWhoOf(m):'';
  const prefix=who?workoutTileHtml(who):'';
  const heading=isFamily?'Household Links':escHtml(m.name)+"’s Links";
  document.getElementById('topbar-title').textContent=isFamily?'All Family':escHtml(m.name);
  document.getElementById('topbar-color').style.background=color;
  let html=`<div class="links-head"><div><div class="links-title">🔗 ${heading}</div><div class="links-sub">${links.length} link${links.length!==1?'s':''} · tap to open in a new tab</div></div><button class="btn btn-primary btn-sm" onclick="openAddLink('${scope}')">+ Add Link</button></div>`;
  if(!links.length&&!prefix)html+=`<div class="tasks-empty"><span class="emoji">🔗</span><div style="font-weight:600">No links yet</div><div style="font-size:.8rem;margin-top:5px">Add the sites ${isFamily?'your family':escHtml(m.name)} use${isFamily?'':'s'} most</div></div>`;
  else html+=linkGridHtml(scope,links,color,prefix);
  document.getElementById('main-content').innerHTML=html;
}
function linkSectionHtml(scope,labelHtml,color,prefix){
  const links=getLinks(scope);
  let h=`<div style="margin:24px 0 12px;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap">
    <div style="display:flex;align-items:center;gap:9px;font-family:'Outfit',serif;font-size:1.18rem"><span style="width:6px;height:24px;border-radius:3px;background:${color};flex-shrink:0"></span>${labelHtml}<span style="font-family:'Inter',var(--emoji);font-size:.74rem;font-weight:600;color:var(--text3)">${links.length}</span></div>
    <button class="btn btn-ghost btn-sm" onclick="openAddLink('${scope}')">+ Add Link</button>
  </div>`;
  if(!links.length&&!prefix)h+=`<div style="font-size:.8rem;color:var(--text3);padding:2px 0 4px">No links yet — tap “+ Add Link”.</div>`;
  else h+=linkGridHtml(scope,links,color,prefix||'');
  return h;
}
function renderFamilyLinksHub(){
  document.getElementById('view-tabs').style.display='none';
  document.getElementById('topbar-title').textContent='Family Links';
  document.getElementById('topbar-color').style.background='var(--accent)';
  let html=`<div class="links-head"><div><div class="links-title">🔗 Family Links</div><div class="links-sub">Each person’s own links, plus shared household links · tap any tile to open</div></div></div>`;
  html+=linkSectionHtml('family','🏠 Household (shared)','var(--accent)');
  state.members.forEach(m=>{
    const av=`<span class="m-avatar" style="width:26px;height:26px;border-radius:50%;background:${m.color}22;color:${m.color};display:inline-flex;align-items:center;justify-content:center;overflow:hidden;font-size:.72rem;font-weight:700">${memberAvatarHtml(m,26)}</span>`;
    const who=wkWhoOf(m);
    html+=linkSectionHtml(String(m.id), av+escHtml(m.name), m.color, who?workoutTileHtml(who):'');
  });
  document.getElementById('main-content').innerHTML=html;
}
function openLink(scope,id){const l=getLinks(scope).find(x=>String(x.id)===String(id));if(l&&l.url)window.open(l.url,'_blank','noopener');}
var linkScope='family',editingLinkId=null,linkIconSelected='🔗';
function buildLinkEmojiGrid(){document.getElementById('link-emoji-grid').innerHTML=LINK_EMOJIS.map(e=>`<button type="button" class="avatar-emoji-btn ${e===linkIconSelected?'selected':''}" onclick="linkIconSelected='${e}';buildLinkEmojiGrid()">${e}</button>`).join('');}
function openAddLink(scope){linkScope=scope;editingLinkId=null;linkIconSelected='🔗';document.getElementById('link-modal-title').textContent='Add Link';document.getElementById('lk-name').value='';document.getElementById('lk-url').value='';buildLinkEmojiGrid();document.getElementById('link-modal').classList.add('open');}
function editLink(scope,id){const l=getLinks(scope).find(x=>String(x.id)===String(id));if(!l)return;linkScope=scope;editingLinkId=id;linkIconSelected=l.icon||'🔗';document.getElementById('link-modal-title').textContent='Edit Link';document.getElementById('lk-name').value=l.title;document.getElementById('lk-url').value=l.url;buildLinkEmojiGrid();document.getElementById('link-modal').classList.add('open');}
function saveLink(){
  const name=document.getElementById('lk-name').value.trim();let url=document.getElementById('lk-url').value.trim();
  if(!name){toast('Enter a name','error');return;}
  if(!url){toast('Enter a web address','error');return;}
  if(!/^https?:\/\//i.test(url))url='https://'+url;
  const arr=linksArrayRef(linkScope);if(!arr){toast('Could not save link','error');return;}
  if(editingLinkId){const l=arr.find(x=>String(x.id)===String(editingLinkId));if(l){l.title=name;l.url=url;l.icon=linkIconSelected;}}
  else arr.push({id:genId(),title:name,url,icon:linkIconSelected});
  saveConfigToFirebase();closeModal('link-modal');renderLinks(linkScope);toast('Link saved!','success');
}
function deleteLink(scope,id){if(!confirm('Remove this link?'))return;const arr=linksArrayRef(scope);if(!arr)return;const i=arr.findIndex(x=>String(x.id)===String(id));if(i>-1)arr.splice(i,1);saveConfigToFirebase();renderLinks(scope);toast('Link removed','info');}
