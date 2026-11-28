import type { GroceryItem, Ingredient, NewGrocery } from './types';

const FRACTIONS: Record<string, string> = { '0.25': '¼', '0.50': '½', '0.75': '¾', '0.33': '⅓', '0.67': '⅔' };

/** Kitchen-friendly number: rounds to quarters or thirds, shows fractions. */
export function fmtQty(x: number): string {
  if (x >= 10) return String(Math.round(x));
  const quarters = Math.round(x * 4) / 4;
  const thirds = Math.round(x * 3) / 3;
  const v = Math.abs(thirds - x) < Math.abs(quarters - x) - 0.01 ? thirds : quarters;
  const whole = Math.floor(v);
  const frac = (v - whole).toFixed(2);
  const f = FRACTIONS[frac] ?? '';
  if (!whole && !f) return x > 0 ? '<¼' : '0';
  return `${whole || ''}${f}`;
}

export function scaleIngredient(i: Ingredient, factor: number): string {
  if (i.qty == null) return i.unit || 'to taste';
  return `${fmtQty(i.qty * factor)} ${i.unit}`.trim();
}

/** Merge new grocery items into the list, summing matching name + unit. */
export function mergeGroceries(existing: GroceryItem[], incoming: NewGrocery[]) {
  const updates: { id: string; qty: number | null; source: string | null }[] = [];
  const inserts: NewGrocery[] = [];
  for (const n of incoming) {
    const key = (s: { name: string; unit: string }) => `${s.name.toLowerCase()}|${s.unit.toLowerCase()}`;
    const match = existing.find((e) => !e.checked_by && key(e) === key(n));
    if (match) {
      const qty = match.qty != null && n.qty != null ? match.qty + n.qty : match.qty ?? n.qty;
      const source = [match.source, n.source].filter(Boolean).join(', ') || null;
      updates.push({ id: match.id, qty, source });
    } else inserts.push(n);
  }
  return { updates, inserts };
}

const UNITS = 'cups?|cup|tbsp|tsp|oz|lb|lbs|g|kg|ml|l|bunch|cloves?|cans?|pinch';
/** "2 1/2 cups rice" → { qty: 2.5, unit: 'cups', name: 'rice' } */
export function parseLine(line: string): Ingredient | null {
  const t = line.trim(); if (!t) return null;
  const m = t.match(new RegExp(`^((?:\\d+\\s+)?\\d+(?:[./]\\d+)?)?\\s*(${UNITS})?\\.?\\s+(.+)$`, 'i'));
  if (!m || (!m[1] && !m[2])) return { name: t, qty: null, unit: '', aisle: 'Other' };
  const qty = m[1] ? m[1].split(/\s+/).reduce((s, p) => s + (p.includes('/') ? Number(p.split('/')[0]) / Number(p.split('/')[1]) : Number(p)), 0) : null;
  return { name: m[3], qty, unit: (m[2] ?? '').toLowerCase(), aisle: 'Other' };
}
