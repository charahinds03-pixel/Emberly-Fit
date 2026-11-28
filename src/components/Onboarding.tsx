import { useState } from 'react';
import { store } from '../lib/store';
import { SEED_RECIPES } from '../data/seed';
import { Flame } from './Icons';

export function SignIn() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [err, setErr] = useState('');
  return (
    <main className="onboard">
      <div className="row"><Flame /><strong style={{ fontSize: 18 }}>Emberly Health &amp; Wellness</strong></div>
      <h1 className="hero">Cook together,<br />eat better.</h1>
      <form className="card" onSubmit={async (e) => {
        e.preventDefault(); setErr('');
        try { await store.signIn(email.trim()); setSent(true); } catch (x) { setErr((x as Error).message); }
      }}>
        <label htmlFor="email">Email</label>
        <input id="email" className="input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@email.com" />
        <button className="btn" type="submit">Send me a sign-in link</button>
        {sent && <p className="muted">Check your email and tap the link to finish signing in.</p>}
        {err && <p className="error">{err}</p>}
      </form>
    </main>
  );
}

export function Onboarding({ onDone }: { onDone: (msg: string) => void }) {
  const [name, setName] = useState('');
  const [hh, setHh] = useState('');
  const [code, setCode] = useState(() => new URLSearchParams(location.search).get('join') ?? '');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const run = async (fn: () => Promise<string>) => {
    setErr('');
    if (!name.trim()) return setErr('Add your first name so your household knows who did what.');
    setBusy(true);
    try { store.setName(name.trim()); onDone(await fn()); } catch (x) { setErr((x as Error).message); } finally { setBusy(false); }
  };

  return (
    <main className="onboard">
      <div className="row"><Flame /><strong style={{ fontSize: 18 }}>Emberly Health &amp; Wellness</strong></div>
      <div>
        <h1 className="hero">Cook together,<br />eat better.</h1>
        <p className="muted" style={{ marginTop: 10, color: 'var(--ink)' }}>Share recipes, plan the week and split the grocery run with the people you live with.</p>
      </div>
      <div className="card">
        <label htmlFor="name">Your first name</label>
        <input id="name" className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Chara" autoComplete="given-name" />
      </div>
      <div className="card">
        <h2 style={{ fontSize: 17 }}>Start a household</h2>
        <label htmlFor="hh">Household name</label>
        <input id="hh" className="input" value={hh} onChange={(e) => setHh(e.target.value)} placeholder="Our Kitchen" />
        <button className="btn" disabled={busy} onClick={() => run(async () => {
          const h = await store.createHousehold(hh.trim() || 'Our Kitchen', name.trim());
          for (const r of SEED_RECIPES) await store.addRecipe(h.id, r);
          return 'Household created. Invite your people!';
        })}>Create household</button>
      </div>
      <div className="card">
        <h2 style={{ fontSize: 17 }}>Got an invite?</h2>
        <label htmlFor="code">Invite code</label>
        <div className="row">
          <input id="code" className="input" value={code} onChange={(e) => setCode(e.target.value)} placeholder="EMB-XXXXXXXX" autoCapitalize="characters" />
          <button className="btn ghost" disabled={busy || !code.trim()} onClick={() => run(async () => {
            const h = await store.joinHousehold(code, name.trim());
            return `You joined ${h.name}`;
          })}>Join</button>
        </div>
      </div>
      {err && <p className="error" role="alert">{err}</p>}
    </main>
  );
}
