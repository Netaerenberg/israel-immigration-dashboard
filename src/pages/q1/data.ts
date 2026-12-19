// נתונים של שאלה 1: פרופיל האשכולות של כל ארץ ויישובי הקליטה.
import { CLUSTERS } from "../../lib/constants";
import { populationBaseline } from "../../lib/data";
import type { Oleh, PopulationShares } from "../../lib/types";

export const TOP_COUNTRIES = 10; // אחיד עם שאלה 3
export const MIN_N = 30; // אחיד עם שאלה 2: מתחת לזה השיעורים לא יציבים
export const LABEL_MIN = 0.1; // מספר מעל עמודה כחולה רק מ-10% ומעלה, כדי לא להעמיס
export const TOP_TOWNS = 12;

/** העמודה שנבחרה ברשת הארצות. */
export interface Selection { country: string; cluster: number }

export interface CountryProfile {
  country: string;
  n: number; // עולים מהארץ (עם אשכול ידוע)
  counts: number[]; // עולים בכל אשכול
  shares: number[]; // שיעור מעולי הארץ בכל אשכול
  pop: number[]; // שיעור כלל האוכלוסייה בכל אשכול, לפי המדדים של שנות העלייה מהארץ
}

/** 10 הארצות הגדולות בסינון, ולכל אחת מספר ושיעור העולים בכל אשכול. */
export function buildProfiles(rows: Oleh[], population: PopulationShares): CountryProfile[] {
  const by = new Map<string, Oleh[]>();
  for (const r of rows) {
    const list = by.get(r.country);
    if (list) list.push(r);
    else by.set(r.country, [r]);
  }
  return [...by.entries()]
    .sort((a, b) => b[1].length - a[1].length)
    .slice(0, TOP_COUNTRIES)
    .map(([country, list]) => {
      const n = list.length;
      const counts = new Array<number>(10).fill(0);
      for (const r of list) counts[r.socio! - 1]++;
      return { country, n, counts, shares: counts.map((c) => c / n), pop: populationBaseline(list, (r) => r.socioIndex, population) };
    });
}

/** לכל אשכול: היישוב שקלט הכי הרבה עולים באשכול (מכל הארצות), כדוגמה מוכרת לקורא. */
export function exampleTowns(rows: Oleh[]): string[] {
  const by: Map<string, number>[] = CLUSTERS.map(() => new Map());
  for (const r of rows) {
    if (r.town === "לא ידוע") continue;
    const m = by[r.socio! - 1];
    m.set(r.town, (m.get(r.town) ?? 0) + 1);
  }
  return by.map((m) => [...m.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? "");
}

/** הפער הבולט ביותר: הארץ והאשכול שבהם היחס לאוכלוסייה הגבוה ביותר (רק אשכולות עם 10% מעולי הארץ לפחות). */
export function bestPick(profiles: CountryProfile[]): Selection | null {
  let best: (Selection & { ratio: number }) | null = null;
  for (const p of profiles) {
    if (p.n < MIN_N) continue;
    for (let k = 0; k < 10; k++) {
      const s = p.shares[k];
      if (s < LABEL_MIN || p.pop[k] <= 0) continue;
      const ratio = s / p.pop[k];
      if (best === null || ratio > best.ratio) best = { country: p.country, cluster: k + 1, ratio };
    }
  }
  return best;
}

/** יישובי הקליטה של הארץ באשכול שנבחר, מהגדול לקטן. */
export function townCounts(rows: Oleh[], sel: Selection) {
  const m = new Map<string, number>();
  for (const r of rows) if (r.country === sel.country && r.socio === sel.cluster) m.set(r.town, (m.get(r.town) ?? 0) + 1);
  return [...m.entries()].sort((a, b) => b[1] - a[1]);
}
