// תרשימי שאלה 3 (ECharts): ציר הזמן, תרשים המשקולות ופירמידת הגיל והמין.
import type { EChartsOption } from "echarts";
import { LABELS } from "../../lib/constants";
import { embedRtl, formatNumber, formatPercent, formatSigned, isolateLtr, rtlTooltip } from "../../lib/format";
import { AXIS, GRID, MUTED, OTHER_LABEL, TEXT, TEXT_MUTED, baseOption, xAxisBase, yAxisBase } from "../../lib/theme";
import type { Oleh } from "../../lib/types";
import { ALL, type Bell } from "./data";
import { LIGHT, NEUTRAL, REGIONS, tint, type Palette, type Region } from "./palette";
import { N_MONTHS, Q3_EVENTS, axisLabels, monthIndex, monthLabel, type Range, type Unit } from "./periods";

const OTHER_HUE = REGIONS[REGIONS.length - 1].hue; // "אחר" בתרשים המשקולות: אפור כהה
const PERIOD_FILL = "rgba(31,41,51,0.11)"; // רקע התקופה שנבחרה: כהה יותר
const BEFORE_FILL = "rgba(31,41,51,0.04)"; // רקע התקופה שלפני: בהיר יותר

// ---------- ציר הזמן ----------

export function timelineOption(all: number[], sel: number[], byRegion: Map<Region, number[]>, selected: string, selColor: string, unit: Unit,
  range: Range, ref: Range | null, showEventNames: boolean, view: Range): EChartsOption {
  const rest = all.map((n, i) => n - sel[i]);
  // על ציר קטגוריות ECharts מקבל כאן את אינדקס החודש. תוויות האירועים מדורגות בגובה כדי שלא יעלו זו על זו.
  // שמות קצרים, ממוינים לפי תאריך ומדורגים בשלוש רמות גובה
  // רק האירועים שבתוך החלון המוצג
  const eventLines = [...Q3_EVENTS].filter((e) => monthIndex(e.year, e.month) >= view[0] && monthIndex(e.year, e.month) <= view[1])
    .sort((a, b) => monthIndex(a.year, a.month) - monthIndex(b.year, b.month)).map((e, i) => ({
    name: embedRtl(e.short), xAxis: monthIndex(e.year, e.month), label: { distance: 4 + (i % 3) * 15 },
  }));
  // רקע התקופות: עמודה ברוחב מלא על ציר Y נסתר (0-1), מאחורי עמודות הנתונים
  const band = (g: Range | null, color: string) => ({
    type: "bar" as const, yAxisIndex: 1, silent: true, barWidth: "100%", barGap: "-100%", z: 0,
    data: Array.from({ length: N_MONTHS }, (_, i) => (g && i >= g[0] && i <= g[1] ? 1 : 0)),
    itemStyle: { color }, emphasis: { disabled: true }, tooltip: { show: false },
  });

  const regions = [...byRegion.entries()];
  const tooltip = (p: unknown) => {
    const arr = p as { dataIndex: number }[];
    if (!arr.length) return "";
    const i = arr[0].dataIndex;
    let html = `<b>${monthLabel(i)}</b><br/>${formatNumber(all[i])} עולים`;
    if (selected !== ALL) return rtlTooltip(`${html}<br/>מתוכם ${selected}: <b>${formatNumber(sel[i])}</b>`);
    if (unit !== "subcont") return rtlTooltip(html);
    for (const [g, v] of [...regions].reverse()) {
      if (v[i]) html += `<br/><span style="color:${g.hue}">■</span> ${g.name}: ${formatNumber(v[i])}`;
    }
    return rtlTooltip(html);
  };

  const eventMark = {
    symbol: "none", silent: true,
    lineStyle: { type: "dashed" as const, color: TEXT, width: 1 },
    label: { show: showEventNames, formatter: "{b}", color: TEXT, fontSize: 11, position: "end" as const },
    data: eventLines,
  };
  const dataBar = { type: "bar" as const, stack: "n", barWidth: "78%", barGap: "-100%" };
  // בהשוואה לפי ארצות: עמודה אחת בצבע של כלל העולים, בלי מקרא של אזורים. בהשוואה לפי אזורים: חלוקה לפי אזור.
  const byRegionView = selected === ALL && unit === "subcont";
  const dataSeries = selected === ALL && !byRegionView
    ? [{ ...dataBar, name: ALL, data: all, itemStyle: { color: NEUTRAL }, markLine: eventMark }]
    : byRegionView
    ? regions.map(([g, v], k) => ({ ...dataBar, name: g.name, data: v, itemStyle: { color: g.hue },
        ...(k === 0 ? { markLine: eventMark } : {}) }))
    : [
        { ...dataBar, name: selected, data: sel, itemStyle: { color: selColor }, markLine: eventMark },
        { ...dataBar, name: "שאר העולים", data: rest, itemStyle: { color: MUTED } },
      ];

  return {
    ...baseOption(),
    legend: { show: selected !== ALL || byRegionView, bottom: 0, right: 10, data: dataSeries.map((s) => s.name), textStyle: { color: TEXT }, itemWidth: 14, itemHeight: 10 },
    tooltip: { ...baseOption().tooltip, trigger: "axis", formatter: tooltip, axisPointer: { type: "shadow" } },
    grid: { left: 70, right: 30, top: showEventNames ? 56 : 16, bottom: selected !== ALL || byRegionView ? 70 : 40, containLabel: true },
    brush: { xAxisIndex: 0, brushType: "lineX", brushMode: "single", throttleType: "debounce", throttleDelay: 300,
      brushStyle: { color: "rgba(31,41,51,0.12)", borderColor: TEXT }, outOfBrush: { colorAlpha: 1 } },
    toolbox: { show: false },
    xAxis: {
      ...xAxisBase("חודש העלייה"), type: "category", data: axisLabels, min: view[0], max: view[1],
      // חלון של שנה אחת או שתיים: תווית לכל חודש. חלון ארוך: תווית לכל שנה.
      axisLabel: view[1] - view[0] < 30
        ? { color: TEXT, hideOverlap: true, interval: 0, formatter: (v: string) => monthLabel(monthIndex(+v.slice(0, 4), +v.slice(5, 7))) }
        : { color: TEXT, hideOverlap: true, interval: (i: number) => i % 12 === 0, formatter: (v: string) => v.slice(0, 4) },
      axisTick: { alignWithLabel: true, interval: (i: number) => i % 12 === 0 },
    },
    yAxis: [{ ...yAxisBase(LABELS.n), type: "value" }, { type: "value", min: 0, max: 1, show: false }],
    series: [band(range, PERIOD_FILL), band(ref, BEFORE_FILL), ...dataSeries],
  } as EChartsOption;
}

