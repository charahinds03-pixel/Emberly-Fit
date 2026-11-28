import { demoStore } from './demoStore';
import { makeCloudStore } from './cloudStore';
import { FIREBASE_CONFIG } from './firebaseConfig';
import type { Store } from './types';

const env = import.meta.env;
const pick = (key: string, fallback: string) => (env[`VITE_FIREBASE_${key}`] as string | undefined) || fallback;
const config = {
  apiKey: pick('API_KEY', FIREBASE_CONFIG.apiKey),
  authDomain: pick('AUTH_DOMAIN', FIREBASE_CONFIG.authDomain),
  projectId: pick('PROJECT_ID', FIREBASE_CONFIG.projectId),
  storageBucket: pick('STORAGE_BUCKET', FIREBASE_CONFIG.storageBucket),
  messagingSenderId: pick('MESSAGING_SENDER_ID', FIREBASE_CONFIG.messagingSenderId),
  appId: pick('APP_ID', FIREBASE_CONFIG.appId),
};

// The single-file preview always runs in demo mode.
const previewBuild = env.MODE === 'preview-html';

/** Cloud sync once Firebase keys are filled in, otherwise local demo mode. */
export const store: Store = config.apiKey && !previewBuild ? makeCloudStore(config) : demoStore;
