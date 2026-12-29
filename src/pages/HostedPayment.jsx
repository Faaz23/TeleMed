import React,{useState,useEffect} from 'react';
import {readSignedInBookings,saveSignedInBooking} from '../lib/hostedDemo.js';
import {requireDemoSession} from '../lib/demoSession.js';
async function paymentRequest(body){const r=await fetch('/api/demo-payment',body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{cache:'no-store'});const d=await r.json();if(!r.ok)throw Error(d.error||'Payment service unavailable.');return d;}
export function DemoPayment(){const params=new URLSearchParams(location.search);const id=params.get('id');const [record,setRecord]=useState(()=>readSignedInBookings().find(a=>a.id===id));const [enabled,setEnabled]=useState(false);const [busy,setBusy]=useState(false);const [checkoutFailed,setCheckoutFailed]=useState(false);const [message,setMessage]=useState('');function write(next){saveSignedInBooking(next);setRecord(next);}async function refresh(){if(!requireDemoSession()||!record?.sessionId)return;setBusy(true);try{const d=await paymentRequest({action:'status',id,owner:record.owner,sessionId:record.sessionId});write({...record,payment:d.status==='stripe-test-paid'?d.status:d.status==='pending'?'pending':'unpaid'});setMessage(d.status==='stripe-test-paid'?'Payment verified by Stripe test mode.':d.status==='expired'?'Checkout expired. Create a new demo booking to try again.':'Test checkout not paid.');}catch(e){setMessage(e.message);}finally{setBusy(false);}}
useEffect(()=>{paymentRequest().then(d=>setEnabled(d.enabled)).catch(()=>setMessage('Stripe unavailable. You can try the clearly labelled simulation.'));if(record?.sessionId)refresh();},[]);
async function checkout(){if(!requireDemoSession())return;setBusy(true);setCheckoutFailed(false);setMessage('');try{const d=await paymentRequest({action:'create',id,owner:record.owner});write({...record,sessionId:d.sessionId,payment:'pending'});location.assign(d.url);}catch(e){setCheckoutFailed(true);setMessage(e.message);setBusy(false);}}
return <main id="payment-box">
  <img src="/assets/images/telelogo.jpeg" alt="TeleMed" width="65"/>
  <h2>Appointment fee</h2>
  {!record?<p>Booking not found in this browser. <a href="/new_user_appointment.html">Book first</a>.</p>:<>
  <p className="amount">₹100.00</p>
  <p>Fictional consultation · {record.doctor}</p>
  <p id="status" role="status">{record.payment==='stripe-test-paid'?'Stripe test payment verified':record.payment==='simulated'?'Simulated payment completed — no Stripe transaction':record.payment==='pending'?'Test payment pending':'Payment not completed'}</p>
  {message&&<p role="status">{message}</p>}
  {record.status!=='cancelled'&&record.payment!=='stripe-test-paid'&&<>
    {enabled&&<div className="payment-option"><button disabled={busy} onClick={checkout}>Pay with Stripe test checkout</button></div>}
    {(!enabled||checkoutFailed)&&!record.sessionId&&record.payment!=='simulated'&&<div className="payment-option"><button disabled={busy} onClick={()=>{if(!requireDemoSession())return;write({...record,payment:'simulated'});setMessage('');}}>Simulate payment (no Stripe)</button></div>}
  </>}
  {record.sessionId&&<div className="payment-option"><button disabled={busy} onClick={refresh}>Refresh Stripe status</button></div>}
  <div className="payment-option"><button id="pay-later-button" onClick={()=>location.assign('/')}>Return home / Pay later</button></div>
  <p><a href="/my_appointments.html">My Appointments</a></p>
  <small>Test cards only. No real financial or medical data. Payment simulation is not a Stripe transaction.</small>
  </>}
</main>;}
