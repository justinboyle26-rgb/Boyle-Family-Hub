// ══════════════════════════════════════
// OVERVIEW
// ══════════════════════════════════════
// ══════════════════════════════════════
// OVERVIEW (new look: greeting, stat tiles, progress rings, coming up)
// ══════════════════════════════════════
function ovRingSvg(pct,color,size){
  const r=size/2-4,c=2*Math.PI*r,off=(c*(1-pct/100)).toFixed(1);
  return`<svg class="ov-ring" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" aria-hidden="true"><circle cx="${size/2}" cy="${size/2}" r="${r}" fill="none" stroke="rgba(15,40,80,.09)" stroke-width="4"></circle><circle cx="${size/2}" cy="${size/2}" r="${r}" fill="none" stroke="${color}" stroke-width="4" stroke-linecap="round" stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${off}" transform="rotate(-90 ${size/2} ${size/2})"></circle></svg>`;
}
function ovMemberStats(id){
  const today=todayStr();const mt=state.tasks.filter(t=>String(t.member)===String(id)&&!isEvent(t));
  const active=mt.filter(t=>!t.completed),done=mt.filter(t=>t.completed),late=active.filter(t=>t.dueDate&&t.dueDate<today);
  const leftToday=active.filter(t=>t.dueDate&&t.dueDate<=today).length+(wkPending(id)?1:0);
  const total=active.length+done.length;const pct=total?Math.round(done.length/total*100):0;
  let next=active.slice().sort((a,b)=>((a.dueDate||'9999')+(a.dueTime||'99')).localeCompare((b.dueDate||'9999')+(b.dueTime||'99')))[0];
  if(wkPending(id)&&!(next&&next.dueDate&&next.dueDate<=today))next={title:'Street Parking',dueDate:today};
  return{active:active.length,done:done.length,late:late.length,leftToday,total,pct,next};
}
function ovGreeting(){const h=new Date().getHours();return h<12?'Good morning':h<17?'Good afternoon':'Good evening';}
function renderOverview(){
  document.getElementById('view-tabs').style.display='none';
  document.getElementById('topbar-title').textContent='Family Overview';
  document.getElementById('topbar-color').style.background='var(--accent)';
  const today=todayStr();const weekAgo=Date.now()-7*86400000;
  const people=state.tasks.filter(t=>String(t.member)!=='groceries'&&!isEvent(t));
  const dueToday=people.filter(t=>!t.completed&&t.dueDate===today).length+wkOpenOn(today).length;
  const overdue=people.filter(t=>!t.completed&&t.dueDate&&t.dueDate<today).length;
  const groc=grocNeed().length;
  const doneWeek=people.filter(t=>t.completed&&t.completedAt&&new Date(t.completedAt).getTime()>=weekAgo).length;
  let html=`<div class="ov-head"><div><div class="ov-date">${new Date().toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric'})}</div><h1 class="ov-greet">${ovGreeting()}, Boyle family</h1></div><button class="btn btn-ghost btn-sm" onclick="showGlance()">🖥 Glance screen</button></div>
  ${briefHtml('ov')}<div class="ov-stats">
    <div class="ov-stat"><div class="l">Due today</div><div class="n">${dueToday}</div></div>
    <div class="ov-stat"><div class="l">Overdue</div><div class="n" style="color:${overdue?'var(--accent2)':'inherit'}">${overdue}</div></div>
    <div class="ov-stat"><div class="l">Groceries to get</div><div class="n" style="color:var(--accent4)">${groc}</div></div>
    <div class="ov-stat"><div class="l">Done this week</div><div class="n" style="color:var(--accent3)">${doneWeek}</div></div>
  </div><div class="ov-grid">`;
  state.members.forEach((m,idx)=>{
    const s=ovMemberStats(m.id);
    html+=`<div class="ov-card" onclick="selectMemberFromCard('${m.id}')">
      <div class="ov-card-top"><div class="ov-av-wrap">${ovRingSvg(s.pct,m.color,64)}<span class="ov-av" style="background:${hexA(m.color,'22')};color:${m.color}">${memberAvatarHtml(m,48)}</span></div>
        <div class="ov-who"><div class="ov-name">${escHtml(m.name)}</div><div class="ov-sub">${s.total?`${s.pct}% complete`:'No tasks yet'}</div></div>
        <button class="icon-btn ov-edit" onclick="event.stopPropagation();openEditMember(${idx})" title="Edit ${escHtml(m.name)}" aria-label="Edit ${escHtml(m.name)}">✏️</button></div>
      <div class="ov-nums"><div><b>${s.active}</b><span>Active</span></div><div><b>${s.done}</b><span>Done</span></div><div><b style="color:${s.late?'var(--accent2)':'inherit'}">${s.late}</b><span>Late</span></div></div>
      <div class="ov-next"><span>Up next</span>${s.next?escHtml(s.next.title)+(s.next.dueDate?` · ${s.next.dueDate===today?'today':formatDate(s.next.dueDate)}`:''):'All caught up 🎉'}</div>
    </div>`;
  });
  {const nd=grocNeed(),lw=grocLow();
   html+=`<div class="ov-card" onclick="navTo('groceries')"><div class="ov-card-top"><div class="ov-av-wrap"><span class="ov-av" style="inset:4px;background:rgba(184,110,0,.12);color:var(--accent4)">🛒</span></div><div class="ov-who"><div class="ov-name">Groceries</div><div class="ov-sub">${nd.length} needed · ${lw.length} running low</div></div></div>
     <div class="ov-nums"><div><b>${nd.length}</b><span>Need now</span></div><div><b>${lw.length}</b><span>Running low</span></div><div><b>${grocItems().length}</b><span>Full list</span></div></div>
     <div class="ov-next"><span>Need now</span>${nd.slice(0,4).map(i=>escHtml(i.name)).join(', ')||'Nothing needed'}${nd.length>4?'…':''}</div></div>`;}
  html+='</div>';
  // Coming up: the next 7 days
  const up=[];
  for(let i=1;i<=7;i++){const d=new Date();d.setDate(d.getDate()+i);const ds=nlDateStr(d);glanceItemsFor(ds,'event').forEach(it=>up.push(Object.assign({ds,d},it)));}
  html+=`<div class="ov-section"><div class="ov-section-h"><h2>Coming up this week</h2><button class="btn btn-ghost btn-sm" onclick="navTo('calendar')">Open calendar →</button></div>`;
  if(!up.length)html+=`<div class="ov-empty">Nothing scheduled in the next 7 days.</div>`;
  else html+=`<div class="ov-up">${up.slice(0,10).map(it=>{const m=findMember(it.member);const c=it.gcal?gcalC(it):(m?m.color:'#4C8C9E');return`<div class="ov-up-item"><div class="d">${it.d.toLocaleDateString('en-US',{weekday:'short',day:'numeric'}).toUpperCase()}${it.time?' · '+formatTime(it.time):''}</div><div class="t">${it.recur?'↻ ':''}${escHtml(it.title)}</div><div class="w" style="color:${c}">${it.gcal?gcalWho(it):(m?escHtml(m.name):'Family')}</div></div>`;}).join('')}</div>`;
  html+='</div>';
  document.getElementById('main-content').innerHTML=html;
}
function openAllTasks(){selectMember('family',null);const b=document.getElementById('nav-alltasks');if(b)b.classList.add('active');}
function selectMemberFromCard(id){const btn=document.querySelector(`[data-member="${id}"]`);if(btn)selectMember(id,btn);else selectMember(id,null);}
// ══════════════════════════════════════
// CALENDAR
// ══════════════════════════════════════
// Several live copies of one repeating activity (same title, time and pattern) repeat only from the newest copy, so it shows once a day.
function recurKey(t){const r=t.recurrence,d=new Date(t.dueDate+'T12:00:00');const a=r==='weekly'||r==='biweekly'?d.getDay():r==='monthly'?d.getDate():r==='yearly'?t.dueDate.slice(5):'';return[String(t.title||'').trim().toLowerCase(),t.dueTime||'',r,a].join('|');}
let _rsRef=null,_rsSet=null;
function recurShadowed(t){if(_rsRef!==state.tasks){_rsRef=state.tasks;_rsSet=new Set();const best={},live=state.tasks.filter(x=>x&&x.recurrence&&x.dueDate&&!x.completed);live.forEach(x=>{const k=recurKey(x),b=best[k];if(!b||x.dueDate>b.dueDate||(x.dueDate===b.dueDate&&String(x.id)>String(b.id)))best[k]=x;});live.forEach(x=>{if(best[recurKey(x)]!==x)_rsSet.add(x.id);});}return _rsSet.has(t.id);}
function occursOnDate(task,ds){
  if(!task.recurrence||!task.dueDate)return false;
  if(ds===task.dueDate)return false;
  if(recurShadowed(task))return false;
  const a=new Date(task.dueDate+'T12:00:00');
  const d=new Date(ds+'T12:00:00');
  if(isNaN(a)||isNaN(d)||d<a)return false;
  switch(task.recurrence){
    case'daily':return true;
    case'weekdays':{const w=d.getDay();return w>=1&&w<=5;}
    case'weekly':return d.getDay()===a.getDay();
    case'biweekly':{const diff=Math.round((d-a)/86400000);return diff%14===0;}
    case'monthly':{const orig=a.getDate(),last=new Date(d.getFullYear(),d.getMonth()+1,0).getDate();return d.getDate()===Math.min(orig,last);}
    case'yearly':{if(d.getMonth()!==a.getMonth())return false;const orig=a.getDate(),last=new Date(d.getFullYear(),d.getMonth()+1,0).getDate();return d.getDate()===Math.min(orig,last);}
  }
  return false;
}
function hexA(c,a){return(typeof c==='string'&&/^#[0-9a-f]{6}$/i.test(c))?c+a:'rgba(46,125,91,.12)';}
function renderCalendar(_fromFit){
  document.getElementById('view-tabs').style.display='none';
  const{calMonth:month,calYear:year}=state;
  const monthLong=new Date(year,month,1).toLocaleDateString('en-US',{month:'long'});
  const todayStr2=todayStr();const firstDay=new Date(year,month,1).getDay();
  const daysInMonth=new Date(year,month+1,0).getDate();const daysInPrev=new Date(year,month,0).getDate();
  const inThisMonth=s=>{const dd=new Date(s+'T12:00:00');return dd.getFullYear()===year&&dd.getMonth()===month;};
  const now=new Date();const todayInView=now.getFullYear()===year&&now.getMonth()===month;
  let selDate=state.calSelectedDate;
  if(!selDate||!inThisMonth(selDate))selDate=todayInView?todayStr2:`${year}-${pad(month+1)}-01`;
  state.calSelectedDate=selDate;
  const cap=state.calCap||3; // items that fit in one day cell (set by calFitRows)
  const m2=state.currentMember!=='family'?findMember(state.currentMember):null;
  const gcalChip=(state.gcalKey||state.gcalSynced)
    ?`<span class="cal-sync-chip" title="Google Calendar linked"><span class="d"></span>${state.gcalSynced?'Google synced':state.gcalEvents.length+' Google events'}</span><button class="icon-btn" onclick="fetchGoogleCalendarEvents()" title="Sync Google Calendar" aria-label="Sync Google Calendar">🔄</button>`
    :`<a class="cal-sync-chip cal-link" href="#" onclick="navTo('settings');return false">🔗 Link Google Calendar</a>`;
  const ck=normCalKind(state.calKind);
  {const cs=document.getElementById('cal-switch');if(cs){cs.hidden=false;cs.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.k===ck));}}
  {const lab=ck==='todos'?'To-do Calendar':ck==='all'?'Events & To-dos':'Events Calendar';document.getElementById('topbar-title').textContent=m2?`${m2.name}’s ${ck==='todos'?'To-dos':ck==='all'?'Calendar':'Events'}`:lab;document.getElementById('topbar-color').style.background=m2?m2.color:'var(--accent)';}
  let html=`<div class="cal-nav"><h3>${monthLong} <span>${year}</span></h3><button class="icon-btn" onclick="calPrev()" aria-label="Previous month">‹</button><button class="icon-btn" onclick="calNext()" aria-label="Next month">›</button><button class="btn btn-ghost btn-sm" onclick="calToday()">Today</button>${calWhoPicker(m2)}${gcalChip}</div>${m2?`<div class="cal-who-banner" style="--who:${m2.color}"><span>Showing only <b>${escHtml(m2.name)}</b></span><button type="button" class="btn btn-primary btn-sm" onclick="setCalPerson('family')">👥 Show everyone</button></div>`:''}
  <div class="cal-tip">💡 Tap a day for its breakout below · bars = events · ☐ 📚 🧹 = to-dos · dashed = recurring</div>`;
  const totalCells=Math.ceil((firstDay+daysInMonth)/7)*7;const weeks=totalCells/7;
  html+=`<div class="cal-board"><div class="cal-head">${['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(d=>`<div class="cal-header-cell">${d}</div>`).join('')}</div><div class="cal-grid" id="cal-grid" data-weeks="${weeks}">`;
  const recurBase=state.tasks.filter(t=>t.recurrence&&t.dueDate&&!t.completed&&calShow(t));
  for(let i=0;i<totalCells;i++){
    let day,isOther=false,ds;
    if(i<firstDay){day=daysInPrev-firstDay+i+1;isOther=true;const pm=month===0?12:month;const py=month===0?year-1:year;ds=`${py}-${pad(pm)}-${pad(day)}`;}
    else if(i>=firstDay+daysInMonth){day=i-firstDay-daysInMonth+1;isOther=true;const nm=month===11?1:month+2;const ny=month===11?year+1:year;ds=`${ny}-${pad(nm)}-${pad(day)}`;}
    else{day=i-firstDay+1;ds=`${year}-${pad(month+1)}-${pad(day)}`;}
    let ft=state.tasks.filter(t=>calShow(t)&&(isEvent(t)?evStartFor(t,ds)===t.dueDate:(t.dueDate===ds&&!t.completed)));
    if(m2)ft=ft.filter(t=>String(t.member)===String(m2.id));
    ft.sort((a,b)=>(evSpan(b)-evSpan(a))||(a.dueTime||'99').localeCompare(b.dueTime||'99'));
    let recurOccs=recurBase.filter(t=>{if(isEvent(t)){const s=evStartFor(t,ds);return!!s&&s!==t.dueDate;}return occursOnDate(t,ds);});
    if(m2)recurOccs=recurOccs.filter(t=>String(t.member)===String(m2.id));
    const gcalEvs=(ck==='todos')?[]:calEventsOn(ds).filter(e=>!m2||String(e.member)===String(m2.id));
    const items=[];
    gcalEvs.forEach(e=>items.push(`<div class="cal-task-dot gcal-event" style="background:${hexA(gcalC(e),'1f')}" title="${escHtml(e.title)}${e.days!=null?' · '+gcalLabel(e):''}" onclick="event.stopPropagation();calDayClick('${ds}')"><span class="dot" style="background:${gcalC(e)}"></span><span class="lbl">${escHtml(e.title)}</span></div>`));
    const calItem=(t,c,rec)=>{const ev=isEvent(t);const sp=ev?evSpan(t):0;const st=ev?evStartFor(t,ds):null;const tm=ev&&!evAllDay(t)&&st===ds?`<span class="tm">${formatTime(t.dueTime).replace(/:00| /g,'').toLowerCase()}</span>`:(sp&&st!==ds?'<span class="tm">→</span>':'');return`<div class="cal-task-dot${rec?' recur-occ':''} ${ev?'is-event':'is-todo'}${sp?' multi':''}" style="background:${hexA(c,ev?'2a':(rec?'14':'1f'))};--evc:${c}" title="${rec?'Recurring: ':''}${escHtml(t.title)}${ev?' · '+evLabel(t,ds):''}" onclick="calTaskClick(event,'${t.id}')">${ev?'':`<span class="dot" style="background:${c}"></span>`}<span class="lbl"${ev?'':` data-ic="${kindIcon(t)}"`}>${tm}${rec?'↻ ':''}${escHtml(t.title)}</span></div>`;};
    ft.forEach(t=>{const tm=findMember(t.member);items.push(calItem(t,tm?tm.color:'#2E7D5B',false));});
    recurOccs.forEach(t=>{const tm=findMember(t.member);items.push(calItem(t,tm?tm.color:'#4C8C9E',true));});
    if(ck!=='events')wkOpenOn(ds,m2?m2.id:null).forEach(m=>items.push(calItem({id:'wk-'+wkWhoOf(m),title:'Street Parking',member:String(m.id),kind:'todo'},m.color,false)));
    const show=Math.min(items.length,cap);const more=items.length-show;
    html+=`<div class="cal-cell ${isOther?'other-month':''} ${ds===todayStr2?'today':''} ${ds===selDate?'sel-day':''}" onclick="calDayClick('${ds}')"><div class="cal-day-row"><span class="cal-day-num">${day}</span>${(()=>{const w=state.weather&&state.weather.days&&state.weather.days[ds];return w?`<span class="cal-wx" title="${escHtml(wxInfo(w.code).label)} · ${w.hi}°/${w.lo}°${w.rain!=null?' · '+w.rain+'% rain':''}">${wxInfo(w.code).icon}<b>${w.hi}°</b></span>`:'';})()}${more>0?`<span class="cal-more" title="${more} more — tap the day to see all">+${more}</span>`:''}</div><div class="cal-items">${items.slice(0,show).join('')}</div></div>`;
  }
  html+='</div></div>';
  html+=renderDailyBreakout(selDate);
  document.getElementById('main-content').innerHTML=html;
  calFitRows(!_fromFit);
}
// Sizes week rows so the whole month fits on screen (Pi touchscreen, tablets, desktop).
function calFitRows(allowRerender){
  const g=document.getElementById('cal-grid');if(!g)return;
  if(window.innerWidth<=560){g.style.gridAutoRows='';return;}
  const weeks=parseInt(g.dataset.weeks,10)||6;
  const top=g.getBoundingClientRect().top+window.scrollY;
  const avail=window.innerHeight-top-24;
  const minH=window.innerWidth<=768?48:56;
  const rowH=Math.max(minH,Math.min(150,Math.floor((avail-(weeks-1)*6)/weeks)));
  g.style.gridAutoRows=rowH+'px';
  const cap=Math.max(1,Math.floor((rowH-33)/20));
  if(cap!==state.calCap){state.calCap=cap;if(allowRerender)renderCalendar(true);}
}
var _calResizeT=null;
window.addEventListener('resize',()=>{clearTimeout(_calResizeT);_calResizeT=setTimeout(()=>{if(state.mainView==='calendar')calFitRows(true);},150);});
// ── Daily breakout: everything happening on the selected day ──
function calDailyItems(ds){
  const m2=state.currentMember!=='family'?findMember(state.currentMember):null;
  let tasks=state.tasks.filter(t=>calShow(t)&&(isEvent(t)?evStartFor(t,ds)===t.dueDate:(t.dueDate===ds&&!t.completed)));
  if(m2)tasks=tasks.filter(t=>String(t.member)===String(m2.id));
  let recur=state.tasks.filter(t=>t.recurrence&&t.dueDate&&!t.completed&&calShow(t)&&(isEvent(t)?(()=>{const s=evStartFor(t,ds);return!!s&&s!==t.dueDate;})():occursOnDate(t,ds)));
  if(m2)recur=recur.filter(t=>String(t.member)===String(m2.id));
  const gcal=(normCalKind(state.calKind)==='todos')?[]:calEventsOn(ds).filter(e=>!m2||String(e.member)===String(m2.id));
  return{tasks,recur,gcal};
}
function renderDailyBreakout(ds){
  const d=new Date(ds+'T12:00:00');
  const label=isNaN(d)?ds:d.toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric',year:'numeric'});
  const isToday=ds===todayStr();
  let{tasks,recur,gcal}=calDailyItems(ds);
  const prioMap={high:'🔴 High',medium:'🟡 Med',low:'🟢 Low'};
  const statusMap={inprogress:'🔵 In Progress',complete:'✅ Complete'};
  const rows=[];
  gcal.forEach(e=>rows.push({sort:(e.time||'zz')+'_g',html:`<div class="brk-item brk-gcal"><span class="brk-dot" style="background:${gcalC(e)}"></span><div class="brk-body"><div class="brk-title">${escHtml(e.title)}</div><div class="brk-meta"><span class="brk-tag" style="background:rgba(15,157,88,.14);color:#0f9d58">📅 ${escHtml(gcalWho(e))}</span><span class="brk-time">🕑 ${e.days!=null?gcalLabel(e):(e.time?formatTime(e.time):'All day')}</span>${e.loc?`<span class="brk-time">📍 ${escHtml(e.loc)}</span>`:''}</div></div></div>`}));
  const evRow=(t,rec)=>{const tm=findMember(t.member);const c=tm&&tm.color?tm.color:'#2E7D5B';return{sort:(evTimesOn(t,ds).time||'00')+'_e',html:`<div class="brk-item brk-event${rec?' brk-recur':''}" onclick="editTask('${t.id}')"><span class="brk-dot" style="background:${c};border-radius:3px;height:100%;min-height:26px;width:5px"></span><div class="brk-body"><div class="brk-title">${rec?'↻ ':''}${escHtml(t.title)}</div><div class="brk-meta"><span class="brk-tag" style="background:rgba(15,157,88,.14);color:#0B7A45">📅 Event</span>${tm?`<span class="brk-tag">${escHtml(tm.name)}</span>`:''}<span class="brk-time">🕑 ${evLabel(t,ds)}</span>${evSpan(t)?`<span class="brk-time">📆 ${evShortDate(evStartFor(t,ds)||t.dueDate)} – ${evShortDate(addDays(evStartFor(t,ds)||t.dueDate,evSpan(t)))}</span>`:''}</div></div></div>`};};
  tasks.filter(isEvent).forEach(t=>rows.push(evRow(t,false)));
  recur.filter(isEvent).forEach(t=>rows.push(evRow(t,true)));
  tasks=tasks.filter(t=>!isEvent(t));recur=recur.filter(t=>!isEvent(t));
  tasks.forEach(t=>{const tm=findMember(t.member);const c=tm&&tm.color?tm.color:'var(--accent)';rows.push({sort:(t.dueTime||'zy')+'_t',html:`<div class="brk-item" onclick="editTask('${t.id}')"><span class="brk-dot" style="background:${c}"></span><div class="brk-body"><div class="brk-title">${escHtml(t.title)}</div><div class="brk-meta"><span class="brk-tag task-tag kind-${taskKind(t)}">${KINDS[taskKind(t)]}</span>${tm?`<span class="brk-tag">${escHtml(tm.name)}</span>`:''}${t.dueTime?`<span class="brk-time">🕑 ${formatTime(t.dueTime)}</span>`:''}${t.priority&&t.priority!=='none'?`<span class="brk-tag brk-prio-${t.priority}">${prioMap[t.priority]||''}</span>`:''}${t.status&&t.status!=='notstarted'?`<span class="brk-tag brk-status">${statusMap[t.status]||''}</span>`:''}${t.duration?`<span class="brk-time">⏱ ${escHtml(t.duration)}</span>`:''}</div></div><button class="brk-check" title="Mark complete" onclick="event.stopPropagation();toggleTask('${t.id}',event)"></button></div>`});});
  recur.forEach(t=>{const tm=findMember(t.member);const c=tm&&tm.color?tm.color:'#3F7A8A';rows.push({sort:(t.dueTime||'zx')+'_r',html:`<div class="brk-item brk-recur" onclick="editTask('${t.id}')"><span class="brk-dot" style="background:${c}"></span><div class="brk-body"><div class="brk-title">↻ ${escHtml(t.title)}</div><div class="brk-meta"><span class="brk-tag task-tag kind-${taskKind(t)}">${KINDS[taskKind(t)]}</span><span class="brk-tag" style="background:rgba(76,140,158,.14);color:#3F7A8A">↻ Recurring</span>${tm?`<span class="brk-tag">${escHtml(tm.name)}</span>`:''}${t.dueTime?`<span class="brk-time">🕑 ${escHtml(t.dueTime)}</span>`:''}</div></div></div>`});});
  if(normCalKind(state.calKind)!=='events'){const mFilter=state.currentMember!=='family'?state.currentMember:null;wkOpenOn(ds,mFilter).forEach(m=>{const c=m.color||'var(--accent)';rows.push({sort:'zw',html:`<div class="brk-item" onclick="openWorkout('${wkWhoOf(m)}')"><span class="brk-dot" style="background:${c}"></span><div class="brk-body"><div class="brk-title">Street Parking</div><div class="brk-meta"><span class="brk-tag task-tag kind-todo">${KINDS.todo}</span><span class="brk-tag">${escHtml(m.name)}</span></div></div></div>`});});}
  rows.sort((a,b)=>String(a.sort).localeCompare(String(b.sort)));
  const total=rows.length;
  const body=total?rows.map(r=>r.html).join(''):'<div class="brk-empty">Nothing scheduled for this day. Tap “+ Add task” to plan something.</div>';
  return`<div class="cal-breakout"><div class="brk-head"><div><div class="brk-date">${escHtml(label)}${isToday?'<span class="brk-today-badge">Today</span>':''}</div><div class="brk-count">${total} item${total===1?'':'s'}</div></div><button class="btn btn-primary btn-sm" onclick="calAddForDay('${ds}')">+ Add task</button></div>${(()=>{const rp=wxReport(ds);if(!rp)return'';return`<div class="brk-wx"><span class="brk-wx-ico">${rp.icon}</span><div><div class="brk-wx-line"><b>Weather:</b> ${escHtml(rp.line)}</div>${rp.tips.length?`<div class="brk-wx-tip">${rp.tips.map(escHtml).join(' · ')}</div>`:''}${rp.sun?`<div class="brk-wx-sun">${escHtml(rp.sun)}</div>`:''}</div></div>`;})()}<div class="brk-list">${body}</div></div>`;
}
function calAddForDay(ds){openAddTask();const el=document.getElementById('t-due');if(el)el.value=ds;}
function calPrev(){state.calMonth--;if(state.calMonth<0){state.calMonth=11;state.calYear--;}renderCalendar();}
function calNext(){state.calMonth++;if(state.calMonth>11){state.calMonth=0;state.calYear++;}renderCalendar();}
function calToday(){state.calMonth=new Date().getMonth();state.calYear=new Date().getFullYear();renderCalendar();}
function calDayClick(ds){state.calSelectedDate=ds;renderCalendar();}
function calTaskClick(e,id){if(e)e.stopPropagation();if(String(id).indexOf('wk-')===0){openWorkout(String(id).slice(3));return;}editTask(id,e);}
