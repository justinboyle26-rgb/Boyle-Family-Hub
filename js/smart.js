// ══════════════════════════════════════
// SMART HUB: auto-roll, daily brief, kid mode, fair rotation, dinner ideas, learned groceries
// ══════════════════════════════════════
const ROLL_DAYS=14; // school/chores up to this many days late roll to today; older ones wait for review
function staleTodos(){const today=todayStr(),cut=addDays(today,-ROLL_DAYS);return state.tasks.filter(t=>!t.completed&&!isEvent(t)&&String(t.member)!=='groceries'&&t.dueDate&&t.dueDate<cut);}
var _rolledDay='';
function autoRollTick(){if(_offReplay)return;
  const today=todayStr();if(_rolledDay===today||!state.tasks.length)return;const db=getDb();if(!db)return;_rolledDay=today;
  const cut=addDays(today,-ROLL_DAYS);const up={};let n=0;
  state.tasks.forEach(t=>{if(t.completed||!t.dueDate||t.dueDate>=today||t.dueDate<cut)return;const k=taskKind(t);if(k!=='school'&&k!=='chore')return;
    up['tasks/'+t.id+'/dueDate']=today;up['tasks/'+t.id+'/rolledFrom']=t.rolledFrom||t.dueDate;n++;});
  if(n)db.ref().update(up).then(()=>console.log('auto-rolled',n)).catch(e=>console.error('roll',e));
}
setInterval(()=>{if(_rolledDay&&_rolledDay!==todayStr())autoRollTick();dinnerShopTick();kidAutoTick();},60000);
function rolledTag(t){if(!t.rolledFrom||t.completed||t.dueDate!==todayStr())return'';return`<span class="task-tag kind-roll">↪ from ${escHtml(formatDate(t.rolledFrom))}</span>`;}
function openStaleReview(){
  const ex=document.getElementById('stale-modal');if(ex)ex.remove();const list=staleTodos().sort((a,b)=>a.dueDate.localeCompare(b.dueDate));
  document.body.insertAdjacentHTML('beforeend',`<div class="modal-overlay open" id="stale-modal" style="z-index:2600"><div class="modal" style="width:560px"><h3>🗂 Old to-dos (${list.length})</h3>
   <div style="font-size:.84rem;color:var(--text3);margin:-6px 0 12px">These are more than ${ROLL_DAYS} days past due. Uncheck any you want to leave alone.</div>
   <div class="stale-list">${list.map(t=>{const m=findMember(t.member);return`<label class="stale-row"><input type="checkbox" checked value="${t.id}"><span class="sn">${kindIcon(t)} ${escHtml(t.title)}</span><span class="sw">${escHtml(m?m.name:'Family')} · ${escHtml(formatDate(t.dueDate))}</span></label>`;}).join('')||'<div class="brk-empty">Nothing old — all caught up.</div>'}</div>
   <div class="modal-actions"><button class="btn btn-ghost" onclick="document.getElementById('stale-modal').remove()">Close</button>${list.length?`<button class="btn btn-ghost" onclick="staleApply('done')">✓ Mark done</button><button class="btn btn-primary" onclick="staleApply('today')">↪ Move to today</button>`:''}</div></div></div>`);
  document.getElementById('stale-modal').addEventListener('click',e=>{if(e.target.id==='stale-modal'&&window._downEl===e.target)e.target.remove();});
}
function staleApply(how){
  const ids=[...document.querySelectorAll('#stale-modal input:checked')].map(i=>i.value);if(!ids.length)return;const db=getDb();if(!db)return;
  const up={};const now=new Date().toISOString();const today=todayStr();
  ids.forEach(id=>{const t=state.tasks.find(x=>String(x.id)===id);if(!t)return;if(how==='done'){up['tasks/'+id+'/completed']=true;up['tasks/'+id+'/completedAt']=now;up['tasks/'+id+'/status']='complete';}else{up['tasks/'+id+'/dueDate']=today;up['tasks/'+id+'/rolledFrom']=t.rolledFrom||t.dueDate;}});
  db.ref().update(up).then(()=>toast(how==='done'?`✓ ${ids.length} marked done`:`↪ ${ids.length} moved to today`,'success'));document.getElementById('stale-modal').remove();
}

