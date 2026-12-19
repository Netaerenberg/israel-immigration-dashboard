// נתונים של שאלה 1: תקופות, פרופיל האשכולות של כל ארץ ויישובי הקליטה.
import type { Period } from "../../components/PeriodFilters";
import { CLUSTERS } from "../../lib/constants";
import type { Oleh } from "../../lib/types";

// כל עולה מקבל את אשכול היישוב לפי המדד העדכני לשנת עלייתו (2015-16 -> 2015 וכו').
export const PERIODS: Period[] = [
  { index: 2015, years: [2015, 2016], label: "2015-2016 (מדד 2015)" },
  { index: 2017, years: [2017, 2018], label: "2017-2018 (מדד 2017)" },
  { index: 2019, years: [2019, 2020], label: "2019-2020 (מדד 2019)" },
  { index: 2021, years: [2021, 2025], label: "2021-2025 (מדד 2021)" },
];
export const LATEST_PERIOD = PERIODS[PERIODS.length - 1];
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
}

/** 10 הארצות הגדולות בסינון, ולכל אחת מספר ושיעור העולים בכל אשכול. */
export function buildProfiles(rows: Oleh[]): CountryProfile[] {
  const by = new Map<string, number[]>();
  for (const r of rows) {
    let a = by.get(r.country);
    if (!a) by.set(r.country, (a = new Array(10).fill(0)));
    a[r.socio! - 1]++;
  }
  return [...by.entries()]
    .map(([country, counts]) => {
      const n = counts.reduce((s, x) => s + x, 0);
      return { country, n, counts, shares: counts.map((c) => c / n) };
    })
    .sort((a, b) => b.n - a.n)
    .slice(0, TOP_COUNTRIES);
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
export function bestPick(profiles: CountryProfile[], shares: number[]): Selection | null {
  let best: (Selection & { ratio: number }) | null = null;
  for (const p of profiles) {
    if (p.n < MIN_N) continue;
    for (let k = 0; k < 10; k++) {
      const s = p.shares[k];
      if (s < LABEL_MIN || shares[k] <= 0) continue;
      const ratio = s / shares[k];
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
