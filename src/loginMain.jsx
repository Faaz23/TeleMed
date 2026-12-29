import React from 'react';
import { createRoot } from 'react-dom/client';
import {isHostedDemo} from './lib/hostedDemo.js';
const root=createRoot(document.getElementById('root'));
if (isHostedDemo()) {
  import('./pages/HostedForms.jsx').then(module=>{const DemoLogin=module.DemoLogin;root.render(<DemoLogin/>);});
} else {
  import('./pages/Login.jsx').then(module=>{const Login=module.default;root.render(<Login/>);});
}
