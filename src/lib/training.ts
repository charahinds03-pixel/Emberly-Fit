import { DAY_KEYS, type DayKey, type Exercise, type Exercise as Ex, type PainReport, type TrainingPlan, type WorkoutDay, type WorkoutLog } from './types';
import { mondayOf } from '../data/samplePlan';

export const DAY_LABELS: Record<DayKey, string> = { mon: 'Mon', tue: 'Tue', wed: 'Wed', thu: 'Thu', fri: 'Fri', sat: 'Sat', sun: 'Sun' };
export const DAY_NAMES: Record<DayKey, string> = { mon: 'Monday', tue: 'Tuesday', wed: 'Wednesday', thu: 'Thursday', fri: 'Friday', sat: 'Saturday', sun: 'Sunday' };

export const todayKey = (d = new Date()): DayKey => DAY_KEYS[(d.getDay() + 6) % 7];
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** Date (YYYY-MM-DD) of a weekday in the current week. */
export function dateOf(key: DayKey, now = new Date()) {
  const [y, m, d] = mondayOf(now).split('-').map(Number);
  return iso(new Date(y, m - 1, d + DAY_KEYS.indexOf(key)));
}

/** Which week of the cycle we're in (0-based). */
export function weekIndex(plan: TrainingPlan, now = new Date()) {
  const [y, m, d] = plan.startDate.split('-').map(Number);
  const days = Math.floor((new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime() - new Date(y, m - 1, d).getTime()) / 86400000);
  if (days < 0) return 0; // not started yet: show week 1
  const n = plan.weeks.length || 1;
  return Math.floor(days / 7) % n;
}

/** Days until the plan starts (0 or less = started). */
export function daysUntilStart(plan: TrainingPlan, now = new Date()) {
  const [y, m, d] = plan.startDate.split('-').map(Number);
  return Math.round((new Date(y, m - 1, d).getTime() - new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()) / 86400000);
}
export const startLabel = (plan: TrainingPlan) =>
  new Date(plan.startDate + 'T12:00').toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' });

export function dayOf(plan: TrainingPlan, key: DayKey, now = new Date()): WorkoutDay | null {
  return plan.weeks[weekIndex(plan, now)]?.[key] ?? null;
}

export const exKey = (b: number, e: number) => `${b}.${e}`;
export const setCount = (x: Exercise) => Math.max(1, x.sets ?? 1);

export function describe(x: Exercise) {
  const parts = [x.sets && x.reps ? `${x.sets} × ${x.reps}` : x.sets ? `${x.sets} sets` : x.reps, x.load, x.rest ? `rest ${x.rest >= 60 ? `${Math.round((x.rest / 60) * 10) / 10} min` : `${x.rest}s`}` : null];
  return parts.filter(Boolean).join(' · ');
}

/** Accepts the app's format, plus a few lenient shapes, and returns a clean plan or throws a readable error. */
export function parsePlan(text: string): Omit<TrainingPlan, 'id' | 'active'> {
  let raw: unknown;
  try { raw = JSON.parse(text.trim().replace(/^```(?:json)?|```$/g, '')); } catch { throw new Error("That isn't valid JSON. Paste exactly what Claude gave you, starting with {"); }
  const o = raw as Record<string, unknown>;
  let weeks: unknown = o.weeks ?? (o.days ? [o.days] : DAY_KEYS.some((k) => k in o) ? [o] : null);
  if (!Array.isArray(weeks) || !weeks.length) throw new Error('No workouts found. The plan needs a "weeks" list (or a "days" object).');
  weeks = (weeks as Record<string, unknown>[]).map((w, wi) => {
    const out: Partial<Record<DayKey, WorkoutDay | null>> = {};
    for (const [k, v] of Object.entries(w)) {
      const key = k.slice(0, 3).toLowerCase() as DayKey;
      if (!DAY_KEYS.includes(key)) continue;
      if (v == null) { out[key] = null; continue; }
      const d = v as Partial<WorkoutDay>;
      if (!Array.isArray(d.blocks)) throw new Error(`Week ${wi + 1}, ${DAY_NAMES[key]}: missing "blocks".`);
      out[key] = {
        title: String(d.title ?? DAY_NAMES[key]), focus: d.focus, minutes: d.minutes, notes: d.notes,
        blocks: d.blocks.map((b, bi) => {
          if (!Array.isArray(b.exercises)) throw new Error(`Week ${wi + 1}, ${DAY_NAMES[key]}, block ${bi + 1}: missing "exercises".`);
          return { name: String(b.name ?? `Block ${bi + 1}`), exercises: b.exercises.map((x: Exercise) => ({ ...x, name: String(x.name ?? 'Exercise'), sets: x.sets ? Number(x.sets) : undefined, reps: x.reps != null ? String(x.reps) : undefined, rest: x.rest ? Number(x.rest) : undefined })) };
        }),
      };
    }
    return out;
  });
  return {
    name: String(o.name ?? 'My training plan'),
    startDate: typeof o.startDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(o.startDate) ? o.startDate : mondayOf(),
    weeks: weeks as TrainingPlan['weeks'],
    notes: typeof o.notes === 'string' ? o.notes : undefined,
  };
}

