/* مطبخ دودو — كود الإدارة الحساس. لا يُحمَّل في صفحة العميل أبدًا.
   الحالة الحساسة (طلبات/تكاليف/مخزون/مبيعات/موظفون) لا تُقرأ من التخزين
   إلا بعد نجاح تسجيل الدخول. */
let adminUnlocked=false,adminTimer=null;
/* Admin tabs: filter admin sections by heading */
const ADM_TAB_MAP=[["items",["الأسعار والتكلفة","التكلفة والربح","الأسعار والتوفر","الأصناف"]],["stock",["المخزن"]],["orders",["الطلبات وحالتها"]],["sales",["تسجيل مبيعات","التقارير"]],["settings",["بيانات المطعم","المواعيد","عرض اليوم","المزامنة","آراء العملاء","الموظفين","نسخة احتياطية","ثيم المناسبات"]]];
let admTab="items";
function admApplyTab(){
  document.querySelectorAll(".admTabs button").forEach(b=>{b.classList.toggle("on",b.dataset.tab===admTab);
    if(b.dataset.tab===admTab&&b.scrollIntoView)b.scrollIntoView({block:"nearest",inline:"nearest"})});
  document.querySelectorAll("#sheet .adm-sec").forEach(sec=>{
    const h=(sec.querySelector("h3")?.textContent||"");
    let tab="settings";
    for(const [t,keys] of ADM_TAB_MAP){if(keys.some(k=>h.includes(k))){tab=t;break}}
    sec.style.display=(sec.classList.contains("adm-savebar")||tab===admTab)?"":"none"; /* شريط الحفظ ظاهر في كل التبويبات */
  });
}
function admSetTab(t){if(typeof adminUnlocked==="undefined"||!adminUnlocked)return;admTab=t;admApplyTab();window.scrollTo({top:0});if((t==="orders"||t==="sales")&&typeof sbLoadOrders==="function")Promise.all([sbLoadOrders(),sbSyncAdminState(),sbLoadInventorySales()]).then(()=>{if(adminUnlocked)renderAdmin()})}
function admSearchHtml(kind,ph){return '<div class="admSearch"><span aria-hidden="true">🔍</span><input type="search" id="admSearch-'+kind+'" placeholder="'+ph+'" aria-label="'+ph+'" autocomplete="off" oninput="admFilterSearch(\''+kind+'\')"><button type="button" class="admSearchClear" id="admSearchClear-'+kind+'" aria-label="مسح البحث" style="display:none" onclick="admClearSearch(\''+kind+'\')">×</button></div><div class="admSearchCount" id="admSearchCount-'+kind+'"></div>'}
function admFilterSearch(kind){
  const inp=document.getElementById("admSearch-"+kind);if(!inp)return;
  const words=normSearch(inp.value).split(" ").filter(Boolean);
  const rows=[...document.querySelectorAll('[data-adm-search="'+kind+'"]')];
  let shown=0;
  rows.forEach(r=>{const ok=!words.length||words.every(w=>(r.dataset.search||"").includes(w));r.style.display=ok?"":"none";if(ok)shown++});
  const empty=document.getElementById("admSearchEmpty-"+kind);if(empty)empty.style.display=shown?"none":"";
  const count=document.getElementById("admSearchCount-"+kind);if(count)count.textContent=words.length?("ظاهر "+shown+" من "+rows.length):"";
  const clear=document.getElementById("admSearchClear-"+kind);if(clear)clear.style.display=inp.value?"":"none";
}
function admClearSearch(kind){const inp=document.getElementById("admSearch-"+kind);if(inp){inp.value="";admFilterSearch(kind);inp.focus()}}
let orders=[],staff=[],inventory={},manualSales=[],deletedSaleIds=[],saleDateMoves={};
let itemCosts={},itemCostAt={},costDeletes={},stockClaims={},staffDeletes={},reviewDeletes={};
let clearedOrdersBefore="",clearedRemoteOrderIds=[],visitsBaseline=0,visitsRemote=null,inventoryBaselineAt="";
let adminStateLoaded=false;
function isClearedOrderDate(d){return !!(clearedOrdersBefore&&d&&String(d)<=clearedOrdersBefore)}
function applyClearedOrders(){const before=orders.length;orders=orders.filter(o=>!isClearedOrderDate(o.date)&&!(o.remoteId&&clearedRemoteOrderIds.includes(o.remoteId)));if(orders.length!==before)store.set("orders",orders);return orders.length!==before}
const _safeNum=(v,max)=>{const n=+v;return Number.isFinite(n)?Math.max(0,Math.min(max||10000000,n)):0};
function sanitizeStoredOrder(o){if(!o||typeof o!=="object")return null;return{...o,remoteId:o.remoteId?String(o.remoteId):undefined,code:String(o.code||"").slice(0,40),num:Math.min(999999,_safeNum(o.num,999999)),date:o.date||new Date().toISOString(),name:String(o.name||"").slice(0,120),phone:String(o.phone||"").replace(/[^0-9+]/g,"").slice(0,20),address:String(o.address||"").slice(0,500),notes:String(o.notes||"").slice(0,2000),lines:(Array.isArray(o.lines)?o.lines:[]).slice(0,100).map(l=>({id:Number.isInteger(+l?.id)?+l.id:null,name:String(l?.name||"صنف").slice(0,120),category:String(l?.category||"").slice(0,80),price:_safeNum(l?.price,1000000),qty:Math.min(999,_safeNum(l?.qty,999)),spice:l?.spice==="حار"?"حار":"بارد",note:String(l?.note||"").slice(0,200),extras:(Array.isArray(l?.extras)?l.extras:[]).slice(0,20).map(x=>String(x).slice(0,120)),extraIds:(Array.isArray(l?.extraIds)?l.extraIds:[]).slice(0,20).map(Number).filter(Number.isInteger),total:_safeNum(l?.total)})),sub:_safeNum(o.sub??o.total),fee:0,total:_safeNum(o.total),status:normalizeStatus(o.status)}}
function sanitizeManualSale(x){if(!x||typeof x!=="object"||!x.id)return null;return{id:String(x.id).slice(0,80),itemId:Number.isInteger(+x.itemId)?+x.itemId:null,name:String(x.name||"صنف").slice(0,120),qty:Math.min(100000,_safeNum(x.qty,100000)),amount:_safeNum(x.amount),note:String(x.note||"").slice(0,200),date:x.date||new Date().toISOString(),source:"manual",synced:!!x.synced,stockDeductedQty:x.stockDeductedQty==null?undefined:Math.min(100000,_safeNum(x.stockDeductedQty,100000))}}
function sanitizeReview(r){if(!r||typeof r!=="object")return null;const clean={name:String(r.name||"عميل").slice(0,80),stars:Math.max(0,Math.min(5,Math.round(+r.stars)||0)),text:String(r.text||"").slice(0,500),ok:!!r.ok};clean.id=String(r.id||("rev-"+saleHash(JSON.stringify([clean.name,clean.stars,clean.text])))).slice(0,80);clean.updatedAt=String(r.updatedAt||"").slice(0,40);return clean}
function sanitizeStaffMember(x){if(!x||typeof x!=="object")return null;return{id:String(x.id||("staff-"+Math.random().toString(16).slice(2))).slice(0,80),name:String(x.name||"").slice(0,80),role:String(x.role||"").slice(0,80),pinHash:String(x.pinHash||"").slice(0,300),updatedAt:String(x.updatedAt||"").slice(0,40)}}
function loadAdminState(){
  if(adminStateLoaded)return;adminStateLoaded=true;
  orders=(store.get("orders",[])||[]).map(sanitizeStoredOrder).filter(Boolean);staff=(store.get("staff",[])||[]).map(sanitizeStaffMember).filter(Boolean);
  clearedOrdersBefore=store.get("clearedOrdersBefore","")||"";
  clearedRemoteOrderIds=store.get("clearedRemoteOrderIds",[])||[];
  inventory=store.get("inventory",{})||{};manualSales=(store.get("manualSales",[])||[]).map(sanitizeManualSale).filter(Boolean);
  deletedSaleIds=store.get("deletedSaleIds",[]);saleDateMoves=store.get("saleDateMoves",{})||{};
  itemCosts=store.get("itemCosts",{})||{};itemCostAt=store.get("itemCostAt",{})||{};
  costDeletes=store.get("costDeletes",{})||{};stockClaims=store.get("stockClaims",{})||{};staffDeletes=store.get("staffDeletes",{})||{};reviewDeletes=store.get("reviewDeletes",{})||{};
  if(!Object.keys(itemCosts).length){const bak=store.get("itemCostsBak",{})||{};if(Object.keys(bak).length){itemCosts=bak;store.set("itemCosts",itemCosts)}}
  inventoryBaselineAt=store.get("inventoryBaselineAt","");
  if(!inventoryBaselineAt){inventoryBaselineAt=new Date().toISOString();store.set("inventoryBaselineAt",inventoryBaselineAt)}
  visitsRemote=store.get("visitsRemote",null);visitsBaseline=store.get("visitsBaseline",0);
  const allReviews=store.get("reviews",[]);
  if(Array.isArray(allReviews)&&allReviews.length)reviews=allReviews.map(sanitizeReview).filter(Boolean);
  applyClearedOrders();
  const own=store.get("customerOrders",[]);
  if(Array.isArray(own))for(const o of own){
    if(o&&!orders.some(x=>x.remoteId===o.remoteId||(o.code&&x.code===o.code)))orders.unshift(o);
  }
  orders.sort((a,b)=>new Date(b.date)-new Date(a.date));
}
const saveAllPublic=saveAll;
function saveAllAdmin(){
  saveAllPublic();
  if(!adminStateLoaded)return;
  store.set("itemCosts",itemCosts);store.set("itemCostAt",itemCostAt);store.set("costDeletes",costDeletes);
  if(Object.keys(itemCosts).length)store.set("itemCostsBak",itemCosts);
  store.set("orders",orders);store.set("reviews",reviews);store.set("staff",staff);
  store.set("inventory",inventory);store.set("manualSales",manualSales);
  store.set("deletedSaleIds",deletedSaleIds);store.set("saleDateMoves",saleDateMoves);store.set("stockClaims",stockClaims);store.set("staffDeletes",staffDeletes);store.set("reviewDeletes",reviewDeletes);
}

/* بوابة إدارة حقيقية: Supabase Auth لحساب محمد فقط.
   قبل الدخول لا تُحمّل بيانات حساسة ولا تظهر التبويبات؛ وبعد الدخول
   كل طلبات الإدارة تحمل access_token الجلسة بدل المفتاح العام وحده. */
const ADMIN_USER_ID="0fb66804-f953-4069-9994-15f0b502c979";
const ADMIN_USERNAME="mohamed";
const ADMIN_EMAIL="www.amly1052@gmail.com";
const ADMIN_SESSION_KEY="dodo_admin_session";
let adminSession=null,adminSessionRefreshing=null;
function saveAdminSession(session){
  if(!session||!session.access_token||!session.user||session.user.id!==ADMIN_USER_ID){adminSession=null;try{localStorage.removeItem(ADMIN_SESSION_KEY)}catch(e){}return false}
  adminSession={access_token:session.access_token,refresh_token:session.refresh_token||"",expires_at:session.expires_at||Math.floor(Date.now()/1000)+(session.expires_in||3600),user:{id:session.user.id,email:session.user.email||""}};
  try{localStorage.setItem(ADMIN_SESSION_KEY,JSON.stringify(adminSession))}catch(e){}
  return true;
}
function loadAdminSession(){
  try{const raw=localStorage.getItem(ADMIN_SESSION_KEY);adminSession=raw?JSON.parse(raw):null}catch(e){adminSession=null}
  if(!adminSession||!adminSession.access_token||!adminSession.user||adminSession.user.id!==ADMIN_USER_ID){adminSession=null;try{localStorage.removeItem(ADMIN_SESSION_KEY)}catch(e){}}
  return adminSession;
}
function adminSessionFresh(){return !!(adminSession&&adminSession.access_token&&adminSession.user&&adminSession.user.id===ADMIN_USER_ID&&(+adminSession.expires_at||0)>Math.floor(Date.now()/1000)+60)}
async function authRequest(path,body,token){
  const ctl=new AbortController();const t=setTimeout(()=>ctl.abort(),15000);
  try{
    const r=await fetch(SUPABASE_URL+"/auth/v1/"+path,{method:"POST",signal:ctl.signal,headers:{apikey:SUPABASE_ANON_KEY,Authorization:"Bearer "+(token||SUPABASE_ANON_KEY),"Content-Type":"application/json"},body:body?JSON.stringify(body):undefined});
    const txt=await r.text();let data=null;try{data=txt?JSON.parse(txt):null}catch(e){}
    return {ok:r.ok,status:r.status,data};
  }finally{clearTimeout(t)}
}
async function refreshAdminSession(){
  if(adminSessionFresh())return true;
  if(!adminSession)loadAdminSession();
  if(adminSessionFresh())return true;
  if(!adminSession||!adminSession.refresh_token)return false;
  if(adminSessionRefreshing)return adminSessionRefreshing;
  adminSessionRefreshing=(async()=>{
    try{
      const r=await authRequest("token?grant_type=refresh_token",{refresh_token:adminSession.refresh_token});
      return r.ok&&saveAdminSession(r.data);
    }catch(e){return false}
    finally{adminSessionRefreshing=null}
  })();
  return adminSessionRefreshing;
}
function setAdminLoginMsg(msg){const el=document.getElementById("admLoginMsg");if(el)el.textContent=msg||""}
async function adminLogin(ev){
  if(ev)ev.preventDefault();
  const username=String(document.getElementById("admUsername")?.value||"").trim().toLowerCase();
  const password=String(document.getElementById("admPassword")?.value||"");
  const btn=document.getElementById("admLoginBtn");
  if(!username||!password){setAdminLoginMsg("اكتب اسم المستخدم والرقم السري الأول.");return false}
  if(username!==ADMIN_USERNAME){setAdminLoginMsg("اسم المستخدم أو الرقم السري غلط. راجعهم وجرّب تاني.");return false}
  if(btn){btn.disabled=true;btn.textContent="بيسجل الدخول…"}
  setAdminLoginMsg("");
  try{
    const r=await authRequest("token?grant_type=password",{email:ADMIN_EMAIL,password});
    if(!r.ok||!r.data||!r.data.access_token){
      setAdminLoginMsg(r.status===400||r.status===401?"اسم المستخدم أو الرقم السري غلط. راجعهم وجرّب تاني.":"ما قدرناش نسجل الدخول دلوقتي. جرّب تاني بعد شوية.");
      return false;
    }
    if(!saveAdminSession(r.data)){
      try{await authRequest("logout",null,r.data.access_token)}catch(e){}
      setAdminLoginMsg("الحساب ده مش حساب إدارة مطبخ دودو.");
      return false;
    }
    const pw=document.getElementById("admPassword");if(pw)pw.value="";
    unlockAdmin();
  }catch(e){
    setAdminLoginMsg("الاتصال قطع أثناء تسجيل الدخول. جرّب تاني.");
  }finally{
    if(btn){btn.disabled=false;btn.textContent="دخول الإدارة"}
  }
  return false;
}
sbAuthTokenProvider=async()=>{
  if(!adminUnlocked){sbAuthTokenProvider._token=SUPABASE_ANON_KEY;return SUPABASE_ANON_KEY}
  if(!(await refreshAdminSession())){lockAdmin(false);return null}
  sbAuthTokenProvider._token=adminSessionFresh()?adminSession.access_token:SUPABASE_ANON_KEY;
  return sbAuthTokenProvider._token;
};
window.__dodoAdminUnlocked=()=>adminUnlocked;
window.__dodoRecordOwnOrder=o=>{
  if(!adminUnlocked||!adminStateLoaded)return;
  if(!orders.some(x=>x.remoteId===o.remoteId||(o.code&&x.code===o.code))){orders.unshift(o);store.set("orders",orders)}
};
/* مزامنة سريعة: خط أساس لآخر حالة معروفة في قاعدة البيانات،
   فالحفظ يبعت المتغيّر بس ويظهر عند العميل لحظيًا. */
