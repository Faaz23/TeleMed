# TeleMed | AI-assisted telemedicine prototype

**[Explore the latest React version →](https://github.com/Faaz23/TeleMed/tree/react-development)**

TeleMed is a full-stack web application originating from my bachelor's thesis. The project explores how software can support consultation booking and appointment management.

## Latest version

The current React implementation preserves the original design and adds:

- React and Vite frontend with Firebase Authentication
- Appointment booking, dashboard, cancellation and rescheduling
- Node.js REST API and Firebase Realtime Database
- Stripe sandbox checkout and verified payment status
- Local AI information assistant powered by Ollama and Llama 3.2
- One-command local startup and automated tests

**[Project documentation, architecture and demo instructions](https://github.com/Faaz23/TeleMed/blob/react-development/README.md)**

| Branch | Purpose |
| --- | --- |
| [react-development](https://github.com/Faaz23/TeleMed/tree/react-development) | Latest React full-stack application, recommended for review and local testing |
| [main](https://github.com/Faaz23/TeleMed/tree/main) | Original HTML, CSS and JavaScript implementation, retained for its existing hosting configuration |

The React version has been verified with 29 automated tests and a successful production build. It is a local portfolio prototype, not a medical service. Use fictional data and Stripe test mode only. Earlier repository history contained credential material; any exposed credentials must be rotated or revoked.

## Quick start — latest version

```powershell
git clone --branch react-development https://github.com/Faaz23/TeleMed.git TeleMed-Dev
cd TeleMed-Dev
npm.cmd ci
ollama pull llama3.2
Copy-Item .env.example .env
npm.cmd run start
```

Open [localhost:5173](http://localhost:5173). See the [full setup guide](https://github.com/Faaz23/TeleMed/blob/react-development/README.md) for demo Firebase configuration and optional Stripe test credentials.

The original hosted website is not the latest React version. Do not enter real patient information or make real payments.
