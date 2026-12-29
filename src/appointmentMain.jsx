import React from 'react';
import { createRoot } from 'react-dom/client';
import {isHostedDemo} from './lib/hostedDemo.js';
const kind = document.body.dataset.appointmentKind;
import {requireDemoSession} from './lib/demoSession.js';
const root=createRoot(document.getElementById('root'));
if (isHostedDemo()) {
  window.addEventListener('pageshow',()=>requireDemoSession());
  if (requireDemoSession()) import('./pages/HostedForms.jsx').then(module=>{const DemoBooking=module.DemoBooking;root.render(<DemoBooking kind={kind}/>);});
} else {
  import('./pages/Appointment.jsx').then(module=>{const Appointment=module.default;root.render(<Appointment kind={kind}/>);});
}
