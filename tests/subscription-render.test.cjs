const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const code=read('assets/js/11-subscription.js');
const boot=read('assets/js/22-session-sidebar-pwa.js');
const html=read('index.html');
const start=boot.indexOf('function resetAccountData(){'), end=boot.indexOf('function logout()',start);
const reset=boot.slice(start,end);
const good={plan_name:'الأساسية — سنوي',plan_code:'base',status:'active',ends_at:'9999-12-31T00:00:00Z',days_left:2912089,max_cards:2147483647,max_nas:2147483647};
function fixture(current=good,plans=[],live={max_concurrent_users:null},hasHistory=true){
  const nodes=new Map();
  const create=id=>{const n={id,innerHTML:'',classList:{add(){}},querySelectorAll(){return []},replaceChildren(){this.innerHTML='';if(id==='subscription-request-history')nodes.delete('subreq')}};nodes.set(id,n);return n;};
  for(const id of ['modal','subcur','subplans','subscription-request-history'])create(id);
  if(hasHistory)create('subreq');
  const ctx=vm.createContext({S:{},sessionEpoch:0,PLANS:[],PCOUNT:{},U:{},SES:{prev:{},open:new Set(),list:[]},overviewPending:null,pageGeneration:0,$:id=>nodes.get(id)||null,document:{querySelectorAll:s=>s.split(',').map(x=>nodes.get(x.slice(1))).filter(Boolean)},esc:s=>String(s??'').replace(/[&<>"']/g,'?'),rpc:async name=>({rsub_plans_list:plans,rsub_my_subscription:{current,requests:[{plan_name:'Fixture',kind:'renew',status:'approved'}]},rsub_my_live:live})[name]});
  vm.runInContext(code+'\n'+reset+'\nthis.api={loadSub,renderSub,resetAccountData,setChoice:(k,v)=>SUBSEL[k]=v};',ctx);
  return {nodes,ctx,api:ctx.api,summary:()=>nodes.get('subcur').innerHTML,plans:()=>nodes.get('subplans').innerHTML};
}
test('session reset preserves the nested request-history DOM target',async()=>{
  assert.match(html,/id="subscription-request-history"[\s\S]*?id="subreq"/);
  const f=fixture();f.api.resetAccountData();assert(f.nodes.has('subreq'));await f.api.loadSub();
  assert.match(f.nodes.get('subreq').innerHTML,/Fixture/);
});
test('far-future date and integer ceilings are human readable without fake expiration countdown',async()=>{
  const f=fixture();await f.api.loadSub();assert.match(f.summary(),/غير محدود عملياً/);assert.match(f.summary(),/بدون تاريخ انتهاء محدد/);assert.doesNotMatch(f.summary(),/2912089|2,912,089/);assert.match(f.summary(),/title="التاريخ المسجل: 9999-12-31"/);assert.match(f.summary(),/فعّال/);
});
test('ordinary finite quota/date and zero remain accurate',async()=>{
  const f=fixture({...good,ends_at:'2027-03-01T00:00:00Z',days_left:12,max_cards:500,max_nas:0});
  await f.api.loadSub();assert.match(f.summary(),/500 كرت • 0 راوتر/);assert.match(f.summary(),/2027-03-01/);assert.match(f.summary(),/بعد 12 يوماً/);
});
test('missing optional history does not break subscription cards or plans',async()=>{
  const f=fixture(good,[],{},false);await f.api.loadSub();assert.match(f.summary(),/فعّال/);assert.match(f.plans(),/لا توجد باقات/);
});
test('stale billing selection gracefully falls back to available plan',async()=>{
  const f=fixture(good,[{tier:'basic',code:'base',billing:'monthly',name_ar:'أساسية',price_sar:100,duration_days:33,max_concurrent_users:50}]);
  f.api.setChoice('basic','yearly');await f.api.loadSub();assert.match(f.plans(),/شهري/);assert.match(f.plans(),/100 ر.س/);assert.doesNotMatch(f.plans(),/شهران مجاناً/);
});
test('unknown session count stays unavailable instead of measured zero',async()=>{
  const f=fixture(good,[],{max_concurrent_users:50,current_sessions:null});
  await f.api.loadSub();assert.match(f.summary(),/— \/ 50/);assert.doesNotMatch(f.summary(),/0 \/ 50/);
});
test('stale load cannot draw a previous session after logout',async()=>{
  const f=fixture();const p=f.api.loadSub();f.ctx.sessionEpoch++;f.ctx.S=null;await p;assert.equal(f.summary(),'');
});
