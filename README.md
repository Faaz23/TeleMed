# TeleMed — React migration (original UI preserved)

Homepage, login/registration, **both appointment forms**, and **symptom analysis** run in React + Vite. Existing designs and CSS are retained, and other pages remain legacy HTML. This is a staged migration, **not** a redesign.

## Run on Windows PowerShell

Open the extracted project folder (the folder containing `package.json`) in VS Code:

```powershell
npm.cmd install
npm.cmd run dev
```

Open <http://localhost:5173/>. Visit `/login.html`, `/new_user_appointment.html`, , `/existing_user_appointment.html`, and `/symptom_analysis.html` to check the original layouts. Run `npm.cmd test` and `npm.cmd run build` for automated checks.

## Appointment functionality

- Both appointment forms use reusable React components while keeping their original field labels, order, CSS, IDs, images, and navigation.
- When signed in, the form validates required data and writes appointment **metadata** to the existing Firebase Realtime Database: `appointments/new` or `appointments/existing`.
- On a **confirmed database save**, it navigates to the unchanged `/payment.html` page.
- To avoid sending real patient information accidentally, test only with fictional details. Configure proper Firebase Realtime Database rules before production. A Firebase web API key is public configuration, NOT a database-access security control.
- The original SMS endpoints are not used in this version. SMS will need to be restored via a secure server-side API and configured Twilio sending number.
- File selection is shown to preserve appearance, but this version **does not upload medical files**. Booking with a selected file shows a clear error rather than silently discarding it. Firebase Storage integration can be added later.
- Firebase authorization errors may occur if the project's Realtime Database rules are not configured to permit the current signed-in user.
- `localStorage` is retained for compatibility with the earlier homepage. Authorization for sensitive data must be enforced using authenticated Firebase user IDs and security rules, not localStorage.

## Important gaps

The payment page has not been migrated and may contain its original limitations. Neither payment processing nor a medical-file upload has been verified. This is **not a production-ready medical records app**.

Never commit `.env` or private keys. The original GitHub repository's history still requires sanitization.

## Symptom analysis (React migration)

- Preserves the original 10 questions, original styling, backgrounds, and page layout.
- Uses an extracted, testable educational rule function with case-insensitive text matching. The old script used an unsafe `innerHTML` render; the new version renders plain React text.
- Updated results are explicitly **not a diagnosis or prescription**. No health data is transmitted or saved from this page. The simple rules are not medically validated.
- Print Summary preserves printing without claiming to generate a prescription.
- The original chatbot referenced missing `main.js` and `rob.webp`. The new React chatbot replaces these with local Ollama integration via a localhost-only Node API and an existing TeleMed illustration. See Chatbot setup below.


### Homepage button fix (Dec 2026)

Corrected a pre-existing CSS conflict that left `#upload-fields` invisible (`opacity: 0`) when React opened it. The Upload Data and Book Appointment buttons now scroll to the corresponding revealed sections and automatically close the other section. No design, assets, Firebase schema, or existing pages were changed.

If you are signed out, the buttons correctly request login. Sign in through `/login.html` and return to the homepage before testing. Do not use real patient information for testing.


## Chatbot (React + local Ollama, original visual theme)

The original HTML referenced missing `main.js` and `rob.webp`, so the original chatbot could not run as provided. This version retains the **purple/white message layout, grid background, dark mode and reset button** and supplies a working React UI with a localhost-only backend proxy for Ollama. Only the chat interface is stored in browser memory; resetting clears it. Requests are sent to your local Ollama process; no user database storage is added.

### Quick start (one terminal)

Requirements: Node.js 22+, Git and Ollama. On Windows, install them once and reopen VS Code after adding their install folders to the user PATH. The Ollama model only needs to be downloaded once.

```powershell
git clone --branch react-development https://github.com/Faaz23/TeleMed.git TeleMed-Dev
cd TeleMed-Dev
npm ci
ollama pull llama3.2
Copy-Item .env.example .env
npm run start
```

If you already downloaded the model, skip the pull. To enable payments, open your local `.env` and set `STRIPE_SECRET_KEY` to your own test secret key. Never commit it. The startup script loads this file, reuses Ollama if running, otherwise starts it, and launches the frontend and API using the same terminal. Open http://localhost:5173 and click the bottom-left robot icon. Ctrl+C stops the processes started by the launcher. If Ollama is missing, the frontend and API still run.

