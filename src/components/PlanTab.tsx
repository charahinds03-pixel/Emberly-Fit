import { store } from '../lib/store';
import { COOKS, DAYS } from '../data/seed';
import type { Member, PlanEntry, Recipe } from '../lib/types';

type Props = { hid: string; plan: PlanEntry[]; recipes: Recipe[]; members: Member[]; toast: (m: string) => void };

export function PlanTab({ hid, plan, recipes, members, toast }: Props) {
  const cooks = [...members.map((m) => m.display_name), ...COOKS];
  const entry = (d: number): PlanEntry => plan.find((p) => p.weekday === d) ?? { weekday: d, title: '', recipe_id: null, cook: 'Anyone' };

  const addWeekToGroceries = async () => {
    const items = plan.flatMap((p) => recipes.find((r) => r.id === p.recipe_id)?.ingredients.map((i) => ({
      name: i.name, qty: i.qty, unit: i.unit, aisle: i.aisle, source: recipes.find((r) => r.id === p.recipe_id)!.name,
    })) ?? []);
    if (!items.length) return toast('Pick recipes for some days first');
    await store.addGroceries(hid, items);
    toast('This week’s ingredients are on the grocery list');
  };

  return (
    <>
      <h1 className="title">This week</h1>
      <p className="muted">Pick a recipe for each day and tap who’s cooking.</p>
      {DAYS.map((label, d) => {
        const e = entry(d);
        return (
          <div key={d} className="card" style={{ flexDirection: 'row', alignItems: 'center', padding: 10 }}>
            <span className="day">{label}</span>
            <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>
              <label htmlFor={`d${d}`} style={{ position: 'absolute', left: -9999 }}>{label} meal</label>
              <select id={`d${d}`} className="input" style={{ minHeight: 40, padding: '6px 10px' }}
                value={e.recipe_id ?? (e.title ? `t:${e.title}` : '')}
                onChange={(ev) => {
                  const v = ev.target.value;
                  const r = recipes.find((x) => x.id === v);
                  const title = r ? r.name : v.startsWith('t:') ? v.slice(2) : v === 'out' ? 'Eating out' : v === 'left' ? 'Leftovers' : '';
                  void store.setPlan(hid, { ...e, recipe_id: r ? r.id : null, title });
                }}>
                <option value="">Nothing planned</option>
                {recipes.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
                <option value="left">Leftovers</option>
                <option value="out">Eating out</option>
                {e.title && !e.recipe_id && !['Leftovers', 'Eating out'].includes(e.title) && <option value={`t:${e.title}`}>{e.title}</option>}
              </select>
            </div>
            <button className="chip" aria-label={`${label}: ${e.cook} is cooking. Tap to change.`}
              onClick={() => store.setPlan(hid, { ...e, cook: cooks[(cooks.indexOf(e.cook) + 1) % cooks.length] })}>
              {e.cook}
            </button>
          </div>
        );
      })}
      <button className="btn" onClick={addWeekToGroceries}>Add the week to groceries</button>
    </>
  );
}
