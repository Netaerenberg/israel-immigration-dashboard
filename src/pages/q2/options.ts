// תרשימי שאלה 2 (ECharts): מפת החום, ועמודות מוערמות של אחוז העולים בפריפריה.
import type { EChartsOption } from "echarts";
import { CLUSTERS, LABELS } from "../../lib/constants";
import { embedRtl, formatNumber, formatPercent, rtlTooltip } from "../../lib/format";
import { DIVERGING, GRID, MUTED, TEXT, TEXT_MUTED, baseOption, xAxisBase, yAxisBase } from "../../lib/theme";
import { ALL, isUnstable, type Cell } from "./data";

const SELECT = TEXT; // צבע הבחירה: מסגרת התא הנבחר
// שורת הייחוס שמעל הארצות: אחוז תושבי ישראל בכל אשכול, ושורה ריקה שמפרידה בין שני סולמות הצבע
const POP_ROW = "תושבי ישראל (%)";
const HEADER_ROWS = [POP_ROW, ""];
const LOG_MAX = 3; // קצה הסולם: פי 8 יותר או פחות

// גוונים לאשכולות בגרף הפריפריה: סגול לפריפריה (כהה = פריפריה רחוקה), אפור למרכז (כהה = מרכז מובהק).
// גוון אחר מהכחול והכתום של מפת החום, כדי שלא יתפרשו כ"יותר" או "פחות" מהצפוי.
const PERI_DARK = [74, 44, 122];
const PERI_LIGHT = [205, 190, 230];
const CENTER_LIGHT = [228, 231, 235];
const CENTER_DARK = [140, 150, 162];
const mix = (a: number[], b: number[], t: number) => `rgb(${a.map((x, i) => Math.round(x + (b[i] - x) * t)).join(",")})`;
export const PERI_COLOR = mix(PERI_DARK, PERI_DARK, 0); // הסגול של הפריפריה, משותף לשני הגרפים

/** גובה מפת החום: שורות הארצות, שורת האוכלוסייה והרווח שמתחתיה, ומקום לציר ולמקרא. */
export const heatmapHeight = (nCountries: number) => 100 + (nCountries + HEADER_ROWS.length) * 30;

const times = (r: number) => (r >= 1 ? `פי ${r.toFixed(1)} מהצפוי` : r > 0 ? `פי ${(1 / r).toFixed(1)} פחות מהצפוי` : "אין עולים");

