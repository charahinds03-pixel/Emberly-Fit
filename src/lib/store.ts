import { demoStore } from './demoStore';
import { makeCloudStore } from './cloudStore';
import type { Store } from './types';

const env = import.meta.env;
const config = {
  apiKey: env.VITE_FIREBASE_API_KEY as string | undefined,
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN as string | undefined,
  projectId: env.VITE_FIREBASE_PROJECT_ID as string | undefined,
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET as string | undefined,
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID as string | undefined,
  appId: env.VITE_FIREBASE_APP_ID as string | undefined,
};

/** Cloud sync when Firebase keys are set in .env, otherwise local demo mode. */
export const store: Store = config.apiKey && config.projectId ? makeCloudStore(config) : demoStore;