let sbBaselineItems=null,sbBaselineSettings="";const sbHash=s=>{let h=5381;for(let i=0;i<s.length;i++)h=((h<<5)+h+s.charCodeAt(i))>>>0;return h.toString(36)+":"+s.length};try{const bh=store.get("sbBaselineHashes",null);if(bh)sbBaselineItems=new Map(Object.entries(bh).map(([k,v])=>[+k,v]))}catch(e){}
const sbRowOf=i=>({id:"00000000-0000-4000-8000-"+String(i.id).padStart(12,"0"),name:i.name,description:i.description||"",price:i.price,category:i.category,image_url:stampCustom(itemImg(i),i.customImgAt)||null,is_available:i.available!==false,sort_order:i.id});
const sbSettingsPayload=()=>({restaurant_name:settings.name,phone:settings.whatsapp,whatsapp:settings.whatsapp,address:settings.address,opening_hours:`${settings.open}:00-${settings.close}:00`,is_open:isOpenNow(),currency:"EGP",zones:settings.zones||"",offer:settings.offer||"",hours:JSON.stringify({open:+settings.open,close:+settings.close,prep:settings.prep||"",ramadan:!!settings.ramadan,rOpen:+settings.rOpen,rClose:+settings.rClose,minOrder:+settings.minOrder||0,slogan:settings.slogan||"",imgVersion:settings.imgVersion||"",imgPos:Object.fromEntries(items.filter(i=>(i.posX==null?50:+i.posX)!==50||(i.posY==null?50:+i.posY)!==50).map(i=>[i.id,[i.posX==null?50:+i.posX,i.posY==null?50:+i.posY]])),occasion:settings.occasion||store.get("occasionPreview","auto"),approvedReviews:(typeof reviews!=="undefined"?reviews.filter(r=>r&&r.ok).map(r=>({name:String(r.name||"عميل"),stars:Math.max(0,Math.min(5,+r.stars||5)),text:String(r.text||"")})) :[])})});
function sbCaptureBaseline(){const pending=store.get("pendingMenuSync",null);if(pending&&((pending.items&&pending.items.length)||pending.settings))return;if(window.__dodoMenuImagesReady&&!window.__dodoMenuImagesReady())return;sbBaselineItems=new Map(items.map(i=>[i.id,sbHash(JSON.stringify(sbRowOf(i)))]));try{store.set("sbBaselineHashes",Object.fromEntries(sbBaselineItems))}catch(e){}sbBaselineSettings=JSON.stringify(sbSettingsPayload())}
window.__dodoCaptureBaseline=()=>{if(adminUnlocked)sbCaptureBaseline()};
const sbUuid=id=>"00000000-0000-4000-8000-"+String(id).padStart(12,"0");
let sbSyncBusy=false,sbSyncQueued=false,_sbSyncPromise=null;
function markPendingMenuSync(){if(!sbBaselineItems&&!sbBaselineSettings)return;const ids=sbBaselineItems?items.filter(i=>sbBaselineItems.get(i.id)!==sbHash(JSON.stringify(sbRowOf(i)))).map(i=>i.id):[];const settingsDirty=!!sbBaselineSettings&&sbBaselineSettings!==JSON.stringify(sbSettingsPayload());const before=store.get("pendingMenuSync",null)||{};const all=[...new Set([...(Array.isArray(before.items)?before.items:[]),...ids])];if(all.length||settingsDirty||before.settings)store.set("pendingMenuSync",{items:all,settings:!!(settingsDirty||before.settings),at:new Date().toISOString()})}
async function sbSyncMenuSettings(manual){if(!adminUnlocked)return false;markPendingMenuSync();
  if(window.__dodoEnsureMenuImagesLoaded&&!(await window.__dodoEnsureMenuImagesLoaded(true))){setSyncStatus("⚠️ المزامنة واقفة لحد ما صور الأصناف الحالية تحمل، عشان ما نكتبش فوق صورة أحدث — جرّب تاني");if(manual)toast("استنى تحميل الصور الحالية قبل الحفظ");return false}
  if(sbSyncBusy){sbSyncQueued=true;return _sbSyncPromise}
  sbSyncBusy=true;
  _sbSyncPromise=(async()=>{let result=await sbSyncMenuSettingsNow(manual);while(sbSyncQueued){sbSyncQueued=false;result=await sbSyncMenuSettingsNow(false)}return result})();
  try{return await _sbSyncPromise}
  finally{sbSyncBusy=false;_sbSyncPromise=null}
}
function shrinkDataImage(src){return new Promise(res=>{const img=new Image();img.onload=()=>{try{const c=document.createElement("canvas");const scale=Math.min(1,520/img.width);c.width=Math.max(1,Math.round(img.width*scale));c.height=Math.max(1,Math.round(img.height*scale));c.getContext("2d").drawImage(img,0,0,c.width,c.height);res(c.toDataURL("image/jpeg",.55))}catch(e){res(null)}};img.onerror=()=>res(null);img.src=src})}
async function sbSyncMenuSettingsNow(manual){
  const allRows=[...new Map(items.map(i=>[sbUuid(i.id),sbRowOf(i)])).values()];
  let payload=!sbBaselineItems?allRows:allRows.filter(r=>sbBaselineItems.get(r.sort_order)!==sbHash(JSON.stringify(r)));
  /* صور مرفوعة ضخمة كانت بتعلّق المزامنة: صغّر أي صورة كبيرة قبل الإرسال */
  for(const row of payload){
    if(row.image_url&&row.image_url.length>45000&&row.image_url.startsWith("data:")){
      const small=await shrinkDataImage(row.image_url);
      if(small&&small.length<row.image_url.length){row.image_url=small;const it=itemById(row.sort_order);if(it&&it.img&&it.img.length>45000){it.img=small;saveAll()}}
    }
  }
  /* ابعت الأصناف على دفعات صغيرة عشان قاعدة البيانات ما تعملش timeout */
  const chunks=[];let cur=[],curSize=0;
  for(const row of payload){const s=JSON.stringify(row).length;if(cur.length&&(curSize+s>40000||cur.length>=5)){chunks.push(cur);cur=[];curSize=0}cur.push(row);curSize+=s}
  if(cur.length)chunks.push(cur);
  const settingsPayload=sbSettingsPayload();
  const settingsChanged=!sbBaselineSettings||sbBaselineSettings!==JSON.stringify(settingsPayload);
  const pendingBefore=store.get("pendingMenuSync",null)||{};
  const pendingIds=new Set([...(Array.isArray(pendingBefore.items)?pendingBefore.items:[]),...payload.map(r=>r.sort_order)]);
  if(pendingIds.size||settingsChanged||pendingBefore.settings)store.set("pendingMenuSync",{items:[...pendingIds],settings:!!(settingsChanged||pendingBefore.settings),at:new Date().toISOString()});
  const failedRows=[];
  const sendChunks=async()=>{
    for(const chunk of chunks){
      let r=null;
      for(let attempt=0;attempt<4&&r===null;attempt++){
        if(attempt)await new Promise(res=>setTimeout(res,[800,2000,4000][attempt-1]));
        r=await sb("menu_items?on_conflict=id","POST",chunk,"resolution=merge-duplicates,return=minimal");
        /* فشل دفعة فيها أكتر من صنف: جرّب كل صنف لوحده عشان صنف واحد ما يوقعش الكل */
        if(r===null&&chunk.length>1){
          let allOk=true;
          for(const row of chunk){
            let rr=await sb("menu_items?on_conflict=id","POST",[row],"resolution=merge-duplicates,return=minimal");
            if(rr===null){allOk=false;if(!failedRows.includes(row.name))failedRows.push(row.name)}
            else{if(!sbBaselineItems)sbBaselineItems=new Map();sbBaselineItems.set(row.sort_order,sbHash(JSON.stringify(row)))}
          }
          try{store.set("sbBaselineHashes",Object.fromEntries(sbBaselineItems))}catch(e){}
          r=allOk?true:null;break;
        }
      }
      if(r===null){chunk.forEach(row=>{if(!failedRows.includes(row.name))failedRows.push(row.name)});continue}
      if(!sbBaselineItems)sbBaselineItems=new Map();
      chunk.forEach(row=>sbBaselineItems.set(row.sort_order,sbHash(JSON.stringify(row))));try{store.set("sbBaselineHashes",Object.fromEntries(sbBaselineItems))}catch(e){}
    }
    return true;
  };
  const [a,b]=await Promise.all([
    sendChunks(),
    settingsChanged?sb("settings?id=eq.1","PATCH",settingsPayload,"return=representation").then(r=>Array.isArray(r)&&r.length?true:null):Promise.resolve(true)
  ]);
  if(b!==null)sbBaselineSettings=JSON.stringify(settingsPayload);
  const ok=a!==null&&b!==null&&!failedRows.length;
  if(ok){const stillDirty=payload.filter(r=>{const cur=itemById(r.sort_order);return cur&&sbHash(JSON.stringify(sbRowOf(cur)))!==sbHash(JSON.stringify(r))}).map(r=>r.sort_order);const settingsStillDirty=JSON.stringify(sbSettingsPayload())!==JSON.stringify(settingsPayload);if(stillDirty.length||settingsStillDirty)store.set("pendingMenuSync",{items:stillDirty,settings:settingsStillDirty,at:new Date().toISOString()});else store.remove("pendingMenuSync")}
  const errTxt=String(window.lastSbError||"");
  const errHint=ok?"":(failedRows.length?(" (ما اتزامنش: "+failedRows.slice(0,5).join("، ")+(failedRows.length>5?" وغيرهم":"")+" — الاتصال ضعيف، جرّب تاني على شبكة أقوى)"):/401|403|permission|policy/i.test(errTxt)?" (السبب: صلاحيات قاعدة البيانات رفضت الحفظ)":" (السبب: الاتصال بقاعدة البيانات قطع أو الشبكة ضعيفة، جرّب تاني)");
  setSyncStatus(ok?("آخر مزامنة ناجحة: "+new Date().toLocaleString("ar-EG")):("المزامنة ما كملتش — التعديل محفوظ على الجهاز، جرّب تاني: "+new Date().toLocaleString("ar-EG")+errHint));
  if(manual)toast(ok?"اتزامنت الأصناف والإعدادات ✅":"المزامنة ما كملتش، التعديل محفوظ محليًا");
  return ok;
}
async function syncNow(btn){if(btn){btn.disabled=true;btn.textContent="بيزامن…"}syncStatus="المزامنة شغالة…";try{await sbSyncMenuSettings(true);await sbLoadInventorySales();await sbSyncCosts();await sbSyncAdminState();await sbLoadOrders()}catch(e){setSyncStatus("⚠️ المزامنة وقفت — الاتصال قطع، جرّب تاني")}finally{renderAdmin();const b=document.getElementById("syncBtn");if(b){b.disabled=false;b.textContent="مزامنة الأصناف والإعدادات دلوقتي"}}}
function collectAdminInputs(){
  if($("sName")){settings.name=$("sName").value.trim()||settings.name;settings.slogan=$("sSlogan").value.trim();settings.whatsapp=isEgyptianMobile($("sWa").value)?normPhone($("sWa").value):settings.whatsapp;settings.address=$("sAddr").value.trim()}
  if($("sOpen")){settings.open=Math.min(23,Math.max(0,+$("sOpen").value||0));settings.close=Math.min(23,Math.max(0,+$("sClose").value||0));settings.prep=$("sPrep").value.trim();settings.ramadan=$("sRamadan").checked;settings.rOpen=Math.min(23,Math.max(0,+$("sROpen").value||0));settings.rClose=Math.min(23,Math.max(0,+$("sRClose").value||0))}
  if($("sOffer")){settings.offer=$("sOffer").value.trim();settings.minOrder=+$("sMin").value||0;settings.zones=$("sZones").value}
  document.querySelectorAll("[data-stock-id]").forEach(inp=>{const id=+inp.dataset.stockId;if(inp.value===""){if(inventory[id]&&inventory[id].qty!=null)delete inventory[id]}else if(!inventory[id]||+inventory[id].qty!==+inp.value)inventory[id]=Object.assign({min:0},inventory[id],{qty:Math.max(0,+inp.value||0),updatedAt:new Date().toISOString()});const i=itemById(id);if(i)stockAvailability(i)});
  document.querySelectorAll("[data-stockmin-id]").forEach(inp=>{const id=+inp.dataset.stockminId;if(inventory[id]&&(+inventory[id].min||0)!==Math.max(0,+inp.value||0)){inventory[id].min=Math.max(0,+inp.value||0);inventory[id].updatedAt=new Date().toISOString()}});
  document.querySelectorAll("[data-price-id]").forEach(inp=>{const i=itemById(+inp.dataset.priceId);if(i&&+inp.value>0)i.price=+inp.value});
}
async function saveAllEdits(btn){
  collectAdminInputs();saveAll();renderHero();renderGrid();
  if(btn){btn.disabled=true;btn.textContent="بيحفظ ويزامن…"}
  const st=$("saveStatus");if(st)st.textContent="بيحفظ التعديلات ويزامنها للعملاء…";
  const okMenu=await sbSyncMenuSettings(false);const okInv=await sbSyncInventorySales();const okCosts=await sbSyncCosts();const okState=await sbSyncAdminState();const ok=okMenu&&okInv&&okCosts&&okState;
  const failPart=!okMenu?"الأصناف والإعدادات":!okInv?"المخزون والمبيعات":!okCosts?"التكاليف":"بيانات الإدارة";
  setSyncStatus(ok?("✅ اتحفظت التعديلات واتزامنت للعملاء: "+new Date().toLocaleString("ar-EG")):("⚠️ اتحفظت على الجهاز، بس مزامنة "+failPart+" ما كملتش — "+"الاتصال بقاعدة البيانات قطع أو الشبكة ضعيفة"+" — جرّب تاني: "+new Date().toLocaleString("ar-EG")));
  if(st)st.textContent=syncStatus;
  if(btn){btn.disabled=false;btn.textContent="💾 حفظ التعديلات"}
  toast(ok?"اتحفظت التعديلات واتزامنت ✅":"اتحفظت على الجهاز، المزامنة ما كملتش");
}

/* inventory-sales:start */
let invSyncStatus=store.get("invSyncStatus","مزامنة المخزن والمبيعات لسه ما اتجربتش");
const _dateKeyFmt=new Intl.DateTimeFormat("en-CA",{timeZone:"Africa/Cairo",year:"numeric",month:"2-digit",day:"2-digit"});const dateKeyOf=d=>_dateKeyFmt.format(new Date(d));
/* نقل أي بيعة ليوم محاسبي آخر: التاريخ الأصلي للطلب/البيع ما بيتغيرش،
   والنقل نفسه بيتزامن لكل بيعة لوحدها بالأحدث عشان ما يضيعش أو يتكرر. */
function saleHash(str){let h=5381;for(let i=0;i<str.length;i++)h=((h<<5)+h+str.charCodeAt(i))>>>0;return h.toString(16)}
function orderSaleFingerprint(o){return saleHash(JSON.stringify([o.num||0,o.phone||"",o.total||0,o.date||"",o.lines||[]]))}
function saleMoveKey(kind,obj){return kind==="manual"?"manual:"+obj.id:"order:"+(obj.remoteId||("local-"+orderSaleFingerprint(obj)))}
function saleMoveEntry(kind,obj){
  const direct=saleDateMoves[saleMoveKey(kind,obj)];
  if(direct&&!direct.deleted&&direct.date)return direct;
  if(kind==="order"){
    const fp=orderSaleFingerprint(obj);let best=null;
    for(const e of Object.values(saleDateMoves||{})){
      if(e&&!e.deleted&&e.date&&e.fingerprint===fp&&(!best||String(e.at||"")>String(best.at||"")))best=e;
    }
    return best;
  }
  return null;
}
function saleEffectiveDate(kind,obj){const e=saleMoveEntry(kind,obj);return e&&/^\d{4}-\d{2}-\d{2}$/.test(e.date)?e.date+"T12:00:00.000Z":obj.date}
function saleEffectiveDay(kind,obj){return dateKeyOf(saleEffectiveDate(kind,obj))}
function saleMoveHtml(kind,obj){
  const day=saleEffectiveDay(kind,obj),key=encodeURIComponent(saleMoveKey(kind,obj));
  return `<div class="saleMove"><label>يوم البيع<input type="date" value="${day}" data-sale-move="${key}" aria-label="يوم البيع"></label><button type="button" class="mini" onclick="moveSaleDate(this,'${kind}','${key}')">نقل لليوم ده</button></div>`;
}
async function moveSaleDate(btn,kind,encodedKey){
  const input=btn.closest(".saleMove")?.querySelector('input[type="date"]');
  const day=input?.value||"",m=day.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const dt=m?new Date(Date.UTC(+m[1],+m[2]-1,+m[3])):null;
  if(!dt||dt.getUTCFullYear()!==+m[1]||dt.getUTCMonth()!==+m[2]-1||dt.getUTCDate()!==+m[3]){toast("اختار يوم صحيح");return}
  const key=decodeURIComponent(encodedKey);let obj=null;
  if(kind==="manual")obj=manualSales.find(x=>"manual:"+x.id===key);
  else obj=orders.find(o=>saleMoveKey("order",o)===key)||orders.find(o=>key==="order:local-"+orderSaleFingerprint(o));
  if(!obj){toast("البيعة دي مش موجودة، حدّث الصفحة");return}
  if(saleEffectiveDay(kind,obj)===day){toast("البيعة أصلًا في اليوم ده");return}
  const at=new Date().toISOString(),fp=kind==="order"?orderSaleFingerprint(obj):"";
  if(fp)for(const [k,e] of Object.entries(saleDateMoves)){if(k!==key&&e&&e.fingerprint===fp)saleDateMoves[k]={...e,deleted:true,at}}
  saleDateMoves[key]={date:day,at,...(kind==="order"?{remoteId:obj.remoteId||"",fingerprint:fp}:{})};
  store.set("saleDateMoves",saleDateMoves);saveAll();renderAdmin();
  toast("اتنقلت البيعة ليوم "+day+" وبتتزامن ✅");
  const ok=await touchAdminState("saleDateMoves");
  if(ok===null)toast("اتنقلت على الجهاز ده، والمزامنة هتكمل لما النت يرجع");
}