export function dumbbellOption(bells: Bell[], selected: string, nowLabel: string, prevLabel: string,
  pal: Palette): EChartsOption {
  // ממוינים לפי השיעור בתקופה שנבחרה; "אחר" תמיד אחרון
  const sorted = [...bells.filter((b) => b.name !== OTHER_LABEL).sort((x, y) => y.now - x.now),
    ...bells.filter((b) => b.name === OTHER_LABEL)];
  const names = sorted.map((b) => b.name);
  const dim = (b: Bell) => selected !== ALL && b.name !== selected;
  const hue = (b: Bell) => (b.name === OTHER_LABEL ? OTHER_HUE : pal.color(b.name));
  const tooltip = (p: unknown) => {
    const b = sorted[(p as { dataIndex: number }).dataIndex];
    const diff = (b.now - b.prev) * 100;
    return rtlTooltip(`<b>${b.name}</b><br/>${nowLabel}: ${formatPercent(b.now)} (${formatNumber(b.nNow)} עולים)<br/>` +
      `${prevLabel}: ${formatPercent(b.prev)} (${formatNumber(b.nPrev)} עולים)<br/>` +
      `<b>שינוי: ${isolateLtr(formatSigned(diff))} נקודות אחוז</b>`);
  };
  // גודל השינוי (בנקודות אחוז) כתוב מימין לעיגול הימני בכל שורה, כדי שלא יעלה על הקו או על שמות השורות
  const changeLabel = (b: Bell, show: boolean) => {
    const d = (b.now - b.prev) * 100;
    return { show, position: "right" as const, distance: 9, fontSize: 11, fontWeight: "bold" as const,
      color: d >= 0 ? TEXT : TEXT_MUTED, opacity: dim(b) ? 0.3 : 1,
      formatter: formatSigned(d) };
  };
  const point = (v: (b: Bell) => number) => sorted.map((b, i) => ({ name: b.name, value: [v(b) * 100, i] }));

  return {
    ...baseOption(),
    legend: { bottom: 0, right: 10, data: ["התקופה שנבחרה", "התקופה שלפני"], textStyle: { color: TEXT } },
    tooltip: { ...baseOption().tooltip, trigger: "item", formatter: tooltip },
    grid: { left: 20, right: 55, top: 16, bottom: 80, containLabel: true },
    xAxis: { ...xAxisBase("אחוז מכלל העולים בתקופה"), type: "value", min: 0,
      axisLabel: { color: TEXT, formatter: "{value}%" }, splitLine: { show: true, lineStyle: { color: GRID } } },
    yAxis: { ...yAxisBase(""), type: "category", data: names, inverse: true, splitLine: { show: false },
      axisTick: { show: false },
      axisLabel: { color: ((v: string) => (selected !== ALL && v !== selected ? AXIS : TEXT)) as never, fontSize: 13,
        fontWeight: ((v: string) => (v === selected ? "bold" : "normal")) as never } },
    series: [
      {
        // הקו בין שתי התקופות, בגוון בהיר של צבע השורה
        type: "custom", name: "שינוי", silent: true,
        renderItem: ((_: unknown, api: { value: (i: number) => number; coord: (v: number[]) => number[] }) => {
          const i = api.value(2);
          const a = api.coord([api.value(0), i]);
          const b = api.coord([api.value(1), i]);
          return { type: "line", shape: { x1: a[0], y1: a[1], x2: b[0], y2: b[1] },
            style: { stroke: tint(hue(sorted[i]), 0.45), lineWidth: 5, opacity: dim(sorted[i]) ? 0.25 : 1, lineCap: "round" } };
        }) as never,
        data: sorted.map((b, i) => [b.prev * 100, b.now * 100, i]),
        encode: { x: [0, 1], y: 2 },
        z: 1,
      },
      {
        type: "scatter", name: "התקופה שלפני", symbolSize: 13, z: 2,
        data: point((b) => b.prev).map((d, i) => ({ ...d,
          itemStyle: { color: tint(hue(sorted[i]), LIGHT), borderColor: hue(sorted[i]), borderWidth: 1.5,
            opacity: dim(sorted[i]) ? 0.25 : 1 },
          label: changeLabel(sorted[i], sorted[i].now < sorted[i].prev) })),
        itemStyle: { color: tint(NEUTRAL, LIGHT), borderColor: NEUTRAL, borderWidth: 1.5 },
      },
      {
        type: "scatter", name: "התקופה שנבחרה", symbolSize: 15, z: 3,
        data: point((b) => b.now).map((d, i) => ({ ...d,
          itemStyle: { color: hue(sorted[i]), borderColor: "#fff", borderWidth: 1, opacity: dim(sorted[i]) ? 0.25 : 1 },
          label: changeLabel(sorted[i], sorted[i].now >= sorted[i].prev) })),
        itemStyle: { color: NEUTRAL },
      },
    ],
  } as EChartsOption;
}

