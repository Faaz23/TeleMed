import React, { useEffect, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from '../lib/firebaseClient.js';

const labels = {paid:'Paid',unpaid:'Unpaid',pending:'Pending',expired:'Expired',unknown:'Status unavailable','not-recorded':'No payment record'};
function dateLabel(value) {
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? 'Date unavailable' : d.toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'});
}
export default function MyAppointments() {
  const [user,setUser] = useState(undefined);
  const [appointments,setAppointments] = useState([]);
  const [filter,setFilter] = useState('all');
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState('');
  const [revision,setRevision] = useState(0);
  useEffect(() => onAuthStateChanged(auth,setUser),[]);
  useEffect(() => {
    setAppointments([]); setError('');
    if (!user) {setBusy(false);return;}
    const abort = new AbortController();
    setBusy(true);
    (async()=>{
      try {
        const token = await user.getIdToken();
        const response = await fetch('/api/appointments',{headers:{Authorization:'Bearer '+token},signal:abort.signal,cache:'no-store'});
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Could not load appointments.');
        if (!abort.signal.aborted) setAppointments(data.appointments || []);
      } catch(e) {
        if (!abort.signal.aborted) setError(e.message === 'Failed to fetch' ? 'Cannot contact the TeleMed API. Start the project with npm run start.' : e.message);
      } finally { if (!abort.signal.aborted) setBusy(false); }
    })();
    return ()=>abort.abort();
  },[user,revision]);
  const now = Date.now();
  const shown = appointments.filter(a => filter === 'all' || (filter === 'upcoming' ? Date.parse(a.dateTime) >= now : Date.parse(a.dateTime) < now));
  return <div className="appointments-page">
    <header className="appointments-header"><a href="/" className="appointments-brand"><img src="/assets/images/telelogo.jpeg" alt="" /> TeleMed</a><a href="/">← Home</a></header>
    <main className="appointments-main">
      <div className="appointments-title"><div><h1>My Appointments</h1><p>View your bookings and payment status.</p></div><a className="appointments-button" href="/">Book appointment</a></div>
      {user === undefined ? <p role="status">Checking your sign-in…</p> : !user ? <section className="appointments-empty"><h2>Sign in to view your appointments</h2><a className="appointments-button" href="/login.html">Sign in</a></section> :
        <>
          <div className="appointments-toolbar"><div className="appointment-tabs" aria-label="Filter appointments">{['all','upcoming','past'].map(f=><button type="button" aria-pressed={filter===f} key={f} onClick={()=>setFilter(f)}>{f[0].toUpperCase()+f.slice(1)}</button>)}</div><button className="appointments-refresh" onClick={()=>setRevision(n=>n+1)} disabled={busy}>Refresh</button></div>
          {busy ? <p role="status">Loading your appointments…</p> : error ? <section className="appointments-empty" role="alert"><p>{error}</p><button className="appointments-button" onClick={()=>setRevision(n=>n+1)}>Try again</button></section> : !shown.length ? <section className="appointments-empty"><h2>No {filter==='all'?'':filter+' '}appointments</h2><p>{filter==='all'?'Your bookings will appear here.':'Try another filter.'}</p></section> :
            <div className="appointment-list">{shown.map(a=><article className="appointment-card" key={a.kind+'/'+a.id}>
              <div className="appointment-card-top"><div><h2>{a.doctor || 'Doctor not specified'}</h2><p>{a.speciality || 'Consultation'}</p></div><span className={'payment-badge '+(a.payment.status==='paid'?'is-paid':'')}>{labels[a.payment.status] || 'Unknown'}</span></div>
              <dl><div><dt>Date & time</dt><dd>{dateLabel(a.dateTime)}</dd></div><div><dt>Communication</dt><dd>{a.communication || 'Not specified'}</dd></div><div><dt>Booking reference</dt><dd className="booking-ref">{a.id}</dd></div></dl>
              {a.payment.id && <a className="appointment-payment-link" href={'/payment.html?id='+encodeURIComponent(a.payment.id)}>{a.payment.status==='paid'?'View payment':'View / continue payment'} →</a>}
            </article>)}</div>}
          <p className="appointments-note">Payment status is linked to test transactions recorded on this computer. Past bookings without a local record are marked separately.</p>
        </>}
    </main>
  </div>;
}
