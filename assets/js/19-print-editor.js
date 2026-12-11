// ══════════════ محرر الكروت والطباعة — منقول من التطبيق (CardDesign / CardRenderer / VoucherPdf) ══════════════
const EL={USER:'اسم المستخدم',PASS:'كلمة السر',NETWORK:'اسم الشبكة',TIME:'الوقت المسموح',VALID:'الصلاحية',DATA:'حجم الرصيد',PRICE:'السعر',NOTE1:'ملاحظات 1',NOTE2:'ملاحظات 2',SERIAL:'الرقم التسلسلي'};
const ELS=Object.keys(EL);
const P=(x,y,s)=>({x,y,s});
const EXTRA={NOTE1:P(.27,.72,.09),NOTE2:P(.73,.72,.09),SERIAL:P(.07,.12,.10),VALID:P(.25,.62,.10),DATA:P(.5,.93,.09)};
const wifiPos={NETWORK:P(.48,.21,.13),USER:P(.482,.535,.19),PASS:P(.137,.58,.13),VALID:P(.643,.878,.085),TIME:P(.50,.878,.085),DATA:P(.362,.878,.085),PRICE:P(.362,.878,.085),NOTE1:P(.742,.878,.075),NOTE2:P(.30,.07,.08),SERIAL:P(.05,.08,.08)};
const wifiColors=a=>({NETWORK:a,USER:'#000000',PASS:'#ffffff',VALID:'#000000',TIME:'#000000',DATA:'#000000',PRICE:'#000000',NOTE1:'#000000',NOTE2:a,SERIAL:a});
const wifiShown=['NETWORK','VALID','TIME','DATA','NOTE1'];
const tablePos={...EXTRA,NETWORK:P(.5,.15,.16),USER:P(.5,.47,.26),PASS:P(.5,.62,.11),TIME:P(.75,.85,.14),PRICE:P(.25,.85,.14)};
const centerPos={...EXTRA,NETWORK:P(.5,.16,.16),USER:P(.5,.45,.28),PASS:P(.5,.65,.12),TIME:P(.78,.85,.13),PRICE:P(.22,.85,.13)};
const TEMPLATES=[
  {id:'wifi_red',name:'WiFi أحمر',user:'#000000',text:'#000000',pos:wifiPos,img:true,colors:wifiColors('#8B0A0A'),cols:4,rows:22,shown:wifiShown},
  {id:'wifi_purple',name:'WiFi بنفسجي',user:'#000000',text:'#000000',pos:wifiPos,img:true,colors:wifiColors('#6B0F85'),cols:4,rows:22,shown:wifiShown},
  {id:'wifi_teal',name:'WiFi فيروزي',user:'#000000',text:'#000000',pos:wifiPos,img:true,colors:wifiColors('#1E2A78'),cols:4,rows:22,shown:wifiShown},
  {id:'table',name:'جدول كلاسيكي',user:'#000000',text:'#000000',pos:tablePos},
  {id:'simple',name:'بسيط',user:'#000000',text:'#146E5F',pos:centerPos},
  {id:'gradient',name:'أزرق متدرج',user:'#ffffff',text:'#ffffff',pos:centerPos},
  {id:'gold',name:'ذهبي داكن',user:'#ffffff',text:'#E6B950',pos:centerPos},
  {id:'green',name:'أخضر',user:'#ffffff',text:'#ffffff',pos:centerPos}];
const TPL_IMAGE={id:'image',name:'صورة من الجهاز',user:'#ffffff',text:'#ffffff',pos:centerPos};
const tplById=id=>TEMPLATES.find(t=>t.id==id)||(id=='image'?TPL_IMAGE:TEMPLATES[0]);
const FONTS={cairo:'Cairo عريض',cairo_semi:'Cairo متوسط',cairo_reg:'Cairo خفيف',sans:'عادي',mono:'أرقام ثابتة',serif:'كلاسيكي'};
const fontCss=(f,px)=>({cairo:`800 ${px}px Cairo`,cairo_semi:`600 ${px}px Cairo`,cairo_reg:`400 ${px}px Cairo`,sans:`bold ${px}px sans-serif`,mono:`bold ${px}px monospace`,serif:`bold ${px}px serif`})[f]||`800 ${px}px Cairo`;
const SWATCH=['#000000','#ffffff','#D32F2F','#1565C0','#2E7D32','#E6B84F','#7B1FA2','#8B0A0A','#6A1B9A','#1E2A78','#EF6C00','#616161','#00897B'];
const MARGIN=18,PW=595,PH=842;

