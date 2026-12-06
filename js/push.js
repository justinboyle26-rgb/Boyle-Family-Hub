// ══════════════════════════════════════
// PHONE REMINDERS (web push through Firebase Cloud Messaging)
// This device's choices: localStorage familyhub_push = {id,on,member,lead,choreHour,groc}
// Firebase: push/devices/{id} = {token,member,tz,lead,choreHour,groc,label,updated,test}; push/sent/{id} and push/status belong to .github/push-reminders.mjs
// ══════════════════════════════════════
var pushCfg={id:'',on:false,member:'family',lead:15,choreHour:7,groc:true},pushStatus=null;
try{Object.assign(pushCfg,JSON.parse(localStorage.getItem('familyhub_push')||'{}'));}catch(_){}
if(!pushCfg.id)pushCfg.id='d'+genId();
function savePushCfg(){try{localStorage.setItem('familyhub_push',JSON.stringify(pushCfg));}catch(_){}}
function pushSupported(){return'serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window&&window.isSecureContext;}
function pushIsIOS(){return/iPad|iPhone|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);}
function pushStandalone(){return matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;}
function pushLabel(){const u=navigator.userAgent;return/iPhone/.test(u)?'iPhone':/iPad/.test(u)||pushIsIOS()?'iPad':/Android/.test(u)?'Android':/Mac/.test(u)?'Mac':/Windows/.test(u)?'Windows':'Device';}
function loadMessaging(){if(firebase.messaging)return Promise.resolve();return new Promise((res,rej)=>{const s=document.createElement('script');s.src='https://www.gstatic.com/firebasejs/10.8.0/firebase-messaging-compat.js';s.onload=res;s.onerror=()=>rej(new Error('Could not load Firebase Messaging'));document.head.appendChild(s);});}
async function pushToken(){await loadMessaging();getApp();await navigator.serviceWorker.register('sw.js',{scope:'./',updateViaCache:'none'});const reg=await navigator.serviceWorker.ready;const vapidKey=((await getDb().ref('push/vapid').once('value')).val())||undefined;return firebase.messaging().getToken({serviceWorkerRegistration:reg,vapidKey});}
function pushDeviceData(token){return{token,member:String(pushCfg.member||'family'),tz:Intl.DateTimeFormat().resolvedOptions().timeZone||'',lead:+pushCfg.lead||0,choreHour:+pushCfg.choreHour,groc:!!pushCfg.groc,label:pushLabel(),updated:new Date().toISOString()};}
async function pushEnable(){
  if(!requireAuth())return;
  if(pushIsIOS()&&!pushStandalone()){toast('On iPhone, add the hub to your Home Screen first, then open it from there','error');return;}
  if(!pushSupported()){toast('This browser can’t get reminders','error');return;}
  const perm=await Notification.requestPermission();
  if(perm!=='granted'){toast('Notifications are blocked for the hub in this browser’s settings','error');return;}
  try{const token=await pushToken();if(!token)throw new Error('No token');await getDb().ref('push/devices/'+pushCfg.id).set(Object.assign(pushDeviceData(token),{test:true}));pushCfg.on=true;savePushCfg();toast('Reminders on. A test one arrives within 10 minutes.','success');}
  catch(e){console.error('push',e);toast('Couldn’t turn on reminders: '+(e.message||e),'error');}
  renderSettings();
}
function pushDisable(){pushCfg.on=false;savePushCfg();const db=getDb();if(db)db.ref('push/devices/'+pushCfg.id).remove().catch(()=>{});renderSettings();toast('Reminders off on this device','success');}
function pushToggle(){if(pushCfg.on)pushDisable();else pushEnable();}
function pushSetPref(k,v){pushCfg[k]=k==='groc'?!!v:k==='member'?String(v):+v;savePushCfg();const db=getDb();if(pushCfg.on&&db)db.ref('push/devices/'+pushCfg.id).update({[k]:pushCfg[k],updated:new Date().toISOString()}).catch(e=>console.error(e));if(k==='groc')renderSettings();}
function pushTest(){const db=getDb();if(!pushCfg.on||!db)return;db.ref('push/devices/'+pushCfg.id+'/test').set(true).then(()=>toast('Test reminder on its way within 10 minutes','success'));}
// Tokens can change; refresh this device's quietly after sign-in.
function pushRefresh(){if(!pushCfg.on||!pushSupported()||!currentUser())return;if(Notification.permission!=='granted'){if(Notification.permission==='denied'){pushCfg.on=false;savePushCfg();}return;}pushToken().then(t=>{if(t)getDb().ref('push/devices/'+pushCfg.id).update(pushDeviceData(t));}).catch(e=>console.warn('push refresh',e));}
function pushStatusHtml(){const st=pushStatus;if(!st)return'';return`<div style="font-size:.78rem;margin:6px 0;color:${st.ok?'var(--text3)':'var(--accent2)'}">${st.ok?'✓':'⚠️'} Reminder check ${st.at?timeAgo(new Date(st.at)):''} · ${st.devices||0} device${st.devices===1?'':'s'} signed up${(st.errors||[]).map(e=>`<div>${escHtml(e)}</div>`).join('')}</div>`;}
function pushSettingsHtml(){
  const sel='padding:8px 10px;border-radius:10px;border:1px solid var(--border);background:var(--surface2);color:var(--text);font-family:inherit';
  const opt=(v,l,cur)=>`<option value="${v}"${String(v)===String(cur)?' selected':''}>${l}</option>`;
  const row=(label,sub,ctl)=>`<div class="settings-row"><div><div class="settings-row-label">${label}</div><div class="settings-row-sub">${sub}</div></div>${ctl}</div>`;
  const ios=pushIsIOS()&&!pushStandalone();
  if(getDb())getDb().ref('push/status').once('value').then(s=>{pushStatus=s.val()||{};const el=document.getElementById('push-status');if(el)el.innerHTML=pushStatusHtml();}).catch(()=>{});
  return`<div class="settings-section"><h4>🔔 Phone reminders</h4>
    ${row('Reminders on this device',ios?'On iPhone and iPad (iOS 16.4 or newer): tap Share → <b>Add to Home Screen</b>, open the hub from that icon, then turn this on.':pushSupported()?'Time to leave for events, chores due today, and new “Need now” groceries. Each phone picks its own.':'This browser can’t get notifications.',`<button class="toggle ${pushCfg.on?'on':''}" onclick="pushToggle()"></button>`)}
    <div id="push-status">${pushStatusHtml()}</div>
    ${row('Whose reminders','Events and chores for this person, plus Everyone ones',`<select onchange="pushSetPref('member',this.value)" style="${sel}">${opt('family','👥 Everyone',pushCfg.member)}${state.members.map(m=>opt(m.id,escHtml(m.name),pushCfg.member)).join('')}</select>`)}
    ${row('Time to leave','Before events that have a start time',`<select onchange="pushSetPref('lead',this.value)" style="${sel}">${opt(0,'Off',pushCfg.lead)}${[10,15,20,30,45,60].map(n=>opt(n,n+' min before',pushCfg.lead)).join('')}</select>`)}
    ${row('Chores due today','One list each morning',`<select onchange="pushSetPref('choreHour',this.value)" style="${sel}">${opt(-1,'Off',pushCfg.choreHour)}${[6,7,8,9,10,12,15].map(h=>opt(h,(h%12||12)+(h<12?' AM':' PM'),pushCfg.choreHour)).join('')}</select>`)}
    ${row('“Need now” groceries','When something new is marked Need now (7 AM to 9 PM)',`<button class="toggle ${pushCfg.groc?'on':''}" onclick="pushSetPref('groc',!pushCfg.groc)"></button>`)}
    ${pushCfg.on?`<button class="btn btn-ghost btn-sm" onclick="pushTest()">Send a test reminder</button>`:''}
  </div>`;
}
