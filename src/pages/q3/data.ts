// נתונים של שאלה 3: ספירות לפי חודש וארץ, והשוואה בין שתי התקופות.
import { OTHER_LABEL } from "../../lib/theme";
import type { Oleh } from "../../lib/types";
import { TO_MAP, onMap } from "./geo";
import { N_MONTHS, monthIndex, type Range } from "./periods";

export const PANELS = 6; // ארצות בתרשים המכפלות הקטנות (ועוד "אחר")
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

// ---------- מכפלות קטנות ----------

export interface Panel { name: string; values: number[]; now: number; prev: number }

/** 6 הארצות הגדולות בחלון המוצג, הארץ שנבחרה (אם אינה ביניהן) ו"אחר". */
export function buildPanels(m: Monthly, view: Range, range: Range, ref: Range | null, selected: string | null): Panel[] {
  const ranked = [...m.byCountry.entries()].sort((a, b) => sum(b[1], view) - sum(a[1], view)).filter(([, v]) => sum(v, view) > 0);
  const top = ranked.slice(0, PANELS);
  if (selected && !top.some(([n]) => n === selected)) {
    const s = ranked.find(([n]) => n === selected);
    if (s) top.push(s);
  }
  const other = m.all.map((v, i) => v - top.reduce((s, [, a]) => s + a[i], 0));
  const make = (name: string, values: number[]): Panel => ({
    name, values, now: sum(values, range), prev: ref ? sum(values, ref) : 0,
  });
  const panels = top.map(([n, v]) => make(n, v));
  if (ranked.length > top.length) panels.push(make(OTHER_LABEL, other));
  return panels;
}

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

/** 10 הארצות שהשתנו הכי הרבה (במספר העולים, לשני הכיוונים), והארץ שנבחרה אם אינה ביניהן. ממוינות מהעלייה הגדולה לירידה הגדולה. */
export function topMovers(list: Change[], selected: string | null, n = 10): Change[] {
  const d = (c: Change) => c.nNow - c.nPrev;
  const top = [...list].sort((a, b) => Math.abs(d(b)) - Math.abs(d(a))).slice(0, n);
  const sel = list.find((c) => c.name === selected);
  if (sel && !top.includes(sel)) top.push(sel);
  return top.sort((a, b) => d(b) - d(a));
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

// ---------- גיל ומין ----------

export const AGE_BANDS = Array.from({ length: 17 }, (_, i) => i * 5); // 0, 5, ..., 80 (80 ומעלה)

/** אחוז העולים בכל קבוצת גיל, לגברים ולנשים, מתוך כלל העולים בתקופה (ובארץ שנבחרה). */
export function buildAges(rows: Oleh[], period: Range | null, country: string | null) {
  const men = new Array<number>(AGE_BANDS.length).fill(0);
  const women = new Array<number>(AGE_BANDS.length).fill(0);
  let n = 0;
  for (const r of rows) {
    if (country !== null && r.country !== country) continue;
    if (!inRange(monthIndex(r.year, r.month), period)) continue;
    n++;
    (r.gender === "זכר" ? men : women)[r.ageBand / 5]++;
  }
  const pct = (a: number[]) => a.map((v) => (n ? (v / n) * 100 : 0));
  return { men: pct(men), women: pct(women), n };
}
