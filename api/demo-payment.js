import {createHash} from 'node:crypto';
const amount=10000,currency='inr';
const hash=value=>createHash('sha256').update(value).digest('hex');
const json=(status,body)=>Response.json(body,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
const idPattern=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ownerPattern=/^[0-9a-f]{64}$/;
const sessionPattern=/^cs_test_[a-zA-Z0-9_]{10,250}$/;
function requestOrigin(url,env){
  const u=new URL(url);
  const known=[env.VERCEL_URL,env.VERCEL_BRANCH_URL].filter(Boolean);
  return u.protocol==='https:'&&known.includes(u.hostname)&&!u.port?u.origin:null;
}
const errors={
  authentication:'Stripe rejected the test key. Check the Stripe sandbox secret key in Vercel.',
  permission:'The Stripe test key does not have the required Checkout permissions.',
  amount:'Stripe rejected the demo fee or currency for this sandbox account.',
  idempotency:'Stripe could not reuse this checkout. Try a new fictional booking.',
  rate_limit:'Stripe is temporarily rate-limiting requests. Try again shortly.',
  invalid_request:'Stripe rejected the checkout configuration. Check the Stripe sandbox request log.',
  unavailable:'Stripe sandbox is temporarily unavailable. Try again shortly.',
  verification:'Stripe returned a checkout that could not be verified. No payment was recorded.'
};
class PaymentError extends Error {
  constructor(code){super(errors[code]);this.code=code;}
}
function classifyStripeError(status,error){
  if(status===401)return 'authentication';
  if(status===403)return 'permission';
  if(status===429)return 'rate_limit';
  if(status===409||error?.type==='idempotency_error')return 'idempotency';
  if(['amount_too_small','amount_too_large','currency_not_supported','invalid_currency'].includes(error?.code))return 'amount';
  return status>=400&&status<500?'invalid_request':'unavailable';
}
export function createDemoPayment({env=process.env,fetcher=fetch,logger=console.warn}={}){
  const enabled=env.VERCEL_ENV==='preview'&&env.TELEMED_HOSTED_PAYMENTS==='true'&&/^(sk|rk)_test_/.test(env.STRIPE_SECRET_KEY||'');
  async function stripe(path,params,idempotency){
    const headers={Authorization:'Bearer '+env.STRIPE_SECRET_KEY};
    if(params) headers['Content-Type']='application/x-www-form-urlencoded';
    if(idempotency)headers['Idempotency-Key']=idempotency;
    const r=await fetcher('https://api.stripe.com/v1/checkout/sessions'+path,{method:params?'POST':'GET',headers,body:params,signal:AbortSignal.timeout(10000)});
    if(!r.ok){
      const error=(await r.json().catch(()=>({})))?.error;
      const code=classifyStripeError(r.status,error);
      // Log only a controlled category, status and validated Stripe request ID.
      // Never log provider messages, headers, API keys or booking information.
      const requestId=r.headers.get('request-id')||'';
      logger('TeleMed Stripe checkout failure',{status:r.status,code,...(/^req_[A-Za-z0-9]{1,100}$/.test(requestId)?{requestId}:{})});
      throw new PaymentError(code);
    }
    return r.json();
  }
  return async request=>{
    if(request.method==='GET')return json(200,{enabled,amount,currency,mode:enabled?'stripe-test':'simulation'});
    if(request.method!=='POST')return json(405,{error:'Method not allowed.'});
    if(!enabled)return json(503,{error:'Stripe test checkout is not configured in this preview.'});
    const origin=requestOrigin(request.url,env);
    if(!origin||request.headers.get('origin')!==origin)return json(403,{error:'Invalid request origin.'});
    if(!request.headers.get('content-type')?.startsWith('application/json'))return json(415,{error:'JSON required.'});
    let payload;
    try{if(Number(request.headers.get('content-length'))>2048)return json(413,{error:'Request too large.'});const raw=await request.text();if(raw.length>2048)return json(413,{error:'Request too large.'});payload=JSON.parse(raw);}catch{return json(400,{error:'Invalid request.'});}
    const {action,id,owner,sessionId}=payload||{};
    if(!idPattern.test(id||'')||!ownerPattern.test(owner||'')||typeof id!=='string'||typeof owner!=='string')return json(400,{error:'Invalid booking reference.'});
    const ownerHash=hash(owner);
    const matches=s=>s?.livemode===false&&s.mode==='payment'&&s.amount_total===amount&&s.currency===currency&&s.metadata?.demo_booking===id&&s.metadata?.demo_owner===ownerHash;
    try{
      if(action==='create'){
        // The user cannot supply amount, patient details or redirect URL.
        const params=new URLSearchParams({mode:'payment','line_items[0][price_data][currency]':currency,'line_items[0][price_data][unit_amount]':String(amount),'line_items[0][price_data][product_data][name]':'TeleMed fictional consultation (test only)','line_items[0][quantity]':'1','metadata[demo_booking]':id,'metadata[demo_owner]':ownerHash,'success_url':origin+'/demo_payment.html?id='+id+'&session_id={CHECKOUT_SESSION_ID}','cancel_url':origin+'/demo_payment.html?id='+id+'&result=cancel','allowed_payment_method_types[0]':'card'});
        // Version the key for the Endive API migration: never replay the old 400.
        // Retries of the corrected request retain a stable key per booking.
        const s=await stripe('',params,'telemed-demo-endive-v2-'+hash(id+owner));
        if(!matches(s)||!sessionPattern.test(s.id||'')||typeof s.url!=='string'||new URL(s.url).origin!=='https://checkout.stripe.com')throw new PaymentError('verification');
        return json(200,{sessionId:s.id,url:s.url});
      }
      if(action==='status'&&typeof sessionId==='string'&&sessionPattern.test(sessionId)){
        const s=await stripe('/'+encodeURIComponent(sessionId));
        if(!matches(s)||s.id!==sessionId)return json(404,{error:'Payment not found for this booking.'});
        return json(200,{status:s.payment_status==='paid'&&s.status==='complete'?'stripe-test-paid':s.status==='expired'?'expired':'pending'});
      }
      return json(400,{error:'Invalid payment action.'});
    }catch(error){
      const code=error instanceof PaymentError?error.code:'unavailable';
      if(!(error instanceof PaymentError)||code==='verification')logger('TeleMed Stripe checkout failure',{code});
      return json(502,{error:errors[code],code});
    }
  };
}
export default {fetch:createDemoPayment()};