// ── Daily brief (rules-based, runs in the browser — no AI account needed) ──
const OUTDOOR_RE=/\b(soccer|practi[cs]e|prsctice|mtb|ride|race|regionals?|nica|game|match|tournament|patch|park|hike|camp|parade|festival|fair|bbq|picnic|swim|pool|zoo|golf|baseball|softball|football|run\b|5k)\b/i;
function evOnDay(ds){const seen=new Set();return state.tasks.filter(t=>{if(!isEvent(t)||String(t.member)==='groceries'||!evStartFor(t,ds))return false;const k=String(t.title).toLowerCase().trim()+'|'+t.member+'|'+(t.dueTime||'');if(seen.has(k))return false;seen.add(k);return true;}).map(t=>{const x=evTimesOn(t,ds);return{t,ds,start:x.time,end:x.time?(x.until&&x.until!=='23:59'?x.until:evEnd(x.time,'1h')):''};});}
function hm(s){const[a,b]=String(s).split(':').map(Number);return a*60+(b||0);}
function briefData(){
  const today=todayStr(),tmr=addDays(today,1);const out=[];const wx=state.weather&&state.weather.days||{};
  const dayName=ds=>ds===today?'today':ds===tmr?'tomorrow':new Date(ds+'T12:00:00').toLocaleDateString('en-US',{weekday:'long'});
  // Overlaps (today + tomorrow)
  let nClash=0;[today,tmr].forEach(ds=>{const ev=evOnDay(ds).filter(e=>e.start).sort((a,b)=>a.start.localeCompare(b.start));
    for(let i=0;i<ev.length;i++)for(let j=i+1;j<ev.length;j++){const a=ev[i],b=ev[j];if(nClash<3&&hm(b.start)<hm(a.end)){nClash++;const ma=findMember(a.t.member),mb=findMember(b.t.member);
      out.push({ic:'⚠️',pri:1,txt:`<b>${escHtml(a.t.title)}</b>${ma?' ('+escHtml(ma.name)+')':''} overlaps <b>${escHtml(b.t.title)}</b>${mb?' ('+escHtml(mb.name)+')':''} ${dayName(ds)} at ${formatTime(b.start)}`});}}});
  // Weather vs outdoor events (next 3 days)
  for(let i=0;i<3;i++){const ds=addDays(today,i);const w=wx[ds];if(!w)continue;evOnDay(ds).filter(e=>OUTDOOR_RE.test(e.t.title)).slice(0,2).forEach(e=>{
    let why='';if(w.code>=95)why='storms possible';else if(w.rain!=null&&w.rain>=50)why=`${w.rain}% chance of rain`;else if(w.hi>=95)why=`${w.hi}° heat — bring water`;else if(w.lo<=32)why=`${w.lo}° — dress warm`;
    if(why)out.push({ic:w.code>=95?'⛈️':w.rain>=50?'☔':w.hi>=95?'🥵':'🧥',pri:2,txt:`<b>${escHtml(e.t.title)}</b> ${dayName(ds)}: ${why}`});});}
  // Early start tomorrow
  {const ev=evOnDay(tmr).filter(e=>e.start&&e.start<'08:30').sort((a,b)=>a.start.localeCompare(b.start))[0];if(ev)out.push({ic:'⏰',pri:3,txt:`Early start tomorrow: <b>${escHtml(ev.t.title)}</b> at ${formatTime(ev.start)}`});}
  // To-dos today
  {const td=state.tasks.filter(t=>!t.completed&&!isEvent(t)&&String(t.member)!=='groceries'&&t.dueDate===today);const sc=td.filter(t=>taskKind(t)==='school').length,ch=td.filter(t=>taskKind(t)==='chore').length,wkn=wkOpenOn(today).length,ot=td.length-sc-ch+wkn;const ro=td.filter(t=>t.rolledFrom).length;
   if(td.length||wkn)out.push({ic:'✅',pri:4,txt:[sc?`${sc} school`:'',ch?`${ch} chore${ch!==1?'s':''}`:'',ot?`${ot} other`:''].filter(Boolean).join(' · ')+' to do today'+(ro?` (${ro} carried over)`:''),act:`hideGlance();openCalendar('todos')`});}
  // Late errands
  {const late=state.tasks.filter(t=>!t.completed&&taskKind(t)==='todo'&&String(t.member)!=='groceries'&&t.dueDate&&t.dueDate<today&&t.dueDate>=addDays(today,-ROLL_DAYS));if(late.length)out.push({ic:'📌',pri:4,txt:`${late.length} errand${late.length!==1?'s':''} past due: ${late.slice(0,2).map(t=>escHtml(t.title)).join(', ')}${late.length>2?'…':''}`});}
  // Old items to review
  {const st=staleTodos().length;if(st)out.push({ic:'🗂',pri:6,txt:`${st} to-do${st!==1?'s':''} over ${ROLL_DAYS} days old`,btn:'Review',act:'openStaleReview()'});}
  // Dinner
  {const plan=(state.meals&&state.meals.plan)||{};const m=plan[today];
   if(m&&m.name){const miss=mealIngredients(m).filter(n=>{const g=grocFind(n);return g&&(g.status==='need'||g.status==='low');});out.push({ic:'🍽',pri:5,txt:`Tonight: <b>${escHtml(m.name)}</b>${miss.length?` — still need ${miss.slice(0,3).map(escHtml).join(', ')}${miss.length>3?'…':''}`:''}`});}
   else{const fz=Object.values((state.meals&&state.meals.freezer)||{}).filter(f=>f&&f.name&&(+f.qty||0)>0);out.push({ic:'🍽',pri:5,txt:`No dinner planned tonight${fz.length?` — 🧊 ${escHtml(fz[0].name)} is in the freezer`:''}`,btn:'Ideas',act:`hideGlance();navTo('meals');setTimeout(()=>openDinnerIdeas(),50)`});}}
  // Learned groceries
  {const lw=grocProbablyLow();if(lw.length)out.push({ic:'🔮',pri:7,txt:`Probably running low: ${lw.slice(0,3).map(i=>escHtml(i.name)).join(', ')}${lw.length>3?'…':''}`,btn:'Review',act:`hideGlance();navTo('groceries')`});}
  if(!out.length)out.push({ic:'🌤',pri:9,txt:'All clear — nothing needs attention.'});
  return out.sort((a,b)=>a.pri-b.pri);
}
function briefHtml(where){
  const items=briefData();const max=where==='glance'?(window.innerHeight>=1500?5:1):8;const shown=items.slice(0,max);
  return`<section class="brief brief-${where}"><div class="brief-h">🧠 Today’s brief</div>${shown.map(it=>`<div class="brief-it"${it.act&&!it.btn?` role="button" onclick="event.stopPropagation();${it.act}"`:''}><span class="bi">${it.ic}</span><span class="bt">${it.txt}</span>${it.btn?`<button type="button" class="brief-btn" onclick="event.stopPropagation();${it.act}">${it.btn}</button>`:''}</div>`).join('')}${items.length>shown.length?`<div class="brief-more">+${items.length-shown.length} more on the Family Overview</div>`:''}</section>`;
}

