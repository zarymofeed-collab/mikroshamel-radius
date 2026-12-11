// ── الاشتراك
let SUBP=[],SUBM=null,SUBL=null,SUBSEL={};
const usd=v=>'$'+(Math.round(v*100)/100).toLocaleString('en-US');
async function loadSub(){
  const [pl,me,lv]=await Promise.all([rpc('rsub_plans_list'),rpc('rsub_my_subscription').catch(()=>null),rpc('rsub_my_live').catch(()=>null)]);
  SUBP=pl||[];SUBM=me;SUBL=lv;renderSub();
}
function renderSub(){
  const cur=SUBM&&SUBM.current, lv=SUBL||{};
  const st={active:'✓ فعّال',trialing:'تجربة',expired:'منتهٍ',suspended:'موقوف',cancelled:'ملغى'};
  let h='';
  if(!cur){h='<div class="card"><b>لا يوجد اشتراك مسجّل</b><div class="help">اختر باقة وأرسل الطلب ليراجعه المدير.</div></div>'}
  else{
    h+='<div class="card"><div class="help">باقتك</div><b style="font-size:18px">'+esc(cur.plan_name)+'</b></div>';
    if(lv.max_concurrent_users){const pc=Math.min(100,Math.round(100*(lv.current_sessions||0)/lv.max_concurrent_users));
      h+='<div class="card"><div class="help">المتصلون الآن</div><b style="font-size:18px">'+(lv.current_sessions||0)+' / '+lv.max_concurrent_users+'</b><div class="ubar"><i style="width:'+pc+'%"></i></div></div>'}
    else h+='<div class="card"><div class="help">الحدود</div><b style="font-size:15px">'+(cur.max_cards||'—')+' كرت • '+(cur.max_nas||'—')+' راوتر</b></div>';
    h+='<div class="card"><div class="help">ينتهي</div><b style="font-size:18px">'+esc((cur.ends_at||'').slice(0,10))+'</b><div class="help">بعد '+(cur.days_left??'—')+' يوماً</div></div>';
    h+='<div class="card"><div class="help">الحالة</div><b style="font-size:18px">'+(st[cur.status]||esc(cur.status))+'</b></div>';
  }
  $('subcur').innerHTML=h;
  const tiers={};SUBP.filter(p=>p.billing!='trial').forEach(p=>(tiers[p.tier]=tiers[p.tier]||[]).push(p));
  const pr=p=>p.price_usd!=null?+p.price_usd:+p.price_sar;
  const list=Object.values(tiers).sort((a,b)=>Math.min(...a.map(pr))-Math.min(...b.map(pr)));
  const curCode=cur&&cur.plan_code, curP=SUBP.find(p=>p.code==curCode);
  $('subplans').innerHTML=list.map(ps=>{
    const m=ps.find(p=>p.billing=='monthly'),y=ps.find(p=>p.billing=='yearly'),t=ps[0].tier;
    const isCur=ps.some(p=>p.code==curCode);
    if(!SUBSEL[t])SUBSEL[t]=(isCur&&curP&&curP.billing=='yearly')||!m?'yearly':'monthly';
    const p=SUBSEL[t]=='yearly'?y:m, u=p.max_concurrent_users;
    const fmt=q=>q.price_usd!=null?usd(+q.price_usd):(+q.price_sar)+' ر.س';
    const op=(q,lab,yy)=>q?'<div class="op'+(SUBSEL[t]==q.billing?' on':'')+'" onclick="SUBSEL[\''+t+'\']=\''+q.billing+'\';renderSub()">'+lab+' • '+q.duration_days+' يوماً'+(yy?'<br><i>شهران مجاناً</i>':'')+'<b>'+fmt(q)+'</b></div>':'';
    const verb=isCur?'✓ تجديد':(curP&&pr(p)>pr(curP)?'ترقية':'اشترك');
    return '<div class="sp2'+(isCur?' cur':'')+'"><h4>'+esc(p.name_ar.split(' — ')[0])+(isCur?'<span class="pill" style="background:var(--teal);color:#fff">باقتك</span>':'')+'</h4>'
      +(u?'<div class="us">👥 حتى '+Number(u).toLocaleString('en-US')+' متصل في نفس الوقت</div>':'')
      +'<div class="ops">'+op(m,'شهري')+op(y,'سنوي',1)+'</div>'
      +'<button class="btn '+(isCur?'bg':'bt')+'" onclick="subReq(\''+p.code+'\')">'+verb+' — '+(p.billing=='yearly'?'سنوي':'شهري')+' <span dir="ltr">'+fmt(p)+'</span></button></div>'}).join('')||'<div class="help">لا توجد باقات منشورة الآن.</div>';
  const kinds={new:'جديد',renew:'تجديد',upgrade:'ترقية',change:'تغيير'},rs={pending:'⏳ قيد المراجعة',approved:'✓ مقبول',rejected:'✕ مرفوض',cancelled:'ملغى'};
  const rq=(SUBM&&SUBM.requests)||[];
  $('subreq').innerHTML=rq.length?rq.map(r=>'<tr><td>'+esc(r.plan_name)+'</td><td>'+(kinds[r.kind]||esc(r.kind))+'</td><td>'+esc((r.created_at||'').slice(0,10))+'</td><td>'+(rs[r.status]||esc(r.status))+(r.reject_reason?'<div class="help">'+esc(r.reject_reason)+'</div>':'')+'</td></tr>').join(''):'<tr><td colspan="4" class="help">لا توجد طلبات</td></tr>';
}
async function subReq(code){
  const p=SUBP.find(x=>x.code==code);if(!p)return;
  const net=prompt('اسم الشبكة (إجباري):');if(!net||!net.trim())return;
  const ph=(prompt('رقم الهاتف (إجباري):')||'').replace(/[^0-9+]/g,'');if(ph.length<7){toast('أدخل رقم هاتف صحيح');return}
  const note=prompt('ملاحظة للمدير (اختياري):')||'';
  try{
    await rpc('rsub_request_create',{p_plan_code:code,p_network:net.trim(),p_note:('📞 '+ph+(note.trim()?'\n'+note.trim():'')),p_idem:(crypto.randomUUID?crypto.randomUUID():String(Date.now()))});
    toast('تم إرسال الطلب ✓');loadSub();
    const txt='طلب اشتراك راديوس\nالباقة: '+p.name_ar+'\nالشبكة: '+net.trim()+'\nالهاتف: '+ph+(note.trim()?'\nملاحظة: '+note.trim():'');
    window.open('https://wa.me/967778492884?text='+encodeURIComponent(txt),'_blank');
  }catch(e){toast(e.message||'خطأ')}
}
