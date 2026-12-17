import React, { useState } from 'react';
import { register, login, loginWithGoogle } from '../lib/firebaseAuth.js';

// Uses the ORIGINAL login.css and the same IDs/classes/layout as login.html.
export default function Login() {
  const [mode, setMode] = useState('signup');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  function finish(credential) {
    localStorage.setItem('userEmail', credential.user.email || '');
    window.location.assign('/');
  }
  async function submit(event) {
    event.preventDefault();
    setBusy(true); setError(''); setMessage('');
    try {
      const credential = mode === 'signup' ? await register(email, password) : await login(email, password);
      if (mode === 'signup') setMessage('Thank you for signing up! Please upload your vital information.');
      // Same destination as the original: homepage, then user can upload vitals.
      finish(credential);
    } catch (e) {
      setError(e?.message || 'Authentication failed. Please try again.');
    } finally { setBusy(false); }
  }
  async function google() {
    setBusy(true); setError('');
    try { finish(await loginWithGoogle()); }
    catch (e) { setError(e?.message || 'Google sign-in failed.'); }
    finally { setBusy(false); }
  }
  function switchMode(next) {
    setMode(next); setError(''); setMessage(''); setPassword('');
  }
  return <section id="login-container">
    <div id="login-box">
      <button id="back-button" type="button" aria-label="Go to homepage" onClick={() => window.location.assign('/')}>
        <i className="fa fa-home" style={{fontSize:24,color:'rgb(95, 95, 95)'}} aria-hidden="true" />
      </button>
      <h2>Welcome to Telemed</h2>
      <div id="form-options">
        <button id="signin-btn" type="button" className={mode === 'signup' ? 'active' : ''} onClick={() => switchMode('signup')}>Sign up</button>
        <button id="signup-btn" type="button" className={mode === 'signin' ? 'active' : ''} onClick={() => switchMode('signin')}>Sign In</button>
      </div>
      <div id={mode === 'signup' ? 'signin-form' : 'signup-form'}>
        <form onSubmit={submit}>
          {mode === 'signin' && <input type="text" placeholder="Full Name" aria-label="Full Name" value={fullName} onChange={e => setFullName(e.target.value)} />}
          <input type="email" placeholder="Email" aria-label="Email" required autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} />
          <input type="password" placeholder="Password" aria-label="Password" required minLength={6} autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} value={password} onChange={e => setPassword(e.target.value)} />
          <button type="submit" disabled={busy}>{busy ? 'Please wait...' : mode === 'signup' ? 'Sign up' : 'Sign In'}</button>
        </form>
        <div className="or-separator"><span>OR</span></div>
        <button id="googlesignin" type="button" onClick={google} disabled={busy}>
          <img src="/assets/images/googlelogo.webp" alt="" />{mode === 'signup' ? 'Sign in with Google' : 'Sign up with Google'}
        </button>
        {message && <div id="success-message" role="status" style={{color:'green'}}>{message}</div>}
        {error && <p role="alert" style={{color:'#a00',fontSize:'0.9rem', overflowWrap:'anywhere'}}>{error}</p>}
      </div>
    </div>
  </section>;
}
