// עיצוב מספרים וטקסט בעברית, משותף לכל העמודים ולתיבות המידע של התרשימים.
import { YEARS } from "./constants";

/** מספר עם מפרידי אלפים: 384644 -> 384,644. */
export const formatNumber = (n: number) => n.toLocaleString("he-IL");

/** שיעור (0-1) כאחוז עם ספרה אחת אחרי הנקודה. */
export const formatPercent = (x: number) => `${(x * 100).toFixed(1)}%`;

/** השנים שנבחרו במילים, עם רצפים מקוצרים: [2015, 2016, 2017, 2020] -> "2015-2017, 2020". רשימה ריקה = כל השנים. */
export function formatYears(selected: number[]): string {
  const runs: [number, number][] = [];
  for (const y of selected.length > 0 ? selected : YEARS) {
    const last = runs[runs.length - 1];
    if (last && y === last[1] + 1) last[1] = y;
    else runs.push([y, y]);
  }
  return runs.map(([a, b]) => (a === b ? `${a}` : `${a}-${b}`)).join(", ");
}

/** מספר עם סימן מפורש (+ או −), למשל לשינוי בין תקופות. */
export const formatSigned = (x: number, digits = 1) => `${x >= 0 ? "+" : "−"}${Math.abs(x).toFixed(digits)}`;

/** מבודד קטע משמאל לימין (מספר עם סימן) בתוך משפט בעברית, כדי שהסימן יישאר לפני המספר. */
export const isolateLtr = (text: string) => `\u2066${text}\u2069`;

/** מסמן טקסט כקטע מימין לשמאל. נחוץ לתוויות שמתחילות במספר בתוך תרשים, שמצויר משמאל לימין. */
export const embedRtl = (text: string) => `\u202B${text}\u202C`;

/** תוכן של תיבת מידע מימין לשמאל, כדי שמספרים ומילים יופיעו בסדר הנכון. */
export const rtlTooltip = (html: string) => `<div dir="rtl" style="text-align:right">${html}</div>`;
