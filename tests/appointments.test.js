import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Readable } from 'node:stream';
import { createAppointmentsHandler } from '../server/appointments.js';
import { createPaymentHandler } from '../server/payments.js';
const reply = (value,status=200) => ({ok:status>=200&&status<300,status,json:async()=>value});
async function call(handler,authorization) {
  let result;
  assert.equal(await handler({url:'/api/appointments',method:'GET',headers:{authorization}},(status,data)=>{result={status,data}}),true);
  return result;
}
test('dashboard rejects unauthenticated and invalid Firebase tokens',async()=>{
  let requests=0;
  const handler=createAppointmentsHandler({paymentFor:async()=>({}),fetcher:async()=>{requests++;return reply({},400);}});
  assert.equal((await call(handler)).status,401);
  assert.equal(requests,0);
  assert.equal((await call(handler,'Bearer invalid')).status,401);
  assert.equal(requests,1);
});
test('dashboard queries only signed-in owner, strips medical and contact fields, and matches payment',async()=>{
  const seen=[];
  const handler=createAppointmentsHandler({apiKey:'sample',databaseURL:'https://test.firebaseio.com',paymentFor:async(kind,id)=>{seen.push([kind,id]);return {status:'paid',id:'local-payment'}},fetcher:async(url,options)=>{
    if (typeof url==='string') {
      assert.match(url,/accounts:lookup/); assert.equal(JSON.parse(options.body).idToken,'fake-test-token');
      return reply({users:[{localId:'owner1'}]});
    }
    assert.equal(url.searchParams.get('orderBy'),'"userId"'); assert.equal(url.searchParams.get('equalTo'),'"owner1"'); assert.equal(url.searchParams.get('auth'),'fake-test-token');
    if(url.pathname.includes('/new.json')) return reply({booking1:{userId:'owner1',doctor:'Doctor A',dateTime:'2027-01-02T09:00',reason:'private',phone:'private'},booking2:{userId:'another',doctor:'Doctor B'}});
    return reply({booking3:{userId:'owner1',dateTime:'2027-01-01T10:00'}});
  }});
  const result=await call(handler,'Bearer fake-test-token');
  assert.equal(result.status,200);
  assert.deepEqual(result.data.appointments.map(a=>a.id),['booking3','booking1']);
  assert.ok(result.data.appointments.every(a=>a.payment.status==='paid'&&!('reason' in a)&&!('phone' in a)&&!('userId' in a)));
  assert.equal(seen.length,2);
});
test('missing Firebase index is reported instead of falling back to an unscoped read',async()=>{
  const handler=createAppointmentsHandler({paymentFor:async()=>{throw new Error('not called')},fetcher:async url=>typeof url==='string'?reply({users:[{localId:'owner'}]}):reply({error:'Index not defined'},400)});
  const result=await call(handler,'Bearer test-token');
  assert.equal(result.status,503); assert.match(result.data.error,/userId index/);
});
test('payment lookup distinguishes missing payments and existing unpaid appointment records',async()=>{
  const dir=mkdtempSync(join(tmpdir(),'telemed-appointments-'));
  try{
    const handler=createPaymentHandler({file:join(dir,'payments.json')});
    const req=Readable.from([JSON.stringify({kind:'existing',appointmentId:'appointment123'})]);Object.assign(req,{method:'POST',url:'/api/payment/register',headers:{}});
    let id;await handler(req,(status,data)=>{assert.equal(status,201);id=data.id;});
    assert.deepEqual(await handler.paymentFor('new','appointment123'),{status:'not-recorded'});
    assert.deepEqual(await handler.paymentFor('existing','appointment123'),{status:'unpaid',id});
  }finally{rmSync(dir,{recursive:true,force:true});}
});
test('dashboard and successful payment return link are wired',()=>{
  const read=p=>readFileSync(p,'utf8');
  assert.match(read('my_appointments.html'),/appointmentsMain.jsx/);
  assert.match(read('src/components/Navbar.jsx'),/href="\/my_appointments.html"/);
  assert.match(read('vite.config.js'),/api\/appointments/);
  assert.match(read('public/payment.html'),/d.status==='paid'\?'Return home':'Pay later \/ Return home'/);
});
