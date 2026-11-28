// Cloud mode: Firebase (Auth + Firestore). Security rules live in firestore.rules.
//
// Data layout
//   users/{uid}                         { name, householdId }
//   users/{uid}/plans/{planId}          training plans (personal)
//   users/{uid}/logs/{YYYY-MM-DD}       sets, weights and reps logged that day
//   users/{uid}/pain/{id}               pain reports
//   inviteCodes/{code}                  { householdId }
//   households/{hid}                    { name, inviteCode, createdBy }
//   households/{hid}/members/{uid}      { display_name, role, code }
//   households/{hid}/recipes|plan|groceries|invites/{id}
import { initializeApp, type FirebaseOptions } from 'firebase/app';
import {
  getAuth, onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut, signInWithPopup, GoogleAuthProvider, type User,
} from 'firebase/auth';
import {
  initializeFirestore, doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc, addDoc, collection, writeBatch,
  onSnapshot, query, orderBy, serverTimestamp,
} from 'firebase/firestore';
import type { GroceryItem, Household, Invite, Member, PainReport, PlanEntry, Recipe, Store, TrainingPlan, WorkoutLog } from './types';
import { mergeGroceries } from './scale';

const newCode = () => 'EMB-' + crypto.randomUUID().replace(/-/g, '').slice(0, 8).toUpperCase();