const invOf=id=>inventory[id]||null;
const stockTracked=id=>{const v=invOf(id);return !!(v&&v.qty!=null&&v.qty!=="")};
function stockAvailability(i){
  if(!stockTracked(i.id))return false;
  const q=+inventory[i.id].qty;
  if(q<=0&&i.available!==false){i.available=false;i.stockAutoOff=true;return true}
  if(q>0&&i.stockAutoOff){i.available=true;i.stockAutoOff=false;return true}
  return false;
}
function touchInventory(id){const v=inventory[id];if(v)v.updatedAt=new Date().toISOString()}
let _stockSyncTimer=null;
function scheduleStockSync(){clearTimeout(_stockSyncTimer);_stockSyncTimer=setTimeout(()=>sbSyncInventorySales(),700)}
function refreshStockSummary(){
  const tracked=items.filter(i=>stockTracked(i.id));
  const low=tracked.filter(i=>{const v=inventory[i.id];return +v.qty<=0||((+v.min||0)>0&&+v.qty<+v.min)});
  const c=document.getElementById("invTrackedCount");if(c)c.textContent=tracked.length;
  const b=document.getElementById("invLowBanner");
  if(b){b.style.display=low.length?"":"none";
    b.innerHTML=low.length?"⚠️ <b>قرب يخلص / خلص:</b> "+low.map(i=>esc(i.name)+" ("+inventory[i.id].qty+" "+stockUnit(i.id)+")").join("، "):""}
}
function setStock(id,v){
  const i=itemById(id);if(!i)return;
  if(v===""||v==null){inventory[id]=Object.assign({min:0,unit:"قطعة"},inventory[id],{qty:null});touchInventory(id);if(i.stockAutoOff){i.available=true;i.stockAutoOff=false}saveAll();renderGrid();refreshStockBadge(id);refreshStockSummary();scheduleStockSync();sbSyncMenuSettings(false);return}
  inventory[id]=Object.assign({min:0},inventory[id],{qty:Math.max(0,+v||0)});touchInventory(id);
  const changed=stockAvailability(i);saveAll();renderGrid();refreshStockBadge(id);refreshStockSummary();scheduleStockSync();if(changed)sbSyncMenuSettings(false);
}
function stockBadgeHtml(i){const v=invOf(i.id)||{},q=v.qty;if(q==null||q==="")return '<span style="color:var(--muted);font-size:11px">مش متتبع</span>';if(+q<=0)return '<span style="color:#b3261e;font-size:11px"><b>⚠️ خلص</b></span>';if((+v.min||0)>0&&+q<+v.min)return '<span class="inv-badge-low">⚠️ أقل من حد التنبيه ('+v.min+')</span>';return '<span style="color:var(--green);font-size:11px">متوفر</span>'}
function refreshStockBadge(id){const i=itemById(id),el=document.getElementById("invBadge"+id);if(i&&el)el.innerHTML=stockBadgeHtml(i);const row=document.getElementById("invRow"+id),v=invOf(id);if(row&&v)row.classList.toggle("inv-low",v.qty!=null&&(+v.qty<=0||((+v.min||0)>0&&+v.qty<+v.min)))}
function setStockMin(id,v){inventory[id]=Object.assign({qty:null,min:0},inventory[id],{min:Math.max(0,+v||0)});touchInventory(id);saveAll();refreshStockBadge(id);refreshStockSummary();scheduleStockSync()}
const STOCK_UNITS=["قطعة","كيلو","جرام","لتر","مللي","علبة","كيس","صينية","وجبة","رغيف"];
const stockUnit=id=>{const v=invOf(id);return v&&STOCK_UNITS.includes(v.unit)?v.unit:"قطعة"};
function setStockUnit(id,u){if(!STOCK_UNITS.includes(u))return;inventory[id]=Object.assign({qty:null,min:0},inventory[id],{unit:u});touchInventory(id);saveAll();refreshStockSummary();scheduleStockSync();toast("نوع الكمية بقى: "+u+" وبيتزامن ✅")}
function adjustStock(id,d){
  if(!stockTracked(id)&&d<=0){toast("الكمية صفر، دوس + عشان تبدأ من 1");return}
  if(!stockTracked(id))inventory[id]=Object.assign({min:0},inventory[id],{qty:d});
  else inventory[id].qty=Math.max(0,(+inventory[id].qty||0)+d);
  touchInventory(id);
  const i=itemById(id),changed=i?stockAvailability(i):false;
  saveAll();renderGrid();
  const inp=document.querySelector('[data-stock-id="'+id+'"]');if(inp)inp.value=inventory[id].qty;
  refreshStockBadge(id);refreshStockSummary();scheduleStockSync();
  if(changed)sbSyncMenuSettings(false);
}
function orderStockLines(o){const out=[];(o.lines||[]).forEach(l=>{const qty=+l.qty||0;if(l.id!=null)out.push([+l.id,qty]);const extraIds=Array.isArray(l.extraIds)&&l.extraIds.length?l.extraIds:(l.extras||[]).map(n=>{const e=items.find(i=>i.category==="الإضافات"&&i.name===n);return e?e.id:null});extraIds.forEach(id=>{if(id!=null)out.push([+id,qty])})});return out}
function applyOrderStock(o,dir){
  dir=dir||1;const claimKey=o.remoteId||o.code||"";const claim=claimKey?stockClaims[claimKey]:null;
  if(dir>0&&claim&&claim.state==="deducted"&&!o.stockApplied){o.stockApplied=true;o.stockDeducted=true;o.stockWasApplied=true;o.stockDeductedMap=claim.map||{};store.set("orders",orders);return false}
  if(dir>0&&o.stockApplied)return false;
  if(dir<0&&!o.stockDeducted&&!(o.stockDeductedMap&&Object.keys(o.stockDeductedMap).length))return false;
  if(dir>0&&!o.stockWasApplied&&o.date&&o.date<=inventoryBaselineAt){o.stockApplied=true;return false}
  let changed=false,availChanged=false;
  if(dir>0){const map={};orderStockLines(o).forEach(([id,qty])=>{if(!stockTracked(id)||!(qty>0))return;const actual=Math.min(+inventory[id].qty||0,qty);if(actual>0){inventory[id].qty=Math.max(0,(+inventory[id].qty||0)-actual);touchInventory(id);map[id]=(map[id]||0)+actual;changed=true}const i=itemById(id);if(i&&stockAvailability(i))availChanged=true});
    o.stockDeductedMap=map;o.stockApplied=true;o.stockDeducted=Object.keys(map).length>0;o.stockWasApplied=true;
    if(claimKey){stockClaims[claimKey]={state:"deducted",map,at:new Date().toISOString()};store.set("stockClaims",stockClaims);touchAdminState("stockClaims")}
  }else{const map=(o.stockDeductedMap&&Object.keys(o.stockDeductedMap).length)?o.stockDeductedMap:Object.fromEntries(orderStockLines(o));
    Object.entries(map).forEach(([id,qty])=>{id=+id;qty=+qty||0;if(!stockTracked(id)||!(qty>0))return;inventory[id].qty=(+inventory[id].qty||0)+qty;touchInventory(id);changed=true;const i=itemById(id);if(i&&stockAvailability(i))availChanged=true});
    o.stockApplied=false;o.stockDeducted=false;o.stockDeductedMap={};
    if(claimKey){stockClaims[claimKey]={state:"returned",map:{},at:new Date().toISOString()};store.set("stockClaims",stockClaims);touchAdminState("stockClaims")}}
  if(changed){saveAll();renderGrid();sbSyncInventorySales();if(availChanged)sbSyncMenuSettings(false)}
  return changed;
}
function applyOrdersStock(){let any=false;orders.forEach(o=>{if(!isCancelledStatus(o.status)&&applyOrderStock(o,1))any=true});if(any)store.set("orders",orders);return any}
function updateSaleAmount(){
  const i=itemById(+($("saleItem")?.value||0)),q=+$("saleQty")?.value||0;
  if(i&&$("saleAmount"))$("saleAmount").value=i.price*q;
}
let _saleSubmitting=false;
function recordManualSale(){
  if(_saleSubmitting)return;
  const i=itemById(+$("saleItem").value),qty=+$("saleQty").value,amount=+$("saleAmount").value,note=$("saleNote").value.trim().slice(0,200);
  if(!i||!(qty>0)||qty>100000){toast("اختار الصنف وحط كمية صح");return}
  if(!(amount>=0)||amount>10000000){toast("حط مبلغ البيع");return}
  _saleSubmitting=true;setTimeout(()=>{_saleSubmitting=false},800);
  const sale={id:((typeof crypto!=="undefined"&&crypto.randomUUID)?crypto.randomUUID():"sale-"+Date.now()+"-"+Math.random().toString(16).slice(2)),itemId:i.id,name:i.name,qty,amount,note,date:new Date().toISOString(),source:"manual",synced:false};
  manualSales.unshift(sale);
  let availChanged=false;
  if(stockTracked(i.id)){sale.stockDeductedQty=Math.min(+inventory[i.id].qty||0,qty);inventory[i.id].qty=Math.max(0,(+inventory[i.id].qty||0)-sale.stockDeductedQty);touchInventory(i.id);availChanged=stockAvailability(i)}else sale.stockDeductedQty=0;
  saveAll();renderGrid();renderAdmin({resetForm:true});sbSyncInventorySales();if(availChanged)sbSyncMenuSettings(false);
  toast("اتسجل البيع ✅ "+i.name+" × "+qty+" = "+amount+" جنيه");
}
function deleteManualSale(id){
  if(!confirm("متأكد إنك عايز تحذف البيع اليدوي ده؟ الكمية هترجع للمخزن."))return;
  const idx=manualSales.findIndex(x=>x.id===id);if(idx<0)return;
  const sale=manualSales[idx];manualSales.splice(idx,1);
  let availChanged=false;
  const returnQty=sale.stockDeductedQty==null?(+sale.qty||0):(+sale.stockDeductedQty||0);if(returnQty>0&&stockTracked(sale.itemId)){inventory[sale.itemId].qty=(+inventory[sale.itemId].qty||0)+returnQty;touchInventory(sale.itemId);const i=itemById(sale.itemId);if(i)availChanged=stockAvailability(i)}
  if(!deletedSaleIds.includes(id))deletedSaleIds.push(id);
  saleDateMoves["manual:"+id]={deleted:true,at:new Date().toISOString()};store.set("saleDateMoves",saleDateMoves);
  saveAll();renderGrid();renderAdmin();sbSyncInventorySales();touchAdminState("saleDateMoves");if(availChanged)sbSyncMenuSettings(false);
  toast("اتحذف البيع ورجعت الكمية للمخزن");
}
let _invSyncPromise=null,_invSyncQueued=false;
async function sbSyncInventorySales(){if(!adminUnlocked)return false;if(_invSyncPromise){_invSyncQueued=true;return _invSyncPromise}_invSyncPromise=(async()=>{let r=await sbSyncInventorySalesNow();while(_invSyncQueued){_invSyncQueued=false;r=await sbSyncInventorySalesNow()}return r})();try{return await _invSyncPromise}finally{_invSyncPromise=null}}
async function sbSyncInventorySalesNow(){if(!adminUnlocked)return false;
  let ok=true;
  /* ارفع الأحدث بس: رفع كل المخزون المحلي كان بيكتب فوق تعديلات الجهاز التاني */
  const remoteInv=await sb("inventory_items?select=item_id,updated_at");
  if(!Array.isArray(remoteInv)){invSyncStatus="⚠️ مزامنة المخزن واقفة لحد ما قراءة المخزون البعيد تنجح، عشان ما نكتبش فوق تعديل أحدث";store.set("invSyncStatus",invSyncStatus);return false}
  const remoteInvAt=Object.fromEntries(remoteInv.map(r=>[r.item_id,String(r.updated_at||"")]));
  const rows=Object.entries(inventory).filter(([id,v])=>v&&(v.qty!=null&&v.qty!==""||v.unit||(+v.min||0)>0))
    .filter(([id,v])=>!(id in remoteInvAt)||(v.updatedAt&&v.updatedAt>remoteInvAt[id]))
    .map(([id,v])=>({item_id:+id,qty:(v.qty==null||v.qty==="")?null:Math.max(0,+v.qty||0),min_qty:+v.min||0,unit:(typeof STOCK_UNITS!=="undefined"&&STOCK_UNITS.includes(v.unit))?v.unit:"قطعة",updated_at:v.updatedAt||new Date().toISOString()}));
  if(rows.length){const r=await sb("inventory_items?on_conflict=item_id","POST",rows,"resolution=merge-duplicates,return=minimal");if(r===null)ok=false}
  const unsynced=manualSales.filter(x=>!x.synced);
  if(unsynced.length){
    const payload=unsynced.map(x=>({id:x.id,item_id:x.itemId,item_name:x.name,qty:x.qty,amount:x.amount,source:"manual",note:x.note||"",created_at:x.date}));
    const r=await sb("sales_records?on_conflict=id","POST",payload,"resolution=ignore-duplicates,return=minimal");
    if(r===null)ok=false;else{unsynced.forEach(x=>x.synced=true);store.set("manualSales",manualSales)}
  }
  if(deletedSaleIds.length){
    const left=[];
    for(const id of deletedSaleIds){const r=await sb("sales_records?id=eq."+encodeURIComponent(id),"DELETE",null,"return=minimal");if(r===null)left.push(id)}
    deletedSaleIds=left;store.set("deletedSaleIds",deletedSaleIds);if(left.length)ok=false;
  }
  invSyncStatus=ok?("✅ مزامنة المخزن والمبيعات تمام: "+new Date().toLocaleString("ar-EG")):("⚠️ المخزن والمبيعات محفوظة على الجهاز، والمزامنة مستنية جداول المخزن والمبيعات في خدمة البيانات");
  store.set("invSyncStatus",invSyncStatus);
  return ok;
}
async function sbLoadInventorySales(syncBack=true){if(!adminUnlocked)return false;
  let changed=false;
  const rows=await sb("inventory_items?select=item_id,qty,min_qty,unit,updated_at&limit=2000");
  if(Array.isArray(rows))rows.forEach(r=>{
    const local=inventory[r.item_id];
    if(!local||!local.updatedAt||(r.updated_at&&r.updated_at>local.updatedAt)){
      inventory[r.item_id]={qty:r.qty==null?null:Math.max(0,+r.qty),min:+r.min_qty||0,unit:r.unit||(local&&local.unit)||"قطعة",updatedAt:r.updated_at||""};changed=true;
      const i=itemById(+r.item_id);if(i)stockAvailability(i);
    }
  });
  const srows=await sb("sales_records?select=id,item_id,item_name,qty,amount,note,created_at&source=eq.manual&order=created_at.desc&limit=500");
  if(Array.isArray(srows)){
    const remoteIds=new Set(srows.map(r=>String(r.id)));
    const oldest=srows.length?String(srows[srows.length-1].created_at||""):"";
    const beforeSales=manualSales.length;
    manualSales=manualSales.filter(x=>!x.synced||remoteIds.has(String(x.id))||(srows.length>=500&&oldest&&String(x.date)<oldest));
    if(manualSales.length!==beforeSales)changed=true;
    srows.forEach(r=>{
      if(deletedSaleIds.includes(r.id))return;
      const clean=sanitizeManualSale({id:r.id,itemId:r.item_id,name:r.item_name,qty:r.qty,amount:r.amount,note:r.note,date:r.created_at,synced:true});
      const local=manualSales.find(x=>x.id===clean.id);
      if(!local){manualSales.push(clean);changed=true}
      else if(local.synced&&(local.qty!==clean.qty||local.amount!==clean.amount||local.name!==clean.name)){Object.assign(local,clean,{stockDeductedQty:local.stockDeductedQty});changed=true}
    });
  }
  items.forEach(i=>{if(stockAvailability(i))changed=true});manualSales.sort((a,b)=>new Date(saleEffectiveDate("manual",b))-new Date(saleEffectiveDate("manual",a)));if(pruneAdminLocal())changed=true;
  if(changed){saveAll();renderGrid()}
  if(syncBack)await sbSyncInventorySales();
  return changed;
}
function salesAdminHtml(){
  const today=todayKey();
  const manualToday=manualSales.filter(x=>saleEffectiveDay("manual",x)===today);
  const orderSales=orders.filter(o=>!isCancelledStatus(o.status)).slice().sort((a,b)=>new Date(saleEffectiveDate("order",b))-new Date(saleEffectiveDate("order",a)));
  const dayText=(kind,obj)=>new Date(saleEffectiveDate(kind,obj)).toLocaleDateString("ar-EG",{weekday:"long",year:"numeric",month:"long",day:"numeric"});
  const movedText=(kind,obj)=>saleMoveEntry(kind,obj)?` | منقول من ${new Date(obj.date).toLocaleDateString("ar-EG")}`:"";
  return `<div class="adm-sec"><h3>💰 تسجيل مبيعات</h3>
    <div style="font-size:12.5px;color:var(--muted);margin-bottom:8px">بيع يدوي (بره طلبات الموقع) بيتسجل هنا وبينقص من المخزن لو الصنف متتبع. أي بيعة تحت تقدر تنقلها لأي يوم، والمجاميع والربح هيتحدثوا في اليومين وبيتزامن النقل بين الموقع والتطبيق.</div>
    <label class="f">الصنف</label><select class="inp" id="saleItem" onchange="updateSaleAmount()">${items.map(i=>`<option value="${i.id}">${esc(i.name)} — ${i.price} جنيه</option>`).join("")}</select>
    <div class="row2"><div><label class="f">الكمية</label><input class="inp" id="saleQty" type="number" min="0" step="any" value="1" oninput="updateSaleAmount()"></div>
    <div><label class="f">المبلغ (جنيه)</label><input class="inp" id="saleAmount" type="number" min="0" step="any" value="${items[0]?items[0].price:0}"></div></div>
    <label class="f">ملاحظة (اختياري)</label><input class="inp" id="saleNote" placeholder="مثال: بيع من المحل">
    <button class="btn green full" onclick="recordManualSale()">تسجيل البيع</button>
    <div style="font-size:13px;margin-top:10px"><b>مبيعات يدوية النهاردة:</b> ${manualToday.length} بيع — ${manualToday.reduce((s,x)=>s+(+x.amount||0),0)} جنيه</div>
    <h4 style="margin:14px 0 4px;color:var(--dark)">المبيعات اليدوية</h4>
    ${manualSales.length?manualSales.slice(0,100).map(x=>`<div class="adm-item order-row"><div class="grow"><b>${esc(x.name)}</b> × ${+x.qty||0} — ${+x.amount||0} جنيه<br><span style="color:var(--muted);font-size:11.5px">يوم البيع: ${dayText("manual",x)}${movedText("manual",x)}${x.note?" | "+esc(x.note):""}${x.synced?"":" | لسه ما اتزامنش"}</span></div><button class="mini danger" onclick="deleteManualSale(decodeURIComponent('${encodeURIComponent(String(x.id))}'))">حذف</button>${saleMoveHtml("manual",x)}</div>`).join(""):'<div class="empty">لسه مفيش مبيعات يدوية متسجلة</div>'}
    <h4 style="margin:16px 0 4px;color:var(--dark)">مبيعات الطلبات</h4>
    ${orderSales.length?orderSales.slice(0,100).map(o=>`<div class="adm-item order-row"><div class="grow"><b>طلب ${o.num||""}</b> — ${esc(o.name||"عميل")} — ${o.total} جنيه<br><span style="color:var(--muted);font-size:11.5px">${(o.lines||[]).map(l=>esc(l.name)+" × "+(+l.qty||0)).join("، ")}<br>يوم البيع: ${dayText("order",o)}${movedText("order",o)} | الحالة: ${esc(o.status||"")}</span></div>${saleMoveHtml("order",o)}</div>`).join(""):'<div class="empty">لسه مفيش مبيعات طلبات</div>'}
    <div style="font-size:12px;color:var(--muted);margin-top:8px">${esc(invSyncStatus)}</div></div>`;
}
function inventoryAdminHtml(){
  const tracked=items.filter(i=>stockTracked(i.id));
  const low=tracked.filter(i=>{const v=inventory[i.id];return +v.qty<=0||((+v.min||0)>0&&+v.qty<+v.min)});
  return `<div class="adm-sec"><h3>📦 المخزن</h3>
    <div style="font-size:12.5px;color:var(--muted);margin-bottom:8px">حط الكمية المتاحة للصنف اللي عايز تتبعه واختار نوعها (قطعة/كيلو/لتر...)، وسيبها فاضية لو مش متتبع. البيع والطلبات بينقصوا منها، ولو خلصت الصنف بيبقى «غير متوفر» للعملاء لوحده.</div>
    <div id="invLowBanner" style="display:${low.length?"":"none"};background:#fdecea;border:1px solid #f5c6c0;border-radius:12px;padding:10px;font-size:13px;margin-bottom:10px">⚠️ <b>قرب يخلص / خلص:</b> ${low.map(i=>esc(i.name)+" ("+inventory[i.id].qty+" "+stockUnit(i.id)+")").join("، ")}</div>
    <div style="font-size:13px;margin-bottom:8px">أصناف متتبعة: <b id="invTrackedCount">${tracked.length}</b> من ${items.length}</div>
    ${admSearchHtml("stock","ابحث في المخزون باسم الصنف…")}
    ${items.map(i=>{const v=invOf(i.id)||{};const q=v.qty;const badge=stockBadgeHtml(i);const isLow=q!=null&&q!==""&&(+q<=0||((+v.min||0)>0&&+q<+v.min));
      return `<div class="adm-item inv-row${isLow?" inv-low":""}" id="invRow${i.id}" data-adm-search="stock" data-search="${esc(normSearch(i.name+" "+i.category))}"><div class="grow inv-head"><b>${esc(i.name)}</b><span class="inv-meta">${esc(i.category)} · <span id="invBadge${i.id}">${badge}</span></span></div>
      <div class="inv-controls">
      <button class="mini inv-step" aria-label="نقص الكمية" onclick="adjustStock(${i.id},-1)">−</button>
      <input class="inv-qty" type="number" step="any" placeholder="الكمية" value="${q==null?"":q}" data-stock-id="${i.id}" min="0" oninput="setStock(${i.id},this.value)" onchange="setStock(${i.id},this.value)">
      <select class="inv-unit" data-stockunit-id="${i.id}" onchange="setStockUnit(${i.id},this.value)" title="نوع الكمية" aria-label="نوع الكمية">${STOCK_UNITS.map(u=>`<option value="${u}"${stockUnit(i.id)===u?" selected":""}>${u}</option>`).join("")}</select>
      <button class="mini inv-step" aria-label="زوّد الكمية" onclick="adjustStock(${i.id},1)">+</button>
      <label class="inv-alert"><span>تنبيه عند</span><input type="number" min="0" step="any" placeholder="0" title="تنبيه عند" value="${v.min||""}" data-stockmin-id="${i.id}" oninput="setStockMin(${i.id},this.value)" onchange="setStockMin(${i.id},this.value)"></label>
      </div></div>`}).join("")}
    <div class="empty" id="admSearchEmpty-stock" style="display:none">مفيش نتائج مطابقة لبحثك في المخزون</div>
    <div style="font-size:12px;color:var(--muted);margin-top:8px">${esc(invSyncStatus)}</div></div>`;
}
function orderWaStatusLink(o){
  const phone="20"+String(o.phone||"").replace(/\D/g,"").replace(/^0/,"");
  const msg=`أهلًا ${o.name||""}، طلبك رقم ${o.num} من ${settings.name} حالته دلوقتي: ${o.status}. الإجمالي ${o.total} جنيه. شكرًا لطلبك 🌿`;
  return "https://wa.me/"+phone+"?text="+encodeURIComponent(msg);
}
function copyOrderWaLink(key){const o=orders.find(x=>orderKey(x)===decodeURIComponent(String(key)));if(!o)return;const u=orderWaStatusLink(o);if(navigator.clipboard)navigator.clipboard.writeText(u).then(()=>toast("اتنسخ رابط حالة الواتساب ✅")).catch(()=>toast(u));else toast(u)}
let audioCtx=null;
function alertSound(){try{audioCtx=audioCtx||new (window.AudioContext||window.webkitAudioContext)();[880,1174,880].forEach((f,i)=>{const o=audioCtx.createOscillator(),g=audioCtx.createGain();o.frequency.value=f;o.connect(g);g.connect(audioCtx.destination);const t=audioCtx.currentTime+i*.22;g.gain.setValueAtTime(.18,t);g.gain.exponentialRampToValueAtTime(.001,t+.2);o.start(t);o.stop(t+.21)})}catch(e){}}
/* إشعارات والموقع مقفول (Web Push) تحتاج خادم إرسال: المفتاح العام VAPID هنا،
   والمفتاح الخاص على الخادم فقط ولا يوضع في الموقع أبدًا.
   خطوات التفعيل الكاملة في PUSH_NOTIFICATIONS.md بجانب هذا الملف في المستودع. */
