// ── التنقل
let tab='home';
document.querySelectorAll('nav a').forEach(a=>a.onclick=()=>show(a.dataset.t));
function show(t){tab=t;if(typeof TITLES!=='undefined')$('ptitle').textContent=TITLES[t]||'';document.querySelectorAll('#nav a').forEach(a=>{const active=a.dataset.t==t;a.classList.toggle('on',active);if(active)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');});
  document.querySelectorAll('main section').forEach(s=>s.classList.toggle('hide',s.id!='t-'+t));window.scrollTo(0,0);load(t)}
$('refresh').onclick=()=>{fetchCloudStatus(true);load(tab)};

let OV=null,overviewPending=null,overviewLatency=null;
function latencyValue(v){if(v===null||v===undefined||v===''||typeof v==='boolean')return null;const n=Number(v);return Number.isFinite(n)&&n>=0?Math.round(n):null;}
function latencyText(v){const n=latencyValue(v);return n===null?'—':n+' ms';}
async function load(t){
  const generation=cloudGeneration;
  try{
    if(t=='home'||t=='nets'||t=='fix'||!OV){
      if(!overviewPending||overviewPending.generation!==generation){
        const started=performance.now();
        const entry={generation,promise:rpc('radius_admin_overview').then(data=>({data,ms:performance.now()-started}))};
        overviewPending=entry;
        entry.promise.then(()=>{if(overviewPending===entry)overviewPending=null},()=>{if(overviewPending===entry)overviewPending=null});
      }
      const result=await overviewPending.promise;
      if(generation!==cloudGeneration||!S)return;
      overviewLatency=result.ms;OV=result.data;renderOV();
    }
    if(generation!==cloudGeneration||!S||t!==tab)return;
    fetchCloudStatus();
    if(t=='home')await loadDash();
    if(t=='ses')loadSes();
    if(t=='log')loadLog();
    if(t=='plans')loadPlans();
    if(t=='cards')loadUsers();
    if(t=='print')initPrint();
    if(t=='single')initSingle();
    if(t=='sales')loadSales();
    if(t=='sub')loadSub();
    if(t=='fix')loadStale();
  }catch(e){if(generation===cloudGeneration&&S){toast(e.message);const n=document.getElementById('nd-notice');if(t==='home'&&n){n.hidden=false;n.textContent='تعذر تحديث لوحة المعلومات. اضغط زر التحديث للمحاولة مجدداً.';}}}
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
  const ms=fresh&&r.state==='reachable'?latencyValue(r.request_ms):null;
  return {title:t.detail,own,ms};
}
function paintCloudStatus(){
  const t=tunnelStatus(),pd=$('pd-wg'),st=$('st-wg');
  if(pd)pd.className='pd '+t.state;
  if(st){st.textContent=t.label;st.title=t.detail;st.closest('.r').title=t.detail;}
  const card=document.querySelector('#sys [data-cloud-status]');
  if(card){const d=cloudCardDetails();card.querySelector('.dot').className='dot '+t.state;card.querySelector('b').textContent=t.label;card.title=d.title;card.querySelector('.tunnel-detail').textContent=d.own;card.querySelector('.service-latency-value').textContent=latencyText(d.ms);}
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
      const started=performance.now();
      const response=await fetch(SB+'/functions/v1/radius-cloud-status',{method:'POST',headers:{apikey:KEY,Authorization:'Bearer '+jwt,'Content-Type':'application/json'},body:'{}',cache:'no-store',signal:controller.signal});
      const data=await response.json();
      if(!response.ok||!['reachable','partial','unreachable','not_configured'].includes(data.state)||!Number.isFinite(Date.parse(data.checked_at)))throw new Error('status unavailable');
      if(generation===cloudGeneration&&S)cloudReading={...data,request_ms:performance.now()-started};
    }catch(e){if(generation===cloudGeneration&&S)cloudReading={state:'unavailable',checked_at:new Date().toISOString()};}
    finally{clearTimeout(timer);if(generation===cloudGeneration){cloudPending=null;paintCloudStatus();}}
  })();
  paintCloudStatus();
  return cloudPending;
}
function resetCloudStatus(){cloudGeneration++;overviewLatency=null;cloudReading=null;cloudPending=null;cloudLastAttempt=0;paintCloudStatus();}

