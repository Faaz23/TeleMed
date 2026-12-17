import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const app = readFileSync('src/App.jsx','utf8');
test('original page links preserved', () => {
  for (const page of ['new_user_appointment.html','existing_user_appointment.html','symptom_analysis.html','payment.html','chatbot.html'])
    assert.ok(existsSync(`${page.includes('appointment') || page === 'symptom_analysis.html' || page === 'chatbot.html' ? '' : 'public/'}${page}`), `Missing ${page}`);
});
test('React login page exists at project root', () => assert.ok(existsSync('login.html')));
test('original CSS and images retained', () => {
  assert.ok(existsSync('public/assets/css/styles.css'));
  assert.ok(existsSync('public/assets/images/bgimg.jpg'));
  assert.ok(existsSync('public/assets/images/TeleMed QR.png'));
});
test('React homepage includes original interaction IDs', () => {
  for (const id of ['MainBody','link-boxes','upload-box','book-appointment-box','call-doctors-box','qr-code-container','PatientVitals','upload-fields','book-appointment-fields','footer'])
    assert.ok(app.includes(`id="${id}"`), `Missing ${id}`);
});

test('Vite scans the React entry pages, not legacy pages', () => {
  const config = readFileSync('vite.config.js', 'utf8');
  for (const page of ['index.html','login.html','new_user_appointment.html','existing_user_appointment.html','symptom_analysis.html','chatbot.html']) assert.ok(config.includes(`'${page}'`),page);
});

test('all homepage static images exist', () => {
  const navbar = readFileSync('src/components/Navbar.jsx', 'utf8');
  const originalCss = readFileSync('public/assets/css/styles.css', 'utf8');
  for (const candidate of [...app.matchAll(/\/assets\/images\/([^"']+)/g), ...navbar.matchAll(/\/assets\/images\/([^"']+)/g)]) {
    assert.ok(existsSync(`public/assets/images/${candidate[1]}`), `Missing homepage image: ${candidate[1]}`);
  }
  assert.match(originalCss, /background-image:\s*url\('\.\.\/images\/bgimg\.jpg'\)/);
});
