// ══════════════════════════════════════
// GROCERIES — a reusable item list with "Need now" and "Running low"
// Firebase: groceries/items/{id} = {id,name,cat,status:'need'|'low'|'',updatedAt,lastGot}
// ══════════════════════════════════════
const GROC_CATS=['Produce','Meat & Seafood','Dairy & Eggs','Bakery','Pantry','Frozen','Snacks','Drinks','Household','Personal Care','Other'];
const GROC_GUESS=[
  [/avocado oil|olive oil|vegetable oil|canola/i,'Pantry'],
  [/milk|cheese|yogurt|butter|egg|cream|sour cream/i,'Dairy & Eggs'],
  [/frozen|ice cream|pizza|popsicle|waffle/i,'Frozen'],
  [/apple|banana|lettuce|tomato|onion|potato|avocado|berr|lemon|lime|pepper|carrot|celery|garlic|spinach|fruit|veg|cilantro|grape|orange|cucumber|broccoli|squash|kale|mushroom/i,'Produce'],
  [/chicken(?! bou| broth| stock)|beef|pork|turkey|bacon|sausage|fish|salmon|shrimp|ham|steak|ground/i,'Meat & Seafood'],
  [/bread|bun|bagel|tortilla|roll|muffin|pita/i,'Bakery'],
  [/chip|cookie|cracker|popcorn|candy|snack|granola|pretzel/i,'Snacks'],
  [/juice|soda|coffee|tea\b|water|drink|sparkling|gatorade/i,'Drinks'],
  [/eraser|paper towel|toilet|detergent|soap|trash bag|foil|wrap|sponge|clean|sticker|batter|bleach|dish|napkin|ziploc|bag/i,'Household'],
  [/shampoo|toothpaste|toothbrush|deodorant|lotion|razor|floss|vitamin/i,'Personal Care'],
  [/rice|pasta|flour|sugar|oil|sauce|syrup|seasoning|spice|salt|bouillon|bouion|broth|stock|cereal|oat|bean|can|peanut|honey|vinegar|shell|noodle|soup|ketchup|mustard|mayo|baking|yeast/i,'Pantry']];