// ── Kid mode: big check-off screen per person ──
function personTodos(id){const today=todayStr();return state.tasks.filter(t=>String(t.member)===String(id)&&!isEvent(t)&&!t.completed&&t.dueDate&&t.dueDate<=today);}
function personDoneOn(id,ds){return state.tasks.filter(t=>String(t.member)===String(id)&&!isEvent(t)&&t.completed&&t.completedAt&&nlDateStr(new Date(t.completedAt))===ds);}
function personStreak(id){const days=new Set(state.tasks.filter(t=>String(t.member)===String(id)&&t.completed&&t.completedAt&&!isEvent(t)).map(t=>nlDateStr(new Date(t.completedAt))));let d=todayStr();if(!days.has(d))d=addDays(d,-1);let n=0;while(days.has(d)){n++;d=addDays(d,-1);}return n;}
var _kidId=null,_kidT=null;
function kidTouch(){clearTimeout(_kidT);_kidT=setTimeout(closeKidMode,180000);}
function openKidMode(id){_kidId=id||null;let el=document.getElementById('kid-overlay');if(!el){document.body.insertAdjacentHTML('beforeend','<div id="kid-overlay" class="kid-overlay"></div>');el=document.getElementById('kid-overlay');el.addEventListener('pointerdown',kidTouch,{passive:true});}renderKidMode();el.classList.add('open');kidTouch();}
function closeKidMode(){const el=document.getElementById('kid-overlay');if(el)el.classList.remove('open');_kidId=null;clearTimeout(_kidT);}
function kidCheck(tid){const t=state.tasks.find(x=>String(x.id)===String(tid));if(!t||t.completed)return;toggleTask(tid);setTimeout(renderKidMode,60);}
function renderKidMode(){
  const el=document.getElementById('kid-overlay');if(!el)return;const today=todayStr();
  if(!_kidId){el.innerHTML=`<div class="kid-wrap"><div class="kid-top"><div class="kid-title">⭐ Who’s checking off?</div><button class="kid-close" onclick="closeKidMode()">✕ Close</button></div><div class="kid-people">${state.members.map(m=>{const left=personTodos(m.id).length+(wkPending(m.id)?1:0),done=personDoneOn(m.id,today).length;return`<button class="kid-person" style="--c:${m.color}" onclick="openKidMode('${m.id}')"><span class="kid-av" style="background:${hexA(m.color,'22')};color:${m.color}">${memberAvatarHtml(m,56)}</span><b>${escHtml(m.name)}</b><span>${left?`${left} to do`:'All done 🎉'}${done?` · ⭐${done}`:''}</span></button>`;}).join('')}</div></div>`;return;}
  const m=findMember(_kidId);if(!m){_kidId=null;return renderKidMode();}
  const todo=personTodos(m.id).sort((a,b)=>(a.dueTime||'99').localeCompare(b.dueTime||'99'));const done=personDoneOn(m.id,today);const streak=personStreak(m.id);
  const who=wkWhoOf(m);const wLeft=!!(who&&wkPending(m.id));const wDone=!!(who&&wkSpOn(who,today));
  el.innerHTML=`<div class="kid-wrap" style="--c:${m.color}"><div class="kid-top"><button class="kid-back" onclick="openKidMode()">‹ Everyone</button><div class="kid-title"><span class="kid-av sm" style="background:${hexA(m.color,'22')};color:${m.color}">${memberAvatarHtml(m,40)}</span>${escHtml(m.name)}’s day</div><button class="kid-close" onclick="closeKidMode()">✕ Close</button></div>
   <div class="kid-stats"><div><b>${'⭐'.repeat(Math.min(done.length+(wDone?1:0),10))||'☆'}</b><span>${done.length+(wDone?1:0)} done today</span></div><div><b>🔥 ${streak}</b><span>day streak</span></div><div><b>${todo.length+(wLeft?1:0)}</b><span>left</span></div></div>
   <div class="kid-list">${wLeft?`<button class="kid-row" onclick="openWorkout('${who}')"><span class="kid-box"></span><span class="kid-n">🏋️ Street Parking</span></button>`:''}${todo.length?todo.map(t=>`<button class="kid-row" onclick="kidCheck('${t.id}')"><span class="kid-box"></span><span class="kid-n">${kindIcon(t)} ${escHtml(t.title)}${t.dueTime?`<small>${formatTime(t.dueTime)}</small>`:''}${t.rolledFrom?'<small>↪ from '+escHtml(formatDate(t.rolledFrom))+'</small>':''}</span></button>`).join(''):(wLeft?'':`<div class="kid-done-all">🎉 All done for today!</div>`)}
   ${wDone?`<div class="kid-row done"><span class="kid-box">✓</span><span class="kid-n">Street Parking</span></div>`:''}${done.map(t=>`<div class="kid-row done"><span class="kid-box">✓</span><span class="kid-n">${escHtml(t.title)}</span></div>`).join('')}</div></div>`;
}

