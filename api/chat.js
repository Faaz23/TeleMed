const topics = [
  { keys: ['hello', 'hi', 'hey', 'hello what can you help me with', 'what can you help me with'],
    question: 'Greet the visitor naturally in one or two short sentences. Ask whether they want to explore booking, payments or appointment preparation. Do not write an overview or heading.',
    reply: 'Hello! I can explain this TeleMed demo, how appointment booking works and how to prepare for a clinician appointment. Try “How do I book an appointment?” or “How can I prepare for an appointment?”' },
  { keys: ['how do i book an appointment', 'book appointment', 'how to book an appointment', 'can i book an appointment', 'how does booking work', 'booking'],
    question: 'Explain how fictional appointment booking is demonstrated in TeleMed, without claiming the hosted booking backend is available.',
    reply: 'TeleMed demonstrates an appointment form, a sign-in flow and an appointment dashboard. The hosted booking service is not yet verified. Do not enter real patient details; use the local setup for a complete sandbox booking test.' },
  { keys: ['how can i prepare for an appointment', 'appointment preparation', 'prepare for appointment', 'how to prepare for an appointment', 'what should i bring'],
    question: 'Give general, non-clinical tips for preparing questions for a clinician appointment.',
    reply: 'Before a clinician appointment, write down the questions you want to ask and bring relevant information directly to your clinician. Use this demo with fictional examples only; do not enter medical records or personal details here.' },
  { keys: ['is this real', 'what is telemed', 'about telemed', 'what is this', 'what can this app do'],
    question: 'Explain that TeleMed is a software engineering portfolio prototype, not a medical service.',
    reply: 'TeleMed is a portfolio prototype for exploring healthcare software workflows. It is not a medical service, and it does not provide diagnosis, treatment or actual reservations.' },
  { keys: ['how do payments work', 'payment', 'stripe', 'payments', 'how does payment work', 'can i pay online'],
    question: 'Explain the local Stripe sandbox demonstration, without claiming hosted payments work.',
    reply: 'The local TeleMed prototype uses Stripe test checkout to demonstrate a consultation fee. Hosted payments are not enabled in this preview. No real payment should be made.' }
];
const normalize = s => s.toLowerCase().trim().replace(/[?!.,]+/g,'').replace(/\s+/g,' ');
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
    const latest = normalize(payload.messages.at(-1).content);
    let topic = topics.find(t=>t.keys.includes(latest));
    const followup = ['tell me more','can you explain more','what else','how does that work','more details'].includes(latest);
    if (!topic && followup) {
      // Only a previously recognized topic may reach the provider, never raw history.
      for (const previous of payload.messages.slice(0,-1).reverse()) {
        if (previous.role !== 'user') continue;
        topic = topics.find(t=>t.keys.includes(normalize(previous.content)));
        if (topic) break;
        // An unknown intervening user question must not silently reuse an older topic.
        if (!['tell me more','can you explain more','what else','how does that work','more details'].includes(normalize(previous.content))) break;
      }
    }
    if (!topic) return respond(200,{mode:'guided-demo',reply:'The hosted portfolio demo supports predefined questions only. Please do not enter personal or medical details. Try “What is TeleMed?”, “How do I book an appointment?”, “How can I prepare for an appointment?” or “How do payments work?”. For urgent medical concerns, contact a qualified healthcare professional or local emergency services.'});
    if (enabled) {
      try {
        const response = await fetcher('https://generativelanguage.googleapis.com/v1beta/models/'+env.GEMINI_MODEL+':generateContent', {
          method:'POST', headers:{'Content-Type':'application/json','x-goog-api-key':env.GEMINI_API_KEY},
          body:JSON.stringify({systemInstruction:{parts:[{text:'You are explaining a fictional software portfolio demo. No medical advice, diagnosis or treatment. Do not invent capabilities. Speak naturally, as in a short chat. Use at most 60 words, no heading for a greeting, and at most three short bullet points if helpful. Ask one relevant follow-up question if useful. Never use HTML. The hosted booking and payment backends are not enabled. Do not request private data.'}]},
            contents:[{parts:[{text:topic.question+(followup?' Give one additional concise explanation about this fixed topic.':'')}]}],generationConfig:{maxOutputTokens:300,temperature:0.2}}),
          signal:AbortSignal.timeout(12000)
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
