// ══════════════ المستخدمون (كروت الراديوس) ══════════════
let PLANS=[];
async function plans(){if(!PLANS.length)PLANS=await api('GET','radius_plans?select=*&order=created_at.asc');return PLANS}
const U={cards:null,usage:{},at:0,filter:'all',shown:150,sel:new Set()};
const ST_LABEL={all:'الكل',used:'مستخدمة',new:'جديدة',near:'أوشك\nالانتهاء',expired:'منتهية',disabled:'معطلة'};
const ST_ONE={used:'مستخدم',new:'جديد',expired:'منتهي',disabled:'معطّل',near:'أوشك الانتهاء'};
const span=s=>{s=Math.max(0,Math.floor(s));const d=Math.floor(s/86400),h=Math.floor(s%86400/3600),m=Math.floor(s%3600/60);return d?`${d} يوم${h?' '+h+' ساعة':''}`:h?`${h} ساعة${m?' '+m+' دقيقة':''}`:`${m} دقيقة`};
const chunks=(a,n)=>{const o=[];for(let i=0;i<a.length;i+=n)o.push(a.slice(i,i+n));return o};

/** حالة الكرت والمتبقي — نفس حساب التطبيق. */
/** الباقة الفعلية للكرت = الباقة + الرصيد المضاف تراكمياً (الحد المفتوح يبقى مفتوحاً). */
function withBonus(p,b){if(!p||!b)return p;const add=(v,x)=>v==null?null:(+v)+(+x||0);
  return Object.assign({},p,{data_mb:add(p.data_mb,b.add_mb),uptime_minutes:add(p.uptime_minutes,b.add_minutes),validity_days:add(p.validity_days,b.add_days)})}