const VAPID_PUBLIC_KEY="BMyqbIi6nqymseSnWRYMzr17rAvmllDD_dHk11RfRxdUlEBQfLqCUaOqShHZvotBeV_aL4m9alqS_dOK-3NwPTI";
function urlBase64ToUint8Array(base64){
  const pad="=".repeat((4-base64.length%4)%4);
  const raw=atob((base64+pad).replace(/-/g,"+").replace(/_/g,"/"));
  return Uint8Array.from(raw,c=>c.charCodeAt(0));
}
async function ensurePushSubscription(){
  if(!VAPID_PUBLIC_KEY)return{ok:false,reason:"no-vapid"};
  const reg=await registerServiceWorker();
  if(!reg||!("PushManager" in window))return{ok:false,reason:"unsupported"};
  try{
    const appKey=urlBase64ToUint8Array(VAPID_PUBLIC_KEY);
    let sub=await reg.pushManager.getSubscription();
    /* اشتراك قديم بمفتاح مختلف لن يقبله خادم الإرسال: يُلغى ويُنشأ اشتراك بالمفتاح الحالي */
    if(sub){const oldKey=sub.options&&sub.options.applicationServerKey?new Uint8Array(sub.options.applicationServerKey):null;
      if(!oldKey||oldKey.length!==appKey.length||oldKey.some((b,i)=>b!==appKey[i])){await sub.unsubscribe();sub=null}}
    if(!sub)sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:appKey});
    const subJson=sub.toJSON();store.set("pushSubscription",subJson);
    const saved=await sb("push_subscriptions","POST",{endpoint:sub.endpoint,p256dh:subJson.keys&&subJson.keys.p256dh,auth:subJson.keys&&subJson.keys.auth,user_agent:navigator.userAgent},"return=minimal");
    const dup=/\b409\b/.test(String(window.lastSbError||""));
    return{ok:saved!==null||dup,reason:(saved!==null||dup)?"subscribed":"subscription-not-saved"};
  }catch(e){return{ok:false,reason:String(e&&e.message||e)}}
}
async function showOrderNotification(title,body){
  if(!("Notification" in window)||Notification.permission!=="granted")return false;
  const reg=await registerServiceWorker();
  try{
    if(reg&&reg.showNotification){await reg.showNotification(title,{body,tag:"dodo-new-order",renotify:true,dir:"rtl",lang:"ar",data:{url:"./?admin=1"}});return true}
  }catch(e){}
  try{new Notification(title,{body});return true}catch(e){return false}
}
async function enableOrderAlerts(){
  let perm="unsupported";
  await registerServiceWorker();
  if("Notification" in window)perm=await Notification.requestPermission();
  store.set("orderAlerts",true);alertSound();
  let push=null;
  if(perm==="granted"){
    await showOrderNotification(settings.name,"تنبيهات الطلبات اتفعّلت ✅");
    push=await ensurePushSubscription();
  }
  if(perm!=="granted")toast("اتفعّل صوت التنبيه، وإذن الإشعارات: "+(perm==="denied"?"مرفوض من المتصفح":perm==="unsupported"?"غير مدعوم":"لسه ما اتسمحش"));
  else if(push&&push.ok)toast("اتفعّلت الإشعارات حتى والموقع مقفول ✅");
  else toast("اتفعّلت الإشعارات والموقع مفتوح ✅ — والموقع مقفول محتاج تفعيل خدمة الإرسال");
  pollNewOrders();
}
/* منع تكرار إشعار نفس الطلب: Realtime والاستطلاع وإعادة الفتح والمزامنة
   ممكن يوصلوا لنفس الطلب أكثر من مرة. المطالبة برقم/كود الطلب تتحفظ
   على الجهاز قبل التنبيه، فالإشعار يطلع مرة واحدة بس لكل طلب. */
function claimOrderNotification(o){
  const key=String((o&&(o.id||o.remoteId||o.code))||"");
  if(!key)return true;
  const seen=store.get("notifiedOrders",[]);
  const list=Array.isArray(seen)?seen:[];
  if(list.includes(key))return false;
  list.push(key);store.set("notifiedOrders",list.slice(-200));
  return true;
}
function notifyNewOrder(o){
  if(!claimOrderNotification(o))return;
  alertSound();
  showOrderNotification("طلب جديد "+(o.num||o.id||""),(o.name||o.customer_name||"عميل")+" — "+(o.total||"")+" جنيه");
  toast("🔔 طلب جديد وصل");
}
let lastRemoteOrderAt=store.get("lastRemoteOrderAt",""),pollTimer=null,ordersLoading=false,_pollBusy=false;
const REMOTE_STATUS={"pending":"جديد","confirmed":"تجهيز","preparing":"تجهيز","ready":"جاهز","delivering":"جاهز","completed":"تم التسليم","cancelled":"ملغي"};
const safeNum=(v,max)=>{const n=+v;return Number.isFinite(n)?Math.max(0,Math.min(max||10000000,n)):0};
function sanitizeOrderLines(lines){return (Array.isArray(lines)?lines:[]).slice(0,100).map(l=>({id:Number.isInteger(+l?.id)?+l.id:null,name:String(l?.name||"صنف").slice(0,120),category:String(l?.category||"").slice(0,80),price:safeNum(l?.price,1000000),qty:Math.max(0,Math.min(999,safeNum(l?.qty,999))),spice:l?.spice==="حار"?"حار":"بارد",note:String(l?.note||"").slice(0,200),extras:(Array.isArray(l?.extras)?l.extras:[]).slice(0,20).map(x=>String(x).slice(0,120)),extraIds:(Array.isArray(l?.extraIds)?l.extraIds:[]).slice(0,20).map(Number).filter(Number.isInteger),total:safeNum(l?.total)}))}
function remoteOrderToLocal(r){
  const notes=String(r.notes||"").slice(0,2000);
  const numM=notes.match(/طلب رقم\s*(\d+)/),zoneM=notes.match(/منطقة التوصيل:\s*([^|]+)/),codeM=notes.match(/كود\s*(D[0-9A-Z-]+)/);
  const total=safeNum(r.total);
  return{remoteId:String(r.id||""),code:codeM?codeM[1]:"",num:numM?Math.min(999999,+numM[1]):0,date:r.created_at||new Date().toISOString(),name:String(r.customer_name||"").slice(0,120),phone:String(r.customer_phone||"").replace(/[^0-9+]/g,"").slice(0,20),address:String(r.customer_address||"").slice(0,500),
    fulfil:/استلام/.test(notes)?"pickup":"delivery",zone:zoneM?zoneM[1].trim().slice(0,80):"",notes,
    lines:sanitizeOrderLines(r.items),sub:total,fee:0,total,status:REMOTE_STATUS[r.status]||normalizeStatus(r.status)};
}
async function syncClearedOrdersBefore(){if(!adminUnlocked)return;
  const rows=await sb("admin_state?select=value,updated_at&key=eq.clearedOrdersBefore");
  if(Array.isArray(rows)&&rows[0]&&rows[0].value&&rows[0].value.value){
    const remote=String(rows[0].value.value);
    if(remote>clearedOrdersBefore){clearedOrdersBefore=remote;store.set("clearedOrdersBefore",clearedOrdersBefore);applyClearedOrders()}
    else if(clearedOrdersBefore>remote)await touchAdminState("clearedOrdersBefore");
  }else if(Array.isArray(rows)&&clearedOrdersBefore){
    await touchAdminState("clearedOrdersBefore");
  }
}
function pruneAdminLocal(){let ch=false;if(orders.length>1000){const keep=orders.slice(0,1000),extra=orders.slice(1000).filter(o=>!o.remoteId);orders=keep.concat(extra);ch=true}if(manualSales.length>1000){const keep=manualSales.slice(0,1000),extra=manualSales.slice(1000).filter(x=>!x.synced);manualSales=keep.concat(extra);ch=true}return ch}
async function sbLoadOrders(){if(!adminUnlocked)return false;
  if(ordersLoading)return false;ordersLoading=true;
  try{
    await syncClearedOrdersBefore();
    const rows=await sb("orders?select=id,customer_name,customer_phone,customer_address,items,total,status,notes,created_at&order=created_at.desc&limit=500");
    if(!Array.isArray(rows))return false;
    let changed=applyClearedOrders();
    const cleared=new Set(clearedRemoteOrderIds);
    for(const r of rows){
      const sentM=String(r.notes||"").match(/وقت الإرسال:\s*([^|]+)/);
      if(cleared.has(r.id)||isClearedOrderDate(r.created_at)||(sentM&&isClearedOrderDate(sentM[1].trim())))continue;
      const ro=remoteOrderToLocal(r);
      let local=orders.find(o=>o.remoteId&&o.remoteId===r.id)
        ||orders.find(o=>!o.remoteId&&o.phone===ro.phone&&o.total===ro.total&&(!ro.num||o.num===ro.num)&&Math.abs(new Date(o.date)-new Date(ro.date))<86400000);
      if(local){const pendingSt=(store.get("pendingStatusUpdates",[])||[]).find(x=>x&&x.remoteId===r.id);
        const nextStatus=pendingSt?normalizeStatus(pendingSt.status):ro.status;
        const stockKeep={stockApplied:local.stockApplied,stockDeducted:local.stockDeducted,stockWasApplied:local.stockWasApplied,stockDeductedMap:local.stockDeductedMap};
        const merged={...local,...ro,status:nextStatus,...stockKeep};
        if(JSON.stringify(local)!==JSON.stringify(merged)){Object.assign(local,merged);changed=true}}
      else{orders.push(ro);changed=true}
    }
    if(rows.length){const remoteIds=new Set(rows.map(r=>String(r.id)));const oldest=String(rows[rows.length-1].created_at||"");const beforeOrders=orders.length;orders=orders.filter(o=>!o.remoteId||remoteIds.has(String(o.remoteId))||(rows.length>=500&&oldest&&String(o.date)<oldest));if(orders.length!==beforeOrders)changed=true}
    orders.sort((a,b)=>new Date(b.date)-new Date(a.date));if(pruneAdminLocal())changed=true;applyOrdersStock();
    if(changed)store.set("orders",orders);
    return changed;
  }finally{ordersLoading=false}
}
async function sbLoadVisits(){if(!adminUnlocked)return visits;
  let count=null;
  const rpc=await sb("rpc/get_visits_count","POST",{});
  if(typeof rpc==="number")count=rpc;
  else if(Array.isArray(rpc)&&typeof rpc[0]==="number")count=rpc[0];
  else if(rpc&&typeof rpc==="object"&&typeof rpc.get_visits_count==="number")count=rpc.get_visits_count;
  /* لا fallback بآلاف الصفوف: RPC العدّ فقط، ولو فشل نحتفظ بالمحلي */
  if(count==null)return visits;
  visitsRemote=count;store.set("visitsRemote",count);
  visits=Math.max(0,count-visitsBaseline);store.set("visits",visits);
  return visits;
}
async function resetVisits(){
  await sbLoadVisits();
  if(visitsRemote==null){toast("ما قدرناش نقرأ عدد الزيارات دلوقتي، جرّب تاني");return}
  visitsBaseline=visitsRemote;store.set("visitsBaseline",visitsBaseline);visits=0;saveAll();renderAdmin();
  const ok=await touchAdminState("visitsBaseline");toast(ok===null?"اتصفّر العداد على الجهاز، والمزامنة هتكمل لما النت يرجع":"اتصفّر عداد الزيارات ✅");
}
let _pollSig=store.get("pollOrdersSig","");
async function pollNewOrders(){
  if(!adminUnlocked){clearTimeout(pollTimer);return}
  if(document.hidden){clearTimeout(pollTimer);pollTimer=setTimeout(pollNewOrders,30000);return}
  if(_pollBusy)return; /* حلقة استطلاع واحدة بس، لا سباق إشعارات */
  _pollBusy=true;
  let rows=null;
  try{rows=await sb("orders?select=id,customer_name,total,status,created_at&order=created_at.desc&limit=5")}finally{_pollBusy=false}
  if(Array.isArray(rows)&&rows.length){
    const newest=rows[0];
    if(lastRemoteOrderAt&&newest.created_at>lastRemoteOrderAt&&!isClearedOrderDate(newest.created_at))notifyNewOrder({id:newest.id,name:newest.customer_name,total:newest.total});
    if(newest.created_at>lastRemoteOrderAt){lastRemoteOrderAt=newest.created_at;store.set("lastRemoteOrderAt",lastRemoteOrderAt)}
    const sig=rows.map(r=>r.id+":"+r.status+":"+r.created_at).join("|");
    if(sig!==_pollSig){_pollSig=sig;store.set("pollOrdersSig",sig);if(adminUnlocked)sbLoadOrders().then(c=>{if(c&&adminUnlocked)renderAdmin()})}
  }
  clearTimeout(pollTimer);pollTimer=setTimeout(pollNewOrders,30000);
}
/* تحديث لحظي للإدارة: طلب جديد أو تكلفة من جهاز تاني يظهروا فورًا
   من غير إعادة تحميل، وده بيصلّح عدم وصول الطلبات للتطبيق المفتوح. */
