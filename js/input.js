// ══════════════════════════════════════
// ON-SCREEN KEYBOARD (slick, built-in)
// ══════════════════════════════════════
var vkbTarget=null, vkbShift=false, vkbLayer='abc';
var vkbEnabled=localStorage.getItem('familyhub_vkb')!=='0';
const VKB_ABC=[
  ['1','2','3','4','5','6','7','8','9','0'],
  ['q','w','e','r','t','y','u','i','o','p'],
  ['a','s','d','f','g','h','j','k','l'],
  ['shift','z','x','c','v','b','n','m','back'],
  ['sym','space','@','.','enter','hide']
];
const VKB_SYM=[
  ['1','2','3','4','5','6','7','8','9','0'],
  ['!','@','#','$','%','&','*','(',')'],
  ['-','_','+','=','/',':',';','"'],
  ['abc',',','?','!','~','back'],
  ['abc','space','.','enter','hide']
];
function vkbIsTypeable(el){
  if(!vkbEnabled||!el)return false;
  if(el.tagName==='TEXTAREA')return true;
  if(el.tagName==='INPUT'){const t=(el.getAttribute('type')||'text').toLowerCase();return ['text','search','url','email','tel','password','number'].includes(t);}
  return false;
}
function vkbRender(){
  const rows=vkbLayer==='sym'?VKB_SYM:VKB_ABC;
  let h='';
  rows.forEach(r=>{
    h+='<div class="vkb-row">';
    r.forEach(k=>{
      const special=['shift','back','enter','space','sym','abc','hide'].includes(k);
      let label=k;
      if(k==='shift')label='⇧';
      else if(k==='back')label='⌫';
      else if(k==='enter')label='⏎';
      else if(k==='space')label='␣';
      else if(k==='sym')label='?123';
      else if(k==='abc')label='ABC';
      else if(k==='hide')label='⌄';
      else if(vkbLayer==='abc'&&vkbShift&&/^[a-z]$/.test(k))label=k.toUpperCase();
      let cls='vkb-key';
      if(special)cls+=' vkb-sp';
      if(k==='space')cls+=' vkb-space';
      if(k==='shift'&&vkbShift)cls+=' vkb-active-key';
      h+=`<button type="button" class="${cls}" data-k="${escHtml(k)}">${escHtml(label)}</button>`;
    });
    h+='</div>';
  });
  document.getElementById('vkb').innerHTML=h;
}
function vkbShow(){if(!vkbEnabled)return;vkbRender();setTimeout(()=>{const a=document.activeElement;if(a&&a.closest&&a.closest('.modal')&&a.scrollIntoView)a.scrollIntoView({block:'center',behavior:'smooth'});},260);const kb=document.getElementById('vkb');kb.classList.add('open');kb.setAttribute('aria-hidden','false');document.body.classList.add('vkb-active');}
function vkbHide(){const kb=document.getElementById('vkb');if(kb){kb.classList.remove('open');kb.setAttribute('aria-hidden','true');}document.body.classList.remove('vkb-active');vkbTarget=null;vkbShift=false;vkbLayer='abc';}
function vkbInsert(el,ch){
  let s=null,e2=null;try{s=el.selectionStart;e2=el.selectionEnd;}catch(_){}
  if(s===null||s===undefined){el.value=(el.value||'')+ch;}
  else{el.value=el.value.slice(0,s)+ch+el.value.slice(e2);const p=s+ch.length;try{el.setSelectionRange(p,p);}catch(_){}}
  el.dispatchEvent(new Event('input',{bubbles:true}));
}
function vkbBackspace(el){
  let s=null,e2=null;try{s=el.selectionStart;e2=el.selectionEnd;}catch(_){}
  if(s===null||s===undefined){el.value=(el.value||'').slice(0,-1);}
  else if(s!==e2){el.value=el.value.slice(0,s)+el.value.slice(e2);try{el.setSelectionRange(s,s);}catch(_){}}
  else if(s>0){el.value=el.value.slice(0,s-1)+el.value.slice(e2);try{el.setSelectionRange(s-1,s-1);}catch(_){}}
  el.dispatchEvent(new Event('input',{bubbles:true}));
}
function vkbEnter(el){
  if(el.tagName==='TEXTAREA'){vkbInsert(el,'\n');return;}
  el.dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',code:'Enter',keyCode:13,which:13,bubbles:true}));
  el.dispatchEvent(new KeyboardEvent('keyup',{key:'Enter',code:'Enter',keyCode:13,which:13,bubbles:true}));
}
function vkbKey(k){
  if(k==='hide'){const t=vkbTarget;vkbHide();if(t)try{t.blur();}catch(_){}return;}
  if(k==='shift'){vkbShift=!vkbShift;vkbRender();return;}
  if(k==='sym'){vkbLayer='sym';vkbRender();return;}
  if(k==='abc'){vkbLayer='abc';vkbRender();return;}
  const el=vkbTarget;if(!el)return;
  if(k==='back'){vkbBackspace(el);return;}
  if(k==='enter'){vkbEnter(el);return;}
  let ch=(k==='space')?' ':k;
  if(vkbLayer==='abc'&&vkbShift&&/^[a-z]$/.test(ch))ch=ch.toUpperCase();
  vkbInsert(el,ch);
  if(vkbShift&&vkbLayer==='abc'){vkbShift=false;vkbRender();}
}
function vkbInit(){
  const kb=document.getElementById('vkb');if(!kb)return;
  const onPress=e=>{const btn=e.target.closest&&e.target.closest('.vkb-key');if(!btn)return;e.preventDefault();vkbKey(btn.dataset.k);};
  kb.addEventListener('mousedown',onPress);
  kb.addEventListener('touchstart',onPress,{passive:false});
  document.addEventListener('focusin',e=>{if(vkbIsTypeable(e.target)){vkbTarget=e.target;try{e.target.setAttribute('inputmode','none');}catch(_){}vkbShow();}});
  document.addEventListener('focusout',e=>{if(e&&e.target&&e.target.removeAttribute)try{e.target.removeAttribute('inputmode');}catch(_){}setTimeout(()=>{if(!vkbIsTypeable(document.activeElement))vkbHide();},120);});
}
function toggleVkbEnabled(){vkbEnabled=!vkbEnabled;localStorage.setItem('familyhub_vkb',vkbEnabled?'1':'0');if(!vkbEnabled)vkbHide();else if(vkbIsTypeable(document.activeElement)){vkbTarget=document.activeElement;vkbShow();}toast(vkbEnabled?'On-screen keyboard enabled':'On-screen keyboard disabled','info');}
// ══════════════════════════════════════
// ICON RAIL (collapsed sidebar on Pi / tablet widths)
// ══════════════════════════════════════
function toggleRail(e){if(e)e.stopPropagation();document.body.classList.toggle('rail-open');const b=document.querySelector('.rail-toggle');if(b){const o=document.body.classList.contains('rail-open');b.title=o?'Collapse menu':'Expand menu';b.setAttribute('aria-label',b.title);b.innerHTML=o?RAIL_ICON_CLOSE:RAIL_ICON_OPEN;}}
const RAIL_ICON_OPEN='<svg width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" viewBox="0 0 24 24"><path d="m6 17 5-5-5-5M13 17l5-5-5-5"/></svg>';
const RAIL_ICON_CLOSE='<svg width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" viewBox="0 0 24 24"><path d="m18 17-5-5 5-5M11 17l-5-5 5-5"/></svg>';
function railTitles(){
  document.querySelectorAll('#sidebar .nav-btn,#sidebar .member-btn,#sidebar .list-btn').forEach(b=>{
    if(b.getAttribute('title'))return;
    let t='';
    if(b.classList.contains('nav-btn'))t=b.textContent.trim();
    else{const sp=[...b.children].find(c=>c.tagName==='SPAN'&&!c.classList.contains('m-avatar')&&!c.classList.contains('list-icon')&&!c.classList.contains('m-count')&&!c.classList.contains('list-count'));t=sp?sp.textContent.trim():'';}
    if(t){b.title=t;b.setAttribute('aria-label',t);}
  });
}
function railInit(){
  const sb=document.getElementById('sidebar');if(!sb)return;
  railTitles();
  new MutationObserver(()=>railTitles()).observe(sb,{childList:true,subtree:true});
  sb.addEventListener('click',e=>{if(e.target.closest('.rail-toggle,.add-list-btn,.list-del,#fs-btn'))return;if(e.target.closest('button'))document.body.classList.remove('rail-open');});
  const main=document.querySelector('.main');if(main)main.addEventListener('click',()=>{if(document.body.classList.contains('rail-open')){document.body.classList.remove('rail-open');const b=document.querySelector('.rail-toggle');if(b)b.innerHTML=RAIL_ICON_OPEN;}});
}