function grocGuess(n){for(const[r,c]of GROC_GUESS)if(r.test(n))return c;return'Other';}
function grocItems(){return Object.values((state.groc&&state.groc.items)||{}).filter(i=>i&&i.name);}
function grocFind(name){const k=String(name).toLowerCase().trim();return grocItems().find(i=>i.name.toLowerCase().trim()===k);}
function grocNeed(){return grocItems().filter(i=>i.status==='need');}
function grocLow(){return grocItems().filter(i=>i.status==='low');}
function grocSave(item){
  state.groc=state.groc||{items:{}};state.groc.items=Object.assign({},state.groc.items,{[item.id]:item});
  const db=getDb();if(!db)return Promise.resolve();return db.ref('groceries/items/'+item.id).set(item).catch(e=>{console.error(e);toast('Failed to save','error');});
}
function grocUpsert(name,status){
  name=String(name||'').trim();if(!name)return null;const now=new Date().toISOString();
  const ex=grocFind(name);const it=ex?Object.assign({},ex,{status:status!==undefined?status:ex.status,updatedAt:now}):{id:genId(),name:name.charAt(0).toUpperCase()+name.slice(1),cat:grocGuess(name),status:status||'',updatedAt:now};
  grocSave(it);return it;
}
function grocSetStatus(id,status,noGot){const it=(state.groc.items||{})[id];if(!it)return;const u=Object.assign({},it,{status,updatedAt:new Date().toISOString()});if(status===''&&!noGot&&(it.status==='need'||it.status==='low')){u.lastGot=u.updatedAt;u.got=grocGotList(it).concat([u.updatedAt]).slice(-8);}grocSave(u);grocRefresh();}
function grocSetCat(id,cat){const it=(state.groc.items||{})[id];if(!it)return;grocSave(Object.assign({},it,{cat}));grocRefresh();}
function grocDelete(id){const it=(state.groc.items||{})[id];if(!it)return;if(!confirm(`Remove "${it.name}" from your grocery list completely?`))return;const items=Object.assign({},state.groc.items);delete items[id];state.groc.items=items;const db=getDb();if(db)db.ref('groceries/items/'+id).remove();grocRefresh();}
function grocRefresh(){if(state.mainView==='groceries')renderGroceries();if(document.getElementById('groc-modal'))renderGrocPicker();if(glanceOpen())renderGlance();if(storeOpen())renderStoreMode();}
function grocQuickAdd(where){const inp=document.getElementById('groc-add');if(!inp)return;const v=inp.value.trim();if(!v)return;v.split(',').map(s=>s.trim()).filter(Boolean).forEach(n=>grocUpsert(n,where||'need'));inp.value='';toast(`Added to ${where==='low'?'Running low':'Need now'}`,'success');grocRefresh();}
function openFridgePhoto(){const f=document.getElementById('gl-fridge-file');if(!f){toast('Camera not available','error');return;}f.value='';f.click();}
function fridgePhotoPicked(e){
  const file=(e&&e.target&&e.target.files&&e.target.files[0])||null;if(!file)return;
  fridgeCompress(file).then(async dataUrl=>{
    const hasKey=!!(state.geminiKey||'').trim();
    fridgeShowReview(dataUrl,[],hasKey?'Looking at the fridge…':'Type what’s missing. Add a Gemini key in Settings to auto-read the photo.');
    const res=await fridgeDetect(dataUrl);
    const items=res.items||[];
    let msg='Type what’s missing. Add a Gemini key in Settings to auto-read the photo.';
    if(hasKey&&res.error)msg=res.error;
    else if(hasKey&&items.length)msg='These look low or missing. Uncheck anything you already have.';
    else if(hasKey)msg='Nothing in this photo looks low. Type what you still need.';
    fridgeShowReview(dataUrl,items,msg);
  }).catch(err=>{console.error(err);toast('Couldn’t use that photo','error');});
}
function fridgeCompress(file){
  return new Promise((resolve,reject)=>{
    const img=new Image();const url=URL.createObjectURL(file);
    img.onload=()=>{
      const max=1024;let w=img.width,h=img.height;
      if(w>max||h>max){const s=Math.min(max/w,max/h);w=Math.round(w*s);h=Math.round(h*s);}
      const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(img,0,0,w,h);
      URL.revokeObjectURL(url);resolve(c.toDataURL('image/jpeg',0.72));
    };
    img.onerror=()=>{URL.revokeObjectURL(url);reject(new Error('image'));};
    img.src=url;
  });
}
function fridgeParseItems(txt){
  if(!txt)return null;
  let j;try{j=JSON.parse(txt);}catch(_){const m=String(txt).match(/\{[\s\S]*\}/);if(!m)return null;try{j=JSON.parse(m[0]);}catch(__){return null;}}
  const raw=j&&(j.items||j.Items);if(!Array.isArray(raw))return null;
  const seen=new Set(),items=[];
  raw.forEach(x=>{let n=String(x||'').trim().replace(/^[-*•\d.)\s]+/,'').slice(0,48);const k=n.toLowerCase();if(!n||seen.has(k))return;seen.add(k);items.push(n.charAt(0).toUpperCase()+n.slice(1));});
  return items;
}
function fridgeApiError(d){
  const s=String((d&&d.error&&(d.error.message||d.error.status))||'').replace(/\s+/g,' ').trim();
  if(/API key not valid|API_KEY_INVALID|PERMISSION_DENIED/i.test(s))return 'Gemini rejected the API key. Open Settings and save a current key from Google AI Studio.';
  if(/quota|RESOURCE_EXHAUSTED|rate limit/i.test(s))return 'Gemini is busy right now. Wait a minute and take the photo again, or type the items.';
  if(/not found|NOT_FOUND|is not supported|deprecated|shutdown/i.test(s))return 'The photo model is unavailable on this key. Try again in a moment, or type the items.';
  return s?s.slice(0,180):'Gemini could not read that photo.';
}
async function fridgeDetect(dataUrl){
  const key=(state.geminiKey||'').trim();if(!key)return {items:[],error:''};
  const b64=(dataUrl.split(',')[1]||'');if(!b64)return {items:[],error:'That photo came through empty. Try again.'};
  const known=grocItems().map(i=>i.name).filter(Boolean).slice(0,60);
  const weekIng=[];
  try{mealWeekDates().forEach(ds=>mealIngredients((state.meals&&state.meals.plan||{})[ds]).forEach(n=>{if(weekIng.indexOf(n)<0)weekIng.push(n);}));}catch(_){}
  const prompt='Look at this fridge or pantry photo for a family grocery list. List ONLY items that look missing, empty, or nearly gone — things to buy. Skip anything that looks well stocked. Use short common names (milk, eggs, butter).'
    +(known.length?' When an item matches this family’s list, use that name: '+known.join(', ')+'.':'')
    +(weekIng.length?' This week’s dinners still call for: '+weekIng.slice(0,40).join(', ')+'. Include those only if the photo shows them missing or low.':'')
    +' If nothing looks low, return an empty list.';
  const schema={type:'OBJECT',properties:{items:{type:'ARRAY',items:{type:'STRING'}}},required:['items']};
  const tries=[
    {model:'gemini-3.5-flash-lite',generationConfig:{maxOutputTokens:1024,responseMimeType:'application/json',responseSchema:schema,thinkingConfig:{thinkingLevel:'MINIMAL'}}},
    {model:'gemini-3.5-flash-lite',generationConfig:{maxOutputTokens:1024,responseMimeType:'application/json'}},
    {model:'gemini-2.5-flash',generationConfig:{temperature:0.2,maxOutputTokens:1024,responseMimeType:'application/json',thinkingConfig:{thinkingBudget:0}}}
  ];
  let last='Couldn’t read the photo. Type what’s missing.';
  for(const tryOf of tries){
    const body={contents:[{parts:[{inlineData:{mimeType:'image/jpeg',data:b64}},{text:prompt}]}],generationConfig:tryOf.generationConfig};
    try{
      const r=await fetch('https://generativelanguage.googleapis.com/v1beta/models/'+tryOf.model+':generateContent?key='+encodeURIComponent(key),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
      const d=await r.json().catch(()=>null);
      if(!r.ok||!d){console.warn('gemini',tryOf.model,d);last=fridgeApiError(d);continue;}
      if(d.promptFeedback&&d.promptFeedback.blockReason){last='Gemini blocked that photo. Type the items instead.';continue;}
      const parts=(((d.candidates||[])[0]||{}).content||{}).parts||[];
      const txt=parts.filter(p=>p&&p.text&&!p.thought).map(p=>p.text).join('');
      const items=fridgeParseItems(txt);
      if(items)return {items:items.slice(0,20),error:''};
      last='The photo was read, but no grocery list came back. Type what’s missing.';
    }catch(err){console.error('gemini',tryOf.model,err);last='Couldn’t reach Gemini. Check the connection, or type the items.';}
  }
  return {items:[],error:last};
}
function fridgePickHtml(picks){return picks.map(p=>`<label class="fridge-pick${p.on?' on':''}" id="${p.id}"><input type="checkbox"${p.on?' checked':''} onchange="fridgeTogglePick('${p.id}',this.checked)"> ${escHtml(p.name)}</label>`).join('');}
function fridgeShowReview(dataUrl,items,msg){
  const picks=(items||[]).map(n=>({id:'fp-'+genId(),name:n,on:true}));
  window._fridgePicks=picks;window._fridgeShot=dataUrl;
  const ex=document.getElementById('fridge-modal');
  if(ex){
    const img=ex.querySelector('.fridge-shot');if(img)img.src=dataUrl;
    const m=ex.querySelector('.fridge-msg');if(m)m.textContent=msg||'';
    const box=document.getElementById('fridge-picks');if(box)box.innerHTML=fridgePickHtml(picks);
    return;
  }
  document.body.insertAdjacentHTML('beforeend',`<div class="modal-overlay open gl-stay" id="fridge-modal" style="z-index:5100"><div class="modal" style="width:520px;max-width:96vw" onclick="event.stopPropagation()">
    <h3>🛒 Fridge photo</h3>
    <img class="fridge-shot" alt="Fridge" src="${dataUrl}">
    <div class="fridge-msg">${escHtml(msg||'')}</div>
    <div class="fridge-picks" id="fridge-picks">${fridgePickHtml(picks)}</div>
    <div class="form-group"><label>Add items</label><input type="text" id="fridge-extra" placeholder="milk, eggs, butter" onkeydown="if(event.key==='Enter'){event.preventDefault();fridgeAddTyped();}"></div>
    <div class="modal-actions"><button class="btn btn-ghost" onclick="closeFridgeModal()">Cancel</button><button class="btn btn-primary" onclick="fridgeCommit()">Add to Need now</button></div>
  </div></div>`);
  document.getElementById('fridge-modal').addEventListener('click',e=>{if(e.target.id==='fridge-modal')closeFridgeModal();});
}
function fridgeTogglePick(id,on){
  const p=(window._fridgePicks||[]).find(x=>x.id===id);if(!p)return;p.on=!!on;
  const lab=document.getElementById(id);if(lab)lab.classList.toggle('on',!!on);
}
function fridgeAddTyped(){
  const inp=document.getElementById('fridge-extra');if(!inp)return;
  const names=inp.value.split(/,|;|\band\b/i).map(s=>s.trim()).filter(Boolean);if(!names.length)return;
  names.forEach(n=>{window._fridgePicks=(window._fridgePicks||[]).concat([{id:'fp-'+genId(),name:n,on:true}]);});
  inp.value='';
  const box=document.getElementById('fridge-picks');if(box)box.innerHTML=fridgePickHtml(window._fridgePicks);
}
function fridgeCommit(){
  const picks=(window._fridgePicks||[]).filter(p=>p.on&&p.name);
  if(!picks.length){toast('Pick or type at least one item','error');return;}
  picks.forEach(p=>grocUpsert(p.name,'need'));
  closeFridgeModal();toast(`Added ${picks.length} to Need now`,'success');grocRefresh();
}
function closeFridgeModal(){const m=document.getElementById('fridge-modal');if(m)m.remove();window._fridgePicks=null;window._fridgeShot=null;if(typeof vkbHide==='function')vkbHide();}
// Old grocery tasks (assigned to "Groceries" or in the "Grocery List" list)
function legacyGroceryTasks(){const gl=state.lists.filter(l=>/grocer/i.test(l.name)).map(l=>l.id);return state.tasks.filter(t=>String(t.member)==='groceries'||(t.listId&&gl.includes(t.listId)));}
async function migrateGroceries(){
  const ts=legacyGroceryTasks();if(!ts.length)return;
  const open=ts.filter(t=>!t.completed).length;
  if(!confirm(`Move ${ts.length} grocery tasks into the grocery list?\n\n• ${open} open item${open!==1?'s':''} go to "Need now"\n• Checked-off items are kept in the full list so you can pick them again\n• The old tasks are archived in your database and removed from the task lists, so they're no longer assigned to anyone`))return;
  const db=getDb();if(!db)return;const byName=new Map();const now=new Date().toISOString();
  grocItems().forEach(i=>byName.set(i.name.toLowerCase().trim(),Object.assign({},i)));
  ts.slice().sort((a,b)=>String(a.createdAt).localeCompare(String(b.createdAt))).forEach(t=>{
    const name=String(t.title||'').trim();if(!name)return;const k=name.toLowerCase();
    let it=byName.get(k);if(!it){it={id:genId(),name:name.charAt(0).toUpperCase()+name.slice(1),cat:grocGuess(name),status:'',updatedAt:now};byName.set(k,it);}
    if(!t.completed)it.status='need';
  });
  const updates={};byName.forEach(it=>{updates['groceries/items/'+it.id]=it;});
  ts.forEach(t=>{updates['archive/groceryTasks/'+t.id]=t;updates['tasks/'+t.id]=null;});
  try{await db.ref().update(updates);toast(`🛒 Moved ${ts.length} grocery tasks · ${byName.size} items in your list`,'success');}catch(e){console.error(e);toast('Move failed — nothing was changed','error');}
}
function grocRowHtml(it,where){
  const other=where==='need'?'low':'need';
  return`<div class="groc-row"><button class="groc-check" onclick="grocSetStatus('${it.id}','')" title="Got it" aria-label="Got ${escHtml(it.name)}"></button><div class="groc-name"><div>${escHtml(it.name)}</div><span>${escHtml(it.cat||'Other')}</span></div><button class="groc-move" onclick="grocSetStatus('${it.id}','${other}')">${where==='need'?'→ Low':'→ Need'}</button><button class="groc-x" onclick="grocSetStatus('${it.id}','',true)" aria-label="Remove from this list">×</button></div>`;
}
function grocColumnHtml(title,where,items,hint){
  const sorted=items.slice().sort((a,b)=>(GROC_CATS.indexOf(a.cat)-GROC_CATS.indexOf(b.cat))||a.name.localeCompare(b.name));
  return`<section class="groc-col ${where}"><div class="groc-col-h"><h3>${title}</h3><span class="groc-count">${items.length}</span></div>${sorted.length?sorted.map(i=>grocRowHtml(i,where)).join(''):`<div class="groc-empty">${hint}</div>`}<button class="groc-pick-btn" onclick="openGrocPicker('${where}')">＋ Pick from full list</button></section>`;
}
function renderGroceries(){
  state.mainView='groceries';state.currentListId=null;
  document.getElementById('view-tabs').style.display='none';
  document.getElementById('topbar-title').textContent='Groceries';
  document.getElementById('topbar-color').style.background='var(--accent)';
  const need=grocNeed(),low=grocLow(),all=grocItems();const legacy=legacyGroceryTasks();
  let html=`<div class="groc-head"><div><div class="groc-title">Groceries</div><div class="groc-sub">${need.length} needed now · ${low.length} running low · ${all.length} items in the full list</div></div><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn btn-primary btn-sm" onclick="openStoreMode()"${(need.length||low.length)?'':' disabled style="opacity:.5;cursor:default"'}>🛍 Store${need.length?` (${need.length})`:''}</button><button class="btn btn-ghost btn-sm" onclick="openGrocPicker('need')">📋 Full list</button></div></div>`;
  if(legacy.length)html+=`<div class="groc-migrate"><div><b>${legacy.length} grocery items are still saved as tasks</b> (some assigned to people). Move them into this list so they're just groceries.</div><button class="btn btn-primary btn-sm" onclick="migrateGroceries()">Move them now</button></div>`;
  html+=`<div class="add-task-bar groc-add-bar"><span aria-hidden="true">🛒</span><input type="text" id="groc-add" placeholder="Add an item — e.g. milk, eggs, bread" onkeydown="if(event.key==='Enter')grocQuickAdd('need')"><button class="btn btn-primary btn-sm" onclick="grocQuickAdd('need')">Need now</button><button class="btn btn-ghost btn-sm" onclick="grocQuickAdd('low')">Running low</button></div>`;
  html+=grocPredictHtml();
  html+=`<div class="groc-cols">${grocColumnHtml('Need now','need',need,'Nothing needed right now.')}${grocColumnHtml('Running low','low',low,'Nothing running low.')}</div>`;
  document.getElementById('main-content').innerHTML=html;
}
// Full-list picker (shared by Groceries and the meal ingredient picker)
var grocPick={where:'need',q:'',cat:'',mode:'list'};
function openGrocPicker(where,mode){
  grocPick={where:where||'need',q:'',cat:'',mode:mode||'list'};
  const ex=document.getElementById('groc-modal');if(ex)ex.remove();
  document.body.insertAdjacentHTML('beforeend',`<div class="modal-overlay open" id="groc-modal" style="z-index:${mode==='meal'?2100:2000}"><div class="modal groc-modal"><div class="groc-modal-h"><h3>${mode==='meal'?'Add ingredients from your grocery list':'Full grocery list'}</h3><button class="icon-btn" onclick="closeGrocPicker()" aria-label="Close">✕</button></div>
    <input type="text" id="groc-q" class="groc-q" placeholder="Search or type a new item…" oninput="grocPick.q=this.value;renderGrocPicker()" onkeydown="if(event.key==='Enter')grocPickEnter()">
    <div class="groc-cats" id="groc-cats"></div><div class="groc-list" id="groc-list"></div>
    <div class="modal-actions"><button class="btn btn-primary" onclick="closeGrocPicker()">Done</button></div></div></div>`);
  document.getElementById('groc-modal').addEventListener('click',e=>{if(e.target.id==='groc-modal'&&window._downEl===e.target)closeGrocPicker();});
  renderGrocPicker();
}
function closeGrocPicker(){const m=document.getElementById('groc-modal');if(m)m.remove();if(grocPick.mode==='meal')renderMealIngredients();else if(typeof vkbHide==='function')vkbHide();}
function grocPickEnter(){const q=grocPick.q.trim();if(!q)return;const ex=grocFind(q);if(grocPick.mode==='meal'){mealIngToggle(ex?ex.name:q,true);if(!ex)grocUpsert(q,'');}else{grocUpsert(q,grocPick.where);}grocPick.q='';const i=document.getElementById('groc-q');if(i)i.value='';renderGrocPicker();}
function grocPickCat(c){grocPick.cat=grocPick.cat===c?'':c;renderGrocPicker();}
function renderGrocPicker(){
  const cats=document.getElementById('groc-cats'),list=document.getElementById('groc-list');if(!cats||!list)return;
  const all=grocItems();const q=grocPick.q.toLowerCase().trim();
  const used=GROC_CATS.filter(c=>all.some(i=>(i.cat||'Other')===c));
  cats.innerHTML=`<button class="groc-cat ${!grocPick.cat?'on':''}" onclick="grocPickCat('')">All</button>`+used.map(c=>`<button class="groc-cat ${grocPick.cat===c?'on':''}" onclick="grocPickCat('${c}')">${c}</button>`).join('');
  let items=all.filter(i=>(!q||i.name.toLowerCase().includes(q))&&(!grocPick.cat||(i.cat||'Other')===grocPick.cat));
  items.sort((a,b)=>(GROC_CATS.indexOf(a.cat||'Other')-GROC_CATS.indexOf(b.cat||'Other'))||a.name.localeCompare(b.name));
  let html='';
  if(q&&!grocFind(q))html+=`<button class="groc-new" onclick="grocPickEnter()">＋ Add “${escHtml(grocPick.q.trim())}” as a new item${grocPick.mode==='meal'?'':' to '+(grocPick.where==='low'?'Running low':'Need now')}</button>`;
  let cur='';
  items.forEach(i=>{
    const c=i.cat||'Other';if(c!==cur){cur=c;html+=`<div class="groc-sec">${c}</div>`;}
    if(grocPick.mode==='meal'){const sel=mealDraft&&mealDraft.ingredients.some(x=>x.toLowerCase()===i.name.toLowerCase());
      html+=`<div class="groc-pick-row"><span class="nm">${escHtml(i.name)}</span><button class="groc-tog ${sel?'on':''}" onclick="mealIngToggle(${JSON.stringify(i.name).replace(/"/g,'&quot;')});renderGrocPicker()">${sel?'✓ Added':'＋ Add'}</button></div>`;}
    else html+=`<div class="groc-pick-row"><span class="nm">${escHtml(i.name)}</span><select class="groc-catsel" onchange="grocSetCat('${i.id}',this.value)" aria-label="Category for ${escHtml(i.name)}">${GROC_CATS.map(x=>`<option${x===c?' selected':''}>${x}</option>`).join('')}</select><button class="groc-tog ${i.status==='need'?'on need':''}" onclick="grocSetStatus('${i.id}','${i.status==='need'?'':'need'}')">Need</button><button class="groc-tog ${i.status==='low'?'on low':''}" onclick="grocSetStatus('${i.id}','${i.status==='low'?'':'low'}')">Low</button><button class="groc-del" onclick="grocDelete('${i.id}')" aria-label="Delete ${escHtml(i.name)}">🗑</button></div>`;
  });
  if(!items.length&&!q)html+=`<div class="groc-empty">Your full list is empty. Type an item above to add it.</div>`;
  list.innerHTML=html;
}

// ══════════════════════════════════════
// MEAL PLAN + FREEZER MEALS (ingredients come from the grocery list)
// Firebase: meals/plan/{date}, meals/library/{key}, meals/freezer/{id}={id,name,qty,ingredients,note}
// ══════════════════════════════════════
var mealDraft=null;
function mealIngToggle(name,forceOn){if(!mealDraft)return;const k=String(name).toLowerCase();const i=mealDraft.ingredients.findIndex(x=>x.toLowerCase()===k);if(i>-1&&!forceOn)mealDraft.ingredients.splice(i,1);else if(i===-1)mealDraft.ingredients.push(String(name));renderMealIngredients();}
function mealIngAddTyped(){const inp=document.getElementById('ml-ing-add');if(!inp)return;inp.value.split(',').map(s=>s.trim()).filter(Boolean).forEach(n=>{const ex=grocFind(n);mealIngToggle(ex?ex.name:n,true);if(!ex)grocUpsert(n,'');});inp.value='';renderMealSuggest();}
function renderMealIngredients(){const el=document.getElementById('ml-ings');if(!el||!mealDraft)return;el.innerHTML=mealDraft.ingredients.length?mealDraft.ingredients.map(n=>`<span class="ing-chip">${escHtml(n)}<button onclick="mealIngToggle(${JSON.stringify(n).replace(/"/g,'&quot;')})" aria-label="Remove ${escHtml(n)}">×</button></span>`).join(''):'<span class="ing-none">No ingredients yet — pick from your grocery list below.</span>';renderMealSuggest();}
function renderMealSuggest(){const el=document.getElementById('ml-suggest');const inp=document.getElementById('ml-ing-add');if(!el||!inp||!mealDraft)return;const q=inp.value.toLowerCase().trim();if(!q){el.innerHTML='';return;}
  const hits=grocItems().filter(i=>i.name.toLowerCase().includes(q)&&!mealDraft.ingredients.some(x=>x.toLowerCase()===i.name.toLowerCase())).slice(0,8);
  el.innerHTML=hits.map(i=>`<button type="button" onclick="mealIngToggle(${JSON.stringify(i.name).replace(/"/g,'&quot;')},true);document.getElementById('ml-ing-add').value='';renderMealSuggest()">${escHtml(i.name)}</button>`).join('');}
function mealEditorHtml(title,extra){
  return`<div class="form-group"><label>Ingredients</label><div class="ing-chips" id="ml-ings"></div>
    <div class="ing-add-row"><input type="text" id="ml-ing-add" placeholder="Type to search your grocery list…" oninput="renderMealSuggest()" onkeydown="if(event.key==='Enter'){event.preventDefault();mealIngAddTyped();}"><button type="button" class="btn btn-ghost btn-sm" onclick="mealIngAddTyped()">Add</button><button type="button" class="btn btn-ghost btn-sm" onclick="openGrocPicker('need','meal')">📋 Grocery list</button></div>
    <div class="ing-suggest" id="ml-suggest"></div></div>${extra||''}`;
}
function openMealModal(ds){
  const ex=document.getElementById('meal-modal');if(ex)ex.remove();
  const plan=(state.meals&&state.meals.plan)||{};const lib=(state.meals&&state.meals.library)||{};const m=plan[ds]||{};
  mealDraft={ingredients:mealIngredients(m)};
  const label=new Date(ds+'T12:00:00').toLocaleDateString('en-US',{weekday:'long',month:'short',day:'numeric'});
  const picks=Object.keys(lib).map(k=>`<button type="button" onclick="mealPick('${k}')">${escHtml(lib[k].name)}</button>`).join('');
  const frz=Object.values((state.meals&&state.meals.freezer)||{}).filter(f=>f&&f.name&&(+f.qty||0)>0);
  const fpicks=frz.map(f=>`<button type="button" class="frz" onclick="useFreezerMeal('${f.id}','${ds}')">🧊 ${escHtml(f.name)} <small>×${f.qty}</small></button>`).join('');
  document.body.insertAdjacentHTML('beforeend',`<div class="modal-overlay open" id="meal-modal" style="z-index:2000"><div class="modal" style="width:540px">
    <h3>Dinner · ${escHtml(label)}</h3>
    ${picks?`<div class="form-group"><label>Saved meals</label><div class="meal-pick">${picks}</div></div>`:''}
    ${fpicks?`<div class="form-group"><label>From the freezer</label><div class="meal-pick">${fpicks}</div></div>`:''}
    <div class="form-group"><label for="ml-name">Meal</label><input type="text" id="ml-name" maxlength="60" placeholder="e.g. Tacos" value="${escHtml(m.name||'')}"></div>
    ${mealEditorHtml()}
    <label style="display:flex;align-items:center;gap:8px;font-size:.86rem;cursor:pointer"><input type="checkbox" id="ml-save" checked style="width:18px;height:18px"> Save to my meals for next time</label>
    <div class="modal-actions">${m.name?`<button class="btn btn-ghost" style="color:var(--accent2);margin-right:auto" onclick="clearMeal('${ds}')">Clear day</button>`:''}<button class="btn btn-ghost" onclick="closeMealModal()">Cancel</button><button class="btn btn-primary" onclick="saveMeal('${ds}')">Save</button></div>
  </div></div>`);
  document.getElementById('meal-modal').addEventListener('click',e=>{if(e.target.id==='meal-modal'&&window._downEl===e.target)closeMealModal();});
  renderMealIngredients();
}
function closeMealModal(){const m=document.getElementById('meal-modal');if(m)m.remove();mealDraft=null;if(typeof vkbHide==='function')vkbHide();}
function mealPick(k){const lib=(state.meals&&state.meals.library)||{};const m=lib[k];if(!m)return;document.getElementById('ml-name').value=m.name||'';mealDraft.ingredients=mealIngredients(m);renderMealIngredients();}
function saveMeal(ds){
  const name=document.getElementById('ml-name').value.trim();if(!name){toast('Enter a meal name','error');return;}
  const ingredients=(mealDraft&&mealDraft.ingredients)||[];
  const keep=document.getElementById('ml-save').checked;const db=getDb();if(!db)return;
  ingredients.forEach(n=>{if(!grocFind(n))grocUpsert(n,'');});
  db.ref('meals/plan/'+ds).set({name,ingredients}).catch(e=>{console.error(e);toast('Failed to save','error');});
  if(keep)db.ref('meals/library/'+mealKey(name)).set({name,ingredients}).catch(e=>console.error(e));
  closeMealModal();toast('Dinner planned!','success');
}
async function addMealsToGroceries(keys,fromFreezer){
  const src=fromFreezer?((state.meals&&state.meals.freezer)||{}):((state.meals&&state.meals.plan)||{});
  const names=new Map();keys.forEach(k=>{const m=src[k];if(!m)return;mealIngredients(m).forEach(i=>{const lk=i.toLowerCase().trim();if(!names.has(lk))names.set(lk,i);});});
  let added=0,already=0;
  names.forEach(n=>{const ex=grocFind(n);if(ex&&ex.status==='need'){already++;return;}grocUpsert(ex?ex.name:n,'need');added++;});
  toast(added?`🛒 ${added} item${added!==1?'s':''} added to Need now${already?` (${already} already there)`:''}`:(already?'Everything is already on Need now':'No ingredients to add'),added?'success':'info');
  grocRefresh();
}
// Freezer meals
function openFreezerModal(id){
  const ex=document.getElementById('meal-modal');if(ex)ex.remove();
  const f=id?((state.meals&&state.meals.freezer)||{})[id]||{}:{};
  mealDraft={ingredients:mealIngredients(f)};
  document.body.insertAdjacentHTML('beforeend',`<div class="modal-overlay open" id="meal-modal" style="z-index:2000"><div class="modal" style="width:540px">
    <h3>${id?'Edit frozen meal':'Add a frozen meal'}</h3>
    <div class="row-2"><div class="form-group"><label for="fz-name">Meal</label><input type="text" id="fz-name" maxlength="60" placeholder="e.g. Lasagna" value="${escHtml(f.name||'')}"></div>
    <div class="form-group"><label for="fz-qty">How many in the freezer</label><div class="qty-row"><button type="button" class="icon-btn" onclick="const q=document.getElementById('fz-qty');q.value=Math.max(0,(+q.value||0)-1)">−</button><input type="number" id="fz-qty" min="0" value="${f.qty!=null?f.qty:1}"><button type="button" class="icon-btn" onclick="const q=document.getElementById('fz-qty');q.value=(+q.value||0)+1">+</button></div></div></div>
    ${mealEditorHtml('',`<div class="form-group"><label for="fz-note">Note</label><input type="text" id="fz-note" maxlength="80" placeholder="e.g. Bake 375° for 45 min" value="${escHtml(f.note||'')}"></div>`)}
    <div class="modal-actions">${id?`<button class="btn btn-ghost" style="color:var(--accent2);margin-right:auto" onclick="deleteFreezerMeal('${id}')">Remove</button>`:''}<button class="btn btn-ghost" onclick="closeMealModal()">Cancel</button><button class="btn btn-primary" onclick="saveFreezerMeal('${id||''}')">Save</button></div>
  </div></div>`);
  document.getElementById('meal-modal').addEventListener('click',e=>{if(e.target.id==='meal-modal'&&window._downEl===e.target)closeMealModal();});
  renderMealIngredients();
}
function saveFreezerMeal(id){
  const name=document.getElementById('fz-name').value.trim();if(!name){toast('Enter a meal name','error');return;}
  const qty=Math.max(0,parseInt(document.getElementById('fz-qty').value,10)||0);const note=document.getElementById('fz-note').value.trim();
  const ingredients=(mealDraft&&mealDraft.ingredients)||[];ingredients.forEach(n=>{if(!grocFind(n))grocUpsert(n,'');});
  const fid=id||genId();const db=getDb();if(!db)return;
  db.ref('meals/freezer/'+fid).set({id:fid,name,qty,ingredients,note}).catch(e=>{console.error(e);toast('Failed to save','error');});
  closeMealModal();toast(id?'Frozen meal updated':'Frozen meal added 🧊','success');
}
function freezerQty(id,delta){const f=((state.meals&&state.meals.freezer)||{})[id];if(!f)return;const db=getDb();if(db)db.ref('meals/freezer/'+id+'/qty').set(Math.max(0,(+f.qty||0)+delta));}
function deleteFreezerMeal(id){if(!confirm('Remove this frozen meal?'))return;const db=getDb();if(db)db.ref('meals/freezer/'+id).remove();closeMealModal();}
function useFreezerMeal(id,ds){
  const f=((state.meals&&state.meals.freezer)||{})[id];if(!f)return;const db=getDb();if(!db)return;
  db.ref('meals/plan/'+ds).set({name:f.name,ingredients:mealIngredients(f),freezer:true});
  db.ref('meals/freezer/'+id+'/qty').set(Math.max(0,(+f.qty||0)-1));
  closeMealModal();toast(`🧊 ${escHtml(f.name)} planned for ${formatDate(ds)}`,'success');
}
function openFreezerUse(id){
  const ex=document.getElementById('meal-modal');if(ex)ex.remove();const f=((state.meals&&state.meals.freezer)||{})[id];if(!f)return;
  const days=[];for(let i=0;i<7;i++){const d=new Date();d.setDate(d.getDate()+i);days.push(nlDateStr(d));}
  const plan=(state.meals&&state.meals.plan)||{};
  document.body.insertAdjacentHTML('beforeend',`<div class="modal-overlay open" id="meal-modal" style="z-index:2000"><div class="modal" style="width:440px"><h3>🧊 ${escHtml(f.name)} — which night?</h3>
    <div class="frz-days">${days.map((ds,i)=>{const d=new Date(ds+'T12:00:00');const cur=plan[ds]&&plan[ds].name;return`<button class="frz-day" onclick="useFreezerMeal('${id}','${ds}')"><b>${i===0?'Tonight':i===1?'Tomorrow':d.toLocaleDateString('en-US',{weekday:'long'})}</b><span>${d.toLocaleDateString('en-US',{month:'short',day:'numeric'})}${cur?' · replaces '+escHtml(cur):''}</span></button>`;}).join('')}</div>
    <div class="modal-actions"><button class="btn btn-ghost" onclick="closeMealModal()">Cancel</button></div></div></div>`);
  document.getElementById('meal-modal').addEventListener('click',e=>{if(e.target.id==='meal-modal'&&window._downEl===e.target)closeMealModal();});
}
function renderMeals(){
  state.mainView='meals';
  document.getElementById('view-tabs').style.display='none';
  document.getElementById('topbar-title').textContent='Meal Plan';
  document.getElementById('topbar-color').style.background='var(--accent)';
  const plan=(state.meals&&state.meals.plan)||{};const lib=(state.meals&&state.meals.library)||{};const frz=(state.meals&&state.meals.freezer)||{};
  const days=mealWeekDates();const today=todayStr();
  const weekIng=new Set();days.forEach(ds=>mealIngredients(plan[ds]).forEach(i=>weekIng.add(i.toLowerCase())));
  const first=new Date(days[0]+'T12:00:00'),last=new Date(days[6]+'T12:00:00');
  const range=first.toLocaleDateString('en-US',{month:'short',day:'numeric'})+' – '+last.toLocaleDateString('en-US',{month:'short',day:'numeric'});
  let html=`<div class="meal-head"><div class="mh-title"><div style="font-family:'Outfit',sans-serif;font-size:1.6rem">Dinners this week</div><div style="font-size:.8rem;color:var(--text3)">${range} · tap a day to plan it</div></div>
    <button class="icon-btn" onclick="mealWeekShift(-1)" aria-label="Previous week">‹</button><button class="icon-btn" onclick="mealWeekShift(1)" aria-label="Next week">›</button><button class="btn btn-ghost btn-sm" onclick="mealWeekShift(0)">This week</button>
    <button class="btn btn-ghost btn-sm" onclick="openDinnerIdeas()">✨ Dinner ideas</button><button class="btn btn-ghost btn-sm" onclick="shopNextDinners(true)">🍽 Next 2 nights${dinnerShopNames().length?` (${dinnerShopNames().length})`:''}</button><button class="btn btn-primary btn-sm" onclick="addMealsToGroceries(mealWeekDates())"${weekIng.size?'':' disabled style="opacity:.5;cursor:default"'}>🛒 Add week to Groceries${weekIng.size?` (${weekIng.size})`:''}</button></div><div class="meal-week">`;
  days.forEach(ds=>{
    const d=new Date(ds+'T12:00:00');const m=plan[ds];const ing=mealIngredients(m);
    html+=`<div class="meal-day ${ds===today?'today':''}" onclick="openMealModal('${ds}')"><div class="meal-dow">${d.toLocaleDateString('en-US',{weekday:'short'})}</div><div class="meal-date">${d.getDate()}</div>${m&&m.name?`<div class="meal-name">${m.freezer?'🧊 ':''}${escHtml(m.name)}</div><div class="meal-ing">${ing.length} ingredient${ing.length!==1?'s':''}</div>${ing.length?`<button class="meal-add" onclick="event.stopPropagation();addMealsToGroceries(['${ds}'])">🛒 Add to list</button>`:''}`:'<div class="meal-empty">+ Plan dinner</div>'}</div>`;
  });
  html+='</div>';
  // Freezer meals
  const fz=Object.values(frz).filter(f=>f&&f.name).sort((a,b)=>a.name.localeCompare(b.name));
  const total=fz.reduce((a,f)=>a+(+f.qty||0),0);
  html+=`<div class="meal-head" style="margin-top:24px"><div class="mh-title"><div style="font-family:'Outfit',sans-serif;font-size:1.35rem">🧊 Freezer meals</div><div style="font-size:.8rem;color:var(--text3)">${total} meal${total!==1?'s':''} ready in the freezer · tap one to plan it for a night</div></div><button class="btn btn-primary btn-sm" onclick="openFreezerModal()">+ Add frozen meal</button></div>`;
  html+=`<div class="frz-grid">${fz.map(f=>{const ing=mealIngredients(f);return`<div class="frz-card ${(+f.qty||0)===0?'empty':''}"><div class="frz-top"><div class="frz-name" onclick="openFreezerModal('${f.id}')">${escHtml(f.name)}</div><button class="frz-edit" onclick="openFreezerModal('${f.id}')" aria-label="Edit ${escHtml(f.name)}">✏️</button></div>${f.note?`<div class="frz-note">${escHtml(f.note)}</div>`:''}<div class="frz-meta">${ing.length} ingredient${ing.length!==1?'s':''}</div><div class="frz-bottom"><div class="qty-row sm"><button class="icon-btn" onclick="freezerQty('${f.id}',-1)" aria-label="One fewer">−</button><span class="frz-qty">${+f.qty||0}</span><button class="icon-btn" onclick="freezerQty('${f.id}',1)" aria-label="One more">+</button></div>${(+f.qty||0)>0?`<button class="btn btn-ghost btn-sm" onclick="openFreezerUse('${f.id}')">🍽 Use</button>`:ing.length?`<button class="btn btn-ghost btn-sm" onclick="addMealsToGroceries(['${f.id}'],true)">🛒 Restock</button>`:''}</div></div>`;}).join('')}<button class="frz-card frz-add" onclick="openFreezerModal()">＋ Add frozen meal</button></div>`;
  const libKeys=Object.keys(lib);
  html+=`<div class="meal-lib"><div class="section-title">Saved meals (${libKeys.length})</div>${libKeys.length?`<div class="meal-lib-list">${libKeys.sort((a,b)=>String(lib[a].name).localeCompare(String(lib[b].name))).map(k=>`<span class="meal-lib-chip">${escHtml(lib[k].name)} <small>${mealIngredients(lib[k]).length} items</small><button onclick="deleteSavedMeal('${k}')" aria-label="Remove ${escHtml(lib[k].name)} from saved meals">×</button></span>`).join('')}</div>`:'<div style="font-size:.82rem;color:var(--text3)">Meals you plan are saved here so you can reuse them with one tap.</div>'}</div>`;
  document.getElementById('main-content').innerHTML=html;
}