/** Paste this to Claude along with your goals; it replies with JSON the app can import. */
export const CLAUDE_PROMPT = `Build my training plan and reply with ONLY JSON in this exact format so I can import it into my Emberly app:

{
  "name": "Plan name",
  "startDate": "YYYY-MM-DD (a Monday)",
  "notes": "optional overall notes",
  "weeks": [
    {
      "mon": { "title": "Lower body", "focus": "Strength", "minutes": 45, "notes": "optional",
        "blocks": [
          { "name": "Warm-up", "exercises": [ { "name": "Jump rope", "sets": 3, "reps": "60 sec", "rest": 30 } ] },
          { "name": "Main", "exercises": [ { "name": "Goblet squat", "sets": 3, "reps": "10", "load": "25 lb", "rest": 60, "notes": "form cue" } ] }
        ] },
      "tue": null
    }
  ]
}

Rules: one object per week in "weeks" (1 = same every week, 4 = a 4-week cycle). Use mon–sun keys, null for rest days. "rest" is seconds. "reps" is text so "8-12", "30 sec" or "1 mile" all work.`;

// ---------- Logging + progress ----------

/** Show weight/reps boxes only for counted lifts, not timed or distance work. */
export const isLoggable = (x: Ex) => !!x.sets && !!x.reps && /^\d+(\s*-\s*\d+)?(\s*each.*)?$/i.test(x.reps.trim());
export const plannedReps = (x: Ex) => parseInt(x.reps ?? '', 10) || null;

export type Session = { date: string; best: number; volume: number; reps: number; sets: { weight: number; reps: number }[] };

/** Exercise name → sessions in date order. */
export function historyByExercise(logs: WorkoutLog[]) {
  const map = new Map<string, Session[]>();
  for (const l of logs) for (const e of Object.values(l.ex ?? {})) {
    const sets = e.sets.filter((s) => s.done && (s.weight != null || s.reps != null)).map((s) => ({ weight: s.weight ?? 0, reps: s.reps ?? 0 }));
    if (!sets.length) continue;
    const arr = map.get(e.name) ?? [];
    arr.push({ date: l.date, sets, best: Math.max(...sets.map((s) => s.weight)), volume: sets.reduce((v, s) => v + s.weight * s.reps, 0), reps: sets.reduce((v, s) => v + s.reps, 0) });
    map.set(e.name, arr);
  }
  for (const a of map.values()) a.sort((x, y) => x.date.localeCompare(y.date));
  return map;
}

export function lastSets(logs: WorkoutLog[], name: string, before: string) {
  for (let i = logs.length - 1; i >= 0; i--) {
    if (logs[i].date >= before) continue;
    const e = Object.values(logs[i].ex ?? {}).find((x) => x.name === name && x.sets.some((s) => s.weight != null));
    if (e) return e.sets;
  }
  return null;
}

