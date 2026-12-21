/* Existing account-scoped RADIUS access requests; no router provisioning or automatic approval. */
(function(){
  'use strict';
  const accessStates={
    none:['لم يُرسل طلب','p-off'],pending:['بانتظار موافقة مدير النظام','p-warn'],
    approved:['تمت الموافقة','p-ok'],rejected:['مرفوض','p-bad'],
    expired:['انتهت صلاحية التفعيل','p-bad'],suspended:['موقوف','p-warn']
  };
  const subscriptionStates={active:'نشط',trialing:'تجريبي',expired:'منتهٍ',suspended:'موقوف',cancelled:'ملغى'};
  let sequence=0,working=null,lastStatus=null,pendingSubscription=false;
  const view=()=>$('activationView');
  const valid=(generation,seq)=>!!S&&generation===cloudGeneration&&tab==='activate'&&seq===sequence;
  function setStatus(message,error=false){
    const node=$('activationMessage');
    if(node){node.textContent=message;node.classList.toggle('ra-error',error);}
  }
  function isRequestable(access){
    return access?.admin===false&&['none','rejected','expired'].includes(access.status);
  }
  const entitled=sub=>['active','trialing'].includes(sub?.status);
  function canResume(access,sub,router){
    return access?.status==='approved'&&entitled(sub)&&router?.paused===true;
  }
  function draw(access,subscription,overview,generation,seq){
    if(!valid(generation,seq))return;
    lastStatus=access.status;
    const state=accessStates[access.status]||['غير معروف','p-off'];
    const code=access.code||'—',sub=subscription?.current;
    const subLabel=subscription===null?'تعذر التحقق':sub?subscriptionStates[sub.status]||'غير معروف':'لا يوجد اشتراك';
    const routers=Array.isArray(overview?.nas)?overview.nas:null;
    const requestable=isRequestable(access);
    const subscribed=entitled(sub);
    pendingSubscription=Array.isArray(subscription?.requests)&&subscription.requests.some(r=>r.status==='pending');
    const enabled=subscribed&&access.status==='approved';
    const plansSection=subscription!==null&&!subscribed&&!pendingSubscription
      ? '<section class="card ra-main" id="activationPlans"><h3>باقات الراديوس</h3><div id="activationPlanList" class="help" aria-live="polite">جارٍ تحميل الباقات…</div></section>'
      : '';
    view().innerHTML=`
      <section class="card ra-main ra-service">
        <h3>تفعيل الراديوس</h3>
        <div class="help">${enabled?'اشتراك الراديوس صالح وتفعيل الحساب معتمد. تظهر حالة كل راوتر في القائمة أدناه.':subscription===null?'تعذر التحقق من الاشتراك. حدّث الحالة للمحاولة مرة أخرى.':subscribed?'الاشتراك صالح. تفعيل الحساب يتوقف على موافقة مدير النظام.':pendingSubscription?'طلب الاشتراك قيد مراجعة مدير النظام.':'اختر باقة وأرسل طلب الاشتراك من هذه الصفحة.'}</div>
        <div class="ra-service-actions">${enabled
          ? '<span class="pill p-ok" role="status">✓ مفعّل للحساب</span>'
          : subscribed?'<span class="pill p-warn">التفعيل غير مكتمل</span>'
          : subscription===null?'<button type="button" class="btn bg" id="activationTryAgain">إعادة التحقق</button>'
          : pendingSubscription?'<span class="pill p-warn">طلب الاشتراك قيد المراجعة</span>':'<button type="button" class="btn bt" id="activationPickPlan">تفعيل الراديوس — عرض الباقات</button>'}</div>
      </section>
      ${plansSection}
      <div class="ra-summary">
        <div class="card"><span class="help">حالة طلب التفعيل</span><b><span class="pill ${state[1]}">${esc(state[0])}</span></b></div>
        <div class="card"><span class="help">رمز الحساب</span><b dir="ltr">${esc(code)}</b></div>
        <div class="card"><span class="help">صلاحية التفعيل</span><b>${access.expires_at?esc(fmtT(access.expires_at)):access.status==='approved'?'غير محددة':'—'}</b></div>
      </div>
      <div class="card ra-main">
        <h3>طلب تفعيل الخدمة</h3>
        <div><span class="help">اسم الشبكة: </span><b>${esc(access.network||'—')}</b></div>
        <div><span class="help">الاشتراك: </span><b>${esc(subLabel)}${sub?.plan_name?' — '+esc(sub.plan_name):''}</b></div>
        ${access.requested_at?'<div class="help">تاريخ الطلب: '+esc(fmtT(access.requested_at))+'</div>':''}
        ${access.reason?'<div class="help">ملاحظة مدير النظام: '+esc(access.reason)+'</div>':''}
        ${requestable?`<form id="activationRequestForm" class="ra-form">
          <label>اسم الشبكة<input id="activationNetwork" maxlength="120" required value="${esc(access.network||'')}" autocomplete="organization" placeholder="أدخل اسم شبكتك"></label>
          <label>ملاحظة للمدير (اختياري)<input id="activationNote" maxlength="300" placeholder="أضف ملاحظة"></label>
          <button type="submit" class="btn bt" id="activationSubmit">إرسال طلب التفعيل</button>
        </form>`:access.status==='pending'?'<div class="help">تم استلام طلبك. لا تُفعّل الخدمة إلا بعد موافقة مدير النظام.</div>':access.status==='approved'?'<div class="help">حسابك مصرح له باستخدام الراديوس. تأكد من إعداد الراوتر وأن اشتراكك صالح.</div>':'<div class="help">لا يمكن إرسال طلب جديد في هذه الحالة. تواصل مع مدير النظام.</div>'}
        <div id="activationMessage" class="help" role="status"></div>
        <div><button type="button" class="btn bg" id="activationSubscription">عرض الاشتراك والباقات</button></div>
      </div>
      <div class="card ra-main"><h3>ربط راوتر جديد بعد الموافقة</h3>
        <ol class="ra-steps"><li>اربط الراوتر بتطبيق ميكروتك الشامل وافتح «الراديوس ← السيرفرات».</li><li>إذا لم يكن للراوتر عنوان مسجّل للراديوس أو عنوان نفق مخصّص، سيطلب التطبيق تفعيل خيار «الوصول من خارج الشبكة» مرة واحدة لتخصيص العنوان. أكمل الإعداد من التطبيق.</li><li>عُد إلى هذه الصفحة واضغط تحديث الحالة للتحقق من ظهور الراوتر في القائمة.</li></ol>
        <div class="help">يمكن إرسال الطلب دون ربط الراوتر. بعد الموافقة، يعتمد اتصال الراديوس على مسار الاتصال الذي أعدّه التطبيق.</div>
      </div>
      <div class="sec"><span class="sp">الراوترات المرتبطة</span><button type="button" id="activationNetworks" class="btn bg">إدارة الشبكات</button></div>
      <div class="ra-grid">${routers===null?'<div class="card ra-error">تعذر تحميل الراوترات.</div>':routers.length?routers.map((router,i)=>`<div class="card ra-net"><div class="ra-net-row"><b>${esc(router.name||'راوتر')}</b><span class="pill ${router.paused===true?'p-warn':router.paused===false?'p-ok':'p-off'}">${router.paused===true?'موقوف مؤقتاً':router.paused===false?'مفعّل إدارياً':'غير معروف'}</span></div><div class="help" dir="ltr">${esc(router.ip||'—')}</div><div class="help">آخر طلب مصادقة: ${esc(router.last_auth?fmtT(router.last_auth):'غير متاح')}</div>${canResume(access,sub,router)?`<button type="button" class="btn bt" data-activation-resume="${i}">استئناف الراديوس</button>`:''}</div>`).join(''):'<div class="card help">لا توجد راوترات مسجلة لهذا الحساب بعد.</div>'}</div>`;
    $('activationSubscription').onclick=()=>show('sub');
    if(subscription===null)$('activationTryAgain').onclick=loadRadiusActivation;
    else if(!subscribed&&!pendingSubscription){
      $('activationPickPlan').onclick=()=>$('activationPlans').scrollIntoView({block:'start'});
      void loadActivationPlans(generation,seq);
    }
    $('activationNetworks').onclick=()=>show('nets');
    if(working?.generation===generation){
      view().querySelectorAll('button[type=submit],[data-activation-resume]').forEach(b=>b.disabled=true);
      setStatus('جارٍ تنفيذ الطلب السابق…');
    }
    const form=$('activationRequestForm');
    if(form)form.onsubmit=async e=>{
      e.preventDefault();
      if(!valid(generation,seq)||working||!isRequestable(access))return;
      const network=$('activationNetwork').value.trim(),note=$('activationNote').value.trim();
      if(!network||network.length>120||note.length>300){setStatus('يرجى إدخال اسم شبكة صالح.',true);return}
      if(!confirm('إرسال طلب التفعيل إلى مدير النظام للمراجعة؟'))return;
      await perform(generation,seq,async()=>{
        const current=await rpc('radius_access_me');
        if(!valid(generation,seq))throw new Error('تم إلغاء العملية بعد مغادرة الصفحة.');
        if(!isRequestable(current))throw new Error('تغيّرت حالة الطلب. حدّث الصفحة.');
        const result=await rpc('radius_access_request',{p_network:network,p_note:note||null});
        if(result?.status!=='pending')throw new Error('تعذر تأكيد إرسال الطلب. حدّث الحالة.');
        return 'تم إرسال طلب التفعيل. بانتظار موافقة مدير النظام.';
      });
    };
    view().querySelectorAll('[data-activation-resume]').forEach(button=>{
      button.onclick=async()=>{
        const row=routers[Number(button.dataset.activationResume)];
        if(!valid(generation,seq)||working||!canResume(access,sub,row))return;
        if(!confirm('استئناف الراديوس على هذا الراوتر؟'))return;
        await perform(generation,seq,async()=>{
          const [current,contract]=await Promise.all([rpc('radius_access_me'),rpc('rsub_my_subscription')]);
          if(!valid(generation,seq))throw new Error('تم إلغاء العملية بعد مغادرة الصفحة.');
          if(!canResume(current,contract?.current,row))throw new Error('يلزم تفعيل الحساب واشتراك صالح.');
          const result=await rpc('radius_admin_set_paused',{p_nas:row.id,p_paused:false});
          if(result!==1)throw new Error('لم يتم تغيير حالة الراوتر.');
          const fresh=await rpc('radius_admin_overview');
          if(!Array.isArray(fresh?.nas)||!fresh.nas.some(n=>n.id===row.id&&n.paused===false))throw new Error('تعذر تأكيد الحالة الجديدة. حدّث الصفحة.');
          return 'تم استئناف الراوتر إدارياً؛ تحقق من المصادقة الفعلية.';
        });
      };
    });
  }
  async function loadActivationPlans(generation,seq){
    try{
      const result=await rpc('rsub_plans_list');
      if(!valid(generation,seq))return;
      if(!Array.isArray(result))throw new Error('استجابة الباقات غير صالحة');
      const plans=result.filter(p=>typeof p?.code==='string'&&p.code&&typeof p.name_ar==='string'&&
        ['monthly','yearly','trial'].includes(p.billing)&&Number.isFinite(Number(p.price_usd??p.price_sar))&&
        (p.price_usd??p.price_sar)!=null);
      const list=$('activationPlanList');
      list.innerHTML=plans.length?'<div class="ra-grid">'+plans.map((p,i)=>`<div class="card ra-net">
        <b>${esc(p.name_ar)}</b><span>${p.billing==='trial'?'تجريبي':p.billing==='yearly'?'سنوي':'شهري'} · ${esc(p.duration_days??'—')} يوم</span>
        <span dir="rtl">${esc(p.price_usd!=null?usd(Number(p.price_usd)):p.price_sar+' ر.س')}</span>
        <button type="button" class="btn bt" data-activation-plan="${i}">طلب الاشتراك</button></div>`).join('')+'</div>':'لا توجد باقات متاحة حاليًا.';
      list.querySelectorAll('[data-activation-plan]').forEach(button=>{
        button.onclick=async()=>{
          if(!valid(generation,seq)||button.disabled)return;
          const plan=plans[Number(button.dataset.activationPlan)];
          if(!plan)return;
          button.disabled=true;
          try{await subReq(plan.code,plans);}finally{if(valid(generation,seq))button.disabled=false;}
        };
      });
    }catch(e){
      if(valid(generation,seq))$('activationPlanList').textContent='تعذر تحميل الباقات. حدّث الحالة للمحاولة مرة أخرى.';
    }
  }
  async function perform(generation,seq,operation){
    if(!valid(generation,seq)||working)return;
    const task={generation};working=task;
    view().querySelectorAll('button[type=submit],[data-activation-resume]').forEach(b=>b.disabled=true);
    setStatus('جارٍ التنفيذ…');
    try{
      const msg=await operation();
      if(S&&generation===cloudGeneration){toast(msg);}
    }catch(e){if(S&&generation===cloudGeneration)toast(e.message||'تعذر تنفيذ الطلب');}
    finally{
      if(working===task){working=null;if(S&&generation===cloudGeneration&&tab==='activate')await loadRadiusActivation();}
    }
  }
  async function loadRadiusActivation(){
    if(!S||tab!=='activate')return;
    const generation=cloudGeneration,seq=++sequence;
    view().innerHTML='<div class="card help">جارٍ تحميل حالة التفعيل…</div>';
    const [a,b,c]=await Promise.allSettled([rpc('radius_access_me'),rpc('rsub_my_subscription'),rpc('radius_admin_overview')]);
    if(!valid(generation,seq))return;
    if(a.status!=='fulfilled'||!a.value||!Object.hasOwn(accessStates,a.value.status)){
      view().innerHTML='<div class="card ra-error">تعذر التحقق من حالة التفعيل. اضغط تحديث الحالة.</div>';return;
    }
    draw(a.value,b.status==='fulfilled'&&b.value&&Object.hasOwn(b.value,'current')?b.value:null,c.status==='fulfilled'?c.value:null,generation,seq);
  }
  window.loadRadiusActivation=loadRadiusActivation;
  window.resetRadiusActivation=()=>{sequence++;working=null;lastStatus=null;pendingSubscription=false;if(view())view().replaceChildren()};
  window.refreshRadiusActivationIfPending=()=>(lastStatus==='pending'||pendingSubscription)&&!working?loadRadiusActivation():Promise.resolve();
  $('activationRefresh').onclick=loadRadiusActivation;
})();