// ---------- פירמידת גיל ומין ----------

export function pyramidOption(now: Oleh[], prev: Oleh[], nowLabel: string, prevLabel: string,
  color: string): EChartsOption {
  const bands = Array.from({ length: 17 }, (_, i) => i * 5);
  const bandLabel = (a: number) => (a === 80 ? embedRtl("80 ומעלה") : `${a}-${a + 4}`);
  const shares = (rs: Oleh[], gender: string) => {
    const tot = rs.length || 1;
    const c = new Array(bands.length).fill(0);
    for (const r of rs) if (r.gender === gender) c[r.ageBand / 5]++;
    return c.map((n) => (n / tot) * 100);
  };
  const genders = ["זכר", "נקבה"];
  const sign = (g: string) => (g === "זכר" ? -1 : 1);
  // שתי ערימות (stack): אחת לכל תקופה. כך הגברים (שליליים) והנשים (חיוביים) של אותה תקופה באותה שורה,
  // והתקופות זו לצד זו, בלי שעמודה אחת תסתיר את השנייה.
  const series = genders.flatMap((g) => [
    {
      type: "bar" as const, name: "התקופה שלפני", stack: "prev", barWidth: "42%", barGap: "8%",
      data: shares(prev, g).map((v) => sign(g) * v),
      itemStyle: { color: tint(color, LIGHT) },
    },
    {
      type: "bar" as const, name: "התקופה שנבחרה", stack: "now", barWidth: "42%",
      data: shares(now, g).map((v) => sign(g) * v),
      itemStyle: { color },
    },
  ]);
  const max = Math.ceil(Math.max(...genders.flatMap((g) => [...shares(now, g), ...shares(prev, g)]), 1));

  return {
    ...baseOption(),
    legend: { bottom: 0, right: 10, data: ["התקופה שנבחרה", "התקופה שלפני"], textStyle: { color: TEXT } },
    tooltip: {
      ...baseOption().tooltip, trigger: "axis", axisPointer: { type: "shadow" },
      formatter: (p: unknown) => {
        const arr = p as { dataIndex: number; seriesIndex: number; value: number }[];
        const i = arr[0].dataIndex;
        const line = (si: number, txt: string) => {
          const v = arr.find((x) => x.seriesIndex === si)?.value ?? 0;
          return `${txt}: ${Math.abs(v).toFixed(1)}%`;
        };
        return rtlTooltip(`<b>גיל ${bandLabel(bands[i])}</b><br/>` +
          `גברים, ${line(1, nowLabel)}<br/>גברים, ${line(0, prevLabel)}<br/>` +
          `נשים, ${line(3, nowLabel)}<br/>נשים, ${line(2, prevLabel)}`);
      },
    },
    grid: { left: 70, right: 30, top: 40, bottom: 80, containLabel: true },
    xAxis: {
      ...xAxisBase("אחוז מכלל העולים בתקופה"), type: "value", min: -max, max,
      axisLabel: { color: TEXT, formatter: (v: number) => `${Math.abs(v)}%` },
      splitLine: { show: true, lineStyle: { color: GRID } },
    },
    yAxis: { ...yAxisBase(LABELS.ageBand), type: "category", data: bands.map(bandLabel), axisTick: { show: false },
      axisLine: { show: false } },
    graphic: [
      { type: "text", left: "22%", top: 10, style: { text: "גברים", fontSize: 14, fontWeight: "bold", fill: TEXT } },
      { type: "text", right: "12%", top: 10, style: { text: "נשים", fontSize: 14, fontWeight: "bold", fill: TEXT } },
    ],
    series,
  } as EChartsOption;
}
