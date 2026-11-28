import type { TrainingPlan } from '../lib/types';

/** Monday of the current week, as YYYY-MM-DD. */
export function mondayOf(d = new Date()) {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
}

const strength = {
  title: 'Short strength', focus: 'Full body', minutes: 30,
  blocks: [
    { name: 'Warm-up', exercises: [
      { name: 'Jump rope', sets: 3, reps: '60 sec', rest: 30 },
      { name: 'Cat-cow', sets: 1, reps: '10 slow' },
    ] },
    { name: 'Main', exercises: [
      { name: 'Glute bridge', sets: 3, reps: '12', rest: 45, notes: 'Squeeze at the top, ribs down.' },
      { name: 'Goblet squat', sets: 3, reps: '10', load: 'light-moderate', rest: 60 },
      { name: 'Band row', sets: 3, reps: '12', rest: 45 },
      { name: 'Step-ups', sets: 2, reps: '10 each leg', rest: 45 },
    ] },
    { name: 'Core', exercises: [
      { name: 'Dead bug', sets: 2, reps: '8 each side', rest: 30 },
      { name: 'Side plank', sets: 2, reps: '20 sec each side', rest: 30 },
    ] },
  ],
};

/** Example only so the screens have something to show. Replace by importing your real plan. */
export const SAMPLE_PLAN: Omit<TrainingPlan, 'id'> = {
  name: 'Example week (replace with your plan)',
  startDate: mondayOf(),
  active: true,
  notes: 'This is a placeholder to show the format. Import the plan your trainer or Claude builds for you.',
  weeks: [{
    mon: { title: 'Rest + mobility', focus: 'Recovery', minutes: 15, blocks: [
      { name: 'Mobility', exercises: [{ name: 'Walk', reps: '20 min' }, { name: 'Hip flexor stretch', sets: 2, reps: '30 sec each side' }] },
    ] },
    tue: strength,
    wed: { title: 'Interval run', focus: 'Riverwalk · ~5K', minutes: 35, blocks: [
      { name: 'Run', exercises: [
        { name: 'Easy jog warm-up', reps: '8 min' },
        { name: 'Fast / easy intervals', sets: 6, reps: '1 min fast, 2 min easy' },
        { name: 'Cool-down walk', reps: '5 min' },
      ] },
    ] },
    thu: strength,
    fri: null,
    sat: { title: 'Long run', focus: 'Lakefront · 5–7K', minutes: 45, blocks: [
      { name: 'Run', exercises: [{ name: 'Easy, conversational pace', reps: '5–7K' }, { name: 'Calf + hamstring stretch', sets: 1, reps: '5 min' }] },
    ] },
    sun: { title: 'Jog + gym + stretch', focus: 'Lower body', minutes: 60, blocks: [
      { name: 'Warm-up', exercises: [{ name: 'Easy jog', reps: '30 min' }] },
      { name: 'Gym', exercises: [
        { name: 'Leg press', sets: 3, reps: '10', rest: 90 },
        { name: 'Romanian deadlift', sets: 3, reps: '8', load: 'light, perfect form', rest: 90 },
        { name: 'Walking lunges', sets: 2, reps: '10 each leg', rest: 60 },
      ] },
      { name: 'Stretch', exercises: [{ name: 'Full-body stretch', reps: '10 min' }] },
    ] },
  }],
};