function baseDesign(){return {template:'table',image:null,user:'#000000',text:'#000000',font:'cairo',showNetwork:true,showTime:true,showValid:false,showData:false,showPrice:true,withPassword:false,showNote1:false,showNote2:false,showSerial:false,cols:5,rows:20,pos:{...tablePos},colors:{},fonts:{}}}
function withTemplate(d,t){
  d={...d,template:t.id,user:t.user,text:t.text,pos:{...t.pos},colors:{...(t.colors||{})},cols:t.cols||d.cols,rows:t.rows||d.rows};
  if(t.shown){const s=t.shown;Object.assign(d,{showNetwork:s.includes('NETWORK'),showTime:s.includes('TIME'),showValid:s.includes('VALID'),showData:s.includes('DATA'),showPrice:s.includes('PRICE'),showNote1:s.includes('NOTE1')})}
  return d;
}
const defaultDesign=()=>withTemplate(baseDesign(),tplById('wifi_purple'));
const visible=(d,e)=>({USER:true,PASS:d.withPassword,NETWORK:d.showNetwork,TIME:d.showTime,VALID:d.showValid,DATA:d.showData,PRICE:d.showPrice,NOTE1:d.showNote1,NOTE2:d.showNote2,SERIAL:d.showSerial})[e];
const posOf=(d,e)=>d.pos[e]||EXTRA[e]||P(.5,.5,.1);
const colorOf=(d,e)=>d.colors[e]||((e=='USER'||e=='PASS')?d.user:d.text);
const fontOf=(d,e)=>d.fonts[e]||d.font;

let VD=store.get('rad_card_design')||defaultDesign();
let VS=Object.assign({profile:'',digits:'8',charset:'أرقام',pass:'بدون',count:'100',pos:'',prefix:'',network:'',valid:'',time:'',data:'',price:'',note1:'',note2:'',serial:'1',bind:false},store.get('rad_v_settings')||{});
let VSEL='USER';
const IMG={};
function bgImage(d){
  const src=d.template=='image'?d.image:TPL_IMG[d.template];if(!src)return null;
  if(IMG[src]&&IMG[src].complete)return IMG[src];
  if(!IMG[src]){const im=new Image();im.onload=()=>{drawPreview()};im.src=src;IMG[src]=im}
  return null;
}
const saveVD=()=>{try{store.set('rad_card_design',VD)}catch(e){toast('تعذر حفظ الصورة في المتصفح (كبيرة جداً)')}};
const saveVS=()=>store.set('rad_v_settings',VS);
const cellAspect=(c,r)=>((PW-MARGIN*2)/c)/((PH-MARGIN*2)/r);

