# Emberly Health & Wellness

Two modes in one app:

- **Eat** (shared with your household): a recipe book that scales servings and suggests healthier swaps, a weekly meal plan, a live grocery list, and a globe of dishes with their real names and stories.
- **Train** (personal): open the app at the gym and it shows today's workout. Tap sets as you finish them, a rest timer starts automatically. Plans are built by Claude and imported as JSON.

This is v0, built to be tested by two real users (one household) before anyone else sees it. The cycle/wellness layer comes next.

## Run it

```bash
npm install
npm run dev
```

With no `.env`, it runs in **demo mode**: data stays in your browser. Open a second tab, join with the invite code, and you'll see changes sync between tabs.

## Firebase (project: emberly-fit)

The keys are already in `src/lib/firebaseConfig.ts` (they're public by design; `firestore.rules` protects the data).

One-time setup in the Firebase console:
1. Authentication > Sign-in method: enable **Google** (and Email/Password if you want a backup).
2. Firestore Database > Create database (production mode).

Then from this folder (no global install needed):

```bash
npm install
npm run build
npx firebase-tools login
npx firebase-tools deploy --only firestore:rules,hosting
```

The app goes live at https://emberly-fit.web.app. Household data is readable only by its members; training plans, logs and pain reports only by their owner.

## Quick preview file

`npm run build:preview` makes `dist-preview/index.html`, one self-contained file that runs in demo mode.

## Importing a training plan

In Train > Plans, tap **Copy the format for Claude**, send it to Claude with your goals and schedule, then paste the JSON reply (or upload the .json file). One week in `weeks` repeats every week; four weeks make a 4-week cycle that starts on `startDate`.

## What's in v0

| Area | Features |
| --- | --- |
| Household | Create, join by code or link, share invite, member list |
| Recipes | Starter recipes, add your own (paste ingredient lines), servings scaler, swaps, pairings, freezing notes, utensils |
| Plan | Pick a recipe per day, rotate who's cooking, push the week to groceries |
| Groceries | Grouped by aisle, merges duplicates, shows who checked what, store picker |
| Globe | Tap a country for a dish, its local name and history, add it to Sunday |
| Train: Today | Auto-opens today's workout, tap sets, rest timer, progress bar, peek at other days, move today's workout to another day this week |
| Train: workout timer | Start/pause/finish clock (auto-starts on your first set, stops on your last); finish time shown on Today and in the celebration |
| Train: time crunch | Pick 45/30/20/15 min and the workout trims itself: cool-down first, shorter warm-up, fewer sets, accessories, then shorter rests. First moves of each block and rehab work stay longest; shows what was cut |
| Train: Week | Whole week at a glance, switch between weeks of a cycle, **Rearrange**: swap two days just this week or for every week, undo this week's moves |
| Train: Plans | Import from Claude (paste or upload), switch active plan, delete |
| Train: logging | Weight + reps per set, prefilled from last time, "Last time" shown on every lift |
| Train: Progress | Per-exercise chart (top weight or volume), recent sessions, export to CSV / copy into Sheets |
| Train: Pain log | Report pain from any exercise: area, side, feel, 1-10, date, optional photo with tap-to-mark spots (compressed, stored privately with the report). Summary by area with triggers, copyable for your doctor |

## Project layout

```
src/
  lib/          data layer (types, Firebase store, demo store, scaling, training helpers)
  data/         starter recipes and globe dishes
  components/   one file per tab
firestore.rules        Firestore security rules
```

## Next up

- Vetted nutrition data (USDA FoodData Central) to power swap suggestions and calories per 100 g filters
- Recipe search and filters (calories, sugar, butter, prep time)
- Globe content reviewed by people from each culture
- PWA install + offline (so the gym view works with no signal)
- Workout history and weights used per set
- Emberly Wellness layer: cycle check-ins linked to food, privacy-first storage
