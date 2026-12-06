// ══════════════════════════════════════
// TASKS VIEW
// ══════════════════════════════════════
function getFilteredTasks(){
  let tasks=state.tasks.filter(t=>!isEvent(t));const mid=state.currentMember;
  if(mid!=='family')tasks=tasks.filter(t=>String(t.member)===String(mid));
  const today=todayStr();
  switch(state.currentView){
    case'myday':tasks=tasks.filter(t=>!t.completed&&(t.dueDate===today||!t.dueDate));break;
    case'late':tasks=tasks.filter(t=>!t.completed&&t.dueDate&&t.dueDate<today);break;
    case'important':tasks=tasks.filter(t=>!t.completed&&t.priority==='high');break;
    case'planned':tasks=tasks.filter(t=>!t.completed&&t.dueDate);break;
    case'completed':tasks=tasks.filter(t=>t.completed);break;
  }
  return tasks;
}
function renderTasksView(){
  const tasks=getFilteredTasks();const incomplete=tasks.filter(t=>!t.completed);const complete=tasks.filter(t=>t.completed);const today=todayStr();const pin=wkPinHtml();let html='';
  if(state.currentView==='myday'&&state.currentMember!=='family')html+=`<div style="margin-bottom:18px"><div style="font-family:'Outfit',serif;font-size:1.45rem">My Day</div><div style="font-size:.8rem;color:var(--text3)">${new Date().toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric'})}</div></div>`;
  if(state.currentView==='late'&&state.currentMember!=='family')html+=`<div style="margin-bottom:18px"><div style="font-family:'Outfit',serif;font-size:1.45rem;color:var(--accent2)">Late Tasks</div><div style="font-size:.8rem;color:var(--text3)">Tasks past their due date</div></div>`;
  if(state.currentMember!=='family'){const total=incomplete.length+complete.length;const pct=total?Math.round(complete.length/total*100):0;html+=`<div class="progress-bar"><div class="progress-fill" style="width:${pct}%"></div></div>`;}
  if(pin.html)html+=pin.html;
  if(state.currentView==='myday')html+=evTodayHtml(state.currentMember);
  html+=`<div class="add-task-bar"><svg width="15" height="15" fill="none" stroke="var(--text3)" stroke-width="2" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/></svg><input type="text" placeholder="Add a task… try “Dentist Tue 3pm @Mom”" id="quick-add-input" oninput="renderQuickPreview()" onkeydown="if(event.key==='Enter')quickAddTask()"><button class="btn btn-primary btn-sm" onclick="openAddTask()">Details</button>${flyerBtn()}</div><div class="qa-preview" id="qa-preview"></div>
  <div class="filters"><button class="filter-chip active" onclick="filterTasks('all',this)">All</button><button class="filter-chip" onclick="filterTasks('high',this)">🔴 High</button><button class="filter-chip" onclick="filterTasks('medium',this)">🟡 Medium</button><button class="filter-chip" onclick="filterTasks('today',this)">📅 Today</button><button class="filter-chip" onclick="filterTasks('overdue',this)">⚠️ Overdue</button></div>`;
  if(!incomplete.length&&!complete.length&&!pin.html)html+=`<div class="tasks-empty"><span class="emoji">✅</span><div style="font-weight:600">Nothing here yet</div><div style="font-size:.8rem;margin-top:5px">Add a task above</div></div>`;
  if(incomplete.length)html+=`<div class="section-title">Active (${incomplete.length})</div>`+incomplete.map(t=>renderTaskItem(t,today)).join('');
  if(complete.length)html+=`<div class="section-title" style="margin-top:22px">Completed (${complete.length})</div>`+complete.map(t=>renderTaskItem(t,today)).join('');
  document.getElementById('main-content').innerHTML=html;
  renderQuickPreview();
}
function evTodayHtml(mid){
  const ds=todayStr();let ev=glanceItemsFor(ds,'event');
  if(mid&&mid!=='family')ev=ev.filter(it=>String(it.member)===String(mid));
  if(!ev.length)return'';
  return`<div class="ev-today"><div class="ev-h">📅 Today’s events</div>${ev.map(it=>{const m=findMember(it.member);const c=it.gcal?gcalC(it):(m?m.color:'#2E7D5B');return`<div class="ev-row" style="--evc:${c}" ${it.id?`onclick="editTask('${it.id}')"`:''}><span class="t">${it.label||evRange(it.time,it.dur)}</span><span class="n">${it.recur?'↻ ':''}${escHtml(it.title)}</span><span class="w" style="color:${c}">${it.gcal?gcalWho(it):escHtml(m?m.name:'Family')}</span></div>`;}).join('')}</div>`;
}
function renderTaskItem(t,today){
  const member=findMember(t.member);const color=member?member.color:'var(--accent)';
  const list=t.listId?state.lists.find(l=>l.id===t.listId):null;
  const dueClass=t.dueDate?(t.dueDate<today?'overdue':t.dueDate===today?'today':''):'';
  const dueLabel=t.dueDate?(t.dueDate<today?'⚠ Overdue':t.dueDate===today?'📅 Today':'📅 '+formatDate(t.dueDate)):'';
  const prioMap={high:'🔴 High',medium:'🟡 Med',low:'🟢 Low'};
  const statusMap={notstarted:'⬜ Not Started',inprogress:'🔵 In Progress',complete:'✅ Complete'};
  return`<div class="task-item ${t.completed?'completed':''}" id="task-${t.id}">
    <button class="task-check ${t.completed?'done':''}" onclick="toggleTask('${t.id}',event)" style="${t.completed?'':'border-color:'+color}"></button>
    <div class="task-body">
      <div class="task-title">${escHtml(t.title)}</div>
      <div class="task-meta">
        ${t.dueDate?`<span class="task-due ${dueClass}">${dueLabel}</span>`:''}
        ${t.priority&&t.priority!=='none'?`<span class="${t.priority==='high'?'prio-high':t.priority==='medium'?'prio-med':'prio-low'}">${prioMap[t.priority]||''}</span>`:''}
        ${t.duration?`<span class="task-tag" style="background:rgba(76,140,158,.15);color:#3F7A8A">⏱ ${durationLabel(t.duration)}</span>`:''}
        ${t.startOn?`<span class="task-tag" style="background:rgba(56,178,172,.15);color:#38b2ac">📆 ${startOnLabel(t.startOn)}</span>`:''}
        ${list?`<span class="task-tag" style="background:${list.color}22;color:${list.color}">${list.emoji} ${escHtml(list.name)}</span>`:''}
        ${state.currentMember==='family'&&member?`<span class="assigned-tag"><span class="mini-av" style="background:${color}33;color:${color}">${memberAvatarHtml(member,15)}</span>${escHtml(member.name)}</span>`:''}
        ${t.status&&t.status!=='notstarted'?`<span class="task-tag" style="background:rgba(46,125,91,.12);color:var(--accent5);font-size:.68rem">${statusMap[t.status]||''}</span>`:''}
      </div>
      ${t.dueTime?`<div><span class="task-due" style="color:var(--accent4)">⏰ ${formatTime(t.dueTime)}</span></div>`:''}
      ${t.recurrence?`<div><span class="task-tag" style="background:rgba(46,125,91,.15);color:var(--accent5)">↻ ${recurLabel(t.recurrence)}${rotationText(t)}</span></div>`:''}
      <div><span class="task-tag kind-${taskKind(t)}">${KINDS[taskKind(t)]}</span>${rolledTag(t)}</div>
      ${t.notes?`<div style="font-size:.76rem;color:var(--text3);margin-top:4px">${escHtml(t.notes)}</div>`:''}
    </div>
    <div class="task-actions">
      <button class="task-action-btn" onclick="editTask('${t.id}',event)"><svg width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg></button>
      <button class="task-action-btn del" onclick="deleteTask('${t.id}',event)"><svg width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a1 1 0 011-1h4a1 1 0 011 1v2"/></svg></button>
    </div>
  </div>`;
}
function filterTasks(type,btn){
  document.querySelectorAll('.filter-chip').forEach(c=>c.classList.remove('active'));if(btn)btn.classList.add('active');
  const today=todayStr();
  document.querySelectorAll('.task-item').forEach(el=>{const id=el.id.replace('task-','');const t=state.tasks.find(x=>String(x.id)===id);if(!t)return;let show=true;if(type==='high')show=t.priority==='high'&&!t.completed;else if(type==='medium')show=t.priority==='medium'&&!t.completed;else if(type==='today')show=t.dueDate===today&&!t.completed;else if(type==='overdue')show=t.dueDate&&t.dueDate<today&&!t.completed;el.style.display=show?'':'none';});
}
// ══════════════════════════════════════
// LIST PAGE — KANBAN + LIST VIEW TOGGLE
// ══════════════════════════════════════
function renderListView(listId){
  state.currentListId=listId;state.mainView='list';
  if(state.listView==='list')renderListTable(listId);
  else renderKanban(listId);
}
function setListView(v){if(state.listView===v)return;state.listView=v;renderListView(state.currentListId);}
function viewToggleHtml(){
  return`<div class="view-toggle">
    <button class="view-toggle-btn ${state.listView==='kanban'?'active':''}" onclick="setListView('kanban')">▦ Kanban</button>
    <button class="view-toggle-btn ${state.listView==='list'?'active':''}" onclick="setListView('list')">☰ List</button>
  </div>`;
}
function listPageHeaderHtml(list,subtitle){
  return`<div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:14px;flex-wrap:wrap;gap:10px">
    <div style="display:flex;align-items:center;gap:12px">
      <span style="font-size:1.6rem">${list.emoji}</span>
      <div><div style="font-family:'Outfit',serif;font-size:1.4rem">${escHtml(list.name)}</div><div style="font-size:.78rem;color:var(--text3)">${subtitle}</div></div>
    </div>
    <button class="btn btn-primary btn-sm" onclick="openAddTaskToList('${list.id}')">+ Add ${state.listView==='list'?'Row':'Card'}</button>
  </div>`;
}
// ── KANBAN FILTERS (dropdown) ──
function applyKanbanFilters(tasks){
  const f=state.kanbanFilters;
  return tasks.filter(t=>{
    if(f.members.length&&!f.members.includes(String(t.member)))return false;
    if(f.priorities.length&&!f.priorities.includes(t.priority||'none'))return false;
    if(f.durations.length&&!f.durations.includes(t.duration||''))return false;
    if(f.startOns.length&&!f.startOns.includes(t.startOn||''))return false;
    return true;
  });
}
function kanbanFilterCount(){const f=state.kanbanFilters;return f.members.length+f.priorities.length+f.durations.length+f.startOns.length;}
function toggleKanbanFilter(cat,val,e){
  if(e)e.stopPropagation();
  const arr=state.kanbanFilters[cat];const i=arr.indexOf(val);
  if(i>-1)arr.splice(i,1);else arr.push(val);
  renderKanban(state.currentListId);
}
function clearKanbanFilters(e){if(e)e.stopPropagation();state.kanbanFilters={members:[],priorities:[],durations:[],startOns:[]};renderKanban(state.currentListId);}
function toggleFilterDropdown(e){if(e)e.stopPropagation();state.filterOpen=!state.filterOpen;renderKanban(state.currentListId);}
function closeFilterOnOutside(e){
  if(!state.filterOpen)return;
  if(e&&e.target&&!document.contains(e.target))return;
  if(e&&e.target&&e.target.closest&&e.target.closest('.kfilter-dd'))return;
  state.filterOpen=false;
  document.removeEventListener('click',closeFilterOnOutside);
  if(state.mainView==='list'&&state.listView==='kanban')renderKanban(state.currentListId);
}
function setKanbanGroupBy(g){state.kanbanGroupBy=g;renderKanban(state.currentListId);}
function kanbanFilterPanelHtml(){
  const f=state.kanbanFilters;
  const chip=(cat,val,label)=>`<button class="kfilter-chip ${f[cat].includes(val)?'active':''}" onclick="toggleKanbanFilter('${cat}','${val}',event)">${label}</button>`;
  let h='<div class="kfilter-panel" id="kfilter-panel" onclick="event.stopPropagation()">';
  h+='<div class="kfilter-group"><span class="kfilter-label">Who</span><div class="kfilter-chip-wrap">'+(assignees().map(m=>chip('members',String(m.id),escHtml(m.name))).join('')||'<span style="font-size:.74rem;color:var(--text3)">No members</span>')+'</div></div>';
  h+='<div class="kfilter-group"><span class="kfilter-label">Priority</span><div class="kfilter-chip-wrap">'+[['high','🔴 High'],['medium','🟡 Med'],['low','🟢 Low'],['none','None']].map(([v,l])=>chip('priorities',v,l)).join('')+'</div></div>';
  h+='<div class="kfilter-group"><span class="kfilter-label">Duration</span><div class="kfilter-chip-wrap">'+DURATIONS.map(d=>chip('durations',d.v,d.label)).join('')+'</div></div>';
  h+='<div class="kfilter-group"><span class="kfilter-label">Start On</span><div class="kfilter-chip-wrap">'+STARTONS.map(s=>chip('startOns',s.v,s.label)).join('')+'</div></div>';
  const any=kanbanFilterCount();
  h+=`<div style="display:flex;justify-content:flex-end;border-top:1px solid var(--border);padding-top:10px;margin-top:4px"><button class="btn btn-ghost btn-sm" onclick="clearKanbanFilters(event)"${any?'':' disabled style="opacity:.5;cursor:default"'}>Clear all${any?` (${any})`:''}</button></div>`;
  h+='</div>';
  return h;
}
function kanbanControlsHtml(){
  const g=state.kanbanGroupBy;
  const opt=(v,l)=>`<option value="${v}"${g===v?' selected':''}>${l}</option>`;
  const any=kanbanFilterCount();
  return`<div class="kanban-controls">
    <div class="kctl"><label>Group by</label>
      <select onchange="setKanbanGroupBy(this.value)">${opt('status','Status')}${opt('member','Who')}${opt('priority','Priority')}${opt('duration','Duration')}</select>
    </div>
    <div class="kfilter-dd">
      <button class="kfilter-dd-btn ${any?'has-active':''}" onclick="toggleFilterDropdown(event)">⛃ Filter${any?` (${any})`:''} <span style="font-size:.7rem">▾</span></button>
      ${state.filterOpen?kanbanFilterPanelHtml():''}
    </div>
  </div>`;
}
// ── KANBAN COLUMNS (dynamic group-by) ──
function kanbanColumns(){
  const g=state.kanbanGroupBy;
  if(g==='member'){
    const cols=assignees().map(m=>({label:escHtml(m.name),color:m.color,bg:m.color+'22',icon:m.id==='groceries'?'🛒':'',field:'member',val:String(m.id)}));
    cols.push({label:'Unassigned / All Family',color:'#2E7D5B',bg:'rgba(90,180,255,.12)',icon:'🏠',field:'member',val:'family'});
    return cols;
  }
  if(g==='priority'){
    return[
      {label:'High',color:'#e84a6f',bg:'rgba(232,74,111,.12)',icon:'🔴',field:'priority',val:'high'},
      {label:'Medium',color:'#f0960a',bg:'rgba(240,150,10,.12)',icon:'🟡',field:'priority',val:'medium'},
      {label:'Low',color:'#18c97a',bg:'rgba(24,201,122,.12)',icon:'🟢',field:'priority',val:'low'},
      {label:'No Priority',color:'#2E7D5B',bg:'rgba(90,180,255,.12)',icon:'⚪',field:'priority',val:'none'}
    ];
  }
  if(g==='duration'){
    const cols=[{label:'No Duration',color:'#2E7D5B',bg:'rgba(90,180,255,.12)',icon:'⏳',field:'duration',val:''}];
    DURATIONS.forEach(d=>cols.push({label:d.label,color:'#3F7A8A',bg:'rgba(76,140,158,.12)',icon:'⏱',field:'duration',val:d.v}));
    return cols;
  }
  return[
    {label:'Not Started',color:'#2E7D5B',bg:'rgba(90,180,255,.12)',icon:'⬜',field:'status',val:'notstarted'},
    {label:'In Progress',color:'#f0960a',bg:'rgba(240,150,10,.12)',icon:'🔵',field:'status',val:'inprogress'},
    {label:'Complete',color:'#18c97a',bg:'rgba(24,201,122,.12)',icon:'✅',field:'status',val:'complete'}
  ];
}
function taskInColumn(t,col){
  if(col.field==='member')return col.val==='family'?(!t.member||String(t.member)==='family'):String(t.member)===col.val;
  if(col.field==='priority')return (t.priority||'none')===col.val;
  if(col.field==='duration')return (t.duration||'')===col.val;
  if(col.val==='complete')return t.completed||t.status==='complete';
  if(col.val==='inprogress')return !t.completed&&t.status==='inprogress';
  return !t.completed&&(!t.status||t.status==='notstarted');
}
// ── DRAG & DROP ──
function kanbanDragStart(e,id){
  state.dragTaskId=id;state.kanbanDragging=true;
  if(e.dataTransfer){e.dataTransfer.effectAllowed='move';try{e.dataTransfer.setData('text/plain',id);}catch(_){}}
  const card=e.target.closest?e.target.closest('.kanban-card'):null;if(card)card.classList.add('dragging');
}
function kanbanDragEnd(){
  state.kanbanDragging=false;state.dragTaskId=null;state.lastDragEnd=Date.now();
  document.querySelectorAll('.kanban-card.dragging').forEach(c=>c.classList.remove('dragging'));
  document.querySelectorAll('.kanban-cards.drag-over').forEach(c=>c.classList.remove('drag-over'));
}
function kanbanDragOver(e,el){e.preventDefault();if(e.dataTransfer)e.dataTransfer.dropEffect='move';if(el)el.classList.add('drag-over');}
function kanbanDragLeave(e,el){if(el&&!el.contains(e.relatedTarget))el.classList.remove('drag-over');}
function kanbanDrop(e,colKey,el){
  e.preventDefault();if(el)el.classList.remove('drag-over');
  const id=state.dragTaskId||(e.dataTransfer?e.dataTransfer.getData('text/plain'):'');
  const col=kanbanColumns().find(c=>c.val+'|'+c.field===colKey);
  state.kanbanDragging=false;state.dragTaskId=null;state.lastDragEnd=Date.now();
  if(!id||!col)return;
  const t=state.tasks.find(x=>String(x.id)===String(id));if(!t||taskInColumn(t,col))return;
  const u=Object.assign({},t);
  if(col.field==='status'){u.status=col.val;u.completed=col.val==='complete';u.completedAt=col.val==='complete'?new Date().toISOString():'';}
  else u[col.field]=col.val;
  pushTask(u,'update');
  if(col.field==='status'&&col.val==='complete')confettiTask();
}
function kanbanCardClick(e,id){if(state.kanbanDragging)return;if(state.lastDragEnd&&Date.now()-state.lastDragEnd<250)return;editTask(id,e);}
// ── KANBAN BOARD ──
function renderKanban(listId){
  const list=state.lists.find(l=>l.id===listId);if(!list){renderTasksView();return;}
  let tasks=state.tasks.filter(t=>t.listId===listId);
  const totalAll=tasks.length;
  tasks=applyKanbanFilters(tasks);
  const cols=kanbanColumns();
  const today=todayStr();
  document.getElementById('topbar-title').textContent=list.name;
  document.getElementById('topbar-color').style.background=list.color;
  const filtered=tasks.length!==totalAll?` · ${tasks.length} of ${totalAll} shown`:'';
  const groupLabel={status:'Status',member:'Who',priority:'Priority',duration:'Duration'}[state.kanbanGroupBy]||'Status';
  let html=listPageHeaderHtml(list,`${totalAll} total · Kanban by ${groupLabel}${filtered}`)+viewToggleHtml()+kanbanControlsHtml()+`<div class="kanban-board">`;
  cols.forEach(col=>{
    const colKey=col.val+'|'+col.field;
    const colTasks=tasks.filter(t=>taskInColumn(t,col));
    html+=`<div class="kanban-col">
      <div class="kanban-col-header">
        <div class="kanban-col-title">${col.icon?`<span>${col.icon}</span>`:''}<span style="color:${col.color}">${col.label}</span></div>
        <span class="kanban-col-badge" style="background:${col.bg};color:${col.color}">${colTasks.length}</span>
      </div>
      <div class="kanban-cards" ondragover="kanbanDragOver(event,this)" ondragleave="kanbanDragLeave(event,this)" ondrop="kanbanDrop(event,'${colKey}',this)">`;
    if(!colTasks.length)html+=`<div class="kanban-drag-hint">Drop here</div>`;
    colTasks.forEach(t=>{
      const member=findMember(t.member);const color=member?member.color:'var(--accent)';
      const overdue=!t.completed&&!isEvent(t)&&t.dueDate&&t.dueDate<today;
      html+=`<div class="kanban-card" draggable="true" ondragstart="kanbanDragStart(event,'${t.id}')" ondragend="kanbanDragEnd()" onclick="kanbanCardClick(event,'${t.id}')">
        <div class="kanban-card-actions">
          <button class="task-action-btn del" onclick="deleteTask('${t.id}',event)"><svg width="11" height="11" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a1 1 0 011-1h4a1 1 0 011 1v2"/></svg></button>
        </div>
        <div class="kanban-card-title"><span class="kanban-grip">⠿</span>${escHtml(t.title)}</div>
        <div class="kanban-card-meta">
          ${state.kanbanGroupBy!=='priority'&&t.priority&&t.priority!=='none'?`<span style="font-size:.68rem;padding:1px 6px;border-radius:8px;background:${t.priority==='high'?'rgba(232,74,111,.15)':t.priority==='medium'?'rgba(240,150,10,.15)':'rgba(24,201,122,.15)'};color:${t.priority==='high'?'var(--accent2)':t.priority==='medium'?'var(--accent4)':'var(--accent3)'}">${{high:'🔴 High',medium:'🟡 Med',low:'🟢 Low'}[t.priority]}</span>`:''}
          ${state.kanbanGroupBy!=='duration'&&t.duration?`<span style="font-size:.68rem;padding:1px 6px;border-radius:8px;background:rgba(76,140,158,.15);color:#3F7A8A">⏱ ${durationLabel(t.duration)}</span>`:''}
          ${t.startOn?`<span style="font-size:.68rem;padding:1px 6px;border-radius:8px;background:rgba(56,178,172,.15);color:#38b2ac">📆 ${startOnLabel(t.startOn)}</span>`:''}
          ${t.dueDate?`<span style="font-size:.68rem;color:${overdue?'var(--accent2)':'var(--text3)'}">${overdue?'⚠':''} ${formatDate(t.dueDate)}</span>`:''}
          ${state.kanbanGroupBy!=='member'&&member?`<span style="font-size:.68rem;background:${color}22;color:${color};padding:1px 6px;border-radius:8px">${memberAvatarHtml(member,12)} ${escHtml(member.name)}</span>`:''}
          ${state.kanbanGroupBy!=='status'&&t.status&&t.status!=='notstarted'?`<span style="font-size:.68rem;padding:1px 6px;border-radius:8px;background:rgba(46,125,91,.12);color:var(--accent5)">${{inprogress:'🔵 In Progress',complete:'✅ Complete'}[t.status]||''}</span>`:''}
        </div>
        ${t.notes?`<div style="font-size:.72rem;color:var(--text3);margin-top:6px;line-height:1.5">${escHtml(t.notes.substring(0,80))}${t.notes.length>80?'…':''}</div>`:''}
      </div>`;
    });
    html+=`</div></div>`;
  });
  html+=`</div>`;
  document.getElementById('main-content').innerHTML=html;
  if(state.filterOpen){document.removeEventListener('click',closeFilterOnOutside);document.addEventListener('click',closeFilterOnOutside);}
}
function setTaskStatus(id,status){
  const t=state.tasks.find(x=>String(x.id)===String(id));if(!t)return;
  const updated=Object.assign({},t,{status,completed:status==='complete',completedAt:status==='complete'?new Date().toISOString():''});
  pushTask(updated,'update');
  if(status==='complete'){confettiTask();}
}
// ══════════════════════════════════════
// LIST VIEW (spreadsheet) + DRAG-TO-FILL
// ══════════════════════════════════════
function renderListTable(listId){
  const list=state.lists.find(l=>l.id===listId);if(!list){renderTasksView();return;}
  const tasks=state.tasks.filter(t=>t.listId===listId);
  state.lvTaskIds=tasks.map(t=>t.id);
  document.getElementById('topbar-title').textContent=list.name;
  document.getElementById('topbar-color').style.background=list.color;
  let html=listPageHeaderHtml(list,`${tasks.length} total · List view`)+viewToggleHtml();
  html+=`<div class="lv-hint">↳ Tip: hover any cell and drag the small blue square at its corner downward to copy that value to the rows below.</div>`;
  if(!tasks.length){
    html+=`<div class="lv-wrap"><div class="lv-empty">No tasks in this list yet. Click “+ Add Row”.</div></div>`;
    document.getElementById('main-content').innerHTML=html;return;
  }
  html+=`<div class="lv-wrap"><table class="lv-table"><thead><tr>
    <th>Done</th><th>Task</th><th>Assignee</th><th>Priority</th><th>Status</th><th>Due</th><th>Duration</th><th>Start On</th><th></th>
  </tr></thead><tbody>`;
  tasks.forEach((t,i)=>{
    const done=t.completed||t.status==='complete';
    html+=`<tr class="lv-row ${done?'done':''}">
      <td class="lv-cell lv-check-cell"><input type="checkbox" class="lv-check" ${done?'checked':''} onchange="toggleTask('${t.id}',event)"></td>
      <td class="lv-cell" data-row="${i}" data-field="title"><input class="lv-input lv-title-input" type="text" value="${escHtml(t.title).replace(/"/g,'&quot;')}" onchange="lvUpdate('${t.id}','title',this.value)"></td>
      <td class="lv-cell" data-row="${i}" data-field="member"><select class="lv-input" onchange="lvUpdate('${t.id}','member',this.value)">${memberOptionsHtml(t.member,true)}</select><span class="fill-handle" onmousedown="lvFillStart(event,${i},'member')"></span></td>
      <td class="lv-cell" data-row="${i}" data-field="priority"><select class="lv-input" onchange="lvUpdate('${t.id}','priority',this.value)">${priorityOptionsHtml(t.priority)}</select><span class="fill-handle" onmousedown="lvFillStart(event,${i},'priority')"></span></td>
      <td class="lv-cell" data-row="${i}" data-field="status"><select class="lv-input" onchange="lvUpdate('${t.id}','status',this.value)">${statusOptionsHtml(t.status)}</select><span class="fill-handle" onmousedown="lvFillStart(event,${i},'status')"></span></td>
      <td class="lv-cell" data-row="${i}" data-field="dueDate"><input class="lv-input" type="date" value="${t.dueDate||''}" onchange="lvUpdate('${t.id}','dueDate',this.value)"><span class="fill-handle" onmousedown="lvFillStart(event,${i},'dueDate')"></span></td>
      <td class="lv-cell" data-row="${i}" data-field="duration"><select class="lv-input" onchange="lvUpdate('${t.id}','duration',this.value)">${durationOptionsHtml(t.duration||'')}</select><span class="fill-handle" onmousedown="lvFillStart(event,${i},'duration')"></span></td>
      <td class="lv-cell" data-row="${i}" data-field="startOn"><select class="lv-input" onchange="lvUpdate('${t.id}','startOn',this.value)">${startOnOptionsHtml(t.startOn||'')}</select><span class="fill-handle" onmousedown="lvFillStart(event,${i},'startOn')"></span></td>
      <td class="lv-cell" style="text-align:center"><button class="task-action-btn del" onclick="deleteTask('${t.id}',event)"><svg width="11" height="11" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a1 1 0 011-1h4a1 1 0 011 1v2"/></svg></button></td>
    </tr>`;
  });
  html+=`</tbody></table></div>`;
  document.getElementById('main-content').innerHTML=html;
}
function lvFieldValue(t,field){
  switch(field){
    case'member':return t.member;
    case'priority':return t.priority||'none';
    case'status':return t.status||'notstarted';
    case'dueDate':return t.dueDate||'';
    case'duration':return t.duration||'';
    case'startOn':return t.startOn||'';
    case'title':return t.title||'';
  }
  return'';
}
function lvApplyField(u,field,value){
  if(field==='status'){u.status=value;u.completed=value==='complete';u.completedAt=value==='complete'?new Date().toISOString():'';}
  else u[field]=value;
}
function lvUpdate(id,field,value){
  const t=state.tasks.find(x=>String(x.id)===String(id));if(!t)return;
  const u=Object.assign({},t);lvApplyField(u,field,value);pushTask(u,'update');
}
var lvDrag=null;
function lvFillStart(e,row,field){
  e.preventDefault();e.stopPropagation();
  const ids=state.lvTaskIds||[];const id=ids[row];const t=state.tasks.find(x=>String(x.id)===String(id));if(!t)return;
  lvDrag={field,sourceRow:row,targetRow:row,value:lvFieldValue(t,field)};
  document.body.style.userSelect='none';
  document.addEventListener('mousemove',lvFillMove);
  document.addEventListener('mouseup',lvFillEnd);
}
function lvFillMove(e){
  if(!lvDrag)return;
  const el=document.elementFromPoint(e.clientX,e.clientY);
  const cell=el&&el.closest?el.closest('.lv-cell'):null;
  let targetRow=lvDrag.sourceRow;
  if(cell&&cell.dataset.field===lvDrag.field&&cell.dataset.row!==undefined)targetRow=parseInt(cell.dataset.row);
  lvDrag.targetRow=targetRow;
  document.querySelectorAll('.lv-cell.fill-range').forEach(c=>c.classList.remove('fill-range'));
  const lo=Math.min(lvDrag.sourceRow,targetRow),hi=Math.max(lvDrag.sourceRow,targetRow);
  document.querySelectorAll(`.lv-cell[data-field="${lvDrag.field}"]`).forEach(c=>{const r=parseInt(c.dataset.row);if(r>=lo&&r<=hi)c.classList.add('fill-range');});
}
async function lvFillEnd(){
  document.removeEventListener('mousemove',lvFillMove);
  document.removeEventListener('mouseup',lvFillEnd);
  document.body.style.userSelect='';
  document.querySelectorAll('.lv-cell.fill-range').forEach(c=>c.classList.remove('fill-range'));
  if(!lvDrag)return;
  const{field,sourceRow,targetRow,value}=lvDrag;const ids=state.lvTaskIds||[];lvDrag=null;
  const lo=Math.min(sourceRow,targetRow),hi=Math.max(sourceRow,targetRow);
  let n=0;
  for(let r=lo;r<=hi;r++){
    if(r===sourceRow)continue;
    const id=ids[r];const t=state.tasks.find(x=>String(x.id)===String(id));if(!t)continue;
    const u=Object.assign({},t);lvApplyField(u,field,value);await pushTask(u,'update');n++;
  }
  if(n>0)toast(`Copied to ${n} row${n!==1?'s':''}`,'success');
}
// ══════════════════════════════════════
// TASK CRUD
// ══════════════════════════════════════
function quickAddToList(listId){const inp=document.getElementById('quick-add-input');const title=inp.value.trim();if(!title)return;pushTask(makeTask(title,{member:'family',listId}),'add');toast('Added!','success');inp.value='';}
function makeTask(title,overrides={}){return{id:genId(),title,notes:'',member:'family',priority:'none',dueDate:'',dueTime:'',recurrence:'',listId:'',duration:'',startOn:'',completed:false,completedAt:'',createdAt:new Date().toISOString(),addedToCal:false,status:'notstarted',...overrides};}
function nextRecurDate(task){
  if(!task.dueDate||!task.recurrence)return null;
  const d=new Date(task.dueDate+'T12:00:00');
  if(isNaN(d))return null;
  const origDay=d.getDate(),origMonth=d.getMonth();
  switch(task.recurrence){
    case'daily':d.setDate(d.getDate()+1);break;
    case'weekdays':d.setDate(d.getDate()+1);while(d.getDay()===0||d.getDay()===6)d.setDate(d.getDate()+1);break;
    case'weekly':d.setDate(d.getDate()+7);break;
    case'biweekly':d.setDate(d.getDate()+14);break;
    case'monthly':{
      const y=d.getFullYear(),m=d.getMonth()+1,ny=y+Math.floor(m/12),nm=m%12;
      const last=new Date(ny,nm+1,0).getDate();
      d.setFullYear(ny,nm,Math.min(origDay,last));
      break;
    }
    case'yearly':
      d.setFullYear(d.getFullYear()+1);
      if(d.getMonth()!==origMonth)d.setDate(0);
      break;
    default:return null;
  }
  return localDateStr(d);
}
function openAddTask(){
  state.editingTaskId=null;document.getElementById('task-modal-title').textContent='Add Task';
  ['t-title','t-notes','t-due','t-time','t-recur','t-duration','t-starton','t-end-date','t-end-time'].forEach(id=>document.getElementById(id).value='');document.getElementById('t-allday').checked=false;
  document.getElementById('t-priority').value='none';rotateSel=[];buildRotateChips();updateRotateVisibility();document.getElementById('t-kind').value='';taskKindHint();document.getElementById('t-list-sel').value='';document.getElementById('t-status').value='notstarted';
  const sel=document.getElementById('t-member');if(sel)sel.value=state.currentMember!=='family'?state.currentMember:(state.members[0]?.id||'family');
  document.getElementById('task-modal').classList.add('open');
}
function openAddTaskToList(listId){openAddTask();document.getElementById('t-list-sel').value=listId;}
function editTask(id,e){
  if(e)e.stopPropagation();const t=state.tasks.find(x=>String(x.id)===String(id));if(!t)return;
  state.editingTaskId=id;document.getElementById('task-modal-title').textContent='Edit Task';
  document.getElementById('t-title').value=t.title;document.getElementById('t-notes').value=t.notes||'';
  document.getElementById('t-due').value=t.dueDate||'';document.getElementById('t-priority').value=t.priority||'none';
  document.getElementById('t-member').value=t.member;document.getElementById('t-list-sel').value=t.listId||'';
  document.getElementById('t-time').value=t.dueTime||'';document.getElementById('t-recur').value=t.recurrence||'';
  document.getElementById('t-status').value=t.status||'notstarted';
  document.getElementById('t-duration').value=t.duration||'';document.getElementById('t-starton').value=t.startOn||'';
  document.getElementById('t-end-date').value=t.endDate||'';document.getElementById('t-end-time').value=t.endTime||(isEvent(t)?evEnd(t.dueTime,t.duration):'')||'';document.getElementById('t-allday').checked=!!t.allDay;
  rotateSel=rotationOf(t);buildRotateChips();updateRotateVisibility();document.getElementById('t-kind').value=(t.kind in KINDS)?t.kind:'';taskKindHint();
  document.getElementById('task-modal').classList.add('open');
}
function saveTask(){
  const title=document.getElementById('t-title').value.trim();if(!title){toast('Please enter a task title','error');return;}
  const dueDate=document.getElementById('t-due').value;
  const evK=taskKind({kind:document.getElementById('t-kind').value,title,dueTime:document.getElementById('t-time').value})==='event';
  const ev={endDate:'',endTime:'',allDay:false};
  if(evK){ev.allDay=document.getElementById('t-allday').checked;ev.endDate=document.getElementById('t-end-date').value||dueDate;if(dueDate&&ev.endDate<dueDate)ev.endDate=dueDate;if(ev.endDate===dueDate)ev.endDate='';ev.endTime=ev.allDay?'':document.getElementById('t-end-time').value;
    const st=document.getElementById('t-time').value;if(!ev.endDate&&ev.endTime&&st&&ev.endTime<=st){toast('End time is before the start time','error');return;}}
  const fields={...ev,kind:document.getElementById('t-kind').value||'',notes:document.getElementById('t-notes').value,member:document.getElementById('t-member').value,priority:document.getElementById('t-priority').value,dueDate,dueTime:(evK&&ev.allDay)?'':document.getElementById('t-time').value,recurrence:document.getElementById('t-recur').value,listId:document.getElementById('t-list-sel').value,duration:document.getElementById('t-duration').value,startOn:document.getElementById('t-starton').value,status:document.getElementById('t-status').value,rotation:(document.getElementById('t-recur').value&&rotateSel.length>1)?rotateSel.filter(id=>state.members.some(m=>String(m.id)===id)):''};
  if(state.editingTaskId){const idx=state.tasks.findIndex(x=>String(x.id)===String(state.editingTaskId));if(idx>-1){pushTask(Object.assign({},state.tasks[idx],fields),'update');toast('Updated!','success');}}
  else{const task=makeTask(title,fields);pushTask(task,'add');toast('Task added!','success');}
  closeModal('task-modal');
}
function toggleTask(id,e){
  if(e)e.stopPropagation();const t=state.tasks.find(x=>String(x.id)===String(id));if(!t)return;
  const u=Object.assign({},t,{completed:!t.completed,completedAt:!t.completed?new Date().toISOString():'',status:!t.completed?'complete':(t.status==='complete'?'notstarted':t.status)});
  pushTask(u,'update');if(u.completed){confettiTask();if(u.recurrence)spawnRecurringTask(u);}
}
function deleteTask(id,e){if(e)e.stopPropagation();if(!confirm('Delete this task?'))return;pushTask({id},'delete');toast('Deleted','info');}
// ══════════════════════════════════════
// CELEBRATION
// ══════════════════════════════════════
const CELEB_MESSAGES=[{emoji:'🎉',title:'Task crushed!',sub:'One down, greatness continues.'},{emoji:'⭐',title:'Nailed it!',sub:'The Boyle family gets things done.'},{emoji:'🏆',title:'Winner!',sub:'Another one bites the dust.'},{emoji:'🚀',title:'Blasted off!',sub:'To the moon and back.'}];
function confettiTask(){launchConfetti();showCelebMessage();}
function launchConfetti(){const old=document.getElementById('confetti-canvas');if(old)old.remove();const canvas=document.createElement('canvas');canvas.id='confetti-canvas';canvas.width=window.innerWidth;canvas.height=window.innerHeight;document.body.appendChild(canvas);const ctx=canvas.getContext('2d');const COLS=['#1a7fe8','#e84a6f','#18c97a','#f0960a','#38b2ac','#8b5cf6','#5ab4ff','#fbbf24','#34d399'];const SHAPES=['circle','rect','triangle'];const pieces=Array.from({length:120},()=>({x:Math.random()*canvas.width,y:-20-Math.random()*200,r:4+Math.random()*7,color:COLS[Math.floor(Math.random()*COLS.length)],shape:SHAPES[Math.floor(Math.random()*SHAPES.length)],vx:(Math.random()-.5)*5,vy:3+Math.random()*5,spin:(Math.random()-.5)*.3,angle:Math.random()*Math.PI*2,opacity:1,wobble:Math.random()*Math.PI*2,wobbleSpeed:.05+Math.random()*.05}));let frame=0;const maxFrames=160;function draw(){ctx.clearRect(0,0,canvas.width,canvas.height);pieces.forEach(p=>{p.y+=p.vy;p.x+=p.vx;p.angle+=p.spin;p.wobble+=p.wobbleSpeed;p.x+=Math.sin(p.wobble)*1.5;p.vy+=.12;if(frame>maxFrames*.6)p.opacity=Math.max(0,p.opacity-.025);ctx.save();ctx.globalAlpha=p.opacity;ctx.fillStyle=p.color;ctx.translate(p.x,p.y);ctx.rotate(p.angle);if(p.shape==='circle'){ctx.beginPath();ctx.arc(0,0,p.r,0,Math.PI*2);ctx.fill();}else if(p.shape==='rect'){ctx.fillRect(-p.r,-p.r/2,p.r*2,p.r);}else{ctx.beginPath();ctx.moveTo(0,-p.r);ctx.lineTo(p.r,p.r);ctx.lineTo(-p.r,p.r);ctx.closePath();ctx.fill();}ctx.restore();});frame++;if(frame<maxFrames)requestAnimationFrame(draw);else canvas.remove();}requestAnimationFrame(draw);}
function showCelebMessage(){const old=document.getElementById('celebration-overlay');if(old)old.remove();const msg=CELEB_MESSAGES[Math.floor(Math.random()*CELEB_MESSAGES.length)];const overlay=document.createElement('div');overlay.id='celebration-overlay';overlay.innerHTML='<div class="celeb-message"><span class="celeb-emoji">'+msg.emoji+'</span><div class="celeb-title">'+msg.title+'</div><div class="celeb-sub">'+msg.sub+'</div></div>';document.body.appendChild(overlay);setTimeout(()=>{const el=overlay.querySelector('.celeb-message');if(el){el.style.transition='opacity .4s,transform .4s';el.style.opacity='0';el.style.transform='scale(.8) translateY(-20px)';}setTimeout(()=>overlay.remove(),420);},2200);}
// ══════════════════════════════════════
// LIST CRUD
// ══════════════════════════════════════
let listEmojiSelected='📋',listColorSelected='#1a7fe8';
function openAddList(){state.editingListId=null;listEmojiSelected='📋';listColorSelected='#1a7fe8';document.getElementById('list-modal-title').textContent='Create List';document.getElementById('l-name').value='';buildListEmojiGrid();buildListColorGrid();document.getElementById('list-modal').classList.add('open');}
function buildListEmojiGrid(){document.getElementById('list-emoji-grid').innerHTML=LIST_EMOJIS.map(e=>`<button class="avatar-emoji-btn ${e===listEmojiSelected?'selected':''}" onclick="listEmojiSelected='${e}';buildListEmojiGrid()">${e}</button>`).join('');}
function buildListColorGrid(){document.getElementById('list-color-grid').innerHTML=LIST_COLORS.map(c=>`<button onclick="listColorSelected='${c}';buildListColorGrid()" style="width:26px;height:26px;border-radius:50%;background:${c};border:2px solid ${c===listColorSelected?'var(--text)':'transparent'};cursor:pointer"></button>`).join('');}
function saveList(){const name=document.getElementById('l-name').value.trim();if(!name){toast('Enter a list name','error');return;}if(state.editingListId){const l=state.lists.find(x=>x.id===state.editingListId);if(l){l.name=name;l.emoji=listEmojiSelected;l.color=listColorSelected;}}else state.lists.push({id:genId(),name,emoji:listEmojiSelected,color:listColorSelected});saveConfigToFirebase();closeModal('list-modal');toast('List saved!','success');}
function deleteList(id,e){if(e)e.stopPropagation();if(!confirm('Delete this list?'))return;state.lists=state.lists.filter(l=>l.id!==id);state.tasks.forEach(t=>{if(t.listId===id){t.listId='';pushTask(t,'update');}});saveConfigToFirebase();if(state.currentListId===id){state.mainView='tasks';state.currentListId=null;renderTasksView();}toast('List deleted','info');}
// ══════════════════════════════════════
// MEMBER EDIT
// ══════════════════════════════════════
let memberEditIdx=-1,memberAvatarPending=null,memberColorPending='#1a7fe8';
function openEditMember(idx){memberEditIdx=idx;const m=state.members[idx];if(!m)return;memberAvatarPending=m.avatar||null;memberColorPending=m.color;document.getElementById('member-modal-title').textContent='Edit '+m.name;document.getElementById('av-name').value=m.name;updateAvatarPreview();buildMemberEmojiGrid();buildMemberColorGrid();document.getElementById('member-modal').classList.add('open');}
function updateAvatarPreview(){const el=document.getElementById('av-preview');if(!el)return;if(memberAvatarPending&&memberAvatarPending.startsWith('data:')){el.innerHTML=`<img src="${memberAvatarPending}" style="width:60px;height:60px;object-fit:cover;border-radius:50%">`;el.style.fontSize='';}else if(memberAvatarPending&&memberAvatarPending.length<=4){el.innerHTML=memberAvatarPending;el.style.fontSize='2rem';}else{el.innerHTML=state.members[memberEditIdx]?.name[0]?.toUpperCase()||'?';el.style.fontSize='1.4rem';}}
function buildMemberEmojiGrid(){document.getElementById('member-emoji-grid').innerHTML=MEMBER_EMOJIS.map(e=>`<button class="avatar-emoji-btn ${e===memberAvatarPending?'selected':''}" onclick="memberAvatarPending='${e}';updateAvatarPreview();buildMemberEmojiGrid()">${e}</button>`).join('');}
function buildMemberColorGrid(){document.getElementById('member-color-grid').innerHTML=COLORS.map(c=>`<button onclick="memberColorPending='${c}';buildMemberColorGrid()" style="width:26px;height:26px;border-radius:50%;background:${c};border:2px solid ${c===memberColorPending?'var(--text)':'transparent'};cursor:pointer"></button>`).join('');}
function handleAvatarUpload(event){const file=event.target.files[0];if(!file)return;const reader=new FileReader();reader.onload=e=>{memberAvatarPending=e.target.result;updateAvatarPreview();buildMemberEmojiGrid();};reader.readAsDataURL(file);}
function saveMember(){
  const name=document.getElementById('av-name').value.trim();if(!name){toast('Enter a name','error');return;}const m=state.members[memberEditIdx];if(!m)return;
  const proceed=(av)=>{m.name=name;m.avatar=av;m.color=memberColorPending;saveConfigToFirebase();closeModal('member-modal');renderSidebar();if(state.mainView==='overview')renderOverview();toast('Member updated!','success');};
  if(memberAvatarPending&&memberAvatarPending.startsWith('data:')){const img=new Image();img.onload=function(){const canvas=document.createElement('canvas');const MAX=120;const scale=Math.min(MAX/img.width,MAX/img.height,1);canvas.width=Math.round(img.width*scale);canvas.height=Math.round(img.height*scale);canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);proceed(canvas.toDataURL('image/jpeg',.65));};img.onerror=()=>proceed(memberAvatarPending);img.src=memberAvatarPending;}else proceed(memberAvatarPending);
}
