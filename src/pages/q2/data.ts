// נתונים של שאלה 2: תקופות, ותאי מפת החום (ארץ מוצא מול אשכול).
import type { Period } from "../../components/PeriodFilters";
import type { Oleh } from "../../lib/types";

export const PERIODS: Period[] = [
  { index: 2015, years: [2015, 2019], label: "2015-2019 (מדד 2015)" },
  { index: 2020, years: [2020, 2025], label: "2020-2025 (מדד 2020)" },
];
export const LATEST_PERIOD = PERIODS[PERIODS.length - 1];
export const MIN_N = 30; // מתחת לזה (גם בפועל וגם בצפוי) היחס לא יציב (טעות יחסית של כ-1/שורש n)
const TOP_COUNTRIES = 15;
export const ALL = "כלל העולים";

/** הארץ והאשכול שנבחרו במפת החום. cluster = null: נבחרה ארץ בלי אשכול. */
export interface Selection { country: string; cluster: number | null }

export interface Cell {
  country: string;
  cluster: number;
  n: number; // עולים מהארץ באשכול
  share: number; // שיעור מעולי הארץ
  pop: number; // שיעור מכלל האוכלוסייה
  ratio: number;
  expected: number; // מספר העולים הצפוי לפי התפלגות האוכלוסייה
}
export const isUnstable = (c: Cell) => c.n < MIN_N && c.expected < MIN_N;

/** לכל ארץ (15 הגדולות בסינון, ו"כלל העולים" למעלה) ולכל אשכול: מספר, שיעור ויחס. */
export function buildCells(rows: Oleh[], shares: number[]) {
  const byCountry = new Map<string, number[]>();
  const all = new Array(10).fill(0);
  for (const r of rows) {
    let arr = byCountry.get(r.country);
    if (!arr) byCountry.set(r.country, (arr = new Array(10).fill(0)));
    arr[r.peri! - 1]++;
    all[r.peri! - 1]++;
  }
  const sum = (a: number[]) => a.reduce((s, x) => s + x, 0);
  const top = [...byCountry.entries()].sort((a, b) => sum(b[1]) - sum(a[1])).slice(0, TOP_COUNTRIES);
  const countries = [ALL, ...top.map(([c]) => c)];
  const counts = [all, ...top.map(([, a]) => a)];
  const cells: Cell[] = [];
  counts.forEach((arr, ci) => {
    const tot = sum(arr);
    arr.forEach((n, k) => {
      const share = tot ? n / tot : 0;
      cells.push({ country: countries[ci], cluster: k + 1, n, share, pop: shares[k], ratio: share / shares[k],
        expected: tot * shares[k] });
    });
  });
  return { countries, cells };
}
