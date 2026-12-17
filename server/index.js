import { createPaymentHandler } from './payments.js';
import { createAppointmentsHandler } from './appointments.js';
import http from 'node:http';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

const host = '127.0.0.1';
const port = Number(process.env.TELEMED_API_PORT || 3001);
const ollamaUrl = 'http://127.0.0.1:11434/api/chat';
const model = process.env.OLLAMA_MODEL || 'llama3.2';
const systemPrompt = `You are a prototype TeleMed information assistant. Help explain general healthcare concepts and appointment preparation. Never claim to be a doctor, diagnose, prescribe, or give personalized treatment. If the user may be in immediate danger, urge them to call their local emergency service. Avoid requesting identifying details, patient records, or sensitive medical data. Be concise and acknowledge uncertainty.`;

export function validateChat(payload) {
  if (!payload || !Array.isArray(payload.messages) || payload.messages.length < 1 || payload.messages.length > 12) return false;
  return payload.messages.every(m => m && ['user','assistant'].includes(m.role) && typeof m.content === 'string' && m.content.length >= 1 && m.content.length <= 4000);
}

export function startServer() {
  const payment = createPaymentHandler();
  const appointments = createAppointmentsHandler({paymentFor:payment.paymentFor});
  const server = http.createServer(async (req, res) => {
    const send = (status, data) => { res.writeHead(status, {'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}); res.end(JSON.stringify(data)); };
    if (await appointments(req,send)) return;
    if (await payment(req,send)) return;
    if (req.url === '/api/health' && req.method === 'GET') return send(200, {ok:true, model});
    if (req.url !== '/api/chat' || req.method !== 'POST') return send(404, {error:'Not found'});
    let raw = '';
    try {
      for await (const chunk of req) {
        raw += chunk.toString();
        if (raw.length > 30000) return send(413, {error:'Request too large.'});
      }
      let payload;
      try { payload = JSON.parse(raw); } catch { return send(400, {error:'Invalid JSON.'}); }
      if (!validateChat(payload)) return send(400, {error:'Invalid chat messages.'});
      const upstream = await fetch(ollamaUrl, {
        method:'POST', headers:{'Content-Type':'application/json'},
        body:JSON.stringify({model, stream:false, messages:[{role:'system', content:systemPrompt}, ...payload.messages]}),
        signal:AbortSignal.timeout(180000)
      });
      if (!upstream.ok) {
        return send(502, {error:upstream.status === 404 ? `Ollama model "${model}" not found. Run: ollama pull ${model}` : 'Ollama failed to respond. Check the local model.'});
      }
      const result = await upstream.json();
      const reply = result?.message?.content;
      if (typeof reply !== 'string' || !reply.trim()) return send(502, {error:'The model returned an empty reply.'});
      return send(200, {reply:reply.slice(0,8000)});
    } catch (err) {
      return send(503, {error: err?.name === 'TimeoutError' ? 'Ollama timed out. Try again.' : 'Cannot reach Ollama on this computer. Install or start Ollama and pull the configured model.'});
    }
  });
  server.listen(port,host,() => console.log(`TeleMed chatbot API: http://${host}:${port}`));
  return server;
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) startServer();
