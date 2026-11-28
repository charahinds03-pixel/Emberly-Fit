import type { NewRecipe, PlanEntry } from '../lib/types';

export const SEED_RECIPES: NewRecipe[] = [
  {
    name: 'Bajan Macaroni Pie', minutes: 50, tag: 'Bake', base_servings: 4, added_by: 'Starter recipe',
    ingredients: [
      { name: 'Elbow macaroni', qty: 8, unit: 'oz', aisle: 'Pantry' },
      { name: 'Sharp cheddar, grated', qty: 2, unit: 'cups', aisle: 'Dairy' },
      { name: 'Evaporated milk', qty: 1.5, unit: 'cups', aisle: 'Pantry' },
      { name: 'Eggs', qty: 2, unit: '', aisle: 'Dairy' },
      { name: 'Onion, finely chopped', qty: 0.5, unit: '', aisle: 'Produce' },
      { name: 'Mustard', qty: 1, unit: 'tbsp', aisle: 'Pantry' },
      { name: 'Ketchup', qty: 1, unit: 'tbsp', aisle: 'Pantry' },
      { name: 'Scotch bonnet, minced', qty: 0.25, unit: '', aisle: 'Produce' },
    ],
    swaps: [
      'Swap half the macaroni for whole-wheat elbows: more fiber, and it still sets and slices.',
      'Use an aged, extra-sharp cheddar and cut it by a third. The bolder flavor carries it.',
      'Try low-fat evaporated milk for the same creamy set with less saturated fat.',
    ],
    pair: 'Cucumber salad and steamed greens or coleslaw.',
    freeze: 'Freezes well up to 2 months. Thaw overnight, reheat covered.',
    tools: ['pot', 'colander', 'whisk', '8×8 baking dish', 'grater'],
  },
  {
    name: 'Grenadian Oil Down', minutes: 75, tag: 'One pot', base_servings: 6, added_by: 'Starter recipe',
    ingredients: [
      { name: 'Breadfruit, peeled and cut', qty: 1, unit: '', aisle: 'Produce' },
      { name: 'Chicken thighs', qty: 2, unit: 'lb', aisle: 'Protein' },
      { name: 'Coconut milk', qty: 3, unit: 'cups', aisle: 'Pantry' },
      { name: 'Callaloo or spinach', qty: 1, unit: 'bunch', aisle: 'Produce' },
      { name: 'Flour dumplings', qty: 8, unit: '', aisle: 'Pantry' },
      { name: 'Carrots', qty: 2, unit: '', aisle: 'Produce' },
      { name: 'Turmeric', qty: 1, unit: 'tsp', aisle: 'Pantry' },
      { name: 'Scotch bonnet, whole', qty: 1, unit: '', aisle: 'Produce' },
    ],
    swaps: [
      'Use skinless thighs. The coconut milk still brings the richness.',
      'Make half the coconut milk light: still creamy, noticeably less fat.',
    ],
    pair: 'Already a full meal. Add fresh fruit after.',
    freeze: 'Freezes OK up to 1 month; breadfruit softens a little.',
    tools: ['large heavy pot with lid', 'knife', 'cutting board'],
  },
  {
    name: 'Weeknight Salmon Rice Bowl', minutes: 20, tag: 'Quick', base_servings: 2, added_by: 'Starter recipe',
    ingredients: [
      { name: 'Salmon fillets', qty: 2, unit: '', aisle: 'Protein' },
      { name: 'Rice', qty: 1, unit: 'cup', aisle: 'Pantry' },
      { name: 'Cucumber', qty: 1, unit: '', aisle: 'Produce' },
      { name: 'Shelled edamame', qty: 1, unit: 'cup', aisle: 'Frozen' },
      { name: 'Soy sauce', qty: 2, unit: 'tbsp', aisle: 'Pantry' },
      { name: 'Sesame oil', qty: 1, unit: 'tsp', aisle: 'Pantry' },
    ],
    swaps: [
      'Do half brown rice: more fiber and a nutty taste.',
      'Use reduced-sodium soy sauce and add a squeeze of lime to keep it bright.',
    ],
    pair: 'Miso soup or a quick seaweed salad.',
    freeze: "Don't freeze assembled. Batch-cook rice and freeze that.",
    tools: ['rice cooker or pot', 'sheet pan', 'knife'],
  },
];

export const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
export const COOKS = ['Anyone', 'Both'];

export const EMPTY_PLAN: PlanEntry[] = DAYS.map((_, weekday) => ({ weekday, title: '', recipe_id: null, cook: 'Anyone' }));
