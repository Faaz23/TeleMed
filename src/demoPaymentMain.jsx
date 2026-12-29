import React from 'react';
import {createRoot} from 'react-dom/client';
import {requireDemoSession} from './lib/demoSession.js';
window.addEventListener('pageshow',()=>requireDemoSession());
if(requireDemoSession()) {
  import('./pages/HostedPayment.jsx').then(({DemoPayment})=>createRoot(document.getElementById('root')).render(<DemoPayment/>));
}