/** رسم كرت واحد — نفس CardRenderer في التطبيق. */
function rr(c,x,y,w,h,r){c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()}
function drawCard(c,x,y,w,h,d,t,boxes){
  const sw=Math.max(.6,h*.022),rad=h*.08,id=tplById(d.template).img?'image':d.template;
  c.save();c.shadowColor='transparent';c.lineWidth=sw;
  if(id=='image'){const bg=bgImage(d);if(bg){c.save();c.beginPath();c.rect(x,y,w,h);c.clip();c.drawImage(bg,x,y,w,h);c.restore()}else{c.fillStyle='rgb(40,60,90)';c.fillRect(x,y,w,h)}c.strokeStyle='rgba(0,0,0,.47)';c.strokeRect(x,y,w,h)}
  else if(id=='simple'){c.fillStyle='#fff';rr(c,x,y,w,h,rad);c.fill();c.strokeStyle='rgb(29,201,161)';c.lineWidth=sw*1.6;rr(c,x+sw,y+sw,w-2*sw,h-2*sw,rad);c.stroke()}
  else if(id=='gradient'){const g=c.createLinearGradient(x,y,x+w,y+h);g.addColorStop(0,'rgb(27,111,201)');g.addColorStop(1,'rgb(29,201,161)');c.fillStyle=g;rr(c,x,y,w,h,rad);c.fill();c.strokeStyle='rgba(255,255,255,.35)';c.beginPath();c.moveTo(x+w*.08,y+h*.3);c.lineTo(x+w*.92,y+h*.3);c.stroke()}
  else if(id=='gold'){c.fillStyle='rgb(18,30,52)';rr(c,x,y,w,h,rad);c.fill();c.strokeStyle='rgb(230,185,80)';c.lineWidth=sw*1.4;rr(c,x+sw*1.5,y+sw*1.5,w-3*sw,h-3*sw,rad);c.stroke()}
  else if(id=='green'){const g=c.createLinearGradient(x,y,x,y+h);g.addColorStop(0,'rgb(28,150,90)');g.addColorStop(1,'rgb(14,90,60)');c.fillStyle=g;rr(c,x,y,w,h,rad);c.fill()}
  else{c.fillStyle='#fff';c.fillRect(x,y,w,h);c.strokeStyle='#000';const i=sw/2;c.strokeRect(x+i,y+i,w-sw,h-sw);const y1=y+h*.3,y2=y+h*.7;c.beginPath();c.moveTo(x+i,y1);c.lineTo(x+w-i,y1);c.moveTo(x+i,y2);c.lineTo(x+w-i,y2);c.moveTo(x+w/2,y2);c.lineTo(x+w/2,y+h-i);c.stroke()}
  c.restore();
  const shadow=d.template=='image';
  c.textAlign='center';c.textBaseline='alphabetic';
  for(const e of ELS){
    if(!visible(d,e))continue;const s=t[e];if(!s)continue;
    const p=posOf(d,e),cx=x+p.x*w,cy=y+p.y*h;let size=p.s*h;const f=fontOf(d,e);
    c.font=fontCss(f,size);while(c.measureText(s).width>w*.96&&size>4){size*=.92;c.font=fontCss(f,size)}
    if(shadow&&e!='USER'){c.shadowColor='rgba(0,0,0,.67)';c.shadowBlur=size*.24;c.shadowOffsetY=size*.04}else c.shadowColor='transparent';
    c.fillStyle=colorOf(d,e);const m=c.measureText(s),asc=m.actualBoundingBoxAscent||size*.7,des=m.actualBoundingBoxDescent||0;
    c.fillText(s,cx,cy+(asc-des)/2);
    if(boxes)boxes[e]={x:cx-m.width/2,y:cy-(asc+des)/2,w:m.width,h:asc+des};
  }
  c.shadowColor='transparent';
}

