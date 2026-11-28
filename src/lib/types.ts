export type Ingredient = { name: string; qty: number | null; unit: string; aisle: string };

export type Household = { id: string; name: string; invite_code: string };
export type Member = { user_id: string; display_name: string; role: 'owner' | 'member' };
export type Invite = { id: string; contact: string; created_at: string };

export type Recipe = {
  id: string;
  name: string;
  minutes: number | null;
  tag: string | null;
  base_servings: number;
  ingredients: Ingredient[];
  swaps: string[];
  pair: string | null;
  freeze: string | null;
  tools: string[];
  added_by: string | null;
};
export type NewRecipe = Omit<Recipe, 'id'>;

export type PlanEntry = { weekday: number; title: string; recipe_id: string | null; cook: string };

export type GroceryItem = {
  id: string;
  name: string;
  qty: number | null;
  unit: string;
  aisle: string;
  source: string | null;
  checked_by: string | null;
};
export type NewGrocery = Omit<GroceryItem, 'id' | 'checked_by'>;

export type Me = { userId: string; name: string };

export interface Store {
  mode: 'demo' | 'cloud';
  me(): Promise<Me | null>;
  signIn(email: string): Promise<void>;
  signOut(): Promise<void>;
  setName(name: string): void;
  myHousehold(): Promise<Household | null>;
  createHousehold(name: string, displayName: string): Promise<Household>;
  joinHousehold(code: string, displayName: string): Promise<Household>;
  members(hid: string): Promise<Member[]>;
  invites(hid: string): Promise<Invite[]>;
  addInvite(hid: string, contact: string): Promise<void>;
  recipes(hid: string): Promise<Recipe[]>;
  addRecipe(hid: string, r: NewRecipe): Promise<void>;
  plan(hid: string): Promise<PlanEntry[]>;
  setPlan(hid: string, e: PlanEntry): Promise<void>;
  groceries(hid: string): Promise<GroceryItem[]>;
  addGroceries(hid: string, items: NewGrocery[]): Promise<void>;
  setChecked(hid: string, id: string, by: string | null): Promise<void>;
  clearChecked(hid: string): Promise<void>;
  /** Calls back whenever shared data changes (another phone, another tab). */
  subscribe(hid: string, cb: () => void): () => void;
}
