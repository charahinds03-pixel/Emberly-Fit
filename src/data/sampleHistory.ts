import type { DayKey, WorkoutLog } from '../lib/types';
import { DAY_KEYS } from '../lib/types';
import { isLoggable, plannedReps, setCount } from '../lib/training';
import { SAMPLE_PLAN, mondayOf } from './samplePlan';

// Made-up history so the demo has progress charts and a streak.
const START: Record<string, [number, number]> = { 'Goblet squat': [20, 35], 'Leg press': [90, 140], 'Romanian deadlift': [30, 50], 'Band row': [0, 0] };

export function sampleHistory(): WorkoutLog[] {
  const out: WorkoutLog[] = [];
  const [y, m, d] = mondayOf().split('-').map(Number);
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const iso = (x: Date) => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
  for (let w = 10; w >= 0; w--) {
    const p = (10 - w) / 10;
    DAY_KEYS.forEach((k: DayKey, i) => {
      const date = new Date(y, m - 1, d - w * 7 + i);
      if (date >= today) return;
      if (w === 2 && k === 'wed') return; // one missed day, so the streak starts after it
      const day = SAMPLE_PLAN.weeks[0][k];
      if (!day) return;
      const ex: WorkoutLog['ex'] = {};
      day.blocks.forEach((b, bi) => b.exercises.forEach((x, ei) => {
        const r = START[x.name];
        const weight = r ? Math.round((r[0] + (r[1] - r[0]) * p) / 5) * 5 : null;
        ex[`${k}:${bi}.${ei}`] = {
          name: x.name, unit: 'lb',
          sets: Array.from({ length: setCount(x) }, () => (isLoggable(x) ? { done: true, weight, reps: plannedReps(x) } : { done: true })),
        };
      }));
      out.push({ date: iso(date), ex });
    });
  }
  return out;
}
