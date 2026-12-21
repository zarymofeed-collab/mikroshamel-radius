// ── الاشتراك
let SUBP=[],SUBM=null,SUBL=null,SUBSEL={};
const usd=v=>'$'+(Math.round(v*100)/100).toLocaleString('en-US');
const subscriptionNumber=v=>v===null||v===undefined||v===''||typeof v==='boolean'||!Number.isFinite(Number(v))||Number(v)<0?null:Number(v);
// The database stores an integer ceiling and a far-future expiry for effectively
// unrestricted subscriptions. These are display conventions only; never alter
// their underlying values or use these labels in eligibility checks.
const subscriptionLimit=v=>{
  const n=subscriptionNumber(v);
  if(n===null)return '—';
  const value=n.toLocaleString('en-US');
  return n===2147483647?'<span title="الحد المسجل: '+value+'">غير محدود عملياً</span>':value;
};
function subscriptionExpiry(cur){
  const d=String(cur.ends_at??'').slice(0,10);
  if(d==='9999-12-31')return '<b style="font-size:18px" title="التاريخ المسجل: 9999-12-31">بدون تاريخ انتهاء محدد</b>';
  const valid=/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d));
  const days=subscriptionNumber(cur.days_left);
  return '<b style="font-size:18px">'+(valid?esc(d):'—')+'</b>'+(valid&&days!==null?'<div class="help">'+(days===0?'0 يوم متبقٍ':'بعد '+days.toLocaleString('en-US')+' يوماً')+'</div>':'');
}
let subscriptionLoad=0;
async function loadSub(){
  const epoch=sessionEpoch,seq=++subscriptionLoad;
  const [pl,me,lv]=await Promise.all([rpc('rsub_plans_list'),rpc('rsub_my_subscription'),rpc('rsub_my_live')]);
  if(epoch!==sessionEpoch||!S||seq!==subscriptionLoad)return;
  if(!Array.isArray(pl)||!me||typeof me!=='object'||!lv||typeof lv!=='object')throw new Error('تعذر التحقق من بيانات الاشتراك');
  SUBP=pl;SUBM=me;SUBL=lv;renderSub();
}
function renderSub(){
  const cur=SUBM&&SUBM.current,lv=SUBL||{},summary=$('subcur'),plansView=$('subplans'),history=$('subreq');
  if(!summary||!plansView)throw new Error('تعذر تحميل واجهة الاشتراك؛ أعد فتح الصفحة');
  const st={active:'✓ فعّال',trialing:'تجربة',expired:'منتهٍ',suspended:'موقوف',cancelled:'ملغى'};
  let h='';
  if(!cur){h='<div class="card"><b>لا يوجد اشتراك مسجّل</b><div class="help">اختر باقة وأرسل الطلب ليراجعه المدير.</div></div>'}
  else{
    h+='<div class="card"><div class="help">باقتك</div><b style="font-size:18px">'+esc(cur.plan_name||'—')+'</b></div>';
    const limit=subscriptionNumber(lv.max_concurrent_users),sessions=subscriptionNumber(lv.current_sessions);
    if(limit!==null&&limit>0){
      const pc=sessions===null?null:Math.min(100,Math.round(100*sessions/limit));
      h+='<div class="card"><div class="help">المتصلون الآن</div><b style="font-size:18px">'+(sessions===null?'—':sessions.toLocaleString('en-US'))+' / '+subscriptionLimit(limit)+'</b>'+(pc!==null&&limit!==2147483647?'<div class="ubar"><i style="width:'+pc+'%"></i></div>':'')+'</div>';
    }else if(limit===0){
      h+='<div class="card"><div class="help">المتصلون الآن</div><b style="font-size:18px">'+(sessions===null?'—':sessions.toLocaleString('en-US'))+' / 0</b></div>';
    }else{
      h+='<div class="card"><div class="help">الحدود</div><b style="font-size:15px">'+subscriptionLimit(cur.max_cards)+' كرت • '+subscriptionLimit(cur.max_nas)+' راوتر</b></div>';
    }
    h+='<div class="card"><div class="help">ينتهي</div>'+subscriptionExpiry(cur)+'</div>';
    h+='<div class="card"><div class="help">الحالة</div><b style="font-size:18px">'+(st[cur.status]||esc(cur.status||'غير معروف'))+'</b></div>';
  }
  summary.innerHTML=h;
  const tiers=new Map();
  SUBP.filter(p=>p&&['monthly','yearly'].includes(p.billing)).forEach(p=>{const key=String(p.tier??p.code??'');if(!tiers.has(key))tiers.set(key,[]);tiers.get(key).push(p)});
  const pr=p=>subscriptionNumber(p?.price_usd??p?.price_sar)??Infinity;
  const list=[...tiers.entries()].sort((a,b)=>Math.min(...a[1].map(pr))-Math.min(...b[1].map(pr)));
  const curCode=cur&&cur.plan_code,curP=SUBP.find(p=>p.code===curCode);
  const fmt=p=>pr(p)===Infinity?'—':p.price_usd!=null?usd(+p.price_usd):(+p.price_sar).toLocaleString('en-US')+' ر.س';
  plansView.innerHTML=list.map(([t,ps],i)=>{
    const m=ps.find(p=>p.billing==='monthly'),y=ps.find(p=>p.billing==='yearly'),isCur=ps.some(p=>p.code===curCode);
    let choice=SUBSEL[t];
    if(!((choice==='monthly'&&m)||(choice==='yearly'&&y)))choice=(isCur&&curP?.billing==='yearly'&&y)||!m?'yearly':'monthly';
    SUBSEL[t]=choice;
    const p=choice==='yearly'?y:m;
    if(!p)return '';
    const u=subscriptionNumber(p.max_concurrent_users);
    const op=(q,lab)=>q?'<button type="button" class="op'+(choice===q.billing?' on':'')+'" data-sub-tier="'+i+'" data-sub-billing="'+q.billing+'" aria-pressed="'+(choice===q.billing)+'">'+lab+' • '+esc(q.duration_days??'—')+' يوماً<b>'+fmt(q)+'</b></button>':'';
    const verb=isCur?'✓ تجديد':(curP&&pr(p)>pr(curP)?'ترقية':'اشترك');
    return '<div class="sp2'+(isCur?' cur':'')+'"><h4>'+esc(String(p.name_ar??p.name??'باقة').split(' — ')[0])+(isCur?'<span class="pill" style="background:var(--teal);color:#fff">باقتك</span>':'')+'</h4>'
      +(u!==null?'<div class="us">👥 حتى '+subscriptionLimit(u)+' متصل في نفس الوقت</div>':'')
      +'<div class="ops">'+op(m,'شهري')+op(y,'سنوي')+'</div>'
      +'<button type="button" class="btn '+(isCur?'bg':'bt')+'" data-sub-tier="'+i+'" data-sub-order="'+choice+'">'+verb+' — '+(choice==='yearly'?'سنوي':'شهري')+' <span dir="ltr">'+fmt(p)+'</span></button></div>';
  }).join('')||'<div class="help">لا توجد باقات منشورة الآن.</div>';
  plansView.querySelectorAll('[data-sub-billing]').forEach(b=>b.onclick=()=>{const row=list[Number(b.dataset.subTier)];if(row){SUBSEL[row[0]]=b.dataset.subBilling;renderSub()}});
  plansView.querySelectorAll('[data-sub-order]').forEach(b=>b.onclick=()=>{const row=list[Number(b.dataset.subTier)],p=row?.[1].find(x=>x.billing===b.dataset.subOrder);if(p)subReq(p.code)});
  // History is hidden by the published UI; it is optional and must not prevent
  // the visible subscription from loading when the container is absent.
  if(history){
    const kinds={new:'جديد',renew:'تجديد',upgrade:'ترقية',change:'تغيير'},rs={pending:'⏳ قيد المراجعة',approved:'✓ مقبول',rejected:'✕ مرفوض',cancelled:'ملغى'};
    const rq=Array.isArray(SUBM?.requests)?SUBM.requests:[];
    history.innerHTML=rq.length?rq.map(r=>'<tr><td>'+esc(r.plan_name)+'</td><td>'+(kinds[r.kind]||esc(r.kind))+'</td><td>'+esc(String(r.created_at||'').slice(0,10))+'</td><td>'+(rs[r.status]||esc(r.status))+(r.reject_reason?'<div class="help">'+esc(r.reject_reason)+'</div>':'')+'</td></tr>').join(''):'<tr><td colspan="4" class="help">لا توجد طلبات</td></tr>';
  }
}
let subscriptionRequestInFlight=null;
async function subReq(code,plans=SUBP){
  const p=plans.find(x=>x.code==code);if(!p||!S||subscriptionRequestInFlight?.epoch===sessionEpoch)return;
  const net=prompt('اسم الشبكة (إجباري):');if(!net||!net.trim())return;
  const ph=(prompt('رقم الهاتف (إجباري):')||'').replace(/[^0-9+]/g,'');if(ph.length<7){toast('أدخل رقم هاتف صحيح');return}
  const note=prompt('ملاحظة للمدير (اختياري):')||'';
  const request={epoch:sessionEpoch};
  subscriptionRequestInFlight=request;
  try{
    const result=await rpc('rsub_request_create',{p_plan_code:code,p_network:net.trim(),p_note:('📞 '+ph+(note.trim()?'\n'+note.trim():'')),p_idem:(crypto.randomUUID?crypto.randomUUID():String(Date.now()))});
    if(request.epoch!==sessionEpoch||!S)return;
    if(result?.ok!==true)throw new Error('تعذر تأكيد إرسال طلب الاشتراك');
    toast('تم إرسال الطلب ✓');if(tab==='activate')await window.loadRadiusActivation();else if(tab==='sub')await loadSub();
    if(request.epoch!==sessionEpoch||!S)return;
    const txt='طلب اشتراك راديوس\nالباقة: '+p.name_ar+'\nالشبكة: '+net.trim()+'\nالهاتف: '+ph+(note.trim()?'\nملاحظة: '+note.trim():'');
    window.open('https://wa.me/967778492884?text='+encodeURIComponent(txt),'_blank');
  }catch(e){if(request.epoch===sessionEpoch&&S)toast(e.message||'خطأ');}
  finally{if(subscriptionRequestInFlight===request)subscriptionRequestInFlight=null;}
}
