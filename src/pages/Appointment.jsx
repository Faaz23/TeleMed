import React, { useState } from 'react';
import { auth, saveAppointment } from '../lib/firebaseClient.js';

const specialties = ['Cardiology','Dermatology','Neurology','Pediatrics'];
const doctors = ['Dr.Senthil Kumar','Dr.Arularasan','Dr.Andrew Mathews'];

// Keep the original HTML IDs, wrapper hierarchy, field order and CSS class names.
export default function Appointment({ kind }) {
  const isNew = kind === 'new';
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  async function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    if (!form.reportValidity()) return;
    const data = new FormData(form);
    const chosenFile = data.get('file');
    // Firebase Realtime Database stores appointment metadata, NOT file contents.
    // Do not falsely imply that an uploaded medical record has been saved.
    if (chosenFile instanceof File && chosenFile.size > 0) {
      setError('Medical file upload is not available yet. Please clear the selected file to book without an attachment.');
      return;
    }
    if (!data.get('communication') || data.get('consent') !== 'on') {
      setError('Please choose a communication method and confirm your consent.');
      return;
    }
    const payload = Object.fromEntries(['name','phone','email','speciality','doctor','reason','dateTime','communication'].map(k => [k, String(data.get(k) || '').trim()]));
    if (Object.values(payload).some(x => !x)) { setError('Please complete every required field.'); return; }
    if (new Date(payload.dateTime).getTime() <= Date.now()) { setError('Please choose a future appointment time.'); return; }
    if (isNew) payload.gender = String(data.get('gender') || '');
    else payload.userEmail = auth.currentUser?.email || localStorage.getItem('userEmail') || null;
    if (isNew && !payload.gender) { setError('Please choose a gender.'); return; }
    if (payload.email.length > 254 || payload.reason.length > 2000) { setError('Please shorten your details.'); return; }
    await auth.authStateReady();
    if (!auth.currentUser) {
      setError('Please sign in again before booking an appointment.'); return;
    }
    setBusy(true); setError(''); setSuccess(false);
    try {
      const saved = await saveAppointment(kind, { ...payload, consent: true, userId: auth.currentUser.uid });
      setSuccess(true);
      // SMS intentionally disabled: the previous endpoints were unsafe/unconfigured.
      window.alert('Appointment booked successfully!');
      sessionStorage.setItem('telemedPendingPayment', JSON.stringify({kind, appointmentId:saved.key}));
      window.location.assign('/payment.html');
    } catch (err) {
      console.error('Appointment could not be saved:', err);
      setError('Could not book the appointment. Check your connection and Firebase Database rules.');
    } finally { setBusy(false); }
  }
  return <div id="container">
    <section id="Navbar"><ul id="navbar">
      <a href="/assets/images/telelogo.jpeg" id="logo"><img src="/assets/images/telelogo.jpeg" alt="Logo" /></a>
      <a href="/" id="homeButton"><i className="fa fa-home" aria-hidden="true" /></a>
    </ul></section>
    <div id="login-box">
      <button id="back-button" type="button" aria-label="Go to homepage" onClick={() => window.location.assign('/')}>
        <i className="fa fa-home" style={{fontSize:24}} aria-hidden="true" />
      </button>
      <section id="MainBody">
        {isNew && <div className="appointment-container">
          <AppointmentForm isNew submit={submit} busy={busy} success={success} error={error} />
        </div>}
        {!isNew && <AppointmentForm isNew={false} submit={submit} busy={busy} success={success} error={error} />}
      </section>
    </div>
  </div>;
}

function AppointmentForm({ isNew, submit, busy, success, error }) {
  return <form id={isNew ? 'newAppointmentForm' : 'existingAppointmentForm'} onSubmit={submit}>
    <div className="form-group"><label htmlFor="name">Name:</label><input type="text" id="name" name="name" maxLength={100} required /></div>
    {isNew && <div className="form-group"><label>Gender:</label><br />
      {['male','female','other'].map(g => <label key={g}><input type="radio" name="gender" value={g} required /> {g[0].toUpperCase()+g.slice(1)}</label>)}
    </div>}
    <div className="form-group"><label htmlFor="phone">Phone Number:</label><input type="tel" id="phone" name="phone" required /></div>
    <div className="form-group"><label htmlFor="email">Email:</label><input type="email" id="email" name="email" maxLength={254} required /></div>
    <div className="form-group"><label htmlFor="speciality">Speciality:</label><select id="speciality" name="speciality" required><option value="">Select Speciality</option>{specialties.map(s => <option value={s} key={s}>{s}</option>)}</select></div>
    <div className="form-group"><label htmlFor="doctor">Doctor:</label><select id="doctor" name="doctor" required><option value="">Select Doctor</option>{doctors.map(d => <option value={d} key={d}>{d}</option>)}</select></div>
    <div className="form-group"><label htmlFor="reason">Reason for Consultation:</label><textarea id="reason" name="reason" maxLength={2000} required /></div>
    <div className="form-group"><label htmlFor="dateTime">Date and Time:</label><input type="datetime-local" id="dateTime" name="dateTime" required /></div>
    <div className="form-group"><label>Preferred Communication:</label><br />
      {[['video','Video (Highly Recommended)'],['audio','Audio'],['chat','Chat']].map(([value,label]) => <label key={value}><input type="radio" name="communication" value={value} required /> {label}</label>)}
    </div>
    <div className="form-group"><label htmlFor="file">{isNew ? 'Upload File (Optional):' : 'Recent Medical prescription:'}</label><input type="file" id="file" name="file" />{!isNew && <><br /><br /></>}</div>
    <div className="form-group"><label><input type="checkbox" id="consent" name="consent" required />{isNew ? 'I declare the information is true and accurate' : ' I declare the information is true and accurate'}</label></div>
    <button type="submit" id="bookAppointment" disabled={busy}>{busy ? 'Booking...' : 'Book Appointment'}</button>
    {isNew && <div id="successMessage" style={{display:success ? 'block':'none',color:'green'}}>Appointment Booked Successfully!</div>}
    {error && <div id="errorMessage" role="alert" style={{color:'red'}}>{error}</div>}
  </form>;
}
