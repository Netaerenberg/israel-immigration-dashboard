// תרשימי שאלה 1 (ECharts): גרף הייחוס, רשת הארצות ויישובי הקליטה.
import type { EChartsOption } from "echarts";
import { CLUSTERS, LABELS } from "../../lib/constants";
import { embedRtl, formatNumber, formatPercent, rtlTooltip } from "../../lib/format";
import { AXIS, CATEGORICAL, GRID, HIGHLIGHT, TEXT, TEXT_MUTED, baseOption, xAxisBase, yAxisBase } from "../../lib/theme";
import { MIN_N, type CountryProfile, type Selection } from "./data";

export const OLIM = CATEGORICAL[0]; // כחול האתר
export const POP = "#D5DADF"; // צל בהיר לכלל האוכלוסייה
const FADED = "#B9D4E8";

const ROW_HEIGHT = 150; // גובה שורה ברשת הארצות
const GRID_TOP = 40;
export const gridHeight = (nCountries: number, columns: number) => 35 + Math.ceil(nCountries / columns) * ROW_HEIGHT;

/** אחוז שלם, ואחוז עם ספרות אחרי הנקודה כשהערך קטן מ-1% (כדי ש-0.06% לא יוצג כ-0%). */
const small1 = (x: number) => (x >= 0.01 ? `${Math.round(x * 100)}%` : `${Number((x * 100).toPrecision(1))}%`);
const times = (share: number, popShare: number) => {
  if (share === 0) return "אין עולים באשכול הזה";
  const r = share / popShare;
  if (r >= 0.9 && r <= 1.1) return "בערך כמו בכלל האוכלוסייה";
  return r > 1 ? `יותר עולים מהצפוי: פי ${r.toFixed(1)}` : `פחות עולים מהצפוי: פי ${(1 / r).toFixed(1)} פחות`;
};

export function referenceOption(shares: number[], examples: string[]): EChartsOption {
  return {
    ...baseOption(),
    legend: { show: false },
    tooltip: { ...baseOption().tooltip, formatter: (p: unknown) => {
      const d = p as { dataIndex: number };
      const ex = examples[d.dataIndex];
      return rtlTooltip(`<b>אשכול ${d.dataIndex + 1}</b><br/>${formatPercent(shares[d.dataIndex])} מתושבי ישראל גרים ביישובי האשכול` +
        (ex ? `<br/>היישוב שקלט הכי הרבה עולים באשכול: ${ex}` : ""));
    } },
    grid: { left: 60, right: 30, top: 25, bottom: 35, containLabel: true },
    xAxis: { ...xAxisBase("אשכול חברתי-כלכלי (1 נמוך, 10 גבוה) · השם: היישוב באשכול שאליו הגיעו הכי הרבה עולים"), type: "category", nameGap: 44,
      data: CLUSTERS.map((k) => (examples[k - 1] ? `${k}\n{ex|${examples[k - 1]}}` : String(k))),
      axisLabel: { color: TEXT, interval: 0, lineHeight: 16, rich: { ex: { fontSize: 12, color: TEXT_MUTED } } } },
    yAxis: { ...yAxisBase(""), type: "value", show: false },
    series: [{
      type: "bar", barWidth: "60%", barMinHeight: 2, itemStyle: { color: POP },
      data: shares,
      label: { show: true, position: "top", color: TEXT, formatter: (p: unknown) => small1((p as { value: number }).value) },
    }],
  } as EChartsOption;
}

/** אחוז מעל עמודה: מספר שלם, ו-"<1" (פחות מ-1) לערך שגדול מאפס אבל קטן מ-1%. התרשים מצויר משמאל לימין. */
const barLabel = (s: number) => (s < 0.01 ? "<1" : `${Math.round(s * 100)}`);

/**
 * labelMin: מאיזה שיעור מוצג מספר מעל העמודה הכחולה (0 = כל העמודות שאינן אפס, null = בלי מספרים).
 * העמודה שנבחרה מקבלת מספר תמיד.
 */
