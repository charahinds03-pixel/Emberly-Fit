import { useState } from 'react';
import { store } from '../lib/store';
import { parseLine, scaleIngredient } from '../lib/scale';
import type { Ingredient, Recipe } from '../lib/types';

type Props = { hid: string; recipes: Recipe[]; myName: string; toast: (m: string) => void };

export function RecipesTab({ hid, recipes, myName, toast }: Props) {
  const [openId, setOpenId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const open = recipes.find((r) => r.id === openId);

  if (adding) return <AddRecipe hid={hid} myName={myName} onDone={(msg) => { setAdding(false); if (msg) toast(msg); }} />;
  if (open) return <RecipeDetail key={open.id} hid={hid} r={open} onBack={() => setOpenId(null)} toast={toast} />;

  return (
    <>
      <div className="row between">
        <h1 className="title">Recipe book</h1>
        <button className="btn small" onClick={() => setAdding(true)}>+ Add</button>
      </div>
      {recipes.length === 0 && <p className="muted">No recipes yet. Add your first one.</p>}
      {recipes.map((r) => (
        <button key={r.id} className="recipe-card" onClick={() => setOpenId(r.id)}>
          <span style={{ fontWeight: 800, fontSize: 16 }}>{r.name}</span>
          <span className="muted" style={{ fontSize: 13 }}>
            {[r.minutes && `${r.minutes} min`, r.tag, `serves ${r.base_servings}`].filter(Boolean).join(' · ')}
          </span>
          {r.added_by && <span className="tag" style={{ alignSelf: 'flex-start' }}>{r.added_by}</span>}
        </button>
      ))}
    </>
  );
}

function RecipeDetail({ hid, r, onBack, toast }: { hid: string; r: Recipe; onBack: () => void; toast: (m: string) => void }) {
  const [serv, setServ] = useState(r.base_servings);
  const f = serv / r.base_servings;
  return (
    <>
      <button className="link" onClick={onBack}>‹ All recipes</button>
      <h1 className="title">{r.name}</h1>
      <p className="muted">{[r.minutes && `${r.minutes} min`, r.tag, r.added_by].filter(Boolean).join(' · ')}</p>

      <section className="card row between" style={{ flexDirection: 'row' }}>
        <div><div style={{ fontWeight: 800 }}>Servings</div><div className="muted" style={{ fontSize: 12 }}>Original serves {r.base_servings}</div></div>
        <div className="stepper">
          <button aria-label="Fewer servings" onClick={() => setServ(Math.max(1, serv - 1))}>−</button>
          <span style={{ fontSize: 20, fontWeight: 800, minWidth: 26, textAlign: 'center' }} aria-live="polite">{serv}</span>
          <button className="plus" aria-label="More servings" onClick={() => setServ(Math.min(40, serv + 1))}>+</button>
        </div>
      </section>

      <section className="card" style={{ padding: '4px 16px', gap: 0 }}>
        {r.ingredients.map((i, k) => (
          <div className="list-item between" key={k} style={{ fontSize: 14 }}>
            <span>{i.name}</span><strong style={{ whiteSpace: 'nowrap' }}>{scaleIngredient(i, f)}</strong>
          </div>
        ))}
      </section>

      {r.swaps.length > 0 && (
        <section className="swap-card">
          <strong>Healthier, same flavor</strong>
          {r.swaps.map((s, k) => <p key={k} style={{ fontSize: 14, lineHeight: 1.45 }}>{s}</p>)}
        </section>
      )}
      {(r.pair || r.freeze) && (
        <div className="grid2">
          {r.pair && <div className="card" style={{ fontSize: 13, gap: 4 }}><strong>Pair it with</strong>{r.pair}</div>}
          {r.freeze && <div className="card" style={{ fontSize: 13, gap: 4 }}><strong>Freezing</strong>{r.freeze}</div>}
        </div>
      )}
      {r.tools.length > 0 && <p className="muted"><strong style={{ color: 'var(--ink)' }}>You'll need:</strong> {r.tools.join(', ')}</p>}
      <button className="btn" onClick={async () => {
        await store.addGroceries(hid, r.ingredients.map((i) => ({
          name: i.name, qty: i.qty == null ? null : i.qty * f, unit: i.unit, aisle: i.aisle, source: r.name,
        })));
        toast(`Added ${r.name} (${serv} servings) to groceries`);
      }}>Add ingredients to groceries</button>
    </>
  );
}

function AddRecipe({ hid, myName, onDone }: { hid: string; myName: string; onDone: (msg?: string) => void }) {
  const [name, setName] = useState('');
  const [serv, setServ] = useState(2);
  const [minutes, setMinutes] = useState('');
  const [lines, setLines] = useState('');
  const [tools, setTools] = useState('');
  const [freeze, setFreeze] = useState('');
  return (
    <form style={{ display: 'contents' }} onSubmit={async (e) => {
      e.preventDefault(); if (!name.trim()) return;
      await store.addRecipe(hid, {
        name: name.trim(), base_servings: serv, minutes: minutes ? Number(minutes) : null, tag: null,
        ingredients: lines.split('\n').map(parseLine).filter((x): x is Ingredient => !!x),
        swaps: [], pair: null, freeze: freeze.trim() || null,
        tools: tools.split(',').map((t) => t.trim()).filter(Boolean), added_by: `Added by ${myName}`,
      });
      onDone(`${name.trim()} saved to your recipe book`);
    }}>
      <button type="button" className="link" onClick={() => onDone()}>‹ Cancel</button>
      <h1 className="title">New recipe</h1>
      <div className="card">
        <label htmlFor="rn">Name</label>
        <input id="rn" className="input" value={name} onChange={(e) => setName(e.target.value)} required />
        <div className="grid2">
          <div><label htmlFor="rs">Serves</label><input id="rs" className="input" type="number" min={1} value={serv} onChange={(e) => setServ(Math.max(1, Number(e.target.value) || 1))} /></div>
          <div><label htmlFor="rm">Minutes</label><input id="rm" className="input" type="number" min={0} value={minutes} onChange={(e) => setMinutes(e.target.value)} /></div>
        </div>
        <label htmlFor="ri">Ingredients, one per line</label>
        <textarea id="ri" className="input" value={lines} onChange={(e) => setLines(e.target.value)} placeholder={'2 cups rice\n1 1/2 tbsp soy sauce\n3 eggs'} />
        <label htmlFor="rt">Utensils (comma separated)</label>
        <input id="rt" className="input" value={tools} onChange={(e) => setTools(e.target.value)} placeholder="pot, whisk" />
        <label htmlFor="rf">Freezing notes</label>
        <input id="rf" className="input" value={freeze} onChange={(e) => setFreeze(e.target.value)} placeholder="Freezes well for 2 months" />
      </div>
      <p className="muted">Healthier swap suggestions will come from the vetted nutrition engine in a later version.</p>
      <button className="btn" type="submit">Save recipe</button>
    </form>
  );
}
