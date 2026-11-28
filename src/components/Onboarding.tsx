import { useState } from 'react';
import { store } from '../lib/store';
import { SEED_RECIPES } from '../data/seed';
import { EmberMark } from './Ember';

export function SignIn() {
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [isNew, setIsNew] = useState(false);
  const [err, setErr] = useState('');
  return (
    <main className="onboard">
      <div className="row"><EmberMark size={32} /><strong style={{ fontSize: 18 }}>Emberly Health &amp; Wellness</strong></div>
      <h1 className="hero">Eat well.<br />Train smart.</h1>
      <button className="btn dark" onClick={async () => {
        setErr('');
        try { await store.signInWithGoogle(); location.reload(); }
        catch (x) { setErr((x as Error).message.replace('Firebase: ', '')); }
      }}>Continue with Google</button>
      <p className="muted" style={{ textAlign: 'center' }}>or use email</p>
      <form className="card" onSubmit={async (e) => {
        e.preventDefault(); setErr('');
        try { await store.signIn(email.trim(), pw, isNew); location.reload(); }
        catch (x) { setErr((x as Error).message.replace('Firebase: ', '')); }
      }}>
        <label htmlFor="email">Email</label>
        <input id="email" className="input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
        <label htmlFor="pw">Password</label>
        <input id="pw" className="input" type="password" required minLength={6} value={pw} onChange={(e) => setPw(e.target.value)} autoComplete={isNew ? 'new-password' : 'current-password'} />
        <button className="btn" type="submit">{isNew ? 'Create account' : 'Sign in'}</button>
        <button type="button" className="link" onClick={() => setIsNew(!isNew)}>{isNew ? 'I already have an account' : 'New here? Create an account'}</button>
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
      <div className="row"><EmberMark size={32} /><strong style={{ fontSize: 18 }}>Emberly Health &amp; Wellness</strong></div>
      <div>
        <h1 className="hero">Eat well.<br />Train smart.</h1>
        <p className="muted" style={{ marginTop: 10, color: 'var(--ink)' }}>Share recipes and groceries with your household, and follow your own workout plan at the gym.</p>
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
