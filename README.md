# TeleMed | AI-assisted telemedicine prototype

A full-stack web application built from my bachelor's thesis project. TeleMed brings appointment booking, a patient appointment dashboard, sandbox payments and a local AI information assistant into one interface, while preserving the original visual design.

**Current implementation:** [main](https://github.com/Faaz23/TeleMed)

> Portfolio prototype for fictional data only. It is not a clinical application, a diagnostic service or a production payment system.

## Highlights

| Feature | Implementation |
| --- | --- |
| Authentication | Firebase Authentication |
| Appointments | React forms, Firebase Realtime Database, owner-filtered dashboard |
| Appointment management | Upcoming/past/cancelled filters, cancellation and rescheduling of future bookings |
| Payments | Stripe Checkout in test mode, server-side payment status verification, resume unpaid bookings |
| AI information assistant | Local Llama 3.2 through Ollama; compact chatbot launcher |
| Symptom questionnaire | Educational, rule-based summary (not medical advice) |
| Engineering | Vite build, modular components, Node.js REST API, automated tests, single-command startup |

## Technology stack

**Frontend:** React 18 · JavaScript · Vite · HTML · CSS  
**Backend:** Node.js 22+ · REST APIs  
**Persistence and identity:** Firebase Realtime Database · Firebase Authentication · local JSON payment records  
**Integrations:** Stripe (sandbox) · Ollama / Llama 3.2  
**Development:** npm · Git · GitHub · Node.js test runner

## Architecture

```mermaid
flowchart LR
    UI[React and Vite] --> Auth[Firebase Auth]
    UI --> DB[Firebase Realtime Database]
    UI --> API[Local Node.js API]
    API --> Auth
    API --> DB
    API --> Stripe[Stripe test mode]
    API --> Ollama[Ollama / Llama 3.2]
    API --> Local[Local payment records]
```

## Run locally

Requirements: Git, Node.js 22+ and Ollama. On Windows, install them once and restart VS Code so their PATH entries are available.

```powershell
git clone --branch main https://github.com/Faaz23/TeleMed.git TeleMed-Dev
cd TeleMed-Dev
npm.cmd ci
ollama pull llama3.2
Copy-Item .env.example .env
```

Set your own Stripe **test** secret key in the ignored local `.env` file if testing payments. For an independent demo, create a demo-only Firebase project, enable the sign-in provider(s) used by the app and Realtime Database, then copy your Firebase web app's configuration into the following variables in `.env`:

```dotenv
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_DATABASE_URL=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=
STRIPE_SECRET_KEY=
```

The `VITE_FIREBASE_*` values are public client configuration, not private server credentials. Set database rules for isolated fictional data and the required owner queries (see below). Keep the Stripe key private. Do not use any real patient data or production credentials.

```powershell
npm.cmd run start
```

Visit [localhost:5173](http://localhost:5173/). One command launches Vite, the local API and Ollama (or reuses the already running Ollama service). If Ollama is unavailable, the frontend/API still start. Press Ctrl+C to stop the processes started by the launcher.

### Suggested recruiter walkthrough

1. Open the homepage and sign in with a fictional demo account.
2. Book a consultation using the new- or existing-patient form.
3. Proceed to Stripe sandbox checkout or choose Pay Later.
4. Open **My Appointments** to see your booking and payment status. Reschedule or cancel an upcoming appointment.
5. Open the bottom-left chatbot and ask a general, non-identifying question about preparing for a consultation.
6. Explore the educational symptom summary.

The video widget remains at the bottom right; its external service has not been verified in this revision. The current version runs locally; the original hosted website is not a hosted demo of the new React build.

### Tests and development

```powershell
npm.cmd test
npm.cmd run build
```

Verified against the current implementation: 29 automated tests passing and Vite production build successful. Stripe sandbox checkout, chatbot and appointment management were also manually tested by the project owner. Automated tests cover migrations, request validation, appointment listing and payment handling; they are not complete end-to-end or security tests.

Existing local clone:

```powershell
git pull --ff-only
npm.cmd run start
```

Run `npm.cmd ci` again if dependency files change. Separate commands `npm.cmd run dev` and `npm.cmd run api` are available for debugging. Keep your ignored `.env` and `data/` directory.

## Configuration and known limitations

- The Firebase client and backend must refer to the same **demo-only** Firebase project. Review `src/lib/firebaseClient.js`, `server/appointments.js`, and the environment examples. Existing default project configuration is not an authorization control.
- Firebase Realtime Database needs `userId` indexes at `appointments/new` and `appointments/existing`. Each signed-in user should only be able to query their own bookings, read individual owned records, create their own bookings, and update allowed fields of their own future appointments. The backend checks the ID token and ownership, and uses an ETag when changing an appointment. Existing broadly permissive parent rules must be removed before any real use. The previous create-only rules example does not permit rescheduling/cancellation; review the deployed rules before testing. No production rules have been deployed by this repository update.
- Stripe test mode retains the original INR 100 consultation fee. Use Stripe's test card `4242 4242 4242 4242`, a future expiry and any three-digit test CVC. The API verifies payment status against Stripe and stores records locally in ignored `data/payments.json`; no real charges are enabled. Payment endpoints are local-only and require additional authentication/authorization before exposure. Optional webhook testing: run the Stripe CLI forwarding to `localhost:3001/api/payment/webhook`, then configure `STRIPE_WEBHOOK_SECRET` locally.
- The chatbot sends messages to local Ollama at `127.0.0.1:11434` via the local API at `127.0.0.1:3001`. No medical diagnosis or personalized treatment is intended. Chat history is session-only. Select the installed model with `OLLAMA_MODEL`.
- Medical file uploads, SMS delivery, appointment availability and clinical validation are outside this demo's verified scope. The original form layout is preserved, but medical file upload is disabled.
- Never commit secrets, patient data or local payment records. Earlier repository history contained credentials/key material; rotate or revoke any exposed credentials. Deleting a file from the latest revision does not remove it from history.

## Project history

TeleMed began as an HTML/CSS/JavaScript thesis project. The React version incrementally migrated the original UI and added local AI, a backend payment integration and appointment management. The original version remains in the repository history.


## Hosted preview — chatbot phase

Vercel builds the original Vite frontend and serves `api/chat.js` as a Node.js
function. The local `npm run start` / Ollama workflow is unchanged. The hosted
chat defaults to a clearly labelled guided demo using a fixed question catalogue,
without an external AI key or user data storage. Try "What is TeleMed?" or
"How do I book an appointment?". Free-text requests outside the catalogue return
a scope notice; no typed messages or chat history are forwarded to a provider.
Known follow-up phrases can reuse a recognized fixed topic. Responses are concise
and rendered using a safe Markdown subset; suggested questions are available
after a hosted response. This is not an unrestricted medical chatbot.

Optional hosted generation is restricted to Vercel Preview deployments and uses Gemini only for predefined, non-personal prompts.
Set `TELEMED_HOSTED_AI=true`, `GEMINI_API_KEY` and `GEMINI_MODEL` (an available
Gemini model ID) as server-only **Preview** environment variables. Never prefix a
secret with VITE_. Enable only in an access-protected preview and with provider
quotas or a hard spending limit confirmed; public generation requires abuse
controls before promotion. On provider failure the response is labelled guided
demo. No live provider request was tested in the local test suite.

The preview does not enable appointment or payment APIs, and SMS is intentionally
disabled. Do not enter real patient data or credentials in the preview; a separate
demo Firebase project and reviewed access rules, payment ownership checks and
persistent storage are required before advertising end-to-end hosted booking.
The existing production deployment is not changed by this preview branch.

Test locally: `npm test && npm run build`. On Vercel select Vite, Node 22 or newer,
build command `npm run build`, output directory `dist`. Check the preview URL
`/api/chat` for JSON mode, then open `/chatbot.html` and send a supported question.

If a preview gateway returns an invalid response or the hosted request times out, the browser provides a clearly labelled offline guide using fixed content. Gemini calls have a seven-second timeout; the Vercel chat function has a 30-second execution budget. No extra AI requests are made on failure.

### Hosted booking and payment demo

The hosted website is a separate, fictional browser-local workflow. Visitors
do not submit patient details or real credentials; no Firebase connection,
medical upload, live doctor calling or symptom diagnosis is enabled in the
hosted mode. Local development on loopback retains the original Firebase
and Ollama workflow. Demo bookings support create, list, reschedule and cancel.
They are persisted in the current browser, not a shared backend database.

The payment page defaults to an explicitly labelled **simulation**. For a real
Stripe sandbox integration in an access-protected Vercel Preview only, set
`TELEMED_HOSTED_PAYMENTS=true` and `STRIPE_SECRET_KEY` to a test-only Stripe
secret (or a suitable restricted test key). No live key is accepted. Keep
provider quotas and preview access protection enabled. Stripe receives only
the fixed INR 100 test fee, an example booking ID and a hash of the random
browser ownership capability; it never receives patient data from this app.
The return page verifies the checkout session against Stripe, including mode,
amount, currency, booking and ownership. Payment uses browser-local state and
on-demand verification, not a clinical or production payment ledger.
No actual charges, reservations, refunds or webhooks are enabled in the hosted demo.
