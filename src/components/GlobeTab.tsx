import { useState } from 'react';
import { store } from '../lib/store';
import { DISHES } from '../data/globe';
import type { PlanEntry } from '../lib/types';

const LAND = [
  { left: '8%', top: '20%', width: '30%', height: '42%' },
  { left: '24%', top: '58%', width: '14%', height: '28%' },
  { left: '46%', top: '18%', width: '22%', height: '24%' },
  { left: '48%', top: '40%', width: '18%', height: '36%' },
  { left: '64%', top: '16%', width: '30%', height: '36%' },
];

export function GlobeTab({ hid, plan, toast }: { hid: string; plan: PlanEntry[]; toast: (m: string) => void }) {
  const [sel, setSel] = useState('bb');
  const d = DISHES.find((x) => x.id === sel)!;
  const sunday = plan.find((p) => p.weekday === 6) ?? { weekday: 6, title: '', recipe_id: null, cook: 'Both' };

  return (
    <>
      <h1 className="title">Food around the world</h1>
      <p className="muted">Tap a country to meet a dish, its real name and where it comes from.</p>
      <div className="globe" role="group" aria-label="Globe of dishes">
        {LAND.map((s, i) => <div key={i} className="land" style={s} aria-hidden="true" />)}
        {DISHES.map((x) => (
          <button key={x.id} className={`pin${x.id === sel ? ' on' : ''}`} style={{ left: `${x.x}%`, top: `${x.y}%` }}
            aria-label={x.country} aria-pressed={x.id === sel} onClick={() => setSel(x.id)}><span /></button>
        ))}
      </div>
      <article className="card" aria-live="polite">
        <div className="eyebrow">{d.country}</div>
        <h2 style={{ fontSize: 20, fontWeight: 800 }}>{d.dish}</h2>
        <p className="muted">Local name: <span lang="und">{d.local}</span></p>
        <p style={{ fontSize: 14, lineHeight: 1.55 }}>{d.story}</p>
        <button className="btn dark" onClick={async () => {
          await store.setPlan(hid, { ...sunday, title: d.dish, recipe_id: null, cook: 'Both' });
          toast(`${d.dish} is on for Sunday`);
        }}>Cook it together on Sunday</button>
      </article>
    </>
  );
}
