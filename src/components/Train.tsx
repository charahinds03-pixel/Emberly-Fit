import { useEffect, useRef, useState } from 'react';
import { store } from '../lib/store';
import { DAY_KEYS, type DayKey, type TrainingPlan, type WorkoutLog } from '../lib/types';
import { CLAUDE_PROMPT, DAY_LABELS, DAY_NAMES, dateOf, dayOf, describe, exKey, parsePlan, setCount, todayKey, weekIndex } from '../lib/training';
import { CheckIcon } from './Icons';

// ---------------- Today ----------------
export function TodayTab({ plan, day, setDay, toast }: { plan: TrainingPlan | null; day: DayKey; setDay: (d: DayKey) => void; toast: (m: string) => void }) {
  const date = dateOf(day);
  const [log, setLog] = useState<WorkoutLog>({ date, done: {} });
  const [rest, setRest] = useState<{ left: number; label: string } | null>(null);
  const tick = useRef<number | undefined>(undefined);

  useEffect(() => { let live = true; void store.getLog(date).then((l) => { if (live) setLog(l); }); return () => { live = false; }; }, [date]);
  useEffect(() => {
    if (!rest) return;
    if (rest.left <= 0) { navigator.vibrate?.(300); setRest(null); return; }
    tick.current = window.setTimeout(() => setRest((r) => (r ? { ...r, left: r.left - 1 } : r)), 1000);
    return () => window.clearTimeout(tick.current);
  }, [rest]);

  if (!plan) return <><h1 className="title">Today</h1><p className="muted">No active plan yet. Go to Plans to import one.</p></>;
  const w = dayOf(plan, day);
  const isToday = day === todayKey();

  let total = 0, done = 0;
  w?.blocks.forEach((b, bi) => b.exercises.forEach((x, ei) => {
    const n = setCount(x); total += n; done += (log.done[exKey(bi, ei)] ?? []).filter(Boolean).length;
  }));

  const toggle = (bi: number, ei: number, si: number) => {
    const x = w!.blocks[bi].exercises[ei];
    const key = exKey(bi, ei);
    const arr = [...(log.done[key] ?? Array(setCount(x)).fill(false))];
    arr[si] = !arr[si];
    const next = { date, done: { ...log.done, [key]: arr } };
    setLog(next); void store.setLog(next);
    if (arr[si] && x.rest && arr.some((v) => !v)) setRest({ left: x.rest, label: x.name });
    if (arr[si] && done + 1 === total) toast('Workout complete. Nice work!');
  };

  return (
    <>
      <div className="days" role="group" aria-label="Day">
        {DAY_KEYS.map((k) => (
          <button key={k} className={`chip${k === day ? ' on' : ''}`} aria-pressed={k === day} onClick={() => setDay(k)}
            style={k === todayKey() && k !== day ? { borderColor: 'var(--ink)', borderWidth: 2 } : undefined}>
            {DAY_LABELS[k]}
          </button>
        ))}
      </div>
      <div>
        <div className="eyebrow">{isToday ? 'Today' : DAY_NAMES[day]} · week {weekIndex(plan) + 1} of {plan.weeks.length}</div>
        <h1 className="title">{w ? w.title : 'Rest day'}</h1>
        {w && <p className="muted">{[w.focus, w.minutes && `${w.minutes} min`].filter(Boolean).join(' · ')}</p>}
      </div>

      {!w && <section className="card"><p>Nothing scheduled. Recover, stretch, hydrate.</p></section>}
      {w && (
        <>
          <div className="progress" aria-label={`${done} of ${total} sets done`}><span style={{ width: `${total ? (done / total) * 100 : 0}%` }} /></div>
          {w.notes && <p className="muted">{w.notes}</p>}
          {w.blocks.map((b, bi) => (
            <section key={bi}>
              <div className="eyebrow" style={{ margin: '4px 0 6px' }}>{b.name}</div>
              <div className="card" style={{ gap: 0, padding: '4px 16px' }}>
                {b.exercises.map((x, ei) => {
                  const sets = log.done[exKey(bi, ei)] ?? [];
                  const n = setCount(x);
                  const allDone = sets.filter(Boolean).length >= n;
                  return (
                    <div key={ei} className="exercise">
                      <div className="row between" style={{ alignItems: 'flex-start' }}>
                        <div style={{ minWidth: 0 }}>
                          <div className={allDone ? 'struck' : ''} style={{ fontWeight: 800, fontSize: 16 }}>{x.name}</div>
                          <div className="muted" style={{ fontSize: 13 }}>{describe(x)}</div>
                        </div>
                        {x.video && <a href={x.video} target="_blank" rel="noreferrer" className="chip" style={{ display: 'grid', placeItems: 'center', textDecoration: 'none', color: 'inherit' }}>Demo</a>}
                      </div>
                      {x.notes && <p style={{ fontSize: 13, lineHeight: 1.4 }}>{x.notes}</p>}
                      <div className="row" style={{ flexWrap: 'wrap', gap: 8 }}>
                        {Array.from({ length: n }, (_, si) => (
                          <button key={si} className={`set${sets[si] ? ' on' : ''}`} aria-pressed={!!sets[si]}
                            aria-label={`${x.name} ${n > 1 ? `set ${si + 1}` : ''} ${sets[si] ? 'done' : 'not done'}`}
                            onClick={() => toggle(bi, ei, si)}>
                            {sets[si] ? <CheckIcon /> : n > 1 ? si + 1 : 'Done'}
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </>
      )}
      {rest && (
        <div className="rest" role="timer" aria-live="polite">
          <div><div style={{ fontSize: 12, fontWeight: 700, opacity: 0.85 }}>Rest · {rest.label}</div>
            <div style={{ fontSize: 28, fontWeight: 800 }}>{Math.floor(rest.left / 60)}:{String(rest.left % 60).padStart(2, '0')}</div></div>
          <div className="row">
            <button className="btn small soft" onClick={() => setRest({ ...rest, left: rest.left + 15 })}>+15s</button>
            <button className="btn small" onClick={() => setRest(null)}>Skip</button>
          </div>
        </div>
      )}
    </>
  );
}

// ---------------- Week ----------------
export function WeekTab({ plan, openDay }: { plan: TrainingPlan | null; openDay: (d: DayKey) => void }) {
  const [wk, setWk] = useState(() => (plan ? weekIndex(plan) : 0));
  if (!plan) return <><h1 className="title">This week</h1><p className="muted">No active plan yet. Go to Plans to import one.</p></>;
  const current = weekIndex(plan);
  const week = plan.weeks[wk] ?? {};
  return (
    <>
      <h1 className="title">{plan.name}</h1>
      {plan.weeks.length > 1 && (
        <div className="row" style={{ flexWrap: 'wrap', gap: 8 }} role="group" aria-label="Week of cycle">
          {plan.weeks.map((_, i) => (
            <button key={i} className={`chip${i === wk ? ' on' : ''}`} aria-pressed={i === wk} onClick={() => setWk(i)}>Week {i + 1}{i === current ? ' (now)' : ''}</button>
          ))}
        </div>
      )}
      {DAY_KEYS.map((k) => {
        const d = week[k];
        const clickable = wk === current;
        return (
          <button key={k} className="recipe-card" style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }} disabled={!clickable} onClick={() => openDay(k)}>
            <span className="day" style={k === todayKey() && clickable ? { background: 'var(--cyan)' } : undefined}>{DAY_LABELS[k]}</span>
            <span style={{ flex: 1 }}>
              <span style={{ display: 'block', fontWeight: 800 }}>{d ? d.title : 'Rest'}</span>
              <span className="muted" style={{ fontSize: 13 }}>{d ? [d.focus, d.minutes && `${d.minutes} min`, ((n) => `${n} exercise${n === 1 ? '' : 's'}`)(d.blocks.reduce((s, b) => s + b.exercises.length, 0))].filter(Boolean).join(' · ') : 'Recover'}</span>
            </span>
          </button>
        );
      })}
      {plan.notes && <p className="muted">{plan.notes}</p>}
    </>
  );
}

// ---------------- Plans ----------------
export function PlansTab({ plans, reload, toast }: { plans: TrainingPlan[]; reload: () => void; toast: (m: string) => void }) {
  const [text, setText] = useState('');
  const [err, setErr] = useState('');
  const [armed, setArmed] = useState<string | null>(null);

  const importText = async (t: string) => {
    setErr('');
    try {
      const p = parsePlan(t);
      await store.savePlan({ ...p, id: crypto.randomUUID(), active: true });
      setText(''); reload(); toast(`Imported "${p.name}". It's now your active plan.`);
    } catch (x) { setErr((x as Error).message); }
  };

  return (
    <>
      <h1 className="title">Training plans</h1>
      {plans.map((p) => (
        <div key={p.id} className="card">
          <div className="row between">
            <div style={{ minWidth: 0 }}>
              <div style={{ fontWeight: 800 }}>{p.name}</div>
              <div className="muted" style={{ fontSize: 13 }}>{p.weeks.length === 1 ? 'Repeats weekly' : `${p.weeks.length}-week cycle`} · from {p.startDate}</div>
            </div>
            {p.active ? <span className="tag">Active</span> : (
              <button className="btn small soft" onClick={async () => { await store.savePlan({ ...p, active: true }); reload(); }}>Use</button>
            )}
          </div>
          <button className="link" style={{ minHeight: 32, padding: 0 }} onClick={async () => {
            if (armed !== p.id) { setArmed(p.id); return; }
            setArmed(null); await store.deletePlan(p.id); reload();
          }}>{armed === p.id ? 'Tap again to delete' : 'Delete'}</button>
        </div>
      ))}

      <section className="card">
        <h2 style={{ fontSize: 17 }}>Import a plan from Claude</h2>
        <ol className="muted" style={{ margin: 0, paddingLeft: 18, display: 'grid', gap: 4 }}>
          <li>Copy the format below and send it to Claude with your goals, schedule and anything your trainer wants you to follow.</li>
          <li>Paste Claude's reply here, or upload the .json file.</li>
        </ol>
        <button className="btn soft" onClick={async () => {
          try { await navigator.clipboard.writeText(CLAUDE_PROMPT); toast('Format copied. Paste it into Claude.'); }
          catch { setText(CLAUDE_PROMPT); toast('Copy the format from the box below.'); }
        }}>Copy the format for Claude</button>
        <label htmlFor="plan-json">Plan JSON</label>
        <textarea id="plan-json" className="input" value={text} onChange={(e) => setText(e.target.value)} placeholder='{ "name": "...", "weeks": [ ... ] }' style={{ fontFamily: 'ui-monospace, monospace', fontSize: 13 }} />
        <div className="row">
          <button className="btn" style={{ flex: 1 }} disabled={!text.trim()} onClick={() => importText(text)}>Import</button>
          <label className="btn ghost" style={{ display: 'grid', placeItems: 'center', color: 'var(--ink)', fontSize: 15 }}>
            Upload file
            <input type="file" accept=".json,application/json,text/plain" style={{ display: 'none' }}
              onChange={async (e) => { const f = e.target.files?.[0]; if (f) await importText(await f.text()); e.target.value = ''; }} />
          </label>
        </div>
        {err && <p className="error" role="alert">{err}</p>}
      </section>
    </>
  );
}
