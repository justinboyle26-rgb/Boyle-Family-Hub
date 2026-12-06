// ══════════════════════════════════════
// FLYER → EVENTS
// Snap or pick a photo of a flyer. The hub shrinks it and queues it at flyers/queue/{id};
// .github/flyer-events.mjs (Actions, every 5 min, stays awake a few minutes after the flyer screen is opened)
// reads it with Claude, writes flyers/jobs/{id} with the events and deletes the photo. Review here, then add.
// ══════════════════════════════════════
var flyerJobs={},flyerStatus=null,flyerOn=false,flyerSeen={},flyerSig='';
function flyerListen(){if(flyerOn||!currentUser())return;const db=getDb();if(!db)return;flyerOn=true;
  db.ref('flyers/jobs').on('value',s=>{const v=s.val()||{};Object.keys(v).forEach(id=>{const j=v[id];if(j&&j.status==='ready'&&flyerSeen[id]==='queued')toast(`Flyer read: ${(j.events||[]).length} event${(j.events||[]).length===1?'':'s'} to review`,'success');if(j)flyerSeen[id]=j.status;});flyerJobs=v;flyerRefresh();},()=>{flyerOn=false;});
  db.ref('flyers/status').on('value',s=>{flyerStatus=s.val();flyerRefresh();},()=>{});}
setInterval(flyerListen,4000);
function flyerReady(){return Object.values(flyerJobs).filter(j=>j&&j.status==='ready').length;}
function flyerBtn(){const n=flyerReady();return`<button class="btn btn-ghost btn-sm flyer-btn" onclick="openFlyer()" title="Turn a flyer photo into events">📷 Flyer${n?`<span class="flyer-badge">${n}</span>`:''}</button>`;}
function flyerRefresh(){document.querySelectorAll('.flyer-btn').forEach(b=>{const n=flyerReady();b.innerHTML='📷 Flyer'+(n?`<span class="flyer-badge">${n}</span>`:'');});const m=document.getElementById('flyer-modal'),sig=JSON.stringify([Object.keys(flyerJobs).map(id=>id+(flyerJobs[id]||{}).status),!!(flyerStatus||{}).needKey]);if(m&&m.classList.contains('open')&&sig!==flyerSig)renderFlyer();}
function flyerWake(){const db=getDb();if(db)db.ref('flyers/wake').set(firebase.database.ServerValue.TIMESTAMP).catch(()=>{});}
function openFlyer(){if(!requireAuth())return;flyerListen();let m=document.getElementById('flyer-modal');if(!m){m=document.createElement('div');m.className='modal-overlay';m.id='flyer-modal';m.innerHTML='<div class="modal flyer-modal" id="flyer-body"></div>';m.addEventListener('click',e=>{if(e.target===m)closeModal('flyer-modal');});document.body.appendChild(m);}renderFlyer();m.classList.add('open');flyerWake();}
function flyerAgo(ts){const m=Math.round((Date.now()-ts)/60000);return m<1?'just now':m<60?m+' min ago':Math.round(m/60)+' hr ago';}
function flyerMemberOpts(sel){return`<option value="family">Everyone</option>`+state.members.map(m=>`<option value="${m.id}" ${String(m.id)===String(sel)?'selected':''}>${escHtml(m.name)}</option>`).join('');}
function flyerWho(name){const n=String(name||'').trim().toLowerCase();if(!n)return'family';const m=state.members.find(x=>String(x.name).toLowerCase()===n)||state.members.find(x=>n.includes(String(x.name).toLowerCase()));return m?m.id:'family';}
function renderFlyer(){const el=document.getElementById('flyer-body');if(!el)return;flyerSig=JSON.stringify([Object.keys(flyerJobs).map(id=>id+(flyerJobs[id]||{}).status),!!(flyerStatus||{}).needKey]);
  const ids=Object.keys(flyerJobs).filter(id=>flyerJobs[id]).sort((a,b)=>(flyerJobs[b].at||0)-(flyerJobs[a].at||0));
  const st=flyerStatus||{};const warn=st.needKey?'<div class="flyer-note warn">The flyer reader isn\'t set up yet: it needs the Claude API key added to GitHub. Photos wait here until then.</div>':'';
  const jobs=ids.map(id=>{const j=flyerJobs[id];
    if(j.status==='ready'){const evs=j.events||[];return`<div class="flyer-job" data-id="${id}"><div class="flyer-job-head"><b>${evs.length?`Found ${evs.length} event${evs.length===1?'':'s'}`:'No dates found'}</b><span>${escHtml(flyerAgo(j.at||Date.now()))}</span></div>${j.note?`<div class="flyer-note">${escHtml(j.note)}</div>`:''}
      ${evs.map((e,i)=>`<div class="flyer-ev" data-i="${i}"><input type="checkbox" class="fe-on" checked aria-label="Add this event"><input type="text" class="fe-title" value="${escHtml(e.title)}" placeholder="Event"><input type="date" class="fe-date" value="${escHtml(e.date)}"><input type="time" class="fe-start" value="${escHtml(e.start)}" aria-label="Start"><input type="time" class="fe-end" value="${escHtml(e.end)}" aria-label="End"><select class="fe-who">${flyerMemberOpts(flyerWho(e.who))}</select></div>`).join('')}
      <div class="flyer-actions"><button class="btn btn-ghost btn-sm" onclick="flyerDiscard('${id}')">Discard</button>${evs.length?`<button class="btn btn-primary btn-sm" onclick="flyerAdd('${id}')">Add to calendar</button>`:''}</div></div>`;}
    if(j.status==='error')return`<div class="flyer-job"><div class="flyer-job-head"><b>Couldn't read that flyer</b><span>${escHtml(flyerAgo(j.at||Date.now()))}</span></div><div class="flyer-note">${escHtml(j.error||'Try a clearer, closer photo.')}</div><div class="flyer-actions"><button class="btn btn-ghost btn-sm" onclick="flyerDiscard('${id}')">Dismiss</button></div></div>`;
    return`<div class="flyer-job"><div class="flyer-job-head"><b>⏳ Reading flyer…</b><span>sent ${escHtml(flyerAgo(j.at||Date.now()))}</span></div><div class="flyer-note">Usually ready in 1 to 5 minutes. You can close this; it'll wait here for you.</div><div class="flyer-actions"><button class="btn btn-ghost btn-sm" onclick="flyerDiscard('${id}')">Cancel</button></div></div>`;}).join('');
  el.innerHTML=`<h3>📷 Snap a flyer</h3><p class="flyer-sub">Take or choose a photo of a flyer or schedule. Its dates come back here for you to check, then go on the calendar.</p>${warn}
    <label class="btn btn-primary flyer-pick">Take or choose a photo<input type="file" accept="image/*" hidden onchange="flyerPicked(this)"></label>${jobs}
    <div class="modal-actions"><button class="btn btn-ghost" onclick="closeModal('flyer-modal')">Close</button></div>`;}
