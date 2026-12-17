import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
for (const kind of ['new','existing']) {
  test(`${kind} appointment page uses React and keeps original CSS`, () => {
    const html = read(`${kind}_user_appointment.html`);
    assert.match(html,/src\/appointmentMain\.jsx/);
    assert.match(html,/assets\/css\/appointment_styles\.css/);
    assert.match(html, new RegExp(`data-appointment-kind="${kind}"`));
    assert.ok(!existsSync(new URL(`../public/${kind}_user_appointment.html`,import.meta.url)));
  });
}
test('booking uses Firebase push and moves to payment only after success',()=>{
  const page=read('src/pages/Appointment.jsx');
  assert.match(page,/await saveAppointment\(kind/);
  assert.match(page,/window\.location\.assign\('\/payment\.html'\)/);
  assert.match(page,/auth\.currentUser/);
  assert.doesNotMatch(page,/fetch\(/);
});
test('all unconverted pages and original appointment styling preserved',()=>{
  for (const f of ['public/payment.html','chatbot.html','symptom_analysis.html','public/assets/css/appointment_styles.css','public/assets/images/bgimg.avif'])
    assert.ok(existsSync(new URL('../'+f,import.meta.url)),f);
});