// ── Fair rotation: next turn goes to whoever in the rotation has done this chore least lately ──
function nextRotationMember(ct){
  const r=rotationOf(ct);if(r.length<2)return ct.member;const i=r.indexOf(String(ct.member));
  const since=Date.now()-14*864e5;const key=String(ct.title||'').toLowerCase().trim();
  const cnt=id=>state.tasks.filter(t=>t.completed&&String(t.member)===id&&String(t.title||'').toLowerCase().trim()===key&&t.completedAt&&new Date(t.completedAt).getTime()>=since).length+(id===String(ct.member)?1:0);
  const order=r.map((_,k)=>r[(i+1+k)%r.length]);let best=order[0],bc=cnt(best);order.forEach(id=>{const c=cnt(id);if(c<bc){best=id;bc=c;}});return best;
}

// ── Dinner ideas: fill empty nights from saved + freezer meals, least-recent first ──
var _dinnerIdeas=null;
function dinnerIdeasBuild(shuffle){
  const plan=(state.meals&&state.meals.plan)||{};const lib=(state.meals&&state.meals.library)||{};const frz=(state.meals&&state.meals.freezer)||{};const today=todayStr();
  const days=mealWeekDates().filter(ds=>ds>=today&&!(plan[ds]&&plan[ds].name));
  const last={};Object.keys(plan).forEach(ds=>{const n=plan[ds]&&plan[ds].name;if(n){const k=n.toLowerCase();if(!last[k]||ds>last[k])last[k]=ds;}});
  const recent=addDays(today,-14);const weekNames=new Set(mealWeekDates().map(ds=>plan[ds]&&plan[ds].name&&plan[ds].name.toLowerCase()).filter(Boolean));
  let pool=Object.values(lib).filter(m=>m&&m.name&&!weekNames.has(m.name.toLowerCase())).map(m=>({name:m.name,ingredients:mealIngredients(m),score:last[m.name.toLowerCase()]||'0000'}));
  pool.sort((a,b)=>a.score.localeCompare(b.score));if(shuffle)pool=pool.map(p=>[Math.random()+(p.score<recent?0:1),p]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]);
  const fz=Object.values(frz).filter(f=>f&&f.name&&(+f.qty||0)>0).map(f=>({name:f.name,ingredients:mealIngredients(f),freezer:f.id}));if(shuffle)fz.sort(()=>Math.random()-.5);
  const out=[];let fUsed=0;days.forEach((ds,idx)=>{let pick=null;if(fz.length&&fUsed<2&&(idx===1||idx===4||!pool.length)){pick=fz.shift();fUsed++;}else if(pool.length)pick=pool.shift();else if(fz.length){pick=fz.shift();}if(pick)out.push({ds,...pick});});
  return out;
}
function openDinnerIdeas(shuffle){
  _dinnerIdeas=dinnerIdeasBuild(shuffle);const ex=document.getElementById('meal-modal');if(ex)ex.remove();
  const libN=Object.keys((state.meals&&state.meals.library)||{}).length;
  document.body.insertAdjacentHTML('beforeend',`<div class="modal-overlay open" id="meal-modal" style="z-index:2000"><div class="modal" style="width:480px"><h3>✨ Dinner ideas</h3>
   ${_dinnerIdeas.length?`<div style="font-size:.84rem;color:var(--text3);margin:-6px 0 12px">For the empty nights this week — saved meals you haven’t had lately, plus up to 2 from the freezer.</div><div class="idea-list">${_dinnerIdeas.map(x=>{const d=new Date(x.ds+'T12:00:00');return`<div class="idea-row"><b>${d.toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric'})}</b><span>${x.freezer?'🧊 ':''}${escHtml(x.name)}</span><small>${x.ingredients.length} items</small></div>`;}).join('')}</div>`:`<div class="brk-empty">${libN?'Every night this week already has a dinner.':'Plan a few dinners first — they’re saved so ideas can come from them.'}</div>`}
   <div class="modal-actions"><button class="btn btn-ghost" onclick="closeMealModal()">Cancel</button>${_dinnerIdeas.length?`<button class="btn btn-ghost" onclick="openDinnerIdeas(true)">🔀 Shuffle</button><button class="btn btn-primary" onclick="applyDinnerIdeas()">Plan these</button>`:''}</div></div></div>`);
  document.getElementById('meal-modal').addEventListener('click',e=>{if(e.target.id==='meal-modal'&&window._downEl===e.target)closeMealModal();});
}
function applyDinnerIdeas(){
  const db=getDb();if(!db||!_dinnerIdeas)return;const up={};const frz=(state.meals&&state.meals.freezer)||{};
  _dinnerIdeas.forEach(x=>{up['meals/plan/'+x.ds]=x.freezer?{name:x.name,ingredients:x.ingredients,freezer:true}:{name:x.name,ingredients:x.ingredients};if(x.freezer&&frz[x.freezer])up['meals/freezer/'+x.freezer+'/qty']=Math.max(0,(+frz[x.freezer].qty||0)-1);});
  db.ref().update(up).then(()=>toast(`🍽 ${_dinnerIdeas.length} dinners planned`,'success'));closeMealModal();
}