/** نصوص المعاينة — مثل CardEditor. */
function sampleTexts(){
  const n=Math.min(16,Math.max(3,+VS.digits||8));
  return {USER:VS.prefix+('12345678'.slice(0,n)).padEnd(n,'9'),PASS:'5821',NETWORK:VS.network||'اسم الشبكة',TIME:VS.time||'الوقت المسموح',
    VALID:VS.valid||'الصلاحية',DATA:VS.data||'حجم الرصيد',PRICE:VS.price||'السعر',NOTE1:VS.note1||'ملاحظات 1',NOTE2:VS.note2||'ملاحظات 2',SERIAL:VS.serial||'1'};
}
let BOX={};
function drawPreview(){
  const cv=$('v_cv');if(!cv||$('t-print').classList.contains('hide'))return;
  const W=cv.parentElement.clientWidth-28,asp=Math.min(4,Math.max(.6,cellAspect(VD.cols,VD.rows))),H=W/asp,dpr=window.devicePixelRatio||1;
  cv.width=W*dpr;cv.height=H*dpr;cv.style.height=H+'px';
  const c=cv.getContext('2d');c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,W,H);BOX={};
  drawCard(c,0,0,W,H,VD,sampleTexts(),BOX);
  const b=BOX[VSEL];
  if(b&&visible(VD,VSEL)){c.strokeStyle='#19C3A0';c.lineWidth=2;c.setLineDash([]);c.strokeRect(b.x-4,b.y-4,b.w+8,b.h+8);
    c.fillStyle='#19C3A0';[[b.x-4,b.y-4],[b.x+b.w+4,b.y-4],[b.x-4,b.y+b.h+4],[b.x+b.w+4,b.y+b.h+4],[b.x+b.w/2,b.y-4],[b.x+b.w/2,b.y+b.h+4]].forEach(([px,py])=>{c.beginPath();c.arc(px,py,5,0,7);c.fill()})}
}
function renderSel(){
  const e=VSEL,p=posOf(VD,e);const tk={NETWORK:'network',TIME:'time',VALID:'valid',DATA:'data',PRICE:'price',NOTE1:'note1',NOTE2:'note2'}[e];
  $('v_selbox').innerHTML=(tk?`<input id="v_seltxt" placeholder="${EL[e]}" value="${esc(VS[tk])}">`:'')+
    `<div class="rng"><span>الحجم</span><input type="range" id="v_size" min="0.08" max="0.6" step="0.005" value="${p.s}"><b>${EL[e]}</b></div>`;
  if(tk)$('v_seltxt').oninput=ev=>{VS[tk]=ev.target.value;saveVS();const inp=$('v_'+tk);if(inp)inp.value=VS[tk];drawPreview()};
  $('v_size').oninput=ev=>{VD.pos[e]={...posOf(VD,e),s:+ev.target.value};saveVD();drawPreview()};
}
// السحب والتحديد
(function(){
  let drag=null;
  const pt=ev=>{const r=$('v_cv').getBoundingClientRect();return {x:ev.clientX-r.left,y:ev.clientY-r.top,W:r.width,H:r.height}};
  $('v_cv').addEventListener('pointerdown',ev=>{const p=pt(ev);
    const hit=ELS.filter(e=>visible(VD,e)&&BOX[e]).find(e=>{const b=BOX[e];return p.x>=b.x-12&&p.x<=b.x+b.w+12&&p.y>=b.y-12&&p.y<=b.y+b.h+12});
    if(!hit)return;VSEL=hit;renderSel();syncColor();const q=posOf(VD,hit);drag={dx:p.x-q.x*p.W,dy:p.y-q.y*p.H};$('v_cv').setPointerCapture(ev.pointerId);drawPreview()});
  $('v_cv').addEventListener('pointermove',ev=>{if(!drag)return;const p=pt(ev);
    VD.pos[VSEL]={...posOf(VD,VSEL),x:Math.min(1,Math.max(0,(p.x-drag.dx)/p.W)),y:Math.min(1,Math.max(0,(p.y-drag.dy)/p.H))};drawPreview()});
  const up=()=>{if(drag){drag=null;saveVD()}};$('v_cv').addEventListener('pointerup',up);$('v_cv').addEventListener('pointercancel',up);
})();
window.addEventListener('resize',()=>drawPreview());

