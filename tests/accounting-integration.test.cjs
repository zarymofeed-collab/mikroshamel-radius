const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const cards=fs.readFileSync(path.join(__dirname,'../assets/js/16-users-cards.js'),'utf8');
const sessions=fs.readFileSync(path.join(__dirname,'../assets/js/14-sessions.js'),'utf8');
const row=(id, overrides={})=>({id,username:'voucher-'+id,has_usage:true,online:false,bytes:4294967296,seconds:60,...overrides});

test('accounting uses authenticated Android cursor, validates order, and binds by ID and username',async()=>{
  const calls=[];
  const ctx={api:async(...args)=>{
    calls.push(args);
    return calls.length===1?Array.from({length:1000},(_,i)=>row(1002-i)):[row(2),row(1,{has_usage:false,bytes:0,seconds:0})];
  }};
  vm.createContext(ctx);
  vm.runInContext(cards.slice(cards.indexOf('async function fetchAllCards'),cards.indexOf('async function syncCards')),ctx);
  const result=await ctx.fetchAccounting(7);
  assert.deepEqual(calls.map(args=>[args[1],args[2].p_limit,args[2].p_before_id,args[5]]),[
    ['rpc/radius_card_usage_page_v314',1000,null,7],['rpc/radius_card_usage_page_v314',1000,3,7]
  ]);
  const attached=ctx.accountingByCard([row(2),row(1003,{username:'voucher-1002'}),row(1)],result);
  assert.equal(attached['voucher-2'].bytes,4294967296);
  assert.equal(attached['voucher-1002'],undefined);
  assert.equal(attached['voucher-1'].has_usage,false);
  assert.equal(attached.constructor,undefined);
  ctx.api=async()=>[row(2),row(2)];
  await assert.rejects(ctx.fetchAccounting(7),/ترتيب/);
  ctx.api=async()=>[row(1,{bytes:null})];
  await assert.rejects(ctx.fetchAccounting(7),/عدادات/);
});

test('closing a stale session suppresses duplicate mutations and distinguishes zero affected rows',async()=>{
  let resolve;
  const calls=[],messages=[];
  const ctx={S:{},sessionEpoch:1,tab:'users',SES:{list:[row(2)]},confirm:()=>true,
    toast:text=>messages.push(text),rpc:(...args)=>{calls.push(args);return new Promise(r=>{resolve=r;});}};
  vm.createContext(ctx);
  vm.runInContext('const closingSessions=new Set();'+sessions.slice(sessions.indexOf('async function closeOne')),ctx);
  const first=ctx.closeOne(2);
  await ctx.closeOne(2);
  await ctx.closeOne(7);
  assert.equal(calls.length,1);
  assert.equal(calls[0][0],'radius_admin_close_sessions');
  assert.equal(calls[0][1].p_ids[0],2);
  resolve(0);
  await first;
  assert.match(messages[0],/مغلق بالفعل/);
});

test('quota and expiry distinguish missing accounting, known zero, and exhausted limits',()=>{
  const ctx=vm.createContext({fmtB:String});
  vm.runInContext(cards.slice(cards.indexOf('const U='),cards.indexOf('async function fetchAllCards')),ctx);
  const card={status:'used',username:'fixture',first_login:'2026-01-01T00:00:00Z'};
  const plan={data_mb:20,uptime_minutes:60,validity_days:1};
  const now=Date.parse('2026-01-01T01:00:00Z');
  const unknown=ctx.cardState(card,plan,undefined,now);
  assert.equal(unknown.dataKnown,false);
  assert.equal(unknown.timeKnown,false);
  assert.equal(unknown.left,'غير متاح');
  const zero=ctx.cardState(card,plan,{has_usage:false,bytes:0,seconds:0},now);
  assert.equal(zero.dataLeft,20*1048576);
  assert.equal(zero.eff,3600);
  const expired=ctx.cardState(card,plan,{has_usage:true,bytes:1048576,seconds:3600},now);
  assert.equal(expired.st,'expired');
  assert.equal(expired.dataLeft,19*1048576);
  assert.equal(expired.eff,0);
});