For subsequent updates, stop the launcher with Ctrl+C, then run:

```powershell
git pull --ff-only
npm run start
```

Run `npm ci` again if dependency files change. You can still run `npm run dev` and `npm run api` independently for debugging. Use `OLLAMA_MODEL` in the local .env to select another installed model.

**Privacy & safety:** Only try fictional, nonsensitive text. This is a general-information demonstration, **not a medical diagnostic service**. It is not suitable for real patients. No API credentials are required. The API listens only on `127.0.0.1:3001`, and the Ollama service on `127.0.0.1:11434`. Keep both local. Errors explain whether the API or Ollama/model is missing. Chat history exists only during this page session and is limited to 12 messages sent to Ollama per request.

The appointment Firebase save logic and pages were copied unchanged from the last working ZIP. No SMS, payment, or patient-record feature is claimed to be functional in this step.

### Chatbot artwork visibility fix
The robot illustration now uses `public/assets/images/chatbot-robot.png` and remains visible on narrow screens. The original chatbot styling is otherwise retained.

The homepage now has a bottom-left local chatbot launcher (leaving the existing video-call widget at bottom-right) that does not depend on the old external WotNot widget or the Ollama server being online. The chatbot page keeps its robot illustration separate from the conversation.

## Stripe test-mode payment (local prototype)
The original INR 100 fee is preserved. Set `STRIPE_SECRET_KEY` in your ignored local `.env` before `npm run start` (or set the variable in PowerShell before running the standalone API). Never commit the key. Start Vite at localhost:5173 (or set TELEMED_ORIGIN to its actual origin). Book with fictional data, then use Stripe's test card 4242 4242 4242 4242, any future expiry and any three-digit CVC. Cancel and retry or return home unpaid. Payment status is checked server-side against Stripe, not inferred from redirect. Local records in data/payments.json link to the Firebase appointment key but do not update Firebase; the next dashboard can integrate these records. This is a local-only prototype: registration is not authenticated server-side, so do not expose this API publicly or use real patient data. For optional webhooks, run `stripe listen --forward-to localhost:3001/api/payment/webhook` and set STRIPE_WEBHOOK_SECRET to the displayed signing secret before restarting the API. Test-mode INR availability depends on your Stripe account. No real payments are enabled.

## My Appointments

After signing in, use the account menu (your initial in the homepage navigation) or the Book Appointment section to open **My Appointments**. You can also use `http://localhost:5173/my_appointments.html`. The dashboard displays existing and new-user bookings for the authenticated Firebase account, upcoming/past filters, appointment details and the associated locally stored Stripe test payment status. Pay Later can be resumed from an existing payment record. Old bookings without a linked record show "No payment record"; the dashboard never guesses that payment succeeded. No patient name, phone, reason for consultation or medical document is returned by this dashboard endpoint.

### Firebase Realtime Database setup

The backend verifies the Firebase sign-in token, requests only appointments whose `userId` equals that authenticated user's UID, and checks ownership again before exposing booking details or a payment link. The query requires a `userId` index at both `appointments/new` and `appointments/existing`. If your database reports an index error, add the following appointment-specific rules through Firebase Console → Realtime Database → Rules. Merge the `appointments` subtree into your existing rules; preserve other required paths. Review any existing rules at parent paths, because a broader .read or .write rule above this subtree overrides tighter descendant rules. This demo is for fictional data only.

```json
{
  "appointments": {
    "new": {
      ".indexOn": ["userId"],
      ".read": "auth != null && query.orderByChild == 'userId' && query.equalTo == auth.uid",
      "$appointmentId": {
        ".write": "auth != null && !data.exists() && newData.child('userId').val() == auth.uid"
      }
    },
    "existing": {
      ".indexOn": ["userId"],
      ".read": "auth != null && query.orderByChild == 'userId' && query.equalTo == auth.uid",
      "$appointmentId": {
        ".write": "auth != null && !data.exists() && newData.child('userId').val() == auth.uid"
      }
    }
  }
}
```

These example rules allow creating and listing one's own appointments while denying other reads and writes at these collections, assuming no broader parent rules. They are intended as an appointment-specific starting point, not comprehensive production database rules. The deployed Firebase rules have not been changed automatically. Local Stripe payment records are retained in ignored `data/payments.json`; keep that directory between Git updates. The legacy payment endpoints still use local opaque references and are not intended for public deployment.
