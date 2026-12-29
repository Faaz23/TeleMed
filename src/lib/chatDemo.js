const topics = [
  { keys: ['hello', 'hi', 'hey', 'hello what can you help me with', 'what can you help me with'],
    question: 'Greet the visitor naturally in one or two short sentences. Ask whether they want to explore booking, payments or appointment preparation. Do not write an overview or heading.',
    reply: 'Hello! I can explain this TeleMed demo, how appointment booking works and how to prepare for a clinician appointment. Try “How do I book an appointment?” or “How can I prepare for an appointment?”' },
  { keys: ['how do i book an appointment', 'book appointment', 'how to book an appointment', 'can i book an appointment', 'how does booking work', 'booking'],
    question: 'Explain how fictional appointment booking is demonstrated in TeleMed, the hosted browser-local demo does not reserve appointments.',
    reply: 'Select Book Appointment, choose a fictional clinician and a future time, then confirm. Your example booking appears in My Appointments on this browser. No real appointment is reserved.' },
  { keys: ['how can i prepare for an appointment', 'appointment preparation', 'prepare for appointment', 'how to prepare for an appointment', 'what should i bring'],
    question: 'Give general, non-clinical tips for preparing questions for a clinician appointment.',
    reply: 'Before a clinician appointment, write down the questions you want to ask and bring relevant information directly to your clinician. Use this demo with fictional examples only; do not enter medical records or personal details here.' },
  { keys: ['is this real', 'what is telemed', 'about telemed', 'what is this', 'what can this app do'],
    question: 'Explain that TeleMed is a software engineering portfolio prototype, not a medical service.',
    reply: 'TeleMed is a portfolio prototype for exploring healthcare software workflows. It is not a medical service, and it does not provide diagnosis, treatment or actual reservations.' },
  { keys: ['how do payments work', 'payment', 'stripe', 'payments', 'how does payment work', 'can i pay online'],
    question: 'Explain the local Stripe sandbox demonstration, the hosted preview can use optional Stripe test checkout or a clearly labelled simulation.',
    reply: 'The demo shows a ₹100 fictional fee. Use the payment simulation or, when configured in the protected preview, Stripe test checkout. No real payment should be made.' }
];
const normalize = s => s.toLowerCase().trim().replace(/[?!.,]+/g,'').replace(/\s+/g,' ');

export function resolveDemoTopic(messages) {
  const payload = {messages};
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
  return {topic,followup};
}
export function offlineDemoReply(messages) {
  const {topic} = resolveDemoTopic(messages);
  return topic?.reply || 'The hosted portfolio demo supports predefined questions only. Please do not enter personal or medical details. Try “What is TeleMed?”, “How do I book an appointment?”, “How can I prepare for an appointment?” or “How do payments work?”. For urgent medical concerns, contact a qualified healthcare professional or local emergency services.';
}
