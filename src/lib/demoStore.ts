// Demo mode: everything lives in this browser's localStorage.
// Each tab gets its own identity (sessionStorage), so open two tabs to test
// invites and live sync without any backend.
import type { GroceryItem, Household, Invite, Member, PainReport, PlanEntry, Recipe, Store, TrainingPlan, WorkoutLog } from './types';
import { sampleHistory } from '../data/sampleHistory';
import { SAMPLE_PLAN } from '../data/samplePlan';
import { mergeGroceries } from './scale';

type Row<T> = T & { household_id: string };
type DB = {
  households: Household[];
  members: Row<Member>[];
  invites: Row<Invite>[];
  recipes: Row<Recipe>[];
  plan: Row<PlanEntry>[];
  groceries: Row<GroceryItem>[];
  plans?: (TrainingPlan & { user_id: string })[];
  logs?: (WorkoutLog & { user_id: string })[];
  pain?: (PainReport & { user_id: string })[];
  seeded?: string[];
};

const KEY = 'ehw-demo-db';

// Storage can be missing or throw (private mode, embedded previews), so fall back to memory.
const mem = new Map<string, string>();
function safe(kind: 'local' | 'session') {
  const get = (): Storage | null => { try { return kind === 'local' ? window.localStorage : window.sessionStorage; } catch { return null; } };
  return {
    getItem(k: string) { try { return get()?.getItem(k) ?? mem.get(kind + k) ?? null; } catch { return mem.get(kind + k) ?? null; } },
    setItem(k: string, v: string) { mem.set(kind + k, v); try { get()?.setItem(k, v); } catch { /* memory only */ } },
    removeItem(k: string) { mem.delete(kind + k); try { get()?.removeItem(k); } catch { /* ignore */ } },
  };
}
const local = safe('local');
const session = safe('session');
const ID_KEY = 'ehw-demo-me';
const uid = () => crypto.randomUUID();
const code = () => 'EMB-' + crypto.randomUUID().replace(/-/g, '').slice(0, 8).toUpperCase();

function load(): DB {
  try {
    const raw = local.getItem(KEY);
    if (raw) return JSON.parse(raw) as DB;
  } catch { /* fall through to empty */ }
  return { households: [], members: [], invites: [], recipes: [], plan: [], groceries: [] };
}
function save(db: DB) {
  local.setItem(KEY, JSON.stringify(db));
  window.dispatchEvent(new Event('ehw-demo-change'));
}
type Ident = { userId: string; name: string; householdId: string | null };
// You are remembered in this browser. A tab opened from an invite link (?join=)
// gets its own identity, so you can play the second person in another tab.
const idStore = () => (session.getItem(ID_KEY) || new URLSearchParams(location.search).has('join') ? session : local);
function ident(): Ident {
  const s = idStore();
  const raw = s.getItem(ID_KEY);
  if (raw) return JSON.parse(raw) as Ident;
  const me = { userId: uid(), name: '', householdId: null };
  s.setItem(ID_KEY, JSON.stringify(me));
  return me;
}
function setIdent(p: Partial<Ident>) {
  const next = { ...ident(), ...p };
  idStore().setItem(ID_KEY, JSON.stringify(next));
}
const strip = <T,>({ household_id: _h, ...rest }: Row<T>) => rest as unknown as T;