function renderOV(){
  const o=OV;$('upd').textContent='آخر تحديث '+fmtT(o.now).slice(11);
  const sv=o.server,inf=sv?.info||{};
  const alive=sv&&sv.age<180;
  let h='';
  h+=sysCard('سيرفر الراديوس',!sv?'off':!alive?'bad':inf.radius=='active'?'ok':'bad',!sv?'لا توجد بيانات':!alive?'لا يرسل':inf.radius=='active'?'يعمل':'متوقف',sv?'آخر نبضة '+ago(sv.at):'ثبّت وكيل السيرفر');
  const tunnel=tunnelStatus(sv);
  h+=sysCard('سيرفر السحابة',tunnel.state,tunnel.label,esc(tunnel.detail));
  h+=sysCard('قاعدة الكروت','ok','تعمل',inf.db_ms!=null?`استجابة السيرفر ${inf.db_ms} ms`:'');
  const la=o.nas.map(n=>n.last_auth).filter(Boolean).sort().pop();
  h+=sysCard('آخر طلب دخول',la&&(Date.now()-new Date(la))<3600e3?'ok':'warn',la?ago(la):'—',la?fmtT(la):'');
  const on=o.nas.reduce((a,n)=>a+n.online,0);
  h+=sysCard('المتصلون الآن','ok',on,`${o.nas.length} شبكة`);
  $('sys').innerHTML=h.replace(/<div class="card stat"><div class="l"><span class="dot (\w+)"><\/span>([^<]*)<\/div><div class="v">([^<]*)<\/div><div class="s">([^<]*)<\/div><\/div>/g,(m,d,t,v,sb)=>{
    const cloud=t==='سيرفر السحابة',radius=t==='سيرفر الراديوس',db=t==='قاعدة الكروت';
    const detail=cloud?cloudCardDetails():null;
    const measured=cloud?detail.ms:radius?overviewLatency:db&&alive?latencyValue(inf.db_ms):null;
    const label=cloud?'زمن الفحص':radius?'زمن طلب الحالة':db?'زمن الاستجابة':'';
    const hint=cloud?detail.title:radius?'زمن استعلام حالة الراديوس من المتصفح، وليس RTT لبروتوكول RADIUS':db?'زمن استعلام قاعدة البيانات من وكيل السيرفر':'';
    return `<div class="card"${cloud?' data-cloud-status':''} title="${esc(hint)}"><span class="dot ${d}"></span><div><span>${t}</span><b>${v}</b>${label?`<div class="service-latency"><small>${label}</small><strong class="service-latency-value" dir="ltr">${latencyText(measured)}</strong></div>`:''}${cloud?`<small class="tunnel-detail">${esc(detail.own)}</small>`:''}</div></div>`;
  });sideBadges(o);
  const c=o.cards;
  $('cardstats').innerHTML=[['الكل',c.total,'var(--blue)'],['مستخدمة',c.used,'var(--green)'],['جديدة',c.new,'#C99A0A'],['منتهية',c.expired,'var(--red)'],['معطلة',c.disabled,'var(--faint)'],['الباقات',o.plans,'var(--purple)']]
    .map(x=>`<div class="card stat"><div class="l">${x[0]}</div><div class="v" style="color:${x[2]}">${x[1]}</div></div>`).join('');
  $('homenets').innerHTML=o.nas.map(netCard).join('')||'<div class="empty">لا توجد شبكات مربوطة</div>';
  $('netlist').innerHTML=o.nas.map(n=>netCard(n,true)).join('')||'<div class="empty">لا توجد شبكات مربوطة</div>';
  $('snet').innerHTML='<option value="">كل الشبكات</option>'+o.nas.map(n=>`<option value="${esc(n.ip)}">${esc(n.name)}</option>`).join('');
  // الأوامر
  $('cmdbtns').classList.toggle('hide',!o.admin);
  $('cmdhist').innerHTML=!o.admin?'<div class="mut">أوامر السيرفر متاحة للمدير فقط</div>':(o.cmds||[]).map(c=>`<div class="row" style="border-top:1px solid var(--div);padding:6px 0;font-size:13px"><b style="min-width:150px">${({restart_radius:'إعادة تشغيل الراديوس',restart_wg:'إعادة تشغيل النفق',check:'فحص'})[c.cmd]||c.cmd}</b><span class="mut">${fmtT(c.created_at)}</span>${c.done_at?`<span class="pill p-ok">تم</span><span class="mut ltr">${esc(c.result||'')}</span>`:c.picked_at?'<span class="pill p-warn">قيد التنفيذ</span>':'<span class="pill p-off">بانتظار السيرفر</span>'}</div>`).join('');
}

