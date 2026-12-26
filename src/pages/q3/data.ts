// נתונים של שאלה 3: ספירות לפי חודש וארץ, והשוואה בין שתי התקופות.
import type { Oleh } from "../../lib/types";
import { TO_MAP, onMap } from "./geo";
import { N_MONTHS, monthIndex, type Range } from "./periods";

export const MIN_STABLE = 100; // מתחת לזה ההתפלגות לא יציבה

const zeros = () => new Array<number>(N_MONTHS).fill(0);
const inRange = (i: number, r: Range | null) => r !== null && i >= r[0] && i <= r[1];
const sum = (a: number[], r: Range) => a.slice(r[0], r[1] + 1).reduce((s, v) => s + v, 0);

/** מספר העולים בכל חודש, בסך הכול ולכל ארץ. */
export interface Monthly {
  all: number[];
  byCountry: Map<string, number[]>;
  /** החודשים שיש עליהם נתונים אחרי הסינון (חלון השנים והתקופה שלפני). */
  covered: boolean[];
}

export function buildMonthly(rows: Oleh[], covered: (i: number) => boolean): Monthly {
  const all = zeros();
  const byCountry = new Map<string, number[]>();
  for (const r of rows) {
    const i = monthIndex(r.year, r.month);
    all[i]++;
    let a = byCountry.get(r.country);
    if (!a) byCountry.set(r.country, (a = zeros()));
    a[i]++;
  }
  return { all, byCountry, covered: Array.from({ length: N_MONTHS }, (_, i) => covered(i)) };
}

/** הסדרה של ארץ אחת, או של כלל העולים כשלא נבחרה ארץ. */
export const seriesOf = (m: Monthly, country: string | null) =>
  country === null ? m.all : m.byCountry.get(country) ?? zeros();

/** סכום הסדרות החודשיות של כמה ארצות (הארצות שנבחרו במפה). */
export const seriesOfMany = (m: Monthly, countries: string[]) =>
  countries.reduce((acc, c) => { const a = seriesOf(m, c); return acc.map((v, i) => v + a[i]); }, zeros());

// ---------- השוואה בין התקופות ----------

export interface Change {
  name: string;
  nNow: number;
  nPrev: number;
  now: number; // חלק מכלל העולים בתקופה שנבחרה (0-1)
  prev: number; // חלק מכלל העולים בתקופה שלפני
}

/** כל הארצות, עם מספר העולים והחלק מכלל העולים בכל תקופה. */
export function buildChanges(m: Monthly, range: Range, ref: Range): { list: Change[]; totNow: number; totPrev: number } {
  const totNow = sum(m.all, range);
  const totPrev = sum(m.all, ref);
  const list = [...m.byCountry.entries()].map(([name, v]) => {
    const nNow = sum(v, range);
    const nPrev = sum(v, ref);
    return { name, nNow, nPrev, now: nNow / (totNow || 1), prev: nPrev / (totPrev || 1) };
  }).filter((c) => c.nNow + c.nPrev > 0);
  return { list, totNow, totPrev };
}

// ---------- מפה ----------

export interface MapValue { name: string; country: string; diff: number; nNow: number; nPrev: number }

/** השינוי במספר העולים לכל מדינה במפה (ארצות עם אותו שם במפה מחוברות), והארצות שאין להן מקום במפה. */
export function buildMap(list: Change[]) {
  const values = new Map<string, MapValue>();
  const missing: Change[] = [];
  for (const c of list) {
    if (!onMap(c.name)) {
      missing.push(c);
      continue;
    }
    const en = TO_MAP[c.name];
    const v = values.get(en) ?? { name: en, country: c.name, diff: 0, nNow: 0, nPrev: 0 };
    v.nNow += c.nNow;
    v.nPrev += c.nPrev;
    v.diff = v.nNow - v.nPrev;
    values.set(en, v);
  }
  missing.sort((a, b) => b.nNow + b.nPrev - (a.nNow + a.nPrev));
  return { values: [...values.values()], missing };
}

// ---------- מקצוע ----------

export interface JobCounts { counts: Map<string, number>; withJob: number; excluded: number }

/** מספר העולים בכל מקצוע (Oleh.job) בתקופה ובארצות שנבחרו. skip = מה שלא נחשב מקצוע (לא נכנס לדירוג). */
export function buildJobCounts(rows: Oleh[], period: Range | null, countries: Set<string> | null, skip: Set<string>): JobCounts {
  const counts = new Map<string, number>();
  let withJob = 0;
  let excluded = 0;
  for (const r of rows) {
    if (countries !== null && !countries.has(r.country)) continue;
    if (!inRange(monthIndex(r.year, r.month), period)) continue;
    if (skip.has(r.job)) { excluded++; continue; }
    counts.set(r.job, (counts.get(r.job) ?? 0) + 1);
    withJob++;
  }
  return { counts, withJob, excluded };
}

export interface JobShares { job: number; notWorking: number; unknown: number }

/** כל העולים בתקופה ובארצות שנבחרו, בשלוש קבוצות: עם מקצוע, לא עובדים, ומקצוע לא ידוע. */
export function buildJobShares(rows: Oleh[], period: Range | null, countries: Set<string> | null, notWorking: Set<string>, unknown: Set<string>): JobShares {
  const out: JobShares = { job: 0, notWorking: 0, unknown: 0 };
  for (const r of rows) {
    if (countries !== null && !countries.has(r.country)) continue;
    if (!inRange(monthIndex(r.year, r.month), period)) continue;
    if (unknown.has(r.job)) out.unknown++;
    else if (notWorking.has(r.job)) out.notWorking++;
    else out.job++;
  }
  return out;
}

// ---------- היסטוגרמת גיל ----------

export type AgeWidth = 1 | 5 | 10;
export const AGE_TOP = 80; // כל הגילים מ-80 ומעלה בקבוצה אחת

export interface AgeHist { labels: string[]; words: string[]; women: number[]; men: number[]; nW: number; nM: number }

/** מספר העולים בכל קבוצת גיל ברוחב width, לנשים ולגברים, בתקופה ובארצות שנבחרו (null = כל הארצות). */
export function buildAgeHist(rows: Oleh[], period: Range | null, countries: Set<string> | null, width: AgeWidth): AgeHist {
  const bins = AGE_TOP / width + 1;
  const women = new Array<number>(bins).fill(0);
  const men = new Array<number>(bins).fill(0);
  let nW = 0;
  let nM = 0;
  for (const r of rows) {
    if (countries !== null && !countries.has(r.country)) continue;
    if (!inRange(monthIndex(r.year, r.month), period)) continue;
    const b = Math.min(Math.floor(r.age / width), bins - 1);
    if (r.gender === "זכר") { men[b]++; nM++; } else { women[b]++; nW++; }
  }
  const from = (i: number) => i * width;
  const labels = Array.from({ length: bins }, (_, i) => (i === bins - 1 ? "80+" : width === 1 ? `${from(i)}` : `${from(i)}-${from(i) + width - 1}`));
  const words = labels.map((l, i) => (i === bins - 1 ? "גיל 80 ומעלה" : width === 1 ? `גיל ${l}` : `גילים ${l}`));
  return { labels, words, women, men, nW, nM };
}
