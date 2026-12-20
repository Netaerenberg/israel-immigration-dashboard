// תרשימי שאלה 2 (ECharts): מפת החום ופיזור יישובי הקליטה.
import type { EChartsOption } from "echarts";
import { CLUSTERS, LABELS } from "../../lib/constants";
import { embedRtl, formatNumber, formatPercent, rtlTooltip } from "../../lib/format";
import { AXIS, CATEGORICAL, DIVERGING, GRID, MUTED, TEXT, baseOption, xAxisBase, yAxisBase } from "../../lib/theme";
import type { Oleh } from "../../lib/types";
import { ALL, isUnstable, type Cell } from "./data";

const SELECT = TEXT; // צבע הבחירה: מסגרת התא הנבחר והיישובים המודגשים
// שורת הייחוס שמעל הארצות: אחוז תושבי ישראל בכל אשכול, ושורה ריקה שמפרידה בין שני סולמות הצבע
const POP_ROW = "תושבי ישראל (%)";
const HEADER_ROWS = [POP_ROW, ""];
const LOG_MAX = 3; // קצה הסולם: פי 8 יותר או פחות

/** גובה מפת החום: שורות הארצות, שורת האוכלוסייה והרווח שמתחתיה, ומקום לציר ולמקרא. */
export const heatmapHeight = (nCountries: number) => 100 + (nCountries + HEADER_ROWS.length) * 30;

const times = (r: number) => (r >= 1 ? `פי ${r.toFixed(1)} מהצפוי` : r > 0 ? `פי ${(1 / r).toFixed(1)} פחות מהצפוי` : "אין עולים");

export function heatmapOption(countries: string[], cells: Cell[], selCountry: string, selCluster: number | null, isPhone: boolean): EChartsOption {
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
    xAxis: { ...xAxisBase(LABELS.peri), type: "category", data: CLUSTERS.map(String), splitArea: { show: false } },
    yAxis: { ...yAxisBase(""), type: "category", data: [...HEADER_ROWS, ...countries], inverse: true, splitLine: { show: false },
      axisTick: { show: false }, axisLine: { show: false },
      axisLabel: { color: TEXT, formatter: rowName, rich: { strong: { color: TEXT, fontWeight: "bold" } } } },
    visualMap: [{
      type: "continuous", seriesIndex: 0, min: -LOG_MAX, max: LOG_MAX, dimension: 2,
      inRange: { color: DIVERGING }, orient: "horizontal", left: "center", bottom: 10,
      text: ["פי 8 יותר", "פי 8 פחות"], calculable: false, itemHeight: 220,
      textStyle: { color: TEXT },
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

export function stripOption(rows: Oleh[], country: string, cluster: number | null): EChartsOption {
  // נקודה לכל יישוב ואשכול. יישוב שעבר אשכול בין שני המדדים מופיע בשתי נקודות, כמו במפת החום.
  // ערך המדד הוא לפי המדד העדכני מבין אלה שבסינון.
  const towns = new Map<string, { name: string; v: number; k: number; n: number; index: number }>();
  const all = country === ALL;
  for (const r of rows) {
    if (!all && r.country !== country) continue;
    const id = `${r.town}|${r.peri}`;
    let t = towns.get(id);
    if (!t) towns.set(id, (t = { name: r.town, v: r.periValue!, k: r.peri!, n: 0, index: r.periIndex }));
    t.n++;
    if (r.periIndex > t.index) {
      t.index = r.periIndex;
      t.v = r.periValue!;
    }
  }
  const pts = [...towns.values()];
  const hi = pts.filter((p) => cluster !== null && p.k === cluster);
  const lo = pts.filter((p) => !(cluster !== null && p.k === cluster));
  const labelTop = new Set([...(cluster !== null ? hi : pts)].sort((a, b) => b.n - a.n).slice(0, 6));
  const series = (data: typeof pts, color: string, name: string) => ({
    type: "scatter" as const, name,
    data: data.map((p) => ({
      name: p.name, value: [p.v, p.n, p.k],
      label: { show: labelTop.has(p), formatter: p.name, position: "top" as const, color: TEXT, fontSize: 11 },
    })),
    symbolSize: color === SELECT ? 11 : 8,
    labelLayout: { hideOverlap: true },
    itemStyle: { color, opacity: color === MUTED ? 0.7 : 0.95 },
  });

  return {
    ...baseOption(),
    legend: { show: cluster !== null, bottom: 0, right: 10 },
    tooltip: { ...baseOption().tooltip, formatter: (p: unknown) => {
      const d = p as { name: string; value: [number, number, number] };
      return rtlTooltip(`<b>${d.name}</b><br/>אשכול ${d.value[2]} (ערך מדד ${d.value[0].toFixed(2)})<br/>${formatNumber(d.value[1])} עולים`);
    } },
    grid: { left: 70, right: 30, top: 30, bottom: cluster !== null ? 70 : 40, containLabel: true },
    xAxis: { ...xAxisBase("ערך מדד הפריפריאליות (נמוך = פריפריה, גבוה = מרכז)"), type: "value", scale: true,
      splitLine: { show: true, lineStyle: { color: GRID } } },
    yAxis: { ...yAxisBase(`${LABELS.n} מ${country === ALL ? "כל הארצות" : country} ביישוב (סולם לוגריתמי)`), type: "log", min: 1,
      axisLine: { show: true, onZero: false, lineStyle: { color: AXIS } } },
    series: cluster !== null
      ? [series(lo, MUTED, "יישובים באשכולות אחרים"), series(hi, SELECT, `יישובים באשכול ${cluster}`)]
      : [series(pts, CATEGORICAL[0], "יישובים")],
  } as EChartsOption;
}