// ══════════════════════════════════════
// NATURAL-LANGUAGE QUICK ADD
// "Dentist Tue 3pm @Mom !high"  ·  "Trash out every Thursday Dad"
// ══════════════════════════════════════
const NL_WD={sun:0,mon:1,tue:2,wed:3,thu:4,fri:5,sat:6};
const NL_MON={jan:0,feb:1,mar:2,apr:3,may:4,jun:5,jul:6,aug:7,sep:8,oct:9,nov:10,dec:11};
function nlDateStr(d){return`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;}
function nlComingWeekday(wd,allowToday){const d=new Date();d.setHours(12,0,0,0);let diff=(wd-d.getDay()+7)%7;if(diff===0&&!allowToday)diff=7;d.setDate(d.getDate()+diff);return nlDateStr(d);}
function nlEsc(s){return s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');}
function parseQuickTask(raw){
  let s=' '+String(raw||'').replace(/\s+/g,' ')+' ';const out={};
  const take=(re,fn)=>{const m=s.match(re);if(!m)return false;fn(m);s=s.slice(0,m.index)+' '+s.slice(m.index+m[0].length);return true;};
  const B='(?=[\\s,.!?;]|$)';
  const wdRe='(sunday|sun|monday|mon|tuesday|tues|tue|wednesday|wed|thursday|thurs|thur|thu|friday|fri|saturday|sat)';
  // Recurrence
  take(new RegExp('\\s(every\\s+other\\s+week|biweekly|every\\s+2\\s+weeks)'+B,'i'),()=>out.recurrence='biweekly')||
  take(new RegExp('\\s(every\\s+weekday|weekdays)'+B,'i'),()=>out.recurrence='weekdays')||
  take(new RegExp('\\s(every\\s+day|daily)'+B,'i'),()=>out.recurrence='daily')||
  take(new RegExp('\\s(every\\s+month|monthly)'+B,'i'),()=>out.recurrence='monthly')||
  take(new RegExp('\\s(every\\s+year|yearly|annually)'+B,'i'),()=>out.recurrence='yearly')||
  take(new RegExp('\\severy\\s+'+wdRe+B,'i'),m=>{out.recurrence='weekly';out.dueDate=nlComingWeekday(NL_WD[m[1].slice(0,3).toLowerCase()],true);})||
  take(new RegExp('\\s(every\\s+week|weekly)'+B,'i'),()=>out.recurrence='weekly');
  // Date
  if(!out.dueDate){
    const t=new Date();t.setHours(12,0,0,0);
    take(new RegExp('\\s(today|tonight|this\\s+evening)'+B,'i'),m=>{out.dueDate=nlDateStr(t);if(/night|evening/i.test(m[1]))out._pm=true;})||
    take(new RegExp('\\s(tomorrow|tmrw|tmw)'+B,'i'),()=>{t.setDate(t.getDate()+1);out.dueDate=nlDateStr(t);})||
    take(new RegExp('\\sin\\s+(\\d{1,2})\\s+(day|days|week|weeks)'+B,'i'),m=>{t.setDate(t.getDate()+parseInt(m[1],10)*(/week/i.test(m[2])?7:1));out.dueDate=nlDateStr(t);})||
    take(new RegExp('\\s(?:on\\s+|by\\s+)?(next\\s+)?'+wdRe+B,'i'),m=>{out.dueDate=nlComingWeekday(NL_WD[m[2].slice(0,3).toLowerCase()],!m[1]);})||
    take(new RegExp('\\s(?:on\\s+|by\\s+)?(\\d{1,2})\\/(\\d{1,2})(?:\\/(\\d{2,4}))?'+B,'i'),m=>{let y=m[3]?parseInt(m[3],10):t.getFullYear();if(y<100)y+=2000;const d=new Date(y,parseInt(m[1],10)-1,parseInt(m[2],10),12);if(!m[3]&&d<new Date(t.getFullYear(),t.getMonth(),t.getDate()))d.setFullYear(y+1);if(!isNaN(d))out.dueDate=nlDateStr(d);})||
    take(new RegExp('\\s(?:on\\s+|by\\s+)?(jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\\.?\\s+(\\d{1,2})(?:st|nd|rd|th)?'+B,'i'),m=>{const y=t.getFullYear();const d=new Date(y,NL_MON[m[1].slice(0,3).toLowerCase()],parseInt(m[2],10),12);if(d<new Date(y,t.getMonth(),t.getDate()))d.setFullYear(y+1);out.dueDate=nlDateStr(d);});
  }
  // Time
  const setT=(h,mi,ap)=>{h=parseInt(h,10);mi=mi?parseInt(mi,10):0;if(ap){ap=ap.toLowerCase()[0];if(ap==='p'&&h<12)h+=12;if(ap==='a'&&h===12)h=0;}if(h>23||mi>59)return;out.dueTime=`${pad(h)}:${pad(mi)}`;};
  take(new RegExp('\\s(?:at\\s+|@\\s*)?(noon|midnight)'+B,'i'),m=>setT(/noon/i.test(m[1])?12:0,0))||
  take(new RegExp('\\s(?:at\\s+|@\\s*)?(\\d{1,2})(?::(\\d{2}))?\\s*(am|pm|a\\.m\\.|p\\.m\\.|a|p)'+B,'i'),m=>setT(m[1],m[2],m[3]))||
  take(new RegExp('\\s(?:at\\s+|@\\s*)(\\d{1,2})(?::(\\d{2}))?'+B,'i'),m=>{let h=parseInt(m[1],10);if((out._pm||h<8)&&h<12)h+=12;setT(h,m[2]);})||
  take(new RegExp('\\s(\\d{1,2}):(\\d{2})'+B,'i'),m=>{let h=parseInt(m[1],10);if(out._pm&&h<12)h+=12;setT(h,m[2]);});
  // Calendar tag
  take(new RegExp('\\s#school'+B,'i'),()=>out.kind='school')||take(new RegExp('\\s#chores?'+B,'i'),()=>out.kind='chore')||take(new RegExp('\\s#(todo|to-do)'+B,'i'),()=>out.kind='todo')||take(new RegExp('\\s#(event|events|activity|activities)'+B,'i'),()=>out.kind='event');
  // Priority
  take(new RegExp('\\s(!high|!h|!!+|urgent|asap)'+B,'i'),()=>out.priority='high')||
  take(new RegExp('\\s(!medium|!med|!m)'+B,'i'),()=>out.priority='medium')||
  take(new RegExp('\\s(!low|!l)'+B,'i'),()=>out.priority='low');
  // Duration
  take(new RegExp('\\s(?:for\\s+)?(\\d{1,3})\\s*(min|mins|minutes|m|hr|hrs|hour|hours|h)'+B,'i'),m=>{const n=parseInt(m[1],10);const v=/^h/i.test(m[2])?n+'h':n+'m';if(DURATIONS.some(d=>d.v===v))out.duration=v;});
  // Person (longest names first; "@Mom", "for Mom" or just "Mom")
  const people=assignees().slice().sort((a,b)=>String(b.name).length-String(a.name).length);
  for(const p of people){const n=String(p.name||'').trim();if(n.length<2)continue;if(take(new RegExp('\\s(?:@|for\\s+)?'+nlEsc(n)+B,'i'),()=>out.member=String(p.id)))break;}
  if(out.recurrence&&!out.dueDate)out.dueDate=todayStr();
  if(out.dueTime&&!out.dueDate)out.dueDate=todayStr();
  let title=s.replace(/\s+/g,' ').trim();
  for(let i=0;i<3;i++)title=title.replace(/(^|\s)(at|on|by|for|due|@)\s*$/i,'').replace(/^(at|on|by|for)\s+/i,'').replace(/[\s,;:\-–]+$/,'').trim();
  out.title=title?title.charAt(0).toUpperCase()+title.slice(1):'';
  delete out._pm;
  return out;
}
function quickSummaryChips(p){
  const c=[];const today=todayStr();
  if(p.dueDate){const tm=new Date();tm.setDate(tm.getDate()+1);c.push('📅 '+(p.dueDate===today?'Today':p.dueDate===nlDateStr(tm)?'Tomorrow':formatDate(p.dueDate)));}
  if(p.dueTime)c.push('⏰ '+formatTime(p.dueTime));
  if(p.member){const m=findMember(p.member);if(m)c.push('👤 '+m.name);}
  if(p.priority)c.push({high:'🔴 High',medium:'🟡 Medium',low:'🟢 Low'}[p.priority]);
  if(p.recurrence)c.push('↻ '+recurLabel(p.recurrence));
  if(p.duration)c.push('⏱ '+durationLabel(p.duration));
  return c;
}
function renderQuickPreview(){
  const el=document.getElementById('qa-preview');const inp=document.getElementById('quick-add-input');if(!el||!inp)return;
  const v=inp.value.trim();
  if(!v){el.innerHTML='<span>Tip: type it like a text — <b>Dentist Tue 3pm @Mom</b> or <b>Trash out every Thursday Dad</b></span>';return;}
  const p=parseQuickTask(v);const chips=quickSummaryChips(p);
  el.innerHTML=chips.length?`<span>Will add <b>${escHtml(p.title||'…')}</b></span>`+chips.map(x=>`<span class="qa-chip">${escHtml(x)}</span>`).join(''):'';
}
function quickAddTask(){
  const inp=document.getElementById('quick-add-input');const raw=inp.value.trim();if(!raw)return;
  const p=parseQuickTask(raw);if(!p.title){toast('Add a task name too','error');return;}
  const fields={member:p.member||(state.currentMember==='family'?'family':state.currentMember)};
  ['dueDate','dueTime','priority','recurrence','duration','kind'].forEach(k=>{if(p[k])fields[k]=p[k];});
  pushTask(makeTask(p.title,fields),'add');
  const chips=quickSummaryChips(Object.assign({},p,{member:fields.member==='family'?'':fields.member}));
  toast('Added '+escHtml(p.title)+(chips.length?' · '+escHtml(chips.join(' · ')):''),'success');
  inp.value='';renderQuickPreview();
}

// ══════════════════════════════════════
// CHORE ROTATION
// A repeating task can rotate between people: each time it's checked off,
// the next copy goes to the next person in the rotation.
// ══════════════════════════════════════
var rotateSel=[];
function rotationOf(t){const r=t&&t.rotation;if(!r)return[];return(Array.isArray(r)?r:Object.values(r)).map(String);}
function buildRotateChips(){
  const el=document.getElementById('t-rotate');if(!el)return;
  el.innerHTML=state.members.map(m=>{const i=rotateSel.indexOf(String(m.id));return`<button type="button" class="rot-chip ${i>-1?'active':''}" onclick="toggleRotate('${m.id}')">${i>-1?`<span class="n">${i+1}</span>`:''}${escHtml(m.name)}</button>`;}).join('');
}
function toggleRotate(id){id=String(id);const i=rotateSel.indexOf(id);if(i>-1)rotateSel.splice(i,1);else rotateSel.push(id);buildRotateChips();}
function updateRotateVisibility(){const w=document.getElementById('t-rotate-wrap');const r=document.getElementById('t-recur');if(w&&r)w.style.display=r.value?'':'none';}
function rotationText(t){const r=rotationOf(t);if(r.length<2)return'';return' · rotates '+r.map(id=>{const m=findMember(id);return m?escHtml(m.name):'?';}).join(' → ');}
function spawnRecurringTask(ct){
  if(!ct.recurrence)return;const next=nextRecurDate(ct);if(!next)return;
  const nextMember=nextRotationMember(ct);const rot=rotationOf(ct);
  let nextEnd=ct.endDate||'';
  if(ct.dueDate&&ct.endDate){
    const a=new Date(ct.dueDate+'T12:00:00'),b=new Date(ct.endDate+'T12:00:00'),n=new Date(next+'T12:00:00');
    if(!isNaN(a)&&!isNaN(b)&&!isNaN(n)){n.setDate(n.getDate()+Math.round((b-a)/86400000));nextEnd=localDateStr(n);}
  }
  pushTask(makeTask(ct.title,{notes:ct.notes,member:nextMember,priority:ct.priority,dueDate:next,dueTime:ct.dueTime,recurrence:ct.recurrence,listId:ct.listId,duration:ct.duration,startOn:ct.startOn,kind:ct.kind||'',endDate:nextEnd,endTime:ct.endTime||'',allDay:!!ct.allDay,rotation:rot.length>1?rot:''}),'add');
  const nm=rot.length>1?findMember(nextMember):null;
  toast(nm?`Next up: ${nm.name} · ${formatDate(next)}`:'Recurring task for '+formatDate(next),'info');
}

