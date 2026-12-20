// ── التنقل
let tab='home';
document.querySelectorAll('nav a').forEach(a=>a.onclick=()=>show(a.dataset.t));
function show(t){tab=t;if(typeof TITLES!=='undefined')$('ptitle').textContent=TITLES[t]||'';document.querySelectorAll('#nav a').forEach(a=>{const active=a.dataset.t==t;a.classList.toggle('on',active);if(active)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});
  document.querySelectorAll('main section').forEach(s=>s.classList.toggle('hide',s.id!='t-'+t));window.scrollTo(0,0);return load(t)}
$('refresh').onclick=()=>{fetchCloudStatus(true);load(tab)};

let OV=null,overviewPending=null;
function latencyValue(v){if(v===null||v===undefined||v===''||typeof v==='boolean')return null;const n=Number(v);return Number.isFinite(n)&&n>=0?Math.round(n):null;}
function latencyText(v){const n=latencyValue(v);return n===null?'—':n+' ms';}
function readingClock(value){const d=new Date(value);return value&&Number.isFinite(d.getTime())?[d.getHours(),d.getMinutes(),d.getSeconds()].map(n=>String(n).padStart(2,'0')).join(':'):'—';}
let pageGeneration=0;
function loadOverview(){
  const generation=cloudGeneration;
  if(overviewPending?.generation===generation)return overviewPending.promise;
  const entry={generation,promise:null};
  entry.promise=rpc('radius_admin_overview').then(result=>{
    if(generation!==cloudGeneration||!S)return;
    if(!result||!result.cards||!Array.isArray(result.nas))throw new Error('بيانات لوحة المعلومات غير صالحة');
    OV=result;renderOV();return result;
  }).finally(()=>{if(overviewPending===entry)overviewPending=null;});
  overviewPending=entry;return entry.promise;
}
function pageNotice(t,msg,error=false){
  const section=$('t-'+t);if(!section)return;
  let n=section.querySelector('[data-load-notice]');
  if(!msg){n?.remove();return;}
  if(!n){n=document.createElement('div');n.dataset.loadNotice='1';n.style.cssText='padding:12px;margin-bottom:10px;border:1px solid var(--div);border-radius:10px;background:var(--card);color:var(--text)';section.prepend(n);}
  n.setAttribute('role',error?'alert':'status');n.textContent=msg;
  if(error){const b=document.createElement('button');b.className='btn';b.textContent='إعادة المحاولة';b.onclick=()=>load(t);n.append(' ',b);}
}
async function load(t){
  if(!S)return;
  const generation=cloudGeneration,my=++pageGeneration;
  const current=()=>S&&generation===cloudGeneration&&my===pageGeneration&&t===tab;
  if(current())pageNotice(t,'جاري تحديث البيانات…');
  try{
    if(t==='activate'){await window.loadRadiusActivation();return;}
    fetchCloudStatus();
    if(['home','nets','fix'].includes(t))await loadOverview();
    else if(!OV)loadOverview().catch(()=>{});
    if(!current())return;
    const tasks={home:()=>loadDash(),ses:()=>loadSes(),log:()=>loadLog(),plans:()=>loadPlans(),cards:()=>loadUsers(),print:()=>initPrint(),single:()=>initSingle(),sales:()=>loadSales(),sub:()=>loadSub(),fix:()=>loadStale()};
    if(tasks[t])await tasks[t]();
  }catch(e){if(current()){pageNotice(t,'تعذر تحديث الصفحة: '+e.message,true);return;}}
  finally{if(current()&&$('t-'+t)?.querySelector('[data-load-notice]')?.getAttribute('role')==='status')pageNotice(t,'');}
}
// ── الحالة
function sysCard(title,state,val,sub){return `<div class="card stat"><div class="l"><span class="dot ${state}"></span>${title}</div><div class="v">${val}</div><div class="s">${sub||''}</div></div>`}
let cloudReading=null,cloudPending=null,cloudLastAttempt=0,cloudGeneration=0;
function tunnelStatus(){
  const r=cloudReading;
  const age=r?Date.now()-Date.parse(r.checked_at):Infinity;
  if(!r||!Number.isFinite(age)||age>150000||age< -30000)return {state:'off',label:cloudPending?'جاري الفحص':'غير معروف',detail:'بانتظار فحص سيرفر السحابة الحالي'};
  const own=Number.isInteger(r.registered)&&Number.isInteger(r.online)?' • أنفاق حسابك المتصلة '+r.online+' من '+r.registered:'';
  if(r.state==='reachable')return {state:'ok',label:'يعمل',detail:'نجح الاتصال بسيرفر CHR وقراءة جلسات PPP'+own};
  if(r.state==='partial')return {state:'warn',label:'اتصال جزئي',detail:'تعذر فحص بعض خوادم السحابة'+own};
  if(r.state==='unreachable')return {state:'bad',label:'تعذر الاتصال',detail:'فشل فحص API لسيرفر CHR؛ لا يعني ذلك بالضرورة توقف جميع الأنفاق'};
  if(r.state==='not_configured')return {state:'off',label:'غير مهيأ',detail:'لا يوجد سيرفر سحابة مفعّل'};
  return {state:'warn',label:'الفحص غير متاح',detail:'لم تتوفر نتيجة فحص مؤكدة'};
}
function cloudCardDetails(){
  const t=tunnelStatus(),r=cloudReading;
  const fresh=r&&Number.isFinite(Date.parse(r.checked_at))&&Date.now()-Date.parse(r.checked_at)<=150000&&Date.now()-Date.parse(r.checked_at)>=-30000;
  const own=fresh&&Number.isInteger(r.registered)&&Number.isInteger(r.online)?'الأنفاق: '+r.online+' من '+r.registered:'';
  // Only display an actual, fresh ICMP measurement for the current CHR.
  // The existing status endpoint does not supply one; never substitute API duration.
  const pingAge=r?.ping_checked_at?Date.now()-Date.parse(r.ping_checked_at):Infinity;
  const ms=fresh&&r.ping_method==='icmp'&&Number.isFinite(pingAge)&&pingAge>=-30000&&pingAge<=150000?latencyValue(r.ping_ms):null;
  return {title:t.detail+' • '+(ms===null?'قياس Ping غير متاح':'قياس ICMP من مصدر المراقبة'),own,ms};
}
function paintCloudStatus(){
  const t=tunnelStatus(),pd=$('pd-wg'),st=$('st-wg');
  if(pd)pd.className='pd '+t.state;
  if(st){st.textContent=t.label;st.title=t.detail;st.closest('.r').title=t.detail;}
  const card=document.querySelector('#sys [data-cloud-status]');
  if(card){card.querySelector('.dot').className='dot '+t.state;card.querySelector('b').textContent=t.label;card.title=t.label;}
}
function fetchCloudStatus(force=false){
  if(!S||cloudPending)return cloudPending;
  if(!force&&Date.now()-cloudLastAttempt<60000){paintCloudStatus();return;}
  cloudLastAttempt=Date.now();
  const generation=cloudGeneration;
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),16000);
  cloudPending=(async()=>{
    try{
      const jwt=await token();
      const response=await fetch(SB+'/functions/v1/radius-cloud-status',{method:'POST',headers:{apikey:KEY,Authorization:'Bearer '+jwt,'Content-Type':'application/json'},body:'{}',cache:'no-store',signal:controller.signal});
      const data=await response.json();
      if(!response.ok||!['reachable','partial','unreachable','not_configured'].includes(data.state)||!Number.isFinite(Date.parse(data.checked_at)))throw new Error('status unavailable');
      if(generation===cloudGeneration&&S)cloudReading=data;
    }catch(e){if(generation===cloudGeneration&&S)cloudReading={state:'unavailable',checked_at:new Date().toISOString()};}
    finally{clearTimeout(timer);if(generation===cloudGeneration){cloudPending=null;paintCloudStatus();}}
  })();
  paintCloudStatus();
  return cloudPending;
}
function resetCloudStatus(){cloudGeneration++;cloudReading=null;cloudPending=null;cloudLastAttempt=0;paintCloudStatus();}