export function gridOption(profiles: CountryProfile[], yMax: number, sel: Selection | null, dimOthers: boolean,
  columns: number, labelMin: number | null): EChartsOption {
  const nRows = Math.ceil(profiles.length / columns);
  // הגרף מצויר משמאל לימין, ולכן העמודה הימנית (הראשונה בקריאה) היא col 0
  const box = (i: number) => {
    const col = i % columns, row = Math.floor(i / columns);
    const x = columns === 1 ? { left: "4%", right: "3%" } : col === 0 ? { left: "54%", right: "3%" } : { left: "4%", right: "53%" };
    return { ...x, top: GRID_TOP + row * ROW_HEIGHT, height: ROW_HEIGHT - 62 };
  };

  const title: object[] = []; // כותרת לכל גרף קטן: שם הארץ ומספר העולים
  const grid: object[] = [], xAxis: object[] = [], yAxis: object[] = [], series: object[] = [];

  profiles.forEach((p, i) => {
    const b = box(i);
    const small = p.n < MIN_N;
    title.push({
      text: `${p.country}${small ? " (מעט עולים)" : ""}`,
      subtext: embedRtl(`${formatNumber(p.n)} עולים`),
      right: b.right, top: b.top - 30, itemGap: 2,
      textStyle: { fontSize: 14, fontWeight: 600, color: TEXT },
      subtextStyle: { fontSize: 13, color: TEXT_MUTED },
    });
    grid.push({ left: b.left, right: b.right, top: b.top, height: b.height });
    const lastRow = Math.floor(i / columns) === nRows - 1;
    const xa = { type: "category", gridIndex: i, data: CLUSTERS.map(String), axisTick: { show: false },
      axisLine: { lineStyle: { color: AXIS } }, axisLabel: { show: lastRow, color: TEXT, fontSize: 13 },
      // שם הציר רק בשורה התחתונה, כדי לא לחזור עליו בכל גרף
      ...(lastRow ? { name: "אשכול חברתי-כלכלי (1 נמוך, 10 גבוה)", nameLocation: "middle", nameGap: 26,
        nameTextStyle: { color: TEXT, fontSize: 14 } } : {}) };
    xAxis.push(xa, { ...xa, show: false }); // שני צירים: אחד לצל ואחד לעמודה הכחולה, כדי ששתיהן ימורכזו
    yAxis.push({ type: "value", gridIndex: i, min: 0, max: yMax, show: false });

    series.push({
      type: "bar", name: "כלל האוכלוסייה", xAxisIndex: 2 * i, yAxisIndex: i, barWidth: "72%", barMinHeight: 2, silent: true,
      itemStyle: { color: POP }, data: p.pop,
    });
    series.push({
      type: "bar", name: "עולי הארץ", xAxisIndex: 2 * i + 1, yAxisIndex: i, barWidth: "26%", cursor: "pointer",
      data: p.shares.map((s, k) => {
        const cluster = k + 1;
        const dim = dimOthers && sel !== null && sel.cluster !== cluster;
        const isSel = sel !== null && sel.country === p.country && sel.cluster === cluster;
        return {
          value: s, country: p.country, cluster, n: p.counts[k], pop: p.pop[k],
          itemStyle: { color: isSel ? HIGHLIGHT : dim || small ? FADED : OLIM },
          label: { show: isSel || (labelMin !== null && s > 0 && s >= labelMin && !dim), position: "top",
            fontSize: isSel ? 13 : 11, fontWeight: isSel ? 800 : 600, color: isSel ? HIGHLIGHT : OLIM,
            formatter: barLabel(s) },
        };
      }),
    });
  });

  return {
    ...baseOption(),
    title,
    legend: { show: false },
    tooltip: { ...baseOption().tooltip, trigger: "item", formatter: (q: unknown) => {
      const d = (q as { data: { country: string; cluster: number; n: number; pop: number; value: number } }).data;
      return rtlTooltip(`<b>${d.country} · אשכול ${d.cluster}</b><br/>` +
        `${formatPercent(d.value)} מעולי ${d.country} נקלטו ביישובי האשכול (${formatNumber(d.n)} עולים)<br/>` +
        `לעומת ${formatPercent(d.pop)} מכלל תושבי ישראל<br/><b>${times(d.value, d.pop)}</b>`);
    } },
    grid, xAxis, yAxis, series,
  } as EChartsOption;
}

export function townsOption(top: [string, number][], country: string): EChartsOption {
  return {
    ...baseOption(),
    legend: { show: false },
    tooltip: { ...baseOption().tooltip, formatter: (p: unknown) => {
      const d = p as { name: string; value: number };
      return rtlTooltip(`<b>${d.name}</b><br/>${formatNumber(d.value)} עולים מ${country}`);
    } },
    grid: { left: 30, right: 30, top: 15, bottom: 50, containLabel: true },
    xAxis: { ...xAxisBase(LABELS.n), type: "value", axisLabel: { color: TEXT, hideOverlap: true }, splitLine: { show: true, lineStyle: { color: GRID } } },
    yAxis: { type: "category", inverse: true, data: top.map(([t]) => t), axisLabel: { color: TEXT },
      axisLine: { lineStyle: { color: AXIS } }, axisTick: { show: false } },
    series: [{
      type: "bar", barWidth: "60%", barMaxWidth: 22, itemStyle: { color: HIGHLIGHT }, data: top.map(([, n]) => n),
      label: { show: true, position: "right", color: TEXT, formatter: (p: unknown) => formatNumber((p as { value: number }).value) },
    }],
  } as EChartsOption;
}
