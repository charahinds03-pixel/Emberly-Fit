import type { WorkoutLog } from '../lib/types';
import { mondayOf } from './samplePlan';

/** Ten weeks of made-up Tue/Thu/Sun sessions so the Progress screen has data in demo mode. */
export function sampleHistory(): WorkoutLog[] {
  const out: WorkoutLog[] = [];
  const [y, m, dd] = mondayOf().split('-').map(Number);
  const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  for (let w = 10; w >= 1; w--) {
    const p = (10 - w) / 9; // 0 → 1 progress
    for (const [offset, kind] of [[1, 'tt'], [3, 'tt'], [6, 'sun']] as const) { // Tue, Thu, Sun
      const d = new Date(y, m - 1, dd - w * 7 + offset);
      const sets = (wt: number, reps: number, n = 3) => Array.from({ length: n }, () => ({ done: true, weight: wt, reps }));
      out.push({
        date: iso(d),
        ex: kind === 'tt'
          ? { '1.1': { name: 'Goblet squat', unit: 'lb', sets: sets(Math.round(20 + p * 15), 10) },
              '1.2': { name: 'Band row', unit: 'lb', sets: sets(0, 12) } }
          : { '1.0': { name: 'Leg press', unit: 'lb', sets: sets(Math.round((90 + p * 50) / 5) * 5, 10) },
              '1.1': { name: 'Romanian deadlift', unit: 'lb', sets: sets(Math.round((30 + p * 20) / 5) * 5, 8) } },
      });
    }
  }
  return out;
}
