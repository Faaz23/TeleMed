import React from 'react';
import Navbar from '../components/Navbar.jsx';
import './hostedHome.css';
import {getDemoSession,signOutDemo} from '../lib/demoSession.js';

export default function HostedHome() {
  const [panel, setPanel] = React.useState(null);
  const [userEmail,setUserEmail] = React.useState(getDemoSession);
  function logout(){signOutDemo();setUserEmail('');setPanel(null);}
  const panelRef = React.useRef(null);
  React.useEffect(()=>{
    function refreshSession(){const email=getDemoSession();setUserEmail(email);if(!email)setPanel(null);}
    window.addEventListener('pageshow',refreshSession);
    return ()=>window.removeEventListener('pageshow',refreshSession);
  },[]);

  function togglePanel(name, event) {
    event.preventDefault();
    if ((name === 'booking'||name === 'upload') && !getDemoSession()) {
      window.alert('Please sign in to proceed.');
      window.location.assign('/login.html');
      return;
    }
    setPanel(current => current === name ? null : name);
  }
  React.useEffect(() => {
    if (panel) panelRef.current?.scrollIntoView({
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
      block: 'center'
    });
  }, [panel]);

  return <>
    <Navbar userEmail={userEmail} onLogout={logout} onUpload={event => togglePanel('upload', event)}
      onAppointment={event => togglePanel('booking', event)} />
    <section id="MainBody" className="hosted-home">
      <p className="hosted-home-notice">Portfolio demo · Fictional bookings only · No personal data or real charges</p>
      <section id="link-boxes">
        <div className="link-box" id="upload-box"><a href="#demo-panel" onClick={event => togglePanel('upload', event)}>Upload Data</a></div>
        <div className="link-box" id="book-appointment-box"><a href="#demo-panel" onClick={event => togglePanel('booking', event)}>Book Appointment</a></div>
        <div className="link-box" id="call-doctors-box"><a href="#demo-panel" onClick={event => togglePanel('call', event)}>Call Doctors</a></div>
      </section>
      {panel && <section id="demo-panel" className="hosted-home-panel" ref={panelRef}>
        {panel === 'booking' ? <div id="user-selection">
          <a className="appointments-selection-link" href="/my_appointments.html">My Appointments</a>
          <label><input type="radio" name="userType" value="new" onChange={() => { window.location.href = '/new_user_appointment.html'; }} /> New User</label>
          <label><input type="radio" name="userType" value="existing" onChange={() => { window.location.href = '/existing_user_appointment.html'; }} /> Existing User</label>
        </div> : panel === 'upload' ? <>
          <h2>Upload Data</h2>
          <p>For privacy, patient data uploads are disabled in this public demo.</p>
        </> : <>
          <h2>Call Doctors</h2>
          <p>Live doctor calls are disabled in this public demo. You can explore a fictional appointment instead.</p>
          <a className="appointments-selection-link" href="/new_user_appointment.html">Book Appointment</a>
        </>}
        <button type="button" onClick={() => setPanel(null)}>Close</button>
      </section>}
    </section>
    <a className="chatbot-launcher" href="/chatbot.html" aria-label="Open TeleMed chatbot">
      <img src="/assets/images/chatbot-robot.png" alt="" />
    </a>
    <section id="footer"><footer>
      <i className="fa fa-instagram" aria-hidden="true" id="ins" />
      <i className="fa fa-facebook" aria-hidden="true" id="fb" />
      <i className="fa fa-whatsapp" aria-hidden="true" id="ws" />
      <i className="twitter" aria-hidden="true" id="twi" />
    </footer></section>
  </>;
}
