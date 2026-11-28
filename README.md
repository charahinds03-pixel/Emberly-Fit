# Emberly Health & Wellness

Shared kitchen app for households: a recipe book that scales servings and suggests healthier swaps, a weekly meal plan, a live grocery list, and a globe of dishes with their real names and stories.

This is v0, built to be tested by two real users (one household) before anyone else sees it. The cycle/wellness layer comes next.

## Run it

```bash
npm install
npm run dev
```

With no `.env`, it runs in **demo mode**: data stays in your browser. Open a second tab, join with the invite code, and you'll see changes sync between tabs.

## Turn on real sync (two phones)

1. Create a free project at [supabase.com](https://supabase.com).
2. In the SQL editor, run `supabase/migrations/0001_init.sql`.
3. In Authentication > URL Configuration, add your site URL (e.g. `http://localhost:5173` and your deployed URL).
4. Copy `.env.example` to `.env` and fill in the project URL and anon key.
5. Restart `npm run dev`. Sign in with an email link, create a household, and share the invite.

Each person joins with the invite link or code. Every table is locked down with row-level security, so only members of a household can read or change its data.

## What's in v0

| Area | Features |
| --- | --- |
| Household | Create, join by code or link, share invite, member list |
| Recipes | Starter recipes, add your own (paste ingredient lines), servings scaler, swaps, pairings, freezing notes, utensils |
| Plan | Pick a recipe per day, rotate who's cooking, push the week to groceries |
| Groceries | Grouped by aisle, merges duplicates, shows who checked what, store picker |
| Globe | Tap a country for a dish, its local name and history, add it to Sunday |

## Project layout

```
src/
  lib/          data layer (types, Supabase store, demo store, scaling + parsing)
  data/         starter recipes and globe dishes
  components/   one file per tab
supabase/migrations/   database schema + security policies
```

## Next up

- Vetted nutrition data (USDA FoodData Central) to power swap suggestions and calories per 100 g filters
- Recipe search and filters (calories, sugar, butter, prep time)
- Globe content reviewed by people from each culture
- PWA install + offline
- Emberly Wellness layer: cycle check-ins linked to food, privacy-first storage
