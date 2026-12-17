import React from 'react';
import Navbar from './components/Navbar.jsx';
import { uploadVitals } from './lib/firebaseVitals.js';
import { auth } from './lib/firebaseClient.js';
import { onAuthStateChanged, signOut } from 'firebase/auth';

export default function App() {
  const [userEmail, setUserEmail] = React.useState(() => localStorage.getItem('userEmail') || '');
  const [uploadOpen, setUploadOpen] = React.useState(false);
  const [appointmentOpen, setAppointmentOpen] = React.useState(false);
  const [qrOpen, setQrOpen] = React.useState(false);
  const [saved, setSaved] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState('');
  const [vitals, setVitals] = React.useState({ temperature:'', weight:'', oxygen:'', bloodPressure:'' });
  const callBoxRef = React.useRef(null);
  const uploadRef = React.useRef(null);
  const appointmentRef = React.useRef(null);
  const [qrPosition, setQrPosition] = React.useState({});

  React.useEffect(() => onAuthStateChanged(auth, user => {
    setUserEmail(user?.email || '');
    if (!user) localStorage.removeItem('userEmail');
  }), []);
  async function logout() {
    try { await signOut(auth); localStorage.removeItem('userEmail'); setUserEmail(''); }
    catch { alert('Could not sign out. Please try again.'); }
  }

  function requireSignIn(event) {
    event?.preventDefault();
    if (!userEmail) { alert('Please sign in to proceed.'); return false; }
    return true;
  }
  function toggleUpload(e) {
    if (!requireSignIn(e)) return;
    setUploadOpen(open => !open);
    setAppointmentOpen(false);
  }
  function toggleAppointment(e) {
    if (!requireSignIn(e)) return;
    setAppointmentOpen(open => !open);
    setUploadOpen(false);
  }
  React.useEffect(() => {
    if (uploadOpen) uploadRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [uploadOpen]);
  React.useEffect(() => {
    if (appointmentOpen) appointmentRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [appointmentOpen]);
  function toggleQR(e) {
    e.preventDefault();
    if (!qrOpen && callBoxRef.current) {
      const box = callBoxRef.current;
      setQrPosition({ position:'absolute', top: box.offsetTop + box.offsetHeight + 10, left:box.offsetLeft, width:box.offsetWidth, zIndex:1000 });
    }
    setQrOpen(!qrOpen);
  }
  async function submitVitals(e) {
    e.preventDefault();
    if (!requireSignIn()) return;
    if (Object.values(vitals).some(v => !v.trim())) { alert('Please fill in all the fields.'); return; }
    setSaving(true); setError('');
    try {
      await uploadVitals({ userEmail, ...vitals });
      setSaved(true); setVitals({temperature:'', weight:'', oxygen:'', bloodPressure:''});
      window.setTimeout(() => setSaved(false), 3000);
    } catch (err) {
      setError('Could not upload data. Please check Firebase configuration and database permissions.');
      console.error(err);
    } finally { setSaving(false); }
  }
  function updateVital(field, value) { setVitals(prev => ({...prev, [field]:value})); }

  return <>
    <Navbar userEmail={userEmail} onUpload={toggleUpload} onAppointment={toggleAppointment}
      onLogout={logout} />
    <section id="MainBody">
      <section id="link-boxes">
        <div className="link-box" id="upload-box"><a href="#" onClick={toggleUpload}>Upload Data</a></div>
        <div className="link-box" id="book-appointment-box"><a href="#" onClick={toggleAppointment}>Book Appointment</a></div>
        <div className="link-box" id="call-doctors-box" ref={callBoxRef}><a href="#" onClick={toggleQR}>Call Doctors</a></div>
      </section>
      <div id="qr-code-container" style={qrOpen ? qrPosition : {display:'none'}}>
        {qrOpen && <div style={{display:'flex', alignItems:'center', backgroundColor:'white', padding:20, borderRadius:10, width:'100%', height:160, overflowY:'hidden'}}>
          <p style={{marginRight:20}}>Scan the QR code to call doctors</p>
          <img src="/assets/images/TeleMed QR.png" alt="QR Code to Call Doctors" style={{width:200, height:180}} />
        </div>}
      </div>
      <form id="PatientVitals" onSubmit={submitVitals}>
        <section id="upload-fields" ref={uploadRef} style={{opacity:1,transform:'none',display:uploadOpen ? 'flex' : 'none'}}>
          {!saved && <>
            <div className="field-container"><label htmlFor="body-temp">Temperature(°F):</label><input type="text" id="body-temp" name="body-temp" required value={vitals.temperature} onChange={e => updateVital('temperature',e.target.value)} /></div>
            <div className="field-container"><label htmlFor="weight">Current Weight:</label><input type="text" id="weight" name="weight" required value={vitals.weight} onChange={e => updateVital('weight',e.target.value)} /></div>
            <div className="field-container"><label htmlFor="oxygen">Oxygen Level:</label><input type="text" id="oxygen" name="oxygen" required value={vitals.oxygen} onChange={e => updateVital('oxygen',e.target.value)} /></div>
            <div className="field-container"><label htmlFor="blood-pressure">Blood Pressure:</label><input type="text" id="blood-pressure" name="blood-pressure" required value={vitals.bloodPressure} onChange={e => updateVital('bloodPressure',e.target.value)} /></div>
            <button type="submit" id="submit" disabled={saving}>{saving ? 'Saving...' : 'Submit'}</button><br />
          </>}
          <div id="success-message" style={{display:saved ? 'block' : 'none', color:'green'}}>Data Upload successful!</div>
          {error && <p role="alert" style={{color:'#a00'}}>{error}</p>}
        </section>
      </form>
      <section id="book-appointment-fields" ref={appointmentRef} style={{display:appointmentOpen ? 'block':'none'}}>
        <div id="user-selection" style={{textAlign:'center', marginBottom:20}}>
          <a className="appointments-selection-link" href="/my_appointments.html">My Appointments</a>
          <label><input type="radio" name="userType" value="new" onChange={() => {window.location.href='/new_user_appointment.html';}} /> New User</label>
          <label><input type="radio" name="userType" value="existing" onChange={() => {window.location.href='/existing_user_appointment.html';}} /> Existing User</label>
        </div>
      </section>
    </section>
    <a className="chatbot-launcher" href="/chatbot.html" aria-label="Open TeleMed chatbot">
      <img src="/assets/images/chatbot-robot.png" alt="" />
    </a>
    <section id="footer"><footer>
      <a href="#"><i className="fa fa-instagram" aria-hidden="true" id="ins" /></a>
      <a href="#"><i className="fa fa-facebook" aria-hidden="true" id="fb" /></a>
      <a href="#"><i className="fa fa-whatsapp" aria-hidden="true" id="ws" /></a>
      <a href="#"><i className="twitter" aria-hidden="true" id="twi" /></a>
    </footer></section>
  </>;
}
