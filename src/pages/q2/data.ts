// נתונים של שאלה 2: תאי מפת החום (ארץ מוצא מול אשכול).
import { populationBaseline } from "../../lib/data";
import type { Oleh, PopulationShares } from "../../lib/types";

export const MIN_N = 30; // מתחת לזה (גם בפועל וגם בצפוי) היחס לא יציב (טעות יחסית של כ-1/שורש n)
/** כמה ארצות מוצגות במפת החום כשהמשתמש לא בחר ארצות בעצמו: הגדולות בסינון */
export const DEFAULT_COUNTRIES = 15;
export const ALL = "כלל העולים";
/** צבע הבחירה, משותף למפת החום ולמפת ישראל: מסגרת התא שנבחר והיישובים שלו במפה.
 * ירוק (Okabe-Ito), שלא משמש לשום דבר אחר בעמוד: כתום וכחול שמורים ליחס במפת החום. */
export const SELECT_COLOR = "#009E73";
/** צבעים לארצות שנבחרו להשוואה (בשמות במפת החום ובפסים של תרשים הזרימה), לפי סדר הבחירה.
 * בלי כחול וכתום (שמורים ליחס במפת החום) ובלי הירוק של הבחירה. */
export const COMPARE_COLORS = ["#6A3D9A", "#B8336A", "#8C564B", "#1F78B4", "#33691E", "#5F6B7A"];

/** הארץ והאשכול שנבחרו במפת החום. cluster = null: נבחרה ארץ בלי אשכול. */
/** הבחירה בעמוד: ארץ אחת או יותר (לחיצה על שמות הארצות), ואשכול אחד או אף אחד (= כל האשכולות). */
export interface Selection {
  countries: string[];
  cluster: number | null;
  /** נבחר אשכול שלם (לחיצה על מספר האשכול): כל הארצות שבמפת החום, באשכול הזה */
  wholeCluster?: boolean;
}

export interface Cell {
  country: string;
  cluster: number;
  n: number; // עולים מהארץ באשכול
  share: number; // שיעור מעולי הארץ
  pop: number; // שיעור מכלל האוכלוסייה, לפי המדדים של שנות העלייה מהארץ
  ratio: number;
  expected: number; // מספר העולים הצפוי לפי התפלגות האוכלוסייה
}
export const isUnstable = (c: Cell) => c.n < MIN_N && c.expected < MIN_N;

/** כל הארצות בסינון, מהגדולה לקטנה, עם מספר העולים מכל אחת (לרשימת הבחירה). */
export function countryOptions(rows: Oleh[]): { country: string; n: number }[] {
  const n = new Map<string, number>();
  for (const r of rows) n.set(r.country, (n.get(r.country) ?? 0) + 1);
  return [...n.entries()].map(([country, k]) => ({ country, n: k })).sort((a, b) => b.n - a.n);
}

/**
 * לכל ארץ ולכל אשכול: מספר, שיעור ויחס. "כלל העולים" תמיד למעלה.
 * picked: הארצות שהמשתמש בחר (מוצגות מהגדולה לקטנה). null = ברירת המחדל, 15 הגדולות בסינון.
 */
export function buildCells(rows: Oleh[], population: PopulationShares, picked: string[] | null = null) {
  const byCountry = new Map<string, Oleh[]>();
  for (const r of rows) {
    const list = byCountry.get(r.country);
    if (list) list.push(r);
    else byCountry.set(r.country, [r]);
  }
  const sorted = [...byCountry.entries()].sort((a, b) => b[1].length - a[1].length);
  const top = picked ? sorted.filter(([c]) => picked.includes(c)) : sorted.slice(0, DEFAULT_COUNTRIES);
  const groups: [string, Oleh[]][] = [[ALL, rows], ...top];
  const cells = groups.flatMap(([country, list]) => {
    const total = list.length;
    const pop = populationBaseline(list, (r) => r.periIndex, population);
    const counts = new Array<number>(10).fill(0);
    for (const r of list) counts[r.peri! - 1]++;
    return counts.map((n, k): Cell => {
      const share = total ? n / total : 0;
      return { country, cluster: k + 1, n, share, pop: pop[k], ratio: share / pop[k], expected: total * pop[k] };
    });
  });
  return { countries: groups.map(([c]) => c), cells };
}
