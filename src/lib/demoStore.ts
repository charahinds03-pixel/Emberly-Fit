// Demo mode: everything lives in this browser's localStorage.
// Each tab gets its own identity (sessionStorage), so open two tabs to test
// invites and live sync without any backend.
import type { GroceryItem, Household, Invite, Member, PlanEntry, Recipe, Store } from './types';
import { mergeGroceries } from './scale';

type Row<T> = T & { household_id: string };
type DB = {
  households: Household[];
  members: Row<Member>[];
  invites: Row<Invite>[];
  recipes: Row<Recipe>[];
  plan: Row<PlanEntry>[];
  groceries: Row<GroceryItem>[];
};

const KEY = 'ehw-demo-db';
const ID_KEY = 'ehw-demo-me';
const uid = () => crypto.randomUUID();
const code = () => 'EMB-' + crypto.randomUUID().replace(/-/g, '').slice(0, 8).toUpperCase();

function load(): DB {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw) as DB;
  } catch { /* fall through to empty */ }
  return { households: [], members: [], invites: [], recipes: [], plan: [], groceries: [] };
}
function save(db: DB) {
  localStorage.setItem(KEY, JSON.stringify(db));
  window.dispatchEvent(new Event('ehw-demo-change'));
}
type Ident = { userId: string; name: string; householdId: string | null };
function ident(): Ident {
  const raw = sessionStorage.getItem(ID_KEY);
  if (raw) return JSON.parse(raw) as Ident;
  const me = { userId: uid(), name: '', householdId: null };
  sessionStorage.setItem(ID_KEY, JSON.stringify(me));
  return me;
}
function setIdent(p: Partial<Ident>) {
  sessionStorage.setItem(ID_KEY, JSON.stringify({ ...ident(), ...p }));
}
const strip = <T,>({ household_id: _h, ...rest }: Row<T>) => rest as unknown as T;

export const demoStore: Store = {
  mode: 'demo',
  async me() { const i = ident(); return i.name ? { userId: i.userId, name: i.name } : null; },
  async signIn() { /* not needed in demo */ },
  async signOut() { sessionStorage.removeItem(ID_KEY); },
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
  subscribe(_hid, cb) {
    const onStorage = (e: StorageEvent) => { if (e.key === KEY) cb(); };
    window.addEventListener('storage', onStorage); // other tabs
    window.addEventListener('ehw-demo-change', cb); // this tab
    return () => { window.removeEventListener('storage', onStorage); window.removeEventListener('ehw-demo-change', cb); };
  },
};
