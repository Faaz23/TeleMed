import React from 'react';
import { createRoot } from 'react-dom/client';
import {isHostedDemo} from './lib/hostedDemo.js';
const kind = document.body.dataset.appointmentKind;
const root=createRoot(document.getElementById('root'));
if (isHostedDemo()) {
  import('./pages/HostedDemo.jsx').then(module=>{const DemoBooking=module.DemoBooking;root.render(<DemoBooking kind={kind}/>);});
} else {
  import('./pages/Appointment.jsx').then(module=>{const Appointment=module.default;root.render(<Appointment kind={kind}/>);});
}