export const demoStore: Store = {
  mode: 'demo',
  async me() { const i = ident(); return i.name ? { userId: i.userId, name: i.name } : null; },
  async signIn() { /* not needed in demo */ },
  async signInWithGoogle() { /* not needed in demo */ },
  async signOut() { session.removeItem(ID_KEY); local.removeItem(ID_KEY); },
  setName(name) { setIdent({ name }); },
  async myHousehold() {
    const i = ident();
    return load().households.find((h) => h.id === i.householdId) ?? null;
  },
  async createHousehold(name, displayName) {
    const db = load(); const i = ident();
    const h: Household = { id: uid(), name, invite_code: code() };
    db.households.push(h);
    db.members.push({ household_id: h.id, user_id: i.userId, display_name: displayName, role: 'owner' });
    save(db); setIdent({ householdId: h.id, name: displayName });
    return h;
  },
  async joinHousehold(c, displayName) {
    const db = load(); const i = ident();
    const h = db.households.find((x) => x.invite_code === c.trim().toUpperCase());
    if (!h) throw new Error('That invite code did not match a household.');
    if (!db.members.some((m) => m.household_id === h.id && m.user_id === i.userId))
      db.members.push({ household_id: h.id, user_id: i.userId, display_name: displayName, role: 'member' });
    save(db); setIdent({ householdId: h.id, name: displayName });
    return h;
  },
  async members(hid) { return load().members.filter((m) => m.household_id === hid).map(strip<Member>); },
  async invites(hid) { return load().invites.filter((m) => m.household_id === hid).map(strip<Invite>); },
  async addInvite(hid, contact) {
    const db = load(); db.invites.push({ household_id: hid, id: uid(), contact, created_at: new Date().toISOString() }); save(db);
  },
  async recipes(hid) { return load().recipes.filter((r) => r.household_id === hid).map(strip<Recipe>); },
  async addRecipe(hid, r) { const db = load(); db.recipes.push({ ...r, id: uid(), household_id: hid }); save(db); },
  async plan(hid) { return load().plan.filter((p) => p.household_id === hid).map(strip<PlanEntry>); },
  async setPlan(hid, e) {
    const db = load();
    db.plan = db.plan.filter((p) => !(p.household_id === hid && p.weekday === e.weekday));
    db.plan.push({ ...e, household_id: hid }); save(db);
  },
  async groceries(hid) { return load().groceries.filter((g) => g.household_id === hid).map(strip<GroceryItem>); },
  async addGroceries(hid, items) {
    const db = load();
    const mine = db.groceries.filter((g) => g.household_id === hid);
    const { updates, inserts } = mergeGroceries(mine, items);
    for (const u of updates) Object.assign(db.groceries.find((g) => g.id === u.id)!, { qty: u.qty, source: u.source });
    for (const n of inserts) db.groceries.push({ ...n, id: uid(), checked_by: null, household_id: hid });
    save(db);
  },
  async setChecked(_hid, id, by) {
    const db = load(); const g = db.groceries.find((x) => x.id === id); if (g) g.checked_by = by; save(db);
  },
  async clearChecked(hid) {
    const db = load(); db.groceries = db.groceries.filter((g) => !(g.household_id === hid && g.checked_by)); save(db);
  },
  async plans() {
    const db = load(); const i = ident();
    if (!db.plans?.some((p) => p.user_id === i.userId)) {
      db.plans = [...(db.plans ?? []), { ...SAMPLE_PLAN, id: uid(), user_id: i.userId }];
      save(db);
    }
    return load().plans!.filter((p) => p.user_id === i.userId).map(({ user_id: _u, ...p }) => p);
  },
  async savePlan(p) {
    const db = load(); const i = ident();
    let plans = (db.plans ?? []).filter((x) => !(x.user_id === i.userId && x.id === p.id));
    if (p.active) plans = plans.map((x) => (x.user_id === i.userId ? { ...x, active: false } : x));
    db.plans = [...plans, { ...p, user_id: i.userId }]; save(db);
  },
  async deletePlan(id) {
    const db = load(); const i = ident();
    db.plans = (db.plans ?? []).filter((x) => !(x.user_id === i.userId && x.id === id)); save(db);
  },
  async getLog(date) {
    const i = ident();
    const l = load().logs?.find((x) => x.user_id === i.userId && x.date === date);
    if (!l) return { date, ex: {} };
    const { user_id: _u, ...rest } = l;
    return { ...rest, ex: rest.ex ?? {} };
  },
  async setLog(log) {
    const db = load(); const i = ident();
    db.logs = [...(db.logs ?? []).filter((x) => !(x.user_id === i.userId && x.date === log.date)), { ...log, user_id: i.userId }];
    save(db);
  },
  async allLogs() {
    const db = load(); const i = ident();
    if (!db.seeded?.includes(i.userId + ':v3')) { // sample history so Progress has something to show
      db.logs = [...(db.logs ?? []), ...sampleHistory().map((l) => ({ ...l, user_id: i.userId }))];
      db.seeded = [...(db.seeded ?? []), i.userId + ':v3']; save(db);
    }
    return load().logs!.filter((x) => x.user_id === i.userId).map(({ user_id: _u, ...l }) => l).sort((a, b) => a.date.localeCompare(b.date));
  },
  async painReports() {
    const i = ident();
    return (load().pain ?? []).filter((x) => x.user_id === i.userId).map(({ user_id: _u, ...p }) => p).sort((a, b) => b.date.localeCompare(a.date));
  },
  async addPain(p) { const db = load(); db.pain = [...(db.pain ?? []).filter((x) => x.id !== p.id), { ...p, user_id: ident().userId }]; save(db); },
  async deletePain(id) { const db = load(); db.pain = (db.pain ?? []).filter((x) => x.id !== id); save(db); },
  subscribe(_hid, cb) {
    const onStorage = (e: StorageEvent) => { if (e.key === KEY) cb(); };
    window.addEventListener('storage', onStorage); // other tabs
    window.addEventListener('ehw-demo-change', cb); // this tab
    return () => { window.removeEventListener('storage', onStorage); window.removeEventListener('ehw-demo-change', cb); };
  },
};
