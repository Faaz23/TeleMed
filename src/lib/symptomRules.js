// Educational demonstration rules preserved from the original TeleMed page.
// This is not a validated clinical diagnostic tool; never use for diagnosis.
export function analyzeSymptoms(symptomText) {
  const normalized = String(symptomText || '').toLocaleLowerCase('en');
  const has = (first, second) => normalized.includes(first) && normalized.includes(second);
  const matches = [];
  if (has('fever', 'cough')) matches.push({
    possible: 'Fever and cough may occur with several respiratory illnesses, including colds and flu.',
    actions: 'Rest and stay hydrated. Consult a qualified clinician for advice.'
  });
  if (has('headache', 'dizziness')) matches.push({
    possible: 'Headache and dizziness have many possible causes, including dehydration.',
    actions: 'Rest and stay hydrated. Ask a clinician if symptoms persist or worsen.'
  });
  if (has('stomach pain', 'nausea')) matches.push({
    possible: 'Stomach pain and nausea have many possible causes, including foodborne illness.',
    actions: 'Stay hydrated and contact a clinician if symptoms persist.'
  });
  return matches;
}
