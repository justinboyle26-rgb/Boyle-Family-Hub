// ══════════════════════════════════════
// STREET PARKING — Dad and Taiki, Monday–Saturday
// ══════════════════════════════════════
var wkWho='dad', wkReturn='links';
function wkWhoOf(m){const n=(m&&m.name||'').trim().toLowerCase();if(n==='dad'||n==='daddy')return'dad';if(n==='taiki')return'taiki';return'';}
function wkMember(who){return state.members.find(m=>wkWhoOf(m)===who)||null;}
function dadMember(){return wkMember('dad');}
function wkName(who){const m=wkMember(who||wkWho);return m?m.name:(who==='taiki'?'Taiki':'Dad');}
function wkIsTraining(ds){const d=new Date(String(ds)+'T12:00:00');const day=d.getDay();return day>=1&&day<=6;}
function wkOwner(o){if(o&&(o.who==='dad'||o.who==='taiki'))return o.who;return'dad';}
function wkSpOn(who,ds){const rows=state.sessions.filter(s=>s&&s.type==='sp'&&wkOwner(s)===who&&s.date===ds);rows.sort((a,b)=>String(b.ts||'').localeCompare(String(a.ts||'')));return rows[0]||null;}
function wkTrained(who,ds){return state.sessions.some(s=>s&&wkOwner(s)===who&&s.date===ds);}
function wkMine(){return state.sessions.filter(s=>s&&wkOwner(s)===(wkWho||'dad'));}
function wkWeights(){return state.weights.filter(w=>w&&wkOwner(w)===(wkWho||'dad'));}
function wkOpenOn(ds,memberId){if(!ds||ds!==todayStr()||!wkIsTraining(ds))return[];return state.members.filter(m=>{const w=wkWhoOf(m);if(!w)return false;if(memberId&&String(memberId)!=='family'&&String(m.id)!==String(memberId))return false;return !wkSpOn(w,ds);});}
function wkPending(id){return wkOpenOn(todayStr(),id).length>0;}
function wkGoal(who){const m=state.workoutMeta||{};const g=m.goals&&m.goals[who];if(g)return g;if((who||wkWho)==='dad'&&m.goalLbs)return m.goalLbs;return'';}
function wkScoreLine(s){if(!s)return'';if(s.type==='sp'){const bits=[];if(s.result)bits.push(s.result);if(s.scale)bits.push(s.scale==='rx'?'Rx':'Scaled');if(s.note)bits.push(s.note);return bits.join(' · ')||'Logged';}if(s.type==='amrap')return 'AMRAP · '+(s.jacks||0)+' jacks · '+(s.burpees||0)+' burpees · '+(s.squats||0)+' squats';return (s.miles||0)+' mi · '+(s.mph||0)+' mph';}
function workoutTileHtml(who){const name=wkName(who);return `<div class="link-tile workout-tile" style="--lc:var(--accent)" onclick="openWorkout('${who}')"><div class="link-ico"><span class="link-emoji">🏋️</span></div><div class="link-name">${escHtml(name)}’s Workout</div><div class="link-host">Street Parking</div></div>`;}
function openWorkout(who){const k=who||wkWhoOf(findMember(state.currentMember));if(k)wkWho=k;wkReturn=(state.currentView==='links'||state.mainView==='links')?'links':'myday';if(typeof glanceOpen==='function'&&glanceOpen())hideGlance();if(document.getElementById('kid-overlay')&&document.getElementById('kid-overlay').classList.contains('open'))closeKidMode();state.mainView='workout';state.currentListId=null;if(window.innerWidth<=768)closeSidebarMobile();renderWorkout();}
function openWorkoutBack(){const m=wkMember(wkWho);if(wkReturn==='myday'&&m){const btn=document.querySelector(`[data-member="${m.id}"]`);selectMember(String(m.id),btn);return;}if(!m){setView('links');return;}const btn=document.querySelector(`[data-member="${m.id}"]`);selectMember(String(m.id),btn);state.currentView='links';document.querySelectorAll('.view-tab').forEach(t=>t.classList.toggle('active',(t.textContent||'').indexOf('Links')>=0));renderLinks(String(m.id));}
function wkPinHtml(){if(state.currentView!=='myday'||state.currentMember==='family')return{html:''};const m=findMember(state.currentMember);const who=m?wkWhoOf(m):'';if(!who||!wkIsTraining(todayStr()))return{html:''};const s=wkSpOn(who,todayStr());const done=!!s;const sub=done?wkScoreLine(s):'Tap to log today’s session';const html=`<div class="task-item wk-pin${done?' completed':''}" onclick="openWorkout('${who}')"><button class="task-check${done?' done':''}" style="${done?'':'border-color:'+m.color}" onclick="event.stopPropagation();openWorkout('${who}')"></button><div class="task-body"><div class="task-title">Street Parking</div><div class="task-meta"><span class="task-due today">📅 Today</span><span class="task-tag">🏋️ Mon–Sat</span></div><div style="font-size:.76rem;color:var(--text3);margin-top:4px">${escHtml(sub)}</div></div></div>`;return{html,done};}
const WK_SCHED={0:'rest',1:'bikeCommute',2:'amrap',3:'bikeCommute',4:'amrap',5:'amrap',6:'bikeHome'};
const WK_DAYNAMES=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const AMRAP_PHASES=[{key:'jacks',label:'Jumping Jacks',sec:240,work:true},{key:'rest',label:'Rest',sec:60,work:false},{key:'burpees',label:'Burpees',sec:240,work:true},{key:'rest',label:'Rest',sec:60,work:false},{key:'squats',label:'Air Squats',sec:240,work:true},{key:'rest',label:'Rest',sec:60,work:false}];
function wkSecs(s){return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');}
function mphCalc(mi,min){mi=parseFloat(mi);min=parseFloat(min);if(!mi||!min)return 0;return mi/(min/60);}
function pushWeight(o,action){const db=getDb();if(!db)return;try{if(action==='delete')db.ref('workout/weights/'+o.id).remove();else db.ref('workout/weights/'+o.id).set(o);}catch(e){console.error(e);toast('Save failed','error');}}
function pushSession(o,action){const db=getDb();if(!db)return;try{if(action==='delete')db.ref('workout/sessions/'+o.id).remove();else db.ref('workout/sessions/'+o.id).set(o);}catch(e){console.error(e);toast('Save failed','error');}}
function saveWorkoutMeta(){const db=getDb();if(!db)return;db.ref('workout/meta').set(state.workoutMeta||{}).catch(e=>console.error('meta',e));}
function logWeight(){const v=parseFloat(document.getElementById('wk-weight').value);const d=document.getElementById('wk-weight-date').value||todayStr();if(!v||v<=0){toast('Enter a weight','error');return;}pushWeight({id:genId(),who:wkWho||'dad',date:d,lbs:Math.round(v*10)/10,ts:new Date().toISOString()},'add');toast('Weight logged!','success');}
function delWeight(id){if(!confirm('Delete this weigh-in?'))return;pushWeight({id},'delete');}
function setGoal(){const v=parseFloat(document.getElementById('wk-goal').value);const who=wkWho||'dad';const goals=Object.assign({},(state.workoutMeta&&state.workoutMeta.goals)||{});goals[who]=(v>0?Math.round(v*10)/10:'');const next=Object.assign({},state.workoutMeta,{goals});if(who==='dad')next.goalLbs=goals.dad;state.workoutMeta=next;saveWorkoutMeta();toast('Goal saved','success');}
function delSession(id){if(!confirm('Delete this session?'))return;pushSession({id},'delete');}
var wkModeOverride=null;
function wkSetMode(m){wkModeOverride=m;renderWorkout();}
function renderWorkout(){
  state.mainView='workout';
  document.getElementById('view-tabs').style.display='none';
  document.querySelectorAll('.member-btn,.nav-btn,.list-btn').forEach(b=>b.classList.remove('active'));
  const person=wkMember(wkWho);
  const name=wkName(wkWho);
  document.getElementById('topbar-title').textContent=name+'’s Workout';
  document.getElementById('topbar-color').style.background=person?person.color:'var(--accent)';
  let html=`<div style="display:flex;align-items:center;gap:10px;margin-bottom:16px;flex-wrap:wrap"><button class="btn btn-ghost btn-sm" onclick="openWorkoutBack()">← Back</button><div style="font-family:'Outfit',serif;font-size:1.5rem">🏋️ ${escHtml(name)}’s Workout</div></div>`;
  html+=wkTodayHtml()+wkWeightHtml()+wkWeekHtml()+wkHistoryHtml();
  document.getElementById('main-content').innerHTML=html;
  drawWeightChart();
}
function openStreetParking(){window.open('https://www.streetparking.com/','_blank','noopener');}
function saveStreet(){
  const note=(document.getElementById('sp-note').value||'').trim();
  const result=(document.getElementById('sp-result').value||'').trim();
  const scale=document.getElementById('sp-scale').value==='rx'?'rx':'scaled';
  const date=document.getElementById('sp-date').value||todayStr();
  if(!note&&!result){toast('Add what you did or a result','error');return;}
  const prev=wkSpOn(wkWho,date);
  pushSession({id:prev?prev.id:genId(),type:'sp',who:wkWho||'dad',date,note,result,scale,ts:new Date().toISOString()},'add');
  if(!prev)confettiTask();
  toast(prev?'Workout updated':'Workout logged!','success');
}
function spDelete(){const date=(document.getElementById('sp-date')||{}).value||todayStr();const s=wkSpOn(wkWho,date);if(s)delSession(s.id);}
function spShiftDate(){
  const date=(document.getElementById('sp-date').value)||todayStr();
  const s=wkSpOn(wkWho,date)||{};
  const n=document.getElementById('sp-note');if(n)n.value=s.note||'';
  const r=document.getElementById('sp-result');if(r)r.value=s.result||'';
  const sc=document.getElementById('sp-scale');if(sc)sc.value=s.scale==='rx'?'rx':'scaled';
  const b=document.getElementById('sp-save');if(b)b.textContent=s.id?'Update log':'Save workout';
  const d=document.getElementById('sp-del-wrap');if(d)d.style.display=s.id?'':'none';
}
function wkTodayHtml(){
  const dow=new Date().getDay();
  const training=wkIsTraining(todayStr());
  const s=wkSpOn(wkWho,todayStr())||{};
  const other=wkWho==='dad'?'taiki':'dad';
  const om=wkMember(other);
  const os=om?wkSpOn(other,todayStr()):null;
  const partner=om?`<div class="wk-partner">${escHtml(om.name)} today: ${escHtml(os?wkScoreLine(os):'not logged yet')}</div>`:'';
  const badge=training?(s.id?'Logged':'Street Parking'):'Rest';
  const intro=training?'Write today’s session in your own words. Saving it checks Street Parking off your My Day.':'Sunday is a rest day. You can still log a session if you trained.';
  return `<div class="wk-card"><div class="wk-card-h"><span>Today · ${WK_DAYNAMES[dow]}</span><span class="wk-badge">${badge}</span></div>
    <div style="font-size:.9rem;color:var(--text2);margin-bottom:12px">${intro}</div>
    <button class="btn btn-primary" onclick="openStreetParking()">Open Street Parking</button>
    <div class="wk-form" style="margin-top:14px">
      <div class="wk-field wk-span"><label>What you did</label><textarea id="sp-note" rows="2" placeholder="Today’s session, in your words">${escHtml(s.note||'')}</textarea></div>
      <div class="wk-field"><label>Result</label><input type="text" id="sp-result" value="${escHtml(s.result||'')}" placeholder="Time, rounds, or load"></div>
      <div class="wk-field"><label>How you did it</label><select id="sp-scale"><option value="scaled"${s.scale==='rx'?'':' selected'}>Scaled</option><option value="rx"${s.scale==='rx'?' selected':''}>Rx</option></select></div>
      <div class="wk-field"><label>Date</label><input type="date" id="sp-date" value="${s.date||todayStr()}" onchange="spShiftDate()"></div>
      <div class="wk-field" style="align-self:end"><button class="btn btn-primary" id="sp-save" onclick="saveStreet()">${s.id?'Update log':'Save workout'}</button></div>
      <div class="wk-field" id="sp-del-wrap" style="align-self:end;${s.id?'':'display:none'}"><button class="btn btn-ghost" id="sp-del" onclick="spDelete()">Delete</button></div>
    </div>${partner}</div>`;
}
function bikeFormHtml(route,defMiles){
  return `<div class="wk-form"><div class="wk-field"><label>Route</label><select id="bk-route"><option value="commute"${route==='commute'?' selected':''}>Commute (to work &amp; back)</option><option value="home"${route==='home'?' selected':''}>Around home</option></select></div><div class="wk-field"><label>Miles</label><input type="number" id="bk-miles" step="0.1" value="${defMiles||''}" placeholder="30" oninput="bkUpdateMph()"></div><div class="wk-field"><label>Total time (min)</label><input type="number" id="bk-min" step="0.1" placeholder="95" oninput="bkUpdateMph()"></div><div class="wk-field"><label>Avg MPH</label><input type="text" id="bk-mph" readonly placeholder="auto"></div><div class="wk-field"><label>Date</label><input type="date" id="bk-date" value="${todayStr()}"></div><div class="wk-field" style="align-self:end"><button class="btn btn-primary" onclick="saveBike()">Save Ride</button></div></div>`;
}
function bkUpdateMph(){const el=document.getElementById('bk-mph');if(!el)return;const v=mphCalc(document.getElementById('bk-miles').value,document.getElementById('bk-min').value);el.value=v?v.toFixed(1):'';}
function wkShowBike(){const ex=document.getElementById('wk-extra');if(ex)ex.innerHTML=bikeFormHtml('home','');}
function saveBike(){const miles=parseFloat(document.getElementById('bk-miles').value);const min=parseFloat(document.getElementById('bk-min').value);const route=document.getElementById('bk-route').value;const date=document.getElementById('bk-date').value||todayStr();if(!miles||!min){toast('Enter miles and time','error');return;}const mph=Math.round(mphCalc(miles,min)*10)/10;pushSession({id:genId(),type:'bike',route,date,miles:Math.round(miles*10)/10,minutes:Math.round(min*10)/10,mph,ts:new Date().toISOString()},'add');confettiTask();toast('Ride saved!','success');}
var amrap=null;
function amrapBeep(f,d){try{const a=amrap&&amrap.ac?amrap.ac:new (window.AudioContext||window.webkitAudioContext)();if(amrap)amrap.ac=a;const o=a.createOscillator(),g=a.createGain();o.frequency.value=f||880;o.connect(g);g.connect(a.destination);g.gain.setValueAtTime(.16,a.currentTime);o.start();o.stop(a.currentTime+(d||.18));}catch(e){}}
function amrapStart(){amrap={i:0,left:AMRAP_PHASES[0].sec,running:true,reps:{jacks:0,burpees:0,squats:0},ac:null};amrapRenderPanel();amrapBeep(660,.25);amrap.timer=setInterval(amrapTick,1000);}
function amrapManual(){if(amrap){clearInterval(amrap.timer);amrap=null;}const el=document.getElementById('amrap-panel');if(!el)return;el.innerHTML=`<div class="amrap-box"><div class="wk-form"><div class="wk-field"><label>Jumping Jacks</label><input type="number" id="am-jacks" placeholder="reps"></div><div class="wk-field"><label>Burpees</label><input type="number" id="am-burpees" placeholder="reps"></div><div class="wk-field"><label>Air Squats</label><input type="number" id="am-squats" placeholder="reps"></div><div class="wk-field"><label>Date</label><input type="date" id="am-date" value="${todayStr()}"></div><div class="wk-field" style="align-self:end"><button class="btn btn-primary" onclick="amrapSaveManual()">Save AMRAP</button></div></div></div>`;}
function amrapSaveManual(){const j=+document.getElementById('am-jacks').value||0,b=+document.getElementById('am-burpees').value||0,s=+document.getElementById('am-squats').value||0;const date=document.getElementById('am-date').value||todayStr();if(!j&&!b&&!s){toast('Enter at least one count','error');return;}pushSession({id:genId(),type:'amrap',date,jacks:j,burpees:b,squats:s,ts:new Date().toISOString()},'add');confettiTask();toast('AMRAP logged!','success');document.getElementById('amrap-panel').innerHTML='';}
function amrapTick(){if(!amrap||!amrap.running)return;amrap.left--;if(amrap.left<=0){if(amrap.i>=AMRAP_PHASES.length-1){amrapFinish();return;}amrap.i++;amrap.left=AMRAP_PHASES[amrap.i].sec;amrapBeep(AMRAP_PHASES[amrap.i].work?900:440,.3);}else if(amrap.left<=3){amrapBeep(520,.08);}amrapUpdate();}
function amrapPauseResume(){if(!amrap)return;amrap.running=!amrap.running;amrapUpdate();}
function amrapSkip(){if(!amrap)return;amrap.left=1;}
function amrapStop(){if(!amrap)return;if(!confirm('Stop and discard this AMRAP?'))return;clearInterval(amrap.timer);amrap=null;const el=document.getElementById('amrap-panel');if(el)el.innerHTML='';}
function amrapRenderPanel(){
  let h=`<div class="amrap-box"><div class="amrap-phase" id="amrap-phase"></div><div class="amrap-time" id="amrap-time"></div><div class="amrap-controls"><button class="btn btn-ghost btn-sm" onclick="amrapPauseResume()" id="amrap-pp">⏸ Pause</button><button class="btn btn-ghost btn-sm" onclick="amrapSkip()">⏭ Skip</button><button class="btn btn-ghost btn-sm" onclick="amrapStop()">✕ Stop</button></div><div class="wk-form" style="margin-top:14px;justify-content:center">`;
  h+=`<div class="wk-field" id="amf-jacks"><label>Jumping Jacks</label><input type="number" id="amrep-jacks" value="0" min="0" oninput="if(amrap)amrap.reps.jacks=+this.value||0"></div>`;
  h+=`<div class="wk-field" id="amf-burpees"><label>Burpees</label><input type="number" id="amrep-burpees" value="0" min="0" oninput="if(amrap)amrap.reps.burpees=+this.value||0"></div>`;
  h+=`<div class="wk-field" id="amf-squats"><label>Air Squats</label><input type="number" id="amrep-squats" value="0" min="0" oninput="if(amrap)amrap.reps.squats=+this.value||0"></div>`;
  h+=`</div></div>`;
  const el=document.getElementById('amrap-panel');if(el)el.innerHTML=h;amrapUpdate();
}
function amrapUpdate(){
  if(!amrap)return;const p=AMRAP_PHASES[amrap.i];
  const ph=document.getElementById('amrap-phase'),tm=document.getElementById('amrap-time'),pp=document.getElementById('amrap-pp');
  if(ph)ph.textContent=(p.work?'💪 ':'😮‍💨 ')+p.label+'  ('+(amrap.i+1)+'/'+AMRAP_PHASES.length+')';
  if(tm)tm.textContent=wkSecs(Math.max(0,amrap.left));
  if(pp)pp.textContent=amrap.running?'⏸ Pause':'▶ Resume';
  ['jacks','burpees','squats'].forEach(k=>{const f=document.getElementById('amf-'+k);if(f)f.classList.toggle('amf-active',p.key===k&&p.work);});
}
function amrapFinish(){clearInterval(amrap.timer);const r=amrap.reps;amrap=null;pushSession({id:genId(),type:'amrap',date:todayStr(),jacks:r.jacks||0,burpees:r.burpees||0,squats:r.squats||0,ts:new Date().toISOString()},'add');confettiTask();toast('AMRAP complete! Logged 🎉','success');const el=document.getElementById('amrap-panel');if(el)el.innerHTML=`<div class="amrap-box"><div style="font-size:1.3rem;font-family:'Outfit',serif">Workout complete! 🎉</div><div style="color:var(--text3);font-size:.85rem;margin-top:4px">Saved to your history below (Jacks ${r.jacks||0} · Burpees ${r.burpees||0} · Squats ${r.squats||0}).</div></div>`;}
function wkWeightHtml(){
  const ws=[...wkWeights()].sort((a,b)=>a.date<b.date?-1:1);
  const cur=ws.length?ws[ws.length-1].lbs:null;
  const start=ws.length?ws[0].lbs:null;
  const goal=wkGoal(wkWho);
  const lost=(cur!=null&&start!=null)?Math.round((start-cur)*10)/10:null;
  const stat=(lbl,val,col)=>`<div class="wk-stat"><div class="wk-stat-n" style="${col?'color:'+col:''}">${val}</div><div class="wk-stat-l">${lbl}</div></div>`;
  let stats='';
  if(cur!=null){
    stats=`<div class="wk-stats">`+stat('Current',cur+' lb')+stat('Start',start+' lb')+stat(lost>=0?'Lost':'Gained',Math.abs(lost||0)+' lb',(lost>=0?'var(--accent3)':'var(--accent2)'))+(goal?stat('To goal',(Math.round((cur-goal)*10)/10)+' lb'):'')+`</div>`;
  }
  return `<div class="wk-card"><div class="wk-card-h"><span>⚖️ Weight Tracker</span></div><div class="wk-form"><div class="wk-field"><label>Today's weight (lb)</label><input type="number" id="wk-weight" step="0.1" placeholder="e.g. 198.4"></div><div class="wk-field"><label>Date</label><input type="date" id="wk-weight-date" value="${todayStr()}"></div><div class="wk-field" style="align-self:end"><button class="btn btn-primary" onclick="logWeight()">Log Weight</button></div><div class="wk-field"><label>Goal (lb)</label><input type="number" id="wk-goal" step="0.1" value="${goal}" placeholder="optional"></div><div class="wk-field" style="align-self:end"><button class="btn btn-ghost" onclick="setGoal()">Set Goal</button></div></div>${stats}<div id="weight-chart" class="wk-chart"></div></div>`;
}
function drawWeightChart(){
  const el=document.getElementById('weight-chart');if(!el)return;
  const ws=[...wkWeights()].sort((a,b)=>a.date<b.date?-1:1);
  if(ws.length<2){el.innerHTML='<div style="color:var(--text3);font-size:.85rem;padding:24px;text-align:center">Log at least two weigh-ins to see your trend graph.</div>';return;}
  const W=680,H=240,pad=40;
  const vals=ws.map(w=>w.lbs);
  const goal=wkGoal(wkWho)||null;
  let lo=Math.min.apply(null,vals.concat(goal!=null?[goal]:[]));
  let hi=Math.max.apply(null,vals.concat(goal!=null?[goal]:[]));
  lo=Math.floor(lo-1);hi=Math.ceil(hi+1);const span=(hi-lo)||1;
  const X=i=>pad+(W-2*pad)*(i/(ws.length-1));
  const Y=v=>pad+(H-2*pad)*(1-(v-lo)/span);
  const pts=ws.map((w,i)=>X(i).toFixed(1)+','+Y(w.lbs).toFixed(1)).join(' ');
  const area=pad+','+(H-pad)+' '+pts+' '+(W-pad)+','+(H-pad);
  const dots=ws.map((w,i)=>`<circle cx="${X(i).toFixed(1)}" cy="${Y(w.lbs).toFixed(1)}" r="3.5" fill="var(--accent)"></circle>`).join('');
  let grid='';for(let g=0;g<=3;g++){const v=lo+span*g/3;const y=Y(v).toFixed(1);grid+=`<line x1="${pad}" y1="${y}" x2="${W-pad}" y2="${y}" stroke="var(--border)" stroke-width="1"></line><text x="6" y="${(+y+4)}" fill="var(--text3)" font-size="11">${Math.round(v)}</text>`;}
  let goalLine='';if(goal!=null){const gy=Y(goal).toFixed(1);goalLine=`<line x1="${pad}" y1="${gy}" x2="${W-pad}" y2="${gy}" stroke="var(--accent3)" stroke-width="1.5" stroke-dasharray="5 4"></line><text x="${W-pad}" y="${(+gy-5)}" fill="var(--accent3)" font-size="11" text-anchor="end">Goal ${goal}</text>`;}
  const first=formatDate(ws[0].date),last=formatDate(ws[ws.length-1].date);
  el.innerHTML=`<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto" preserveAspectRatio="xMidYMid meet"><defs><linearGradient id="wkg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--accent)" stop-opacity=".28"></stop><stop offset="1" stop-color="var(--accent)" stop-opacity="0"></stop></linearGradient></defs>${grid}<polygon points="${area}" fill="url(#wkg)"></polygon><polyline points="${pts}" fill="none" stroke="var(--accent)" stroke-width="2.5" stroke-linejoin="round"></polyline>${goalLine}${dots}<text x="${pad}" y="${H-12}" fill="var(--text3)" font-size="11">${first}</text><text x="${W-pad}" y="${H-12}" fill="var(--text3)" font-size="11" text-anchor="end">${last}</text></svg>`;
}
function wkWeekHtml(){
  const who=wkWho||'dad';
  let dots='',logged=0,train=0;
  for(let i=6;i>=0;i--){
    const d=new Date();d.setDate(d.getDate()-i);d.setHours(12,0,0,0);
    const ds=localDateStr(d);
    const rest=!wkIsTraining(ds);
    const did=wkTrained(who,ds);
    if(!rest){train++;if(did)logged++;}
    const cls='wk-dot'+(did?' on':'')+(ds===todayStr()?' today':'');
    const mark=rest?'😴':did?'✓':'·';
    dots+=`<div class="${cls}"><div class="mark">${mark}</div><div class="lbl">${d.toLocaleDateString('en-US',{weekday:'short'})}</div></div>`;
  }
  return `<div class="wk-card"><div class="wk-card-h"><span>Last 7 days</span><span class="wk-badge">${logged} of ${train}</span></div><div class="wk-dots">${dots}</div></div>`;
}
function wkHistoryHtml(){
  const mine=wkMine();
  const ss=mine.slice().sort((a,b)=>((b.date||'')+(b.ts||'')).localeCompare((a.date||'')+(a.ts||''))).slice(0,30);
  if(!ss.length)return `<div class="wk-card"><div class="wk-card-h"><span>📒 History</span></div><div style="color:var(--text3);font-size:.85rem">No sessions logged yet.</div></div>`;
  const rows=ss.map(s=>{
    let detail;
    if(s.type==='sp')detail=`🏋️ ${escHtml(s.note||'Street Parking')}${s.result?' · '+escHtml(s.result):''}${s.scale?' · '+(s.scale==='rx'?'Rx':'Scaled'):''}`;
    else if(s.type==='amrap')detail=`AMRAP · 🤸 ${s.jacks||0} jacks · 🔥 ${s.burpees||0} burpees · 🦵 ${s.squats||0} squats`;
    else detail=`🚴 ${s.route==='commute'?'Commute':'Home'} · ${s.miles} mi · ${s.mph} mph · ${Math.round(s.minutes)}m`;
    return `<div class="wk-row"><div><div style="font-weight:600;font-size:.9rem">${detail}</div><div style="font-size:.72rem;color:var(--text3)">${formatDate(s.date)}</div></div><button class="task-action-btn del" onclick="delSession('${s.id}')"><svg width="12" height="12" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6"/></svg></button></div>`;
  }).join('');
  return `<div class="wk-card"><div class="wk-card-h"><span>📒 History</span><span class="wk-badge">${mine.length} total</span></div>${rows}</div>`;
}
