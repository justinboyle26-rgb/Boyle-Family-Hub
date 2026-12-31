// ══════════════════════════════════════
// GLANCE / IDLE SCREEN
// ══════════════════════════════════════
var glanceCfg={enabled:true,minutes:5,onOpen:true};
try{const g=JSON.parse(localStorage.getItem('familyhub_glance')||'null');if(g)glanceCfg=Object.assign(glanceCfg,g);}catch(_){}
if(!glanceCfg.v5){glanceCfg.enabled=true;glanceCfg.minutes=5;glanceCfg.v5=1;try{localStorage.setItem('familyhub_glance',JSON.stringify(glanceCfg));}catch(_){}}
var _glanceIdleT=null,_glanceClockT=null;
function saveGlanceCfg(){try{localStorage.setItem('familyhub_glance',JSON.stringify(glanceCfg));}catch(_){}}
function glanceOpen(){const g=document.getElementById('glance');return!!(g&&g.classList.contains('open'));}
// Events (like Google Calendar: no checkbox, never late) vs To-dos (school, chores, errands)
const SCHOOL_RE=/\b(language arts?|l\.a\.?|bible|history|reading|read book|math|maths|geography|multiplication|handwriting|handeriting|hand writing|teaching textbook|textbook|grammar|spelling|phonics|science|duo ?lingo|uku|u\.k\.?|ukulele|homework|worksheet|homescho\w*|home school|tuition|efa|curriculum|school ?work|test scores?|lesson)\b/i;
const CHORE_RE=/\b(chores?|shower|bath|getting ready|get ready|laundry|fold|trash|garbage|recycl\w*|vacuum\w*|sweep|mop|dust\w*|dish(es|washer)?|feed (the )?(pets?|dogs?|cats?|fish|chickens)|clean\w*|tidy|make (the |your )?beds?|brush teeth|yard ?work|mow\w*|rake|water (the )?plants|meal prep|unload|empty|wipe)\b/i;
const ERRAND_RE=/\b(pay|order|cancel|buy|purchase|call|email|text|drop ?off|return|renew|subscription|schedule|sign ?up|register|fix|repair|finish|update|make|get new|check for|grocery|groceries|errand|pack|print|mail|ship|bike service|oil change|tune ?up|install|research|send|submit|pick ?up)\b/i;
const EVENT_RE=/\b(soccer|practi[cs]e|prsctice|ballet|recital|game|match|tournament|race|regionals?|nica|mtb|ride|class|devo|potluck|meeting|birthday|party|dinner|lunch|breakfast|brunch|bbq|church|worship|appointment|appt|dentist|doctor|vet|orthodont\w*|check-?up|concert|movie|play ?date|trip|camp|festival|fair|patch|parade|wedding|funeral|office day|date night|night out|youth group|small group|reunion|visit|game night)\b/i;
const KINDS={event:'📅 Event',school:'📚 School',chore:'🧹 Chore',todo:'✅ To-do'};
function taskKind(t){
  if(!t)return'todo';
  if(t.kind==='event'||t.kind==='school'||t.kind==='chore'||t.kind==='todo')return t.kind;
  const s=String(t.title||'');
  if(SCHOOL_RE.test(s))return'school';
  if(CHORE_RE.test(s))return'chore';
  if(ERRAND_RE.test(s))return'todo';
  if(EVENT_RE.test(s))return'event';
  return t.dueTime?'event':'todo';
}
function isEvent(t){return taskKind(t)==='event';}
function normCalKind(k){return k==='activity'||k==='events'?'events':k==='school'||k==='todos'?'todos':k==='all'?'all':'events';}
function calShow(t){const k=normCalKind(state.calKind);return k==='all'||(k==='events')===isEvent(t);}
const DUR_MIN={'5m':5,'10m':10,'15m':15,'30m':30,'45m':45,'1h':60,'90m':90,'2h':120,'3h':180,'4h':240,'6h':360};
function evEnd(time,dur){const m=DUR_MIN[dur];if(!time||!m)return'';const[h,mi]=time.split(':').map(Number);const e=h*60+mi+m;return`${pad(Math.floor(e/60)%24)}:${pad(e%60)}`;}
function evSpan(t){if(!t||!t.endDate||!t.dueDate||t.endDate<=t.dueDate)return 0;return Math.min(90,Math.round((new Date(t.endDate+'T12:00:00')-new Date(t.dueDate+'T12:00:00'))/864e5));}
function addDays(ds,n){const d=new Date(ds+'T12:00:00');d.setDate(d.getDate()+n);return nlDateStr(d);}
// Start date of the occurrence of event t that covers day ds (handles multi-day + repeating), else null
function evStartFor(t,ds){if(!t||!t.dueDate)return null;const sp=evSpan(t);for(let k=0;k<=sp;k++){const b=k?addDays(ds,-k):ds;if(b===t.dueDate||(t.recurrence&&!t.completed&&occursOnDate(t,b)))return b;}return null;}
function evEndTime(t){return t.endTime||evEnd(t.dueTime,t.duration);}
function evAllDay(t){return !!t.allDay||!t.dueTime;}
function evShortDate(ds){const d=new Date(ds+'T12:00:00');return d.toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric'});}
// Human label for an event on a given day, e.g. "5:30 PM – 6:30 PM", "Fri 9:00 AM → Sun 2:00 PM", "Day 2 of 3"
function evLabel(t,ds){
  const st=evStartFor(t,ds)||t.dueDate;const sp=evSpan(t);const en=sp?addDays(st,sp):st;const et=evEndTime(t);const all=evAllDay(t);
  if(!sp)return all?'All day':formatTime(t.dueTime)+(et?' – '+formatTime(et):'');
  const n=sp+1,i=Math.round((new Date(ds+'T12:00:00')-new Date(st+'T12:00:00'))/864e5)+1;
  if(all)return`All day · day ${i} of ${n} (ends ${evShortDate(en)})`;
  if(ds===st)return`${formatTime(t.dueTime)} → ${evShortDate(en)}${et?' '+formatTime(et):''}`;
  if(ds===en)return`Until ${et?formatTime(et):'end of day'} · day ${i} of ${n}`;
  return`All day · day ${i} of ${n}`;
}
// For "is it still happening?" checks: start time on the first day, end time on the last day
function evTimesOn(t,ds){const st=evStartFor(t,ds)||t.dueDate;const sp=evSpan(t);const en=sp?addDays(st,sp):st;const all=evAllDay(t);
  return{time:(!all&&ds===st)?t.dueTime:'',until:all?'':(ds===en?(evEndTime(t)||''):'23:59'),start:st};}
function evRange(time,dur){if(!time)return'All day';const e=evEnd(time,dur);return formatTime(time)+(e?' – '+formatTime(e):'');}
document.addEventListener('input',e=>{const id=e.target&&e.target.id;if(id==='t-title'||id==='t-time'||id==='t-due')taskKindHint();});
function kindIcon(t){const k=taskKind(t);return k==='school'?'📚':k==='chore'?'🧹':k==='todo'?'☐':'';}
function taskKindHint(){
  const sel=document.getElementById('t-kind');const h=document.getElementById('t-kind-hint');if(!sel||!h)return;
  const ti=document.getElementById('t-title'),tm=document.getElementById('t-time');
  const k=sel.value||taskKind({title:ti?ti.value:'',dueTime:tm?tm.value:''});
  h.textContent=(sel.value?'':'Auto: ')+KINDS[k]+(k==='event'?' — shows on the calendar, no checkbox, never late':' — has a checkbox and shows as late if missed');
  const isEv=k==='event',$=id=>document.getElementById(id);
  $('t-end-row').style.display=isEv?'':'none';$('t-allday-wrap').style.display=isEv?'':'none';$('t-dur-row').style.display=isEv?'none':'';
  $('t-due-lbl').textContent=isEv?'Start Date':'Due Date';$('task-modal-title').textContent=(state.editingTaskId?'Edit ':'Add ')+(isEv?'Event':'Task');$('t-time-lbl').textContent=isEv?'Start Time':'Due Time';
  if(isEv){const sd=$('t-due').value,stt=$('t-time').value;if(sd&&(!$('t-end-date').value||$('t-end-date').value<sd))$('t-end-date').value=sd;if(stt&&!$('t-end-time').value)$('t-end-time').value=evEnd(stt,$('t-duration').value||'1h');}
  evAllDayToggle();
}
function evAllDayToggle(){const a=document.getElementById('t-allday').checked&&document.getElementById('t-allday-wrap').style.display!=='none';['t-time','t-end-time'].forEach(id=>{const el=document.getElementById(id);el.disabled=a;el.style.opacity=a?.45:1;});}
function calWhoPicker(m2){
  const opts=[`<option value="family"${m2?'':' selected'}>👥 Everyone</option>`].concat(state.members.map(m=>`<option value="${m.id}"${m2&&String(m2.id)===String(m.id)?' selected':''}>${escHtml(m.name)}</option>`)).join('');
  return`<label class="cal-who${m2?' on':''}"${m2?` style="--who:${m2.color}"`:''}><span class="sr">Whose calendar</span><select onchange="setCalPerson(this.value)" aria-label="Whose calendar">${opts}</select></label>`;
}
function setCalPerson(id){
  state.currentMember=id||'family';
  document.querySelectorAll('.member-btn').forEach(b=>b.classList.toggle('active',b.dataset.member===String(state.currentMember)));
  renderCalendar();
}
function calNavId(k){return 'nav-calendar';}
function openCalendar(kind){state.calKind=normCalKind(kind);setView('calendar');document.querySelectorAll('.nav-btn').forEach(b=>b.classList.remove('active'));const nb=document.getElementById(calNavId(state.calKind));if(nb)nb.classList.add('active');if(window.innerWidth<=768)closeSidebarMobile();}
function setCalKind(k){k=normCalKind(k);state.calKind=k;document.querySelectorAll('.nav-btn').forEach(b=>b.classList.remove('active'));const nb=document.getElementById(calNavId(k));if(nb)nb.classList.add('active');renderCalendar();}
function glSchoolLine(ds,i){
  const it=glanceItemsFor(ds,'todo');if(!it.length)return'';
  const by={};it.forEach(x=>{const m=findMember(x.member);const n=m?m.name:'Family';by[n]=(by[n]||0)+1;});
  return`<div class="gl-school" onclick="event.stopPropagation();hideGlance();state.calSelectedDate='${ds}';openCalendar('todos')" title="Open the To-do calendar">✅ <b>To-dos</b> ${Object.entries(by).map(([n,c])=>`${escHtml(n)} ${c}`).join(' · ')}</div>`;
}
function glanceItemsFor(ds,kind){
  const ok=t=>!kind||(kind==='event'||kind==='activity'?isEvent(t):kind==='todo'?!isEvent(t):taskKind(t)===kind);
  const live=t=>!t.completed||isEvent(t);
  const mk=(t,rec)=>{if(isEvent(t)){const x=evTimesOn(t,ds);return{id:t.id,time:x.time,until:x.until,label:evLabel(t,ds),title:t.title,member:t.member,recur:rec,multi:evSpan(t)>0};}return{id:t.id,time:t.dueTime||'',dur:t.duration||'',title:t.title,member:t.member,recur:rec};};
  const tasks=state.tasks.filter(t=>String(t.member)!=='groceries'&&ok(t)&&(isEvent(t)?evStartFor(t,ds)===t.dueDate:(t.dueDate===ds&&!t.completed))).map(t=>mk(t,false));
  const recur=state.tasks.filter(t=>t.recurrence&&t.dueDate&&!t.completed&&ok(t)&&(isEvent(t)?(()=>{const s=evStartFor(t,ds);return!!s&&s!==t.dueDate;})():occursOnDate(t,ds))).map(t=>mk(t,true));
  const gcal=(kind&&kind!=='event'&&kind!=='activity')?[]:calEventsOn(ds).map(e=>({time:e.time||'',until:e.allDay?'':(e.end||(e.days>1||e.time?'23:59':'')),label:e.days!=null?gcalLabel(e):'',title:e.title,gcal:true,church:e.church,member:e.member,cal:e.cal}));
  const items=gcal.concat(tasks,recur);
  if((!kind||kind==='todo')&&ds===todayStr())wkOpenOn(ds).forEach(m=>items.push({id:'wk-'+wkWhoOf(m),time:'',title:'Street Parking',member:m.id,recur:false,workout:true}));
  return items.sort((a,b)=>(a.time||'99').localeCompare(b.time||'99'));
}
function glanceRowHtml(it){
  const m=findMember(it.member);
  const c=it.gcal?gcalC(it):(m?m.color:'#4C8C9E');
  const who=it.gcal?gcalWho(it):(m?m.name:'Family');
  return`<div class="gl-row"><span class="t">${it.time?formatTime(it.time):'Any time'}</span><span class="bar" style="background:${c}"></span><span class="ttl">${it.recur?'↻ ':''}${escHtml(it.title)}</span><span class="who" style="color:${c}">${escHtml(who)}</span></div>`;
}
function glanceListHtml(items,empty){
  if(!items.length)return`<div class="gl-empty">${empty}</div>`;
  const max=6;return items.slice(0,max).map(glanceRowHtml).join('')+(items.length>max?`<div class="gl-more">+${items.length-max} more</div>`:'');
}
// ── Glance: 5-day view, weather, up-next countdown, dinners, family overview ──
const GL_BOOT_TS=Date.now();
const WX_CODES=[[0,'☀️','Clear'],[1,'🌤️','Mostly clear'],[2,'⛅','Partly cloudy'],[3,'☁️','Cloudy'],[48,'🌫️','Fog'],[57,'🌦️','Drizzle'],[67,'🌧️','Rain'],[77,'🌨️','Snow'],[82,'🌦️','Showers'],[86,'🌨️','Snow showers'],[99,'⛈️','Thunderstorms']];
function wxInfo(code){for(const[c,i,l]of WX_CODES)if(code<=c)return{icon:i,label:l};return{icon:'🌡️',label:''};}
var _wxT=null;
async function fetchWeather(){
  const L=state.weatherLoc;if(!L||L.lat==null){state.weather=null;return;}
  try{
    const u=`https://api.open-meteo.com/v1/forecast?latitude=${L.lat}&longitude=${L.lon}&current=temperature_2m,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,wind_speed_10m_max,sunrise,sunset,uv_index_max&temperature_unit=fahrenheit&wind_speed_unit=mph&timezone=auto&forecast_days=14`;
    const r=await fetch(u);if(!r.ok)throw new Error('HTTP '+r.status);const d=await r.json();
    const days={};(d.daily&&d.daily.time||[]).forEach((t,i)=>{days[t]={code:d.daily.weather_code[i],hi:Math.round(d.daily.temperature_2m_max[i]),lo:Math.round(d.daily.temperature_2m_min[i]),rain:d.daily.precipitation_probability_max?d.daily.precipitation_probability_max[i]:null,wind:d.daily.wind_speed_10m_max?Math.round(d.daily.wind_speed_10m_max[i]):null,sunrise:d.daily.sunrise?d.daily.sunrise[i]:null,sunset:d.daily.sunset?d.daily.sunset[i]:null,uv:d.daily.uv_index_max?Math.round(d.daily.uv_index_max[i]):null};});
    state.weather={now:d.current?{temp:Math.round(d.current.temperature_2m),code:d.current.weather_code}:null,days,at:Date.now()};try{localStorage.setItem('familyhub_off_weather',JSON.stringify(state.weather));}catch(_){}
    if(glanceOpen())renderGlance();
    if(state.mainView==='calendar')renderCalendar();
    state.weatherErr=false;
  }catch(e){console.error('weather',e);state.weatherErr=true;clearTimeout(window._wxRetry);window._wxRetry=setTimeout(fetchWeather,5*60000);if(glanceOpen())renderGlance();}
}
function weatherTick(){clearInterval(_wxT);if(state.weatherLoc&&state.weatherLoc.lat!=null){if(!state.weather){try{const w=JSON.parse(localStorage.getItem('familyhub_off_weather')||'null');if(w&&Date.now()-w.at<36e5*48)state.weather=w;}catch(_){}}fetchWeather();_wxT=setInterval(fetchWeather,30*60000);}else state.weather=null;}
async function saveWeatherLoc(){
  const q=(document.getElementById('s-wx-city')||{}).value||'';if(!q.trim()){toast('Type a city or ZIP code','error');return;}
  try{
    const parts=q.split(',').map(s=>s.trim()).filter(Boolean);const ST={al:'alabama',ak:'alaska',az:'arizona',ar:'arkansas',ca:'california',co:'colorado',ct:'connecticut',de:'delaware',fl:'florida',ga:'georgia',hi:'hawaii',id:'idaho',il:'illinois',in:'indiana',ia:'iowa',ks:'kansas',ky:'kentucky',la:'louisiana',me:'maine',md:'maryland',ma:'massachusetts',mi:'michigan',mn:'minnesota',ms:'mississippi',mo:'missouri',mt:'montana',ne:'nebraska',nv:'nevada',nh:'new hampshire',nj:'new jersey',nm:'new mexico',ny:'new york',nc:'north carolina',nd:'north dakota',oh:'ohio',ok:'oklahoma',or:'oregon',pa:'pennsylvania',ri:'rhode island',sc:'south carolina',sd:'south dakota',tn:'tennessee',tx:'texas',ut:'utah',vt:'vermont',va:'virginia',wa:'washington',wv:'west virginia',wi:'wisconsin',wy:'wyoming'};
    const want=parts[1]?(ST[parts[1].toLowerCase()]||parts[1].toLowerCase()):null;
    const r=await fetch('https://geocoding-api.open-meteo.com/v1/search?count=10&language=en&format=json&name='+encodeURIComponent(parts[0]||q.trim()));const d=await r.json();
    const res=d.results||[];const g=(want&&res.find(x=>String(x.admin1||'').toLowerCase()===want))||res.find(x=>x.country_code==='US')||res[0];if(!g){toast('Couldn’t find that place — try "City, State" or just the city','error');return;}
    state.weatherLoc={name:[g.name,g.admin1].filter(Boolean).join(', '),lat:g.latitude,lon:g.longitude};
    saveConfigToFirebase();weatherTick();renderSettings();toast('Weather set to '+escHtml(state.weatherLoc.name),'success');
  }catch(e){console.error(e);toast('Couldn’t look up that place','error');}
}
function clearWeatherLoc(){state.weatherLoc=null;state.weather=null;saveConfigToFirebase();weatherTick();renderSettings();}
function wxTime(iso){if(!iso)return'';const t=String(iso).split('T')[1]||'';return t?formatTime(t.slice(0,5)):'';}
// A plain-English daily weather report plus a practical heads-up
function wxReport(ds){
  const w=state.weather&&state.weather.days&&state.weather.days[ds];if(!w)return null;
  const i=wxInfo(w.code);const bits=[`${i.label}`,`high ${w.hi}°, low ${w.lo}°`];
  if(w.rain!=null)bits.push(`${w.rain}% chance of rain`);
  if(w.wind!=null&&w.wind>=12)bits.push(`wind up to ${w.wind} mph`);
  const sun=(w.sunrise&&w.sunset)?`Sunrise ${wxTime(w.sunrise)} · Sunset ${wxTime(w.sunset)}`:'';
  const tips=[];
  if(w.code>=95)tips.push('⛈️ Storms possible — plan indoor backups');
  else if(w.rain!=null&&w.rain>=50)tips.push('☔ Bring an umbrella');
  else if(w.rain!=null&&w.rain>=30)tips.push('🌂 Maybe pack an umbrella');
  if(w.code>=71&&w.code<=77||w.code===85||w.code===86)tips.push('❄️ Snow — allow extra drive time');
  if(w.lo<=32)tips.push('🥶 Freezing — bundle up');else if(w.lo<=45)tips.push('🧥 Jacket weather');
  if(w.hi>=95)tips.push('🥵 Very hot — water and shade');else if(w.hi>=88&&(w.uv||0)>=7)tips.push('🧴 Sunscreen day');
  if(w.wind!=null&&w.wind>=25)tips.push('💨 Very windy');
  return{icon:i.icon,line:bits.join(' · '),sun,tips,w};
}
function glDur(min){if(min<1)return'now';if(min<60)return`in ${min} min`;const h=Math.floor(min/60),m=min%60;return`in ${h}h${m?` ${m}m`:''}`;}
function glItemHtml(it){
  const m=findMember(it.member);const c=it.gcal?gcalC(it):(m?m.color:'#4C8C9E');
  const who=it.gcal?gcalWho(it):(m?m.name:'Family');
  return`<div class="gl-it"><span class="bar" style="background:${c}"></span><div class="tx"><div class="ttl">${it.recur?'↻ ':''}${escHtml(it.title)}</div><div class="sub">${it.label?it.label+' · ':(it.time?formatTime(it.time)+' · ':'')}<span style="color:${c}">${escHtml(who)}</span></div></div></div>`;
}
function glanceTellDraft(){const inp=document.getElementById('gl-tell');if(inp)window._glTellDraft=inp.value;return window._glTellDraft||'';}
function glanceTellFocused(){const a=document.activeElement;return!!(a&&(a.id==='gl-tell'||a.id==='fridge-extra'));}
function renderGlance(){
  const el=document.getElementById('glance');if(!el)return;
  if(glanceTellFocused()||document.getElementById('fridge-modal')){
    const t=document.getElementById('gl-time');
    if(t){const now=new Date();const hh=now.getHours(),mm=now.getMinutes();t.innerHTML=`${hh%12||12}:${pad(mm)}<span class="gl-ampm">${hh<12?'AM':'PM'}</span>`;}
    return;
  }
  window._glTellDraft=glanceTellDraft();
  // Kiosk nicety: reload once in the 3 AM hour so the wall screen picks up site updates
  if(new Date().getHours()===3&&Date.now()-GL_BOOT_TS>6*3600000&&!askOpen()){location.reload();return;}
  const now=new Date();const today=todayStr();const hh=now.getHours(),mm=now.getMinutes();const nowHM=`${pad(hh)}:${pad(mm)}`;
  const plan=(state.meals&&state.meals.plan)||{};const wx=state.weather;
  const todays=glanceItemsFor(today,'event');
  const nextIt=todays.find(it=>it.time&&it.time>=nowHM);
  let chips='';
  if(nextIt){const[h,m]=nextIt.time.split(':').map(Number);const mins=h*60+m-(hh*60+mm);chips+=`<span class="gl-chip gl-next"><span class="d" style="background:var(--accent)"></span>Next: <b>${escHtml(nextIt.title)}</b>&nbsp;${formatTime(nextIt.time)} · ${glDur(mins)}</span>`;}
  const overdue=state.tasks.filter(t=>!t.completed&&!isEvent(t)&&t.dueDate&&t.dueDate<today&&String(t.member)!=='groceries').length;
  if(overdue)chips+=`<span class="gl-chip" style="color:var(--accent2)"><span class="d" style="background:var(--accent2)"></span>${overdue} overdue task${overdue!==1?'s':''}</span>`;
  const need=grocNeed(),low=grocLow();
  if(need.length||low.length)chips+=`<button type="button" class="gl-chip gl-stay" style="color:var(--accent4)" onclick="event.stopPropagation();openStoreMode()"><span class="d" style="background:var(--accent4)"></span>🛒 ${need.length?need.slice(0,4).map(i=>escHtml(i.name)).join(', ')+(need.length>4?` +${need.length-4}`:''):'Nothing needed'}${low.length?` · ${low.length} low`:''}</button>`;
  const shop=dinnerShopNames();
  if(shop.length){const label=shop.slice(0,3).map(escHtml).join(', ')+(shop.length>3?` +${shop.length-3}`:'');chips+=`<button type="button" class="gl-chip gl-stay gl-shop" onclick="event.stopPropagation();shopNextDinners(true)">🍽 ${label}</button>`;}
  let wxNow=(state.weatherLoc&&!(wx&&wx.now))?`<div class="gl-wx gl-wx-wait"><span class="gl-wx-ico">🌤️</span><div><div class="gl-wx-sub">${state.weatherErr?'Weather unavailable — retrying':'Loading weather…'}</div><div class="gl-wx-loc">${escHtml(state.weatherLoc.name||'')}</div></div></div>`:'';
  if(wx&&wx.now){const i=wxInfo(wx.now.code);const td=wx.days[today];wxNow=`<div class="gl-wx"><span class="gl-wx-ico">${i.icon}</span><div><div class="gl-wx-temp">${wx.now.temp}°</div><div class="gl-wx-sub">${i.label}${td?` · H ${td.hi}° L ${td.lo}°`:''}${td&&td.rain!=null&&td.rain>=20?` · ${td.rain}% rain`:''}</div><div class="gl-wx-loc">${escHtml(state.weatherLoc.name||'')}</div></div></div>`;}
  // Today (big) + next 4 days (compact, one row)
  let days='',meals='';
  for(let i=0;i<5;i++){
    const d=new Date();d.setDate(d.getDate()+i);const ds=nlDateStr(d);
    let items=glanceItemsFor(ds,'event');if(i===0)items=items.filter(it=>!it.time||it.time>=nowHM||(it.until&&it.until>=nowHM));
    const name=i===0?'Today':i===1?'Tomorrow':d.toLocaleDateString('en-US',{weekday:'long'});
    const short=i===0?'Today':i===1?'Tmrw':d.toLocaleDateString('en-US',{weekday:'short'});
    const w=wx&&wx.days&&wx.days[ds];const dm=plan[ds];
    days+=`<section class="gl-day${i===0?' today':' gl-small'}"><div class="gl-day-h"><div><div class="gl-day-name">${name}</div><div class="gl-day-date">${d.toLocaleDateString('en-US',{weekday:i<2?'short':undefined,month:'short',day:'numeric'})}</div></div>${w?`<div class="gl-day-wx" title="${wxInfo(w.code).label}">${wxInfo(w.code).icon}<span>${w.hi}°<i>/${w.lo}°</i>${i>0&&w.rain!=null&&w.rain>=30?`<b class="gl-rain">💧${w.rain}%</b>`:''}</span></div>`:''}</div>${(()=>{if(i!==0)return'';const rp=wxReport(ds);if(!rp)return'';return`<div class="gl-report"><span class="gl-report-line">${escHtml(rp.line)}</span>${rp.tips.length?`<span class="gl-report-tip">${rp.tips.map(escHtml).join(' · ')}</span>`:''}${rp.sun?`<span class="gl-report-sun">${escHtml(rp.sun)}</span>`:''}</div>`;})()}${glSchoolLine(ds,i)}<div class="gl-day-items">${items.length?items.map(glItemHtml).join(''):`<div class="gl-empty">${i===0?'No activities left today.':'No events'}</div>`}</div><div class="gl-more" hidden></div></section>`;
    meals+=`<div class="gl-meal${i===0?' today':''}${dm&&dm.name?'':' none'}"><span class="gl-meal-d">${short}</span><span class="gl-meal-n">${dm&&dm.name?(dm.freezer?'🧊 ':'')+escHtml(dm.name):'—'}</span></div>`;
  }
  // Family overview (people only; Groceries has its own list now)
  let fam=state.members.map(m=>{const s=ovMemberStats(m.id);return`<div class="gl-fcard" role="button" tabindex="0" onclick="event.stopPropagation();hideGlance();selectMemberFromCard('${m.id}')"><div class="gl-fav">${ovRingSvg(s.pct,m.color,44)}<span class="gl-av" style="background:${hexA(m.color,'22')};color:${m.color}">${memberAvatarHtml(m,32)}</span></div><div class="gl-fwho"><div class="gl-fname">${escHtml(m.name)}</div><div class="gl-fsub">${s.leftToday} left today${s.late?` · <b style="color:var(--accent2)">${s.late} late</b>`:''}</div></div></div>`;}).join('');
  fam+=`<div class="gl-fcard" role="button" tabindex="0" onclick="event.stopPropagation();hideGlance();navTo('groceries')"><div class="gl-fav"><span class="gl-av" style="inset:0;background:rgba(184,110,0,.14);color:var(--accent4)">🛒</span></div><div class="gl-fwho"><div class="gl-fname">Groceries</div><div class="gl-fsub">${need.length} needed · ${low.length} low</div></div></div>`;
  const _sl=el.querySelector('.gl-saint-life'),_slTop=_sl?_sl.scrollTop:0;
  el.innerHTML=`<div class="gl-top"><div class="gl-clock"><div class="gl-time" id="gl-time">${hh%12||12}:${pad(mm)}<span class="gl-ampm">${hh<12?'AM':'PM'}</span></div><div class="gl-date">${now.toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric'})}</div></div>${wxNow}</div>
  <div class="gl-tell-bar gl-stay" onclick="event.stopPropagation()">
    <div class="gl-tell">
      <input type="text" id="gl-tell" placeholder="Tell or ask the hub… milk, eggs · What’s on Friday?" autocomplete="off" oninput="renderTellPreview()" onkeydown="if(event.key==='Enter')tellTheHub()">
      <button type="button" class="btn btn-primary btn-sm" onclick="tellTheHub()">Add</button>
      <button type="button" class="btn btn-ghost btn-sm" onclick="glanceAsk()">💬 Ask</button>
      <button type="button" class="btn btn-ghost btn-sm" title="Photo of the fridge" onclick="openFridgePhoto()">📷 Fridge</button>
    </div>
    <div class="gl-tell-preview" id="gl-tell-preview"></div>
  </div>
  ${chips?`<div class="gl-chips">${chips}</div>`:''}
  ${glLowHtml()}
  ${glLeaveHtml()}
  ${briefHtml('glance')}
  <div class="gl-days">${days}</div>
  <section class="gl-meals" onclick="event.stopPropagation();hideGlance();navTo('meals')" title="Open the meal plan"><div class="gl-meals-h">🍽 Dinners</div><div class="gl-meals-row">${meals}</div></section>
  ${glSaintHtml()}
  <section class="gl-fam"><div class="gl-fam-h"><span class="gl-label">Family overview</span><button type="button" class="gl-kid-btn" onclick="event.stopPropagation();openKidMode()">⭐ Kid check-off</button><button type="button" class="gl-fs-btn" onclick="event.stopPropagation();toggleFullscreen()" aria-label="${isFullscreen()?'Exit full screen':'Full screen'}">${isFullscreen()?'⤡ Exit full screen':'⤢ Full screen'}</button><span class="gl-hint">Tell the hub · tap a person for their tasks · tap empty space for the rest of the Hub</span></div><div class="gl-fgrid">${fam}</div></section>`;
  if(_slTop){const sl=el.querySelector('.gl-saint-life');if(sl)sl.scrollTop=_slTop;}
  el.classList.toggle('gl-night',(hh*60+mm>=21*60+30)||hh<6);
  const tell=document.getElementById('gl-tell');if(tell&&window._glTellDraft){tell.value=window._glTellDraft;renderTellPreview();}
  glanceFit();
  if(document.fonts&&document.fonts.status!=='loaded'&&!window._glFontWait){window._glFontWait=true;document.fonts.ready.then(()=>{if(glanceOpen())renderGlance();});}
  kidAutoTick();
}
// Trim each day's list to what fits on screen and show "+N more"
function glanceFit(){
  document.querySelectorAll('#glance .gl-day').forEach(day=>{
    const box=day.querySelector('.gl-day-items');const more=day.querySelector('.gl-more');if(!box||!more)return;
    let hidden=0;const rows=[...box.querySelectorAll('.gl-it')];
    if(box.scrollHeight>box.clientHeight+1){more.hidden=false;more.textContent='+0 more';}
    while(rows.length>0&&box.scrollHeight>box.clientHeight+1){rows.pop().remove();hidden++;}
    if(!hidden)more.hidden=true;
    if(hidden){more.hidden=false;more.textContent=`+${hidden} more`;}
  });
}
var _glFitT=null;
window.addEventListener('resize',()=>{clearTimeout(_glFitT);_glFitT=setTimeout(()=>{if(glanceOpen())renderGlance();},200);});
function showGlance(){const el=document.getElementById('glance');if(!el)return;fetchSaint();clearTimeout(_glanceIdleT);renderGlance();el.classList.add('open');el.setAttribute('aria-hidden','false');clearInterval(_glanceClockT);_glanceClockT=setInterval(renderGlance,20000);if(typeof vkbHide==='function')vkbHide();if(window.innerWidth<=768)closeSidebarMobile();document.body.classList.remove('rail-open');document.querySelectorAll('.nav-btn').forEach(b=>b.classList.remove('active'));const nb=document.getElementById('nav-glance');if(nb)nb.classList.add('active');kidAutoTick();}
function hideGlance(){const el=document.getElementById('glance');if(!el)return;el.classList.remove('open');el.setAttribute('aria-hidden','true');clearInterval(_glanceClockT);glanceResetIdle();document.querySelectorAll('.nav-btn').forEach(b=>b.classList.remove('active'));const nb=document.getElementById('nav-'+(state.mainView||'overview'));if(nb)nb.classList.add('active');}
function glanceBusy(){
  if(document.querySelector('.modal-overlay.open'))return true;
  if(document.getElementById('meal-modal')||document.getElementById('mass-update-modal')||document.getElementById('fridge-modal'))return true;
  if(typeof amrap!=='undefined'&&amrap)return true;
  if(glanceTellFocused())return true;
  if(storeOpen()||kidOpen())return true;
  return document.getElementById('app').style.display==='none';
}
function glanceIdleFire(){if(!glanceCfg.enabled||glanceOpen())return;if(glanceBusy()){glanceResetIdle();return;}try{const a=document.activeElement;if(a&&a.blur)a.blur();}catch(_){}if(window.innerWidth<=768)closeSidebarMobile();showGlance();}
function glanceResetIdle(){clearTimeout(_glanceIdleT);if(!glanceCfg.enabled||glanceOpen())return;_glanceIdleT=setTimeout(glanceIdleFire,Math.max(1,+glanceCfg.minutes||5)*60000);}
function glanceInit(){
  const el=document.getElementById('glance');
  if(el)el.addEventListener('click',e=>{if(e.target.closest('.gl-stay,.gl-tell-bar,.gl-fcard,.gl-kid-btn,.gl-fs-btn,.gl-school,.gl-meals,.gl-saint'))return;hideGlance();});
  const fi=document.getElementById('gl-fridge-file');if(fi)fi.addEventListener('change',fridgePhotoPicked);
  ['pointerdown','keydown','touchstart','wheel','mousemove'].forEach(ev=>document.addEventListener(ev,()=>{if(!glanceOpen())glanceResetIdle();},{passive:true}));
  glanceResetIdle();
}
function tellLooksGrocery(raw){
  const s=String(raw||'').trim();if(!s)return false;
  if(/\b(grocery|groceries|shopping list)\b/i.test(s))return true;
  if(/^(please\s+)?(need|buy|get|grab|pick\s*up|we('re| are)?\s+out|out of|low on)\b/i.test(s))return true;
  if(/,|;/.test(s)||/\band\b/i.test(s)){
    const p=parseQuickTask(s);
    if(!(p.dueDate||p.dueTime||p.recurrence||p.member||p.priority||p.kind))return true;
  }
  return false;
}
function tellGroceryNames(raw){
  let s=String(raw||'').trim();
  s=s.replace(/^(please\s+)?(add|put|need|buy|get|grab|pick\s*up)(\s+to\s+(the\s+)?(list|groceries?))?\s+/i,'');
  s=s.replace(/^(we('re| are)?\s+)?(out of|low on|need)\s+/i,'');
  s=s.replace(/^(grocery|groceries|shopping)\s*:?\s+/i,'');
  s=s.replace(/\s+(to|on)\s+(the\s+)?(grocery\s+)?list$/i,'');
  return s.split(/,|;|\band\b/i).map(x=>x.replace(/\s+/g,' ').trim()).filter(x=>x.length>1);
}
function renderTellPreview(){
  const el=document.getElementById('gl-tell-preview');const inp=document.getElementById('gl-tell');if(!el||!inp)return;
  const v=inp.value.trim();window._glTellDraft=inp.value;if(!v){el.innerHTML='';return;}
  if(askIsQuestion(v)){el.innerHTML='<span>💬 Will ask the hub</span>';return;}
  if(tellLooksGrocery(v)){
    const names=tellGroceryNames(v);const low=/\blow on\b/i.test(v);
    el.innerHTML=`<span>🛒 ${low?'Running low':'Need now'}</span>`+(names.length?names.map(n=>`<span class="qa-chip">${escHtml(n)}</span>`).join(''):'');
    return;
  }
  const p=parseQuickTask(v);const chips=quickSummaryChips(p);
  el.innerHTML=`<span>Will add <b>${escHtml(p.title||'…')}</b></span>`+chips.map(x=>`<span class="qa-chip">${escHtml(x)}</span>`).join('');
}
function glanceAsk(){const inp=document.getElementById('gl-tell');const v=inp?inp.value.trim():'';if(inp){inp.value='';inp.blur();}window._glTellDraft='';renderTellPreview();openAsk(v);}
function tellTheHub(){
  const inp=document.getElementById('gl-tell');if(!inp)return;const raw=inp.value.trim();if(!raw)return;
  if(askIsQuestion(raw)){glanceAsk();return;}
  if(tellLooksGrocery(raw)){
    const names=tellGroceryNames(raw);if(!names.length){toast('Name what to buy','error');return;}
    const st=/\blow on\b/i.test(raw)?'low':'need';
    names.forEach(n=>grocUpsert(n,st));
    inp.value='';window._glTellDraft='';renderTellPreview();
    toast(`Added ${names.length} to ${st==='low'?'Running low':'Need now'}`,'success');
    grocRefresh();return;
  }
  const p=parseQuickTask(raw);if(!p.title){toast('Add a task name too','error');return;}
  const fields={member:p.member||'family'};
  ['dueDate','dueTime','priority','recurrence','duration','kind'].forEach(k=>{if(p[k])fields[k]=p[k];});
  pushTask(makeTask(p.title,fields),'add');
  const chips=quickSummaryChips(Object.assign({},p,{member:fields.member==='family'?'':fields.member}));
  toast('Added '+(p.title)+(chips.length?' · '+chips.join(' · '):''),'success');
  inp.value='';window._glTellDraft='';renderTellPreview();
}
function setGlanceEnabled(){glanceCfg.enabled=!glanceCfg.enabled;saveGlanceCfg();glanceResetIdle();renderSettings();toast(glanceCfg.enabled?'Glance screen on':'Glance screen off','info');}
function setGlanceMinutes(v){glanceCfg.minutes=parseInt(v,10)||5;saveGlanceCfg();glanceResetIdle();toast(`Glance screen after ${glanceCfg.minutes} min idle`,'info');}

// ══════════════════════════════════════
// MEAL PLAN → GROCERIES
// ══════════════════════════════════════
function mealKey(name){return String(name||'').toLowerCase().trim().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,60)||genId();}
function mealIngredients(m){if(!m||!m.ingredients)return[];return(Array.isArray(m.ingredients)?m.ingredients:Object.values(m.ingredients)).map(s=>String(s).trim()).filter(Boolean);}
function mealWeekDates(){const d=new Date();d.setHours(12,0,0,0);d.setDate(d.getDate()-d.getDay()+(state.mealWeekOffset||0)*7);const out=[];for(let i=0;i<7;i++){out.push(nlDateStr(d));d.setDate(d.getDate()+1);}return out;}
function mealWeekShift(n){state.mealWeekOffset=n===0?0:(state.mealWeekOffset||0)+n;renderMeals();}
function clearMeal(ds){const db=getDb();if(!db)return;db.ref('meals/plan/'+ds).remove();closeMealModal();toast('Cleared','info');}
function deleteSavedMeal(k){if(!confirm('Remove this saved meal?'))return;const db=getDb();if(db)db.ref('meals/library/'+k).remove();}
// ══════════════════════════════════════
// AUTO-UPDATE: a wall screen picks up new versions on its own
// ══════════════════════════════════════
var _updT=null;
async function checkForUpdate(){
  try{
    const t=await fetch(location.pathname+'?build-check='+Date.now(),{cache:'no-store'}).then(r=>r.ok?r.text():'');
    const m=t.match(/const HUB_BUILD='([^']+)'/);
    if(m&&m[1]!==HUB_BUILD){state.updateReady=true;if(glanceOpen()&&!askOpen())location.reload();}
  }catch(_){}
}
function updateInit(){clearInterval(_updT);_updT=setInterval(checkForUpdate,10*60000);setTimeout(checkForUpdate,60000);}

// ══════════════════════════════════════
// SAINT OF THE DAY — commemorations from dailyoffice2019.com, cached per day on this device
// ══════════════════════════════════════
var _saintT=null,_saintOpen=localStorage.getItem('hubSaintOpen')!=='0',_saintLife=false;
function saintDateKey(){const d=new Date();return`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;}
function saintPick(d){const cs=(d&&d.commemorations)||[];return cs.find(c=>c&&(c.ai_hagiography||c.ai_lesser_feasts_and_fasts||c.ai_one_sentence||(c.links||[]).length)&&!/SUNDAY|SEASON|FERIA/.test((c.rank&&c.rank.name)||''))||null;}
async function fetchSaint(){
  const key=saintDateKey();if(state.saint&&state.saint.date===key)return;
  try{const c=JSON.parse(localStorage.getItem('hubSaint')||'null');if(c&&c.date===key){state.saint=c;if(glanceOpen())renderGlance();return;}}catch(_){}
  try{
    const r=await fetch('https://api.dailyoffice2019.com/api/v1/calendar/'+key);if(!r.ok)throw new Error('HTTP '+r.status);
    const d=await r.json();const c=saintPick(d);
    state.saint={date:key,day:d.primary_feast||'',name:c?c.name:'',short:c?(c.ai_one_sentence||''):'',life:c?(c.ai_hagiography||c.ai_lesser_feasts_and_fasts||c.biography||''):'',link:c?((c.links||[])[0]||''):'',collect:c?String(c.collect||'').replace(/<[^>]*>/g,''):''};
    try{localStorage.setItem('hubSaint',JSON.stringify(state.saint));}catch(_){}
    _saintLife=false;if(glanceOpen())renderGlance();
  }catch(e){console.warn('saint',e.message);}
}
function saintInit(){clearInterval(_saintT);fetchSaint();_saintT=setInterval(fetchSaint,30*60000);}
function saintToggle(){_saintOpen=!_saintOpen;localStorage.setItem('hubSaintOpen',_saintOpen?'1':'0');if(!_saintOpen)_saintLife=false;renderGlance();}
function saintLifeToggle(){_saintLife=!_saintLife;renderGlance();}
function glSaintHtml(){
  const s=state.saint;if(!s||!s.name)return'';
  const paras=t=>escHtml(t).split(/\n\s*\n|\n/).filter(x=>x.trim()).map(x=>`<p>${x}</p>`).join('');
  return`<section class="gl-saint${_saintOpen?' open':''}${_saintLife?' life':''}" onclick="event.stopPropagation()">
    <button type="button" class="gl-saint-h" onclick="saintToggle()" aria-expanded="${_saintOpen}"><span class="gl-label">✝️ Saint of the day</span><span class="gl-saint-name">${escHtml(s.name)}</span><span class="gl-saint-chev">${_saintOpen?'▴':'▾'}</span></button>
    ${_saintOpen?`<div class="gl-saint-b">${s.short?`<div class="gl-saint-sum">${escHtml(s.short)}</div>`:''}
      ${_saintLife&&s.life?`<div class="gl-saint-life">${paras(s.life)}${s.collect?`<p class="gl-saint-collect"><b>Collect.</b> ${escHtml(s.collect)}</p>`:''}</div>`:''}
      <div class="gl-saint-act">${s.life?`<button type="button" class="btn btn-ghost btn-sm" onclick="saintLifeToggle()">${_saintLife?'Hide the Life':'📖 Read the Life'}</button>`:''}${s.link?`<button type="button" class="btn btn-ghost btn-sm" onclick="window.open('${escHtml(s.link).replace(/'/g,'%27')}','_blank','noopener')">More ↗</button>`:''}</div></div>`:''}
  </section>`;
}
