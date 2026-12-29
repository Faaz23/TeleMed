import React from 'react';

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
    try {
      const response = await fetch('/api/chat', {
        method:'POST', headers:{ 'Content-Type':'application/json' },
        body: JSON.stringify({messages:next.slice(-MAX_HISTORY)}), signal:abort.signal,
      });
      const body = await response.json().catch(() => { throw new Error('Chat service unavailable. Please try again later.'); });
      if (!response.ok) throw new Error(body.error || 'Chat service unavailable.');
      if (typeof body.reply !== 'string' || !body.reply.trim()) throw new Error('Empty response from the assistant.');
      setMessages(previous => [...previous, {role:'assistant', content:body.mode === 'guided-demo' ? 'Guided demo (not AI): ' + body.reply : body.mode === 'hosted-ai' ? 'Hosted AI: ' + body.reply : body.reply}]);
    } catch (reason) {
      if (reason.name !== 'AbortError') setError(reason.message === 'Failed to fetch' ? 'Cannot contact the chatbot API. If running locally, start the API server.' : reason.message);
    } finally { controller.current = null; setLoading(false); }
  }
  function reset() {
    controller.current?.abort();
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
        {messages.map((message, index) => <div key={index} className={`message ${message.role === 'user' ? 'user-message' : 'bot-message'}${darkMode ? ' dark-mode' : ''}`}>{message.content}</div>)}
        {loading && <div className="message bot-message bot-loading" role="status">Thinking…</div>}
        <div ref={messagesEnd} />
      </div>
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

