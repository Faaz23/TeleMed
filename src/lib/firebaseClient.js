// Reuse the existing Firebase app so authentication and database use the same project.
import { getApps, getApp, initializeApp } from 'firebase/app';
import { getDatabase, ref, push } from 'firebase/database';
import { getAuth } from 'firebase/auth';

const config = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyA0ZMmsSH4s3TKrczev5Wf_fYcjNNO9VkQ',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'tele-med-sign-in.firebaseapp.com',
  databaseURL: import.meta.env.VITE_FIREBASE_DATABASE_URL || 'https://tele-med-sign-in-default-rtdb.asia-southeast1.firebasedatabase.app',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'tele-med-sign-in',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'tele-med-sign-in.firebasestorage.app',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '425762040195',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:425762040195:web:ca0c1fb1d5cbd32d772eb6',
};
export const app = getApps().length ? getApp() : initializeApp(config);
export const auth = getAuth(app);
export const db = getDatabase(app);
export async function saveAppointment(kind, data) {
  if (!['new','existing'].includes(kind)) throw new Error('Unsupported appointment type');
  // Don't store selected medical file: no file upload mechanism existed in the original app.
  return push(ref(db, `appointments/${kind}`), data);
}