function radiusServiceReading(s){
  const age=latencyValue(s?.age),ms=latencyValue(s?.db_ms??s?.info?.db_ms);
  if(!s||age===null||age>=180)return {state:'off',label:s?'قياس قديم':'غير متاح',ms:null,last:ms,at:s?.at};
  const service=s.radius??s.info?.radius;
  const state=service==='active'?'ok':['inactive','failed','stopped','down'].includes(service)?'bad':'warn';
  return {state,label:state==='ok'?'يعمل':state==='bad'?'متوقف':'غير مؤكد',ms,last:null,at:s.at};
}
function radiusReadings(o){
  return {main:radiusServiceReading(o?.radius_servers?.main??o?.server),backup:radiusServiceReading(o?.radius_servers?.backup)};
}
function serviceStatusCard(title,state,value,label,ms,hint,cloud=false,detail='',id='',at=null){
  return `<div class="card service-status-card" data-service="${esc(id)}"${cloud?' data-cloud-status':''} title="${esc(hint)}"><span class="dot ${state}"></span><div><span>${esc(title)}</span><b>${esc(value)}</b>${label?`<div class="service-latency"><small>${esc(label)}</small><strong class="service-latency-value" dir="ltr">${cloud&&ms===null?'غير متاح':latencyText(ms)}</strong></div>`:''}${at?`<small class="measurement-time">آخر قياس <bdi dir="ltr">${readingClock(at)}</bdi></small>`:''}</div></div>`;
}
function renderServiceCards(o){
  const {main,backup}=radiusReadings(o);
  const cloud=tunnelStatus();
  const hint='زمن استعلام قاعدة البيانات من وكيل خادم FreeRADIUS؛ ليس زمن مصادقة MikroTik أو طلب المتصفح';
  return [
    serviceStatusCard('الراديوس الرئيسي',main.state,main.label,'زمن الاستجابة إلى قاعدة البيانات',main.ms,hint,false,'','main',main.at),
    serviceStatusCard('الراديوس الاحتياطي',backup.state,backup.label,'زمن الاستجابة إلى قاعدة البيانات',backup.ms,hint,false,'','backup',backup.at),
    serviceStatusCard('قاعدة الكروت','ok','تعمل','',null,'نجح استعلام لوحة الإدارة من قاعدة البيانات',false,'','db'),
    serviceStatusCard('سيرفر السحابة',cloud.state,cloud.label,'',null,cloud.label,true,'','cloud')
  ].join('');
}
function renderOV(){
  const o=OV;$('upd').textContent='آخر تحديث '+readingClock(o.now);
  $('sys').innerHTML=renderServiceCards(o);sideBadges(o);
  const c=o.cards;
  $('cardstats').innerHTML=[['الكل',c.total,'var(--blue)'],['مستخدمة',c.used,'var(--green)'],['جديدة',c.new,'#C99A0A'],['منتهية',c.expired,'var(--red)'],['معطلة',c.disabled,'var(--faint)'],['الباقات',o.plans,'var(--purple)']]
    .map(x=>`<div class="card stat"><div class="l">${x[0]}</div><div class="v" style="color:${x[2]}">${x[1]}</div></div>`).join('');
  $('homenets').innerHTML=o.nas.map(netCard).join('')||'<div class="empty">لا توجد شبكات مربوطة</div>';
  $('netlist').innerHTML=o.nas.map(n=>netCard(n,true)).join('')||'<div class="empty">لا توجد شبكات مربوطة</div>';
  const selectedNas=$('snet').value;
  $('snet').innerHTML='<option value="">كل الشبكات</option>'+o.nas.map(n=>`<option value="${esc(n.ip)}">${esc(n.name)}</option>`).join('');
  if(o.nas.some(n=>n.ip===selectedNas))$('snet').value=selectedNas;
  // الأوامر
  $('cmdbtns').classList.toggle('hide',!o.admin);
  $('cmdhist').innerHTML=!o.admin?'<div class="mut">أوامر السيرفر متاحة للمدير فقط</div>':(o.cmds||[]).map(c=>`<div class="row" style="border-top:1px solid var(--div);padding:6px 0;font-size:13px"><b style="min-width:150px">${({restart_radius:'إعادة تشغيل الراديوس',restart_wg:'إعادة تشغيل النفق',check:'فحص'})[c.cmd]||c.cmd}</b><span class="mut">${fmtT(c.created_at)}</span>${c.done_at?`<span class="pill p-ok">تم</span><span class="mut ltr">${esc(c.result||'')}</span>`:c.picked_at?'<span class="pill p-warn">قيد التنفيذ</span>':'<span class="pill p-off">بانتظار السيرفر</span>'}</div>`).join('');
}

