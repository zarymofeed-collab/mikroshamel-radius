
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

async function auth(path,body){
  const r=await fetch(SB+'/auth/v1/'+path,{method:'POST',headers:{apikey:KEY,'Content-Type':'application/json'},body:JSON.stringify(body)});
  const j=await r.json().catch(()=>({}));
  if(!r.ok)throw new Error(j.error_description||j.msg||j.message||('خطأ '+r.status));
  return {at:j.access_token,rt:j.refresh_token,exp:Date.now()+(j.expires_in||3600)*1000,email:j.user?.email};
}
async function token(){
  if(!S)throw new Error('سجّل الدخول');
  if(Date.now()>S.exp-60000){const n=await auth('token?grant_type=refresh_token',{refresh_token:S.rt});n.email=n.email||S.email;S=n;store.set('rad_s',S)}
  return S.at;
}
async function api(method,path,body,prefer){
  const t=await token();
  const h={apikey:KEY,Authorization:'Bearer '+t,'Content-Type':'application/json'};if(prefer)h.Prefer=prefer;
  // Limit read-only polling requests; never time out a write with an uncertain outcome.
  const polling=/^rpc\/(radius_admin_overview|radius_admin_dash|radius_admin_sales|radius_admin_sessions)$/.test(path);
  const controller=polling?new AbortController():null;
  const timer=controller?setTimeout(()=>controller.abort(),18000):null;
  let r,txt;
  try {
    r=await fetch(SB+'/rest/v1/'+path,{method,headers:h,body:body?JSON.stringify(body):undefined,cache:'no-store',signal:controller?.signal});
    txt=await r.text();
  } catch(e){if(e.name==='AbortError')throw new Error('انتهت مهلة تحديث البيانات');throw e}
  finally{if(timer!==null)clearTimeout(timer)}
  if(r.status==401){logout();throw new Error('انتهت الجلسة — ادخل مرة أخرى')}
  if(!r.ok){let m=txt;try{m=JSON.parse(txt).message}catch(e){}throw new Error(m||('خطأ '+r.status))}
  return txt?JSON.parse(txt):null;
}
const rpc=(fn,args)=>api('POST','rpc/'+fn,args||{});

// ── تنسيق
const fmtB=b=>{b=+b||0;const u=['B','KB','MB','GB','TB'];let i=0;while(b>=1024&&i<4){b/=1024;i++}return (i?b.toFixed(b<10?2:1):b)+' '+u[i]};
const pad=n=>String(n).padStart(2,'0');
const fmtT=s=>{if(!s)return '—';const d=new Date(s);return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`};
const ago=s=>{if(!s)return '—';const m=Math.round((Date.now()-new Date(s))/60000);if(m<1)return 'الآن';if(m<60)return `منذ ${m} دقيقة`;if(m<1440)return `منذ ${Math.floor(m/60)} ساعة`;return `منذ ${Math.floor(m/1440)} يوم`};
const dur=s=>{s=+s||0;const d=Math.floor(s/86400),h=Math.floor(s%86400/3600),m=Math.floor(s%3600/60);return d?`${d} يوم ${h} س`:h?`${h} س ${m} د`:`${m} د`};
const money=v=>Number(v||0).toLocaleString('en-US',{maximumFractionDigits:2});
const REASON={'user is disabled':'الكرت معطّل','profile is disabled':'الباقة موقوفة','user has expired':'الكرت منتهي','uptime limit reached':'انتهى وقت الاستخدام','traffic limit reached':'انتهى الرصيد','user is bound to another device':'مربوط بجهاز آخر','simultaneous session limit reached':'تجاوز عدد الأجهزة','invalid username or password':'كلمة مرور خاطئة'};
const reason=r=>r?(REASON[r]||r):'—';
const STATUS={new:['جديدة','p-warn'],used:['مستخدمة','p-ok'],expired:['منتهية','p-bad'],disabled:['معطلة','p-off']};

