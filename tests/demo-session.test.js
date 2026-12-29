import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {demoEmail,demoPassword,getDemoSession,signInDemo,signOutDemo,requireDemoSession,safeDemoReturn} from '../src/lib/demoSession.js';
import {makeBooking,readSignedInBookings,saveSignedInBooking,resetSignedInBookings} from '../src/lib/hostedDemo.js';
const storage=()=>{const map=new Map();return {getItem:k=>map.get(k)||null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};};
const sample=()=>makeBooking({speciality:'Cardiology',doctor:'Example clinician A',communication:'video',dateTime:new Date(Date.now()+86400000).toISOString()});
test('signed-out visitors cannot open protected appointment or payment pages',()=>{
  const session=storage();
  for(const pathname of ['/new_user_appointment.html','/existing_user_appointment.html','/my_appointments.html','/demo_payment.html']){
    let redirect;
    const loc={pathname,search:'',replace:v=>redirect=v};
    assert.equal(requireDemoSession(loc,session),false);
    assert.ok(redirect.startsWith('/login.html?next='));
    signInDemo(demoEmail,demoPassword,session);
    redirect=null;
    assert.equal(requireDemoSession(loc,session),true);
    assert.equal(redirect,null);
    signOutDemo(session);
  }
});
test('fictional sign-in validates sample credentials and logout blocks booking reads and writes',()=>{
  const session=storage(),bookings=storage(),record=sample();
  assert.throws(()=>signInDemo('real@example.com','real-password',session));
  assert.equal(getDemoSession(session),'');
  assert.throws(()=>saveSignedInBooking(record,bookings,session));
  assert.throws(()=>readSignedInBookings(bookings,session));
  signInDemo(demoEmail,demoPassword,session);
  assert.equal(getDemoSession(session),demoEmail);
  saveSignedInBooking(record,bookings,session);
  assert.equal(readSignedInBookings(bookings,session)[0].id,record.id);
  signOutDemo(session);
  assert.throws(()=>readSignedInBookings(bookings,session));
  assert.throws(()=>saveSignedInBooking(record,bookings,session));
  assert.throws(()=>resetSignedInBookings(bookings,session));
  signInDemo(demoEmail,demoPassword,session);
  assert.equal(readSignedInBookings(bookings,session).length,1);
});
test('return targets are limited to local protected pages, payment resumes by booking id',()=>{
  for(const value of ['https://evil.example/','//evil.example','/\\evil.example','/login.html','/api/demo-payment','javascript:alert(1)'])assert.equal(safeDemoReturn(value),'/');
  assert.equal(safeDemoReturn('/new_user_appointment.html'),'/new_user_appointment.html');
  const id='4d70be13-6eb5-44fd-9982-5d1bb76d9149';
  assert.equal(safeDemoReturn('/demo_payment.html?id='+id+'&extra=private'),'/demo_payment.html?id='+id);
});
test('all hosted entrypoints check demo sign-in, and use original form CSS rather than shared purple styles',()=>{
 const read=p=>readFileSync(p,'utf8');
 for(const path of ['appointmentMain.jsx','appointmentsMain.jsx','demoPaymentMain.jsx'])assert.match(read('src/'+path),/if\s*\(requireDemoSession\(\)\)/);
 for(const [html,css] of [['login.html','login.css'],['new_user_appointment.html','appointment_styles.css'],['existing_user_appointment.html','appointment_styles.css'],['symptom_analysis.html','symptom_analysis.css'],['demo_payment.html','payment.css']])assert.ok(read(html).includes('/assets/css/'+css));
 const forms=read('src/pages/HostedForms.jsx');
 for(const id of ['login-container','login-box','form-options','signin-form','signup-form','newAppointmentForm','existingAppointmentForm','bookAppointment'])assert.ok(forms.includes(id));
 assert.doesNotMatch(forms,/import.*firebase/i);
 assert.match(forms,/type="file"[^>]+disabled/);
 assert.match(forms,/signInDemo\(demoEmail,demoPassword\)/);
 for(const p of ['src/pages/hostedDemo.css','public/assets/css/payment.css','public/payment.html'])assert.doesNotMatch(read(p),/#683da8|#502d78|#4e2b7f|#f4edf9|#30223e/i);
});
