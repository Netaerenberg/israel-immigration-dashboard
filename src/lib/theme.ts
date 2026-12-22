// עיצוב גרפי אחיד לכל התרשימים (ECharts). הכללים וההסברים: docs/DESIGN_GUIDE.md.
// הפלטות זהות לאלה שנקבעו במדריך העיצוב של הקבוצה.
import type { EChartsOption } from "echarts";

// ערוץ זהות (Identity) לנתונים קטגוריים ללא סדר, כמו ארץ מוצא. פלטת Okabe-Ito,
// בטוחה לעיוורון צבעים. שבעה גוונים בלבד (Discriminability). השאר מקובצים ל"אחר".
export const CATEGORICAL = [
  "#0072B2", // כחול
  "#E69F00", // כתום
  "#009E73", // ירוק
  "#CC79A7", // סגול-ורוד
  "#56B4E9", // תכלת
  "#D55E00", // אדום-כתום
  "#7F7F7F", // אפור כהה
];
export const OTHER_COLOR = "#C9CED3";
export const OTHER_LABEL = "אחר";

// ערוץ גודל (Magnitude, בהירות) לנתונים סדורים, כמו אשכולות 1-10: גוון אחד, בהירות עולה.
export const SEQUENTIAL = [
  "#EAF2FA", "#D3E3F3", "#B9D2EA", "#9BBFE0", "#7CAAD4",
  "#5D94C6", "#437BB3", "#2D629C", "#1B4A82", "#0B3363",
];

// סולם מתפצל סביב נקודת ייחוס (שיעור בקרב העולים חלקי שיעור באוכלוסייה = 1).
// כתום = נמוך מהצפוי, אפור-בהיר = כמו הצפוי, כחול = גבוה מהצפוי.
export const DIVERGING = ["#B25400", "#E08A2E", "#F5C99B", "#F2F2F2", "#B7D0E8", "#5D94C6", "#1B4A82"];

export const HIGHLIGHT = "#D55E00"; // הדגשה בגוון בודד על רקע אפור (Popout)
export const MUTED = "#C9CED3";
export const TEXT = "#1F2933";
export const TEXT_MUTED = "#52606D"; // טקסט משני: כותרות משנה ותוויות
export const GRID = "#E4E7EB";
export const AXIS = "#9AA5B1";
// בלי מירכאות סביב שם הגופן, כי המחרוזת נכנסת גם למאפייני ה-SVG של התרשימים
export const FONT = "Heebo Variable, Heebo, Arial, sans-serif";

/** צבע לכל אשכול 1-10 (בהירות עולה). */
export const clusterColor = (k: number) => SEQUENTIAL[k - 1];

/** ממפה קטגוריות לצבעי CATEGORICAL, ו"אחר" לאפור. אותה רשימה = אותם צבעים בכל העמודים. */
export function colorMapFor(categories: string[]): Record<string, string> {
  const map: Record<string, string> = {};
  let i = 0;
  for (const c of categories) map[c] = c === OTHER_LABEL ? OTHER_COLOR : CATEGORICAL[i++ % CATEGORICAL.length];
  return map;
}

/**
 * משאיר את n הקטגוריות הגדולות ומקבץ את השאר ל"אחר".
 * מקבל מפה של קטגוריה -> כמות, ומחזיר רשימה ממוינת מהגדולה לקטנה ו"אחר" אחרון.
 */
export function topNWithOther(counts: Map<string, number>, n = 6): { keep: Set<string>; order: string[] } {
  const sorted = [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([k]) => k);
  const keep = new Set(sorted.slice(0, n));
  const order = sorted.length > n ? [...keep, OTHER_LABEL] : [...keep];
  return { keep, order };
}

const axisCommon = {
  nameLocation: "middle" as const,
  nameTextStyle: { color: TEXT, fontSize: 15 },
  axisLine: { lineStyle: { color: AXIS } },
  axisLabel: { color: TEXT, fontSize: 14 },
};

/** עיצוב ציר X: שם הציר (עם יחידה), בלי קווי רשת. מוסיפים type ו-data בעמוד. */
export const xAxisBase = (name: string) => ({ ...axisCommon, name, nameGap: 36, splitLine: { show: false } });

/** עיצוב ציר Y: שם הציר (עם יחידה), קווי רשת דהויים. */
export const yAxisBase = (name: string) => ({
  ...axisCommon,
  name,
  nameGap: 66,
  splitLine: { lineStyle: { color: GRID } },
});

/**
 * אפשרויות הבסיס לכל תרשים: מקרא למטה, רקע לבן. את הכותרת מעבירים ל-<Chart title="...">, שמציג
 * אותה מעל התרשים (כך היא נשברת לשורות במסך צר). אפשר גם להעביר כאן כותרת שתצויר בתוך התרשים.
 * כל עמוד מוסיף מעל הבסיס את הצירים (xAxisBase, yAxisBase) והסדרות שלו.
 */
export function baseOption(title = ""): EChartsOption {
  return {
    backgroundColor: "#FFFFFF",
    textStyle: { fontFamily: FONT, color: TEXT, fontSize: 14 },
    color: CATEGORICAL,
    title: { text: title, right: 10, top: 5, textStyle: { fontSize: 19, fontWeight: 600, color: TEXT } },
    legend: { bottom: 0, right: 10, textStyle: { color: TEXT, fontSize: 14 } },
    tooltip: { textStyle: { fontFamily: FONT, fontSize: 15 }, confine: true },
    grid: { left: 70, right: 30, top: 60, bottom: 80, containLabel: true },
  };
}

/** קווים אנכיים מקווקווים לאירועים עולמיים, על ציר X מספרי של שנים (markLine). */
export function eventMarkLine(events: { label: string; year: number; month: number }[]) {
  return {
    symbol: "none",
    silent: true,
    lineStyle: { type: "dashed" as const, color: "#7B8794", width: 1 },
    label: { formatter: "{b}", color: TEXT_MUTED, fontSize: 13 },
    data: events.map((e) => ({ name: e.label, xAxis: e.year + (e.month - 1) / 12 })),
  };
}
