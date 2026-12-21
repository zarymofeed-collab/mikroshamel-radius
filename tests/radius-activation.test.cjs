const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const path=require('node:path');
const code=fs.readFileSync(path.join(__dirname,'../assets/js/23-radius-activation.js'),'utf8');
function fixture(initial='none',opts={}){
 let state={status:initial,admin:false,code:'FIXTURE',network:'Fixture network'},nodes=new Map(),calls=[],messages=[];
 const window={},resumeButtons=[];
 function node(id){
  if(!nodes.has(id))nodes.set(id,{id,innerHTML:'',textContent:'',value:'',disabled:false,dataset:{},classList:{toggle(){}},replaceChildren(){this.innerHTML=''},querySelectorAll(selector){return selector.includes('data-activation-resume')?resumeButtons:[]}});
  return nodes.get(id);
 }
 let ctx={window,S:{at:'test'},cloudGeneration:0,tab:'activate',confirm:()=>true,$:id=>{
   if(id==='activationRequestForm'&&!node('activationView').innerHTML.includes('id="activationRequestForm"'))return null;
   return node(id);
 },esc:s=>String(s??'').replace(/[<>&"]/g,'?'),fmtT:s=>String(s??''),show:()=>{},usd:n=>'$'+n,toast:m=>messages.push(m),
 rpc:async(name,args)=>{
   calls.push([name,args]);
   if(name==='radius_access_me'){
     if(opts.failRead)throw Error('unavailable');
     if(opts.changeBeforeWrite&&calls.filter(([n])=>n===name).length===2)return {status:'pending',admin:false};
     return {...state};
   }
   if(name==='rsub_my_subscription'){
     if(opts.subscriptionFailure)throw Error('unavailable');
     return {current:opts.current??null,requests:opts.requests||[]};
   }
   if(name==='rsub_plans_list')return opts.plans||[];
   if(name==='radius_admin_overview')return {nas:opts.routers||[]};
   if(name==='radius_access_request'){state={...state,status:'pending',network:args.p_network};return {...state};}
   if(name==='radius_admin_set_paused'){opts.routers[0].paused=false;return 1;}
   throw Error(name);
 }};
 vm.runInNewContext(code,ctx);
 node('activationNetwork').value='Fixture network';node('activationNote').value='Test note';
 if(opts.routers?.[0]){const b=node('resume');b.dataset.activationResume='0';resumeButtons.push(b)}
 return {window,node,calls,messages,ctx,get status(){return state.status},set status(s){state.status=s;}};
}
test('new network submits an actual pending request, never grants itself access',async()=>{
 const f=fixture();await f.window.loadRadiusActivation();
 assert.match(f.node('activationView').innerHTML,/إرسال طلب التفعيل/);
 await f.node('activationRequestForm').onsubmit({preventDefault(){}});
 assert.equal(f.status,'pending');
 assert.equal(f.calls.filter(([n])=>n==='radius_access_request').length,1);
 assert.equal(f.calls.some(([n])=>n==='radius_access_decide'),false);
 assert.match(f.node('activationView').innerHTML,/بانتظار موافقة مدير النظام/);
 assert.doesNotMatch(f.node('activationView').innerHTML,/activationRequestForm/);
});
test('pending request refresh displays external admin approval',async()=>{
 const f=fixture('pending');await f.window.loadRadiusActivation();
 f.status='approved';await f.window.refreshRadiusActivationIfPending();
 assert.match(f.node('activationView').innerHTML,/تمت الموافقة/);
 assert.doesNotMatch(f.node('activationView').innerHTML,/activationRequestForm/);
});
test('stale request status does not submit another activation',async()=>{
 const f=fixture('none',{changeBeforeWrite:true});await f.window.loadRadiusActivation();
 await f.node('activationRequestForm').onsubmit({preventDefault(){}});
 assert.equal(f.calls.some(([n])=>n==='radius_access_request'),false);
});
test('unavailable status fails closed without visible activation form',async()=>{
 const f=fixture('none',{failRead:true});await f.window.loadRadiusActivation();
 assert.match(f.node('activationView').innerHTML,/تعذر التحقق/);
 assert.doesNotMatch(f.node('activationView').innerHTML,/activationRequestForm/);
});
test('logout removes account activation data',async()=>{
 const f=fixture('approved');await f.window.loadRadiusActivation();
 f.window.resetRadiusActivation();assert.equal(f.node('activationView').innerHTML,'');
});
test('resume needs approved account and verifies the registered NAS state',async()=>{
 const f=fixture('approved',{current:{status:'active'},routers:[{id:'r1',name:'test router',paused:true}]});
 await f.window.loadRadiusActivation();await f.node('resume').onclick();
 const write=f.calls.find(([n])=>n==='radius_admin_set_paused');
 assert.equal(write[1].p_nas,'r1');assert.equal(write[1].p_paused,false);
 assert.match(f.messages[0],/تم استئناف الراوتر/);
});

test('approved current subscription displays enabled without fetching plans',async()=>{
 const f=fixture('approved',{current:{status:'active',plan_name:'Fixture'}});
 await f.window.loadRadiusActivation();
 assert.match(f.node('activationView').innerHTML,/مفعّل للحساب/);
 assert.doesNotMatch(f.node('activationView').innerHTML,/activationPickPlan/);
 assert.equal(f.calls.some(([n])=>n==='rsub_plans_list'),false);
});
test('unsubscribed owner sees the actual plans and a request button on the page',async()=>{
 const f=fixture('approved',{plans:[{code:'VIEW-M',name_ar:'باقة شهرية',billing:'monthly',price_sar:27}]});
 await f.window.loadRadiusActivation();
 await new Promise(resolve=>setImmediate(resolve));
 assert.match(f.node('activationView').innerHTML,/id="activationPickPlan"/);
 assert.match(f.node('activationPlanList').innerHTML,/طلب الاشتراك/);
 assert.match(f.node('activationPlanList').innerHTML,/27 ر.س/);
 assert.doesNotMatch(f.node('activationView').innerHTML,/مفعّل للحساب/);
});
test('current subscription with pending access does not display enabled',async()=>{
 const f=fixture('pending',{current:{status:'trialing'}});
 await f.window.loadRadiusActivation();
 assert.match(f.node('activationView').innerHTML,/التفعيل غير مكتمل/);
 assert.doesNotMatch(f.node('activationView').innerHTML,/مفعّل للحساب/);
});
test('subscription outage does not claim activation or allow NAS resume',async()=>{
 const f=fixture('approved',{subscriptionFailure:true,routers:[{id:'r1',paused:true}]});
 await f.window.loadRadiusActivation();
 assert.match(f.node('activationView').innerHTML,/تعذر التحقق من الاشتراك/);
 assert.doesNotMatch(f.node('activationView').innerHTML,/مفعّل للحساب|data-activation-resume|activationPickPlan/);
});
test('pending subscription is shown and polled without offering a duplicate request',async()=>{
 const f=fixture('approved',{requests:[{status:'pending'}]});
 await f.window.loadRadiusActivation();
 assert.match(f.node('activationView').innerHTML,/طلب الاشتراك قيد المراجعة/);
 assert.doesNotMatch(f.node('activationView').innerHTML,/activationPickPlan/);
 assert.equal(f.calls.some(([n])=>n==='rsub_plans_list'),false);
 await f.window.refreshRadiusActivationIfPending();
 assert.equal(f.calls.filter(([n])=>n==='rsub_my_subscription').length,2);
});