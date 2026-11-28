/**
 * Firebase settings for the emberly-fit project (same setup as the Emberly study app).
 *
 * Paste the values from Firebase console → Project settings → Your apps → Web app → "firebaseConfig".
 * These values are meant to be public (they only identify the project); firestore.rules is what keeps
 * each person's data private. While apiKey is empty the app runs in demo mode on this device.
 * Values in .env (VITE_FIREBASE_*) override these.
 */
export const FIREBASE_CONFIG = {
  apiKey: 'AIzaSyB5xj0Xd7wL7WFvZlnjhRKcJ_hJZC_Jvbc',
  authDomain: 'emberly-fit.firebaseapp.com',
  projectId: 'emberly-fit',
  storageBucket: 'emberly-fit.firebasestorage.app',
  messagingSenderId: '687270148023',
  appId: '1:687270148023:web:460013541a73cd290f9a32',
};
