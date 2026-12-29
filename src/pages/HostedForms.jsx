import React, {useState} from 'react';
import {demoEmail,demoPassword,signInDemo,safeDemoReturn,requireDemoSession} from '../lib/demoSession.js';
import {specialties,doctors,makeBooking,saveSignedInBooking} from '../lib/hostedDemo.js';

// Same structure and original CSS as Login.jsx; no Firebase or personal credentials.
export function DemoLogin() {
  const [mode,setMode]=useState('signup');
  const [error,setError]=useState('');
  function submit(event) {
    event.preventDefault();
    try {
      signInDemo(demoEmail,demoPassword);
      window.location.assign(safeDemoReturn(new URLSearchParams(location.search).get('next')));
    } catch(e) {setError(e.message);}
  }
  return <section id="login-container">
    <div id="login-box">
      <button id="back-button" type="button" aria-label="Go to homepage" onClick={()=>location.assign('/')}><i className="fa fa-home" style={{fontSize:24,color:'rgb(95, 95, 95)'}} aria-hidden="true"/></button>
      <h2>Welcome to Telemed</h2>
      <div id="form-options">
        <button id="signin-btn" type="button" className={mode==='signup'?'active':''} onClick={()=>setMode('signup')}>Sign up</button>
        <button id="signup-btn" type="button" className={mode==='signin'?'active':''} onClick={()=>setMode('signin')}>Sign In</button>
      </div>
      <div id={mode==='signup'?'signin-form':'signup-form'}>
        <p style={{fontSize:14,color:'#555'}}>Public demo: use this prefilled fictional account. No real credentials or Firebase connection.</p>
        <form onSubmit={submit}>
          {mode==='signin'&&<input type="text" aria-label="Full Name" value="Demo User" readOnly/>}
          <input type="email" placeholder="Email" aria-label="Email" value={demoEmail} readOnly autoComplete="off"/>
          <input type="password" placeholder="Password" aria-label="Password" value={demoPassword} readOnly autoComplete="off"/>
          <button type="submit">{mode==='signup'?'Sign up':'Sign In'}</button>
        </form>
        <div className="or-separator"><span>OR</span></div>
        <button id="googlesignin" type="button" disabled title="Google sign-in is available only in the local Firebase version"><img src="/assets/images/googlelogo.webp" alt=""/>Sign in with Google</button>
        <p style={{fontSize:12,color:'#555'}}>Google sign-in is disabled in this public demo.</p>
        {error&&<p role="alert" style={{color:'#a00',fontSize:14}}>{error}</p>}
      </div>
    </div>
  </section>;
}

// Original appointment wrappers, field order, controls and styles. Personal fields
// are fixed sample values, and file input is disabled in the public demo.
export function DemoBooking({kind='new'}) {
  const isNew=kind==='new';
  const [error,setError]=useState('');
  function submit(e) {
    e.preventDefault();
    if(!requireDemoSession()) return;
    try {
      if(!e.currentTarget.reportValidity())return;
      const booking=makeBooking(Object.fromEntries(new FormData(e.currentTarget)),kind);
      saveSignedInBooking(booking);
      location.assign('/demo_payment.html?id='+booking.id);
    } catch(e) {setError(e.message);}
  }
  const form=<form id={isNew?'newAppointmentForm':'existingAppointmentForm'} onSubmit={submit}>
    <p style={{fontSize:14,color:'#555'}}>Fictional booking only. Personal fields are filled with sample data.</p>
    <div className="form-group"><label htmlFor="name">Name:</label><input type="text" id="name" name="name" value="Demo User" readOnly/></div>
    {isNew&&<div className="form-group"><label>Gender:</label><br/>{['male','female','other'].map(g=><label key={g}><input type="radio" name="gender" value={g} defaultChecked={g==='other'} disabled/> {g[0].toUpperCase()+g.slice(1)}</label>)}</div>}
    <div className="form-group"><label htmlFor="phone">Phone Number:</label><input type="tel" id="phone" name="phone" value="0000000000" readOnly/></div>
    <div className="form-group"><label htmlFor="email">Email:</label><input type="email" id="email" name="email" value={demoEmail} readOnly/></div>
    <div className="form-group"><label htmlFor="speciality">Speciality:</label><select id="speciality" name="speciality" required defaultValue=""><option value="">Select Speciality</option>{specialties.map(s=><option key={s}>{s}</option>)}</select></div>
    <div className="form-group"><label htmlFor="doctor">Doctor:</label><select id="doctor" name="doctor" required defaultValue=""><option value="">Select Doctor</option>{doctors.map(d=><option key={d}>{d}</option>)}</select></div>
    <div className="form-group"><label htmlFor="reason">Reason for Consultation:</label><textarea id="reason" name="reason" value="Fictional consultation example" readOnly/></div>
    <div className="form-group"><label htmlFor="dateTime">Date and Time:</label><input type="datetime-local" id="dateTime" name="dateTime" required/></div>
    <div className="form-group"><label>Preferred Communication:</label><br/>{[['video','Video (Highly Recommended)'],['audio','Audio'],['chat','Chat']].map(([value,label])=><label key={value}><input type="radio" name="communication" value={value} required/> {label}</label>)}</div>
    <div className="form-group"><label htmlFor="file">{isNew?'Upload File (Optional):':'Recent Medical prescription:'}</label><input type="file" id="file" name="file" disabled title="Medical file uploads are disabled in the public demo"/>{!isNew&&<><br/><br/></>}</div>
    <div className="form-group"><label><input type="checkbox" id="consent" name="consent" required/> I understand this creates a fictional booking only.</label></div>
    <button type="submit" id="bookAppointment">Book Appointment</button>
    {error&&<div id="errorMessage" role="alert" style={{color:'red'}}>{error}</div>}
  </form>;
  return <div id="container">
    <section id="Navbar"><ul id="navbar"><a href="/assets/images/telelogo.jpeg" id="logo"><img src="/assets/images/telelogo.jpeg" alt="Logo"/></a><a href="/" id="homeButton"><i className="fa fa-home" aria-hidden="true"/></a></ul></section>
    <div id="login-box">
      <button id="back-button" type="button" aria-label="Go to homepage" onClick={()=>location.assign('/')}><i className="fa fa-home" style={{fontSize:24}} aria-hidden="true"/></button>
      <section id="MainBody">{isNew?<div className="appointment-container">{form}</div>:form}</section>
    </div>
  </div>;
}