function flyerShrink(file){return new Promise((res,rej)=>{const url=URL.createObjectURL(file),img=new Image();img.onload=()=>{const s=Math.min(1,1600/Math.max(img.width,img.height)),c=document.createElement('canvas');c.width=Math.round(img.width*s);c.height=Math.round(img.height*s);c.getContext('2d').drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(url);res(c.toDataURL('image/jpeg',0.85).split(',')[1]);};img.onerror=()=>{URL.revokeObjectURL(url);rej(new Error('That photo type can\'t be opened here'));};img.src=url;});}
async function flyerPicked(inp){const f=inp.files&&inp.files[0];inp.value='';if(!f||!requireAuth())return;const db=getDb();if(!db)return;
  try{toast('Sending flyer…','info');const img=await flyerShrink(f),id=genId(),at=Date.now(),by=state.currentMember||'family';
    await db.ref('flyers/queue/'+id).set({img,at,by,tz:Intl.DateTimeFormat().resolvedOptions().timeZone||'',today:todayStr(),members:state.members.map(m=>m.name)});
    await db.ref('flyers/jobs/'+id).set({status:'queued',at,by});flyerSeen[id]='queued';flyerWake();toast('Flyer sent. Dates will show here to review.','success');
  }catch(e){console.error(e);toast('Couldn\'t send the flyer: '+(e.message||e),'error');}}
function flyerDiscard(id){const db=getDb();if(!db)return;db.ref('flyers/jobs/'+id).remove();db.ref('flyers/queue/'+id).remove();}
function flyerAdd(id){const box=document.querySelector(`.flyer-job[data-id="${id}"]`);if(!box)return;let n=0;
  box.querySelectorAll('.flyer-ev').forEach(r=>{const q=c=>r.querySelector(c);if(!q('.fe-on').checked)return;const title=q('.fe-title').value.trim(),date=q('.fe-date').value;if(!title||!date)return;
    const ev=(flyerJobs[id].events||[])[+r.dataset.i]||{},start=q('.fe-start').value,end=start?q('.fe-end').value:'';
    pushTask(makeTask(title,{kind:'event',member:q('.fe-who').value,dueDate:date,dueTime:start,endTime:end,endDate:ev.endDate&&ev.endDate>date?ev.endDate:'',allDay:!start,notes:ev.notes||''}),'add');n++;});
  if(!n){toast('Pick at least one event with a name and date','error');return;}
  flyerDiscard(id);toast(`Added ${n} event${n===1?'':'s'} to the calendar`,'success');}