// ── الإعدادات
const VMAP={digits:'v_digits',charset:'v_charset',pass:'v_pass',count:'v_count',pos:'v_pos',prefix:'v_prefix',network:'v_network',valid:'v_valid',time:'v_time',data:'v_data',price:'v_price',note1:'v_note1',note2:'v_note2',serial:'v_serial'};
function planTexts(p){
  const dur=m=>m%1440==0?`${m/1440} يوم`:m%60==0?`${m/60} ساعة`:`${m} دقيقة`;
  return {time:p.uptime_minutes?dur(p.uptime_minutes):'',valid:p.validity_days?p.validity_days+' يوم':'',data:p.data_mb?(p.data_mb%1024==0?p.data_mb/1024+' GB':p.data_mb+' MB'):'',price:+p.price>0?String(+p.price):''};
}
function fillForm(){
  for(const [k,id] of Object.entries(VMAP))$(id).value=VS[k]??'';
  $('v_font').innerHTML=Object.entries(FONTS).map(([k,v])=>`<option value="${k}">${v}</option>`).join('');$('v_font').value=VD.font;
  $('v_cel').innerHTML=ELS.map(e=>`<option value="${e}">${EL[e]}</option>`).join('');
  $('v_elfont').innerHTML=Object.entries(FONTS).map(([k,v])=>`<option value="${k}">خط النص المحدد: ${v}</option>`).join('');
  $('v_rows').value=VD.rows;$('v_cols').value=VD.cols;
  syncColor();renderToggles();renderInfo();renderSel();
}
function syncColor(){
  $('v_cel').value=VSEL;const col=colorOf(VD,VSEL).toLowerCase();
  $('v_sw').innerHTML=SWATCH.map(s=>`<b style="background:${s}" class="${s.toLowerCase()==col?'on':''}" onclick="setColor('${s}')"></b>`).join('');
  $('v_elfont').value=fontOf(VD,VSEL);
}
function setColor(s){VD.colors[$('v_cel').value]=s;saveVD();syncColor();drawPreview()}
$('v_cel').onchange=()=>{VSEL=$('v_cel').value;syncColor();renderSel();drawPreview()};
$('v_elfont').onchange=()=>{VD.fonts[$('v_cel').value]=$('v_elfont').value;saveVD();drawPreview()};
$('v_font').onchange=()=>{VD.font=$('v_font').value;VD.fonts={};saveVD();syncColor();drawPreview()};
$('v_rows').oninput=()=>{const v=+$('v_rows').value;if(v>=1&&v<=30){VD.rows=v;saveVD();renderInfo();drawPreview()}};
$('v_cols').oninput=()=>{const v=+$('v_cols').value;if(v>=1&&v<=10){VD.cols=v;saveVD();renderInfo();drawPreview()}};
for(const [k,id] of Object.entries(VMAP))$(id).addEventListener('input',()=>{VS[k]=$(id).value;saveVS();renderInfo();drawPreview();renderSel()});
const TOG=[['withPassword','كلمة السر'],['showNetwork','اسم الشبكة'],['showTime','الوقت المسموح'],['showValid','الصلاحية'],['showData','حجم الرصيد'],['showPrice','السعر'],['showNote1','ملاحظات 1'],['showNote2','ملاحظات 2'],['showSerial','رقم تسلسلي']];
function renderToggles(){
  $('v_toggles').innerHTML=TOG.map(([k,l])=>`<div class="tg"><span>${l}</span><div class="sw ${VD[k]?'on':''}" onclick="VD.${k}=!VD.${k};saveVD();renderToggles();drawPreview()"></div></div>`).join('')+
    `<div class="tg sep"><span>ربط عند أول استخدام</span><div class="sw ${VS.bind?'on':''}" onclick="VS.bind=!VS.bind;saveVS();renderToggles()"></div></div>`;
}
function renderInfo(){const per=VD.cols*VD.rows,n=+VS.count||0;$('v_info').textContent=`يمكن للصفحة أن تتسع لـ ${per} بطاقة (${VD.cols} أعمدة × ${VD.rows} صف) • ${per?Math.ceil(n/per):0} صفحة`}
// ربط الباقة بقالب
const PLINK=()=>store.get('rad_plan_tpl')||{};
const SAVED=()=>store.get('rad_tpls')||[];
function onPlanChange(force){
  const p=PLANS.find(x=>x.name==VS.profile);if(!p)return;const t=planTexts(p);
  for(const k of ['time','valid','data','price'])if(force||!VS[k])VS[k]=t[k];
  const l=PLINK()[p.name];if(force&&l){const s=SAVED().find(x=>x.name==l);if(s){VD=JSON.parse(JSON.stringify(s.d));saveVD()}}
  saveVS();fillForm();drawPreview();
  $('v_ptpl_l').textContent=l?`قوالب الباقات • «${p.name}» ← ${l}`:'قوالب الباقات (ربط كل باقة بقالب)';
}
async function initPrint(){
  PLANS=[];await fillPlanSelects();
  const act=PLANS.filter(p=>p.active);
  $('v_plan').innerHTML=act.map(p=>`<option>${esc(p.name)}</option>`).join('')||'<option value="">أضف باقة أولاً</option>';
  if(!act.some(p=>p.name==VS.profile)){VS.profile=act[0]?.name||'';onPlanChange(true)}else onPlanChange(false);
  $('v_plan').value=VS.profile;
  try{await document.fonts.load('800 20px Cairo');await document.fonts.load('600 20px Cairo');await document.fonts.load('400 20px Cairo')}catch(e){}
  fillForm();drawPreview();
}
$('v_plan').onchange=()=>{VS.profile=$('v_plan').value;onPlanChange(true)};
$('v_addplan').onclick=()=>{planForm(null);const t=setInterval(()=>{if($('modal').classList.contains('hide')){clearInterval(t);initPrint()}},500)};
$('v_reset').onclick=()=>{const k={font:VD.font,withPassword:VD.withPassword,showSerial:VD.showSerial};VD={...defaultDesign(),...k};saveVD();fillForm();drawPreview()};
$('v_img').onchange=ev=>{const f=ev.target.files[0];if(!f)return;const r=new FileReader();r.onload=()=>{const im=new Image();im.onload=()=>{
  const w=Math.min(1200,im.width),h=im.height*w/im.width,cv=document.createElement('canvas');cv.width=w;cv.height=h;cv.getContext('2d').drawImage(im,0,0,w,h);
  VD={...VD,template:'image',image:cv.toDataURL('image/jpeg',.85),user:TPL_IMAGE.user,text:TPL_IMAGE.text};saveVD();fillForm();drawPreview()};im.src=r.result};r.readAsDataURL(f);ev.target.value=''};
