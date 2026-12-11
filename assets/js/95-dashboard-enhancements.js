
/* MikroShamel RADIUS v4.57 — لوحة مدير الشبكة الجديدة (نفس التصميم المرجعي). تستخدم نفس دوال الصفحة: rpc / api / show / OV */
(function () {
  var home = document.getElementById('t-home'); if (!home || typeof rpc !== 'function') return;
  // Preserve original nodes and IDs for existing renderers, but mount the dashboard once.
  const legacy=document.createElement('div');legacy.className='hide';legacy.id='nd-legacy';
  while(home.firstChild)legacy.appendChild(home.firstChild);
  const header=document.createElement('div');header.className='nd-heading';
  const title=document.createElement('h2');title.textContent='لوحة مدير الشبكة';header.appendChild(title);
  const upd=legacy.querySelector('#upd');if(upd)header.appendChild(upd);
  const status=legacy.querySelector('#sys');
  const notice=document.createElement('div');notice.id='nd-notice';notice.setAttribute('role','status');
  const panel=document.createElement('div');panel.id='nd';
  home.append(header);if(status)home.append(status);home.append(notice,panel,legacy);
  function noticeState(text,retry=false){
    notice.replaceChildren();
    if(!text){notice.hidden=true;return;}
    notice.hidden=false;const msg=document.createElement('span');msg.textContent=text;notice.append(msg);
    if(retry){const b=document.createElement('button');b.type='button';b.className='btn bg';b.textContent='إعادة المحاولة';b.onclick=()=>load('home');notice.append(b);}
  }
  noticeState('جاري تحميل لوحة المعلومات…');
  var E = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var N = function (n) { return n == null || isNaN(n) ? '—' : Number(n).toLocaleString('en-US'); };
  var GB = function (b) { b = +b || 0; var u = ['B', 'KB', 'MB', 'GB', 'TB'], i = 0; while (b >= 1024 && i < 4) { b /= 1024; i++; } return b.toFixed(i > 1 ? 2 : 0) + ' ' + u[i]; };
  var DUR = function (s) { s = +s || 0; var h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return [h, m, x].map(function (v) { return String(v).padStart(2, '0'); }).join(':'); };
  var HM = function (t) { var d = new Date(t); return isNaN(d) ? '—' : d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }); };
  var svgIcon = function (p) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' + p + '</svg>'; };
  var IC = {
    router: svgIcon('<rect x="2" y="13" width="20" height="7" rx="2"/><path d="M6 16.5h.01M10 16.5h.01M8 9a6 6 0 018 0M5 6a10 10 0 0114 0"/>'),
    layers: svgIcon('<path d="M12 2l10 5-10 5L2 7z"/><path d="M2 17l10 5 10-5M2 12l10 5 10-5"/>'),
    coins: svgIcon('<ellipse cx="12" cy="6" rx="8" ry="3"/><path d="M4 6v6c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6"/>'),
    card: svgIcon('<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20M6 15h4"/>'),
    bars: svgIcon('<path d="M6 20V10M12 20V4M18 20v-7"/>'),
    users: svgIcon('<path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.9M16 3.1a4 4 0 010 7.8"/>'),
    wifi: svgIcon('<path d="M5 12.5a10 10 0 0114 0M8.5 16a5 5 0 017 0M2 9a15 15 0 0120 0M12 20h.01"/>'),
    cart: svgIcon('<circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.7 13.4a2 2 0 002 1.6h9.7a2 2 0 002-1.6L23 6H6"/>'),
    print: svgIcon('<path d="M6 9V2h12v7M6 18H4a2 2 0 01-2-2v-5a2 2 0 012-2h16a2 2 0 012 2v5a2 2 0 01-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>'),
    log: svgIcon('<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>'),
    crown: svgIcon('<path d="M2 18h20l-2-11-5 5-3-7-3 7-5-5z"/>'),
    db: svgIcon('<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>'),
    cloud: svgIcon('<path d="M7 18a5 5 0 01-.7-9.95A6 6 0 0118 9a4 4 0 01-1 9z"/>'),
    clock: svgIcon('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
    pulse: svgIcon('<path d="M3 12h4l3-8 4 16 3-8h4"/>'),
    plus: svgIcon('<path d="M12 5v14M5 12h14"/>'), check: svgIcon('<path d="M20 6L9 17l-5-5"/>'), x: svgIcon('<path d="M18 6L6 18M6 6l12 12"/>')
  };


  function area(rows) {
    if (!rows.length) return '<div style="padding:30px;text-align:center;color:#6d82a8">لا توجد بيانات</div>';
    var W = 620, H = 210, P = 46, mx = Math.max.apply(null, rows.map(function (r) { return Math.max(+r.d || 0, +r.u || 0); })) || 1;
    var x = function (i) { return P + i * (W - P - 6) / Math.max(1, rows.length - 1); }, y = function (v) { return H - 22 - (v / mx) * (H - 36); };
    var line = function (k) { return rows.map(function (r, i) { return (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(+r[k] || 0).toFixed(1); }).join(' '); };
    var fill = function (k) { return line(k) + ' L' + x(rows.length - 1) + ' ' + (H - 22) + ' L' + P + ' ' + (H - 22) + ' Z'; };
    var grid = [0, .25, .5, .75, 1].map(function (f) { var yy = y(mx * f); return '<line x1="' + P + '" x2="' + W + '" y1="' + yy + '" y2="' + yy + '" stroke="#1d3763" stroke-dasharray="3 4"/><text x="' + (P - 4) + '" y="' + (yy + 4) + '" fill="#6d82a8" font-size="12" text-anchor="end">' + GB(mx * f).replace(' ', '') + '</text>'; }).join('');
    var lab = rows.map(function (r, i) { return i % 3 ? '' : '<text x="' + x(i) + '" y="' + (H - 6) + '" fill="#6d82a8" font-size="12" text-anchor="middle">' + E(String(r.h || '').slice(11, 16) || HM(r.h)) + '</text>'; }).join('');
    var dots = function (k, c) { return rows.map(function (r, i) { return '<circle cx="' + x(i) + '" cy="' + y(+r[k] || 0) + '" r="3" fill="' + c + '"/>'; }).join(''); };
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" style="width:100%;height:auto;direction:ltr"><defs><linearGradient id="gd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#22e08a" stop-opacity=".55"/><stop offset="1" stop-color="#22e08a" stop-opacity=".03"/></linearGradient><linearGradient id="gu" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3b9cff" stop-opacity=".45"/><stop offset="1" stop-color="#3b9cff" stop-opacity=".03"/></linearGradient></defs>' +
      grid + '<path d="' + fill('d') + '" fill="url(#gd)"/><path d="' + line('d') + '" fill="none" stroke="#22e08a" stroke-width="2.5"/><path d="' + fill('u') + '" fill="url(#gu)"/><path d="' + line('u') + '" fill="none" stroke="#3b9cff" stroke-width="2.5"/>' + dots('d', '#22e08a') + dots('u', '#3b9cff') + lab + '</svg>';
  }
  var gauge = function (pc, lbl, col) { pc = pc == null ? null : Math.max(0, Math.min(100, +pc)); return '<div class="g" style="background:conic-gradient(' + col + ' ' + ((pc || 0) * 3.6) + 'deg,#1a2c4f 0)"><div><small>' + lbl + '</small><b>' + (pc == null ? '—' : Math.round(pc) + '%') + '</b></div></div>'; };
  var stat = function (ok, txt) { return '<span class="' + (ok ? 'nok' : 'nbad') + '">' + E(txt) + '<i>' + (ok ? IC.check : IC.x) + '</i></span>'; };
  var go = function (t) { return 'onclick="show(\'' + t + '\')"'; };
  function sampleRadiusTraffic(rows,previous,now){
  const next=new Map();let down=0,up=0,covered=0,latest=0;
  for(const x of rows){
    const id=String(x.id),at=Date.parse(x.updated),rx=Number(x.bytes_out),tx=Number(x.bytes_in);
    if(x.id==null||next.has(id)||!Number.isFinite(at)||at>now+30000||now-at>180000||x.bytes_out==null||x.bytes_in==null||!Number.isFinite(rx)||!Number.isFinite(tx)||rx<0||tx<0)continue;
    const old=previous.get(id);let rate=null;
    if(old&&at===old.at&&rx===old.rx&&tx===old.tx)rate=old.rate;
    else if(old&&at>old.at&&at-old.at<=600000&&rx>=old.rx&&tx>=old.tx)rate={down:(rx-old.rx)*8000/(at-old.at),up:(tx-old.tx)*8000/(at-old.at)};
    next.set(id,{at,rx,tx,rate});
    if(rate&&Number.isFinite(rate.down)&&Number.isFinite(rate.up)){down+=rate.down;up+=rate.up;covered++;latest=Math.max(latest,at);}
  }
  return {next,down,up,covered,latest};
}
  var netName = null, pending=null, generation=0, trafficPrevious=new Map();
  window.resetDashboardView=function(){
    generation++;pending=null;netName=null;trafficPrevious.clear();panel.replaceChildren();
    if(status)status.replaceChildren();if(upd)upd.textContent='';
    const pill=document.getElementById('ndpill');if(pill)pill.remove();
    noticeState('جاري تحميل لوحة المعلومات…');
  };
  window.loadDash=function(){
    if(pending)return pending;
    if(!OV)return Promise.resolve();
    const g=generation;
    if(!panel.childElementCount)noticeState('جاري تحميل لوحة المعلومات…');
    const task=renderDashboard(g).catch(function(){
      if(g===generation)noticeState(panel.childElementCount?'تعذر تحديث البيانات؛ تُعرض آخر نتيجة ناجحة.':'تعذر تحميل لوحة المعلومات.',true);
    }).finally(function(){if(g===generation&&pending===task)pending=null;});
    pending=task;return task;
  };
  async function renderDashboard(g) {
    var o=OV;
    var t0 = new Date(); t0.setHours(0, 0, 0, 0);
    var R = await Promise.all([rpc('radius_admin_dash'), rpc('radius_admin_sales', { p_from: t0.toISOString(), p_to: new Date().toISOString() }),
      rpc('radius_admin_sessions', { p_q: null, p_stale: false }),
      netName ? Promise.resolve(null) : api('GET', 'radius_access?select=network,display_name&limit=1').catch(function () { return null; })]);
    if(g!==generation||!S)return;
    if(!R[0]||!Array.isArray(R[1])||!Array.isArray(R[2]))throw new Error('invalid dashboard data');
    o=OV||o; // Use the newest overview if it arrived during the dashboard requests.
    var d = R[0], sales = R[1], ses = R[2];
    if (R[3] && R[3][0]) netName = R[3][0].display_name || R[3][0].network;
    var on = o.nas.reduce(function (a, n) { return a + (+n.online || 0); }, 0), c = o.cards || {}, sv = o.server || {}, inf = sv.info || {}, alive = sv.age != null && sv.age < 180;
    var rev = sales.reduce(function (a, x) { return a + (+x.revenue || 0); }, 0), sold = sales.reduce(function (a, x) { return a + (+x.cards || 0); }, 0);
    var days = d.days || [], act = days.length ? days[days.length - 1].users : null;
    var nasOn = o.nas.filter(function (n) { return n.online > 0 || (n.last_auth && Date.now() - new Date(n.last_auth) < 36e5); }).length;
    // شارة الاتصال في الرأس
    var hr = document.querySelector('header .hrow'); var pill = document.getElementById('ndpill');
    if (hr && !pill) { pill = document.createElement('span'); pill.id = 'ndpill'; var t = hr.querySelector('.t'); t && t.after(pill); }
    if (pill) { var okAll = alive && inf.radius === 'active'; pill.className = okAll ? '' : 'bad'; pill.innerHTML = (okAll ? 'متصل' : 'تحقق من الاتصال') + (netName ? ' — ' + E(netName) : '') + ' ' + IC.wifi.replace('<svg', '<svg style="width:18px;height:18px"'); }
    var ops = (d.cards || []).map(function (x) { return { at: x.created_at, t: 'إنشاء كرت ' + x.username + (x.plan ? ' — ' + x.plan : ''), c: '#12a463', i: IC.plus }; })
      .concat((d.sales || []).map(function (x) { return { at: x.first_login, t: 'بيع كرت ' + x.username + ' — ' + N(x.price), c: '#d9860b', i: IC.cart }; }))
      .concat((d.log || []).filter(function (x) { return !x.ok; }).slice(0, 4).map(function (x) { return { at: x.at, t: 'رفض دخول ' + x.username + (x.reason ? ' — ' + x.reason : ''), c: '#c21d3a', i: IC.x }; }))
      .sort(function (a, b) { return new Date(b.at) - new Date(a.at); }).slice(0, 7);
    const traffic=sampleRadiusTraffic(ses,trafficPrevious,Date.now());
    trafficPrevious=traffic.next;
    const mbps=v=>traffic.covered?(v/1e6).toFixed(1):'—';
    const speedCard='<div class="rad-traffic-card" role="group" aria-label="سرعة حركة مشتركي الراديوس التقديرية"><div class="rad-traffic-heading">'+IC.wifi+'<span>سرعة حركة المشتركين</span></div><div class="rad-traffic-rates"><div><small>↓ تنزيل</small><b dir="ltr">'+mbps(traffic.down)+' <em>Mbps</em></b></div><div><small>↑ رفع</small><b dir="ltr">'+mbps(traffic.up)+' <em>Mbps</em></b></div></div><small class="rad-traffic-note">'+(traffic.covered?'تقدير Accounting • '+N(traffic.covered)+' جلسة مقاسة من '+N(Math.max(on,ses.length))+' • آخر عينة '+E(HM(traffic.latest)):'بانتظار عينتين من Accounting')+'</small><small class="rad-traffic-note">ليست قراءة منفذ WAN المباشرة</small></div>';
    ses = ses.slice().sort(function (a, b) { return (+b.bytes_out || 0) - (+a.bytes_out || 0); }).slice(0, 10);
    panel.innerHTML = speedCard +
      '<div class="nt">' +
      '<a class="tl g-blue" ' + go('nets') + '><div class="i">' + IC.router + '</div><div><span>أجهزة NAS</span><b>' + N(o.nas.length) + '</b><small>' + N(nasOn) + ' نشط</small></div></a>' +
      '<a class="tl g-teal" ' + go('plans') + '><div class="i">' + IC.layers + '</div><div><span>الباقات</span><b>' + N(o.plans) + '</b></div></a>' +
      '<a class="tl g-gold" ' + go('sales') + '><div class="i">' + IC.coins + '</div><div><span>المبيعات اليوم</span><b>' + N(rev) + '</b><small>' + N(sold) + ' كرت</small></div></a>' +
      '<a class="tl g-green" ' + go('cards') + '><div class="i">' + IC.card + '</div><div><span>إجمالي الكروت</span><b>' + N(c.total) + '</b><small>جديدة ' + N(c.new) + '</small></div></a>' +
      '<a class="tl g-navy" ' + go('ses') + '><div class="i">' + IC.bars + '</div><div><span>الجلسات الحالية</span><b>' + N(on) + '</b></div></a>' +
      '<a class="tl g-violet" ' + go('log') + '><div class="i">' + IC.users + '</div><div><span>المشتركون النشطون</span><b>' + N(act) + '</b><small>اليوم</small></div></a></div>' +
      '<div class="row3"><div class="pn"><h4>' + IC.wifi + 'حركة المشتركين (آخر 24 ساعة)</h4>' + area((d.hours || []).slice(-24)) + '<div class="leg"><span><i style="background:#22e08a"></i>التحميل</span><span><i style="background:#3b9cff"></i>الرفع</span><span>بالساعة</span></div></div>' +
      '<div class="pn"><h4>' + IC.db + 'حالة الخادم والخدمات</h4>' +
      '<div class="svc">' + IC.db + '<b>FreeRADIUS</b>' + stat(alive && inf.radius === 'active', alive && inf.radius === 'active' ? 'متصل' : (alive ? 'متوقف' : 'لا يرسل')) + '</div>' +
      '<div class="svc">' + IC.cloud + '<b>Supabase</b>' + stat(true, 'متصل') + '</div>' +
      '<div class="svc">' + IC.router + '<b>الراوترات (NAS)</b>' + stat(nasOn > 0, N(nasOn) + ' / ' + N(o.nas.length) + ' متصل') + '</div>' +
      '<div class="svc">' + IC.db + '<b>قاعدة البيانات</b>' + stat(inf.db_ms == null || inf.db_ms < 1500, 'سليمة') + '</div></div>' +
      '<div class="pn"><h4>' + IC.clock + 'أداء الخادم (VPS)</h4><div class="gs">' + gauge(inf.load != null ? +inf.load * 50 : null, 'الحمل', '#22e08a') + gauge(inf.mem_pct, 'RAM', '#22e08a') + gauge(inf.disk_pct, 'Disk', '#22e08a') + '</div>' +
      '<div class="rt">' + IC.pulse + 'زمن الاستجابة <b>' + (inf.db_ms != null ? N(inf.db_ms) + ' ms' : '—') + '</b></div></div></div>' +
      '<div class="qa">' +
      '<a class="g-violet" ' + go('plans') + '>' + IC.layers + '<b>الباقات</b><small>إدارة الباقات والأسعار</small></a>' +
      '<a class="g-green" ' + go('cards') + '>' + IC.card + '<b>الكروت</b><small>إنشاء وإدارة الكروت</small></a>' +
      '<a class="g-navy" ' + go('single') + '>' + IC.users + '<b>كرت واحد</b><small>إضافة مشترك</small></a>' +
      '<a class="g-pink" ' + go('ses') + '>' + IC.wifi + '<b>الجلسات النشطة</b><small>عرض وفصل الجلسات</small></a>' +
      '<a class="g-gold" ' + go('sales') + '>' + IC.cart + '<b>المبيعات</b><small>نقاط البيع والإيراد</small></a>' +
      '<a class="g-cyan" ' + go('print') + '>' + IC.print + '<b>طباعة الكروت</b><small>القوالب والتصميم</small></a>' +
      '<a class="g-teal" ' + go('sub') + '>' + IC.crown + '<b>الاشتراك</b><small>الباقة والتجديد</small></a></div>' +
      '<div class="row2"><div class="pn"><h4>' + IC.clock + 'آخر العمليات<a ' + go('log') + '>السجل ‹</a></h4>' + (ops.map(function (x) { return '<div class="op"><div class="oi" style="background:' + x.c + '">' + x.i + '</div><span>' + E(x.t) + '</span><small>' + HM(x.at) + '</small></div>'; }).join('') || '<div style="color:#6d82a8;padding:16px;text-align:center">لا توجد عمليات</div>') + '</div>' +
      '<div class="pn"><h4>' + IC.wifi + 'الجلسات النشطة (أعلى 10)<a ' + go('ses') + '>عرض الكل ‹</a></h4><div class="tw"><table><thead><tr><th>#</th><th>اسم المستخدم</th><th>IP</th><th>الباقة</th><th>المدة</th><th>التحميل</th><th>الرفع</th><th>الحالة</th></tr></thead><tbody>' +
      (ses.map(function (x, i) { var sec = x.seconds || (x.started ? Math.round((Date.now() - new Date(x.started)) / 1000) : 0); return '<tr><td>' + (i + 1) + '</td><td style="direction:ltr;text-align:right"><b>' + E(x.username) + '</b></td><td style="direction:ltr;text-align:right">' + E(x.ip || '') + '</td><td><span class="pl">' + E(x.plan || '—') + '</span></td><td style="direction:ltr;text-align:right">' + DUR(sec) + '</td><td style="direction:ltr;text-align:right">' + GB(x.bytes_out) + '</td><td style="direction:ltr;text-align:right">' + GB(x.bytes_in) + '</td><td><span class="on">' + (x.stale ? 'معلّق' : 'متصل') + '</span></td></tr>'; }).join('') || '<tr><td colspan="8" style="text-align:center;color:#6d82a8;padding:20px">لا يوجد متصلون</td></tr>') +
      '</tbody></table></div></div></div>';
    noticeState('');
  }
})();
/* استخراج كروت دفعة إلى TXT (مرتبة حسب ترتيب الإنشاء) */
window.exportBatch = async function (batch) {
  var mb = document.getElementById('mbox'), md = document.getElementById('modal');
  var esc2 = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  mb.innerHTML = '<h3>استخراج الكروت</h3><div class="help">جاري تحميل الكروت…</div>'; md.classList.remove('hide');
  var r; try { r = await api('GET', 'radius_cards?select=username,password&batch=eq.' + encodeURIComponent(batch) + '&order=id.asc&limit=10000'); } catch (e) { mb.innerHTML = '<h3>خطأ</h3><div class="help">' + esc2(e.message) + '</div><div class="row" style="justify-content:flex-end;margin-top:12px"><button class="btn bg" onclick="closeM()">إغلاق</button></div>'; return; }
  r = r || []; var hasPw = r.some(function (c) { return c.password && c.password !== c.username; }), withPw = false;
  var txt = function () { return r.map(function (c) { return withPw && c.password && c.password !== c.username ? c.username + '\t' + c.password : c.username; }).join('\n'); };
  var draw = function () {
    mb.innerHTML = '<h3>كروت الدفعة <span dir="ltr">' + esc2(batch) + '</span></h3><div class="help">' + r.length + ' كرت — مرتبة حسب ترتيب الإنشاء</div>' +
      (hasPw ? '<label style="display:flex;align-items:center;gap:8px;margin:8px 0"><input type="checkbox" id="xpw" style="width:auto" ' + (withPw ? 'checked' : '') + '> إظهار كلمة السر بجانب الكرت</label>' : '') +
      '<pre id="xtxt" dir="ltr" style="background:#fff;color:#0f1b2d;border-radius:16px;padding:14px 22px;max-height:55vh;overflow:auto;font-size:22px;line-height:1.55;letter-spacing:1px;font-family:ui-monospace,Menlo,Consolas,monospace;text-align:left;white-space:pre;margin:8px 0">' + esc2(txt()) + '</pre>' +
      '<div class="row" style="justify-content:flex-end;gap:8px;margin-top:12px;flex-wrap:wrap"><button class="btn bt" id="xcp">📋 نسخ</button><button class="btn bg" id="xdl">⬇ تنزيل TXT</button><button class="btn bg" onclick="closeM()">إغلاق</button></div>';
    var pw = document.getElementById('xpw'); if (pw) pw.onchange = function () { withPw = pw.checked; draw(); };
    document.getElementById('xcp').onclick = function () {
      var t = txt(), done = function () { typeof toast === 'function' && toast('تم نسخ ' + r.length + ' كرت'); };
      if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(t).then(done, fb); else fb();
      function fb() { var a = document.createElement('textarea'); a.value = t; document.body.appendChild(a); a.select(); try { document.execCommand('copy'); done(); } catch (e) { } a.remove(); }
    };
    document.getElementById('xdl').onclick = function () { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt() + '\n'], { type: 'text/plain;charset=utf-8' })); a.download = 'cards-' + String(batch).replace(/[^\w.-]+/g, '_') + '.txt'; a.click(); };
  };
  draw();
};