// ── Learned groceries: remember when things get bought, predict when they run low ──
function grocGotList(it){const g=it&&it.got?(Array.isArray(it.got)?it.got:Object.values(it.got)):[];if(!g.length&&it&&it.lastGot)return[it.lastGot];return g.filter(Boolean).sort();}
function grocCycleDays(it){const g=grocGotList(it).map(s=>new Date(s).getTime());if(g.length<2)return 0;const gaps=[];for(let i=1;i<g.length;i++){const d=(g[i]-g[i-1])/864e5;if(d>=1)gaps.push(d);}if(!gaps.length)return 0;gaps.sort((a,b)=>a-b);return gaps[Math.floor(gaps.length/2)];}
function grocProbablyLow(){const now=Date.now();return grocItems().filter(it=>{if(it.status)return false;const cyc=grocCycleDays(it);if(!cyc||cyc<2||cyc>120)return false;const g=grocGotList(it);const lastT=new Date(g[g.length-1]).getTime();return(now-lastT)/864e5>=cyc*0.9;}).sort((a,b)=>a.name.localeCompare(b.name));}
function grocPredictHtml(){const lw=grocProbablyLow();if(!lw.length)return'';return`<div class="groc-predict"><div class="gp-h">🔮 Probably running low <span>based on how often you buy them</span></div><div class="gp-chips">${lw.map(i=>`<span class="gp-chip">${escHtml(i.name)} <small>every ~${Math.round(grocCycleDays(i))}d</small><button onclick="grocSetStatus('${i.id}','need')">+ Need</button><button onclick="grocSetStatus('${i.id}','low')">+ Low</button></span>`).join('')}</div></div>`;}
// Next two dinners → Need now, skipping items that still look stocked
function grocLooksStocked(it){
  if(!it||it.status==='need'||it.status==='low')return false;
  const g=grocGotList(it);if(!g.length)return false;
  const last=new Date(g[g.length-1]).getTime();if(isNaN(last))return false;
  const age=(Date.now()-last)/864e5;const cyc=grocCycleDays(it);
  if(cyc>=2&&cyc<=120)return age<cyc*0.85;
  return age<5;
}
function dinnerShopNames(){
  const plan=(state.meals&&state.meals.plan)||{};
  const days=[addDays(todayStr(),1),addDays(todayStr(),2)];
  const names=new Map();
  days.forEach(ds=>mealIngredients(plan[ds]).forEach(n=>{const raw=String(n).trim();if(!raw)return;const k=raw.toLowerCase();if(!names.has(k))names.set(k,raw);}));
  const out=[];
  names.forEach(n=>{const ex=grocFind(n);if(ex&&(ex.status==='need'||ex.status==='low'))return;if(ex&&grocLooksStocked(ex))return;out.push(ex?ex.name:n);});
  return out;
}
function shopNextDinners(manual){
  const list=dinnerShopNames();
  if(!list.length){if(manual)toast('Next two dinners are already covered','info');return;}
  list.forEach(n=>grocUpsert(n,'need'));
  toast(`🛒 ${list.length} added for the next two dinners`,'success');
  grocRefresh();
}
function dinnerShopTick(){if(_offReplay)return;
  if(new Date().getHours()<17)return;
  if(!state.mealsReady||!state.grocReady)return;
  const today=todayStr();
  try{if(localStorage.getItem('familyhub_dinner_shop')===today)return;}catch(_){return;}
  const plan=(state.meals&&state.meals.plan)||{};
  const days=[addDays(today,1),addDays(today,2)];
  if(!days.some(ds=>mealIngredients(plan[ds]).length))return;
  try{localStorage.setItem('familyhub_dinner_shop',today);}catch(_){return;}
  shopNextDinners(false);
}
// Morning Glance: top 3 items the buy-cycle says are due
function glLowHtml(){
  const hh=new Date().getHours();if(hh<5||hh>=14)return'';
  const lw=grocProbablyLow().slice(0,3);if(!lw.length)return'';
  return`<section class="gl-low gl-stay" onclick="event.stopPropagation()"><span class="gl-low-h">🔮 Probably low</span>${lw.map(i=>`<button type="button" class="gl-low-chip" onclick="event.stopPropagation();grocSetStatus('${i.id}','need')">${escHtml(i.name)} <b>+ Need</b></button>`).join('')}</section>`;
}
// After 7pm through 9am: a packing list for the next time you walk out
function leavePlan(){
  const hh=new Date().getHours();if(hh>=9&&hh<19)return null;
  const ds=hh>=19?addDays(todayStr(),1):todayStr();
  const ev=evOnDay(ds);if(!ev.length)return null;
  const w=(state.weather&&state.weather.days&&state.weather.days[ds])||null;
  const people=[];
  ev.forEach(e=>{const m=findMember(e.t.member);const name=m?m.name:(String(e.t.member)==='family'?'Family':'');if(name&&people.indexOf(name)<0)people.push(name);});
  const timed=ev.filter(e=>e.start).sort((a,b)=>String(a.start).localeCompare(String(b.start)));
  let overlap=false;
  for(let i=0;i<timed.length;i++)for(let j=i+1;j<timed.length;j++){const end=timed[i].end||evEnd(timed[i].start,'1h');if(end&&hm(timed[j].start)<hm(end))overlap=true;}
  const outdoor=ev.some(e=>OUTDOOR_RE.test(e.t.title));
  const rain=w&&w.rain!=null&&w.rain>=30;const cold=w&&w.lo!=null&&w.lo<=50;const hot=w&&w.hi!=null&&w.hi>=85;const storm=w&&w.code>=95;
  const items=[];
  if(overlap)items.push({id:'drive',label:'Who drives',sub:people.join(' & ')||'Two places at once'});
  else items.push({id:'who',label:people.length?people.join(', '):"Who's going",sub:ev.length===1?ev[0].t.title:`${ev.length} things`});
  if(outdoor||hot)items.push({id:'water',label:'Water',sub:hot&&w?w.hi+'°':''});
  if(outdoor||rain||cold||storm)items.push({id:'jacket',label:storm?'Storm gear':rain?'Rain jackets':cold?'Jackets':'Layers',sub:rain&&w?w.rain+'% rain':''});
  items.push({id:'snack',label:'Snacks',sub:''});
  return{ds,when:ds===todayStr()?'This morning':'Tomorrow',items};
}
function leaveBag(){try{return JSON.parse(localStorage.getItem('familyhub_leave')||'null')||{};}catch(_){return {};}}
function leaveToggle(id){
  const plan=leavePlan();if(!plan)return;
  const cur=leaveBag();const on=(cur.ds===plan.ds&&cur.on)?Object.assign({},cur.on):{};
  on[id]=!on[id];
  try{localStorage.setItem('familyhub_leave',JSON.stringify({ds:plan.ds,on}));}catch(_){}
  const box=document.getElementById('gl-leave');if(box)box.outerHTML=glLeaveHtml();
}
function glLeaveHtml(){
  const plan=leavePlan();if(!plan)return'';
  const bag=leaveBag();const on=(bag.ds===plan.ds&&bag.on)?bag.on:{};
  const done=plan.items.filter(it=>on[it.id]).length;
  return`<section class="gl-leave gl-stay" id="gl-leave" onclick="event.stopPropagation()"><div class="gl-leave-h"><span>🚪 Before you leave</span><span>${escHtml(plan.when)}${done?` · ${done}/${plan.items.length}`:''}</span></div><div class="gl-leave-row">${plan.items.map(it=>`<button type="button" class="gl-leave-item${on[it.id]?' on':''}" onclick="event.stopPropagation();leaveToggle('${it.id}')"><span>${escHtml(it.label)}</span>${it.sub?`<small>${escHtml(it.sub)}</small>`:''}</button>`).join('')}</div></section>`;
}
function storeOpen(){const el=document.getElementById('store-overlay');return !!(el&&el.classList.contains('open'));}
function storeRows(items){
  const sorted=items.slice().sort((a,b)=>(GROC_CATS.indexOf(a.cat||'Other')-GROC_CATS.indexOf(b.cat||'Other'))||a.name.localeCompare(b.name));
  let html='',cur='';
  sorted.forEach(it=>{const c=it.cat||'Other';if(c!==cur){cur=c;html+=`<div class="store-cat">${escHtml(c)}</div>`;}html+=`<button type="button" class="store-row" onclick="storeGot('${it.id}')"><span class="store-box"></span><span>${escHtml(it.name)}</span></button>`;});
  return html;
}
function renderStoreMode(){
  const el=document.getElementById('store-overlay');if(!el||!el.classList.contains('open'))return;
  const need=grocNeed(),low=grocLow();
  el.innerHTML=`<div class="store-wrap"><div class="store-top"><div><div class="store-title">At the store</div><div class="store-sub">${need.length?need.length+' to grab':'Need now is clear'}${low.length?' · '+low.length+' running low':''}</div></div><button type="button" class="btn btn-ghost" onclick="closeStoreMode()">Done</button></div>${need.length?storeRows(need):'<div class="store-empty">Nothing in Need now.</div>'}${low.length?`<div class="store-split">Running low</div><div class="store-note">Tap one if you are grabbing it too.</div>${storeRows(low)}`:''}</div>`;
}
function openStoreMode(){let el=document.getElementById('store-overlay');if(!el){document.body.insertAdjacentHTML('beforeend','<div id="store-overlay" class="store-overlay"></div>');el=document.getElementById('store-overlay');}el.classList.add('open');renderStoreMode();}
function closeStoreMode(){const el=document.getElementById('store-overlay');if(el)el.classList.remove('open');}
function storeGot(id){grocSetStatus(id,'');}
function kidOpen(){const el=document.getElementById('kid-overlay');return !!(el&&el.classList.contains('open'));}
function kidAutoCandidates(){return state.members.filter(m=>personTodos(m.id).some(t=>taskKind(t)==='school'||taskKind(t)==='chore'));}
function kidAutoTick(){
  if(new Date().getHours()<16)return;
  const today=todayStr();
  try{if(localStorage.getItem('familyhub_kid_auto')===today)return;}catch(_){return;}
  if(!glanceOpen()||glanceBusy())return;
  if(!state.tasks)return;
  const kids=kidAutoCandidates();
  if(!kids.length){if(state.members&&state.members.length){try{localStorage.setItem('familyhub_kid_auto',today);}catch(_){}}return;}
  try{localStorage.setItem('familyhub_kid_auto',today);}catch(_){}
  openKidMode(kids.length===1?kids[0].id:null);
}
(function(){const mc=document.getElementById('main-content');const cs=()=>document.getElementById('cal-switch');if(mc&&window.MutationObserver)new MutationObserver(()=>{const c=cs();if(c)c.hidden=state.mainView!=='calendar';}).observe(mc,{childList:true});})();