const bonusOf=c=>(U.bonus||{})[c.username];
const bonusTxt=b=>!b?'':[+b.add_mb?(b.add_mb>=1024?(+(b.add_mb/1024).toFixed(1))+' جيجا':b.add_mb+' ميجا'):'',+b.add_minutes?(b.add_minutes>=60?(+(b.add_minutes/60).toFixed(1))+' ساعة':b.add_minutes+' دقيقة'):'',+b.add_days?b.add_days+' يوم':''].filter(Boolean).join(' • ');
function cardState(c,p,use,now=Date.now()){
  p=withBonus(p,bonusOf(c));
  const parsedFirst=c.first_login?Date.parse(c.first_login):NaN;
  const first=Number.isFinite(parsedFirst)?parsedFirst:null;
  const started=first!==null||use?.has_usage===true||c.status==='used';
  const ub=use?Number(use.bytes):null,us=use?Number(use.seconds):null;
  const validLeft=p?.validity_days&&first!==null?(first+p.validity_days*864e5-now)/1000:null;
  const timeLeft=p?.uptime_minutes&&us!==null?p.uptime_minutes*60-us:null;
  const dataLeft=p?.data_mb&&ub!==null?Math.max(0,p.data_mb*1048576-ub):null;
  const timeKnown=!!p&&(!p.uptime_minutes||us!==null)&&(!p.validity_days||first!==null||!started);
  const dataKnown=!!p&&(!p.data_mb||ub!==null);
  const times=[validLeft,started?timeLeft:null].filter(v=>v!==null);
  const eff=timeKnown&&times.length?Math.max(0,Math.min(...times)):null;
  const facts={ub,us,dataLeft,eff,timeKnown,dataKnown};
  if(c.status==='disabled')return {...facts,st:'disabled',left:'معطّل',near:false};
  if(c.status==='expired'||[validLeft,timeLeft,dataLeft].some(v=>v!==null&&v<=0)){
    return {...facts,st:'expired',left:'منتهي',near:false};
  }
  const st=started?'used':'new';
  let left='غير متاح';
  if(started){
    if(eff!==null)left='باقي '+span(eff);
    else if(dataLeft!==null)left='باقي '+fmtB(dataLeft);
    else if(timeKnown&&dataKnown)left='مفتوح';
  }else if(p?.validity_days)left='صلاحية '+p.validity_days+' يوم';
  else if(p?.uptime_minutes)left='وقت '+span(p.uptime_minutes*60);
  else if(dataLeft!==null)left='رصيد '+fmtB(dataLeft);
  else if(timeKnown&&dataKnown)left='مفتوح';
  return {...facts,st,left,near:st==='used'&&eff!==null&&eff<86400};
}
async function fetchAllCards(epoch){
  const rows=[];
  let before=null;
  for(;;){
    const cursor=before===null?'':'&id=lt.'+before;
    const page=await api('GET','radius_cards?select=id,username,password,plan_id,batch,pos,price,status,first_login,created_at,note,bind,bind_mac&order=id.desc&limit=1000'+cursor,undefined,undefined,true,epoch);
    if(!Array.isArray(page))throw new Error('استجابة الكروت غير صالحة');
    for(const card of page){
      before=nextCardCursor(card,before);
      rows.push(card);
    }
    if(page.length<1000)return rows;
  }
}
function nextCardCursor(row,before){
  const id=Number(row?.id);
  if(!Number.isSafeInteger(id)||id<=0||(before!==null&&id>=before)||typeof row.username!=='string'||!row.username.trim()){
    throw new Error('ترتيب صفحات الكروت غير صالح');
  }
  return id;
}
async function fetchAccounting(epoch){
  const rows=new Map();
  let before=null;
  for(;;){
    const page=await api('POST','rpc/radius_card_usage_page_v314',{p_before_id:before,p_limit:1000},undefined,true,epoch);
    if(!Array.isArray(page))throw new Error('استجابة المحاسبة غير صالحة');
    for(const row of page){
      before=nextCardCursor(row,before);
      if(typeof row.has_usage!=='boolean'||typeof row.online!=='boolean'||
         ![row.bytes,row.seconds].every(v=>v!=null&&v!==''&&Number.isFinite(Number(v))&&Number(v)>=0)){
        throw new Error('عدادات المحاسبة غير صالحة');
      }
      rows.set(before,row);
    }
    if(page.length<1000)return rows;
  }
}
async function fetchBonusRows(epoch){
  const rows=[];
  for(let offset=0;;offset+=1000){
    const part=await api('POST','rpc/radius_card_bonus?order=username.asc&limit=1000&offset='+offset,{},undefined,true,epoch);
    if(!Array.isArray(part))throw new Error('استجابة الإضافات غير صالحة');
    rows.push(...part);
    if(part.length<1000)return rows;
  }
}
function accountingByCard(cards,accounting){
  return Object.assign(Object.create(null),Object.fromEntries(cards.flatMap(card=>{
    const row=accounting.get(Number(card.id));
    return row?.username===card.username?[[card.username,row]]:[];
  })));
}
async function syncCards(force){
  if(!(force||!U.cards||Date.now()-U.at>15000))return;
  if(U._sync)return U._sync;
  const epoch=sessionEpoch;
  const work=(async()=>{
    const [c,u,bn,pl]=await Promise.all([fetchAllCards(epoch),fetchAccounting(epoch),fetchBonusRows(epoch),api('GET','radius_plans?select=*&order=created_at.asc',undefined,undefined,true,epoch)]);
    if(epoch!==sessionEpoch||!S)return;
    if(![c,bn,pl].every(Array.isArray))throw new Error('تعذر التحقق من بيانات الكروت والاستهلاك');
    PLANS=pl;U.cards=c;U.usage=accountingByCard(c,u);U.bonus=Object.assign(Object.create(null),Object.fromEntries(bn.map(x=>[x.username,x])));U.at=Date.now();
    const ids=new Set(c.map(x=>x.id));U.sel.forEach(i=>{if(!ids.has(i))U.sel.delete(i)});
  })();
  U._sync=work;try{await work;}finally{if(U._sync===work)U._sync=null;}
}
async function loadUsers(force){
  const epoch=sessionEpoch;
  if(!U.cards)$('ulist').innerHTML='<div class="empty"><span class="spin"></span></div>';
  try{await syncCards(force);}catch(e){if(epoch===sessionEpoch&&S){$('ulist').innerHTML=`<div class="empty">${esc(e.message)}</div>`;}return;}
  if(epoch!==sessionEpoch||!S||!U.cards)return;
  const pv=$('uplan').value,bv=$('ubatch').value;
  $('uplan').innerHTML='<option value="">كل الباقات</option>'+PLANS.map(p=>`<option value="${p.id}">${esc(p.name)}</option>`).join('');$('uplan').value=pv;
  const bs=[...new Set(U.cards.map(c=>c.batch).filter(Boolean))].sort();
  $('ubatch').innerHTML='<option value="">كل الدفعات</option>'+bs.map(b=>`<option>${esc(b)}</option>`).join('');$('ubatch').value=bv;
  const up=$('ulive');if(up&&U.at){const d=new Date(U.at);up.innerHTML=`<span class="live"></span>تحديث تلقائي • ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`}
  renderUsers();
}
function rowsWithState(){
  const pm=Object.fromEntries(PLANS.map(p=>[p.id,p])),now=Date.now();
  return U.cards.map(c=>({c,p:pm[c.plan_id],u:U.usage[c.username],s:cardState(c,pm[c.plan_id],U.usage[c.username],now)}));
}
function renderUsers(){
  if(!U.cards)return;
  const q=$('cq').value.trim().toLowerCase(),pv=$('uplan').value,bv=$('ubatch').value;
  const all=rowsWithState().filter(r=>(!pv||r.c.plan_id==pv)&&(!bv||r.c.batch==bv));
  const cnt={all:all.length,used:0,new:0,near:0,expired:0,disabled:0};
  all.forEach(r=>{cnt[r.s.st]++;if(r.s.near)cnt.near++});
  $('uchips').innerHTML=Object.keys(ST_LABEL).map(k=>`<div class="sc ${k} ${U.filter==k?'on':''}" onclick="U.filter='${k}';U.shown=150;renderUsers()"><b>${cnt[k]}</b><span>${ST_LABEL[k].replace('\n','<br>')}</span></div>`).join('');
  const list=all.filter(r=>(U.filter=='all'||(U.filter=='near'?r.s.near:r.s.st==U.filter))&&
    (!q||r.c.username.toLowerCase().includes(q)||(r.c.note||'').toLowerCase().includes(q)||(r.c.pos||'').toLowerCase().includes(q)));
  U.list=list;
  $('uupd').textContent=`${list.length} كرت`;
  $('ulist').innerHTML=list.slice(0,U.shown).map(r=>{
    const k=r.s.near?'near':r.s.st,u=r.u,sel=U.sel.has(r.c.id);
    const seen=u&&u.online?'<span class="on">متصل الآن</span>':u&&u.last_seen?`<span class="ls">${ago(u.last_seen)}</span>`:'<span class="ls">—</span>';
    return `<div class="urow ${sel?'sel':''}" onclick="cardMenu(${r.c.id})">
      <div class="uchk ${sel?'on':''}" onclick="event.stopPropagation();toggleSel(${r.c.id})">${sel?'✓':''}</div>
      <div class="uav ${k}">${esc(k=='expired'?'منتهي':(r.p?r.p.name:'—'))}</div>
      <div class="ui">${r.c.note?`<div class="nt">📝 ${esc(r.c.note)}</div>`:''}<b>${esc(r.c.username)}</b><div class="lf" ${r.s.st=='expired'||r.s.st=='disabled'?'style="color:var(--red)"':''}>${esc(r.s.st=='new'?'جديد • '+r.s.left:r.s.left)}</div></div>
      <div class="um2">${seen}<div>${r.s.ub?`<span class="ltr">${fmtB(r.s.ub)}</span>`:''}</div>${r.c.bind?`<div class="mut">${r.c.bind_mac?'🔗 مربوط':'🔗 عند أول استخدام'}</div>`:''}${bonusOf(r.c)?`<div class="bchip">＋ ${esc(bonusTxt(bonusOf(r.c)))}</div>`:''}</div>
    </div>`}).join('')||'<div class="empty">لا توجد كروت</div>';
  $('umore').classList.toggle('hide',list.length<=U.shown);
  $('umore').textContent=`عرض المزيد (${list.length-U.shown})`;
  renderBulk();
}
function toggleSel(id){U.sel.has(id)?U.sel.delete(id):U.sel.add(id);renderUsers()}
function renderBulk(){
  const n=U.sel.size,b=$('ubulk');b.classList.toggle('hide',!n);if(!n)return;
  b.innerHTML=`<b>محدد: ${n}</b>
    <button class="btn bg" onclick="selAll()">${U.list&&U.list.every(r=>U.sel.has(r.c.id))?'إلغاء الكل':'تحديد الكل'}</button>
    <button class="btn bgr" onclick="topupDlg([...U.sel])">＋ رصيد</button>
    <button class="btn bt" onclick="act('renew',[...U.sel])">↻ تجديد</button>
    <button class="btn bg" onclick="act('reset',[...U.sel])">⟲ تصفير</button>
    <button class="btn bg" onclick="act('bind',[...U.sel])">🔗 ربط</button>
    <button class="btn bg" onclick="act('unbind',[...U.sel])">⛓ فك الربط</button>
    <button class="btn by" onclick="act('disable',[...U.sel])">⊘ تعطيل</button>
    <button class="btn bgr" onclick="act('enable',[...U.sel])">✓ تفعيل</button>
    <button class="btn br" onclick="act('delete',[...U.sel])">🗑 حذف</button>
    <button class="btn bg" onclick="U.sel.clear();renderUsers()">✕</button>`;
}
function selAll(){const ids=(U.list||[]).map(r=>r.c.id);const all=ids.every(i=>U.sel.has(i));ids.forEach(i=>all?U.sel.delete(i):U.sel.add(i));renderUsers()}
$('cq').oninput=()=>{U.shown=150;renderUsers()};$('uplan').onchange=$('ubatch').onchange=()=>{U.shown=150;renderUsers()};
$('umore').onclick=()=>{U.shown+=300;renderUsers()};