let _rtTimers={};
function admRealtimeSoon(key,fn,delay){clearTimeout(_rtTimers[key]);_rtTimers[key]=setTimeout(()=>{delete _rtTimers[key];if(adminUnlocked)fn()},delay||350)}
let admWs=null,admWsRetry=0;
function admRealtime(){
  if(!adminUnlocked||!adminSessionFresh())return;
  if(admWs&&(admWs.readyState===0||admWs.readyState===1))return;
  let ws;try{ws=new WebSocket(SUPABASE_URL.replace(/^https:/,"wss:")+"/realtime/v1/websocket?apikey="+encodeURIComponent(SUPABASE_ANON_KEY)+"&vsn=1.0.0")}catch(e){setTimeout(admRealtime,5000);return}
  admWs=ws;
  ws.onopen=()=>{admWsRetry=0;ws.send(JSON.stringify({topic:"realtime:admin-live",event:"phx_join",payload:{config:{broadcast:{self:false},presence:{key:""},postgres_changes:[{event:"*",schema:"public",table:"orders"},{event:"*",schema:"public",table:"item_costs"},{event:"*",schema:"public",table:"inventory_items"},{event:"*",schema:"public",table:"sales_records"},{event:"*",schema:"public",table:"admin_state"},{event:"*",schema:"public",table:"menu_items"},{event:"*",schema:"public",table:"settings"}]},access_token:adminSession.access_token},ref:"1"}))};
  ws.onmessage=ev=>{try{const m=JSON.parse(ev.data);if(m.event!=="postgres_changes")return;const d=m.payload&&m.payload.data;if(!d)return;
    if(d.table==="orders"){const isNew=d.type==="INSERT",rec=d.record;admRealtimeSoon("orders",()=>sbLoadOrders().then(c=>{if(adminUnlocked&&(c||isNew))renderAdmin()}),250);if(isNew&&rec&&!isClearedOrderDate(rec.created_at))notifyNewOrder({id:rec.id,name:rec.customer_name,total:rec.total})}
    else if(d.table==="item_costs"){admRealtimeSoon("costs",()=>sbSyncCosts(),500)}
    else if(d.table==="inventory_items"||d.table==="sales_records"){admRealtimeSoon("inv",()=>sbLoadInventorySales(false).then(()=>{if(adminUnlocked)renderAdmin()}),500)}
    else if(d.table==="admin_state"){admRealtimeSoon("state",()=>sbSyncAdminState(),500)}
    else if(d.table==="menu_items"||d.table==="settings"){admRealtimeSoon("menu",()=>sbLoad().then(()=>{if(adminUnlocked)renderAdmin()}),500)}
  }catch(e){}};
  ws.onclose=()=>{clearInterval(ws._hb);clearInterval(ws._auth);admWs=null;if(!adminUnlocked)return;admWsRetry=Math.min(30000,2000*(++admWsRetry));setTimeout(admRealtime,admWsRetry)};
  ws.onerror=()=>{try{ws.close()}catch(e){}};
  clearInterval(ws._hb);ws._hb=setInterval(()=>{if(ws.readyState===1)ws.send(JSON.stringify({topic:"phoenix",event:"heartbeat",payload:{},ref:"hb"}))},25000);clearInterval(ws._auth);ws._auth=setInterval(async()=>{if(!adminUnlocked){clearInterval(ws._auth);return}if(!adminSessionFresh()&&await refreshAdminSession()){try{ws.close()}catch(e){}setTimeout(admRealtime,300)}},60000);
}
let _admFocusAt=0;
function admFocusRefresh(withCosts){if(!adminUnlocked||document.hidden)return;const now=Date.now();if(now-_admFocusAt<15000)return;_admFocusAt=now;sbLoadOrders().then(c=>{if(c&&adminUnlocked)renderAdmin()});if(withCosts)sbSyncCosts()}
document.addEventListener("visibilitychange",()=>admFocusRefresh(true));
window.addEventListener("focus",()=>admFocusRefresh(false));
function setOccasionPreview(v){
  store.set("occasionPreview",v);settings.occasion=v;saveAll();
  applyOccasion();sbSyncMenuSettings(false);
  toast(v==="auto"?"الثيم بقى تلقائي حسب المناسبات وبيتزامن للعملاء 🌙":v==="none"?"اتقفل ثيم المناسبات وبيتزامن للعملاء":"اتفعّل الثيم وبيتزامن للعملاء على اللينك العام ✅");
}
function previewTheme(){const sel=document.getElementById("occPreview"),v=sel?sel.value:store.get("occasionPreview","auto");store.set("occasionPreview",v);window.open("./?themePreview="+encodeURIComponent(v),"_blank")}
function occasionAdminHtml(){
  const h=hijriParts(),auto=christianOccasionFor(cairoParts())||occasionForHijri(h),preview=store.get("occasionPreview","auto");
  const opts=[["auto","تلقائي حسب المناسبات"],["none","من غير ثيم"],["ramadan","معاينة: رمضان 🌙"],["eid-fitr","معاينة: عيد الفطر"],["eid-adha","معاينة: عيد الأضحى"],["arafah","معاينة: يوم عرفة"],["dhul-hijjah","معاينة: العشر الأوائل"],["hijri-new","معاينة: رأس السنة الهجرية"],["ashura","معاينة: عاشوراء"],["mawlid","معاينة: المولد النبوي"],["isra","معاينة: الإسراء والمعراج"],["shaban","معاينة: النصف من شعبان"],["chr-christmas","معاينة: عيد الميلاد ⭐"],["chr-epiphany","معاينة: عيد الغطاس 🕊️"],["chr-palm","معاينة: أحد الشعانين 🌿"],["chr-easter","معاينة: عيد القيامة 🕊️"]];
  return '<div class="adm-sec"><h3>🌙 ثيم المناسبات</h3>'
    +'<div style="font-size:12.5px;color:var(--muted);margin-bottom:8px">النهاردة هجريًا: '+(h?(h.day+" "+HIJRI_MONTHS[h.month-1]+" "+h.year+"هـ"):"مش متاح على الجهاز ده")
    +' — المناسبة التلقائية: '+(auto?esc(OCCASIONS[auto].title):"مفيش مناسبة النهاردة")
    +'. التاريخ تقريبي حسب تقويم الجهاز وممكن يفرق يوم عن رؤية الهلال. اختيار الثيم بيتزامن للعملاء على اللينك العام لحظيًا.</div>'
    +'<label class="f">الثيم</label><select class="inp" id="occPreview" onchange="setOccasionPreview(this.value)">'
    +opts.map(function(o){return '<option value="'+o[0]+'"'+(preview===o[0]?" selected":"")+'>'+o[1]+'</option>'}).join("")
    +'</select><button class="btn green full" type="button" onclick="previewTheme()">شوف المعاينة في المينيو</button></div>';
}
async function openAdmin(){
  loadAdminSession();
  if(await refreshAdminSession()){unlockAdmin();return}
  adminUnlocked=false;
  const sh=$("sheet");if(sh)sh.innerHTML="";
  const s=document.getElementById("admSplash");if(s)s.classList.remove("hide");
}
let _admActivityAt=0;
function armAdminIdleLock(){clearTimeout(adminTimer);adminTimer=setTimeout(lockAdmin,10*60*1000)}
["pointerdown","keydown"].forEach(ev=>document.addEventListener(ev,()=>{
  if(!adminUnlocked)return;const now=Date.now();
  if(now-_admActivityAt>30000){_admActivityAt=now;armAdminIdleLock()}
},{passive:true}));
function unlockAdmin(){
  if(!adminSessionFresh()){openAdmin();return}
  adminUnlocked=true;loadAdminState();saveAll=saveAllAdmin;
  const splash=document.getElementById("admSplash");if(splash)splash.classList.add("hide");
  if(!store.get("owner",false)){store.set("owner",true);if(sessionStorage.getItem("dodo_counted")){visits=Math.max(0,visits-1);sessionStorage.removeItem("dodo_counted");saveAll()}}
  armAdminIdleLock();
  renderAdmin();retryPendingOrders();flushPendingStatusUpdates();admRealtime();pollNewOrders();Promise.all([sbLoad().then(()=>{const pending=store.get("pendingMenuSync",null);return pending&&((pending.items&&pending.items.length)||pending.settings)?sbSyncMenuSettings(false):true}),sbSyncAdminState().then(()=>sbLoadInventorySales()).then(()=>sbLoadOrders()),sbLoadVisits(),sbSyncCosts()]).then(()=>{if(adminUnlocked)renderAdmin()});
}
const STATUSES=ORDER_STATUSES;
let _admRenderQueued=false;
async function lockAdmin(notify=true){
  const token=adminSession&&adminSession.access_token;
  adminUnlocked=false;clearTimeout(adminTimer);clearTimeout(pollTimer);
  saveAll=saveAllPublic;adminStateLoaded=false;orders=[];staff=[];inventory={};manualSales=[];itemCosts={};itemCostAt={};costDeletes={};stockClaims={};staffDeletes={};reviewDeletes={};reviews=reviews.filter(r=>r&&r.ok);
  if(admWs){try{admWs.close()}catch(e){}admWs=null}
  adminSession=null;try{localStorage.removeItem(ADMIN_SESSION_KEY)}catch(e){}
  const sh=$("sheet");if(sh)sh.innerHTML="";
  const pw=document.getElementById("admPassword");if(pw)pw.value="";
  const s=document.getElementById("admSplash");if(s)s.classList.remove("hide");
  window.scrollTo({top:0});
  if(token){try{await authRequest("logout",null,token)}catch(e){}}
  if(notify)toast("اتسجل الخروج من الإدارة 🔒");
}
let _admRenderPending=false;
function admFieldKey(el){
  if(el.id)return "#"+el.id;
  for(const k of ["priceId","costId","stockId","stockminId","stockunitId","descId","catId","saleMove","statusKey"])
    if(el.dataset&&el.dataset[k]!=null)return k+"="+el.dataset[k];
  return "";
}
function admCaptureDirty(){
  const sh=$("sheet"),out={};
  if(!sh)return out;
  sh.querySelectorAll("input,select,textarea").forEach(el=>{
    const key=admFieldKey(el);if(!key||el.type==="file")return;
    if(el.type==="checkbox"||el.type==="radio"){if(el.checked!==el.defaultChecked)out[key]={checked:el.checked}}
    else if(el.tagName==="SELECT"){const d=[...el.options].findIndex(o=>o.defaultSelected);if(el.selectedIndex!==(d<0?0:d))out[key]={value:el.value}}
    else if(el.value!==el.defaultValue)out[key]={value:el.value};
  });
  return out;
}
function admRestoreDirty(state){
  const sh=$("sheet");if(!sh)return;
  sh.querySelectorAll("input,select,textarea").forEach(el=>{
    const key=admFieldKey(el),v=state[key];if(!key||!v)return;
    if("checked" in v)el.checked=v.checked;else el.value=v.value;
  });
  ["items","stock"].forEach(k=>{const inp=document.getElementById("admSearch-"+k);if(inp&&inp.value)admFilterSearch(k)});
}
function admIsTyping(){
  const el=document.activeElement,sh=$("sheet");
  return !!(el&&sh&&sh.contains(el)&&/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)
    &&!["checkbox","radio","file","range","button","submit"].includes(el.type));
}
function renderAdmin(opts){
  if(!adminUnlocked)return;
  if(_admRenderQueued)return;_admRenderQueued=true;
  requestAnimationFrame(()=>{
    _admRenderQueued=false;
    if(admIsTyping()){_admRenderPending=true;return} /* لا إعادة رسم أثناء الكتابة: لا فقدان تركيز/قيمة */
    const sh=$("sheet"),st=sh?sh.scrollTop:0,ws=window.scrollY;
    const dirty=(opts&&opts.resetForm)?{}:admCaptureDirty();
    renderAdminCore();admDecorate();admRestoreDirty(dirty);
    if(sh)sh.scrollTop=st;window.scrollTo(0,ws);
  });
}
document.addEventListener("focusout",()=>{
  if(!_admRenderPending)return;
  setTimeout(()=>{if(_admRenderPending&&!admIsTyping()){_admRenderPending=false;renderAdmin()}},60);
});
function admDecorate(){
  const sh=$("sheet");if(!sh||sh.querySelector(".admTabs")){admApplyTab();return}
  const head=document.createElement("div");
  head.innerHTML='<div class="admTop"><img src="'+LOGO+'" alt=""><b>إدارة مطبخ دودو</b><a href="./">المينيو ↗</a><button type="button" class="admLogout" onclick="lockAdmin()">تسجيل الخروج</button></div>'
   +'<nav class="admTabs">'
   +'<button data-tab="items" onclick="admSetTab(\'items\')">🍽️ الأصناف</button>'
   +'<button data-tab="stock" onclick="admSetTab(\'stock\')">📦 المخزون</button>'
   +'<button data-tab="orders" onclick="admSetTab(\'orders\')">🧾 الطلبات</button>'
   +'<button data-tab="sales" onclick="admSetTab(\'sales\')">💰 المبيعات</button>'
   +'<button data-tab="settings" onclick="admSetTab(\'settings\')">⚙️ الإعدادات</button></nav>';
  sh.prepend(head);admApplyTab();
}
function renderAdminCore(){
  const openPos=[...document.querySelectorAll(".posBox[open]")].map(d=>d.dataset.posId);
  const todays=orders.filter(o=>saleEffectiveDay("order",o)===todayKey()&&!isCancelledStatus(o.status));
  const manualTotal=manualSales.reduce((s,x)=>s+(+x.amount||0),0);
  const manualTodayTotal=manualSales.filter(x=>saleEffectiveDay("manual",x)===todayKey()).reduce((s,x)=>s+(+x.amount||0),0);
  const sales=orders.filter(o=>!isCancelledStatus(o.status)).reduce((s,o)=>s+(+o.total||0),0)+manualTotal;
  const top={};orders.forEach(o=>o.lines.forEach(l=>top[l.name]=(top[l.name]||0)+(+l.qty||0)));manualSales.forEach(x=>top[x.name]=(top[x.name]||0)+(+x.qty||0));
  const topList=Object.entries(top).sort((a,b)=>b[1]-a[1]).slice(0,5);
  openSheet(`${xBtn}<h2>إعدادات وإدارة المنيو</h2><div class="sub">عدّل براحتك، وبعدين دوس حفظ التعديلات</div>
  <div class="adm-sec adm-savebar" style="position:sticky;top:64px;z-index:5"><button class="btn green full" id="saveAllBtn" type="button" style="font-size:17px;padding:14px" onclick="saveAllEdits(this)">💾 حفظ التعديلات</button>
    <div id="saveStatus" data-sync-status style="font-size:12.5px;color:var(--muted);margin-top:8px;text-align:center">${esc(syncStatus)}</div></div>
  <div class="adm-sec"><h3>📊 التقارير</h3><div class="stats">
    <div class="stat"><b>${visits}</b><span>زيارة (من غير زياراتك)</span></div>
    <div class="stat"><b>${orders.length}</b><span>طلب</span></div>
    ${(()=>{const e=store.get("events",{});return `<div class="stat"><b>${+e.search||0}</b><span>بحث (جهازك)</span></div><div class="stat"><b>${+e.addCart||0}</b><span>إضافة سلة (جهازك)</span></div><div class="stat"><b>${+e.checkoutStart||0}</b><span>بدء طلب (جهازك)</span></div><div class="stat"><b>${+e.orderSubmit||0}</b><span>تأكيد طلب (جهازك)</span></div>`})()}
    <div class="stat"><b>${sales}</b><span>مبيعات جنيه (طلبات + يدوي)</span></div>
    <div class="stat"><b>${todays.length} / ${todays.reduce((s,o)=>s+(+o.total||0),0)+manualTodayTotal}</b><span>طلبات ومبيعات النهاردة</span></div>
    <div class="stat"><b>${(()=>{const ok=orders.filter(o=>!isCancelledStatus(o.status));return ok.length?Math.round(ok.reduce((s,o)=>s+(+o.total||0),0)/ok.length):0})()}</b><span>متوسط قيمة الطلب (طلبات بس)</span></div>
    ${profitStatsHtml()}
</div>
    ${topList.length?`<div style="margin-top:10px;font-size:13px"><b>الأكثر طلبًا:</b> ${topList.map(([n,q])=>esc(n)+" ("+(+q||0)+")").join("، ")}</div>`:""}
    <button class="mini" style="margin-top:10px" onclick="resetVisits()">تصفير عداد الزيارات</button></div>
  ${salesAdminHtml()}
  ${inventoryAdminHtml()}
  <div class="adm-sec"><h3>☁️ المزامنة وتنبيهات الطلبات</h3>
    <div data-sync-status style="font-size:12.5px;color:var(--muted);margin-bottom:8px">${esc(syncStatus)}</div>
    <div style="display:flex;gap:8px;flex-wrap:wrap">
    <button class="mini" id="syncBtn" type="button" onclick="syncNow(this)">مزامنة الأصناف والإعدادات دلوقتي</button>
    <button class="mini" onclick="enableOrderAlerts()">تفعيل إشعار وصوت الطلب الجديد</button>
    <button class="mini" onclick="alertSound();toast('ده صوت التنبيه 🔔')">تجربة الصوت</button></div>
    <div style="font-size:12px;color:var(--muted);margin-top:8px">اضغط «تفعيل إشعار وصوت الطلب الجديد» واسمح بالإشعارات، وبعدها إشعار الطلب الجديد يوصلك حتى والموقع مقفول.</div></div>
  ${occasionAdminHtml()}
  <div class="adm-sec"><h3>🏪 بيانات المطعم</h3>
    <label class="f">اسم المطعم</label><input class="inp" id="sName" value="${esc(settings.name)}">
    <label class="f">الشعار</label><input class="inp" id="sSlogan" value="${esc(settings.slogan)}">
    <label class="f">رقم الواتساب</label><input class="inp" id="sWa" value="${esc(settings.whatsapp)}" inputmode="tel">
    <label class="f">العنوان</label><input class="inp" id="sAddr" value="${esc(settings.address)}">
    <button class="btn green full" onclick="saveSettings()">حفظ البيانات</button></div>
  <div class="adm-sec"><h3>🕐 المواعيد</h3>
    <div class="row2"><div><label class="f">ساعة الفتح</label><input class="inp" id="sOpen" type="number" min="0" max="23" value="${settings.open}"></div>
    <div><label class="f">ساعة القفل</label><input class="inp" id="sClose" type="number" min="0" max="23" value="${settings.close}"></div></div>
    <label class="f">وقت التجهيز</label><input class="inp" id="sPrep" value="${esc(settings.prep)}">
    <label class="chk"><input type="checkbox" id="sRamadan" ${settings.ramadan?"checked":""}> مواعيد رمضان</label>
    <div class="row2"><div><label class="f">فتح رمضان</label><input class="inp" id="sROpen" type="number" min="0" max="23" value="${settings.rOpen}"></div>
    <div><label class="f">قفل رمضان</label><input class="inp" id="sRClose" type="number" min="0" max="23" value="${settings.rClose}"></div></div>
    <button class="btn green full" onclick="saveHours()">حفظ المواعيد</button></div>
  <div class="adm-sec"><h3>🎁 عرض اليوم والتوصيل</h3>
    <label class="f">نص عرض اليوم (سيبه فاضي لو مفيش)</label><input class="inp" id="sOffer" value="${esc(settings.offer)}" placeholder="مثال: بشاميل النهاردة بسعر خاص">
    <label class="f">الحد الأدنى للطلب (جنيه)</label><input class="inp" id="sMin" type="number" min="0" value="${settings.minOrder}">
    <label class="f">مناطق التوصيل (سطر لكل منطقة: الاسم:الرسوم)</label><textarea class="inp" id="sZones" placeholder="الشرق:15">${esc(settings.zones)}</textarea>
    <button class="btn green full" onclick="saveOffer()">حفظ</button></div>
  <div class="adm-sec"><h3>🧾 الطلبات وحالتها</h3>
    <button class="mini danger" style="margin-bottom:10px" onclick="clearOrders()">مسح كل الطلبات المسجلة</button><div style="font-size:12px;color:var(--muted);margin-bottom:8px">إجمالي الطلبات المحملة: ${orders.length}${orders.length>100?" (ظاهر أحدث 100)":""}</div>
    ${orders.length?orders.slice(0,100).map(o=>{const cleanNotes=String(o.notes||"").split("|").map(x=>x.trim()).filter(x=>x&&!/^طلب رقم/.test(x)&&!/^وقت الإرسال/.test(x)&&!/^منطقة التوصيل/.test(x)&&x!=="توصيل"&&x!=="استلام").join(" | ");
      return `<div class="adm-item order-row"><div class="grow"><b>${+o.num||""}</b>${o.code?' <span style="color:var(--green)">'+esc(o.code)+"</span>":""} — ${esc(o.name)} <span dir="ltr">${esc(o.phone)}</span><br><span style="color:var(--muted);font-size:11.5px">${new Date(o.date).toLocaleString("ar-EG",{timeZone:"Africa/Cairo",day:"numeric",month:"long",hour:"numeric",minute:"2-digit"})} | يوم البيع: ${new Date(saleEffectiveDate("order",o)).toLocaleDateString("ar-EG")}${saleMoveEntry("order",o)?" | منقول من "+new Date(o.date).toLocaleDateString("ar-EG"):""}</span><br>
      <span style="color:var(--muted);font-size:11.5px">${(o.lines||[]).map(l=>esc(l.name)+" × "+(+l.qty||0)+((l.extras&&l.extras.length)?" (+"+l.extras.map(esc).join("، ")+")":"")+(l.note?" ["+esc(l.note)+"]":"")).join("، ")} | ${o.total} جنيه</span>
      ${o.address?'<br><span style="color:var(--muted);font-size:11.5px">العنوان: '+esc(o.address)+"</span>":""}${cleanNotes?'<br><span style="color:var(--muted);font-size:11.5px">ملاحظات: '+esc(cleanNotes)+"</span>":""}</div>
      <select class="st" data-status-key="${encodeURIComponent(orderKey(o))}" onchange="setStatus('${encodeURIComponent(orderKey(o))}',this.value)" aria-label="حالة الطلب ${esc(o.code||o.num||"")}">${STATUSES.map(st=>`<option ${st===normalizeStatus(o.status)?"selected":""}>${st}</option>`).join("")}</select>
      <a class="mini" target="_blank" rel="noopener" href="${orderWaStatusLink(o)}">واتساب الحالة</a>
      <button class="mini" onclick="copyOrderWaLink('${encodeURIComponent(orderKey(o))}')">نسخ الرابط</button>${saleMoveHtml("order",o)}</div>`}).join(""):'<div class="empty">لسه مفيش طلبات</div>'}</div>
  <div class="adm-sec"><h3>⭐ آراء العملاء</h3>
    ${reviews.length?reviews.map((r,i)=>`<div class="adm-item"><div class="grow"><b>${esc(r.name)}</b> ${"★".repeat(Math.max(0,Math.min(5,Math.round(+r.stars)||0)))}<br><span style="font-size:12.5px">${esc(r.text)}</span> ${r.ok?'<span class="status">منشور</span>':'<span class="status">بانتظار الموافقة</span>'}</div>
    ${r.ok?"":`<button class="mini" onclick="approveReview(${i})">موافقة</button>`}
    <button class="mini danger" onclick="deleteReview(${i})">حذف</button></div>`).join(""):'<div class="empty">مفيش آراء جديدة محتاجة موافقة — الآراء المنشورة في المينيو ثابتة، والتقييمات الجديدة بتوصلك واتساب</div>'}</div>
  <div class="adm-sec"><h3>👥 الموظفين</h3>
    ${staff.map((s,i)=>`<div class="adm-item"><div class="grow"><b>${esc(s.name)}</b> — ${esc(s.role||"موظف")}</div><button class="mini danger" onclick="deleteStaff(${i})">حذف</button></div>`).join("")||'<div class="empty">مفيش موظفين</div>'}
    <div class="row2" style="margin-top:8px"><input class="inp" id="stName" placeholder="الاسم"><input class="inp" id="stPin" type="password" placeholder="رقم سري" inputmode="numeric" autocomplete="new-password"></div>
    <input class="inp" id="stRole" placeholder="الدور (مثال: كاشير)" style="margin-top:8px">
    <button class="btn green full" onclick="addStaff()">إضافة موظف</button></div>
  <div class="adm-sec"><h3>🍽 الأسعار والتكلفة والربح</h3><div style="font-size:12.5px;color:var(--muted);margin-bottom:8px">حط «تكلفة المنتج» بالجنيه لكل صنف وهيظهر جنبه «الربح» = سعر البيع − التكلفة ونسبته من سعر البيع. التكلفة داخلية: ما بتظهرش للعميل ولا في واتساب، وبتتزامن بين التطبيق والموقع في بيانات الإدارة بس.</div>
    ${admSearchHtml("items","ابحث عن صنف بالاسم أو القسم…")}
    ${items.map(i=>`<div class="adm-item" data-adm-search="items" data-search="${esc(normSearch(i.name+" "+i.category))}"><img id="admImg${i.id}" loading="lazy" decoding="async" src="${esc(itemImg(i))}" alt="" style="width:52px;height:52px;object-fit:cover;border-radius:10px;object-position:${imgPos(i)}"><div class="grow">${esc(i.name)}<br><span style="color:var(--muted);font-size:11px">${esc(i.category)}</span><br><label class="mini" style="display:inline-flex;margin-top:4px">📷 صورة<input type="file" accept="image/*" style="display:none" onchange="uploadItemImage(${i.id},this)"></label> <button class="mini danger" onclick="removeItemImage(${i.id})">حذف الصورة</button><details class="posBox" data-pos-id="${i.id}"><summary>🎯 ضبط موضع الصورة</summary><div class="posPrev"><img id="posPrev${i.id}" loading="lazy" decoding="async" src="${esc(itemImg(i))}" alt="" style="object-position:${imgPos(i)}"></div><div class="posRow"><span>يمين/شمال</span><input id="posRangeX${i.id}" type="range" min="0" max="100" value="${i.posX==null?50:+i.posX}" oninput="setImgPos(${i.id},'x',this.value)" onchange="saveImgPos()"><b id="posX${i.id}">${i.posX==null?50:+i.posX}%</b></div><div class="posRow"><span>فوق/تحت</span><input id="posRangeY${i.id}" type="range" min="0" max="100" value="${i.posY==null?50:+i.posY}" oninput="setImgPos(${i.id},'y',this.value)" onchange="saveImgPos()"><b id="posY${i.id}">${i.posY==null?50:+i.posY}%</b></div><button class="mini" onclick="resetImgPos(${i.id})">رجوع للوسط</button></details>${costRowHtml(i)}<input class="inp" style="margin-top:6px" value="${esc(i.description||"")}" data-desc-id="${i.id}" placeholder="وصف الصنف" maxlength="300" onchange="setDesc(${i.id},this.value)" aria-label="وصف ${esc(i.name)}"><select class="inp" style="margin-top:6px" data-cat-id="${i.id}" onchange="setCat(${i.id},this.value)" aria-label="قسم ${esc(i.name)}">${CATS.map(c=>`<option ${c===i.category?"selected":""}>${c}</option>`).join("")}</select><button class="mini danger" style="margin-top:6px" type="button" onclick="deleteItem(${i.id})">حذف الصنف</button></div>
    <label class="priceBox">سعر البيع<input type="number" min="0" value="${i.price}" data-price-id="${i.id}" onchange="setPrice(${i.id},this.value)" aria-label="سعر بيع ${esc(i.name)} بالجنيه"></label>
    <label class="switch"><input type="checkbox" ${i.available!==false?"checked":""} onchange="setAvail(${i.id},this.checked)"><i></i></label></div>`).join("")}
    <div class="empty" id="admSearchEmpty-items" style="display:none">مفيش نتائج مطابقة لبحثك في الأصناف</div>
    <div class="row2" style="margin-top:10px"><input class="inp" id="newName" placeholder="صنف جديد"><input class="inp" id="newPrice" type="number" min="0" placeholder="السعر"></div>
    <select class="inp" id="newCat" style="margin-top:8px">${CATS.map(c=>`<option>${c}</option>`).join("")}</select><input class="inp" id="newDesc" style="margin-top:8px" placeholder="وصف الصنف (اختياري)" maxlength="300">
    <button class="btn green full" onclick="addItem()">إضافة صنف</button></div>
  <div class="adm-sec"><h3>💾 نسخة احتياطية والأمان</h3>
    <div style="display:flex;gap:8px;flex-wrap:wrap">
    <button class="mini" onclick="exportBackup()">تنزيل نسخة احتياطية</button>
    <a class="mini" href="qr-print.html" target="_blank" rel="noopener" style="text-decoration:none">🖨️ طباعة QR المينيو</a>
    <a class="mini" href="qr.svg" download="dodo-menu-qr.svg" style="text-decoration:none">تحميل الـQR</a>
    <label class="mini" style="display:inline-flex;align-items:center">استرجاع نسخة<input type="file" accept=".json" style="display:none" onchange="importBackup(this)"></label>
    <button class="mini danger" onclick="lockAdmin()">تسجيل الخروج</button></div></div>`,true);
  openPos.forEach(id=>{const d=document.querySelector('.posBox[data-pos-id="'+id+'"]');if(d)d.open=true});
}
function saveSettings(){const wa=normPhone($("sWa").value);if(!isEgyptianMobile(wa)){toast("اكتب رقم واتساب مصري صحيح");return}settings.name=$("sName").value.trim().slice(0,80)||settings.name;settings.slogan=$("sSlogan").value.trim().slice(0,120);settings.whatsapp=wa;settings.address=$("sAddr").value.trim().slice(0,300);saveAll();renderHero();sbSyncMenuSettings(false).then(ok=>toast(ok?"اتحفظت البيانات واتزامنت ✅":"اتحفظت البيانات على الجهاز، والمزامنة هتكمل لما النت يرجع"))}
function saveHours(){settings.open=Math.min(23,Math.max(0,+$("sOpen").value||0));settings.close=Math.min(23,Math.max(0,+$("sClose").value||0));settings.prep=$("sPrep").value.trim();settings.ramadan=$("sRamadan").checked;settings.rOpen=Math.min(23,Math.max(0,+$("sROpen").value||0));settings.rClose=Math.min(23,Math.max(0,+$("sRClose").value||0));saveAll();renderHero();sbSyncMenuSettings(false);toast("اتحفظت المواعيد ✅")}
function saveOffer(){settings.offer=$("sOffer").value.trim();settings.minOrder=+$("sMin").value||0;settings.zones=$("sZones").value;saveAll();renderHero();sbSyncMenuSettings(false);toast("اتحفظ ✅")}
function clearOrders(){window.scrollTo({top:0});openSheet(`${xBtn}<h2>مسح الطلبات؟</h2><div class="sub">هيتمسح كل الطلبات المسجلة من الموقع والتطبيق وكل الأجهزة، ومش هترجع تاني. الطلبات الجديدة اللي توصل بعد المسح هتظهر عادي، ورقم الطلب الجاي هيبدأ من 1.</div><button class="btn full" style="background:#b3261e;color:#fff" onclick="doClearOrders()">أيوه، امسح الكل</button><button class="btn full" style="margin-top:8px" onclick="renderAdmin()">لأ، رجوع</button>`)}
async function doClearOrders(){
  clearedOrdersBefore=new Date().toISOString();store.set("clearedOrdersBefore",clearedOrdersBefore);
  clearedRemoteOrderIds=[...new Set([...clearedRemoteOrderIds,...orders.filter(o=>o.remoteId).map(o=>o.remoteId)])];
  store.set("clearedRemoteOrderIds",clearedRemoteOrderIds);
  orders=[];orderSeq=0;orderSeqDate=todayKey();
  store.set("pendingRemoteOrders",[]);store.set("pendingStatusUpdates",[]);store.set("customerOrders",[]);store.remove("lastOrder");
  lastRemoteOrderAt=clearedOrdersBefore;store.set("lastRemoteOrderAt",lastRemoteOrderAt);
  saveAll();renderAdmin();toast("اتمسحت الطلبات وبتتزامن ✅");
  const ok=await touchAdminState("clearedOrdersBefore");
  if(ok===null)toast("اتمسحت على الجهاز ده، والمزامنة هتكمل لما النت يرجع");
}
function orderKey(o){return o.remoteId||o.code||("local-"+orderSaleFingerprint(o))}
function findOrderByKey(key){return orders.find(o=>orderKey(o)===key)}
function queueStatusUpdate(remoteId,status){
  let q=store.get("pendingStatusUpdates",[]);if(!Array.isArray(q))q=[];
  q=q.filter(x=>x&&x.remoteId!==remoteId);q.push({remoteId,status,at:new Date().toISOString()});
  store.set("pendingStatusUpdates",q.slice(-50));
}
let _flushStatusBusy=false;
async function flushPendingStatusUpdates(){if(_flushStatusBusy)return;_flushStatusBusy=true;try{return await flushPendingStatusUpdatesNow()}finally{_flushStatusBusy=false}}
async function flushPendingStatusUpdatesNow(){
  if(!adminUnlocked)return;
  const q=store.get("pendingStatusUpdates",[]);if(!Array.isArray(q)||!q.length)return;
  const rev={"جديد":"pending","تجهيز":"preparing","جاهز":"ready","تم التسليم":"completed","ملغي":"cancelled"};
  const left=[];
  for(const u of q){
    const r=await sb("orders?id=eq."+encodeURIComponent(u.remoteId),"PATCH",{status:rev[normalizeStatus(u.status)]||"pending"},"return=representation");
    if(r===null)left.push(u);
  }
  store.set("pendingStatusUpdates",left);
  if(left.length<q.length)toast("اتزامنت حالات الطلبات المعلقة ✅");
}
function setStatus(key,st){
  const o=findOrderByKey(decodeURIComponent(key));if(!o)return;
  st=normalizeStatus(st);
  const prev=normalizeStatus(o.status);o.status=st;
  if(st==="ملغي"&&prev!=="ملغي")applyOrderStock(o,-1);
  else if(prev==="ملغي"&&st!=="ملغي")applyOrderStock(o,1);
  saveAll();toast("حالة الطلب "+(o.code||o.num)+": "+st);
  if(o.remoteId){
    queueStatusUpdate(o.remoteId,st);
    flushPendingStatusUpdates().then(()=>{
      const q=store.get("pendingStatusUpdates",[]);
      if(Array.isArray(q)&&q.some(x=>x.remoteId===o.remoteId))toast("الحالة اتحفظت على الجهاز وهتتزامن لما النت يرجع");
    });
  }
}
function deleteStaff(i){const x=staff[i];if(!x)return;staff.splice(i,1);if(x.id)staffDeletes[x.id]=new Date().toISOString();saveAll();renderAdmin();touchAdminState("staffDeletes");touchAdminState("staff")}
function approveReview(i){const r=reviews[i];if(!r)return;r.ok=true;r.updatedAt=new Date().toISOString();saveAll();renderReviews();renderAdmin();touchAdminState("reviews");sbSyncMenuSettings(false)}
function deleteReview(i){const r=reviews[i];if(!r)return;reviews.splice(i,1);if(r.id)reviewDeletes[r.id]=new Date().toISOString();saveAll();renderReviews();renderAdmin();touchAdminState("reviewDeletes");touchAdminState("reviews");sbSyncMenuSettings(false)}
async function addStaff(){const name=$("stName").value.trim().slice(0,80),pin=$("stPin").value.trim(),role=$("stRole").value.trim().slice(0,80);if(!name||!/^[0-9]{4,8}$/.test(pin)){toast("اكتب الاسم ورقم سري 4-8 أرقام");return}if(staff.some(x=>normName(x.name)===normName(name))){toast("الموظف ده موجود أصلًا");return}const pinHash=await hashPin(pin);if(!pinHash){toast("ما قدرناش نحفظ الرقم السري بأمان على الجهاز ده");return}staff.push({id:(crypto.randomUUID?crypto.randomUUID():"staff-"+Date.now()),name,pinHash,role,updatedAt:new Date().toISOString()});saveAll();renderAdmin({resetForm:true});const ok=await touchAdminState("staff");toast(ok===null?"اتضاف الموظف على الجهاز، والمزامنة هتكمل لما النت يرجع":"اتضاف الموظف واتزامن ✅")}
function refreshAdminItemImage(i){const src=itemImg(i);const t=$("admImg"+i.id);if(t){t.src=src;t.style.objectPosition=imgPos(i)}const pv=$("posPrev"+i.id);if(pv){pv.src=src;pv.style.objectPosition=imgPos(i)}}
function uploadItemImage(id,input){const f=input.files[0];if(!f)return;if(!/^image\//.test(f.type)||f.size>15000000){toast("اختار صورة صحيحة أقل من 15MB");input.value="";return}const img=new Image();img.onerror=()=>{toast("ما قدرناش نقرأ الصورة دي");URL.revokeObjectURL(img.src)};img.onload=()=>{const c=document.createElement("canvas");const scale=Math.min(1,520/img.width);c.width=img.width*scale;c.height=img.height*scale;c.getContext("2d").drawImage(img,0,0,c.width,c.height);const url=c.toDataURL("image/jpeg",.55);const i=itemById(id);if(i){i.img=url;i.customImg=true;i.customImgAt=new Date().toISOString();settings.imgVersion=String(Date.now())+":"+id;saveAll();renderGrid();refreshAdminItemImage(i);sbSyncMenuSettings(false);toast("اتحفظت الصورة ✅")}URL.revokeObjectURL(img.src)};img.src=URL.createObjectURL(f);input.value=""}
function removeItemImage(id){if(!confirm("متأكد إنك عايز تحذف صورة الصنف وترجع للصورة الأصلية؟"))return;const i=itemById(id),d=i?(defaultByName(i.name)||defaultById(id)):null;if(i){i.img=d?d.img:"";i.customImg=false;delete i.customImgAt;settings.imgVersion=String(Date.now())+":"+id;saveAll();renderGrid();refreshAdminItemImage(i);sbSyncMenuSettings(false);toast("اتحذفت الصورة")}}
function setImgPos(id,axis,v){const i=itemById(id);if(!i)return;if(axis==="x")i.posX=+v;else i.posY=+v;const img=$("posPrev"+id);if(img)img.style.objectPosition=imgPos(i);const lab=$(axis==="x"?"posX"+id:"posY"+id);if(lab)lab.textContent=v+"%";const t=$("admImg"+id);if(t)t.style.objectPosition=imgPos(i);renderGrid()}
function saveImgPos(){saveAll();sbSyncMenuSettings(false);toast("اتحفظ موضع الصورة واتزامن ✅")}
function resetImgPos(id){const i=itemById(id);if(i){i.posX=50;i.posY=50;saveAll();renderGrid();refreshAdminItemImage(i);["X","Y"].forEach(a=>{const r=$("posRange"+a+id);if(r)r.value=50;const l=$("pos"+a+id);if(l)l.textContent="50%"});sbSyncMenuSettings(false)}}

/* مزامنة بيانات الإدارة الخاصة بين التطبيق والموقع (admin_state):
   موظفون (الرقم السري مهشّم)، تقييمات، وخطوط أساس الزيارات والمخزون.
   ما بتظهرش للعميل؛ التقييمات المعتمدة بس بتروح للعميل عبر الإعدادات. */
async function hashPin(pin){try{if(!crypto.subtle||!crypto.getRandomValues)return "";const salt=crypto.getRandomValues(new Uint8Array(16));const key=await crypto.subtle.importKey("raw",new TextEncoder().encode("dodo-staff:"+pin),"PBKDF2",false,["deriveBits"]);const bits=await crypto.subtle.deriveBits({name:"PBKDF2",salt,iterations:120000,hash:"SHA-256"},key,256);const hex=a=>[...new Uint8Array(a)].map(x=>x.toString(16).padStart(2,"0")).join("");return "pbkdf2$120000$"+hex(salt)+"$"+hex(bits)}catch(e){return ""}}
async function wrapLegacyPinHash(old){try{if(!crypto.subtle||!crypto.getRandomValues||!/^[a-f0-9]{64}$/i.test(old||""))return old||"";const salt=crypto.getRandomValues(new Uint8Array(16));const key=await crypto.subtle.importKey("raw",new TextEncoder().encode("dodo-staff-legacy:"+old),"PBKDF2",false,["deriveBits"]);const bits=await crypto.subtle.deriveBits({name:"PBKDF2",salt,iterations:120000,hash:"SHA-256"},key,256);const hex=a=>[...new Uint8Array(a)].map(x=>x.toString(16).padStart(2,"0")).join("");return "pbkdf2-legacy$120000$"+hex(salt)+"$"+hex(bits)}catch(e){return old||""}}
let adminStateAt=store.get("adminStateAt",{})||{};
function adminStateValue(k){
  if(k==="staff")return staff.map(s=>({id:s.id||"",name:s.name,role:s.role||"",pinHash:s.pinHash||"",updatedAt:s.updatedAt||""}));
  if(k==="reviews")return reviews;
  if(k==="visitsBaseline")return {value:visitsBaseline};
  if(k==="inventoryBaselineAt")return {value:inventoryBaselineAt};
  if(k==="costDeletes")return costDeletes;
  if(k==="clearedOrdersBefore")return {value:clearedOrdersBefore};
  if(k==="saleDateMoves")return saleDateMoves;
  if(k==="stockClaims")return stockClaims;
  if(k==="staffDeletes")return staffDeletes;
  if(k==="reviewDeletes")return reviewDeletes;
  return null;
}
async function touchAdminState(k){if(!adminUnlocked)return null;
  adminStateAt[k]=new Date().toISOString();store.set("adminStateAt",adminStateAt);
  if(k==="staff"){let migrated=false;for(const s of staff){if(s.pin&&!s.pinHash){s.pinHash=await hashPin(s.pin);migrated=true}if(s.pin){delete s.pin;migrated=true}if(/^[a-f0-9]{64}$/i.test(s.pinHash||"")){s.pinHash=await wrapLegacyPinHash(s.pinHash);migrated=true}if(!s.id){s.id=crypto.randomUUID?crypto.randomUUID():"staff-"+Date.now()+"-"+Math.random().toString(16).slice(2);migrated=true}if(!s.updatedAt){s.updatedAt=new Date().toISOString();migrated=true}}if(migrated)saveAll()}
  return await sb("admin_state?on_conflict=key","POST",{key:k,value:adminStateValue(k),updated_at:adminStateAt[k]},"resolution=merge-duplicates,return=minimal");
}
async function sbSyncAdminState(){if(!adminUnlocked)return false;let stateOk=true;const touch=async k=>{const r=await touch(k);if(r===null)stateOk=false;return r};
  const rows=await sb("admin_state?select=key,value,updated_at&limit=100");
  if(!Array.isArray(rows))return false;
  const remote=Object.fromEntries(rows.map(r=>[r.key,r]));
  let changed=false;
  /* علامة مسح الطلبات: الأحدث يكسب، والمحذوف يتشال من الجهاز ده فورًا */
  const rc=remote.clearedOrdersBefore;
  if(rc&&rc.value&&rc.value.value){
    const remoteCut=String(rc.value.value);
    if(remoteCut>clearedOrdersBefore){clearedOrdersBefore=remoteCut;store.set("clearedOrdersBefore",clearedOrdersBefore);if(applyClearedOrders())changed=true}
    else if(clearedOrdersBefore>remoteCut)await touch("clearedOrdersBefore");
  }else if(clearedOrdersBefore){
    await touch("clearedOrdersBefore");
  }
  /* حذف التكاليف: دمج لكل مفتاح بالأحدث بدل استبدال الكل */
  const rd=remote.costDeletes;
  if(rd&&rd.value&&typeof rd.value==="object"){
    let dChanged=false,lNewer=false;
    for(const [k,at] of Object.entries(rd.value)){
      if(!costDeletes[k]||String(at)>costDeletes[k]){costDeletes[k]=String(at);dChanged=true}
    }
    for(const [k,at] of Object.entries(costDeletes)){
      if(!rd.value[k]||at>String(rd.value[k]))lNewer=true;
    }
    if(dChanged){store.set("costDeletes",costDeletes);changed=true;sbSyncCosts()}
    if(lNewer)await touch("costDeletes");
  }else if(Object.keys(costDeletes).length){
    await touch("costDeletes");
  }
  /* نقل المبيعات لأيام تانية: دمج كل بيعة لوحدها بالأحدث، فلا نقل يضيع ولا بيعة تتكرر */
  const rm=remote.saleDateMoves;
  if(rm&&rm.value&&typeof rm.value==="object"&&!Array.isArray(rm.value)){
    let mChanged=false,mNewer=false;
    for(const [k,e] of Object.entries(rm.value)){
      if(!e||typeof e!=="object")continue;
      const local=saleDateMoves[k];
      if(!local||String(e.at||"")>String(local.at||"")){saleDateMoves[k]=e;mChanged=true}
    }
    for(const [k,e] of Object.entries(saleDateMoves)){
      const r=rm.value[k];
      if(!r||String(e.at||"")>String(r.at||""))mNewer=true;
    }
    if(mChanged){store.set("saleDateMoves",saleDateMoves);changed=true}
    if(mNewer)await touch("saleDateMoves");
  }else if(Object.keys(saleDateMoves).length){
    await touch("saleDateMoves");
  }
  const rsc=remote.stockClaims;
  if(rsc&&rsc.value&&typeof rsc.value==="object"&&!Array.isArray(rsc.value)){
    let scChanged=false,scNewer=false;
    for(const [k,e] of Object.entries(rsc.value)){if(!e||typeof e!=="object")continue;const local=stockClaims[k];if(!local||String(e.at||"")>String(local.at||"")){stockClaims[k]=e;scChanged=true}}
    for(const [k,e] of Object.entries(stockClaims)){const r=rsc.value[k];if(!r||String(e.at||"")>String(r.at||""))scNewer=true}
    if(scChanged){store.set("stockClaims",stockClaims);changed=true;orders.forEach(o=>{const key=o.remoteId||o.code||"";const claim=key?stockClaims[key]:null;if(claim&&claim.state==="deducted"&&!o.stockApplied){o.stockApplied=true;o.stockDeducted=true;o.stockWasApplied=true;o.stockDeductedMap=claim.map||{}}});store.set("orders",orders)}
    if(scNewer)await touch("stockClaims");
  }else if(Object.keys(stockClaims).length)await touch("stockClaims");
  for(const [key,listName,sanitizer,deletesName] of [["staff","staff",sanitizeStaffMember,"staffDeletes"],["reviews","reviews",sanitizeReview,"reviewDeletes"]]){
    const r=remote[key],rd=remote[deletesName];
    let deletes=deletesName==="staffDeletes"?staffDeletes:reviewDeletes;
    let dChanged=false,dNewer=false;
    if(rd&&rd.value&&typeof rd.value==="object"){for(const [id,at] of Object.entries(rd.value)){if(!deletes[id]||String(at)>deletes[id]){deletes[id]=String(at);dChanged=true}}for(const [id,at] of Object.entries(deletes)){if(!rd.value[id]||at>String(rd.value[id]))dNewer=true}}
    else if(Object.keys(deletes).length)dNewer=true;
    let list=(listName==="staff"?staff:reviews).map(sanitizer).filter(Boolean);
    const byId=new Map(list.map(x=>[x.id,x]));let lChanged=false,lNewer=false;
    if(r&&Array.isArray(r.value)){for(const raw of r.value){const x=sanitizer(raw);if(!x)continue;const local=byId.get(x.id);if(!local||String(x.updatedAt||r.updated_at||"")>String(local.updatedAt||"")){byId.set(x.id,x);lChanged=true}}for(const x of byId.values()){const remoteItem=r.value.find(y=>String(y.id||"")===x.id);if(!remoteItem||String(x.updatedAt||"")>String(remoteItem.updatedAt||""))lNewer=true}}
    else if(byId.size)lNewer=true;
    for(const [id,at] of Object.entries(deletes)){const x=byId.get(id);if(x&&String(at)>=String(x.updatedAt||"")){byId.delete(id);lChanged=true}}
    list=[...byId.values()];
    if(listName==="staff")staff=list;else reviews=list;
    if(deletesName==="staffDeletes")staffDeletes=deletes;else reviewDeletes=deletes;
    if(dChanged||lChanged){changed=true;saveAll()}
    if(dNewer)await touch(deletesName);
    if(lNewer)await touch(key);
    adminStateAt[key]=new Date().toISOString();store.set("adminStateAt",adminStateAt);
  }
  for(const k of ["visitsBaseline","inventoryBaselineAt"]){
    const r=remote[k],localAt=adminStateAt[k]||"";
    const localVal=adminStateValue(k);
    const localHas=k==="staff"||k==="reviews"?(Array.isArray(localVal)&&localVal.length>0):!!(localVal&&localVal.value);
    if(r&&(!localAt||String(r.updated_at)>localAt)){
      if(k==="staff"&&Array.isArray(r.value)){staff=r.value;changed=true}
      else if(k==="reviews"&&Array.isArray(r.value)){reviews=r.value;changed=true}
      else if(k==="visitsBaseline"&&r.value){visitsBaseline=+r.value.value||0;store.set("visitsBaseline",visitsBaseline);changed=true}
      else if(k==="inventoryBaselineAt"&&r.value&&r.value.value){inventoryBaselineAt=r.value.value;store.set("inventoryBaselineAt",inventoryBaselineAt);changed=true}
      adminStateAt[k]=r.updated_at;store.set("adminStateAt",adminStateAt);
    }else if(localHas&&(!r||localAt>String(r.updated_at))){
      await touch(k);
    }else if(localHas&&!localAt){
      await touch(k);
    }
  }
  if(changed){saveAll();renderReviews();if(adminUnlocked)renderAdmin()}
  return stateOk;
}
/* ===== تكلفة المنتج والربح (داخلي فقط) ===== */
const fmtMoney=n=>{const v=Math.round((+n||0)*100)/100;return Number.isInteger(v)?String(v):v.toFixed(2).replace(/0+$/,"").replace(/\.$/,"")};
function costOf(name,cat){const n=normName(name);let v=cat?itemCosts[n+"|"+cat]:undefined;
  if(v==null)v=itemCosts[n];
  if(v==null){const k=Object.keys(itemCosts).find(k=>k.startsWith(n+"|"));if(k)v=itemCosts[k]}
  return v==null||v===""||!Number.isFinite(+v)?null:+v}
function profitHtml(i){const c=costOf(i.name,i.category);if(c==null)return '<span class="profit" style="color:var(--muted)">الربح: —</span>';
  const pr=(+i.price||0)-c,pct=+i.price>0?Math.round(pr/+i.price*1000)/10:null;
  return `<span class="profit${pr<0?" neg":""}">الربح: ${fmtMoney(pr)} جنيه${pct==null?"":` (${fmtMoney(pct)}٪ من سعر البيع)`}</span>`}
function costRowHtml(i){const c=costOf(i.name,i.category);
  return `<div class="costRow"><span>تكلفة المنتج</span><input type="number" min="0" step="any" inputmode="decimal" placeholder="—" value="${c==null?"":c}" data-cost-id="${i.id}" oninput="scheduleCost(${i.id},this.value)" onchange="commitCost(${i.id},this.value)" onblur="commitCost(${i.id},this.value)" aria-label="تكلفة منتج ${esc(i.name)} بالجنيه"><span>جنيه</span><span id="profit${i.id}">${profitHtml(i)}</span></div>`}
let _costTimers={};
function scheduleCost(id,v){clearTimeout(_costTimers[id]);_costTimers[id]=setTimeout(()=>setCost(id,v),700)}
function commitCost(id,v){if(_costTimers[id]){clearTimeout(_costTimers[id]);delete _costTimers[id];setCost(id,v)}}
function setCost(id,v){const i=itemById(id);if(!i)return;const k=normName(i.name)+"|"+(i.category||"");
  itemCostAt[k]=new Date().toISOString();
  if(v===""||v==null||!Number.isFinite(+v)){delete itemCosts[k];costDeletes[k]=itemCostAt[k]}else{itemCosts[k]=Math.max(0,+v);delete costDeletes[k]}
  saveAll();const el=$("profit"+id);if(el)el.innerHTML=profitHtml(i);refreshProfitStats();sbPushCost(k).then(ok=>toast(ok?"اتحفظت التكلفة واتزامنت ✅":"اتحفظت التكلفة على الجهاز، والمزامنة هتكمل لما النت يرجع"))}
/* مزامنة التكاليف بين التطبيق والموقع: جدول item_costs في Supabase،
   ما بيظهرش للعميل في المينيو. الدمج: المحلي والبعيد يتحدوا،
   والمحلي المدخل على الجهاز ده يكسب عند التعارض ويترفع. */
async function sbPushCost(k){if(!adminUnlocked)return false;
  const c=itemCosts[k];const parts=k.split("|");
  if(c==null){const r=await sb("item_costs?cost_key=eq."+encodeURIComponent(k),"DELETE",null,"return=representation");const t=await touchAdminState("costDeletes");return r!==null&&t!==null}
  const r=await sb("item_costs?on_conflict=cost_key","POST",{cost_key:k,item_name:parts[0]||k,category:parts.slice(1).join("|"),cost:+c,updated_at:itemCostAt[k]||new Date().toISOString()},"resolution=merge-duplicates,return=minimal");
  return r!==null;
}
let _costsSyncing=null;
async function sbSyncCosts(){if(!adminUnlocked)return false;
  if(_costsSyncing)return _costsSyncing;
  _costsSyncing=(async()=>{
    let rows=null;
    for(let attempt=0;attempt<3&&!Array.isArray(rows);attempt++){
      rows=await sb("item_costs?select=cost_key,cost,updated_at");
      if(!Array.isArray(rows)&&attempt<2)await new Promise(r=>setTimeout(r,800*(attempt+1)));
    }
    if(!Array.isArray(rows))return false;
    const remote=Object.fromEntries(rows.map(r=>[r.cost_key,r]));
    let changed=false;
    /* الأحدث يكسب: قبل كده المحلي كان بيكسب دايمًا ويرفع قيمته القديمة
       فوق قيمة الجهاز التاني، فتعديل التطبيق ما يظهرش على الموقع والعكس.
       التكاليف القديمة من غير وقت تعديل: نسخة التطبيق هي المرجع
       (محمد سجّل تكاليفه على التطبيق) والمتصفح بياخد اللي في قاعدة البيانات. */
    const isApp=/DodoApp/.test(navigator.userAgent||"");
    /* حذف أحدث من أي نسخة يمسح المحلي والبعيد */
    for(const k of Object.keys(costDeletes)){
      const r=remote[k];
      if(costDeletes[k]>(itemCostAt[k]||"")&&(!r||costDeletes[k]>String(r.updated_at||""))){
        if(itemCosts[k]!=null){delete itemCosts[k];changed=true}
        itemCostAt[k]=costDeletes[k];
        if(r){await sb("item_costs?cost_key=eq."+encodeURIComponent(k),"DELETE",null,"return=minimal");delete remote[k]}
      }
    }
    rows.forEach(r=>{
      const k=r.cost_key,rat=String(r.updated_at||""),lat=itemCostAt[k]||"";
      if(!remote[k])return;
      if(lat&&lat>rat)return; /* المحلي أحدث: هيترفع تحت */
      if(!lat&&isApp&&itemCosts[k]!=null&&+itemCosts[k]!==+r.cost){
        itemCostAt[k]=new Date().toISOString();changed=true;return;
      }
      if(itemCosts[k]==null||+itemCosts[k]!==+r.cost){itemCosts[k]=+r.cost;changed=true}
      if(itemCostAt[k]!==rat){itemCostAt[k]=rat;changed=true}
    });
    const payload=[];
    Object.keys(itemCosts).forEach(k=>{
      if(costDeletes[k]&&costDeletes[k]>=(itemCostAt[k]||""))return;
      const r=remote[k],lat=itemCostAt[k]||"";
      if(r&&+r.cost===+itemCosts[k])return;
      if(r&&lat&&lat<=String(r.updated_at||""))return;
      if(r&&!lat&&!isApp)return;
      if(!lat)itemCostAt[k]=new Date().toISOString();
      const parts=k.split("|");
      payload.push({cost_key:k,item_name:parts[0]||k,category:parts.slice(1).join("|"),cost:+itemCosts[k],updated_at:itemCostAt[k]});
    });
    for(let i=0;i<payload.length;i+=25){
      let ok=null;
      for(let attempt=0;attempt<3&&ok===null;attempt++){
        ok=await sb("item_costs?on_conflict=cost_key","POST",payload.slice(i,i+25),"resolution=merge-duplicates,return=minimal");
        if(ok===null&&attempt<2)await new Promise(r=>setTimeout(r,800*(attempt+1)));
      }
      if(ok===null)return false;
    }
    if(changed||payload.length){saveAll();if(adminUnlocked)renderAdmin()}
    return true;
  })();
  try{return await _costsSyncing}finally{_costsSyncing=null}
}
function profitCalc(inPeriod){let profit=0,sales=0;const missing=new Set();
  orders.filter(o=>!isCancelledStatus(o.status)&&inPeriod(saleEffectiveDate("order",o))).forEach(o=>{sales++;(o.lines||[]).forEach(l=>{
    const qty=+l.qty||0,c=costOf(l.name,l.category);let extraCost=0,extraMissing=false;
    (l.extras||[]).forEach(x=>{const ec=costOf(x,"الإضافات");if(ec==null){missing.add(x);extraMissing=true}else extraCost+=ec*qty});
    if(c==null){missing.add(l.name);return}
    if(extraMissing)return;
    profit+=(+l.total||(+l.price||0)*qty)-c*qty-extraCost;})});
  manualSales.filter(x=>inPeriod(saleEffectiveDate("manual",x))).forEach(x=>{sales++;const c=costOf(x.name);
    if(c==null){missing.add(x.name);return}
    profit+=(+x.amount||0)-c*(+x.qty||0);});
  return {profit:Math.round(profit*100)/100,missing:[...missing],sales}}
function profitStats(){const tk=todayKey(),mk=tk.slice(0,7);
  return {today:profitCalc(d=>dateKeyOf(d)===tk),month:profitCalc(d=>dateKeyOf(d).slice(0,7)===mk),
    noCost:items.filter(i=>costOf(i.name,i.category)==null).length}}
function profitStatsHtml(){const s=profitStats();
  const miss=[...new Set([...s.today.missing,...s.month.missing])];
  return `<div class="stat"><b id="profitTodayStat" style="color:${s.today.profit<0?"#c0392b":"var(--green)"}">${fmtMoney(s.today.profit)}</b><span>ربح النهاردة جنيه (طلبات + يدوي)</span></div>`
  +`<div class="stat"><b id="profitMonthStat" style="color:${s.month.profit<0?"#c0392b":"var(--green)"}">${fmtMoney(s.month.profit)}</b><span>ربح الشهر جنيه (طلبات + يدوي)</span></div>`
  +`<div class="stat"><b id="noCostStat">${s.noCost}</b><span>صنف من غير تكلفة مدخلة</span></div>`
  +(miss.length?`<div style="flex-basis:100%;font-size:12px;color:var(--muted)">⚠️ ربح أصناف اتباعت وتكلفتها مش مدخلة غير محسوب: ${miss.map(esc).join("، ")}</div>`:"")
  +(!s.today.sales?`<div style="flex-basis:100%;font-size:12px;color:var(--muted)">ℹ️ ربح النهاردة صفر لأن لسه مفيش طلبات أو مبيعات يدوية مسجلة النهاردة، مش لأن التكلفة ناقصة.</div>`:"")}
function refreshProfitStats(){const s=profitStats();
  const a=$("profitTodayStat"),b=$("profitMonthStat"),c=$("noCostStat");
  if(a){a.textContent=fmtMoney(s.today.profit);a.style.color=s.today.profit<0?"#c0392b":"var(--green)"}
  if(b){b.textContent=fmtMoney(s.month.profit);b.style.color=s.month.profit<0?"#c0392b":"var(--green)"}
  if(c)c.textContent=s.noCost}
function setPrice(id,v){const i=itemById(id);if(i){if(!(+v>0)||+v>1000000){toast("السعر لازم يكون أكبر من صفر");renderAdmin();return}i.price=+v;saveAll();renderGrid();const el=$("profit"+id);if(el)el.innerHTML=profitHtml(i);refreshProfitStats();sbSyncMenuSettings(false)}}
function setAvail(id,v){const i=itemById(id);if(i){i.available=v;i.stockAutoOff=false;saveAll();renderGrid();sbSyncMenuSettings(false)}}
function setDesc(id,v){const i=itemById(id);if(!i)return;i.description=String(v||"").trim().slice(0,300);saveAll();sbSyncMenuSettings(false);toast("اتحفظ الوصف وبيتزامن ✅")}
function setCat(id,v){const i=itemById(id);if(!i||!CATS.includes(v))return;i.category=v;fixCategories(items);saveAll();renderGrid();renderAdmin();sbSyncMenuSettings(false);toast("اتنقل الصنف لقسم "+v+" وبيتزامن ✅")}
async function deleteItem(id){
  const i=itemById(id);if(!i)return;
  if(!confirm("متأكد إنك عايز تحذف صنف «"+i.name+"» نهائيًا من المينيو؟"))return;
  const r=await sb("menu_items?id=eq."+sbUuid(id),"DELETE",null,"return=representation");
  if(!Array.isArray(r)||!r.length){toast("الحذف ما تمش — الاتصال أو الصلاحيات رفضت، الصنف زي ما هو");return}
  items=items.filter(x=>x.id!==id);cart=cart.filter(l=>l.id!==id);
  if(sbBaselineItems)sbBaselineItems.delete(id);
  saveAll();renderGrid();renderAdmin();toast("اتحذف الصنف من المينيو ✅");
}
function addItem(){const name=$("newName").value.trim().slice(0,120),price=+$("newPrice").value,category=$("newCat").value,desc=($("newDesc")?.value||"").trim().slice(0,300);
  if(!name||!(price>0)||price>1000000||!CATS.includes(category)){toast("اكتب اسم الصنف وسعر صحيح وقسم صحيح");return}
  if(items.some(i=>normName(i.name)===normName(name)&&i.category===category)){toast("الصنف ده موجود في نفس القسم");return}
  const id=Math.max(0,...items.map(i=>i.id))+1;
  items.push({id,name,price,category,description:desc||(name+" من مطبخ دودو، يتحضر طازة بعد الطلب."),available:true,tags:["new"],img:LOGO});
  saveAll();renderGrid();renderAdmin({resetForm:true});sbSyncMenuSettings(false);toast("اتضاف الصنف وبيتزامن ✅")}
function exportBackup(){
  const data={app:"matbakh-dodo",backupVersion:2,exportedAt:new Date().toISOString(),settings,items,orders,reviews,staff,staffDeletes,reviewDeletes,visits,visitsBaseline,visitsRemote,orderSeq,orderSeqDate,inventory,manualSales,deletedSaleIds,saleDateMoves,inventoryBaselineAt,itemCosts,itemCostAt,costDeletes,stockClaims,clearedOrdersBefore,clearedRemoteOrderIds,adminStateAt,pendingRemoteOrders:store.get("pendingRemoteOrders",[]),pendingStatusUpdates:store.get("pendingStatusUpdates",[]),pendingMenuSync:store.get("pendingMenuSync",null)};
  const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:"application/json"}));
  a.download="matbakh-dodo-backup.json";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);toast("نزلت النسخة الاحتياطية ✅ — الملف فيه بيانات طلبات، احفظه في مكان آمن");
}
function importBackup(input){
  const f=input.files[0];if(!f)return;
  if(f.size>20000000){toast("ملف النسخة كبير زيادة عن اللازم");input.value="";return}
  f.text().then(async t=>{try{
    const d=JSON.parse(t);
    const isObj=x=>x&&typeof x==="object"&&!Array.isArray(x);
    const valid=d&&isObj(d)&&d.app==="matbakh-dodo"&&isObj(d.settings)&&Array.isArray(d.items)&&d.items.length&&d.items.every(x=>isObj(x)&&typeof x.name==="string"&&x.name.trim()&&+x.price>0&&typeof x.category==="string")&&(!d.orders||Array.isArray(d.orders))&&(!d.staff||Array.isArray(d.staff))&&(!d.reviews||Array.isArray(d.reviews))&&(!d.manualSales||Array.isArray(d.manualSales))&&(!d.inventory||isObj(d.inventory))&&(!d.itemCosts||isObj(d.itemCosts));
    if(!valid){toast("الملف ده مش نسخة احتياطية صحيحة لمطبخ دودو");input.value="";return}
    if(!confirm("استرجاع النسخة هيكتب فوق البيانات الحالية ("+d.items.length+" صنف) ويزامنها. متأكد؟")){input.value="";return}
    const now=new Date().toISOString();
    settings=Object.assign({},DEF_SETTINGS,d.settings||{});delete settings.cash;
    settings.name=String(settings.name||"مطبخ دودو").slice(0,80);settings.slogan=String(settings.slogan||"").slice(0,120);settings.whatsapp=String(settings.whatsapp||"").replace(/\D/g,"").slice(0,15);settings.address=String(settings.address||"").slice(0,300);
    if(!d.settings||d.settings.zonesVersion!==2){settings.zones=DEF_SETTINGS.zones;settings.zonesVersion=2}
    const seenItemIds=new Set();
    items=d.items.map((x,idx)=>{let id=Number.isInteger(+x.id)&&+x.id>0?+x.id:idx+1;if(seenItemIds.has(id))id=1000+idx;seenItemIds.add(id);const item={id,name:String(x.name).trim().slice(0,120),price:Math.min(1000000,+x.price||0),category:String(x.category).slice(0,80),description:String(x.description||"").slice(0,300),available:x.available!==false,tags:Array.isArray(x.tags)?x.tags.filter(t=>["popular","new"].includes(t)):[],img:String(x.img||""),customImg:!!x.customImg,customImgAt:x.customImgAt,posX:x.posX,posY:x.posY,stockAutoOff:!!x.stockAutoOff};item.img=itemImg(item);item.customImg=freshCustom(item.img,item.customImgAt);return item});
    orders=(d.orders||[]).map(sanitizeStoredOrder).filter(Boolean);
    reviews=(d.reviews||[]).map(sanitizeReview).filter(Boolean).map(r=>({...r,updatedAt:now}));
    staff=(d.staff||[]).map(sanitizeStaffMember).filter(Boolean).map(x=>({...x,updatedAt:now}));
    staffDeletes=isObj(d.staffDeletes)?d.staffDeletes:{};reviewDeletes=isObj(d.reviewDeletes)?d.reviewDeletes:{};
    inventory=isObj(d.inventory)?Object.fromEntries(Object.entries(d.inventory).map(([id,v])=>[id,{qty:v&&v.qty!=null?Math.max(0,+v.qty||0):null,min:Math.max(0,+v?.min||0),unit:STOCK_UNITS.includes(v?.unit)?v.unit:"قطعة",updatedAt:now}])):{};
    manualSales=(d.manualSales||[]).map(sanitizeManualSale).filter(Boolean);
    deletedSaleIds=Array.isArray(d.deletedSaleIds)?d.deletedSaleIds.map(String):[];
    saleDateMoves=isObj(d.saleDateMoves)?d.saleDateMoves:{};
    stockClaims=isObj(d.stockClaims)?d.stockClaims:{};
    itemCosts=isObj(d.itemCosts)?Object.fromEntries(Object.entries(d.itemCosts).filter(([,v])=>Number.isFinite(+v)).map(([k,v])=>[k,Math.max(0,+v)])):{};
    itemCostAt=Object.fromEntries(Object.keys(itemCosts).map(k=>[k,now]));
    costDeletes=isObj(d.costDeletes)?d.costDeletes:{};
    clearedOrdersBefore=String(d.clearedOrdersBefore||"");clearedRemoteOrderIds=Array.isArray(d.clearedRemoteOrderIds)?d.clearedRemoteOrderIds.map(String):[];
    visitsBaseline=Math.max(0,+d.visitsBaseline||0);visitsRemote=d.visitsRemote==null?null:Math.max(0,+d.visitsRemote||0);
    inventoryBaselineAt=d.inventoryBaselineAt||now;visits=Math.max(0,+d.visits||0);orderSeq=Math.max(0,+d.orderSeq||0);orderSeqDate=d.orderSeqDate||"";resetOrderSeqIfNewDay();
    adminStateAt=isObj(d.adminStateAt)?d.adminStateAt:{};
    store.set("pendingRemoteOrders",Array.isArray(d.pendingRemoteOrders)?d.pendingRemoteOrders.slice(-20):[]);
    store.set("pendingStatusUpdates",Array.isArray(d.pendingStatusUpdates)?d.pendingStatusUpdates.slice(-50):[]);
    if(d.pendingMenuSync)store.set("pendingMenuSync",d.pendingMenuSync);else store.remove("pendingMenuSync");
    store.set("clearedOrdersBefore",clearedOrdersBefore);store.set("clearedRemoteOrderIds",clearedRemoteOrderIds);store.set("visitsBaseline",visitsBaseline);store.set("visitsRemote",visitsRemote);store.set("adminStateAt",adminStateAt);
    customer=clearedCustomer();store.remove("customer");
    sbBaselineItems=null;sbBaselineSettings="";
    saveAll();renderHero();renderGrid();renderReviews();renderAdmin();
    const results=await Promise.all([sbSyncMenuSettings(false),sbSyncInventorySales(),sbSyncCosts(),touchAdminState("staff"),touchAdminState("staffDeletes"),touchAdminState("reviews"),touchAdminState("reviewDeletes"),touchAdminState("visitsBaseline"),touchAdminState("inventoryBaselineAt"),touchAdminState("saleDateMoves"),touchAdminState("stockClaims"),touchAdminState("clearedOrdersBefore")]);
    toast(results.every(r=>r!==null&&r!==false)?"اتسترجعت النسخة واتزامنت ✅":"اتسترجعت النسخة على الجهاز، وبعض المزامنة هتكمل لما النت يرجع");
  }catch(e){toast("الملف ده مش نسخة صحيحة");input.value=""}});
}
window.__dodoRenderAdmin=renderAdmin;
window.__dodoOnMenuLoaded=()=>{if(adminUnlocked)renderAdmin()};
$("btnOrderNow").onclick=()=>cart.length?openCart():document.getElementById("menu").scrollIntoView({behavior:"smooth"});
$("btnSettings").onclick=openAdmin;
initCommonPage();
renderCats();
openAdmin();
pollNewOrders();
document.addEventListener("visibilitychange",()=>{if(!document.hidden)pollNewOrders()});
addEventListener("online",()=>{pollNewOrders();retryPendingOrders();flushPendingStatusUpdates();if(adminUnlocked){sbSyncMenuSettings(false);sbSyncInventorySales();sbSyncCosts();sbSyncAdminState()}toast("رجع النت ✅")});
addEventListener("offline",()=>toast("النت قطع — التعديلات هتتحفظ على الجهاز وتتزامن لما يرجع"));
retryPendingOrders();
renderGrid();sbLoad().catch(()=>{menuFirstLoadDone=true;renderGrid()})
