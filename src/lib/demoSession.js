// Fictional account for the public portfolio only. Not production authentication.
export const demoEmail = 'demo@example.invalid';
export const demoPassword = 'telemed-demo';
const key = 'telemed-demo-session-v1';
const account = 'fictional-demo-account';
export function getDemoSession(storage = sessionStorage) {
  try { return storage.getItem(key) === account ? demoEmail : ''; }
  catch { return ''; }
}
export function signInDemo(email, password, storage = sessionStorage) {
  if (email !== demoEmail || password !== demoPassword) throw Error('Use the supplied fictional demo account.');
  storage.setItem(key, account);
  return demoEmail;
}
export function signOutDemo(storage = sessionStorage) { storage.removeItem(key); }
export function assertDemoSession(storage = sessionStorage) {
  if (!getDemoSession(storage)) throw Error('Please sign in before continuing.');
}
const protectedPaths = new Set(['/new_user_appointment.html','/existing_user_appointment.html','/my_appointments.html','/demo_payment.html']);
export function safeDemoReturn(value) {
  if (typeof value !== 'string'||!value.startsWith('/')||value.startsWith('//')) return '/';
  try {
    const url = new URL(value,'https://telemed.invalid');
    if (url.origin !== 'https://telemed.invalid'||!protectedPaths.has(url.pathname)) return '/';
    if (url.pathname === '/demo_payment.html') {
      const id=url.searchParams.get('id');
      return id && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id) ? url.pathname+'?id='+id : '/my_appointments.html';
    }
    return url.pathname;
  } catch { return '/'; }
}
export function requireDemoSession(loc = window.location, storage = sessionStorage) {
  if (getDemoSession(storage)) return true;
  loc.replace('/login.html?next='+encodeURIComponent(safeDemoReturn(loc.pathname+loc.search)));
  return false;
}