export function heatmapOption(
  countries: string[], cells: Cell[], selCountry: string, selCluster: number | null, isPhone: boolean, boundary: number,
): EChartsOption {
  const point = (c: Cell) => [c.cluster - 1, countries.indexOf(c.country) + HEADER_ROWS.length];
  const isSel = (c: Cell) => c.country === selCountry && c.cluster === selCluster;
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
    show: c.country === ALL || c.country === selCountry, formatter: percent(c.share), color, fontWeight: "bold",
  });
  const logRatio = (c: Cell) => Math.max(-LOG_MAX, Math.min(LOG_MAX, Math.log2(c.ratio)));
  const totals = new Map<string, number>();
  for (const c of cells) totals.set(c.country, (totals.get(c.country) ?? 0) + c.n);
  const rowName = (v: string) => {
    const n = totals.get(v);
    const text = n !== undefined && !isPhone ? embedRtl(`${v} (${formatNumber(n)})`) : v;
    return v === POP_ROW || v === ALL || v === selCountry ? `{strong|${text}}` : text;
  };
  const border = (c: Cell) => (isSel(c) ? { borderColor: SELECT, borderWidth: 3 } : { borderColor: "#FFFFFF", borderWidth: 1 });

  return {
    ...baseOption(),
    legend: { show: false },
    tooltip: { ...baseOption().tooltip, formatter: tooltip },
    grid: { left: 20, right: 30, top: 10, bottom: 90, containLabel: true },
    // מספרי אשכולות הפריפריה בסגול, כמו בגרף שמתחת
    xAxis: { ...xAxisBase(LABELS.peri), type: "category", data: CLUSTERS.map(String), splitArea: { show: false },
      axisLabel: { fontSize: 14, color: (v: string) => (Number(v) <= boundary ? PERI_COLOR : TEXT), fontWeight: "bold" } },
    yAxis: { ...yAxisBase(""), type: "category", data: [...HEADER_ROWS, ...countries], inverse: true, splitLine: { show: false },
      axisTick: { show: false }, axisLine: { show: false },
      axisLabel: { color: TEXT, formatter: rowName, rich: { strong: { color: TEXT, fontWeight: "bold" } } } },
    visualMap: [{
      type: "continuous", seriesIndex: 1, min: -LOG_MAX, max: LOG_MAX, dimension: 2,
      inRange: { color: DIVERGING }, orient: "horizontal", left: "center", bottom: 10,
      text: ["פי 8 יותר", "פי 8 פחות"], calculable: false, itemHeight: 220,
      textStyle: { color: TEXT },
    }, {
      // ECharts דורש visualMap לכל סדרת heatmap (אחרת העמוד קורס בסביבת הפיתוח). לתאים הלא יציבים: לבן קבוע
      type: "continuous", seriesIndex: 2, min: -1, max: 1, dimension: 2, show: false, inRange: { color: ["#FFFFFF", "#FFFFFF"] },
    }, {
      // אחוז האוכלוסייה: בהירות של אפור, נפרד מהכחול והכתום ששמורים ליחס
      type: "continuous", seriesIndex: 3, min: 0, max: Math.max(...popCells.map((c) => c.pop)), dimension: 2, show: false,
      inRange: { color: ["#FFFFFF", MUTED] },
    }],
    series: [
      // מסגרת סגולה סביב אשכולות הפריפריה, בשורות העולים: אלה בדיוק התאים שמתחברים לחלק הסגול בגרף שמתחת.
      // סדרה מותאמת (custom) ולא markArea, כי markArea מצויר מתחת לתאים
      {
        type: "custom", silent: true, z: 10, data: [[0, HEADER_ROWS.length]],
        renderItem: (_: unknown, api: { coord: (v: number[]) => number[]; size: (v: number[]) => number[] }) => {
          const [x, y] = api.coord([0, HEADER_ROWS.length]);
          const [w, h] = api.size([1, 1]);
          return {
            type: "rect",
            shape: { x: x - w / 2, y: y - h / 2, width: w * boundary, height: h * countries.length },
            style: { fill: "none", stroke: PERI_COLOR, lineWidth: 3 },
          };
        },
      },
      {
        type: "heatmap",
        data: reliable.map((c) => ({
          value: [...point(c), logRatio(c)],
          cell: c, itemStyle: border(c),
          label: shareLabel(c, Math.abs(logRatio(c)) > 2.4 ? "#FFFFFF" : TEXT), // לבן על קצות הסולם הכהים
        })),
        emphasis: { itemStyle: { borderColor: SELECT, borderWidth: 3 } },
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
        emphasis: { itemStyle: { borderColor: SELECT, borderWidth: 3 } },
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
    ],
  } as EChartsOption;
}

/** שורה בגרף הפריפריה: שם ו-10 שיעורים (אשכול 1 עד 10). */
export interface PeriRow { name: string; shares: number[]; total?: number; reference?: boolean }

/** גובה גרף הפריפריה לפי מספר השורות. */
export const peripheryHeight = (nRows: number) => 90 + nRows * 34;

/**
 * עמודות מוערמות ומיושרות (Change alignment): כל שורה מחולקת ל-10 האשכולות. אשכולות הפריפריה
 * (1 עד הגבול שנבחר) נערמים שמאלה מקו האפס, ושאר האשכולות ימינה. כך אורך החלק השמאלי הוא
 * אחוז העולים בפריפריה, וכל השורות מתחילות מאותו קו ונוח להשוות ביניהן. השורות ממוינות לפי האחוז הזה.
 */
