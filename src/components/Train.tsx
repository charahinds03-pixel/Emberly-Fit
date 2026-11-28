import { useEffect, useRef, useState } from 'react';
import { store } from '../lib/store';
import { DAY_KEYS, type DayKey, type PainReport, type SetEntry, type TrainingPlan, type WorkoutLog } from '../lib/types';
import { CLAUDE_PROMPT, DAY_LABELS, DAY_NAMES, dateOf, dayOf, daysUntilStart, startLabel, describe, doctorNote, exKey, historyByExercise, isLoggable, lastSets, logsToCsv, painSummary, parsePlan, plannedReps, setCount, todayKey, weekIndex } from '../lib/training';
import { CheckIcon } from './Icons';
import { Ember, EMBER_MOOD_LABEL, emberMood } from './Ember';

// ---------------- Today ----------------
type TodayProps = { plan: TrainingPlan | null; day: DayKey; setDay: (d: DayKey) => void; toast: (m: string) => void; logs: WorkoutLog[]; streak: number; onLogged: () => void; onPain: (exercise?: string) => void };

export function TodayTab({ plan, day, setDay, toast, logs, streak, onLogged, onPain }: TodayProps) {
  // Doing a later day's workout early still logs it under today's date.
  const date = [dateOf(day), dateOf(todayKey())].sort()[0];
  // Keys include the weekday, so doing Sunday's workout early on Saturday doesn't mix with Saturday's.
  const k = (bi: number, ei: number) => `${day}:${exKey(bi, ei)}`;
  const [log, setLog] = useState<WorkoutLog>({ date, ex: {} });
  const [rest, setRest] = useState<{ left: number; label: string } | null>(null);
  const [party, setParty] = useState(false);
  const tick = useRef<number | undefined>(undefined);
  const save = useRef<number | undefined>(undefined);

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

  // A fresh exercise starts with the plan's reps and the weight you used last time.
  const entry = (bi: number, ei: number) => {
    const x = w!.blocks[bi].exercises[ei];
    const saved = log.ex[k(bi, ei)];
    if (saved) return saved;
    const prev = isLoggable(x) ? lastSets(logs, x.name, date) : null;
    return {
      name: x.name, unit: 'lb',
      sets: Array.from({ length: setCount(x) }, (_, si) => (isLoggable(x)
        ? { done: false, weight: prev?.[si]?.weight ?? prev?.[0]?.weight ?? null, reps: plannedReps(x) }
        : { done: false })),
    };
  };
  const loggables = w ? w.blocks.flatMap((b, bi) => b.exercises.map((x, ei) => ({ x, bi, ei })).filter(({ x }) => isLoggable(x))) : [];
  const bumped = !!log.bump;
  let total = 0, done = 0;
  w?.blocks.forEach((b, bi) => b.exercises.forEach((x, ei) => { total += setCount(x); done += entry(bi, ei).sets.filter((z) => z.done).length; }));

  const write = (next: WorkoutLog, now = false) => {
    setLog(next);
    window.clearTimeout(save.current);
    save.current = window.setTimeout(() => { void store.setLog(next).then(onLogged); }, now ? 0 : 500);
  };
  const update = (bi: number, ei: number, si: number, patch: Partial<SetEntry>, now = false) => {
    const e = entry(bi, ei);
    const sets = e.sets.map((z, i) => (i === si ? { ...z, ...patch } : z));
    write({ ...log, date, ex: { ...log.ex, [k(bi, ei)]: { ...e, sets } } }, now);
    return sets;
  };
  const toggle = (bi: number, ei: number, si: number) => {
    const x = w!.blocks[bi].exercises[ei];
    const cur = entry(bi, ei).sets[si];
    const fill: Partial<SetEntry> = { done: !cur.done };
    const before = entry(bi, ei).sets[si - 1]; // typed a new weight on set 1? carry it forward
    if (!cur.done && before?.done && before.weight != null && cur.weight === entry(bi, ei).sets[0].weight && si > 0) fill.weight = before.weight;
    const sets = update(bi, ei, si, fill, true);
    if (fill.done && x.rest && sets.some((z) => !z.done)) setRest({ left: x.rest, label: x.name });
    if (fill.done && done + 1 === total) { setRest(null); setParty(true); navigator.vibrate?.([80, 60, 120]); }
  };
  /** Add (or take back) 5 lb on every weighted lift you haven't finished yet. */
  const bumpAll = () => {
    const delta = bumped ? -5 : 5;
    const ex = { ...log.ex };
    for (const { bi, ei } of loggables) {
      const e = entry(bi, ei);
      ex[k(bi, ei)] = { ...e, sets: e.sets.map((z) => (z.done || z.weight == null || z.weight === 0 ? z : { ...z, weight: Math.max(0, z.weight + delta) })) };
    }
    write({ date, ex, bump: !bumped }, true);
    toast(bumped ? 'Back to last time\'s weights' : '+5 lb on every lift. Let\'s go.');
  };
  const num = (v: string) => (v === '' ? null : Number(v));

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
      {daysUntilStart(plan) > 0 && (
        <div className="streak-card">
          <Ember mood="kindling" size={44} interactive animate />
          <div style={{ minWidth: 0 }}>
            <strong>{plan.name} starts {startLabel(plan)}</strong>
            <div className="muted" style={{ fontSize: 13 }}>Here's week 1 so you can look ahead. Tap a day.</div>
          </div>
        </div>
      )}
      {isToday && daysUntilStart(plan) <= 0 && (
        <div className="streak-card">
          <Ember mood={emberMood(streak, done * 2 >= total && total > 0)} size={44} interactive animate />
          <div style={{ minWidth: 0 }}>
            <strong>{streak > 0 ? `${streak}-day streak` : 'Start your streak today'}</strong>
            <div className="muted" style={{ fontSize: 13 }}>{!w ? 'Rest day. Your streak is safe.' : done * 2 >= total ? 'Today counts. Ember is happy.' : 'Do today\'s workout to keep Ember lit.'}</div>
          </div>
        </div>
      )}
      <div>
        <div className="eyebrow">{isToday ? 'Today' : DAY_NAMES[day]} · week {weekIndex(plan) + 1} of {plan.weeks.length}{daysUntilStart(plan) > 0 ? ' (preview)' : ''}</div>
        <h1 className="title">{w ? w.title : 'Rest day'}</h1>
        {w && <p className="muted">{[w.focus, w.minutes && `${w.minutes} min`].filter(Boolean).join(' · ')}</p>}
      </div>

      {!w && <section className="card"><p>Nothing scheduled. Recover, stretch, hydrate.</p></section>}
      {w && (
        <>
          <div className="row" style={{ gap: 10 }}>
            <div className="progress" style={{ flex: 1 }} aria-label={`${done} of ${total} sets done`}><span style={{ width: `${total ? (done / total) * 100 : 0}%` }} /></div>
            <span style={{ fontSize: 13, fontWeight: 800 }}>{done}/{total}</span>
          </div>
          {loggables.length > 0 && (
            <button className={`bump${bumped ? ' on' : ''}`} onClick={bumpAll} aria-pressed={bumped}>
              {bumped ? 'Undo +5 lb' : 'Feeling strong? +5 lb on every lift'}
            </button>
          )}
          {w.notes && <p className="muted">{w.notes}</p>}
          {w.blocks.map((b, bi) => (
            <section key={bi}>
              <div className="eyebrow" style={{ margin: '4px 0 6px' }}>{b.name}</div>
              <div className="card" style={{ gap: 0, padding: '4px 16px' }}>
                {b.exercises.map((x, ei) => {
                  const e = entry(bi, ei);
                  const n = setCount(x);
                  const allDone = e.sets.filter((z) => z.done).length >= n;
                  const loggable = isLoggable(x);
                  const prev = loggable ? lastSets(logs, x.name, date) : null;
                  return (
                    <div key={ei} className="exercise">
                      <div className="row between" style={{ alignItems: 'flex-start' }}>
                        <div style={{ minWidth: 0 }}>
                          <div className={allDone ? 'struck' : ''} style={{ fontWeight: 800, fontSize: 16 }}>{x.name}</div>
                          <div className="muted" style={{ fontSize: 13 }}>{describe(x)}</div>
                          {prev && <div style={{ fontSize: 12, fontWeight: 700, marginTop: 2 }}>Last time: {prev.filter((z) => z.done).map((z) => `${z.weight ?? 0}×${z.reps ?? '?'}`).join(', ')}</div>}
                        </div>
                        <div className="row" style={{ gap: 6 }}>
                          {x.video && <a href={x.video} target="_blank" rel="noreferrer" className="chip" style={{ display: 'grid', placeItems: 'center', textDecoration: 'none', color: 'inherit' }}>Demo</a>}
                          <button className="chip pain-chip" onClick={() => onPain(x.name)} aria-label={`Report pain during ${x.name}`}>Pain?</button>
                        </div>
                      </div>
                      {x.notes && <p style={{ fontSize: 13, lineHeight: 1.4 }}>{x.notes}</p>}
                      {loggable ? (
                        <div className="sets">
                          <div className="set-head"><span>Set</span><span>{e.unit ?? 'lb'}</span><span>Reps</span><span /></div>
                          {e.sets.map((z, si) => (
                            <div key={si} className={`set-row${z.done ? ' done' : ''}`}>
                              <span className="set-n">{si + 1}</span>
                              <input className="input num" inputMode="decimal" aria-label={`${x.name} set ${si + 1} weight`} placeholder="lb"
                                value={z.weight ?? ''} onChange={(ev) => update(bi, ei, si, { weight: num(ev.target.value) })} />
                              <div className="reps">
                                <button aria-label={`Fewer reps, set ${si + 1}`} onClick={() => update(bi, ei, si, { reps: Math.max(0, (z.reps ?? plannedReps(x) ?? 0) - 1) })}>−</button>
                                <span aria-live="polite">{z.reps ?? '–'}</span>
                                <button aria-label={`More reps, set ${si + 1}`} onClick={() => update(bi, ei, si, { reps: (z.reps ?? plannedReps(x) ?? 0) + 1 })}>+</button>
                              </div>
                              <button className={`set${z.done ? ' on' : ''}`} aria-pressed={z.done} aria-label={`Set ${si + 1} ${z.done ? 'done' : 'mark done'}`}
                                onClick={() => toggle(bi, ei, si)}><CheckIcon dark={!z.done} /></button>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="row" style={{ flexWrap: 'wrap', gap: 8 }}>
                          {e.sets.map((z, si) => (
                            <button key={si} className={`set${z.done ? ' on' : ''}`} aria-pressed={z.done}
                              aria-label={`${x.name} ${n > 1 ? `round ${si + 1}` : ''} ${z.done ? 'done' : 'not done'}`}
                              onClick={() => toggle(bi, ei, si)}>
                              {z.done ? <CheckIcon /> : n > 1 ? si + 1 : 'Done'}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </>
      )}
      {party && w && <Celebration title={w.title} streak={streak} log={log} logs={logs} onClose={() => setParty(false)} />}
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
export function PlansTab({ plans, reload, toast, onImported }: { plans: TrainingPlan[]; reload: () => void; toast: (m: string) => void; onImported?: () => void }) {
  const [text, setText] = useState('');
  const [err, setErr] = useState('');
  const [armed, setArmed] = useState<string | null>(null);

  const importText = async (t: string) => {
    setErr('');
    try {
      const p = parsePlan(t);
      await store.savePlan({ ...p, id: crypto.randomUUID(), active: true });
      setText(''); reload();
      onImported?.();
      toast(`Imported "${p.name}". It's now your active plan.`);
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
            <input type="file" style={{ display: 'none' }}
              onChange={async (e) => { const f = e.target.files?.[0]; if (f) await importText(await f.text()); e.target.value = ''; }} />
          </label>
        </div>
        {err && <p className="error" role="alert">{err}</p>}
      </section>
    </>
  );
}

// ---------------- Export helper ----------------
function ExportButtons({ csv, tsv, file, toast }: { csv: string; tsv: string; file: string; toast: (m: string) => void }) {
  return (
    <div className="row" style={{ flexWrap: 'wrap', gap: 8 }}>
      <button className="btn soft small" style={{ flex: 1 }} onClick={() => {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
        a.download = file; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      }}>Download .csv</button>
      <button className="btn soft small" style={{ flex: 1 }} onClick={async () => {
        try { await navigator.clipboard.writeText(tsv); toast('Copied. Paste into Google Sheets or Excel.'); }
        catch { toast("Couldn't copy here. Try Download instead."); }
      }}>Copy for Sheets</button>
    </div>
  );
}

// ---------------- Progress ----------------
function Chart({ points, unit }: { points: { date: string; v: number }[]; unit: string }) {
  if (points.length < 2) return <p className="muted">Log this exercise a couple more times to see a trend.</p>;
  const W = 340, H = 170, P = { l: 36, r: 12, t: 14, b: 26 };
  const vs = points.map((p) => p.v); const min = Math.min(...vs), max = Math.max(...vs);
  const pad = Math.max(5, (max - min) * 0.15);
  const lo = Math.max(0, Math.floor((min - pad) / 5) * 5), hi = Math.ceil((max + pad) / 5) * 5;
  const x = (i: number) => P.l + (i / (points.length - 1)) * (W - P.l - P.r);
  const y = (v: number) => P.t + (1 - (v - lo) / (hi - lo || 1)) * (H - P.t - P.b);
  const d = points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.v).toFixed(1)}`).join(' ');
  const fmt = (s: string) => new Date(s + 'T12:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label={`Trend from ${points[0].v} to ${points[points.length - 1].v} ${unit}`}>
      {[lo, (lo + hi) / 2, hi].map((t) => (
        <g key={t}><line x1={P.l} x2={W - P.r} y1={y(t)} y2={y(t)} stroke="#d5efe8" />
          <text x={P.l - 6} y={y(t) + 4} textAnchor="end" fontSize="10" fill="#33415c">{Math.round(t)}</text></g>
      ))}
      <path d={`${d} L${x(points.length - 1)},${H - P.b} L${x(0)},${H - P.b} Z`} fill="#74f9fe" opacity="0.35" />
      <path d={d} fill="none" stroke="#0d153a" strokeWidth="2.5" strokeLinejoin="round" />
      {points.map((p, i) => <circle key={i} cx={x(i)} cy={y(p.v)} r="3.5" fill="#00e1ff" stroke="#0d153a" strokeWidth="1.5" />)}
      <text x={P.l} y={H - 6} fontSize="10" fill="#33415c">{fmt(points[0].date)}</text>
      <text x={W - P.r} y={H - 6} fontSize="10" fill="#33415c" textAnchor="end">{fmt(points[points.length - 1].date)}</text>
    </svg>
  );
}

export function ProgressTab({ logs, toast }: { logs: WorkoutLog[]; toast: (m: string) => void }) {
  const hist = historyByExercise(logs);
  const names = [...hist.keys()].filter((n) => hist.get(n)!.some((s) => s.best > 0)).concat([...hist.keys()].filter((n) => !hist.get(n)!.some((s) => s.best > 0)));
  const [sel, setSel] = useState(names[0] ?? '');
  const [metric, setMetric] = useState<'best' | 'volume'>('best');
  const sessions = hist.get(sel) ?? [];
  const first = sessions[0], last = sessions[sessions.length - 1];
  const change = first && last ? last.best - first.best : 0;

  return (
    <>
      <h1 className="title">Progress</h1>
      {!names.length && <p className="muted">Nothing logged yet. Enter weights on the Today screen and your progress shows up here.</p>}
      {!!names.length && (
        <>
          <div className="row" style={{ flexWrap: 'wrap', gap: 8 }} role="group" aria-label="Exercise">
            {names.map((n) => <button key={n} className={`chip${n === sel ? ' on' : ''}`} aria-pressed={n === sel} onClick={() => setSel(n)}>{n}</button>)}
          </div>
          {last && (
            <div className="grid3">
              <div className="stat"><span>{last.best || '–'}</span><small>Latest top set (lb)</small></div>
              <div className="stat"><span>{change > 0 ? `+${change}` : change || '0'}</span><small>Since {new Date(first.date + 'T12:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</small></div>
              <div className="stat"><span>{sessions.length}</span><small>Sessions</small></div>
            </div>
          )}
          <section className="card">
            <div className="row" style={{ gap: 8 }} role="group" aria-label="Chart shows">
              <button className={`chip${metric === 'best' ? ' on' : ''}`} aria-pressed={metric === 'best'} onClick={() => setMetric('best')}>Top weight</button>
              <button className={`chip${metric === 'volume' ? ' on' : ''}`} aria-pressed={metric === 'volume'} onClick={() => setMetric('volume')}>Total volume</button>
            </div>
            <Chart points={sessions.map((s) => ({ date: s.date, v: metric === 'best' ? s.best : s.volume }))} unit={metric === 'best' ? 'lb' : 'lb lifted'} />
          </section>
          <section className="card" style={{ padding: '6px 16px', gap: 0 }}>
            {[...sessions].reverse().slice(0, 8).map((s) => (
              <div key={s.date} className="list-item between" style={{ fontSize: 14 }}>
                <span>{new Date(s.date + 'T12:00').toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}</span>
                <span style={{ fontWeight: 700, textAlign: 'right' }}>{s.sets.map((z) => `${z.weight}×${z.reps}`).join('  ')}</span>
              </div>
            ))}
          </section>
        </>
      )}
      <section className="card">
        <strong>Your full log as a spreadsheet</strong>
        <p className="muted">Every set you've logged: date, exercise, weight, reps and volume.</p>
        <ExportButtons csv={logsToCsv(logs)} tsv={logsToCsv(logs, '\t')} file="emberly-workouts.csv" toast={toast} />
      </section>
      {store.mode === 'demo' && <p className="muted" style={{ fontSize: 12 }}>Demo mode shows ten weeks of sample history.</p>}
    </>
  );
}

// ---------------- Pain ----------------
const AREAS = ['Neck', 'Shoulder', 'Upper back', 'Lower back', 'Chest', 'Elbow', 'Wrist / hand', 'Hip', 'Glute', 'Groin', 'Hamstring', 'Quad', 'Knee', 'Calf', 'Shin', 'Ankle / foot', 'Other'];
const FEELS = ['Pinch', 'Ache', 'Sharp', 'Burning', 'Tight', 'Numb / tingling'];

export function PainSheet({ exercise, onClose, onSaved }: { exercise?: string; onClose: () => void; onSaved: () => void }) {
  const today = dateOf(todayKey());
  const [p, setP] = useState<PainReport>({ id: crypto.randomUUID(), date: today, area: '', side: 'center', feel: '', intensity: 4, exercise, notes: '' });
  const set = (patch: Partial<PainReport>) => setP({ ...p, ...patch });
  const ready = p.area && p.feel;
  return (
    <div className="sheet-bg" onClick={onClose}>
      <form className="sheet" role="dialog" aria-modal="true" aria-labelledby="pain-h" onClick={(e) => e.stopPropagation()}
        onSubmit={async (e) => { e.preventDefault(); if (!ready) return; await store.addPain(p); onSaved(); }}>
        <div className="row between"><h2 id="pain-h" style={{ fontSize: 20, fontWeight: 800 }}>Report pain</h2><button type="button" className="link" onClick={onClose}>Cancel</button></div>
        <div><label>Where?</label>
          <div className="row" style={{ flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
            {AREAS.map((a) => <button type="button" key={a} className={`chip${p.area === a ? ' on' : ''}`} aria-pressed={p.area === a} onClick={() => set({ area: a })}>{a}</button>)}
          </div></div>
        <div><label>Side</label>
          <div className="row" style={{ gap: 6, marginTop: 6 }}>
            {(['left', 'right', 'both', 'center'] as const).map((s) => <button type="button" key={s} className={`chip${p.side === s ? ' on' : ''}`} aria-pressed={p.side === s} onClick={() => set({ side: s })} style={{ textTransform: 'capitalize' }}>{s}</button>)}
          </div></div>
        <div><label>Feels like</label>
          <div className="row" style={{ flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
            {FEELS.map((f) => <button type="button" key={f} className={`chip${p.feel === f ? ' on' : ''}`} aria-pressed={p.feel === f} onClick={() => set({ feel: f })}>{f}</button>)}
          </div></div>
        <div>
          <label htmlFor="intensity">How bad? <strong style={{ color: 'var(--ink)' }}>{p.intensity}/10</strong></label>
          <input id="intensity" type="range" min={1} max={10} value={p.intensity} onChange={(e) => set({ intensity: Number(e.target.value) })} style={{ width: '100%', accentColor: '#0d153a', height: 32 }} />
        </div>
        <div className="grid2">
          <div><label htmlFor="pd">Date</label><input id="pd" className="input" type="date" value={p.date} max={today} onChange={(e) => set({ date: e.target.value })} /></div>
          <div><label htmlFor="pe">During</label><input id="pe" className="input" value={p.exercise ?? ''} onChange={(e) => set({ exercise: e.target.value })} placeholder="Exercise" /></div>
        </div>
        <label htmlFor="pn">Notes</label>
        <input id="pn" className="input" value={p.notes} onChange={(e) => set({ notes: e.target.value })} placeholder="e.g. on the way down, went away after 10 min" />
        {p.intensity >= 7 && <p className="warn">If pain is severe, came on suddenly, or comes with numbness, weakness or swelling, stop training and get it checked.</p>}
        <button className="btn" type="submit" disabled={!ready}>Save report</button>
      </form>
    </div>
  );
}

export function PainTab({ reports, reload, onNew, toast }: { reports: PainReport[]; reload: () => void; onNew: () => void; toast: (m: string) => void }) {
  const summary = painSummary(reports);
  const [armed, setArmed] = useState<string | null>(null);
  return (
    <>
      <div className="row between">
        <h1 className="title">Pain log</h1>
        <button className="btn small" onClick={onNew}>+ Report</button>
      </div>
      <p className="muted">Log any pinch or ache the moment it happens. When you see a doctor or physio, you'll have exact dates, how often, and which exercises set it off.</p>
      {!reports.length && <section className="card"><p>No pain reported. Tap <strong>Pain?</strong> on any exercise, or + Report.</p></section>}
      {summary.map((x) => (
        <section key={x.area} className="card">
          <div className="row between"><strong style={{ fontSize: 17 }}>{x.area}</strong><span className="tag">{x.count}×</span></div>
          <p className="muted" style={{ fontSize: 13 }}>{x.first === x.last ? x.first : `${x.first} to ${x.last}`} · avg {x.avg}/10, worst {x.max}/10 · {x.feels.join(', ').toLowerCase()}</p>
          {!!x.triggers.length && <p style={{ fontSize: 14 }}>Flares during: <strong>{x.triggers.map(([e, n]) => `${e}${n > 1 ? ` (${n}×)` : ''}`).join(', ')}</strong></p>}
        </section>
      ))}
      {!!reports.length && (
        <>
          <section className="card">
            <strong>Take it to your appointment</strong>
            <button className="btn dark" onClick={async () => {
              try { await navigator.clipboard.writeText(doctorNote(reports)); toast('Summary copied. Paste it into a note or email.'); }
              catch { toast("Couldn't copy here."); }
            }}>Copy summary for my doctor</button>
          </section>
          <div className="eyebrow">Every report</div>
          <section className="card" style={{ padding: '4px 16px', gap: 0 }}>
            {reports.map((r) => (
              <div key={r.id} className="list-item" style={{ alignItems: 'flex-start' }}>
                <div style={{ flex: 1, fontSize: 14 }}>
                  <div style={{ fontWeight: 700 }}>{r.date} · {r.area}{r.side !== 'center' ? ` (${r.side})` : ''} · {r.intensity}/10</div>
                  <div className="muted" style={{ fontSize: 13 }}>{[r.feel, r.exercise && `during ${r.exercise}`, r.notes].filter(Boolean).join(' · ')}</div>
                </div>
                <button className="link" style={{ minHeight: 32, padding: 0, fontSize: 13 }} onClick={async () => {
                  if (armed !== r.id) { setArmed(r.id); return; }
                  setArmed(null); await store.deletePain(r.id); reload();
                }}>{armed === r.id ? 'Confirm' : 'Delete'}</button>
              </div>
            ))}
          </section>
        </>
      )}
    </>
  );
}

// ---------------- Celebration ----------------
const CONFETTI = Array.from({ length: 28 }, (_, i) => ({
  left: `${(i * 37) % 100}%`, delay: `${(i % 7) * 0.12}s`, dur: `${1.8 + (i % 5) * 0.3}s`,
  color: ['#00E1FF', '#74F9FE', '#0D153A', '#A7FFF3', '#FFD461'][i % 5], rot: `${(i * 53) % 360}deg`,
}));

function Celebration({ title, streak, log, logs, onClose }: { title: string; streak: number; log: WorkoutLog; logs: WorkoutLog[]; onClose: () => void }) {
  const sets = Object.values(log.ex).flatMap((e) => e.sets.filter((z) => z.done));
  const volume = sets.reduce((v, z) => v + (z.weight ?? 0) * (z.reps ?? 0), 0);
  const hist = historyByExercise(logs.filter((l) => l.date < log.date));
  const prs = Object.values(log.ex).filter((e) => {
    const best = Math.max(0, ...e.sets.filter((z) => z.done).map((z) => z.weight ?? 0));
    const before = Math.max(0, ...(hist.get(e.name) ?? []).map((s) => s.best));
    return best > 0 && best > before && (hist.get(e.name)?.length ?? 0) > 0;
  }).map((e) => e.name);
  return (
    <div className="party" role="dialog" aria-modal="true" aria-labelledby="party-h">
      {CONFETTI.map((c, i) => <span key={i} className="confetti" style={{ left: c.left, animationDelay: c.delay, animationDuration: c.dur, background: c.color, rotate: c.rot }} />)}
      <Ember mood={emberMood(streak, true)} size={130} excited interactive={false} label="Ember is celebrating with you" />
      <h2 id="party-h" style={{ fontSize: 30, fontWeight: 800, textAlign: 'center' }}>Workout done!</h2>
      <p style={{ textAlign: 'center', fontWeight: 600 }}>{title} is in the books. {EMBER_MOOD_LABEL[emberMood(streak, true)]}.</p>
      <div className={volume ? 'grid3' : 'grid2'} style={{ width: '100%' }}>
        <div className="stat"><span>{streak}</span><small>Day streak</small></div>
        <div className="stat"><span>{sets.length}</span><small>Sets done</small></div>
        {volume > 0 && <div className="stat"><span>{volume >= 1000 ? `${Math.round(volume / 100) / 10}k` : volume}</span><small>lb lifted</small></div>}
      </div>
      {prs.length > 0 && <p className="pr">New best: {prs.join(', ')}</p>}
      <button className="btn dark" style={{ width: '100%' }} onClick={onClose}>Done</button>
    </div>
  );
}
