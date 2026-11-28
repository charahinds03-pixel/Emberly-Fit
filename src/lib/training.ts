import { DAY_KEYS, type DayKey, type Exercise, type TrainingPlan, type WorkoutDay } from './types';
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
  const n = plan.weeks.length || 1;
  return ((Math.floor(days / 7) % n) + n) % n;
}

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
