import {test} from 'node:test';
import assert from 'node:assert/strict';
import {offlineDemoReply, resolveDemoTopic} from '../src/lib/chatDemo.js';
test('offline guide handles booking and never suggests real reservations',()=>{
  assert.match(offlineDemoReply([{role:'user',content:'How do I book an appointment?'}]),/No real appointment is reserved/);
});
test('offline follow-up resolves previous recognized topic',()=>{
  const messages=[{role:'user',content:'payment'},{role:'assistant',content:'ignored'},{role:'user',content:'tell me more'}];
  assert.equal(resolveDemoTopic(messages).followup,true);
  assert.match(offlineDemoReply(messages),/Stripe test checkout/);
});
test('unrecognized question does not echo personal input',()=>{
  const reply=offlineDemoReply([{role:'user',content:'some fictional private detail'}]);
  assert.doesNotMatch(reply,/some fictional private detail/);
  assert.match(reply,/predefined questions only/);
});
