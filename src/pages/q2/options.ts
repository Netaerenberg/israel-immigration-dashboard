// תרשים מפת החום של שאלה 2 (ECharts). המפה הגאוגרפית ב-map.ts.
import type { EChartsOption } from "echarts";
import { CLUSTERS, LABELS } from "../../lib/constants";
import { embedRtl, formatNumber, formatPercent, rtlTooltip } from "../../lib/format";
import { DIVERGING, MUTED, TEXT, baseOption, xAxisBase, yAxisBase } from "../../lib/theme";
import { ALL, COMPARE_COLORS, MIN_N, SELECT_COLOR, isUnstable, type Cell } from "./data";

const SELECT = SELECT_COLOR; // מסגרת התא הנבחר, באותו ירוק של היישובים במפת ישראל
// שורת הייחוס שמעל הארצות: אחוז תושבי ישראל בכל אשכול, ושורה ריקה שמפרידה בין שני סולמות הצבע
const POP_ROW = "תושבי ישראל (%)";
const HEADER_ROWS = [POP_ROW, ""];
const LOG_MAX = 3; // קצה הסולם: פי 8 יותר או פחות (מעבר לזה התא נצבע כמו הקצה)

/** גובה מפת החום: שורות הארצות, שורת האוכלוסייה והרווח שמתחתיה, ומקום לציר ולמקרא. */
export const heatmapHeight = (nCountries: number) => 110 + (nCountries + HEADER_ROWS.length) * 30;

const times = (r: number) => (r >= 1 ? `פי ${r.toFixed(1)} מהצפוי` : r > 0 ? `פי ${(1 / r).toFixed(1)} פחות מהצפוי` : "אין עולים");

