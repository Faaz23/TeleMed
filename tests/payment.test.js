import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {Readable} from 'node:stream';
import {createPaymentHandler} from '../server/payments.js';
test('test checkout and verified payment status',async()=>{const dir=mkdtempSync(join(tmpdir(),'telemed-'));try{let session;const handler=createPaymentHandler({key:'sk_test_mock',file:join(dir,'p.json'),fetcher:async(url,opts)=>{if(opts.method==='POST'){assert.equal(opts.body.get('line_items[0][price_data][unit_amount]'),'10000');session={id:'cs_test_mock',url:'https://checkout.stripe.com/test',metadata:{payment_id:opts.body.get('metadata[payment_id]')},amount_total:10000,currency:'inr',livemode:false,status:'open',payment_status:'unpaid'};}return {ok:true,json:async()=>session};}});async function call(url,body){const req=Readable.from(body?[JSON.stringify(body)]:[]);Object.assign(req,{url:'/api/payment/'+url,method:body?'POST':'GET',headers:{}});let result;await handler(req,(status,data)=>result={status,data});return result;}const {data:{id}}=await call('register',{kind:'new',appointmentId:'appointment123'});assert.equal((await call('checkout',{id})).status,200);assert.equal((await call('status?id='+id)).data.status,'pending');session.payment_status='paid';session.status='complete';assert.equal((await call('status?id='+id)).data.status,'paid');assert.equal((await call('checkout',{id})).status,409);}finally{rmSync(dir,{recursive:true,force:true});}});
