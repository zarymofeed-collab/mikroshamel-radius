// ── المتصلون
$('sgo').onclick=()=>load('ses');$('sq').onkeydown=e=>{if(e.key=='Enter')load('ses')};$('sstale').onchange=()=>load('ses');$('snet').onchange=()=>load('ses');
const SES={prev:{},open:new Set(),list:[]};
let sesRequest=0;
const closingSessions=new Set();
async function loadSes(silent){
  const epoch=sessionEpoch,my=++sesRequest;const current=()=>epoch===sessionEpoch&&S&&my===sesRequest;
  if(!silent||!SES.list.length)$('sgrid').innerHTML='<div class="empty"><span class="spin"></span></div>';
  try{
    let r=await rpc('radius_admin_sessions',{p_q:$('sq').value.trim()||null,p_stale:$('sstale').value=='1'});
    if(!current())return;if(!Array.isArray(r))throw new Error('بيانات الجلسات غير صالحة');SES.capped=r.length>=500;
    if(r.some(x=>!Number.isSafeInteger(x?.id)||x.id<=0))throw new Error('معرّفات الجلسات غير صالحة');
    const ip=$('snet').value;if(ip)r=r.filter(x=>x.nas_ip==ip);
    // السرعة = فرق البايتات بين تحديثين من الراوتر (يحدّث الراديوس كل دقيقتين)
    const now={};r.forEach(x=>{const b=(+x.bytes_in||0)+(+x.bytes_out||0),u=new Date(x.updated).getTime(),pv=SES.prev[x.id];
      let bps=pv&&pv.bps||0;if(pv&&u>pv.u&&b>=pv.b)bps=(b-pv.b)*8/((u-pv.u)/1000);now[x.id]={b,u,bps};x.bps=bps});
    SES.prev=now;SES.list=r;renderSes();{const d=new Date();$('slive').innerHTML=`<span class="live"></span>تحديث تلقائي كل 20 ثانية • ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`}
    syncCards(false).then(()=>{if(current())renderSes()}).catch(()=>{if(current())$('slive').textContent+=' • تعذر تحديث تفاصيل الكروت';});
  }catch(e){if(current())$('sgrid').innerHTML=`<div class="empty">${esc(e.message)}</div>`;}
}
const fmtBps=v=>{v=+v||0;if(!v)return '—';const u=['bps','Kbps','Mbps','Gbps'];let i=0;while(v>=1000&&i<3){v/=1000;i++}return (i?v.toFixed(v<10?1:0):Math.round(v))+' '+u[i]};
const rateTxt=r=>{if(!r)return 'مفتوح';const [up,dn]=String(r).split('/');return `${dn||'0'}/${up||'0'}`};
function renderSes(){
  const r=SES.list,pm=Object.fromEntries((PLANS||[]).map(p=>[p.id,p])),cm=Object.fromEntries((U.cards||[]).map(c=>[c.username,c]));
  let tot=0,down=0,up=0;r.forEach(x=>{down+=+x.bytes_out||0;up+=+x.bytes_in||0;tot+=x.bps||0});
  $('sescount').textContent=r.length+' متصل'+(SES.capped?' (حد نتائج الخادم 500)':'');
  $('ssum').innerHTML=r.length?`<div class="sk"><b>${r.length}</b><span>متصل</span></div><div class="sk t"><b class="ltr">${fmtB(down)}</b><span>تنزيل الجلسات</span></div><div class="sk b"><b class="ltr">${fmtB(up)}</b><span>رفع الجلسات</span></div><div class="sk g"><b class="ltr">${fmtBps(tot)}</b><span>السرعة الحالية</span></div>`:'';
  $('sgrid').innerHTML=r.map((x,i)=>{
    const c=cm[x.username],p=c?pm[c.plan_id]:null,st=c?cardState(c,p,U.usage[x.username]):null,ep=c?withBonus(p,bonusOf(c)):p,open=SES.open.has(x.id);
    const remain=!st?.timeKnown?'غير متاح':st.eff!=null?'باقي '+span(st.eff):'بدون مدة',lowT=st&&st.eff!=null&&st.eff<86400;
    const left=!st?.dataKnown?'غير متاح':st.dataLeft!=null?'باقي '+fmtB(Math.max(0,st.dataLeft)):'رصيد مفتوح',lowB=st&&st.dataLeft!=null&&st.dataLeft<500*1048576;
    const used=U.usage[x.username]?+U.usage[x.username].bytes:null;
    const rl=ep?rateTxt(ep.rate_up||ep.rate_down?(ep.rate_up||'0')+'/'+(ep.rate_down||'0'):''):'';
    return `<div class="sc2 ${x.stale?'stale':''} ${open?'open':''}" onclick="sesToggle(${x.id})">
      <div class="sc2-top"><span class="sc2-av">${i+1}</span>
        <div class="sc2-id"><b class="ltr">${esc(x.username)}</b><small>${esc(x.network||'')} • ${esc(x.plan||(p&&p.name)||'بدون باقة')}${c&&c.note?' • 📝 '+esc(c.note):''}</small></div>
        <span class="sc2-st ${x.stale?'w':'ok'}">${x.stale?'معلّق':'متصل'}</span></div>
      <div class="sc2-meta"><span class="m">⏱ ${x.stale?'آخر تحديث '+ago(x.updated):(+x.seconds>0?dur(x.seconds):'اتصل الآن')}</span><span class="m ${lowT?'bad':''}">⌛ ${esc(remain)}</span><span class="m ${lowB?'bad':''}">◔ ${esc(left)}</span>${bonusOf(c||{})?`<span class="m gd">＋ ${esc(bonusTxt(bonusOf(c)))}</span>`:''}</div>
      <div class="sc2-io"><div><span>↓ تنزيل</span><b class="ltr">${fmtB(x.bytes_out)}</b></div><div><span>↑ رفع</span><b class="ltr">${fmtB(x.bytes_in)}</b></div><div><span>⚡ السرعة</span><b class="ltr">${fmtBps(x.bps)}</b></div><div><span>⚙ المحددة</span><b class="ltr">${rl?esc(rl):'—'}</b></div></div>
      ${open?`<div class="sc-x" onclick="event.stopPropagation()">
        <div><span>IP</span><b class="ltr">${esc(x.ip||'—')}</b></div>
        <div><span>MAC</span><b class="ltr">${esc(x.mac||'—')}</b></div>
        <div><span>المستهلك الكلي</span><b class="ltr">${used!=null?fmtB(used):'—'}</b></div>
        <div><span>الوقت المتبقي</span><b>${st&&st.eff!=null?span(st.eff):'—'}</b></div>
        <div><span>بداية الجلسة</span><b class="ltr">${fmtT(x.started)}</b></div>
        <div><span>آخر تحديث</span><b>${ago(x.updated)}</b></div>
      </div>
      <div class="sc-a" onclick="event.stopPropagation()">${c?`<button class="btn bgr" onclick="topupDlg([${c.id}])">＋ رصيد</button><button class="btn bg" onclick="cardMenu(${c.id})">الكرت</button>${c.status!='disabled'?`<button class="btn by" onclick="act('disable',[${c.id}])">⊘ تعطيل</button>`:''}`:''}<button class="btn br" onclick="closeOne(${x.id})">إغلاق السجل</button></div>`:''}
      </div>`}).join('')||'<div class="empty">لا يوجد متصلون الآن</div>';
}
function sesToggle(id){SES.open.has(id)?SES.open.delete(id):SES.open.add(id);renderSes()}
async function closeOne(id){
  const row=SES.list.find(session=>session.id===id);
  if(!S||!row)return;
  const epoch=sessionEpoch;
  const key=epoch+':'+id;
  if(closingSessions.has(key)||!confirm('إغلاق سجل جلسة '+row.username+'؟\nسيبقى اتصال المستخدم بالراوتر.'))return;
  closingSessions.add(key);
  try{
    const changed=await rpc('radius_admin_close_sessions',{p_ids:[id]});
    if(!S||epoch!==sessionEpoch)return;
    if(changed===1)toast('تم إغلاق السجل');
    else if(changed===0)toast('السجل مغلق بالفعل أو لم يعد متاحًا');
    else throw new Error('تعذر تأكيد إغلاق السجل');
    if(tab==='ses')loadSes();
  }catch(e){
    if(S&&epoch===sessionEpoch)toast(e.message);
  }finally{closingSessions.delete(key);}
}