import React from 'react';
import { createRoot } from 'react-dom/client';
import {isHostedDemo} from './lib/hostedDemo.js';
import './appointments.css';
import {requireDemoSession} from './lib/demoSession.js';
const root=createRoot(document.getElementById('root'));
if (isHostedDemo()) {
  window.addEventListener('pageshow',()=>requireDemoSession());
  if (requireDemoSession()) import('./pages/HostedDemo.jsx').then(module=>{const DemoAppointments=module.DemoAppointments;root.render(<DemoAppointments/>);});
} else {
  import('./pages/MyAppointments.jsx').then(module=>{const MyAppointments=module.default;root.render(<MyAppointments/>);});
}
