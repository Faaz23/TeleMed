import React from 'react';
export default function HostedHome(){return <>
  <div id="container"><section id="Navbar"><ul id="navbar"><a href="/" id="logo"><img src="/assets/images/telelogo.jpeg" alt="TeleMed"/></a><a href="/" id="h"><li>Home</li></a><a href="/new_user_appointment.html" id="b"><li>Book Appointment</li></a><a href="/my_appointments.html"><li>My Appointments</li></a><a href="/symptom_analysis.html" id="s"><li>Symptom analysis</li></a><a href="/login.html"><li>Demo access</li></a></ul></section></div>
  <section id="MainBody"><div style={{background:'rgba(255,255,255,.92)',color:'#30223e',padding:'12px 18px',margin:'20px auto',maxWidth:760,borderRadius:8,textAlign:'center'}}>Portfolio demo · Fictional bookings only · No personal data or real charges</div><section id="link-boxes"><div className="link-box" id="upload-box"><a href="/login.html">Demo access</a></div><div className="link-box" id="book-appointment-box"><a href="/new_user_appointment.html">Book Appointment</a></div><div className="link-box" id="call-doctors-box"><a href="/my_appointments.html">My Appointments</a></div></section></section>
  <a className="chatbot-launcher" href="/chatbot.html" aria-label="Open TeleMed chatbot"><img src="/assets/images/chatbot-robot.png" alt=""/></a>
  <section id="footer"><footer><a href="/chatbot.html">TeleMed assistant</a></footer></section>
</>;}
