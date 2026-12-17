import React from 'react';

export default function Navbar({ userEmail, onUpload, onAppointment, onLogout }) {
  const [dropdownOpen, setDropdownOpen] = React.useState(false);
  const letter = userEmail?.split('@')[0]?.charAt(0)?.toUpperCase() || '';
  return (
    <div id="container">
      <section id="Navbar">
        <ul id="navbar">
          <a href="/assets/images/telelogo.jpeg" id="logo"><img src="/assets/images/telelogo.jpeg" alt="Logo" /></a>
          <a href="#Home" id="h"><li>Home</li></a>
          <a href="#" id="navbar-upload-link" onClick={onUpload}><li>Upload Data</li></a>
          <a href="#Book Appointment" id="b" onClick={onAppointment}><li>Book Appointment</li></a>
          <a href="/symptom_analysis.html" id="s"><li>Symptom analysis</li></a>
          <a href="/login.html" style={userEmail ? {display: 'none'} : undefined}>
            <i className="fa fa-user" style={{fontSize: 36}} id="userlogo" />
            <span id="login-word">Login</span>
          </a>
          <span id="user-email-display" role="button" tabIndex={userEmail ? 0 : -1} aria-label="Account menu" aria-expanded={dropdownOpen} onKeyDown={e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setDropdownOpen(!dropdownOpen); } }} onClick={() => setDropdownOpen(!dropdownOpen)}
            style={userEmail ? { color:'white', backgroundColor:'#5279a8', borderRadius:'50%', width:30, height:30, display:'flex', justifyContent:'center', alignItems:'center', marginLeft:10 } : undefined}>
            {letter}
          </span>
        </ul>
      </section>
      {userEmail && dropdownOpen && <div id="user-dropdown" style={{display:'block'}}><p>{userEmail}</p><a className="appointments-menu-link" href="/my_appointments.html">My Appointments</a><button type="button" onClick={onLogout}>Logout</button></div>}
    </div>
  );
}
