import React, { useState } from 'react';
import { analyzeSymptoms } from '../lib/symptomRules.js';

const questions = [
  { id: 'symptoms', label: 'Symptoms (Separate by commas):', type: 'textarea', required: true },
  { id: 'duration', label: 'Duration of Symptoms (Hours, days, weeks):', type: 'text' },
  { id: 'previous', label: 'Experienced before? (Yes/No):', type: 'select' },
  { id: 'conditions', label: 'Existing medical conditions:', type: 'text' },
  { id: 'travel', label: 'Recent travel? (Yes/No):', type: 'select' },
  { id: 'allergies', label: 'Allergies? (Yes/No):', type: 'select' },
  { id: 'additional', label: 'Additional symptoms:', type: 'textarea' },
  { id: 'medications', label: 'Recent medications:', type: 'text' },
  { id: 'family', label: 'Family history of similar conditions? (Yes/No):', type: 'select' },
  { id: 'food', label: 'Suspicious food/drinks? (Yes/No):', type: 'select' }
];

export default function SymptomAnalysis({demo=false}) {
  const [results, setResults] = useState(null);
  function handleSubmit(event) {
    event.preventDefault();
    if (!event.currentTarget.reportValidity()) return;
    if (demo) {setResults([]);return;}
    const formData = new FormData(event.currentTarget);
    const symptoms = String(formData.get('symptoms') || '').trim();
    if (!symptoms) return;
    setResults(analyzeSymptoms(symptoms));
  }
  return <div id="container">
    <section id="Navbar"><ul id="navbar">
      <a href="/assets/images/telelogo.jpeg" id="logo"><img src="/assets/images/telelogo.jpeg" alt="TeleMed logo" /></a>
      <a href="/" id="homeButton" aria-label="Return home"><i className="fa fa-home" aria-hidden="true" /></a>
    </ul></section>
    <section id="MainBody">
      <form id="symptomForm" onSubmit={handleSubmit}>
        {demo&&<p>Fictional questionnaire preview. No personal symptoms or medical data are collected.</p>}
        {questions.map(({id,label,type,required}) => <div className="form-group" key={id}>
          <label htmlFor={id}>{label}</label>
          {type === 'textarea' ? <textarea id={id} name={id} required={required} {...(demo?{readOnly:true,value:id==='symptoms'?'Example symptoms':'Not applicable'}:{})} /> :
           type === 'select' ? <select id={id} name={id} disabled={demo}><option value="Yes">Yes</option><option value="No">No</option></select> :
           <input type="text" id={id} name={id} {...(demo?{readOnly:true,value:'Not applicable'}:{})} />}
        </div>)}
        <button type="submit">Analyze Symptoms</button>
      </form>
      {results !== null && <div id="result" role="status" aria-live="polite">
        <h3>Symptom information</h3>
        {demo ? <p>This sample demonstrates the questionnaire layout. Diagnostic analysis is disabled in the public portfolio.</p> : results.length ? results.map((item, index) => <React.Fragment key={index}>
          <p>{item.possible}</p><p><strong>General guidance:</strong> {item.actions}</p>
        </React.Fragment>) : <p>No matching patterns were found in this educational demo. This does not mean symptoms are harmless.</p>}
        <h3>Disclaimer:</h3>
        <p>This is an unvalidated educational prototype, not a medical diagnosis or prescription. Consult a qualified healthcare professional. For urgent or severe symptoms, seek immediate medical care.</p>
      </div>}
      {results !== null && <button id="printButton" type="button" onClick={() => window.print()}>Print Summary</button>}
    </section>
  </div>;
}
