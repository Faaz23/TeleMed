import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
test('original login CSS, image and migrated appointment pages remain', () => {
  assert.ok(existsSync(new URL('../public/assets/css/login.css', import.meta.url)));
  assert.ok(existsSync(new URL('../public/assets/images/bgimg.avif', import.meta.url)));
  assert.ok(existsSync(new URL('../new_user_appointment.html', import.meta.url)));
  assert.ok(existsSync(new URL('../existing_user_appointment.html', import.meta.url)));
});
test('login uses React with existing CSS',()=> {
 assert.match(read('login.html'), /src\/loginMain\.jsx/);
 assert.match(read('login.html'), /assets\/css\/login\.css/);
 assert.match(read('src/pages/Login.jsx'), /loginWithGoogle/);
 assert.match(read('src/pages/Login.jsx'), /register\(email, password\)/);
 assert.match(read('src/pages/Login.jsx'), /login\(email, password\)/);
});
