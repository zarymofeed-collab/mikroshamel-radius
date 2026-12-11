// ── المبيعات
$('sper').onchange=()=>{const c=$('sper').value=='c';$('sf').classList.toggle('hide',!c);$('st').classList.toggle('hide',!c);if(!c)loadSales()};
$('salgo').onclick=()=>loadSales();
async function loadSales(){
  const p=$('sper').value,now=new Date();let f,t=new Date(now.getTime()+60e3);
  const d0=new Date(now.getFullYear(),now.getMonth(),now.getDate());
  if(p=='0')f=d0;else if(p=='m')f=new Date(now.getFullYear(),now.getMonth(),1);
  else if(p=='c'){if(!$('sf').value||!$('st').value)return toast('اختر التاريخين');f=new Date($('sf').value+'T00:00');t=new Date($('st').value+'T23:59:59')}
  else f=new Date(d0.getTime()-(+p-1)*86400e3);
  $('salbody').innerHTML='<tr><td colspan="4" class="empty"><span class="spin"></span></td></tr>';
  try{const r=await rpc('radius_admin_sales',{p_from:f.toISOString(),p_to:t.toISOString()});
    const nets={};r.forEach(x=>{nets[x.network]=nets[x.network]||{c:0,v:0};nets[x.network].c+=+x.cards;nets[x.network].v+=+x.revenue});
    const tc=r.reduce((a,x)=>a+ +x.cards,0),tv=r.reduce((a,x)=>a+ +x.revenue,0);
    $('saltot').innerHTML=`<div class="card stat"><div class="l">إجمالي الكروت المباعة</div><div class="v" style="color:var(--teal)">${tc}</div></div><div class="card stat"><div class="l">إجمالي المبيعات</div><div class="v" style="color:var(--green)">${money(tv)}</div></div>`+
      Object.entries(nets).map(([n,v])=>`<div class="card stat"><div class="l">${esc(n)}</div><div class="v">${money(v.v)}</div><div class="s">${v.c} كرت</div></div>`).join('');
    $('salbody').innerHTML=r.map(x=>`<tr><td>${esc(x.network)}</td><td>${esc(x.plan)}</td><td>${x.cards}</td><td><b>${money(x.revenue)}</b></td></tr>`).join('')||'<tr><td colspan="4" class="empty">لا توجد مبيعات في هذه الفترة</td></tr>';
  }catch(e){$('salbody').innerHTML=`<tr><td colspan="4" class="empty">${esc(e.message)}</td></tr>`}
}