export function makeCloudStore(config: FirebaseOptions): Store {
  const app = initializeApp(config);
  const auth = getAuth(app);
  // Plans from Claude often leave optional fields out; skip undefined instead of rejecting the save.
  const db = initializeFirestore(app, { ignoreUndefinedProperties: true });

  // Resolves once Firebase has restored any saved session.
  const ready = new Promise<User | null>((res) => { const off = onAuthStateChanged(auth, (u) => { off(); res(u); }); });
  const user = async () => { await ready; return auth.currentUser; };
  const uidOrThrow = async () => { const u = await user(); if (!u) throw new Error('Please sign in again.'); return u.uid; };
  const col = (hid: string, name: string) => collection(db, 'households', hid, name);
  const list = async <T,>(hid: string, name: string, order = 'created_at') =>
    (await getDocs(query(col(hid, name), orderBy(order)))).docs.map((d) => ({ id: d.id, ...d.data() }) as T);

  let cachedName = '';

  return {
    mode: 'cloud',
    async me() {
      const u = await user(); if (!u) return null;
      if (!cachedName) cachedName = ((await getDoc(doc(db, 'users', u.uid))).data()?.name as string) ?? '';
      return { userId: u.uid, name: cachedName };
    },
    async signIn(email, password, isNew) {
      if (isNew) await createUserWithEmailAndPassword(auth, email, password);
      else await signInWithEmailAndPassword(auth, email, password);
    },
    async signInWithGoogle() {
      const r = await signInWithPopup(auth, new GoogleAuthProvider());
      if (!cachedName) cachedName = (r.user.displayName ?? '').split(' ')[0];
    },
    async signOut() { cachedName = ''; await signOut(auth); },
    setName(name) { cachedName = name; },
    async myHousehold() {
      const u = await user(); if (!u) return null;
      const hid = (await getDoc(doc(db, 'users', u.uid))).data()?.householdId as string | undefined;
      if (!hid) return null;
      const h = await getDoc(doc(db, 'households', hid));
      if (!h.exists()) return null;
      return { id: h.id, name: h.data().name, invite_code: h.data().inviteCode };
    },
    async createHousehold(name, displayName) {
      const uid = await uidOrThrow();
      const ref = doc(collection(db, 'households'));
      const code = newCode();
      const b = writeBatch(db);
      b.set(ref, { name, inviteCode: code, createdBy: uid, created_at: serverTimestamp() });
      b.set(doc(db, 'inviteCodes', code), { householdId: ref.id });
      b.set(doc(ref, 'members', uid), { display_name: displayName, role: 'owner', code, joined_at: serverTimestamp() });
      b.set(doc(db, 'users', uid), { name: displayName, householdId: ref.id }, { merge: true });
      await b.commit();
      cachedName = displayName;
      return { id: ref.id, name, invite_code: code };
    },
    async joinHousehold(raw, displayName) {
      const uid = await uidOrThrow();
      const code = raw.trim().toUpperCase();
      const inv = await getDoc(doc(db, 'inviteCodes', code));
      if (!inv.exists()) throw new Error('That invite code did not match a household.');
      const hid = inv.data().householdId as string;
      await setDoc(doc(db, 'households', hid, 'members', uid), { display_name: displayName, role: 'member', code, joined_at: serverTimestamp() });
      await setDoc(doc(db, 'users', uid), { name: displayName, householdId: hid }, { merge: true });
      cachedName = displayName;
      const h = await getDoc(doc(db, 'households', hid));
      return { id: hid, name: h.data()!.name, invite_code: code } as Household;
    },
    async members(hid) {
      return (await getDocs(col(hid, 'members'))).docs.map((d) => ({ user_id: d.id, display_name: d.data().display_name, role: d.data().role }) as Member);
    },
    async invites(hid) {
      return (await list<{ id: string; contact: string; created_at: { toDate(): Date } | null }>(hid, 'invites'))
        .map((v) => ({ id: v.id, contact: v.contact, created_at: v.created_at?.toDate().toISOString() ?? '' }) as Invite);
    },
    async addInvite(hid, contact) { await addDoc(col(hid, 'invites'), { contact, created_at: serverTimestamp() }); },
    async recipes(hid) { return list<Recipe>(hid, 'recipes'); },
    async addRecipe(hid, r) { await addDoc(col(hid, 'recipes'), { ...r, created_at: serverTimestamp() }); },
    async plan(hid) { return (await getDocs(col(hid, 'plan'))).docs.map((d) => d.data() as PlanEntry); },
    async setPlan(hid, e) { await setDoc(doc(db, 'households', hid, 'plan', String(e.weekday)), e); },
    async groceries(hid) { return list<GroceryItem>(hid, 'groceries'); },
    async addGroceries(hid, items) {
      const { updates, inserts } = mergeGroceries(await this.groceries(hid), items);
      const b = writeBatch(db);
      for (const u of updates) b.update(doc(db, 'households', hid, 'groceries', u.id), { qty: u.qty, source: u.source });
      for (const n of inserts) b.set(doc(col(hid, 'groceries')), { ...n, checked_by: null, created_at: serverTimestamp() });
      await b.commit();
    },
    async setChecked(hid, id, by) { await updateDoc(doc(db, 'households', hid, 'groceries', id), { checked_by: by }); },
    async clearChecked(hid) {
      const b = writeBatch(db);
      for (const g of await this.groceries(hid)) if (g.checked_by) b.delete(doc(db, 'households', hid, 'groceries', g.id));
      await b.commit();
    },

    async plans() {
      const uid = await uidOrThrow();
      return (await getDocs(collection(db, 'users', uid, 'plans'))).docs.map((d) => ({ ...d.data(), id: d.id }) as TrainingPlan);
    },
    async savePlan(p) {
      const uid = await uidOrThrow();
      const b = writeBatch(db);
      if (p.active) for (const other of await this.plans()) if (other.id !== p.id && other.active) b.update(doc(db, 'users', uid, 'plans', other.id), { active: false });
      b.set(doc(db, 'users', uid, 'plans', p.id), p);
      await b.commit();
    },
    async deletePlan(id) { await deleteDoc(doc(db, 'users', await uidOrThrow(), 'plans', id)); },
    async getLog(date) {
      const d = await getDoc(doc(db, 'users', await uidOrThrow(), 'logs', date));
      return (d.data() as WorkoutLog | undefined) ?? { date, ex: {} };
    },
    async setLog(log) { await setDoc(doc(db, 'users', await uidOrThrow(), 'logs', log.date), log); },
    async allLogs() {
      return (await getDocs(collection(db, 'users', await uidOrThrow(), 'logs'))).docs.map((d) => d.data() as WorkoutLog).sort((a, b) => a.date.localeCompare(b.date));
    },
    async painReports() {
      return (await getDocs(collection(db, 'users', await uidOrThrow(), 'pain'))).docs.map((d) => ({ ...d.data(), id: d.id }) as PainReport).sort((a, b) => b.date.localeCompare(a.date));
    },
    async addPain(p) { await setDoc(doc(db, 'users', await uidOrThrow(), 'pain', p.id), p); },
    async deletePain(id) { await deleteDoc(doc(db, 'users', await uidOrThrow(), 'pain', id)); },

    subscribe(hid, cb) {
      const offs = ['members', 'recipes', 'plan', 'groceries', 'invites'].map((n) => onSnapshot(col(hid, n), () => cb(), () => {}));
      return () => offs.forEach((off) => off());
    },
  };
}
