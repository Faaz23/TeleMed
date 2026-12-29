import { resolveDemoTopic, offlineDemoReply } from '../src/lib/chatDemo.js';
const respond = (status, data, extra = {}) => Response.json(data, {status, headers: {
  'Cache-Control':'no-store','X-Content-Type-Options':'nosniff', ...extra
}});
const maxBytes = 30000;
async function parse(request) {
  if (Number(request.headers.get('content-length')) > maxBytes) throw new RangeError();
  const reader = request.body?.getReader();
  if (!reader) throw new SyntaxError();
  const decoder = new TextDecoder();
  let total = 0, raw = '';
  try {
    while (true) {
      const {value,done} = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) { await reader.cancel(); throw new RangeError(); }
      raw += decoder.decode(value,{stream:true});
    }
    return JSON.parse(raw + decoder.decode());
  } finally { reader.releaseLock(); }
}
function valid(payload) {
  return Array.isArray(payload?.messages) && payload.messages.length > 0 && payload.messages.length <= 12
    && payload.messages.every(m => m && ['user','assistant'].includes(m.role) && typeof m.content === 'string'
      && m.content.trim().length > 0 && m.content.length <= 4000) && payload.messages.at(-1).role === 'user';
}
// Cloud AI uses fixed, non-personal prompts only. It is opt-in and disabled by default.
export function createHostedChat({env=process.env,fetcher=fetch}={}) {
  const enabled = env.VERCEL_ENV === 'preview' && env.TELEMED_HOSTED_AI === 'true' && Boolean(env.GEMINI_API_KEY)
    && /^gemini-[a-zA-Z0-9.-]+$/.test(env.GEMINI_MODEL || '');
  return async request => {
    if (request.method === 'GET') return respond(200, {mode:enabled?'hosted-ai-configured':'guided-demo', accepts:'predefined questions only'});
    if (request.method !== 'POST') return respond(405,{error:'Method not allowed.'},{Allow:'GET, POST'});
    if (request.headers.get('origin') && request.headers.get('origin') !== new URL(request.url).origin)
      return respond(403,{error:'Cross-origin requests are not allowed.'});
    if (!request.headers.get('content-type')?.toLowerCase().startsWith('application/json'))
      return respond(415,{error:'JSON required.'});
    let payload;
    try { payload = await parse(request); } catch (e) {return respond(e instanceof RangeError?413:400,{error:'Invalid or oversized request.'});}
    if (!valid(payload)) return respond(400,{error:'Invalid chat messages.'});
    const {topic,followup} = resolveDemoTopic(payload.messages);
    if (!topic) return respond(200,{mode:'guided-demo',reply:offlineDemoReply(payload.messages)});
    if (enabled) {
      try {
        const response = await fetcher('https://generativelanguage.googleapis.com/v1beta/models/'+env.GEMINI_MODEL+':generateContent', {
          method:'POST', headers:{'Content-Type':'application/json','x-goog-api-key':env.GEMINI_API_KEY},
          body:JSON.stringify({systemInstruction:{parts:[{text:'You are explaining a fictional software portfolio demo. No medical advice, diagnosis or treatment. Do not invent capabilities. Speak naturally, as in a short chat. Use at most 60 words, no heading for a greeting, and at most three short bullet points if helpful. Ask one relevant follow-up question only from booking, appointment preparation, demo scope or payments. Never use HTML. Hosted bookings are fictional and stored in the browser. Payment is a labelled simulation or optional Stripe test checkout; never a real charge. There are no actual healthcare reservations. Do not request private data.'}]},
            contents:[{parts:[{text:topic.question+(followup?' Give one additional concise explanation about this fixed topic.':'')}]}],generationConfig:{maxOutputTokens:300,temperature:0.2}}),
          signal:AbortSignal.timeout(7000)
        });
        if (response.ok) {
          const result = await response.json();
          const reply = result?.candidates?.[0]?.content?.parts?.filter(p=>!p.thought && typeof p.text==='string').map(p=>p.text).join(' ').trim();
          if (reply && reply.length <= 800 && reply.split(/\s+/).length <= 100) return respond(200,{mode:'hosted-ai',reply});
        }
      } catch { /* No credentials, inputs or provider error body are logged. */ }
    }
    return respond(200,{mode:'guided-demo',reply:topic.reply});
  };
}
export default {fetch:createHostedChat()};