function thumb(d){const cv=document.createElement('canvas'),w=300,h=w/Math.min(4,Math.max(.6,cellAspect(d.cols,d.rows)));cv.width=w;cv.height=h;
  drawCard(cv.getContext('2d'),0,0,w,h,d,sampleTexts());return cv}
$('v_tpls').onclick=()=>{
  const sv=SAVED();
  $('mbox').innerHTML=`<h3>نماذج جاهزة</h3><div class="tplgrid" id="tg1"></div>
    <div class="sec" style="font-size:15px">قوالبي المحفوظة</div><div class="tplgrid" id="tg2">${sv.length?'':'<div class="mut">لا توجد قوالب محفوظة</div>'}</div>
    <div class="row" style="flex-wrap:nowrap;gap:6px;margin-top:8px"><input id="tg_name" placeholder="اسم للتصميم الحالي"><button class="btn bt" id="tg_save">حفظ</button></div>
    <div class="row" style="justify-content:flex-end;margin-top:12px"><button class="btn bg" onclick="closeM()">إغلاق</button></div>`;
  TEMPLATES.forEach(t=>{const d=withTemplate(VD,t);const el=document.createElement('div');el.className='t';el.appendChild(thumb(d));el.append(t.name);
    el.onclick=()=>{VD=d;saveVD();closeM();fillForm();drawPreview()};$('tg1').appendChild(el);
    if(t.img){const im=bgImage(d);if(!im)setTimeout(()=>{el.replaceChild(thumb(d),el.firstChild)},300)}});
  sv.forEach(s=>{const el=document.createElement('div');el.className='t';el.appendChild(thumb(s.d));el.append(s.name+' ');
    const x=document.createElement('a');x.textContent='✕';x.style.cssText='color:var(--red);cursor:pointer;margin-right:6px';x.onclick=ev=>{ev.stopPropagation();store.set('rad_tpls',SAVED().filter(q=>q.name!=s.name));$('v_tpls').onclick()};el.appendChild(x);
    el.onclick=()=>{VD=JSON.parse(JSON.stringify(s.d));saveVD();closeM();fillForm();drawPreview()};$('tg2').appendChild(el)});
  $('tg_save').onclick=()=>{const n=$('tg_name').value.trim().slice(0,30);if(!n)return toast('اكتب اسماً');try{store.set('rad_tpls',[...SAVED().filter(q=>q.name!=n),{name:n,d:JSON.parse(JSON.stringify(VD))}]);toast('تم حفظ القالب');$('v_tpls').onclick()}catch(e){toast('المساحة لا تكفي')}};
  $('modal').classList.remove('hide');
};
$('v_ptpl').onclick=()=>{
  const sv=SAVED(),links=PLINK();
  $('mbox').innerHTML=`<h3>قوالب الباقات</h3><div class="help">عند اختيار الباقة في الطباعة يُطبَّق قالبها تلقائياً. احفظ تصميماً أولاً من «نماذج جاهزة».</div>
    ${PLANS.filter(p=>p.active).map(p=>`<div class="frow" style="display:grid;grid-template-columns:1fr 1fr;gap:8px;align-items:center;margin-top:8px"><b>${esc(p.name)}</b><select data-p="${esc(p.name)}" class="plsel"><option value="">— بدون —</option>${sv.map(s=>`<option ${links[p.name]==s.name?'selected':''}>${esc(s.name)}</option>`).join('')}</select></div>`).join('')}
    <div class="row" style="justify-content:flex-end;margin-top:14px"><button class="btn bg" onclick="closeM()">إلغاء</button><button class="btn bt" id="pl_save">حفظ</button></div>`;
  $('modal').classList.remove('hide');
  $('pl_save').onclick=()=>{const l={};document.querySelectorAll('.plsel').forEach(s=>{if(s.value)l[s.dataset.p]=s.value});store.set('rad_plan_tpl',l);closeM();onPlanChange(true)};
};

