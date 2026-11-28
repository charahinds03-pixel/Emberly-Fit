import { useCallback, useEffect, useRef, useState } from 'react';
import { store } from './lib/store';
import type { DayKey, GroceryItem, Household, Invite, Me, Member, PainReport, PlanEntry, Recipe, TrainingPlan, WorkoutLog } from './lib/types';
import { TodayTab, WeekTab, PlansTab, ProgressTab, PainTab, PainSheet } from './components/Train';
import { streakDays, todayKey } from './lib/training';
import { Onboarding, SignIn } from './components/Onboarding';
import { HouseholdTab } from './components/HouseholdTab';
import { EmberMark } from './components/Ember';
import { RecipesTab } from './components/RecipesTab';
import { PlanTab } from './components/PlanTab';
import { GroceriesTab } from './components/GroceriesTab';
import { GlobeTab } from './components/GlobeTab';
import { BookIcon, CalIcon, CartIcon, ChartIcon, GlobeIcon, HomeIcon, ListIcon, PulseIcon, TodayIcon, UploadIcon } from './components/Icons';

type Tab = 'recipes' | 'plan' | 'groceries' | 'globe' | 'home' | 'today' | 'week' | 'plans' | 'progress' | 'pain';
type Mode = 'eat' | 'train';
type Data = { members: Member[]; invites: Invite[]; recipes: Recipe[]; plan: PlanEntry[]; groceries: GroceryItem[] };
const EMPTY: Data = { members: [], invites: [], recipes: [], plan: [], groceries: [] };

type TabDef = { id: Tab; label: string; Icon: () => React.JSX.Element };
const TABS: Record<Mode, TabDef[]> = {
  eat: [
    { id: 'recipes', label: 'Recipes', Icon: BookIcon },
    { id: 'plan', label: 'Meals', Icon: CalIcon },
    { id: 'groceries', label: 'Groceries', Icon: CartIcon },
    { id: 'globe', label: 'Globe', Icon: GlobeIcon },
    { id: 'home', label: 'Home', Icon: HomeIcon },
  ],
  train: [
    { id: 'today', label: 'Today', Icon: TodayIcon },
    { id: 'week', label: 'Week', Icon: ListIcon },
    { id: 'progress', label: 'Progress', Icon: ChartIcon },
    { id: 'pain', label: 'Pain log', Icon: PulseIcon },
    { id: 'plans', label: 'Plans', Icon: UploadIcon },
  ],
};
const savedMode = (): Mode => { try { return localStorage.getItem('ehw-mode') === 'train' ? 'train' : 'eat'; } catch { return 'eat'; } };

export default function App() {
  const [loading, setLoading] = useState(true);
  const [me, setMe] = useState<Me | null>(null);
  const [hh, setHh] = useState<Household | null>(null);
  const [data, setData] = useState<Data>(EMPTY);
  const [mode, setModeState] = useState<Mode>(savedMode);
  const [tab, setTab] = useState<Tab>(() => (savedMode() === 'train' ? 'today' : 'home'));
  const [plans, setPlans] = useState<TrainingPlan[]>([]);
  const [day, setDay] = useState<DayKey>(todayKey());
  const setMode = (m: Mode) => {
    setModeState(m); setTab(m === 'train' ? 'today' : 'recipes');
    try { localStorage.setItem('ehw-mode', m); } catch { /* ignore */ }
  };
  const [logs, setLogs] = useState<WorkoutLog[]>([]);
  const [pain, setPain] = useState<PainReport[]>([]);
  const [painFor, setPainFor] = useState<{ exercise?: string } | null>(null);
  const loadPlans = useCallback(() => { void store.plans().then(setPlans); }, []);
  const loadLogs = useCallback(() => { void store.allLogs().then(setLogs); }, []);
  const loadPain = useCallback(() => { void store.painReports().then(setPain); }, []);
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

  useEffect(() => { if (hh) { loadPlans(); loadLogs(); loadPain(); } }, [hh, loadPlans, loadLogs, loadPain]);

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
  const activePlan = plans.find((p) => p.active) ?? plans[0] ?? null;
  const streak = activePlan ? streakDays(activePlan, logs) : 0;
  return (
    <div className="app">
      <header className="topbar">
        <div className="row" style={{ gap: 10, minWidth: 0 }}>
          <EmberMark size={28} />
          <div style={{ minWidth: 0 }}>
            <div className="hh-name">{mode === 'train' ? `Hey ${myName}` : hh.name}</div>
            {mode === 'train' && streak > 0 && <div className="streak-mini">{streak}-day streak</div>}
          </div>
        </div>
        <div className="mode" role="tablist" aria-label="Mode">
          <button role="tab" aria-selected={mode === 'eat'} className={mode === 'eat' ? 'on' : ''} onClick={() => setMode('eat')}>Eat</button>
          <button role="tab" aria-selected={mode === 'train'} className={mode === 'train' ? 'on' : ''} onClick={() => setMode('train')}>Train</button>
        </div>
      </header>

      <main className="content">
        {tab === 'home' && <HouseholdTab household={hh} members={data.members} invites={data.invites} meId={me.userId} toast={toast}
          onSignOut={async () => { await store.signOut(); setHh(null); setData(EMPTY); await boot(); }} />}
        {tab === 'recipes' && <RecipesTab hid={hh.id} recipes={data.recipes} myName={myName} toast={toast} />}
        {tab === 'plan' && <PlanTab hid={hh.id} plan={data.plan} recipes={data.recipes} members={data.members} toast={toast} />}
        {tab === 'groceries' && <GroceriesTab hid={hh.id} items={data.groceries} myName={myName} />}
        {tab === 'globe' && <GlobeTab hid={hh.id} plan={data.plan} toast={toast} />}
        {tab === 'today' && <TodayTab plan={activePlan} day={day} setDay={setDay} toast={toast} logs={logs} streak={streak} onLogged={loadLogs} onPain={(exercise) => setPainFor({ exercise })} onPlanChange={loadPlans} />}
        {tab === 'progress' && <ProgressTab logs={logs} toast={toast} />}
        {tab === 'pain' && <PainTab reports={pain} reload={loadPain} onNew={() => setPainFor({})} toast={toast} />}
        {tab === 'week' && <WeekTab key={activePlan?.id} plan={activePlan} openDay={(d) => { setDay(d); setTab('today'); }} onPlanChange={loadPlans} toast={toast} />}
        {tab === 'plans' && <PlansTab plans={plans} reload={loadPlans} toast={toast} onImported={() => { setDay(todayKey()); setTab('week'); }} />}
      </main>

      <nav className="tabbar" aria-label="Main">
        {TABS[mode].map(({ id, label, Icon }) => (
          <button key={id} className={`tab${tab === id ? ' on' : ''}`} aria-current={tab === id ? 'page' : undefined} onClick={() => setTab(id)}>
            <Icon />{label}
          </button>
        ))}
      </nav>
      {painFor && <PainSheet exercise={painFor.exercise} onClose={() => setPainFor(null)} onSaved={() => { setPainFor(null); loadPain(); toast('Pain logged. See it anytime in Pain log.'); }} />}
      {msg && <div className="toast" role="status">{msg}</div>}
    </div>
  );
}
