// ── لوحة مدير الشبكة (رسوم + قوائم)
const gbf=b=>(b/1073741824);
function svgArea(hours,W){
  const H=190,pl=34,pb=22,pt=8,pr=8,iw=W-pl-pr,ih=H-pb-pt;
  const D=hours.map(x=>gbf(+x.d)),U=hours.map(x=>gbf(+x.u));
  const mx=Math.max(.01,...D,...U),n=hours.length;
  const X=i=>pl+iw*i/(n-1),Y=v=>pt+ih*(1-v/mx);
  const path=a=>a.map((v,i)=>(i?'L':'M')+X(i).toFixed(1)+' '+Y(v).toFixed(1)).join(' ');
  const area=(a,c,id)=>`<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c}" stop-opacity=".45"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></linearGradient></defs><path d="${path(a)} L${X(n-1)} ${pt+ih} L${X(0)} ${pt+ih}Z" fill="url(#${id})"/><path d="${path(a)}" fill="none" stroke="${c}" stroke-width="2.2" stroke-linejoin="round"/>`;
  let g='';for(let k=0;k<=4;k++){const v=mx*k/4,y=Y(v);g+=`<line x1="${pl}" x2="${W-pr}" y1="${y}" y2="${y}" stroke="#22314D" stroke-dasharray="3 4"/><text x="${pl-5}" y="${y+3.5}" text-anchor="end" font-size="10" fill="#6F819C">${v>=10?v.toFixed(0):v.toFixed(1)}</text>`}
  let t='';hours.forEach((x,i)=>{if(i%4==0||i==n-1){const d=new Date(x.h);t+=`<text x="${X(i)}" y="${H-6}" text-anchor="middle" font-size="10" fill="#6F819C">${String(d.getHours()).padStart(2,'0')}:00</text>`}});
  return `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">${g}${area(D,'#3C9BFF','gd')}${area(U,'#19C3A0','gu')}${t}</svg>`;
}
function svgBars(days,W){
  const H=190,pl=28,pb=22,pt=14,iw=W-pl-6,ih=H-pb-pt,mx=Math.max(1,...days.map(x=>+x.users)),n=days.length,bw=iw/n*.58;
  let g='';for(let k=0;k<=4;k++){const v=mx*k/4,y=pt+ih*(1-k/4);g+=`<line x1="${pl}" x2="${W-6}" y1="${y}" y2="${y}" stroke="#22314D" stroke-dasharray="3 4"/><text x="${pl-4}" y="${y+3.5}" text-anchor="end" font-size="10" fill="#6F819C">${Math.round(v)}</text>`}
  const dn=['الأحد','الإثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
  days.forEach((x,i)=>{const h=ih*(+x.users)/mx,cx=pl+iw*(i+.5)/n,d=new Date(x.d+'T12:00');
    g+=`<rect x="${cx-bw/2}" y="${pt+ih-h}" width="${bw}" height="${h}" rx="5" fill="${i==n-1?'#19C3A0':'#3C9BFF'}"/><text x="${cx}" y="${pt+ih-h-4}" text-anchor="middle" font-size="10.5" font-weight="700" fill="#E6EDF7">${x.users}</text><text x="${cx}" y="${H-6}" text-anchor="middle" font-size="10" fill="#6F819C">${dn[d.getDay()].slice(0,3)}</text>`});
  return `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">${g}</svg>`;
}
const miniRow=(a,b,r,sb)=>`<div class="mi"><div class="a"><b>${a}</b><span>${b||''}</span></div><div class="r">${r||''}${sb?`<div class="mut">${sb}</div>`:''}</div></div>`;
function drawCharts(){const d=window.__D;if(!d||!$('ch24'))return;const w=e=>Math.max(260,Math.floor(e.clientWidth||300));$('ch24').innerHTML=svgArea(d.hours||[],w($('ch24')));$('ch7').innerHTML=svgBars(d.days||[],w($('ch7')))}
window.addEventListener('resize',()=>{if(tab=='home')drawCharts()});
async function loadDash(){
  const o=OV;if(!o)return;
  let d;try{d=await rpc('radius_admin_dash')}catch(e){return toast(e.message)}
  const on=o.nas.reduce((a,n)=>a+n.online,0),ok=o.nas.reduce((a,n)=>a+n.ok_today,0),bad=o.nas.reduce((a,n)=>a+n.bad_today,0),c=o.cards;
  const rev=(d.sales||[]).length;
  $('kpis').innerHTML=[['k1','المتصلون الآن',on,`${o.nas.length} شبكة`],['k2','إجمالي الكروت',money(c.total),`مستخدمة ${money(c.used)} • جديدة ${money(c.new)}`],['k3','دخول مقبول اليوم',ok,`مرفوض ${bad}`],['k4','كروت منتهية / معطلة',`${c.expired} / ${c.disabled}`,`${o.plans} باقة`]]
    .map(x=>`<div class="kpi ${x[0]}"><span>${x[1]}</span><b>${x[2]}</b><small>${x[3]}</small></div>`).join('');
  window.__D=d;drawCharts();
  const st={new:'جديد',used:'مستخدم',expired:'منتهي',disabled:'معطّل'};
  $('m-cards').innerHTML=(d.cards||[]).map(x=>miniRow(esc(x.username),esc(x.plan||'—'),`<span class="pill ${x.status=='used'?'p-ok':x.status=='new'?'p-warn':'p-off'}">${st[x.status]||esc(x.status)}</span>`,fmtT(x.created_at).slice(5,10))).join('')||'<div class="empty">لا توجد كروت</div>';
  $('m-ses').innerHTML=(d.sessions||[]).map(x=>miniRow(esc(x.username),esc(x.network)+' • '+esc(x.plan||'—'),dur(x.secs),`<span class="ltr">${esc(x.ip||'')}</span>`)).join('')||'<div class="empty">لا توجد جلسات نشطة</div>';
  $('m-sales').innerHTML=(d.sales||[]).map(x=>miniRow(esc(x.username),esc(x.plan||'—'),'<b style="color:var(--green)">'+money(x.price)+'</b>',fmtT(x.first_login).slice(5))).join('')||'<div class="empty">لا توجد مبيعات</div>';
  $('m-log').innerHTML=(d.log||[]).map(x=>miniRow(esc(x.username||'—'),esc(x.network||''),`<span class="pill ${x.ok?'p-ok':'p-bad'}">${x.ok?'مقبول':'مرفوض'}</span>`,fmtT(x.at).slice(5))).join('')||'<div class="empty">لا توجد سجلات</div>';
}
function netCard(n,full){
  const live=n.last_acct&&(Date.now()-new Date(n.last_acct))<15*60e3;
  const st=n.paused?['موقوفة مؤقتاً','p-warn']:live?['متصلة','p-ok']:['لا تصل منها بيانات','p-bad'];
  return `<div class="card net"><div class="h"><div class="ic">📡</div><div class="nm">${esc(n.name)}<div class="mut ltr">${esc(n.ip)}</div></div><span class="pill ${st[1]}">${st[0]}</span></div>
  <div class="kv"><div><span>المتصلون</span><b>${n.online}</b></div><div><span>دخول مقبول اليوم</span><b style="color:var(--green)">${n.ok_today}</b></div><div><span>مرفوض اليوم</span><b style="color:var(--red)">${n.bad_today}</b></div>
  <div><span>جلسات معلّقة</span><b style="color:${n.stale?'var(--gold)':'inherit'}">${n.stale}</b></div><div><span>آخر بيانات</span><b style="font-size:13px">${ago(n.last_acct)}</b></div><div><span>آخر دخول</span><b style="font-size:13px">${ago(n.last_auth)}</b></div></div>
  ${full?`<div class="row" style="justify-content:flex-end">${n.paused?`<button class="btn bgr" onclick="pauseNet('${n.id}',false,'${esc(n.name)}')">▶ تشغيل الراديوس على الشبكة</button>`:`<button class="btn by" onclick="pauseNet('${n.id}',true,'${esc(n.name)}')">⏸ إيقاف مؤقت (تحويل ليوزر منجر)</button>`}<button class="btn bg" onclick="openSes('${esc(n.ip)}')">المتصلون</button></div>`:''}</div>`;
}
async function pauseNet(id,p,name){
  if(!confirm(p?`إيقاف الراديوس مؤقتاً على «${name}»؟\nكروت الراديوس لن تعمل عليها وكروت يوزر منجر تستمر.`:`تشغيل الراديوس على «${name}»؟`))return;
  try{await rpc('radius_admin_set_paused',{p_nas:id,p_paused:p});toast(p?'تم إيقاف الشبكة مؤقتاً':'تم تشغيل الراديوس على الشبكة');load('nets')}catch(e){toast(e.message)}
}
function openSes(ip){show('ses');$('snet').value=ip;loadSes()}