/** نافذة الكرت: البيانات + الإجراءات. */
function cardMenu(id){
  const r=rowsWithState().find(x=>x.c.id==id);if(!r)return;const c=r.c,k=r.s.near?'near':r.s.st;
  const used=r.s.ub||0,left=r.s.dataLeft;
  $('mbox').innerHTML=`<div class="chead"><div class="uav ${k}">${esc(r.p?r.p.name:'—')}</div><div class="ui"><b>${esc(c.username)}</b><div class="lf">${esc(ST_ONE[k]||'')} • ${esc(r.s.left)}</div>${c.note?`<div class="nt">📝 ${esc(c.note)}</div>`:''}</div></div>
  <div class="ckv">
    <div><span>الباقة</span><b>${esc(r.p?r.p.name:'—')}</b></div>
    <div><span>كلمة المرور</span><b class="ltr">${c.password&&c.password!=c.username?esc(c.password):'نفس الرقم'}</b></div>
    <div><span>الرصيد المستهلك</span><b class="ltr">${fmtB(used)}</b></div>
    <div><span>الرصيد الباقي</span>${left!=null?`<b class="ltr">${fmtB(Math.max(0,left))}</b>`:'<b>مفتوح</b>'}</div>
    <div><span>أول دخول</span><b class="ltr" style="font-size:12.5px">${fmtT(c.first_login)}</b></div>
    <div><span>آخر ظهور</span><b style="font-size:12.5px">${r.u&&r.u.online?'متصل الآن':r.u&&r.u.last_seen?ago(r.u.last_seen):'—'}</b></div>
    <div><span>الدفعة</span><b class="ltr" style="font-size:12.5px">${esc(c.batch||'—')}</b></div>
    <div><span>الجهاز</span><b class="ltr" style="font-size:12.5px">${c.bind?(esc(c.bind_mac)||'عند أول استخدام'):'غير مربوط'}</b></div>
  </div>
  ${bonusOf(c)?`<div class="bonus-line"><span>＋ رصيد مضاف</span><b>${esc(bonusTxt(bonusOf(c)))}</b>${+bonusOf(c).paid?`<em>${money(bonusOf(c).paid)}</em>`:''}</div>`:''}
  <div class="agrp">الإجراءات السريعة</div>
  <div class="acts">
    <button class="act gr" data-topup onclick="topupDlg([${id}])"><i>＋</i>إضافة رصيد</button>
    <button class="act t" onclick="act('renew',[${id}])"><i>↻</i>تجديد</button>
    <button class="act b" onclick="editCard(${id})"><i>✎</i>تعديل</button>
    <button class="act g" onclick="shareCard(${id})"><i>⇪</i>مشاركة</button>
  </div>
  <div class="agrp">إدارة الكرت</div>
  <div class="acts">
    <button class="act p" onclick="act('reset',[${id}])"><i>⟲</i>تصفير</button>
    ${c.bind?`<button class="act y" onclick="act('unbind',[${id}])"><i>⛓</i>فك الربط</button>`:`<button class="act t" onclick="act('bind',[${id}])"><i>🔗</i>ربط بجهاز</button>`}
    ${c.status=='disabled'?`<button class="act g" onclick="act('enable',[${id}])"><i>✓</i>تفعيل</button>`:`<button class="act y" onclick="act('disable',[${id}])"><i>⊘</i>تعطيل</button>`}
    <button class="act r" onclick="act('delete',[${id}])"><i>🗑</i>حذف</button>
  </div>
  <div class="row" style="justify-content:flex-end;margin-top:14px"><button class="btn bg" onclick="closeM()">إغلاق</button></div>`;
  $('modal').classList.remove('hide');
}
/** إضافة رصيد تراكمي: جيجا + ساعات + أيام، فوق الباقة وفوق أي إضافة سابقة. */
function topupDlg(ids){
  if(!ids.length)return;const one=ids.length==1?U.cards.find(c=>c.id==ids[0]):null,b=one&&bonusOf(one);
  $('mbox').innerHTML=`<div class="mhead gr"><div class="mic">＋</div><div><h3>إضافة رصيد</h3><div class="help">${one?`الكرت <b class="ltr">${esc(one.username)}</b>`:`${ids.length} كرت`}${b?` • مضاف سابقاً: ${esc(bonusTxt(b))}`:''}</div></div></div>
  <label>بيانات (جيجا)</label><input id="tu_g" inputmode="decimal" placeholder="مثل 1 أو 0.5">
  <div class="chips">${['0.5','1','2','5','10'].map(v=>`<button type="button" class="chip" data-gb="${v}">${v} جيجا</button>`).join('')}</div>
  <div class="two"><div><label>وقت اتصال (ساعات)</label><input id="tu_h" inputmode="decimal" placeholder="0"></div><div><label>أيام صلاحية</label><input id="tu_d" inputmode="numeric" placeholder="0"></div></div>
  <div class="two"><div><label>المبلغ (اختياري)</label><input id="tu_p" inputmode="decimal" placeholder="0"></div><div><label>ملاحظة</label><input id="tu_n" maxlength="100"></div></div>
  <div class="help" style="margin-top:10px">الرصيد تراكمي ويبدأ فوراً. الحد المفتوح في الباقة يبقى مفتوحاً، و«التجديد» أو «التصفير» يلغي الإضافات.</div>
  <div class="row" style="justify-content:flex-end;margin-top:14px"><button class="btn bg" onclick="closeM()">إلغاء</button><button class="btn bgr" id="tu_go">＋ إضافة</button></div>`;
  $('modal').classList.remove('hide');
  document.querySelectorAll('#mbox [data-gb]').forEach(x=>x.onclick=()=>{$('tu_g').value=x.dataset.gb;document.querySelectorAll('#mbox [data-gb]').forEach(y=>y.classList.toggle('on',y===x))});
  $('tu_go').onclick=async()=>{
    const n=v=>Math.max(0,parseFloat(String(v).replace(',','.'))||0);
    const mb=Math.round(n($('tu_g').value)*1024),min=Math.round(n($('tu_h').value)*60),d=Math.floor(n($('tu_d').value));
    if(!mb&&!min&&!d)return toast('حدّد رصيداً للإضافة');
    $('tu_go').disabled=true;
    try{let done=0;for(const ch of chunks(ids,500)){const r=await rpc('radius_card_topup',{p_ids:ch,p_mb:mb,p_minutes:min,p_days:d,p_price:n($('tu_p').value),p_note:$('tu_n').value.trim()||null});done+=+(r&&r.cards)||0}
      closeM();toast(`أُضيف الرصيد إلى ${done} كرت`);loadUsers(true)}
    catch(e){toast(/radius_card_topup|404|Could not find/.test(e.message)?'إضافة الرصيد تحتاج تحديث الخادم':e.message);$('tu_go').disabled=false}};
}
async function patchCards(ids,body,extra=''){for(const ch of chunks(ids,200))await api('PATCH',`radius_cards?id=in.(${ch.join(',')})${extra}`,body)}
async function act(a,ids){
  if(!ids.length)return;const n=ids.length,w=n>1?`${n} كرت`:'الكرت';
  if(a=='renew')return renewDlg(ids);
  const msg={reset:`تصفير عدادات ${w} (الوقت والرصيد المستهلك)؟ يبدأ من جديد عند أول دخول.`,bind:`ربط ${w} بأول جهاز يدخل به؟`,unbind:`فك ربط ${w} بالجهاز؟`,
    disable:`تعطيل ${w}؟`,enable:`تفعيل ${w}؟`,delete:`حذف ${w}؟ ينتقل إلى سلة المحذوفات (30 يوماً).`}[a];
  if(!confirm(msg))return;
  try{
    if(a=='reset')for(const ch of chunks(ids,200))await rpc('radius_reset_cards',{p_ids:ch,p_plan:null});
    if(a=='bind')await patchCards(ids,{bind:true,bind_mac:null});
    if(a=='unbind')await patchCards(ids,{bind:false,bind_mac:null});
    if(a=='disable')await patchCards(ids,{status:'disabled'});
    if(a=='enable'){await patchCards(ids,{status:'new'},'&first_login=is.null');await patchCards(ids,{status:'used'},'&first_login=not.is.null')}
    if(a=='delete'){for(const ch of chunks(ids,200))await rpc('radius_trash_move',{p_ids:ch});ids.forEach(i=>U.sel.delete(i))}
    closeM();toast('تم');loadUsers(true);
  }catch(e){toast(e.message)}
}
async function renewDlg(ids){
  const ps=await plans();const cur=ids.length==1?(U.cards.find(c=>c.id==ids[0])||{}).plan_id:'';
  $('mbox').innerHTML=`<h3>تجديد الاشتراك</h3><div class="help">${ids.length>1?ids.length+' كرت — ':''}يبدأ الكرت من جديد على الباقة المختارة (يُصفّر الاستهلاك ويُحسب من أول دخول بعد التجديد).</div>
  <label>الباقة</label><select id="rn_p">${ps.filter(p=>p.active).map(p=>`<option value="${p.id}" ${p.id==cur?'selected':''}>${esc(p.name)} — ${money(p.price)}</option>`).join('')}</select>
  <div class="row" style="justify-content:flex-end;margin-top:14px"><button class="btn bg" onclick="closeM()">إلغاء</button><button class="btn bt" id="rn_go">↻ تجديد</button></div>`;
  $('modal').classList.remove('hide');
  $('rn_go').onclick=async()=>{const p=$('rn_p').value;if(!p)return toast('اختر الباقة');$('rn_go').disabled=true;
    try{for(const ch of chunks(ids,200))await rpc('radius_reset_cards',{p_ids:ch,p_plan:p});closeM();toast('تم التجديد');loadUsers(true)}catch(e){toast(e.message);$('rn_go').disabled=false}};
}
async function editCard(id){
  const c=U.cards.find(x=>x.id==id);if(!c)return;const ps=await plans();const isNew=c.status=='new'&&!c.first_login;
  $('mbox').innerHTML=`<h3>تعديل الكرت <span class="ltr">${esc(c.username)}</span></h3>
  <label>الملاحظة (اسم الزبون…)</label><input id="ec_note" value="${esc(c.note||'')}">
  <div class="two"><div><label>نقطة البيع</label><input id="ec_pos" list="poslist" value="${esc(c.pos||'')}"></div>
  <div><label>كلمة المرور</label><input id="ec_pass" dir="ltr" value="${esc(c.password||'')}"></div></div>
  <label>الباقة ${isNew?'':'<span class="tag">(تغيير الباقة للكروت الجديدة فقط — للمستخدم استعمل «تجديد»)</span>'}</label>
  <select id="ec_plan" ${isNew?'':'disabled'}>${ps.map(p=>`<option value="${p.id}" ${p.id==c.plan_id?'selected':''}>${esc(p.name)}</option>`).join('')}</select>
  <div class="row" style="justify-content:flex-end;margin-top:14px"><button class="btn bg" onclick="closeM()">إلغاء</button><button class="btn bt" id="ec_go">حفظ</button></div>`;
  $('modal').classList.remove('hide');
  $('ec_go').onclick=async()=>{
    const body={note:$('ec_note').value.trim().slice(0,100)||null,pos:$('ec_pos').value.trim()||null,password:$('ec_pass').value.trim()||c.username};
    if(isNew&&$('ec_plan').value!=c.plan_id){const p=ps.find(x=>x.id==$('ec_plan').value);body.plan_id=p.id;body.price=p.price}
    try{await api('PATCH','radius_cards?id=eq.'+id,body);closeM();toast('تم الحفظ');loadUsers(true)}catch(e){toast(e.message)}};
}
function cardText(c,p){
  return `🎫 كرت إنترنت\nرقم الكرت: ${c.username}`+(c.password&&c.password!=c.username?`\nكلمة المرور: ${c.password}`:'')+(p?`\nالباقة: ${p.name}`:'')+(p&&p.validity_days?`\nالصلاحية: ${p.validity_days} يوم`:'');
}
async function shareText(t){
  try{if(navigator.share){await navigator.share({text:t});return}}catch(e){if(e.name=='AbortError')return}
  try{await navigator.clipboard.writeText(t);toast('تم نسخ بيانات الكرت')}catch(e){prompt('انسخ:',t)}
}
function shareCard(id){const c=U.cards.find(x=>x.id==id);const p=PLANS.find(x=>x.id==c.plan_id);shareText(cardText(c,p))}

