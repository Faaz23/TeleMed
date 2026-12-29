import React from 'react';
import { createRoot } from 'react-dom/client';
import {isHostedDemo} from './lib/hostedDemo.js';
import './homepage.css';

const root=createRoot(document.getElementById('root'));
if (isHostedDemo()) {
  import('./pages/HostedHome.jsx').then(module=>{const HostedHome=module.default;root.render(<HostedHome/>);});
} else {
  import('./App.jsx').then(module=>{const App=module.default;root.render(<App/>);});
}
