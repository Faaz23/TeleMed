import React from 'react';
import { createRoot } from 'react-dom/client';
import {isHostedDemo} from './lib/hostedDemo.js';

const root=createRoot(document.getElementById('root'));
if (isHostedDemo()) {
  import('./pages/SymptomAnalysis.jsx').then(module=>{const SymptomAnalysis=module.default;root.render(<SymptomAnalysis demo/>);});
} else {
  import('./pages/SymptomAnalysis.jsx').then(module=>{const SymptomAnalysis=module.default;root.render(<SymptomAnalysis/>);});
}
