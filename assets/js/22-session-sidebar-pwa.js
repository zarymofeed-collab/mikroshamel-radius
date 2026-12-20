// ── الدخول
$('lf').onsubmit=async e=>{e.preventDefault();try{localStorage.setItem(REM_KEY,$('lrem').checked?'1':'0')}catch(_){}$('lerr').textContent='';$('lb').disabled=true;
  try{const epoch=++sessionEpoch;const next=await auth('token?grant_type=password',{email:$('le').value.trim(),password:$('lp').value});if(epoch!==sessionEpoch)return;S=next;store.set('rad_s',S);start()}
  catch(er){$('lerr').textContent=/invalid/i.test(er.message)?'البريد أو كلمة المرور غير صحيحة':er.message}
  $('lb').disabled=false};
function resetAccountData(){$('modal').classList.add('hide');PLANS=[];PCOUNT={};Object.assign(U,{cards:null,usage:{},bonus:{},at:0,filter:'all',shown:150,sel:new Set(),_sync:null});SES.prev={};SES.open.clear();SES.list=[];SUBP=[];SUBM=null;SUBL=null;SUBSEL={};overviewPending=null;pageGeneration++;document.querySelectorAll('[data-load-notice]').forEach(n=>n.remove());document.querySelectorAll('#ulist,#sgrid,#subcur,#cardstats,#homenets,#netlist,#lbody,#plist,#salbody,#saltot,#subplans,#subscription-request-history,#subreq,#cmdhist,#uchips,#ssum,#g_res,#s_res,#poslist,#mbox').forEach(n=>n.replaceChildren());}
function logout(){sessionEpoch++;refreshEntry=null;if(S)fetch(SB+'/auth/v1/logout',{method:'POST',headers:{apikey:KEY,Authorization:'Bearer '+S.at}}).catch(()=>{});S=null;store.set('rad_s',null);if(window.resetRadiusActivation)window.resetRadiusActivation();resetCloudStatus();OV=null;resetAccountData();if(window.resetDashboardView)window.resetDashboardView();
  $('app').classList.add('hide');$('login').classList.remove('hide')}
$('logout').onclick=logout;
function start(){if(window.__SUPER)return;resetCloudStatus();OV=null;resetAccountData();if(window.resetDashboardView)window.resetDashboardView();$('login').classList.add('hide');$('app').classList.remove('hide');$('who').textContent=S.email||'';$('who2').textContent=S.email||'';$('sbav').textContent=(S.email||'م')[0].toUpperCase();show(tab)}
let refreshPending=null;
async function refreshVisible(){
  if(!S||document.hidden||!$('modal').classList.contains('hide')||refreshPending)return;
  const generation=cloudGeneration;
  const task=(async()=>{
    fetchCloudStatus();
    if(tab==='ses')await loadSes(true);
    else if(tab==='cards')await loadUsers(true);
    else if(tab==='activate'&&window.refreshRadiusActivationIfPending)await window.refreshRadiusActivationIfPending();
    else if(['home','nets'].includes(tab))await load(tab);
  })();
  refreshPending=task;
  try{await task}catch(e){if(generation===cloudGeneration&&S)toast('تعذر التحديث التلقائي')}
  finally{if(refreshPending===task)refreshPending=null}
}
let auto=setInterval(refreshVisible,20000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshVisible()});
window.addEventListener('online',refreshVisible);
// ── القائمة الجانبية
const TITLES={home:'لوحة مدير الشبكة',nets:'الشبكات',activate:'تفعيل الراديوس',ses:'المتصلون الآن',log:'سجل الدخول',cards:'المستخدمون',plans:'الباقات',print:'طباعة كروت',single:'بطاقة واحدة',sales:'المبيعات',sub:'الاشتراك',fix:'حل المشاكل'};
function side(open){
  const drawer=$('side');
  drawer.classList.toggle('open',open);$('scrim').classList.toggle('open',open);
  $('menu').setAttribute('aria-expanded',String(open));
  if(open){drawer.scrollTop=0;$('nav').scrollTop=0;fetchCloudStatus();}
}
$('menu').onclick=()=>side(true);$('sclose').onclick=()=>side(false);$('scrim').onclick=()=>side(false);
$('logout2').onclick=()=>{side(false);logout()};
document.querySelectorAll('#nav a').forEach(a=>{
  a.setAttribute('role','button');a.setAttribute('tabindex','0');
  a.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();a.click()}});
  a.addEventListener('click',()=>{side(false);$('ptitle').textContent=TITLES[a.dataset.t]||''});
});
let tx0=null;$('side').addEventListener('touchstart',e=>tx0=e.touches[0].clientX,{passive:true});
$('side').addEventListener('touchend',e=>{if(tx0!=null&&e.changedTouches[0].clientX-tx0>70)side(false);tx0=null},{passive:true});
document.addEventListener('keydown',e=>{if(e.key=='Escape')side(false)});
function nb(id,v,show){const b=$(id);if(!b)return;b.textContent=v;b.classList.toggle('on',!!show)}
function sideBadges(o){
  const on=o.nas.reduce((a,n)=>a+(+n.online||0),0),bad=o.nas.reduce((a,n)=>a+(+n.bad_today||0),0),st=o.nas.reduce((a,n)=>a+(+n.stale||0),0);
  nb('nb-nets',o.nas.length,o.nas.length);nb('nb-ses',on,on);nb('nb-log',bad,bad);nb('nb-fix',st,st);
  nb('nb-cards',o.cards.total>999?(o.cards.total/1000).toFixed(1)+'k':o.cards.total,o.cards.total);nb('nb-plans',o.plans,o.plans);
  const {main,backup}=radiusReadings(o),tunnel=tunnelStatus();
  for(const [id,r] of [['rad',main],['rad-backup',backup]]){
    const dot=$('pd-'+id),status=$('st-'+id),ms=$('ms-'+id);
    if(dot)dot.className='pd '+r.state;
    if(status)status.textContent=r.label;
    if(ms)ms.textContent=latencyText(r.ms);
  }
  $('pd-wg').className='pd '+tunnel.state;$('st-wg').textContent=tunnel.label;$('st-wg').title=tunnel.detail;
  $('st-wg').closest('.r').title=tunnel.detail;
  $('role').textContent='مدير الشبكة';
}
// ── تطبيق ويب (تثبيت على الجوال والكمبيوتر)
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
let instEv=null;window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();instEv=e;$('instbtn').classList.remove('hide')});
$('instbtn').onclick=async()=>{if(!instEv)return;instEv.prompt();await instEv.userChoice.catch(()=>{});instEv=null;$('instbtn').classList.add('hide')};
window.addEventListener('appinstalled',()=>{$('instbtn').classList.add('hide');toast('تم تثبيت إدارة الراديوس كتطبيق')});
S=store.get('rad_s');
document.addEventListener('DOMContentLoaded',()=>{
  if(!window.__SUPER&&S&&S.rt)token().then(start).catch(e=>{$('lerr').textContent='تعذر استعادة الجلسة: '+e.message;});
},{once:true});
