import { demoStore } from './demoStore';
import { makeCloudStore } from './cloudStore';
import type { Store } from './types';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

/** Cloud sync when Supabase keys are set in .env, otherwise local demo mode. */
export const store: Store = url && key ? makeCloudStore(url, key) : demoStore;