// ── التوليد والطباعة
const CHARS={'أرقام':'0123456789','حروف صغيرة':'abcdefghjkmnpqrstuvwxyz','أرقام وحروف':'abcdefghjkmnpqrstuvwxyz23456789'};
function rcode(chars,len){const first=/^[0-9]+$/.test(chars)?chars.replace('0',''):chars;const b=new Uint32Array(len);crypto.getRandomValues(b);
  let s=first[b[0]%first.length];for(let i=1;i<len;i++)s+=chars[b[i]%chars.length];return s}
$('v_go').onclick=()=>{
  const p=PLANS.find(x=>x.name==VS.profile);if(!p)return toast('اختر الباقة');
  const n=Math.min(10000,Math.max(1,+VS.count||0)),per=VD.cols*VD.rows;
  $('mbox').innerHTML=`<h3>حفظ وطباعة</h3><div style="font-size:15px;margin:6px 0 10px">هل أنت متأكد أنك تريد طباعة ${n} من البطاقات؟</div>
    <div class="ckv"><div><span>باقة الراديوس</span><b>${esc(p.name)}</b></div><div><span>نقطة البيع</span><b>${esc(VS.pos||'لا يوجد')}</b></div>
    <div><span>السعر</span><b>${esc(VS.price||'—')}</b></div><div><span>الصفحات</span><b>${per?Math.ceil(n/per):0}</b></div></div>
    <div class="row" style="justify-content:flex-end"><button class="btn bg" onclick="closeM()">إلغاء</button><button class="btn bt" id="vg_ok">🖨 حفظ وطباعة</button></div>`;
  $('modal').classList.remove('hide');$('vg_ok').onclick=()=>{closeM();generate(p,n)};
};
async function generate(p,n){
  const len=Math.min(16,Math.max(3,+VS.digits||8)),pre=VS.prefix.trim();
  if(!/^[A-Za-z0-9._-]*$/.test(pre)||pre.length+len>32)return toast('بادئة الكرت: أحرف إنجليزية وأرقام فقط، والطول الكلي حتى 32');
  const chars=CHARS[VS.charset]||CHARS['أرقام'],pd=+VS.pass||null,tag='R'+stamp();
  $('v_go').disabled=true;const saved=[],tried=new Set();let rounds=0;
  try{
    while(saved.length<n&&rounds++<20){
      const need=n-saved.length,gen=[];let g=0;
      while(gen.length<need&&g++<need*50){const u=pre+rcode(chars,len);if(tried.has(u))continue;tried.add(u);gen.push({u,p:pd?rcode('0123456789',pd):u})}
      for(const ch of chunks(gen,250)){
        const r=await api('POST','radius_cards?on_conflict=owner,username&select=username,password',
          ch.map(c=>({plan_id:p.id,username:c.u,password:c.p,batch:tag,pos:VS.pos.trim()||null,price:p.price,bind:!!VS.bind})),'resolution=ignore-duplicates,return=representation');
        saved.push(...r);$('v_prog').textContent=`جاري حفظ الكروت في قاعدة الراديوس ${saved.length} / ${n}`;
      }
    }
    if(saved.length<n)toast(`تعذر توليد العدد كاملاً (${saved.length} من ${n}) — زد طول الكرت`);
    U.at=0;
    // عند «بدون» تُطبع الكروت بدون كلمة سر
    const list=saved.map(c=>({u:c.username,p:(!pd&&VS.pass!='نفس الاسم')?'':c.password}));
    await buildPages(list,tag);
    toast(`تم حفظ ${saved.length} كرت في قاعدة الراديوس (الدفعة ${tag})`);
  }catch(e){toast(e.message)}
  $('v_go').disabled=false;
}
/** صفحات A4 بنفس تخطيط VoucherPdf: الهامش 18، من اليمين لليسار. */
async function buildPages(list,tag){
  try{await document.fonts.load('800 20px Cairo')}catch(e){}
  if(bgImage(VD)===null&&(VD.template=='image'||tplById(VD.template).img))await new Promise(r=>setTimeout(r,400));
  const cols=VD.cols,rows=VD.rows,per=cols*rows,cw=(PW-MARGIN*2)/cols,ch=(PH-MARGIN*2)/rows,gap=1.2,S=3;
  let serial=+VS.serial||1;const pages=chunks(list,per),imgs=[];
  for(let pi=0;pi<pages.length;pi++){
    $('v_prog').textContent=`جاري تجهيز الصفحات ${pi+1} / ${pages.length}`;await new Promise(r=>setTimeout(r,0));
    const cv=document.createElement('canvas');cv.width=PW*S;cv.height=PH*S;const c=cv.getContext('2d');c.scale(S,S);c.fillStyle='#fff';c.fillRect(0,0,PW,PH);
    pages[pi].forEach((v,i)=>{const col=cols-1-(i%cols),row=Math.floor(i/cols),x=MARGIN+col*cw,y=MARGIN+row*ch;
      drawCard(c,x+gap,y+gap,cw-2*gap,ch-2*gap,VD,{USER:v.u,PASS:v.p,NETWORK:VS.network,TIME:VS.time,VALID:VS.valid,DATA:VS.data,PRICE:VS.price,NOTE1:VS.note1,NOTE2:VS.note2,SERIAL:String(serial++)})});
    imgs.push(cv.toDataURL('image/jpeg',.9));
  }
  $('v_prog').textContent='';
  $('g_res').innerHTML=`<div class="sec"><span class="sp">الدفعة <span class="ltr">${esc(tag)}</span> — ${list.length} كرت • ${imgs.length} صفحة</span><button class="btn bt" onclick="window.print()">🖨 طباعة / حفظ PDF</button></div>
    <div id="parea"><div class="pages">${imgs.map(s=>`<img src="${s}">`).join('')}</div></div>`;
  $('g_res').scrollIntoView({behavior:'smooth'});setTimeout(()=>window.print(),600);
}
// الملفات: إعادة طباعة دفعة سابقة بالتصميم الحالي
$('v_prev').onclick=async()=>{
  let b;try{b=await api('GET','radius_batches?select=*&order=created_at.desc&limit=60')}catch(e){return toast(e.message)}
  $('mbox').innerHTML=`<h3>الدفعات السابقة</h3><div class="help">إعادة طباعة دفعة بالتصميم الحالي.</div>
    ${b.map(x=>`<div class="mi"><div class="a"><b>${esc(x.batch)}</b><span>${esc(x.plan_name||'')} • ${x.total} كرت${x.pos?' • '+esc(x.pos):''}</span></div><div class="r" style="display:flex;gap:6px"><button class="btn bg" style="padding:5px 10px" onclick="reprint('${esc(x.batch)}')">🖨 طباعة</button><button class="btn bt" style="padding:5px 10px" onclick="exportBatch('${esc(x.batch)}')">📄 TXT</button></div></div>`).join('')||'<div class="empty">لا توجد دفعات</div>'}
    <div class="row" style="justify-content:flex-end;margin-top:12px"><button class="btn bg" onclick="closeM()">إغلاق</button></div>`;
  $('modal').classList.remove('hide');
};
async function reprint(batch){
  closeM();$('v_prog').textContent='جاري تحميل الكروت...';
  try{const r=await api('GET',`radius_cards?select=username,password&batch=eq.${encodeURIComponent(batch)}&order=id.asc&limit=10000`);
    const pd=+VS.pass||null;await buildPages(r.map(c=>({u:c.username,p:(!pd&&VS.pass!='نفس الاسم')?'':c.password})),batch)}
  catch(e){toast(e.message);$('v_prog').textContent=''}
}

function closeM(){$('modal').classList.add('hide')}
$('modal').onclick=e=>{if(e.target.id=='modal')closeM()};

