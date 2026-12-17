import { randomUUID, createHmac, timingSafeEqual } from 'node:crypto';
import { readFileSync, writeFileSync, mkdirSync, renameSync } from 'node:fs';
import { dirname } from 'node:path';
export const fee = 10000; // Preserve original INR 100 consultation fee.
const currency = 'inr';
export function createPaymentHandler({key=process.env.STRIPE_SECRET_KEY, webhookSecret=process.env.STRIPE_WEBHOOK_SECRET, origin=process.env.TELEMED_ORIGIN || 'http://localhost:5173', file='data/payments.json', fetcher=fetch}={}) {
  let records={}; try { records=JSON.parse(readFileSync(file,'utf8')); } catch(e) { if(e.code!=='ENOENT') throw e; }
  function save(){mkdirSync(dirname(file),{recursive:true});writeFileSync(file+'.tmp',JSON.stringify(records,null,2),{mode:0o600});renameSync(file+'.tmp',file);}
  async function stripe(path, params, idempotency){
    if(!key?.startsWith('sk_test_')) throw new Error('Configure a Stripe test secret key first.');
    const response=await fetcher('https://api.stripe.com/v1/'+path,{method:params?'POST':'GET',headers:{Authorization:'Bearer '+key,...(params?{'Content-Type':'application/x-www-form-urlencoded'}:{}),...(idempotency?{'Idempotency-Key':idempotency}:{})},body:params?new URLSearchParams(params):undefined,signal:AbortSignal.timeout(20000)});
    const result=await response.json(); if(!response.ok) throw new Error('Stripe request failed. Check test configuration.'); return result;
  }
  function reconcile(record, session){if(session.id!==record.session || session.metadata?.payment_id!==record.id || session.amount_total!==fee || session.currency!==currency || session.livemode!==false) throw new Error('Checkout verification failed.'); if(session.payment_status==='paid') record.status='paid'; else if(record.status!=='paid' && session.status==='expired') record.status='expired'; save();}
  async function handle(req,send){
    const url=new URL(req.url,'http://localhost'); if(!url.pathname.startsWith('/api/payment/')) return false;
    try {
      let raw=''; if(req.method==='POST') for await(const chunk of req){raw+=chunk;if(raw.length>1000000){send(413,{error:'Request too large'});return true;}}
      if(url.pathname==='/api/payment/webhook' && req.method==='POST'){
        const parts=(req.headers['stripe-signature']||'').split(','); const t=parts.find(x=>x.startsWith('t='))?.slice(2); const expected=createHmac('sha256',webhookSecret||'').update(t+'.'+raw).digest();
        if(!webhookSecret || !t || Math.abs(Date.now()/1000-Number(t))>300 || !Number.isFinite(Number(t)) || !parts.filter(x=>x.startsWith('v1=')).some(x=>{const b=Buffer.from(x.slice(3),'hex');return b.length===expected.length&&timingSafeEqual(b,expected);})) {send(400,{error:'Invalid signature'});return true;}
        const event=JSON.parse(raw); const session=event.data?.object; const record=records[session?.metadata?.payment_id]; if(record && ['checkout.session.completed','checkout.session.async_payment_succeeded','checkout.session.expired'].includes(event.type)) reconcile(record,session); send(200,{received:true});return true;
      }
      const body=raw?JSON.parse(raw):{};
      if(url.pathname==='/api/payment/register' && req.method==='POST'){
        if(!['new','existing'].includes(body.kind)||!/^[-\w]{10,100}$/.test(body.appointmentId||'')){send(400,{error:'Invalid appointment reference'});return true;}
        const id=randomUUID(); records[id]={id,appointmentId:body.appointmentId,kind:body.kind,status:'unpaid'};save();send(201,{id});return true;
      }
      const id=body.id||url.searchParams.get('id'); const record=Object.hasOwn(records,id)?records[id]:null;
      if(!record){send(404,{error:'Payment reference not found. Book an appointment first.'});return true;}
      if(url.pathname==='/api/payment/status' && req.method==='GET'){
        if(record.session && record.status!=='paid') reconcile(record,await stripe('checkout/sessions/'+encodeURIComponent(record.session)));
        send(200,{status:record.status,amount:fee,currency,appointmentId:record.appointmentId});return true;
      }
      if(url.pathname==='/api/payment/checkout' && req.method==='POST'){
        if(record.session){const s=await stripe('checkout/sessions/'+encodeURIComponent(record.session));reconcile(record,s);if(record.status==='paid'){send(409,{error:'Already paid'});return true;}if(s.status==='open'&&s.url){send(200,{url:s.url});return true;}if(s.status!=='expired'){send(409,{error:'Payment processing'});return true;}}
        const session=await stripe('checkout/sessions',{mode:'payment','line_items[0][price_data][currency]':currency,'line_items[0][price_data][unit_amount]':String(fee),'line_items[0][price_data][product_data][name]':'TeleMed consultation fee','line_items[0][quantity]':'1','metadata[payment_id]':id,success_url:origin+'/payment.html?id='+id+'&result=success',cancel_url:origin+'/payment.html?id='+id+'&result=cancel'},id+'-'+(record.session||'initial'));
        record.session=session.id;record.status='pending';save();send(200,{url:session.url});return true;
      }
      send(404,{error:'Not found'});
    } catch(e){send(503,{error:e.message==='Configure a Stripe test secret key first.'?e.message:'Payment service unavailable. Please retry.'});} return true;
  }
  // Called only for appointments the authenticated user owns. Never take an ID from
  // an unauthenticated dashboard request, and keep historical local records usable.
  handle.paymentFor = async (kind, appointmentId) => {
    const matches = Object.values(records).filter(r => r.kind === kind && r.appointmentId === appointmentId);
    if (!matches.length) return {status:'not-recorded'};
    const paid = matches.find(r => r.status === 'paid');
    if (paid) return {status:'paid', id:paid.id};
    const record = matches.find(r => r.status === 'pending') || matches.at(-1);
    if (record.session && record.status === 'pending') {
      try { reconcile(record, await stripe('checkout/sessions/'+encodeURIComponent(record.session))); }
      catch { return {status:'unknown', id:record.id}; }
    }
    return {status:record.status, id:record.id};
  };
  return handle;
}
