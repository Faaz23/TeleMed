// Keep the original Firebase project configuration for compatibility with the
// existing account/appointment pages. A Firebase web API key is not a server
// secret, but Firebase database SECURITY RULES must restrict patient data.
const firebaseConfig = {
  apiKey: 'AIzaSyA0ZMmsSH4s3TKrczev5Wf_fYcjNNO9VkQ',
  authDomain: 'tele-med-sign-in.firebaseapp.com',
  databaseURL: 'https://tele-med-sign-in-default-rtdb.asia-southeast1.firebasedatabase.app',
  projectId: 'tele-med-sign-in',
  storageBucket: 'tele-med-sign-in.firebasestorage.app',
  messagingSenderId: '425762040195',
  appId: '1:425762040195:web:ca0c1fb1d5cbd32d772eb6',
};

export async function uploadVitals(vitals) {
  if (!window.firebase?.database) {
    throw new Error('Firebase is not available. Check your internet connection.');
  }
  if (!window.firebase.apps.length) window.firebase.initializeApp(firebaseConfig);
  return window.firebase.database().ref('PatientVitals').push(vitals);
}
