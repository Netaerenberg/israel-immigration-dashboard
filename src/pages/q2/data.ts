// נתונים של שאלה 2: תאי מפת החום (ארץ מוצא מול אשכול).
import { populationBaseline } from "../../lib/data";
import type { Oleh, PopulationShares } from "../../lib/types";

export const MIN_N = 30; // מתחת לזה (גם בפועל וגם בצפוי) היחס לא יציב (טעות יחסית של כ-1/שורש n)
/** כמה ארצות אפשר להציג במפת החום (הגדולות בסינון). ברירת המחדל: 15 */
export const COUNTRY_COUNTS = [5, 10, 15, 25] as const;
export const DEFAULT_COUNTRIES = 15;
export const ALL = "כלל העולים";
/** צבע הבחירה, משותף למפת החום ולמפת ישראל: מסגרת התא שנבחר והיישובים שלו במפה.
 * ירוק (Okabe-Ito), שלא משמש לשום דבר אחר בעמוד: כתום וכחול שמורים ליחס במפת החום. */
export const SELECT_COLOR = "#009E73";

/** הארץ והאשכול שנבחרו במפת החום. cluster = null: נבחרה ארץ בלי אשכול. */
export interface Selection { country: string; cluster: number | null }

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

/** לכל ארץ (הגדולות בסינון, כמה שהמשתמש בחר, ו"כלל העולים" למעלה) ולכל אשכול: מספר, שיעור ויחס. */
export function buildCells(rows: Oleh[], population: PopulationShares, topN: number = DEFAULT_COUNTRIES) {
  const byCountry = new Map<string, Oleh[]>();
  for (const r of rows) {
    const list = byCountry.get(r.country);
    if (list) list.push(r);
    else byCountry.set(r.country, [r]);
  }
  const top = [...byCountry.entries()].sort((a, b) => b[1].length - a[1].length).slice(0, topN);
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
