import React from 'react';
import { chatBlocks, inlineParts } from '../lib/chatFormatting.js';
import { offlineDemoReply } from '../lib/chatDemo.js';

function Inline({text}) {
  return inlineParts(text).map((part,i) => {
    const Tag = ['strong','em','code'].includes(part.type) ? part.type : React.Fragment;
    return <Tag key={i}>{part.text}</Tag>;
  });
}
function AssistantMessage({message}) {
  return <>
    {message.mode && <span className="chat-mode">{message.mode === 'hosted-ai' ? 'Hosted AI' : message.mode === 'offline-guide' ? 'Offline guide · AI unavailable' : 'Guided demo · not AI'}</span>}
    <div className="chat-markdown">{chatBlocks(message.content).map((block,i) => {
      if (block.type === 'ul' || block.type === 'ol') {
        const Tag = block.type;
        return <Tag key={i}>{block.items.map((item,j)=><li key={j}><Inline text={item}/></li>)}</Tag>;
      }
      const Tag = block.type === 'heading' ? 'h3' : 'p';
      return <Tag key={i}><Inline text={block.text}/></Tag>;
    })}</div>
  </>;
}
const suggestions = ['What is TeleMed?', 'How do I book an appointment?', 'How can I prepare for an appointment?', 'How do payments work?'];

const initial = [{ role: 'assistant', content: 'Hello! I am the TeleMed Consultant Manager. I can offer general health information and help you prepare questions for a clinician. I cannot diagnose or prescribe.' }];
const MAX_HISTORY = 12;
export default function Chatbot() {
  const [messages, setMessages] = React.useState(initial);
  const [draft, setDraft] = React.useState('');
  const [loading, setLoading] = React.useState(false);
  const [darkMode, setDarkMode] = React.useState(false);
  const [error, setError] = React.useState('');
  const messagesEnd = React.useRef(null);
  const controller = React.useRef(null);
  React.useEffect(() => { messagesEnd.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages, loading]);
  React.useEffect(() => () => controller.current?.abort(), []);
  async function send(event) {
    event.preventDefault();
    const content = draft.trim();
    if (!content || loading) return;
    if (content.length > 2000) { setError('Please keep messages below 2,000 characters.'); return; }
    const next = [...messages, {role:'user', content}];
    setMessages(next); setDraft(''); setError(''); setLoading(true);
    const abort = new AbortController(); controller.current = abort;
    const hosted = window.location.hostname.endsWith('.vercel.app') || messages.some(m=>m.mode);
    const deadline = hosted ? setTimeout(()=>abort.abort(new DOMException('Chat service timed out','TimeoutError')),15000) : null;
    try {
      const response = await fetch('/api/chat', {
        method:'POST', headers:{ 'Content-Type':'application/json' },
        body: JSON.stringify({messages:next.slice(-MAX_HISTORY).map(({role,content})=>({role,content}))}), signal:abort.signal,
      });
      const body = await response.json().catch(() => { throw new Error('Chat service unavailable. Please try again later.'); });
      if (!response.ok) throw new Error(body.error || 'Chat service unavailable.');
      if (typeof body.reply !== 'string' || !body.reply.trim()) throw new Error('Empty response from the assistant.');
      if (controller.current !== abort) return;
      setMessages(previous => [...previous, {role:'assistant', content:body.reply, mode:['guided-demo','hosted-ai'].includes(body.mode) ? body.mode : undefined}]);
    } catch (reason) {
      if (controller.current === abort && reason.name !== 'AbortError') {
        if (hosted) {
          setMessages(previous=>[...previous,{role:'assistant',content:offlineDemoReply(next),mode:'offline-guide'}]);
        } else {
          setError(reason.message === 'Failed to fetch' ? 'Cannot contact the chatbot API. If running locally, start the API server.' : reason.message);
          setDraft(content);
        }
      }
    } finally { if (deadline !== null) clearTimeout(deadline); if (controller.current === abort) { controller.current = null; setLoading(false); } }
  }
  function reset() {
    controller.current?.abort(); controller.current = null;
    setMessages(initial); setDraft(''); setError(''); setLoading(false);
  }
  return <div className={darkMode ? 'chatbot-page dark-mode' : 'chatbot-page'}>
    <a className="home-link" href="/">← Home</a>
    <img className="chatbot-illustration" src="/assets/images/chatbot-robot.png" alt="TeleMed assistant illustration" />
    <main className={darkMode ? 'chat-container dark-mode' : 'chat-container'} aria-label="TeleMed chat">
      <div className={darkMode ? 'chat-header dark-mode' : 'chat-header'}>TeleMed Consultant Manager
        <button type="button" className="theme-toggle" aria-label="Toggle dark mode" onClick={() => setDarkMode(!darkMode)}>{darkMode ? '☀️' : '🌙'}</button>
      </div>
      <div className={darkMode ? 'chat-body dark-mode' : 'chat-body'} aria-live="polite" aria-relevant="additions text">
        {messages.map((message, index) => <div key={index} className={`message ${message.role === 'user' ? 'user-message' : 'bot-message'}${darkMode ? ' dark-mode' : ''}`}>{message.role === 'assistant' ? <AssistantMessage message={message}/> : message.content}</div>)}
        {loading && <div className="message bot-message bot-loading" role="status">Thinking…</div>}
        <div ref={messagesEnd} />
      </div>
      {!loading && messages.some(m=>m.mode) && <div className="chat-suggestions" aria-label="Suggested demo questions">{suggestions.map(question=><button type="button" key={question} onClick={()=>setDraft(question)}>{question}</button>)}</div>}
      {error && <p className="chat-error" role="alert">{error}</p>}
      <form className={darkMode ? 'chat-footer dark-mode' : 'chat-footer'} onSubmit={send}>
        <input aria-label="Your message" placeholder="Type your message..." value={draft} maxLength={2000} onChange={event => setDraft(event.target.value)} disabled={loading} />
        <button type="submit" disabled={loading || !draft.trim()}>{loading ? 'Wait…' : 'Send'}</button>
      </form>
      <p className="chat-disclaimer">Educational assistant only · Do not enter real patient information · For emergencies, contact local emergency services.</p>
    </main>
    <button className="reset-button" type="button" onClick={reset} aria-label="Clear conversation">Reset</button>
  </div>;
}

