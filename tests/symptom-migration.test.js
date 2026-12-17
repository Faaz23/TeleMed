import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { analyzeSymptoms } from '../src/lib/symptomRules.js';
const read = p => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
test('symptom page is a React entrypoint', () => {
  assert.match(read('symptom_analysis.html'), /src\/symptomMain\.jsx/);
  assert.match(read('vite.config.js'), /symptom_analysis\.html/);
});
test('all 10 original question fields are retained', () => {
  const jsx=read('src/pages/SymptomAnalysis.jsx');
  for (const field of ['symptoms','duration','previous','conditions','travel','allergies','additional','medications','family','food']) assert.match(jsx, new RegExp("id: '"+field+"'"));
});
test('original stylesheet and assets are retained', () => {
  assert.ok(existsSync(new URL('../public/assets/css/symptom_analysis.css', import.meta.url)));
  assert.ok(existsSync(new URL('../public/assets/images/bgimg.avif', import.meta.url)));
  assert.ok(existsSync(new URL('../public/assets/images/telelogo.jpeg', import.meta.url)));
});
test('symptom matching is case-insensitive', () => assert.equal(analyzeSymptoms('FEVER, Cough').length,1));
test('no conditions inferred when no pattern matches', () => assert.deepEqual(analyzeSymptoms('unknown'), []));
test('printed output is called summary not prescription', () => assert.doesNotMatch(read('src/pages/SymptomAnalysis.jsx'), /Print Prescription/));
