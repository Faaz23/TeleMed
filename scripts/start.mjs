import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join, resolve, delimiter } from 'node:path';
import { fileURLToPath } from 'node:url';
import { setTimeout as sleep } from 'node:timers/promises';

const root = fileURLToPath(new URL('../', import.meta.url));
process.chdir(root);
// Node 22+ supports loading local secrets without an extra dependency.
if (existsSync('.env')) process.loadEnvFile('.env');
const env = { ...process.env, TELEMED_API_PORT: '3001', TELEMED_ORIGIN: 'http://localhost:5173' };
const model = env.OLLAMA_MODEL || 'llama3.2';
const { STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET, TWILIO_AUTH_TOKEN, TWILIO_ACCOUNT_SID, ...publicEnv } = env;
const children = new Set();
let stopping = false;
function stop(code = 0) {
  if (stopping) return;
  stopping = true;
  process.exitCode = code;
  for (const child of children) if (child.exitCode === null && child.signalCode === null) child.kill();
}
process.on('SIGINT', () => stop());
process.on('SIGTERM', () => stop());
function launch(name, executable, args, critical = true, overrides = {}) {
  const child = spawn(executable, args, { cwd: root, env: { ...(name === 'API' ? env : publicEnv), ...overrides }, stdio: 'inherit', windowsHide: true });
  children.add(child);
  child.on('error', error => {
    console.error(name + ': ' + error.message);
    if (critical) stop(1);
  });
  child.on('exit', (code, signal) => {
    children.delete(child);
    if (!stopping) {
      console.error(name + ' stopped (' + (code ?? signal) + ').');
      if (critical) stop(code || 1);
    }
  });
  return child;
}
async function probe(url) {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(1200) });
    return response.ok ? response : null;
  } catch { return null; }
}
async function waitFor(url, attempts = 30) {
  for (let i = 0; i < attempts && !stopping; i++) {
    const result = await probe(url);
    if (result) return result;
    await sleep(500);
  }
  return null;
}
function findOllama() {
  const name = process.platform === 'win32' ? 'ollama.exe' : 'ollama';
  const dirs = (env.PATH || env.Path || '').split(delimiter).filter(Boolean);
  if (process.platform === 'win32' && env.LOCALAPPDATA) dirs.push(join(env.LOCALAPPDATA, 'Programs', 'Ollama'));
  if (process.platform === 'win32' && env.ProgramFiles) dirs.push(join(env.ProgramFiles, 'Ollama'));
  return dirs.map(dir => join(dir.replace(/^"|"$/g, ''), name)).find(existsSync);
}
async function ollama() {
  const endpoint = 'http://127.0.0.1:11434/api/tags';
  let response = await probe(endpoint);
  if (response) console.log('Ollama is already running. Reusing it.');
  else {
    const executable = findOllama();
    if (!executable) {
      console.warn('Ollama was not found. The website and API will still run. Install Ollama to use the chatbot.');
      return;
    }
    console.log('Starting Ollama...');
    launch('Ollama', executable, ['serve'], false, { OLLAMA_HOST:'127.0.0.1:11434' });
    response = await waitFor(endpoint);
  }
  if (!response) {
    if (!stopping) console.warn('Ollama is not ready yet. Check its output before using the chatbot.');
    return;
  }
  try {
    const { models = [] } = await response.json();
    if (!models.some(m => m.name === model || m.name === model + ':latest' || m.model === model)) {
      console.warn('Model is missing. Run once: ollama pull ' + model);
    } else console.log('Ollama model ready: ' + model);
  } catch { console.warn('Could not inspect the installed Ollama models.'); }
}
async function main() {
  const vite = resolve('node_modules/vite/bin/vite.js');
  if (!existsSync(vite)) throw new Error('Install dependencies first: npm install');
  if (await probe('http://127.0.0.1:3001/api/health') || await probe('http://127.0.0.1:5173/')) {
    throw new Error('A previous service is already listening on port 3001 or 5173. Stop your old TeleMed terminals and try again.');
  }
  if (!env.STRIPE_SECRET_KEY?.startsWith('sk_test_')) console.log('Stripe test key not configured. Checkout will be disabled until you set it in .env.');
  launch('API', process.execPath, ['server/index.js']);
  launch('Frontend', process.execPath, [vite, '--host', '127.0.0.1', '--port', '5173', '--strictPort']);
  const ollamaReady = ollama();
  const [api, frontend] = await Promise.all([waitFor('http://127.0.0.1:3001/api/health'), waitFor('http://127.0.0.1:5173/')]);
  if (stopping) return;
  if (!api || !frontend) throw new Error('TeleMed failed to start. Check the service logs.');
  console.log('\nTeleMed is ready: http://localhost:5173\nPress Ctrl+C to stop the services started here.\n');
  await ollamaReady;
}
main().catch(error => { console.error(error.message); stop(1); });
