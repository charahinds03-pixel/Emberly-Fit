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

// ---------- Train ----------
export const DAY_KEYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as const;
export type DayKey = (typeof DAY_KEYS)[number];
export type Exercise = {
  name: string;
  sets?: number;
  reps?: string;      // "10", "8-12", "30 sec", "1 mile"
  load?: string;      // "15 lb", "bodyweight", "RPE 7"
  rest?: number;      // seconds between sets
  notes?: string;
  video?: string;     // optional demo link
  skip?: boolean;     // set by time-crunch scaling, never imported
};
export type Block = { name: string; exercises: Exercise[] };
export type WorkoutDay = { title: string; focus?: string; minutes?: number; blocks: Block[]; notes?: string };
export type TrainingPlan = {
  id: string;
  name: string;
  startDate: string;  // YYYY-MM-DD, the Monday week 1 starts
  weeks: Partial<Record<DayKey, WorkoutDay | null>>[]; // 1 entry = same every week; 4 = 4-week cycle
  notes?: string;
  active: boolean;
  /** One-off day moves: Monday (YYYY-MM-DD) → { shown day: day whose workout it shows }. */
  moves?: Record<string, Partial<Record<DayKey, DayKey>>>;
};
export type SetEntry = { done: boolean; weight?: number | null; reps?: number | null };
/** One day's training. Keyed by "block.exercise"; name is stored so history survives plan changes. */
export type WorkoutTimer = { startedAt: number | null; elapsed: number }; // elapsed = seconds banked before the current run
export type WorkoutLog = {
  date: string;
  ex: Record<string, { name: string; unit?: string; sets: SetEntry[] }>;
  bump?: boolean;
  timer?: WorkoutTimer;
  durationSec?: number | null;  // set when the workout is finished
  crunch?: number | null;       // minutes available, when short on time
};

export type PainReport = {
  id: string;
  date: string;          // YYYY-MM-DD
  area: string;          // "Lower back"
  side: 'left' | 'right' | 'both' | 'center';
  feel: string;          // pinch, ache, sharp, burning, tight, numb
  intensity: number;     // 1-10
  exercise?: string;     // what you were doing
  notes?: string;
  photo?: string;        // small JPEG data URL, private to the user
  marks?: { x: number; y: number }[]; // tapped pain spots on the photo, as % of width/height
};

export interface Store {
  mode: 'demo' | 'cloud';
  me(): Promise<Me | null>;
  signIn(email: string, password: string, isNew: boolean): Promise<void>;
  signInWithGoogle(): Promise<void>;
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
  // Training is personal: stored per user, not per household.
  plans(): Promise<TrainingPlan[]>;
  savePlan(p: TrainingPlan): Promise<void>;
  deletePlan(id: string): Promise<void>;
  getLog(date: string): Promise<WorkoutLog>;
  setLog(log: WorkoutLog): Promise<void>;
  allLogs(): Promise<WorkoutLog[]>;
  painReports(): Promise<PainReport[]>;
  addPain(p: PainReport): Promise<void>;
  deletePain(id: string): Promise<void>;
  /** Calls back whenever shared data changes (another phone, another tab). */
  subscribe(hid: string, cb: () => void): () => void;
}
