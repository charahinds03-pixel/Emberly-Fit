// Cloud mode: Supabase (Postgres + auth + realtime). Schema in supabase/migrations.
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Household, Store } from './types';
import { mergeGroceries } from './scale';

const NAME_KEY = 'ehw-display-name';

function must<T>(r: { data: T | null; error: { message: string } | null }): T {
  if (r.error) throw new Error(r.error.message);
  return r.data as T;
}

export function makeCloudStore(url: string, anonKey: string): Store {
  const sb: SupabaseClient = createClient(url, anonKey);

  return {
    mode: 'cloud',
    async me() {
      const { data } = await sb.auth.getUser();
      if (!data.user) return null;
      return { userId: data.user.id, name: localStorage.getItem(NAME_KEY) ?? '' };
    },
    async signIn(email) {
      const { error } = await sb.auth.signInWithOtp({ email, options: { emailRedirectTo: window.location.origin } });
      if (error) throw new Error(error.message);
    },
    async signOut() { await sb.auth.signOut(); },
    setName(name) { localStorage.setItem(NAME_KEY, name); },
    async myHousehold() {
      const { data: u } = await sb.auth.getUser();
      if (!u.user) return null;
      const rows = must(await sb.from('household_members').select('display_name, households(id, name, invite_code)').eq('user_id', u.user.id).limit(1));
      const row = (rows as unknown as { display_name: string; households: Household }[])[0];
      if (!row) return null;
      if (!localStorage.getItem(NAME_KEY)) localStorage.setItem(NAME_KEY, row.display_name);
      return row.households;
    },
    async createHousehold(name, displayName) {
      return must(await sb.rpc('create_household', { p_name: name, p_display_name: displayName })) as Household;
    },
    async joinHousehold(code, displayName) {
      return must(await sb.rpc('join_household', { p_code: code, p_display_name: displayName })) as Household;
    },
    async members(hid) { return must(await sb.from('household_members').select('user_id, display_name, role').eq('household_id', hid)); },
    async invites(hid) { return must(await sb.from('invites').select('id, contact, created_at').eq('household_id', hid).order('created_at')); },
    async addInvite(hid, contact) {
      const { data: u } = await sb.auth.getUser();
      must(await sb.from('invites').insert({ household_id: hid, contact, invited_by: u.user!.id }));
    },
    async recipes(hid) { return must(await sb.from('recipes').select('*').eq('household_id', hid).order('created_at')); },
    async addRecipe(hid, r) { must(await sb.from('recipes').insert({ ...r, household_id: hid })); },
    async plan(hid) { return must(await sb.from('plan_entries').select('weekday, title, recipe_id, cook').eq('household_id', hid)); },
    async setPlan(hid, e) {
      must(await sb.from('plan_entries').upsert({ ...e, household_id: hid, updated_at: new Date().toISOString() }));
    },
    async groceries(hid) { return must(await sb.from('grocery_items').select('id, name, qty, unit, aisle, source, checked_by').eq('household_id', hid).order('created_at')); },
    async addGroceries(hid, items) {
      const existing = await this.groceries(hid);
      const { updates, inserts } = mergeGroceries(existing, items);
      for (const u of updates) must(await sb.from('grocery_items').update({ qty: u.qty, source: u.source }).eq('id', u.id));
      if (inserts.length) must(await sb.from('grocery_items').insert(inserts.map((i) => ({ ...i, household_id: hid }))));
    },
    async setChecked(_hid, id, by) { must(await sb.from('grocery_items').update({ checked_by: by }).eq('id', id)); },
    async clearChecked(hid) { must(await sb.from('grocery_items').delete().eq('household_id', hid).not('checked_by', 'is', null)); },
    subscribe(hid, cb) {
      const ch = sb.channel(`household-${hid}`);
      for (const table of ['household_members', 'recipes', 'plan_entries', 'grocery_items'])
        ch.on('postgres_changes', { event: '*', schema: 'public', table, filter: `household_id=eq.${hid}` }, () => cb());
      ch.subscribe();
      return () => { void sb.removeChannel(ch); };
    },
  };
}