export function peripheryOption(rows: PeriRow[], boundary: number, selCountry: string, isPhone: boolean): EChartsOption {
  const periOf = (r: PeriRow) => r.shares.slice(0, boundary).reduce((a, b) => a + b, 0);
  const label = (r: PeriRow) => {
    const text = r.total !== undefined && !isPhone ? embedRtl(`${r.name} (${formatNumber(r.total)})`) : r.name;
    return r.reference || r.name === selCountry ? `{strong|${text}}` : text;
  };
  const pct = (v: number) => `${Math.round(v * 100)}%`;
  // סדר הערימה מהקו החוצה: בצד הפריפריה מהאשכול שליד הגבול עד אשכול 1, ובצד המרכז מהאשכול שאחרי הגבול עד 10
  const order = [
    ...Array.from({ length: boundary }, (_, i) => boundary - i),
    ...Array.from({ length: 10 - boundary }, (_, i) => boundary + 1 + i),
  ];
  const colorOf = (k: number) => k <= boundary
    ? mix(PERI_DARK, PERI_LIGHT, boundary === 1 ? 0 : (k - 1) / (boundary - 1))
    : mix(CENTER_LIGHT, CENTER_DARK, boundary === 9 ? 1 : (k - boundary - 1) / (9 - boundary));
  const font = "bold 15px Heebo Variable, Heebo, Arial, sans-serif";

  return {
    ...baseOption(),
    legend: { show: false },
    tooltip: { ...baseOption().tooltip, trigger: "item", formatter: (p: unknown) => {
      const { dataIndex, seriesName } = p as { dataIndex: number; seriesName: string };
      const r = rows[dataIndex];
      const k = Number(seriesName);
      return rtlTooltip(`<b>${r.name}</b><br/>אשכול ${k}: ${formatPercent(r.shares[k - 1])}<br/>` +
        `<b>בפריפריה (אשכולות 1-${boundary}): ${formatPercent(periOf(r))}</b>`);
    } },
    grid: { left: 50, right: 20, top: 40, bottom: 30, containLabel: true },
    xAxis: { type: "value", min: -0.6, max: 1, interval: 0.2, splitLine: { show: true, lineStyle: { color: GRID } },
      axisLabel: { color: TEXT, fontSize: 14, formatter: (v: number) => `${Math.round(Math.abs(v) * 100)}%` } },
    yAxis: { type: "category", inverse: true, position: "right", data: rows.map(label),
      axisTick: { show: false }, axisLine: { show: false },
      axisLabel: { color: TEXT, fontSize: 14, rich: { strong: { color: TEXT, fontWeight: "bold", fontSize: 14 } } } },
    graphic: [
      { type: "text", left: 60, top: 6, style: { text: `פריפריה: אשכולות 1-${boundary}`, fill: PERI_COLOR, font } },
      { type: "text", right: 170, top: 6, style: { text: `מרכז: אשכולות ${boundary + 1}-10`, fill: TEXT_MUTED, font } },
    ],
    series: order.map((k) => ({
      type: "bar", name: String(k), stack: k <= boundary ? "peri" : "center", barWidth: 22, barGap: "-100%", // שתי הערימות באותה שורה
      itemStyle: { color: colorOf(k), borderColor: "#FFFFFF", borderWidth: 0.5 },
      // הארץ שנבחרה (גם במפת החום) בצבע מלא, ושאר השורות בהירות
      data: rows.map((r) => ({
        value: (k <= boundary ? -1 : 1) * r.shares[k - 1],
        itemStyle: { opacity: r.name === selCountry ? 1 : r.reference ? 0.75 : 0.35 },
      })),
      // אחוז הפריפריה כתוב בקצה השמאלי (על האשכול החיצוני, 1). את אחוז המרכז לא כותבים: הוא 100% פחות זה
      label: k === 1 ? {
        show: true, position: "left", fontWeight: "bold", fontSize: 15,
        color: ((p: { dataIndex: number }) => (rows[p.dataIndex].name === selCountry ? TEXT : TEXT_MUTED)) as never,
        formatter: (p: { dataIndex: number }) => pct(periOf(rows[p.dataIndex])),
      } : { show: false },
    })),
  } as EChartsOption;
}
