// נתונים של שאלה 4: טעינת q4.json (נוצר ב-scripts/q4_model.py), מפת הרקע, ומציאת "עולים כמוך".
// העמוד לא מאמן מודל: כל ההסתברויות חושבו מראש בפייתון, וכאן רק מחפשים את הצירוף שנבחר.
import { useEffect, useState } from "react";

export const TARGET_KEYS = ["socio", "peri", "district"] as const;
export type TargetKey = (typeof TARGET_KEYS)[number];
export type FeatureKey = "country" | "age_group" | "gender" | "job";

/** מתחת לזה מעט מדי עולים כדי לסמוך על האחוזים, ולכן מוצגת הערכת המודל או קבוצה רחבה יותר. אחיד עם שאלות 1-2. */
export const MIN_N = 30;
export const TOP_TOWNS = 10;
/** במצב "יותר או פחות מהצפוי" מוצגים רק יישובים עם לפחות כמה עולים כמוך, כי יחס על 1-2 עולים הוא מקרי. */
export const MIN_TOWN_N = 5;

/** צירוף אחד של מאפיינים, כפי שנשמר ב-q4.json. */
export interface Profile {
  k: number[]; // אינדקס לכל מאפיין ברשימות options, לפי הסדר של features
  n: number; // מספר העולים בנתונים עם הצירוף הזה
  model: Record<TargetKey, number[]>; // הערכת המודל: הסתברות לכל אחת משלוש התשובות
  actual?: Record<TargetKey, number[]>; // מה קרה בפועל: מספר העולים בכל תשובה
  towns?: [town: number, n: number][]; // יישובי הקליטה בפועל, מהגדול לקטן
}

export interface Evaluation {
  accuracy: number;
  accuracySd?: number; // סטיית התקן בין בדיקות ה-cross-validation
  folds?: number;
  balanced: number;
  naive: number;
  countryOnly: number;
  importance: Record<FeatureKey, number>;
  confusion: number[][];
}

export interface Q4Data {
  features: FeatureKey[];
  featureLabels: Record<FeatureKey, string>;
  options: Record<FeatureKey, string[]>;
  targets: Record<TargetKey, { label: string; classes: string[] }>;
  evaluation: Record<TargetKey, Evaluation>;
  years?: [number, number];
  /** ההגדרות שנבחרו לאחר הניסיונות לשיפור (q4_tune.py), והדיוק של כל ניסיון ב-cross-validation. */
  model?: { chosen: string; params: Record<string, unknown>; tuning: Record<TargetKey, Record<string, number>> | null };
  towns: { name: string; lonlat: [number, number] | null }[];
  overall: { n: number; towns: number[] } & Record<TargetKey, number[]>;
  profiles: Profile[];
}

/** הבחירה במחשבון: אינדקס של הערך שנבחר בכל מאפיין. */
export type Choice = Record<FeatureKey, number>;

const url = (file: string) => `${import.meta.env.BASE_URL}data/${file}`;

type Loadable<T> = { data: T | null; error: string | null };

let q4P: Promise<Q4Data> | null = null;
const loadQ4 = () =>
  (q4P ??= fetch(url("q4.json")).then((res) => {
    if (!res.ok) throw new Error(`לא הצלחנו לטעון את q4.json (${res.status})`);
    return res.json() as Promise<Q4Data>;
  }));

// מפת הרקע (גבולות מ-Natural Earth, נוצרת ב-scripts/q4_borders.py) נרשמת ב-ECharts פעם אחת, בשם הזה,
// ואז אפשר לצייר עליה (geo)
export const MAP_NAME = "israel";
let mapP: Promise<void> | null = null;
const loadMap = () =>
  (mapP ??= Promise.all([fetch(url("q4_borders.geo.json")).then((r) => r.json()), import("echarts")]).then(
    ([geo, echarts]) => echarts.registerMap(MAP_NAME, geo),
  ));

function useLoad<T>(loader: () => Promise<T>): Loadable<T> {
  const [state, setState] = useState<Loadable<T>>({ data: null, error: null });
  useEffect(() => {
    let alive = true;
    loader()
      .then((data) => alive && setState({ data, error: null }))
      .catch((e: Error) => alive && setState({ data: null, error: e.message }));
    return () => {
      alive = false;
    };
  }, [loader]);
  return state;
}

export const useQ4 = () => useLoad(loadQ4);
/** true כשמפת הרקע מוכנה לציור. */
export const useIsraelMap = () => useLoad(loadMap).data !== null;

/** מחפש מהר צירוף לפי הבחירה. */
export function profileIndex(data: Q4Data): Map<string, Profile> {
  return new Map(data.profiles.map((p) => [p.k.join(","), p]));
}

export const choiceKey = (data: Q4Data, c: Choice) => data.features.map((f) => c[f]).join(",");

/** ברירת המחדל: הצירוף שיש לו הכי הרבה עולים, כדי שהעמוד ייפתח עם תוצאה אמינה. */
export function defaultChoice(data: Q4Data): Choice {
  const best = data.profiles.reduce((a, b) => (b.n > a.n ? b : a));
  return Object.fromEntries(data.features.map((f, i) => [f, best.k[i]])) as Choice;
}

/** קבוצת עולים שמוצגת: הצירוף המדויק, או קבוצה רחבה יותר כשאין בו מספיק עולים. */
export interface Group {
  n: number;
  actual: Record<TargetKey, number[]>;
  towns: [number, number][];
  /** true = הקבוצה הרחבה (אותה ארץ, גיל ומין, כל המקצועות). */
  broad: boolean;
}

const emptyActual = (): Record<TargetKey, number[]> => ({ socio: [0, 0, 0], peri: [0, 0, 0], district: [0, 0, 0] });

/** כל העולים עם אותה ארץ, קבוצת גיל ומין, בלי קשר למקצוע: סכום של כל הצירופים שנבדלים רק במקצוע. */
export function broadGroup(data: Q4Data, c: Choice): Group {
  const jobAt = data.features.indexOf("job");
  const actual = emptyActual();
  const towns = new Map<number, number>();
  let n = 0;
  for (const p of data.profiles) {
    if (!p.actual || !data.features.every((f, i) => i === jobAt || p.k[i] === c[f])) continue;
    n += p.n;
    for (const t of TARGET_KEYS) p.actual[t].forEach((v, j) => (actual[t][j] += v));
    for (const [town, m] of p.towns ?? []) towns.set(town, (towns.get(town) ?? 0) + m);
  }
  return { n, actual, towns: [...towns.entries()].sort((a, b) => b[1] - a[1]), broad: true };
}

/** הקבוצה להצגה במפה וברשימת היישובים: הצירוף המדויק אם יש בו מספיק עולים, אחרת הקבוצה הרחבה. */
export function displayGroup(data: Q4Data, profile: Profile | undefined, c: Choice): Group {
  if (profile?.actual && profile.n >= MIN_N) return { n: profile.n, actual: profile.actual, towns: profile.towns ?? [], broad: false };
  return broadGroup(data, c);
}

/** שיעורים מתוך ספירות: [10, 30, 60] -> [0.1, 0.3, 0.6]. */
export const toShares = (counts: number[]) => {
  const sum = counts.reduce((a, b) => a + b, 0);
  return counts.map((c) => (sum ? c / sum : 0));
};

/** התשובה הסבירה ביותר (האינדקס של ההסתברות הגבוהה). */
export const argmax = (xs: number[]) => xs.reduce((best, x, i) => (x > xs[best] ? i : best), 0);
