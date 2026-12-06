// ══════════════════════════════════════
// BOOT
// ══════════════════════════════════════
function showSetupScreen(){hideAuthScreen();document.getElementById('setup-screen').style.display='flex';document.getElementById('app').style.display='none';setupRenderMembers();}
function startHubAfterAuth(){
  document.getElementById('setup-screen').style.display='none';
  document.getElementById('app').style.display='none';
  const saved=localStorage.getItem('familyhub_v2');
  if(saved){try{const c=JSON.parse(saved);if(c.theme)state.theme=c.theme;if(c.members)state.members=c.members;if(c.lists)state.lists=c.lists;if(c.gcalKey)state.gcalKey=c.gcalKey;if(c.gcalId)state.gcalId=c.gcalId;if(c.geminiKey)state.geminiKey=c.geminiKey;if(c.familyLinks)state.familyLinks=c.familyLinks;}catch(e){}}
  applyTheme(state.theme);
  const haveLocal=!!(saved&&state.members&&state.members.length);
  const db=getDb();
  if(!db){ if(haveLocal)startApp(); else showSetupScreen(); return; }
  const cfgP=db.ref('config').once('value');
  return (haveLocal?Promise.race([cfgP,new Promise((_,rej)=>setTimeout(()=>rej({code:'offline-timeout'}),5000))]):cfgP).then(snap=>{
    const data=snap.val();
    if(data&&data.members&&data.members.length){
      state.members=data.members;
      if(data.lists)state.lists=data.lists;
      if(data.familyLinks)state.familyLinks=data.familyLinks;
      if(data.gcalKey!==undefined)state.gcalKey=data.gcalKey;
      if(data.gcalId!==undefined)state.gcalId=data.gcalId;
      if(data.geminiKey!==undefined)state.geminiKey=data.geminiKey;
      if(data.weatherLoc)state.weatherLoc=data.weatherLoc;
      if(data.theme)state.theme=data.theme;
      persistLocalConfig();
      startApp();
    } else if(haveLocal){
      startApp();
    } else {
      showSetupScreen();
    }
  }).catch(e=>{
    console.error('Boot config check failed:',e);
    const denied=e&&(e.code==='PERMISSION_DENIED'||String(e.message||'').toLowerCase().includes('permission'));
    if(denied){
      stopFirebaseListener();
      _startedForUid=null;
      showAuthScreen(authErrorText({code:'permission-denied'}),true);
      return;
    }
    if(haveLocal)startApp(); else showSetupScreen();
  });
}
function _boot(){
  if(!_bootUiReady){
    _bootUiReady=true;
    ['pointerdown','mousedown','touchstart'].forEach(ev=>document.addEventListener(ev,e=>{window._downEl=e.target;},{capture:true,passive:true}));
    document.querySelectorAll('.modal-overlay').forEach(o=>o.addEventListener('click',e=>{if(e.target===o&&window._downEl===o)o.classList.remove('open');}));
    vkbInit();
    railInit();
    glanceInit();
    document.addEventListener('fullscreenchange',()=>{updateFsIcon();if(state.mainView==='settings'&&document.getElementById('app').style.display!=='none')renderSettings();});
    document.addEventListener('webkitfullscreenchange',updateFsIcon);
  }
  document.getElementById('setup-screen').style.display='none';
  document.getElementById('app').style.display='none';
  applyTheme(state.theme);
  const auth=getAuth();
  if(!auth){showAuthScreen('Firebase did not load. Check the network and refresh.',true);return;}
  if(_fbAuthWatch)return;
  _fbAuthWatch=true;
  const createBtn=document.getElementById('auth-create-btn');
  if(createBtn)createBtn.style.display=allowAccountCreate()?'':'none';
  auth.setPersistence(firebase.auth.Auth.Persistence.LOCAL).catch(e=>console.warn('auth persistence',e)).finally(()=>{
    auth.onAuthStateChanged(onAuthChanged);
  });
}
if('serviceWorker' in navigator&&window.isSecureContext)window.addEventListener('load',()=>navigator.serviceWorker.register('sw.js',{scope:'./',updateViaCache:'none'}).catch(e=>console.warn('sw',e)));
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',_boot);
else setTimeout(_boot,0);
