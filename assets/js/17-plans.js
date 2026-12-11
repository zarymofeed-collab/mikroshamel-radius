// ══════════════ الباقات ══════════════
let PCOUNT={};
async function loadPlans(){
  $('plist').innerHTML='<div class="empty"><span class="spin"></span></div>';
  try{PLANS=[];const ps=await plans();
    const cnt=await api('GET','radius_batches?select=plan_id,total');PCOUNT={};cnt.forEach(b=>PCOUNT[b.plan_id]=(PCOUNT[b.plan_id]||0)+(+b.total));
    renderPlans();
  }catch(e){$('plist').innerHTML=`<div class="empty">${esc(e.message)}</div>`}
}
function renderPlans(){
  const q=$('pq').value.trim().toLowerCase();
  const ps=PLANS.filter(p=>!q||p.name.toLowerCase().includes(q));
  $('pcount').textContent=q?`${ps.length} من ${PLANS.length}`:`${PLANS.length} باقة`;
  $('plist').innerHTML=ps.map(p=>{
    const ch=[['السعر',money(p.price)],['الصلاحية',p.validity_days?p.validity_days+' يوم':null],['الوقت',p.uptime_minutes?span(p.uptime_minutes*60):null],
      ['البيانات',p.data_mb?`<span class="ltr">${fmtB(p.data_mb*1048576)}</span>`:null],['السرعة',p.rate_down||p.rate_up?`<span class="ltr">↓${esc(p.rate_down||'∞')} ↑${esc(p.rate_up||p.rate_down||'∞')}</span>`:null],
      ['الأجهزة',p.shared_users],['الكروت',PCOUNT[p.id]||0],['بروفايل الهوتسبوت',p.hs_profile?esc(p.hs_profile):null]].filter(x=>x[1]!=null&&x[1]!=='');
    return `<div class="card pc ${p.active?'':'off'}"><div class="h"><div class="ic">📦</div><b>${esc(p.name)}</b>${p.active?'<span class="pill p-ok">فعّالة</span>':'<span class="pill p-warn">موقوفة</span>'}</div>
      <div class="pchips">${ch.map(x=>`<span><em>${x[0]}</em>${x[1]}</span>`).join('')}</div>
      <div class="row" style="justify-content:flex-end;gap:6px">
        <button class="btn bg" onclick="planCards('${p.id}')">الكروت المرتبطة</button>
        <button class="btn bg" onclick="planForm('${p.id}')">✎ تعديل</button>
        <button class="btn ${p.active?'by':'bgr'}" onclick="togglePlan('${p.id}',${!p.active})">${p.active?'إيقاف':'تفعيل'}</button>
        <button class="btn br" onclick="delPlan('${p.id}')">حذف</button></div></div>`}).join('')||`<div class="empty">${q?'لا توجد باقة بهذا الاسم':'لا توجد باقات — أضف باقة'}</div>`;
}
$('pq').oninput=renderPlans;$('padd').onclick=()=>planForm(null);
function planCards(id){show('cards');$('ptitle').textContent=TITLES.cards;U.filter='all';setTimeout(()=>{$('uplan').value=id;renderUsers()},0);loadUsers().then(()=>{$('uplan').value=id;renderUsers()})}
async function togglePlan(id,a){if(!confirm(a?'تفعيل الباقة؟':'إيقاف الباقة؟ كروتها لن تعمل حتى تعيد تفعيلها.'))return;
  try{await api('PATCH','radius_plans?id=eq.'+id,{active:a});toast('تم');loadPlans()}catch(e){toast(e.message)}}
async function delPlan(id){const p=PLANS.find(x=>x.id==id);if(PCOUNT[id])return toast(`لا يمكن حذف «${p.name}»: عليها ${PCOUNT[id]} كرت — انقلها أو احذفها أولاً`);
  if(!confirm(`حذف الباقة «${p.name}»؟`))return;try{await api('DELETE','radius_plans?id=eq.'+id);toast('تم حذف الباقة');loadPlans()}catch(e){toast(e.message)}}
function planForm(id){
  const p=id?PLANS.find(x=>x.id==id):{name:'',price:0,shared_users:1};if(!p)return;
  const f=(k,l,v,t='text',ph='')=>`<div><label>${l}</label><input id="e_${k}" type="${t}" value="${esc(v??'')}" placeholder="${ph}" ${k.startsWith('rate')||k=='hs'?'dir="ltr"':''}></div>`;
  $('mbox').innerHTML=`<h3>${id?'تعديل باقة':'إضافة باقة'}</h3>${id?'<div class="help">التعديل يسري على كل كروت الباقة في كل الشبكات.</div>':''}
  ${f('name','اسم الباقة',p.name,'text','مثل: يوم 500')}<div class="two">${f('price','السعر',p.price,'number')}${f('shared','عدد الأجهزة',p.shared_users,'number')}</div>
  <div class="two">${f('valid','الصلاحية (يوم)',p.validity_days,'number','بدون حد')}${f('up','وقت الاستخدام (ساعة)',p.uptime_minutes?p.uptime_minutes/60:'','number','بدون حد')}</div>
  <div class="two">${f('data','البيانات (GB)',p.data_mb?+(p.data_mb/1024).toFixed(2):'','number','مفتوحة')}${f('hs','بروفايل الهوتسبوت (اختياري)',p.hs_profile,'text','default')}</div>
  <div class="two">${f('rate_down','سرعة التنزيل',p.rate_down,'text','مثل 4M')}${f('rate_up','سرعة الرفع',p.rate_up,'text','مثل 2M')}</div>
  <div class="help" style="margin-top:6px">الحقول الفارغة = بدون حد.</div>
  <div class="row" style="justify-content:flex-end;margin-top:14px"><button class="btn bg" onclick="closeM()">إلغاء</button><button class="btn bt" id="esave">${id?'حفظ':'＋ إضافة'}</button></div>`;
  $('modal').classList.remove('hide');
  $('esave').onclick=async()=>{
    const n=k=>{const v=$('e_'+k).value.trim();return v===''?null:+v};
    const rt=k=>{const v=$('e_'+k).value.trim();return v||null};
    const body={name:$('e_name').value.trim(),price:n('price')||0,shared_users:Math.max(1,n('shared')||1),validity_days:n('valid'),
      uptime_minutes:n('up')!=null?Math.round(n('up')*60):null,data_mb:n('data')!=null?Math.round(n('data')*1024):null,
      rate_down:rt('rate_down'),rate_up:rt('rate_up'),hs_profile:rt('hs')};
    if(!body.name)return toast('اكتب اسم الباقة');
    for(const k of ['rate_down','rate_up'])if(body[k]&&!/^[0-9]+(\.[0-9]+)?[kKMG]?$/.test(body[k]))return toast('السرعة بصيغة مثل 512k أو 4M');
    if(!id){body.service='hotspot';body.active=true}
    try{if(id)await api('PATCH','radius_plans?id=eq.'+id,body);else await api('POST','radius_plans',body,'return=minimal');
      closeM();toast(id?'تم حفظ الباقة':'تمت إضافة الباقة');loadPlans()}
    catch(e){toast(/duplicate|23505/.test(e.message)?'يوجد باقة بنفس الاسم':e.message)}
  };
}

