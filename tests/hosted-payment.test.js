import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createDemoPayment} from '../api/demo-payment.js';
const host='preview.example.vercel.app',origin='https://'+host;
const env={VERCEL_ENV:'preview',TELEMED_HOSTED_PAYMENTS:'true',STRIPE_SECRET_KEY:'sk_test_mock',VERCEL_URL:host};
const id='4d70be13-6eb5-44fd-9982-5d1bb76d9149',owner='a'.repeat(64),sessionId='cs_test_1234567890abcdefgh';
const session={id:sessionId,livemode:false,mode:'payment',amount_total:10000,currency:'inr',metadata:{demo_booking:id,demo_owner:createHash('sha256').update(owner).digest('hex')},status:'complete',payment_status:'paid',url:'https://checkout.stripe.com/c/pay/test'};
const request=(body,requestOrigin=origin)=>new Request(origin+'/api/demo-payment',{method:'POST',headers:{Origin:requestOrigin,'Content-Type':'application/json'},body:JSON.stringify(body)});
test('deployment defaults to simulation without key, rejects live keys and production checkout',async()=>{for(const e of [{},{...env,STRIPE_SECRET_KEY:'sk_live_mock'},{...env,VERCEL_ENV:'production'}]){const h=createDemoPayment({env:e,fetcher:()=>assert.fail('provider called')});assert.equal((await(await h(new Request(origin+'/api/demo-payment'))).json()).enabled,false);assert.equal((await h(request({action:'create',id,owner}))).status,503);}});
test('checkout sends fixed fee and hashes owner, validates URL and idempotency',async()=>{let options;const h=createDemoPayment({env,fetcher:async(url,o)=>{options=o;return Response.json(session);}});const r=await h(request({action:'create',id,owner,amount:1,name:'private fictional name'}));assert.equal(r.status,200);assert.equal((await r.json()).sessionId,sessionId);assert.equal(options.body.get('line_items[0][price_data][unit_amount]'),'10000');assert.equal(options.body.get('metadata[demo_owner]'),session.metadata.demo_owner);assert.doesNotMatch(options.body.toString(),/private|aaaaaa/);assert.match(options.headers['Idempotency-Key'],/^telemed-demo-/);});
test('status only trusts matching test session, booking, owner and amount',async()=>{for(const [extra,code] of [[{},200],[{livemode:true},404],[{amount_total:1},404],[{metadata:{demo_booking:id,demo_owner:'wrong'}},404]]){const h=createDemoPayment({env,fetcher:async()=>Response.json({...session,...extra})});const r=await h(request({action:'status',id,owner,sessionId}));assert.equal(r.status,code);if(code===200)assert.equal((await r.json()).status,'stripe-test-paid');}});
test('rejects foreign origin and invalid ownership before contacting Stripe',async()=>{const h=createDemoPayment({env,fetcher:()=>assert.fail('provider called')});assert.equal((await h(request({action:'create',id,owner},'https://evil.example'))).status,403);assert.equal((await h(request({action:'create',id,owner:'invalid'}))).status,400);});
test('Stripe failures expose safe categories and never raw provider messages or keys',async()=>{
  for(const [status,provider,code] of [
    [401,{},'authentication'],[403,{},'permission'],[429,{},'rate_limit'],
    [400,{code:'amount_too_small'},'amount'],[400,{type:'idempotency_error'},'idempotency'],
    [400,{},'invalid_request'],[503,{},'unavailable']
  ]){
    const logs=[];
    const h=createDemoPayment({env,logger:(...args)=>logs.push(args),fetcher:async()=>Response.json({error:{...provider,message:'SECRET sk_test_mock patient data'}},{status,headers:{'request-id':'req_ABC123'}})});
    const r=await h(request({action:'create',id,owner}));
    assert.equal(r.status,502);
    const data=await r.json();
    assert.equal(data.code,code);
    assert.doesNotMatch(JSON.stringify([data,logs]),/SECRET|sk_test_mock|patient data/);
    assert.match(JSON.stringify(logs),/req_ABC123/);
  }
});
test('failed or unverified provider responses never return a checkout URL',async()=>{
  for(const [fetcher,code] of [
    [async()=>{throw Error('secret');},'unavailable'],
    [async()=>Response.json({...session,livemode:true}),'verification'],
    [async()=>Response.json({...session,url:'https://example.com/'}),'verification']
  ]){
    const h=createDemoPayment({env,fetcher,logger:()=>{}});
    const r=await h(request({action:'create',id,owner}));
    assert.equal(r.status,502);
    const body=await r.json();
    assert.equal(body.code,code);
    assert.equal(body.url,undefined);
    assert.doesNotMatch(JSON.stringify(body),/secret/);
  }
});
test('Endive Checkout migration sends allowed card methods and never reuses the deprecated request key',async()=>{
  const keys=[];
  const h=createDemoPayment({env,fetcher:async(url,options)=>{
    assert.equal(options.body.get('allowed_payment_method_types[0]'),'card');
    assert.equal(options.body.has('payment_method_types[0]'),false);
    assert.equal(options.body.has('payment_method_types'),false);
    keys.push(options.headers['Idempotency-Key']);
    assert.notEqual(keys.at(-1),'telemed-demo-'+createHash('sha256').update(id+owner).digest('hex'));
    return Response.json(session);
  }});
  for(let i=0;i<2;i++){
    const response=await h(request({action:'create',id,owner}));
    assert.equal(response.status,200);
    assert.equal((await response.json()).sessionId,sessionId);
  }
  assert.equal(keys[0],keys[1]);
  assert.match(keys[0],/^telemed-demo-endive-v2-[0-9a-f]{64}$/);
});
