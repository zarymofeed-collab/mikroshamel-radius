
const SB='https://yvykqdaqfbzzvouytfop.supabase.co';
const KEY='eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inl2eWtxZGFxZmJ6enZvdXl0Zm9wIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTAzMzg2NzUsImV4cCI6MjEwNTkxNDY3NX0.wsLvEDIAX5FRQtmS9dySPP0ieGWsFJh8VhwCdaXdURY';
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let S=null; // الجلسة
// عناوين الأعمدة لكل خلية (تظهر في الجوال حين تتحول الجداول إلى بطاقات)
function labelRows(tb){const th=[...tb.closest('table').querySelectorAll('thead th')].map(x=>x.textContent.trim());
  tb.querySelectorAll('tr').forEach(tr=>[...tr.children].forEach((td,i)=>{if(!td.hasAttribute('data-l'))td.setAttribute('data-l',td.colSpan>1?'':(th[i]||''))}))}
document.querySelectorAll('.tw tbody').forEach(tb=>new MutationObserver(()=>labelRows(tb)).observe(tb,{childList:true}));
// عند التبديل لقسم آخر في الجوال ارجع لأعلى الصفحة
document.querySelectorAll('nav a').forEach(a=>a.addEventListener('click',()=>{window.scrollTo(0,0);a.scrollIntoView({block:'nearest',inline:'center'})}));
/* الجلسة (rad_s): في sessionStorage افتراضياً فتُمسح بإغلاق المتصفح؛ في localStorage فقط عند اختيار «تذكرني». */
const SESS_KEY='rad_s',REM_KEY='rad_remember';
const store={get(k){try{if(k===SESS_KEY)return JSON.parse(sessionStorage.getItem(k)||localStorage.getItem(k));return JSON.parse(localStorage.getItem(k))}catch(e){return null}},set(k,v){try{if(k===SESS_KEY){const rem=localStorage.getItem(REM_KEY)==='1';sessionStorage.removeItem(k);localStorage.removeItem(k);if(v!=null)(rem?localStorage:sessionStorage).setItem(k,JSON.stringify(v));return}v==null?localStorage.removeItem(k):localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};

function toast(m){const t=$('toast');t.textContent=m;t.classList.add('on');clearTimeout(t._h);t._h=setTimeout(()=>t.classList.remove('on'),3200)}

const TRANSPORT=window.RadiusTransport;
let sessionEpoch=0,refreshEntry=null;
async function auth(path,body){
  const r=await TRANSPORT.request(SB+'/auth/v1/'+path,{method:'POST',headers:{apikey:KEY,'Content-Type':'application/json'},body:JSON.stringify(body)},20000);
  const j=r.data||{};
  if(!r.ok){const e=new Error(j.error_description||j.msg||j.message||('خطأ '+r.status));e.status=r.status;throw e;}
  if(!j.access_token||!j.refresh_token)throw new Error('استجابة تسجيل الدخول غير صالحة');
  return {at:j.access_token,rt:j.refresh_token,exp:Date.now()+(j.expires_in||3600)*1000,email:j.user?.email};
}
function refreshToken(){
  if(!S?.rt)return Promise.reject(new Error('سجّل الدخول'));
  const epoch=sessionEpoch;
  if(refreshEntry?.epoch===epoch)return refreshEntry.promise;
  const entry={epoch,promise:null},old=S;
  entry.promise=auth('token?grant_type=refresh_token',{refresh_token:old.rt}).then(n=>{
    if(epoch!==sessionEpoch||!S)throw new Error('تغيرت الجلسة');
    n.email=n.email||old.email;S=n;store.set('rad_s',n);return n.at;
  }).catch(e=>{if(epoch===sessionEpoch&&[400,401,403].includes(e.status))logout();throw e;}).finally(()=>{if(refreshEntry===entry)refreshEntry=null;});
  refreshEntry=entry;return entry.promise;
}
async function token(){if(!S)throw new Error('سجّل الدخول');return Date.now()>S.exp-60000?refreshToken():S.at;}
async function api(method,path,body,prefer,retry=true,epoch=sessionEpoch){
  const t=await token();
  if(epoch!==sessionEpoch||!S)throw new Error('تغيرت الجلسة');
  const h={apikey:KEY,Authorization:'Bearer '+t,'Content-Type':'application/json'};if(prefer)h.Prefer=prefer;
  const r=await TRANSPORT.request(SB+'/rest/v1/'+path,{method,headers:h,body:body!=null?JSON.stringify(body):undefined},TRANSPORT.isRead('/'+path,method)?20000:0);
  if(epoch!==sessionEpoch||!S)throw new Error('تغيرت الجلسة');
  if(r.status===401&&retry){if(S.at===t)await refreshToken();return api(method,path,body,prefer,false,epoch);}
  if(!r.ok)throw new Error(r.data?.message||r.data?.hint||('خطأ '+r.status));
  if(r.data&&typeof r.data==='object'&&!Array.isArray(r.data)&&r.data.ok===false)throw new Error(r.data.message||r.data.error||r.data.reason||'رُفضت العملية');
  return r.data;
}
const rpc=(fn,args)=>api('POST','rpc/'+fn,args||{});

// ── تنسيق
const fmtB=b=>{b=+b||0;const u=['B','KB','MB','GB','TB'];let i=0;while(b>=1024&&i<4){b/=1024;i++}return (i?b.toFixed(b<10?2:1):b)+' '+u[i]};
const pad=n=>String(n).padStart(2,'0');
const fmtT=s=>{if(!s)return '—';const d=new Date(s);if(!Number.isFinite(d.getTime()))return '—';return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`};
const ago=s=>{if(!s||!Number.isFinite(Date.parse(s)))return '—';const m=Math.round((Date.now()-new Date(s))/60000);if(m<1)return 'الآن';if(m<60)return `منذ ${m} دقيقة`;if(m<1440)return `منذ ${Math.floor(m/60)} ساعة`;return `منذ ${Math.floor(m/1440)} يوم`};
const dur=s=>{s=+s||0;const d=Math.floor(s/86400),h=Math.floor(s%86400/3600),m=Math.floor(s%3600/60);return d?`${d} يوم ${h} س`:h?`${h} س ${m} د`:`${m} د`};
const money=v=>Number(v||0).toLocaleString('en-US',{maximumFractionDigits:2});
const REASON={'user is disabled':'الكرت معطّل','profile is disabled':'الباقة موقوفة','user has expired':'الكرت منتهي','uptime limit reached':'انتهى وقت الاستخدام','traffic limit reached':'انتهى الرصيد','user is bound to another device':'مربوط بجهاز آخر','simultaneous session limit reached':'تجاوز عدد الأجهزة','invalid username or password':'كلمة مرور خاطئة'};
const reason=r=>r?(REASON[r]||r):'—';
const STATUS={new:['جديدة','p-warn'],used:['مستخدمة','p-ok'],expired:['منتهية','p-bad'],disabled:['معطلة','p-off']};