const csvCell = (v: unknown) => { const s = String(v ?? ''); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
export function logsToCsv(logs: WorkoutLog[], sep = ',') {
  const rows = [['Date', 'Exercise', 'Set', 'Weight', 'Unit', 'Reps', 'Volume']];
  for (const l of logs) for (const e of Object.values(l.ex ?? {})) e.sets.forEach((s, i) => {
    if (!s.done) return;
    rows.push([l.date, e.name, String(i + 1), String(s.weight ?? ''), e.unit ?? 'lb', String(s.reps ?? ''), String((s.weight ?? 0) * (s.reps ?? 0))]);
  });
  return rows.map((r) => (sep === ',' ? r.map(csvCell) : r).join(sep)).join('\n');
}

export function painToCsv(list: PainReport[]) {
  const rows = [['Date', 'Area', 'Side', 'Feels like', 'Intensity (1-10)', 'During', 'Notes']];
  for (const p of [...list].reverse()) rows.push([p.date, p.area, p.side, p.feel, String(p.intensity), p.exercise ?? '', p.notes ?? '']);
  return rows.map((r) => r.map(csvCell).join(',')).join('\n');
}

export function painSummary(list: PainReport[]) {
  const by = new Map<string, PainReport[]>();
  for (const p of list) { const k = `${p.area}${p.side === 'center' || p.side === 'both' ? '' : ` (${p.side})`}`; by.set(k, [...(by.get(k) ?? []), p]); }
  return [...by.entries()].map(([area, items]) => {
    const dates = items.map((i) => i.date).sort();
    const ex = new Map<string, number>();
    items.forEach((i) => i.exercise && ex.set(i.exercise, (ex.get(i.exercise) ?? 0) + 1));
    return {
      area, count: items.length, first: dates[0], last: dates[dates.length - 1],
      avg: Math.round((items.reduce((s, i) => s + i.intensity, 0) / items.length) * 10) / 10,
      max: Math.max(...items.map((i) => i.intensity)),
      feels: [...new Set(items.map((i) => i.feel))],
      triggers: [...ex.entries()].sort((a, b) => b[1] - a[1]),
    };
  }).sort((a, b) => b.last.localeCompare(a.last));
}

export function doctorNote(list: PainReport[]) {
  const s = painSummary(list);
  if (!s.length) return '';
  return ['Pain log from Emberly Health & Wellness', '',
    ...s.map((x) => [
      `${x.area}: ${x.count} report${x.count === 1 ? '' : 's'} between ${x.first} and ${x.last}`,
      `  Feels like: ${x.feels.join(', ')}. Average intensity ${x.avg}/10, worst ${x.max}/10.`,
      x.triggers.length ? `  Happened during: ${x.triggers.map(([e, n]) => `${e} (${n}x)`).join(', ')}` : '',
    ].filter(Boolean).join('\n')),
    '', 'Every entry:', painToCsv(list)].join('\n');
}

// ---------- Streak ----------
const isoDate = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** A planned day counts once at least half its sets are ticked. */
export function dayDone(w: WorkoutDay, log: WorkoutLog | undefined) {
  const planned = w.blocks.reduce((s, b) => s + b.exercises.reduce((t, x) => t + setCount(x), 0), 0);
  const done = Object.values(log?.ex ?? {}).reduce((s, e) => s + e.sets.filter((z) => z.done).length, 0);
  return planned > 0 && done * 2 >= planned;
}

/** Days in a row you followed the plan. Rest days count. Today only adds once it's done. */
export function streakDays(plan: TrainingPlan, logs: WorkoutLog[], now = new Date()) {
  if (daysUntilStart(plan, now) > 0) return 0;
  const byDate = new Map(logs.map((l) => [l.date, l]));
  const earliest = logs.reduce((m, l) => (l.date < m ? l.date : m), isoDate(now));
  let n = 0;
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const todayW = dayOf(plan, todayKey(d), d);
  if (!todayW || dayDone(todayW, byDate.get(isoDate(d)))) n++;
  for (let i = 0; i < 400; i++) {
    d.setDate(d.getDate() - 1);
    const key = isoDate(d);
    if (key < earliest || key < plan.startDate) break;
    const w = dayOf(plan, todayKey(d), d);
    if (w && !dayDone(w, byDate.get(key))) break;
    n++;
  }
  return n;
}
