import { useCallback, useEffect, useRef, useState } from 'react';
import { store } from './lib/store';
import type { GroceryItem, Household, Invite, Me, Member, PlanEntry, Recipe } from './lib/types';
import { Onboarding, SignIn } from './components/Onboarding';
import { HouseholdTab, avatarStyle, initials } from './components/HouseholdTab';
import { RecipesTab } from './components/RecipesTab';
import { PlanTab } from './components/PlanTab';
import { GroceriesTab } from './components/GroceriesTab';
import { GlobeTab } from './components/GlobeTab';
import { BookIcon, CalIcon, CartIcon, GlobeIcon, HomeIcon } from './components/Icons';

type Tab = 'recipes' | 'plan' | 'groceries' | 'globe' | 'home';
type Data = { members: Member[]; invites: Invite[]; recipes: Recipe[]; plan: PlanEntry[]; groceries: GroceryItem[] };
const EMPTY: Data = { members: [], invites: [], recipes: [], plan: [], groceries: [] };

const TABS: { id: Tab; label: string; Icon: () => React.JSX.Element }[] = [
  { id: 'recipes', label: 'Recipes', Icon: BookIcon },
  { id: 'plan', label: 'Plan', Icon: CalIcon },
  { id: 'groceries', label: 'Groceries', Icon: CartIcon },
  { id: 'globe', label: 'Globe', Icon: GlobeIcon },
  { id: 'home', label: 'Home', Icon: HomeIcon },
];

export default function App() {
  const [loading, setLoading] = useState(true);
  const [me, setMe] = useState<Me | null>(null);
  const [hh, setHh] = useState<Household | null>(null);
  const [data, setData] = useState<Data>(EMPTY);
  const [tab, setTab] = useState<Tab>('home');
  const [msg, setMsg] = useState('');
  const timer = useRef<number | undefined>(undefined);

  const toast = useCallback((m: string) => {
    setMsg(m); window.clearTimeout(timer.current); timer.current = window.setTimeout(() => setMsg(''), 2600);
  }, []);

  const boot = useCallback(async () => {
    const m = await store.me();
    const h = m || store.mode === 'demo' ? await store.myHousehold() : null;
    setMe(await store.me()); setHh(h); setLoading(false);
  }, []);
  useEffect(() => { void boot(); }, [boot]);

  const refresh = useCallback(async (hid: string) => {
    const [members, invites, recipes, plan, groceries] = await Promise.all([
      store.members(hid), store.invites(hid), store.recipes(hid), store.plan(hid), store.groceries(hid),
    ]);
    setData({ members, invites, recipes, plan, groceries });
  }, []);

  useEffect(() => {
    if (!hh) return;
    void refresh(hh.id);
    return store.subscribe(hh.id, () => void refresh(hh.id));
  }, [hh, refresh]);

  if (loading) return <div className="onboard"><p className="muted">Loading…</p></div>;
  if (store.mode === 'cloud' && !me) return <SignIn />;
  if (!hh || !me?.name) {
    return <Onboarding onDone={async (m) => {
      await boot(); history.replaceState(null, '', location.pathname); setTab(m.startsWith('You joined') ? 'recipes' : 'home'); toast(m);
    }} />;
  }

  const myName = me.name;
  return (
    <div className="app">
      {store.mode === 'demo' && <div className="banner">Demo mode · data stays in this browser</div>}
      <header className="topbar">
        <div>
          <div className="eyebrow">Household</div>
          <div className="hh-name">{hh.name}</div>
        </div>
        <div className="avatars" aria-label={`${data.members.length} members`}>
          {data.members.map((m, i) => <span key={m.user_id} className="avatar" style={avatarStyle(i)} title={m.display_name}>{initials(m.display_name)}</span>)}
        </div>
      </header>

      <main className="content">
        {tab === 'home' && <HouseholdTab household={hh} members={data.members} invites={data.invites} meId={me.userId} toast={toast}
          onSignOut={async () => { await store.signOut(); setHh(null); setData(EMPTY); await boot(); }} />}
        {tab === 'recipes' && <RecipesTab hid={hh.id} recipes={data.recipes} myName={myName} toast={toast} />}
        {tab === 'plan' && <PlanTab hid={hh.id} plan={data.plan} recipes={data.recipes} members={data.members} toast={toast} />}
        {tab === 'groceries' && <GroceriesTab hid={hh.id} items={data.groceries} myName={myName} />}
        {tab === 'globe' && <GlobeTab hid={hh.id} plan={data.plan} toast={toast} />}
      </main>

      <nav className="tabbar" aria-label="Main">
        {TABS.map(({ id, label, Icon }) => (
          <button key={id} className={`tab${tab === id ? ' on' : ''}`} aria-current={tab === id ? 'page' : undefined} onClick={() => setTab(id)}>
            <Icon />{label}
          </button>
        ))}
      </nav>
      {msg && <div className="toast" role="status">{msg}</div>}
    </div>
  );
}
