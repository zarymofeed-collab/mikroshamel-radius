// ── حل المشاكل
document.querySelectorAll('#cmdbtns button').forEach(b=>b.onclick=async()=>{
  const c=b.dataset.cmd;if(c!='check'&&!confirm(b.textContent.trim()+'؟'))return;
  try{await rpc('radius_admin_cmd',{p_cmd:c});toast('تم إرسال الأمر — يُنفَّذ خلال أقل من دقيقة');load('fix');setTimeout(()=>tab=='fix'&&load('fix'),35000)}catch(e){toast(e.message)}
});
async function loadStale(){const n=(OV?.nas||[]).reduce((a,x)=>a+x.stale,0);$('stalen').textContent=n+' جلسة معلّقة';$('closestale').disabled=!n}
$('closestale').onclick=async()=>{if(!confirm('إغلاق كل الجلسات المعلّقة؟\n(تصليح السجل فقط — لا يُفصل أحد)'))return;
  try{const n=await rpc('radius_admin_close_sessions',{p_ids:null});toast(`تم إغلاق ${n} جلسة`);load('fix')}catch(e){toast(e.message)}};

