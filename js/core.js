// ══════════════════════════════════════
// FIREBASE
// ══════════════════════════════════════
const FIREBASE_CONFIG = {
  apiKey:"AIzaSyDJ6p8LxMFhFn31SEyF_NeqyVetxlv3gb0",
  authDomain:"boyle-family-hub-2533b.firebaseapp.com",
  databaseURL:"https://boyle-family-hub-2533b-default-rtdb.firebaseio.com",
  projectId:"boyle-family-hub-2533b",
  storageBucket:"boyle-family-hub-2533b.firebasestorage.app",
  messagingSenderId:"603208983666",
  appId:"1:603208983666:web:7573f19352c8466d6d0eeb"
};
var _fbDb=null,_fbListening=false,_fbAuthWatch=false,_startedForUid=null,_bootUiReady=false;
function getApp(){try{return firebase.apps.length?firebase.apps[0]:firebase.initializeApp(FIREBASE_CONFIG);}catch(e){console.error(e);return null;}}
function getDb(){if(_fbDb)return _fbDb;try{const app=getApp();if(!app)return null;_fbDb=firebase.database();return _fbDb;}catch(e){console.error(e);return null;}}
function getAuth(){if(!getApp())return null;return firebase.auth();}
function allowAccountCreate(){return /(?:\?|&)create=1(?:&|$)/.test(location.search||'');}
function currentUser(){try{return firebase.auth().currentUser;}catch(e){return null;}}
function requireAuth(){const u=currentUser();if(u)return u;toast('Sign in required','error');return null;}
function authMsg(t,err){const el=document.getElementById('auth-msg');if(!el)return;el.textContent=t||'';el.style.color=err?'var(--accent2)':'var(--text3)';}
function authErrorText(e){
  const c=e&&e.code||'';
  return({
    'auth/invalid-email':'Enter a valid email address.',
    'auth/user-disabled':'This account is disabled.',
    'auth/user-not-found':'No family account uses that email. Create one, or check the address.',
    'auth/wrong-password':'Wrong password.',
    'auth/invalid-credential':'Wrong email or password.',
    'auth/too-many-requests':'Too many tries. Wait a minute, then try again.',
    'auth/email-already-in-use':'That email already has an account. Sign in instead.',
    'auth/weak-password':'Use a password with at least 6 characters.',
    'auth/network-request-failed':'Network error. Check the connection.',
    'auth/operation-not-allowed':'Email/password sign-in is not enabled in the Firebase console yet.',
    'auth/missing-password':'Enter a password.',
    'permission-denied':'Signed in, but the database blocked access. Publish database.rules.json so authenticated users can read and write.'
  }[c]||(e&&e.message)||'Could not sign in.');
}
function authFormValues(){
  const email=(document.getElementById('auth-email')?.value||'').trim();
  const password=document.getElementById('auth-pass')?.value||'';
  return {email,password};
}
async function authSignIn(){
  const auth=getAuth();if(!auth){authMsg('Firebase did not load.',true);return;}
  const {email,password}=authFormValues();
  if(!email||!password){authMsg('Enter the family email and password.',true);return;}
  authMsg('Signing in…');
  try{await auth.signInWithEmailAndPassword(email,password);}
  catch(e){console.error(e);authMsg(authErrorText(e),true);}
}
async function authCreate(){
  if(!allowAccountCreate()){authMsg('Open this page with ?create=1 to create the family account.',true);return;}
  const auth=getAuth();if(!auth){authMsg('Firebase did not load.',true);return;}
  const {email,password}=authFormValues();
  if(!email||!password){authMsg('Enter an email and password to create the family account.',true);return;}
  if(password.length<6){authMsg('Use a password with at least 6 characters.',true);return;}
  if(!confirm('Create the family account now?\n\nDo this once. After it exists, everyone else should Sign in — not create another account.'))return;
  authMsg('Creating account…');
  try{await auth.createUserWithEmailAndPassword(email,password);}
  catch(e){console.error(e);authMsg(authErrorText(e),true);}
}
async function authResetPassword(){
  const auth=getAuth();if(!auth)return;
  const {email}=authFormValues();
  if(!email){authMsg('Enter the family email first, then tap Forgot password.',true);return;}
  try{await auth.sendPasswordResetEmail(email);authMsg('Password reset email sent. Check that inbox.');}
  catch(e){console.error(e);authMsg(authErrorText(e),true);}
}
function authSignOut(){
  const auth=getAuth();if(!auth)return;
  if(!confirm('Sign out on this device? The hub will ask for the family password again.'))return;
  auth.signOut().catch(e=>{console.error(e);toast('Could not sign out','error');});
}
function showAuthScreen(msg,err){
  const a=document.getElementById('auth-screen');
  if(a)a.style.display='flex';
  document.getElementById('setup-screen').style.display='none';
  document.getElementById('app').style.display='none';
  if(typeof glanceOpen==='function'&&glanceOpen()){const g=document.getElementById('glance');if(g)g.classList.remove('open');}
  if(msg!==undefined)authMsg(msg,err);
}
function hideAuthScreen(){const a=document.getElementById('auth-screen');if(a)a.style.display='none';}
function stopFirebaseListener(){
  const db=getDb();
  if(db)['tasks','config','workout/weights','workout/sessions','meals','groceries','workout/meta','ask'].forEach(p=>{try{db.ref(p).off();}catch(_){}});
  _fbListening=false;
}
async function onAuthChanged(user){
  if(!user){
    _startedForUid=null;
    stopFirebaseListener();
    showAuthScreen('');
    return;
  }
  hideAuthScreen();
  if(_startedForUid===user.uid)return;
  _startedForUid=user.uid;
  await startHubAfterAuth();
}
// ══════════════════════════════════════
// SETUP
// ══════════════════════════════════════
var setupMembersList=[];
var SETUP_COLORS=['#1a7fe8','#e84a6f','#18c97a','#f0960a','#38b2ac','#8b5cf6','#5ab4ff','#f6ad55','#fc8181'];
function setupShowMsg(t,e){var el=document.getElementById('setup-msg');if(el){el.textContent=t;el.style.color=e?'#e84a6f':'#18c97a';}}
function setupRenderMembers(){var el=document.getElementById('member-list-setup');if(!el)return;if(!setupMembersList.length){el.innerHTML='<span style="font-size:.78rem;color:var(--text3)">No members added yet</span>';return;}el.innerHTML=setupMembersList.map((m,i)=>`<div style="display:inline-flex;align-items:center;gap:6px;background:${m.color}22;border:1px solid ${m.color}55;border-radius:20px;padding:5px 10px 5px 8px;font-size:.85rem;margin:3px"><span style="width:20px;height:20px;border-radius:50%;background:${m.color};display:inline-flex;align-items:center;justify-content:center;font-size:.65rem;font-weight:700;color:#fff">${escHtml((m.name[0]||'?').toUpperCase())}</span><span style="color:var(--text)">${escHtml(m.name)}</span><span onclick="setupRemoveMember(${i})" style="cursor:pointer;color:var(--text3);font-size:1.1rem;line-height:1">&times;</span></div>`).join('');}
function setupRemoveMember(i){setupMembersList.splice(i,1);setupRenderMembers();}
function setupDoAdd(){var inp=document.getElementById('new-member-name');if(!inp)return;var n=inp.value.trim();if(!n){setupShowMsg('Type a name first',true);return;}if(setupMembersList.length>=9){setupShowMsg('Max 9 members',true);return;}setupMembersList.push({name:n,color:SETUP_COLORS[setupMembersList.length%SETUP_COLORS.length],id:String(Date.now()+Math.random()),avatar:null});inp.value='';inp.focus();setupShowMsg('');setupRenderMembers();}
function setupDoLaunch(){
  setupShowMsg('Launching...');
  if(!setupMembersList.length)setupMembersList=[{name:'Dad',color:'#1a7fe8',id:String(Date.now()+1),avatar:null},{name:'Mom',color:'#e84a6f',id:String(Date.now()+2),avatar:null},{name:'Child 1',color:'#18c97a',id:String(Date.now()+3),avatar:null}];
  state.members=setupMembersList;
  state.lists=[{id:'l1',name:'Grocery List',emoji:'🛒',color:'#18c97a'},{id:'l2',name:'Tech Checklist',emoji:'🔧',color:'#1a7fe8'},{id:'l3',name:'Home Tasks',emoji:'🏠',color:'#f0960a'}];
  state.gcalKey=document.getElementById('setup-gcal-key').value.trim();
  state.gcalId=document.getElementById('setup-gcal-id').value.trim();
  saveConfigToFirebase();
  persistLocalConfig();
  document.getElementById('setup-screen').style.display='none';
  document.getElementById('app').style.display='block';
  startApp();
}
window.onerror=function(msg,src,line){if(document.getElementById('app')&&document.getElementById('app').style.display==='block'){if(!document.getElementById('app-err')){var b=document.createElement('div');b.id='app-err';b.style.cssText='position:fixed;top:0;left:0;right:0;background:#e84a6f;color:#fff;padding:10px 16px;font-size:.82rem;z-index:99999;display:flex;justify-content:space-between;align-items:center';b.innerHTML='<span>⚠️ '+msg+' (line '+line+')</span><button onclick="this.parentElement.remove()" style="background:none;border:none;color:#fff;cursor:pointer;font-size:1.1rem">×</button>';document.body.prepend(b);}}return false;};
// ══════════════════════════════════════
// STATE
// ══════════════════════════════════════
const COLORS=['#1a7fe8','#e84a6f','#18c97a','#f0960a','#38b2ac','#8b5cf6','#5ab4ff','#f6ad55','#fc8181'];
const LIST_EMOJIS=['📋','🛒','🏠','💼','📚','🎯','💡','🔧','✈️','🎮','🏋️','🍕','💊','🎓','🔑','🌿','🎨','🎵'];
const MEMBER_EMOJIS=['😊','👨','👩','👦','👧','🧒','👴','👵','🧑','👶','🧔','👱','🧕','👮','👷','🧑‍🍳','🧑‍🎓','🦸'];
const LIST_COLORS=['#1a7fe8','#e84a6f','#18c97a','#f0960a','#38b2ac','#8b5cf6','#5ab4ff','#f6ad55','#a78bfa'];
const LINK_EMOJIS=['🔗','🌐','📧','📺','🎮','🎵','🛒','🏦','📰','📚','💼','📅','☁️','💬','📷','🎬','⚽','🍔','✈️','🗺️','💡','🧑‍💻'];
const DURATIONS=[{v:'5m',label:'5 min'},{v:'10m',label:'10 min'},{v:'15m',label:'15 min'},{v:'30m',label:'30 min'},{v:'45m',label:'45 min'},{v:'1h',label:'1 hour'},{v:'90m',label:'1½ hours'},{v:'2h',label:'2 hours'},{v:'3h',label:'3 hours'},{v:'4h',label:'4 hours'},{v:'6h',label:'6 hours'}];
const STARTONS=[{v:'today',label:'Today'},{v:'week',label:'This Week'},{v:'month',label:'This Month'}];
// Groceries — a special "person" you can assign any task to.
const GROCERIES={id:'groceries',name:'Groceries',color:'#18c97a',avatar:'🛒'};
function findMember(id){if(String(id)==='groceries')return GROCERIES;return state.members.find(m=>String(m.id)===String(id));}
function assignees(){return state.members.slice();}
function assignablePeople(){return assignees().concat([GROCERIES]);}
function durationLabel(v){const d=DURATIONS.find(x=>x.v===v);return d?d.label:'';}
function startOnLabel(v){const s=STARTONS.find(x=>x.v===v);return s?s.label:'';}
let state={
  members:[],tasks:[],lists:[],gcalKey:'',gcalId:'',geminiKey:'',theme:'light',meals:{plan:{},library:{},freezer:{}},groc:{items:{}},weatherLoc:null,weather:null,mealWeekOffset:0,gcalEvents:[],church:{},familyLinks:[],weights:[],sessions:[],workoutMeta:{},
  currentMember:'family',currentView:'myday',mainView:'tasks',currentListId:null,
  listView:'kanban',kanbanFilters:{members:[],priorities:[],durations:[],startOns:[]},
  kanbanGroupBy:'status',filterOpen:false,dragTaskId:null,kanbanDragging:false,
  lvTaskIds:[],
  calKind:'events',calMonth:new Date().getMonth(),calYear:new Date().getFullYear(),calSelectedDate:null,
  editingTaskId:null,editingListId:null,syncing:false,lastSync:null,
};
// ══════════════════════════════════════
// THEME, FULLSCREEN & UTILS
// ══════════════════════════════════════
function applyTheme(t){document.documentElement.setAttribute('data-theme','light');}
function toggleTheme(){state.theme=state.theme==='dark'?'light':'dark';applyTheme(state.theme);saveConfigToFirebase();}
function isFullscreen(){return!!(document.fullscreenElement||document.webkitFullscreenElement);}
function toggleFullscreen(){
  try{
    if(!isFullscreen()){
      const el=document.documentElement;
      const req=el.requestFullscreen||el.webkitRequestFullscreen||el.mozRequestFullScreen||el.msRequestFullscreen;
      if(req)req.call(el);else{toast('Fullscreen not supported on this device','error');return;}
    }else{
      const ex=document.exitFullscreen||document.webkitExitFullscreen||document.mozCancelFullScreen||document.msExitFullscreen;
      if(ex)ex.call(document);
    }
  }catch(e){toast('Fullscreen not available','error');}
}
function updateFsIcon(){if(typeof glanceOpen==='function'&&glanceOpen()){const gb=document.querySelector('.gl-fs-btn');if(gb){gb.textContent=isFullscreen()?'⤡ Exit full screen':'⤢ Full screen';gb.setAttribute('aria-label',isFullscreen()?'Exit full screen':'Full screen');}}const b=document.getElementById('fs-btn');if(b){b.textContent=isFullscreen()?'⤡':'⤢';b.title=isFullscreen()?'Exit fullscreen':'Enter fullscreen';}}
function closeModal(id){const el=document.getElementById(id);if(el)el.classList.remove('open');}
function todayStr(){return localDateStr(new Date());}
function pad(n){return String(n).padStart(2,'0');}
function localDateStr(d){return`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;}
function genId(){return Date.now().toString(36)+Math.random().toString(36).slice(2,6);}
function escHtml(s){return String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');}
function persistLocalConfig(){try{localStorage.setItem('familyhub_v2',JSON.stringify({theme:state.theme,members:state.members,lists:state.lists,gcalKey:state.gcalKey,gcalId:state.gcalId,geminiKey:state.geminiKey||'',familyLinks:state.familyLinks||[]}));}catch(_){}}
function formatDate(d){if(!d)return'';const[y,m,day]=d.split('-');return new Date(y,m-1,day).toLocaleDateString('en-US',{month:'short',day:'numeric'});}
function formatTime(t){if(!t)return'';try{const[h,m]=t.split(':');const hr=parseInt(h);return`${hr%12||12}:${m} ${hr<12?'AM':'PM'}`;}catch(e){return t;}}
function recurLabel(r){return{daily:'Daily',weekdays:'Weekdays',weekly:'Weekly',biweekly:'Every 2 wks',monthly:'Monthly',yearly:'Yearly'}[r]||r;}
function timeAgo(d){const diff=Math.round((new Date()-d)/1000);if(diff<60)return'just now';if(diff<3600)return Math.round(diff/60)+'m ago';return Math.round(diff/3600)+'h ago';}
function toast(msg,type='info'){const c=document.getElementById('toasts');if(!c)return;const el=document.createElement('div');el.className=`toast ${type}`;const icon=document.createElement('span');icon.className='toast-icon';icon.textContent={success:'✅',error:'❌',info:'ℹ️'}[type]||'ℹ️';const text=document.createElement('span');text.textContent=msg;el.append(icon,text);c.appendChild(el);setTimeout(()=>{el.classList.add('out');setTimeout(()=>el.remove(),250);},3500);}
function memberOptionsHtml(sel,includeFamily){let h=includeFamily?`<option value="family"${String(sel)==='family'?' selected':''}>All Family</option>`:'';return h+assignablePeople().map(m=>`<option value="${m.id}"${String(sel)===String(m.id)?' selected':''}>${escHtml(m.name)}</option>`).join('');}
function durationOptionsHtml(sel){return'<option value="">—</option>'+DURATIONS.map(d=>`<option value="${d.v}"${sel===d.v?' selected':''}>${d.label}</option>`).join('');}
function startOnOptionsHtml(sel){return'<option value="">—</option>'+STARTONS.map(s=>`<option value="${s.v}"${sel===s.v?' selected':''}>${s.label}</option>`).join('');}
function priorityOptionsHtml(sel){return[['none','None'],['low','🟢 Low'],['medium','🟡 Medium'],['high','🔴 High']].map(([v,l])=>`<option value="${v}"${(sel||'none')===v?' selected':''}>${l}</option>`).join('');}
function statusOptionsHtml(sel){return[['notstarted','⬜ Not Started'],['inprogress','🔵 In Progress'],['complete','✅ Complete']].map(([v,l])=>`<option value="${v}"${(sel||'notstarted')===v?' selected':''}>${l}</option>`).join('');}
// ══════════════════════════════════════
// SIDEBAR MOBILE
// ══════════════════════════════════════
function toggleSidebar(){
  const s=document.getElementById('sidebar');
  const o=document.getElementById('sidebar-overlay');
  const isOpen=s.classList.contains('open');
  s.classList.toggle('open',!isOpen);
  o.classList.toggle('visible',!isOpen);
}
function closeSidebarMobile(){
  document.getElementById('sidebar').classList.remove('open');
  document.getElementById('sidebar-overlay').classList.remove('visible');
}
// ══════════════════════════════════════
// APP START
// ══════════════════════════════════════
function startApp(){
  applyTheme(state.theme);setTimeout(pushRefresh,5000);
  document.getElementById('setup-screen').style.display='none';
  document.getElementById('app').style.display='block';
  updateFsIcon();
  renderSidebar();renderSidebarLists();setView('overview');startFirebaseListener();
  setTimeout(showGlance,0);
  weatherTick();
  saintInit();
  updateInit();
  if(state.gcalKey&&state.gcalId)fetchGoogleCalendarEvents();
}
function groceriesSidebarBtnHtml(){
  const count=state.tasks.filter(t=>!t.completed&&String(t.member)==='groceries').length;
  return`<button class="member-btn ${state.currentMember==='groceries'?'active':''}" data-member="groceries" onclick="selectMember('groceries',this)"><span class="m-avatar" style="background:${GROCERIES.color}22;color:${GROCERIES.color}">🛒</span><span>${GROCERIES.name}</span><span class="m-count" id="count-groceries">${count}</span></button>`;
}
function renderSidebar(){
  document.getElementById('sidebar-members').innerHTML=state.members.map(m=>`<button class="member-btn" data-member="${m.id}" onclick="selectMember('${m.id}',this)"><span class="m-avatar" style="background:${m.color}22;color:${m.color}">${memberAvatarHtml(m,30)}</span><span>${escHtml(m.name)}</span><span class="m-count" id="count-${m.id}">0</span></button>`).join('')+groceriesSidebarBtnHtml();
  updateCounts();
  const sel=document.getElementById('t-member');
  if(sel)sel.innerHTML='<option value="family">All Family</option>'+assignablePeople().map(m=>`<option value="${m.id}">${escHtml(m.name)}</option>`).join('');
  renderTaskListSelect();
}
function memberAvatarHtml(m,size){
  if(m.avatar&&m.avatar.startsWith('data:'))return`<img src="${m.avatar}" style="width:${size}px;height:${size}px;object-fit:cover;border-radius:50%">`;
  if(m.avatar&&m.avatar.length<=4)return m.avatar;
  return m.name[0].toUpperCase();
}
function renderSidebarLists(){
  document.getElementById('sidebar-lists').innerHTML=state.lists.map(l=>{
    const count=state.tasks.filter(t=>t.listId===l.id&&!t.completed).length;
    return`<button class="list-btn ${state.currentListId===l.id&&state.mainView==='list'?'active':''}" onclick="openList('${l.id}')"><span class="list-icon" style="background:${l.color}22;color:${l.color}">${l.emoji}</span><span>${escHtml(l.name)}</span>${count>0?`<span class="list-count">${count}</span>`:''}<button class="list-del" onclick="deleteList('${l.id}',event)">×</button></button>`;
  }).join('');
  renderTaskListSelect();
}
function renderTaskListSelect(){const sel=document.getElementById('t-list-sel');if(!sel)return;sel.innerHTML='<option value="">No list</option>'+state.lists.map(l=>`<option value="${l.id}">${l.emoji} ${escHtml(l.name)}</option>`).join('');}
function updateCounts(){const active=state.tasks.filter(t=>!t.completed&&!isEvent(t));const fe=document.getElementById('count-family');if(fe)fe.textContent=active.length+wkOpenOn(todayStr()).length;state.members.forEach(m=>{const el=document.getElementById('count-'+m.id);if(el)el.textContent=active.filter(t=>t.member===String(m.id)).length+(wkPending(m.id)?1:0);});const ge=document.getElementById('count-groceries');if(ge)ge.textContent=active.filter(t=>String(t.member)==='groceries').length;}
function navTo(v){setView(v);if(window.innerWidth<=768)closeSidebarMobile();}
function selectMember(id,btn){
  state.currentMember=id;state.currentView='myday';state.mainView='tasks';state.currentListId=null;
  document.querySelectorAll('.member-btn').forEach(b=>b.classList.remove('active'));if(btn)btn.classList.add('active');
  const m=findMember(id);
  document.getElementById('topbar-title').textContent=m?m.name:'All Family';
  document.getElementById('topbar-color').style.background=m?m.color:'var(--accent)';
  document.getElementById('view-tabs').style.display=id==='family'?'none':'flex';
  document.querySelectorAll('.view-tab').forEach((t,i)=>t.classList.toggle('active',i===0));
  setTimeout(()=>{const lt=document.getElementById('tab-late');if(lt&&id!=='family'){const today=todayStr();const lc=state.tasks.filter(t=>String(t.member)===String(id)&&!t.completed&&!isEvent(t)&&t.dueDate&&t.dueDate<today).length;lt.textContent=lc>0?`Late Tasks (${lc})`:'Late Tasks';lt.style.color=lc>0?'var(--accent2)':'';}},0);
  document.querySelectorAll('.list-btn,.nav-btn').forEach(b=>b.classList.remove('active'));
  if(id==='family'){const ab=document.getElementById('nav-alltasks');if(ab)ab.classList.add('active');document.getElementById('topbar-title').textContent='All Tasks';}
  renderTasksView();
  if(window.innerWidth<=768)closeSidebarMobile();
}
function setView(v){
  state.mainView=v;state.currentListId=null;
  document.querySelectorAll('.nav-btn').forEach(b=>b.classList.remove('active'));
  document.querySelectorAll('.list-btn').forEach(b=>b.classList.remove('active'));
  const nb=document.getElementById('nav-'+v);if(nb)nb.classList.add('active');
  {const T={overview:'Family Overview',settings:'Settings',calendar:null};if(v in T){const cm=state.currentMember!=='family'?findMember(state.currentMember):null;document.getElementById('topbar-title').textContent=T[v]||(cm?cm.name+'’s Calendar':'Family Calendar');document.getElementById('topbar-color').style.background=(v==='calendar'&&cm)?cm.color:'var(--accent)';}}
  document.getElementById('view-tabs').style.display=(v==='tasks'&&state.currentMember!=='family')?'flex':'none';
  if(v==='overview')renderOverview();
  else if(v==='calendar')renderCalendar();
  else if(v==='settings')renderSettings();
  else if(v==='import')renderImport();
  else if(v==='office')renderOffice();
  else if(v==='links')renderFamilyLinksHub();
  else if(v==='meals')renderMeals();
  else if(v==='groceries')renderGroceries();
  else renderTasksView();
}
function setMemberView(v,btn){state.currentView=v;document.querySelectorAll('.view-tab').forEach(t=>t.classList.remove('active'));if(btn)btn.classList.add('active');if(v==='links')renderLinks(state.currentMember);else renderTasksView();}
function openList(listId){
  state.mainView='list';state.currentListId=listId;state.currentMember='family';
  document.querySelectorAll('.member-btn,.nav-btn,.list-btn').forEach(b=>b.classList.remove('active'));
  document.querySelector(`[onclick="openList('${listId}')"]`)?.classList.add('active');
  document.getElementById('view-tabs').style.display='none';
  const list=state.lists.find(l=>l.id===listId);
  document.getElementById('topbar-title').textContent=list?list.name:'List';
  document.getElementById('topbar-color').style.background=list?list.color:'var(--accent)';
  renderListView(listId);
  if(window.innerWidth<=768)closeSidebarMobile();
}
// ══════════════════════════════════════
// GOOGLE CALENDAR — FETCH EVENTS
// ══════════════════════════════════════
// Synced events (from the GitHub Action) live in Firebase gcal/events and take over from the old API-key fetch.
// Church calendar layer (js/church.js): all-day items in the same shape as synced Google events. Settings → Google Calendar turns it off.
function churchOn(){return!(state.church&&state.church.off);}
function churchFor(ds){return churchOn()&&typeof churchDays==='function'?churchDays(ds,ds).map(o=>({id:'ch-'+o.key,date:o.date,title:o.title,allDay:true,days:1,day:1,member:'family',cal:'Church',church:true,rank:o.rank})):[];}
function calEventsOn(ds){return(state.gcalEvents||[]).filter(e=>e.date===ds).concat(churchFor(ds));}
function gcalC(e){if(e&&e.church)return'#9b3d5c';const m=e&&e.member&&findMember(e.member);return m&&m.color||'#0f9d58';}
function gcalWho(e){if(e&&e.church)return'Church';const m=e&&e.member&&findMember(e.member);return m?m.name:(e&&e.cal&&e.cal.length<24?e.cal:'Google');}
function gcalLabel(e){const b=e.time?formatTime(e.time)+(e.end?' – '+formatTime(e.end):''):e.end?'Until '+formatTime(e.end):'All day';return b+(e.days>1?` · day ${e.day} of ${e.days}`:'');}
async function fetchGoogleCalendarEvents(){
  if(state.gcalSynced){toast('Google Calendar syncs on its own every 10 minutes','info');return;}
  if(!state.gcalKey||!state.gcalId)return;
  try{
    const now=new Date();
    const start=new Date(now.getFullYear(),now.getMonth()-1,1).toISOString();
    const end=new Date(now.getFullYear(),now.getMonth()+3,1).toISOString();
    const url=`https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(state.gcalId)}/events?key=${state.gcalKey}&timeMin=${start}&timeMax=${end}&singleEvents=true&orderBy=startTime&maxResults=250`;
    const resp=await fetch(url);
    if(!resp.ok)throw new Error('GCal HTTP '+resp.status);
    const data=await resp.json();
    state.gcalEvents=(data.items||[]).filter(ev=>!(ev.extendedProperties&&ev.extendedProperties.private&&ev.extendedProperties.private.hubChurch)).map(ev=>({
      id:ev.id,
      title:ev.summary||'(No title)',
      date:ev.start?.date||(ev.start?.dateTime?ev.start.dateTime.split('T')[0]:''),
      time:ev.start?.dateTime?ev.start.dateTime.split('T')[1]?.substring(0,5):'',
      color:'#0f9d58'
    }));
    if(state.mainView==='calendar')renderCalendar();
    toast(`Loaded ${state.gcalEvents.length} calendar events`,'info');
  }catch(e){
    console.error('GCal fetch error:',e);
    toast('Could not load Google Calendar events','error');
  }
}
