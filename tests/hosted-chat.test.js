import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHostedChat} from '../api/chat.js';
function request(content, extra={}) {
  return new Request('https://example.test/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({messages:[{role:'user',content}]}),...extra});
}
test('hosted chat works without secrets and is explicitly not AI',async()=>{
  const handle=createHostedChat({env:{},fetcher:()=>{throw new Error('unexpected network');}});
  const r=await handle(request('Hello')); assert.equal(r.status,200);
  assert.equal((await r.json()).mode,'guided-demo');
});
test('hosted AI forwards only a fixed prompt and returns labelled output',async()=>{
  let body;
  const handle=createHostedChat({env:{VERCEL_ENV:'preview',TELEMED_HOSTED_AI:'true',GEMINI_API_KEY:'fake-for-test',GEMINI_MODEL:'gemini-test'},fetcher:async(url,options)=>{
    body=JSON.parse(options.body); assert.match(url,/generativelanguage.googleapis.com/);
    return Response.json({candidates:[{content:{parts:[{text:'Demo response'}]}}]});
  }});
  const payload={messages:[{role:'assistant',content:'private-example-not-forwarded'},{role:'user',content:'what is telemed'}]};
  const r=await handle(request('unused',{body:JSON.stringify(payload)}));
  assert.equal((await r.json()).mode,'hosted-ai');
  assert.doesNotMatch(JSON.stringify(body),/private-example-not-forwarded|what is telemed/i);
});
test('unknown free text never reaches cloud provider',async()=>{
  const handle=createHostedChat({env:{VERCEL_ENV:'preview',TELEMED_HOSTED_AI:'true',GEMINI_API_KEY:'fake-for-test',GEMINI_MODEL:'gemini-test'},fetcher:()=>assert.fail('provider called')});
  assert.equal((await (await handle(request('private fictional input'))).json()).mode,'guided-demo');
});
test('provider rejection returns guided fallback',async()=>{
  const handle=createHostedChat({env:{VERCEL_ENV:'preview',TELEMED_HOSTED_AI:'true',GEMINI_API_KEY:'fake-for-test',GEMINI_MODEL:'gemini-test'},fetcher:async()=>new Response('',{status:429})});
  assert.equal((await (await handle(request('Hello'))).json()).mode,'guided-demo');
});
test('rejects invalid requests, cross-origin and oversized bodies',async()=>{
  const handle=createHostedChat({env:{}});
  assert.equal((await handle(request('hi',{body:'bad'}))).status,400);
  assert.equal((await handle(request('hi',{headers:{'Content-Type':'application/json',Origin:'https://other.test'}}))).status,403);
  assert.equal((await handle(request('a'.repeat(31000)))).status,413);
  assert.equal((await handle(new Request('https://example.test/api/chat',{method:'DELETE'}))).status,405);
});

test('cloud generation remains disabled in production even if a key is configured',async()=>{
  const handle=createHostedChat({env:{VERCEL_ENV:'production',TELEMED_HOSTED_AI:'true',GEMINI_API_KEY:'fake-for-test',GEMINI_MODEL:'gemini-test'},fetcher:()=>assert.fail('provider called')});
  assert.equal((await (await handle(request('Hello'))).json()).mode,'guided-demo');
});
test('fixed follow-up uses recognized topic without sending raw history',async()=>{
  let body;
  const handle=createHostedChat({env:{VERCEL_ENV:'preview',TELEMED_HOSTED_AI:'true',GEMINI_API_KEY:'fake-for-test',GEMINI_MODEL:'gemini-test'},fetcher:async(url,options)=>{
    body=JSON.parse(options.body);return Response.json({candidates:[{content:{parts:[{text:'More about booking.'}]}}]});
  }});
  const payload={messages:[{role:'user',content:'Booking'},{role:'assistant',content:'private-example-not-forwarded'},{role:'user',content:'tell me more'}]};
  const r=await handle(request('unused',{body:JSON.stringify(payload)}));
  assert.equal((await r.json()).mode,'hosted-ai');
  assert.match(JSON.stringify(body),/additional concise explanation/);
  assert.doesNotMatch(JSON.stringify(body),/private-example-not-forwarded|tell me more/i);
});
test('overlong answer falls back instead of truncating',async()=>{
  const handle=createHostedChat({env:{VERCEL_ENV:'preview',TELEMED_HOSTED_AI:'true',GEMINI_API_KEY:'fake-for-test',GEMINI_MODEL:'gemini-test'},fetcher:async()=>Response.json({candidates:[{content:{parts:[{text:'long '.repeat(130)}]}}]})});
  assert.equal((await (await handle(request('Hello'))).json()).mode,'guided-demo');
});
test('upstream exception falls back to the fixed response',async()=>{
  const handle=createHostedChat({env:{VERCEL_ENV:'preview',TELEMED_HOSTED_AI:'true',GEMINI_API_KEY:'fake-for-test',GEMINI_MODEL:'gemini-test'},fetcher:async()=>{throw new DOMException('Timeout','TimeoutError')}});
  const result=await (await handle(request('How do I book an appointment?'))).json();
  assert.equal(result.mode,'guided-demo');
  assert.match(result.reply,/hosted booking service is not yet verified/i);
});