export function heatmapOption(
  countries: string[], cells: Cell[], selCountries: string[], selCluster: number | null, isPhone: boolean,
  shown: Record<number, boolean> = {}, // אילו קטעים במקרא מוצגים (לפי מספר הקטע). חסר = מוצג
): EChartsOption {
  const point = (c: Cell) => [c.cluster - 1, countries.indexOf(c.country) + HEADER_ROWS.length];
  const picked = (country: string) => selCountries.includes(country);
  const isSel = (c: Cell) => picked(c.country) && c.cluster === selCluster;
  // התא הנבחר מצויר אחרון, כדי שהתאים השכנים לא יכסו את המסגרת שלו
  const reliable = cells.filter((c) => !isUnstable(c)).sort((a, b) => Number(isSel(a)) - Number(isSel(b)));
  const unstable = cells.filter(isUnstable);
  // האוכלוסייה לפי כלל העולים בסינון. לארץ מסוימת היא יכולה להיות מעט שונה, לפי שנות העלייה ממנה
  const popCells = cells.filter((c) => c.country === ALL);
  const tooltip = (p: unknown) => {
    const { cell: c, popCell } = (p as { data: { cell?: Cell; popCell?: Cell } }).data;
    if (popCell) return rtlTooltip(`<b>תושבי ישראל</b>, אשכול ${popCell.cluster}<br/>${formatPercent(popCell.pop)} מהאוכלוסייה`);
    if (!c) return "";
    return rtlTooltip(`<b>${c.country}</b>, אשכול ${c.cluster}<br/>` +
      `${formatNumber(c.n)} עולים (${formatPercent(c.share)} מעולי הארץ)<br/>` +
      `באוכלוסייה: ${formatPercent(c.pop)} (צפויים ${formatNumber(Math.round(c.expected))} עולים)<br/><b>${times(c.ratio)}</b>` +
      (isUnstable(c) ? `<br/><i>מעט עולים בפועל ומעט צפויים: היחס לא יציב</i>` : ""));
  };
  // אחוזים כתובים רק בשורת כלל העולים ובשורה של הארץ שנבחרה: מספר בכל תא היה מסתיר את דפוס הצבעים.
  // בטלפון התאים צרים מדי לסימן האחוז
  const percent = (share: number) => `${share > 0 && share < 0.005 ? "<1" : Math.round(share * 100)}${isPhone ? "" : "%"}`;
  const shareLabel = (c: Cell, color = TEXT) => ({
    show: c.country === ALL || picked(c.country), formatter: percent(c.share), color, fontWeight: "bold",
  });
  const logRatio = (c: Cell) => Math.max(-LOG_MAX, Math.min(LOG_MAX, Math.log2(c.ratio)));
  const totals = new Map<string, number>();
  for (const c of cells) totals.set(c.country, (totals.get(c.country) ?? 0) + c.n);
  const rowName = (v: string) => {
    const n = totals.get(v);
    const text = n !== undefined && !isPhone ? embedRtl(`${v} (${formatNumber(n)})`) : v;
    // כשנבחרו כמה ארצות, שם כל ארץ בצבע שלה בתרשים הזרימה (אותו סדר צבעים)
    const i = selCountries.indexOf(v);
    if (selCountries.length > 1 && i >= 0) return `{c${i % COMPARE_COLORS.length}|${text}}`;
    return v === POP_ROW || v === ALL || picked(v) ? `{strong|${text}}` : text;
  };
  const border = (c: Cell) => (isSel(c) ? { borderColor: SELECT, borderWidth: 4 } : { borderColor: "#FFFFFF", borderWidth: 1 });

  return {
    ...baseOption(),
    legend: { show: false },
    tooltip: { ...baseOption().tooltip, formatter: tooltip },
    grid: { left: 20, right: 30, top: 10, bottom: 90, containLabel: true },
    xAxis: { ...xAxisBase(LABELS.peri), type: "category", data: CLUSTERS.map(String), splitArea: { show: false } },
    // triggerEvent: לחיצה על שם ארץ בוחרת את כל הארץ (כל האשכולות)
    yAxis: { ...yAxisBase(""), type: "category", data: [...HEADER_ROWS, ...countries], inverse: true, splitLine: { show: false },
      axisTick: { show: false }, axisLine: { show: false }, triggerEvent: true,
      axisLabel: { color: TEXT, formatter: rowName, rich: {
        strong: { color: TEXT, fontWeight: "bold" },
        ...Object.fromEntries(COMPARE_COLORS.map((c, i) => [`c${i}`, { color: c, fontWeight: "bold" }])),
      } } },
    // מקרא בקטעים שאפשר ללחוץ עליהם: לחיצה על צבע מסתירה או מחזירה את התאים בטווח הזה (בהירים),
    // כך אפשר למשל להשאיר רק את התאים הכחולים הכהים ("פי 4 ומעלה יותר"). ריחוף על קטע מדגיש את התאים שלו
    // פריט מקרא לתאים המקווקווים, ליד מקרא הצבעים: ריבוע עם קווים אלכסוניים ותווית
    graphic: [{
      type: "group", right: 30, bottom: 6,
      children: [
        { type: "rect", shape: { x: 0, y: 0, width: 28, height: 18 }, style: { fill: "#FFFFFF", stroke: "#AEB6BF", lineWidth: 1 } },
        ...[0, 7, 14, 21].map((d) => ({
          type: "line" as const, shape: { x1: d, y1: 18, x2: Math.min(d + 7, 28), y2: 18 - Math.min(7, 28 - d) * 18 / 7 },
          style: { stroke: "#AEB6BF", lineWidth: 1.5 },
        })),
        { type: "text", x: -8, y: 9, style: { text: `מקווקו: פחות מ-${MIN_N} עולים`, fill: TEXT, fontSize: 13, align: "right", verticalAlign: "middle" } },
      ],
    }],
    visualMap: [{
      type: "piecewise", seriesIndex: 0, dimension: 2, orient: "horizontal", left: "center", bottom: 6,
      selectedMode: "multiple", itemWidth: 28, itemHeight: 18, itemGap: 6, itemSymbol: "rect",
      textStyle: { color: TEXT, fontSize: 13 },
      pieces: [
        { min: 2, color: DIVERGING[6], label: "פי 4+ יותר" },
        { min: 1, max: 2, color: DIVERGING[5], label: "פי 2-4 יותר" },
        { min: 0, max: 1, color: DIVERGING[4], label: "עד פי 2 יותר" },
        { min: -1, max: 0, color: DIVERGING[2], label: "עד פי 2 פחות" },
        { min: -2, max: -1, color: DIVERGING[1], label: "פי 2-4 פחות" },
        { max: -2, color: DIVERGING[0], label: "פי 4+ פחות" },
      ],
      outOfRange: { color: "#F5F6F7" },
      selected: shown, // נשמר בעמוד, כדי שלחיצה על תא (שמציירת את המפה מחדש) לא תחזיר צבעים שהוסתרו
    }, {
      // ECharts דורש visualMap לכל סדרת heatmap (אחרת העמוד קורס בסביבת הפיתוח). לתאים הלא יציבים: לבן קבוע
      type: "continuous", seriesIndex: 1, min: -1, max: 1, dimension: 2, show: false, inRange: { color: ["#FFFFFF", "#FFFFFF"] },
    }, {
      // אחוז האוכלוסייה: בהירות של אפור, נפרד מהכחול והכתום ששמורים ליחס
      type: "continuous", seriesIndex: 2, min: 0, max: Math.max(...popCells.map((c) => c.pop)), dimension: 2, show: false,
      inRange: { color: ["#FFFFFF", MUTED] },
    }],
    series: [
      {
        type: "heatmap",
        data: reliable.map((c) => ({
          value: [...point(c), logRatio(c)],
          cell: c, itemStyle: border(c),
          label: shareLabel(c, Math.abs(logRatio(c)) > 2.4 ? "#FFFFFF" : TEXT), // לבן על קצות הסולם הכהים
        })),
        emphasis: { itemStyle: { borderColor: TEXT, borderWidth: 2 } }, // ריחוף: מסגרת דקה כהה, לחיצה: ירוק
      },
      {
        type: "heatmap",
        name: "לא יציב",
        data: unstable.map((c) => ({
          value: [...point(c), 0], cell: c,
          label: { ...shareLabel(c), backgroundColor: "#FFFFFF", padding: 2 },
          itemStyle: { color: "#FFFFFF", ...border(c),
            decal: { symbol: "rect", color: "#AEB6BF", dashArrayX: [1, 0], dashArrayY: [1.5, 4], rotation: -Math.PI / 4 } },
        })),
        emphasis: { itemStyle: { borderColor: TEXT, borderWidth: 2 } }, // ריחוף: מסגרת דקה כהה, לחיצה: ירוק
      },
      {
        type: "heatmap",
        name: POP_ROW,
        cursor: "default",
        data: popCells.map((c) => ({ value: [c.cluster - 1, 0, c.pop], popCell: c })),
        label: { show: true, color: TEXT, fontWeight: "bold",  formatter: (p: { data: { popCell: Cell } }) => percent(p.data.popCell.pop) },
        itemStyle: { borderColor: "#FFFFFF", borderWidth: 1 },
        emphasis: { disabled: true },
      },
      // ארצות שלמות נבחרו (בלי אשכול): מסגרת ירוקה סביב כל שורה שנבחרה.
      // סדרה מותאמת (custom) ולא markArea, כי markArea מצויר מתחת לתאים
      ...(selCluster === null ? [{
        type: "custom", silent: true, z: 10,
        data: selCountries.filter((c) => countries.includes(c)).map((c) => [0, countries.indexOf(c) + HEADER_ROWS.length]),
        renderItem: (_: unknown, api: { value: (i: number) => number; coord: (v: number[]) => number[]; size: (v: number[]) => number[] }) => {
          const [x, y] = api.coord([0, api.value(1)]);
          const [w, h] = api.size([1, 1]);
          return { type: "rect", shape: { x: x - w / 2, y: y - h / 2, width: w * 10, height: h },
            style: { fill: "none", stroke: SELECT, lineWidth: 4 } };
        },
      }] : []),
    ],
  } as EChartsOption;
}
