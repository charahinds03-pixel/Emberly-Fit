import { useState } from 'react';
import { store } from '../lib/store';
import { fmtQty } from '../lib/scale';
import type { GroceryItem } from '../lib/types';
import { CheckIcon } from './Icons';

const STORES = ["Mariano's", 'Jewel-Osco', 'Whole Foods', "Trader Joe's", 'Other'];
const AISLE_ORDER = ['Produce', 'Protein', 'Dairy', 'Pantry', 'Frozen', 'Other'];

type Props = { hid: string; items: GroceryItem[]; myName: string };

export function GroceriesTab({ hid, items, myName }: Props) {
  const [shop, setShop] = useState(() => localStorage.getItem('ehw-store') ?? STORES[0]);
  const left = items.filter((i) => !i.checked_by).length;
  const aisles = AISLE_ORDER.filter((a) => items.some((i) => (i.aisle || 'Other') === a));

  return (
    <>
      <div className="row between">
        <h1 className="title">Groceries</h1>
        <span className="muted">{left} left</span>
      </div>
      <div className="row" style={{ flexWrap: 'wrap', gap: 8 }} role="group" aria-label="Store">
        {STORES.map((s) => (
          <button key={s} className={`chip${s === shop ? ' on' : ''}`} aria-pressed={s === shop}
            onClick={() => { setShop(s); localStorage.setItem('ehw-store', s); }}>{s}</button>
        ))}
      </div>
      {items.length === 0 && <p className="muted">Empty for now. Open a recipe or your weekly plan and add its ingredients.</p>}
      {aisles.map((a) => (
        <section key={a}>
          <div className="eyebrow" style={{ margin: '4px 0 6px' }}>{a}</div>
          <div className="card" style={{ padding: '2px 14px', gap: 0 }}>
            {items.filter((i) => (i.aisle || 'Other') === a).map((i) => {
              const on = !!i.checked_by;
              return (
                <button key={i.id} className="grocery-btn" aria-pressed={on}
                  onClick={() => store.setChecked(hid, i.id, on ? null : myName)}>
                  <span className={`check${on ? ' on' : ''}`}>{on && <CheckIcon />}</span>
                  <span style={{ flex: 1 }}>
                    <span className={on ? 'struck' : ''} style={{ fontWeight: 600 }}>{i.name}</span>
                    <span className="muted" style={{ display: 'block', fontSize: 12 }}>
                      {[i.qty != null ? `${fmtQty(i.qty)} ${i.unit}`.trim() : i.unit, i.source].filter(Boolean).join(' · ')}
                    </span>
                  </span>
                  {on && <span style={{ fontSize: 12, fontWeight: 700 }}>{i.checked_by}</span>}
                </button>
              );
            })}
          </div>
        </section>
      ))}
      {items.some((i) => i.checked_by) && (
        <button className="btn ghost" onClick={() => store.clearChecked(hid)}>Clear checked items</button>
      )}
    </>
  );
}
