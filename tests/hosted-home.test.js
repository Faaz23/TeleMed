import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const home = readFileSync('src/pages/HostedHome.jsx', 'utf8');
const css = readFileSync('src/pages/hostedHome.css', 'utf8');
test('hosted homepage reuses the original navbar, labels, cards and footer', () => {
  assert.match(home, /<Navbar userEmail=\{userEmail\}/);
  for (const [id,label] of [['upload-box','Upload Data'],['book-appointment-box','Book Appointment'],['call-doctors-box','Call Doctors']]) {
    assert.match(home, new RegExp('id="'+id+'".*>'+label+'</a>'));
  }
  for(const id of ['ins','fb','ws','twi']) assert.ok(home.includes('id="'+id+'"'));
});
test('hosted homepage keeps booking routes and avoids live clinical integrations', () => {
  for (const url of ['/new_user_appointment.html','/existing_user_appointment.html','/my_appointments.html','/chatbot.html']) assert.ok(home.includes(url));
  assert.doesNotMatch(home, /firebase|uploadVitals|TeleMed QR\.png|letsconnect/i);
  assert.match(home, /patient data uploads are disabled/);
  assert.match(home, /Live doctor calls are disabled/);
  assert.match(css, /top: calc\(10vh \+ 12px\)/);
});
