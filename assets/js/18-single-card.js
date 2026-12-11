// ══════════════ طباعة كروت / بطاقة واحدة ══════════════
const ALNUM='abcdefghjkmnpqrstuvwxyz23456789';
function rnd(n,letters){const a=letters?ALNUM:'0123456789',f=letters?ALNUM:'123456789';const b=new Uint32Array(n);crypto.getRandomValues(b);
  let s=f[b[0]%f.length];for(let i=1;i<n;i++)s+=a[b[i]%a.length];return s}
const stamp=()=>{const d=new Date();return `${String(d.getFullYear()).slice(2)}${pad(d.getMonth()+1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}`};
async function fillPlanSelects(){
  const ps=(await plans()).filter(p=>p.active);
  const o=ps.map(p=>`<option value="${p.id}">${esc(p.name)} — ${money(p.price)}</option>`).join('')||'<option value="">لا توجد باقات فعّالة</option>';
  ['s_plan'].forEach(i=>{if(!$(i))return;const v=$(i).value;$(i).innerHTML=o;if(v&&ps.some(p=>p.id==v))$(i).value=v});
  try{const b=await api('GET','radius_batches?select=pos');$('poslist').innerHTML=[...new Set(b.map(x=>x.pos).filter(Boolean))].map(x=>`<option value="${esc(x)}">`).join('')}catch(e){}
}
async function initSingle(){PLANS=[];await fillPlanSelects()}
function vcard(c,p){return `<div class="vc"><div class="pl">${esc(p.name)}</div><div class="u">${esc(c.username)}</div>${c.password&&c.password!=c.username?`<div class="pw">🔑 ${esc(c.password)}</div>`:''}<div class="pr">${money(p.price)}${p.validity_days?' • '+p.validity_days+' يوم':''}</div></div>`}
$('s_rnd').onclick=()=>{$('s_user').value=rnd(8,false)};
$('s_go').onclick=async()=>{
  const p=PLANS.find(x=>x.id==$('s_plan').value);if(!p)return toast('اختر الباقة');
  const u=$('s_user').value.trim();if(!u)return toast('اكتب رقم الكرت أو اضغط 🎲');
  if(!/^[A-Za-z0-9._-]{3,32}$/.test(u))return toast('رقم الكرت: أحرف إنجليزية وأرقام فقط (3-32)');
  const body={plan_id:p.id,username:u,password:$('s_pass').value.trim()||u,batch:'S'+stamp().slice(0,6),pos:$('s_pos').value.trim()||null,
    price:p.price,note:$('s_note').value.trim().slice(0,100)||null,bind:$('s_bind').checked};
  $('s_go').disabled=true;
  try{await api('POST','radius_cards',body,'return=minimal');U.at=0;
    $('s_res').innerHTML=`<div class="sec"><span class="sp">تمت إضافة الكرت</span><button class="btn bg" id="s_share">⇪ مشاركة</button><button class="btn bt" onclick="window.print()">🖨 طباعة</button></div>
      <div id="parea"><div class="pgrid">${vcard({username:u,password:body.password},p)}</div></div>`;
    $('s_share').onclick=()=>shareText(cardText({username:u,password:body.password},p));
    $('s_user').value='';$('s_pass').value='';$('s_note').value='';toast('تمت إضافة الكرت');
  }catch(e){toast(/duplicate|23505/.test(e.message)?'هذا الرقم موجود مسبقاً':e.message)}
  $('s_go').disabled=false;
};

