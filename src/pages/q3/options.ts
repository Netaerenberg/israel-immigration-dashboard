// תרשימי שאלה 3 (ECharts). כלל הצבע בכל התרשימים: כחול = התקופה שנבחרה, אפור = התקופה שלפני וכל ההקשר.
// במפה: גוונים של אותו כחול לפי מספר העולים בתקופה שנבחרה (כהה = יותר עולים).
import type { EChartsOption } from "echarts";
import { embedRtl, formatNumber, isolateLtr, rtlTooltip } from "../../lib/format";
import { AXIS, CATEGORICAL, GRID, SEQUENTIAL, TEXT, TEXT_MUTED, baseOption, xAxisBase, yAxisBase } from "../../lib/theme";
import { AGE_BANDS, type MapValue } from "./data";
import { WORLD_MAP, fromMap } from "./geo";
import { Q3_EVENTS, monthIndex, monthLabel, type Range } from "./periods";

// ---------- צבעים ----------

export const ACCENT = CATEGORICAL[0]; // כחול Okabe-Ito: התקופה שנבחרה. ניגודיות 5:1 על לבן
export const PREV = "#3E4C59"; // אפור כהה: קו המתאר של התקופה שלפני
export const CONTEXT = "#9AA5B1"; // אפור: קווי הקשר (שאר הזמן, שאר האירועים)
const ACCENT_BAND = "rgba(0,114,178,0.13)";
const PREV_BAND = "rgba(62,76,89,0.10)";
export const NO_OLIM = "#D3D8DE"; // מפה: אין עולים בשתי התקופות

const tooltipBase = () => baseOption().tooltip;
/** מספר עם סימן ומפרידי אלפים: +32,866 / −1,520. */
export const signedNumber = (n: number) => `${n >= 0 ? "+" : "−"}${formatNumber(Math.abs(Math.round(n)))}`;
/** שינוי באחוזים, בלי ספרות אחרי הנקודה. null כשאין בסיס להשוואה. */
export const signedPercent = (now: number, prev: number) => (prev > 0 ? `${now >= prev ? "+" : "−"}${Math.abs(Math.round((now / prev - 1) * 100))}%` : null);

/** צבע הקו לכל חודש: כחול בתקופה שנבחרה, אפור בשאר הזמן. */
const periodVisual = (range: Range, seriesIndex: number | number[]) => ({
  type: "piecewise" as const, show: false, dimension: 0, seriesIndex,
  pieces: [{ gte: range[0] - 0.5, lte: range[1] + 0.5, color: ACCENT }],
  outOfRange: { color: CONTEXT },
});

/** רקע לתקופה שנבחרה (כחול בהיר) ולתקופה שלפני (אפור בהיר). */
const bands = (range: Range, ref: Range | null, labels: boolean) => ({
  silent: true,
  data: [
    [{ xAxis: range[0] - 0.5, itemStyle: { color: ACCENT_BAND }, label: { show: labels, formatter: "נבחרה", color: ACCENT, fontWeight: "bold" as const, position: "insideTop" as const } },
      { xAxis: range[1] + 0.5 }],
    ...(ref ? [[{ xAxis: ref[0] - 0.5, itemStyle: { color: PREV_BAND }, label: { show: labels, formatter: "לפני", color: PREV, position: "insideTop" as const } },
      { xAxis: ref[1] + 0.5 }]] : []),
  ],
});

/** ציר זמן רציף (אינדקס חודש), משמאל לימין: תווית בינואר של כל שנה (או כל כמה שנים), או כל כמה חודשים בחלון קצר. */
function timeAxis(view: Range, yearsStep: number, name = "", fontSize = 13, offset = 0) {
  const span = view[1] - view[0];
  const short = span < 30;
  const every = span < 15 ? 2 : 4;
  const ticks: number[] = [];
  for (let i = view[0]; i <= view[1]; i++) {
    if (short ? (i - view[0]) % every === 0 : i % 12 === 0 && Math.floor(i / 12) % yearsStep === offset) ticks.push(i);
  }
  return {
    ...xAxisBase(name), type: "value" as const, min: view[0] - 0.5, max: view[1] + 0.5,
    axisLabel: { color: TEXT, fontSize, hideOverlap: true, customValues: ticks,
      formatter: (v: number) => (short ? monthLabel(Math.round(v)) : `${2015 + Math.floor(v / 12)}`) },
    axisTick: { show: true, customValues: ticks }, splitLine: { show: false },
  };
}

// ---------- 1. מתי? ----------

const avgIn = (v: number[], r: Range) => v.slice(r[0], r[1] + 1).reduce((t, x) => t + x, 0) / (r[1] - r[0] + 1);

/**
 * מספר העולים בכל חודש (קו ושטח), ועליו שני קווים אופקיים: הממוצע החודשי בתקופה שנבחרה (כחול) ובתקופה שלפני (אפור),
 * עם השינוי באחוזים. כך ההשוואה בין התקופות כתובה על התרשים עצמו, ולא רק נראית מגובה העמודות.
 * events: משולשים לאירועים על הציר (בתרשים הראשי בלבד).
 */
export function trendOption(values: number[], view: Range, range: Range, ref: Range | null, eventId: string | null,
  isPhone: boolean, who: string, events = true, band = true): EChartsOption {
  const data = values.map((v, i) => [i, v]).filter(([i]) => i >= view[0] && i <= view[1]);
  const visible = events ? Q3_EVENTS.filter((e) => { const i = monthIndex(e.year, e.month); return i >= view[0] && i <= view[1]; }) : [];
  const chosen = Q3_EVENTS.find((e) => e.id === eventId && monthIndex(e.year, e.month) >= view[0] && monthIndex(e.year, e.month) <= view[1]);
  const others = visible.filter((e) => e.id !== eventId);
  const now = avgIn(values, range);
  const before = ref ? avgIn(values, ref) : null;
  const pct = before !== null ? signedPercent(now, before) : null;
  const avgLine = (r: Range, v: number, color: string, text: string, dashed: boolean) => [
    { coord: [r[0] - 0.5, v], lineStyle: { color, width: 2.5, type: dashed ? ("dashed" as const) : ("solid" as const) },
      label: { show: true, position: "insideEndTop" as const, formatter: embedRtl(text), color, fontSize: 12, fontWeight: "bold" as const,
        backgroundColor: "rgba(255,255,255,0.92)", borderColor: color, borderWidth: 1, borderRadius: 3, padding: [3, 6], distance: 6 } },
    { coord: [r[1] + 0.5, v] },
  ];
  return {
    ...baseOption(),
    animationDuration: 250, animationDurationUpdate: 250,
    legend: { show: false },
    tooltip: { ...tooltipBase(), trigger: "axis", axisPointer: { type: "line", lineStyle: { color: AXIS } },
      formatter: (p: unknown) => {
        const arr = (p as { seriesIndex: number; value: number[] }[]).filter((x) => x.seriesIndex === 0);
        if (!arr.length) return "";
        const [i, v] = arr[0].value;
        const ev = Q3_EVENTS.find((e) => monthIndex(e.year, e.month) === i);
        return rtlTooltip(`<b>${monthLabel(i)}</b><br/>${who}: ${formatNumber(v)} עולים${ev ? `<br/>אירוע: ${ev.label}` : ""}`);
      } },
    grid: { left: 64, right: isPhone ? 12 : 24, top: 40, bottom: 52, containLabel: true },
    ...(events ? { brush: { xAxisIndex: 0, brushType: "lineX", brushMode: "single", throttleType: "debounce", throttleDelay: 300,
      brushStyle: { color: "rgba(31,41,51,0.10)", borderColor: TEXT }, outOfBrush: { colorAlpha: 1 } }, toolbox: { show: false } } : {}),
    visualMap: periodVisual(range, 0),
    xAxis: timeAxis(view, isPhone ? 2 : 1, "חודש העלייה"),
    yAxis: { ...yAxisBase("עולים בחודש"), type: "value", min: 0, nameGap: 56,
      axisLabel: { color: TEXT, formatter: (v: number) => formatNumber(v) } },
    series: [
      {
        type: "line", data, showSymbol: false, lineStyle: { width: 1.5 }, areaStyle: { opacity: 0.16 },
        ...(band ? { markArea: bands(range, ref, !isPhone) } : {}),
        markLine: { symbol: "none", silent: true, animation: false, data: [
          ...(chosen ? [{ xAxis: monthIndex(chosen.year, chosen.month), lineStyle: { type: "solid" as const, color: TEXT, width: 1.5 },
            label: { formatter: embedRtl(chosen.short), position: "end" as const, color: TEXT, fontSize: 13, fontWeight: "bold" as const } }] : []),
          avgLine(range, now, ACCENT, `ממוצע ${formatNumber(Math.round(now))}${pct ? ` (${isolateLtr(pct)})` : ""}`, false),
          ...(ref && before !== null ? [avgLine(ref, before, PREV, `ממוצע ${formatNumber(Math.round(before))}`, true)] : []),
        ] as never },
        z: 2,
      },
      ...(events ? [{
        // שאר האירועים: משולשים קטנים על הציר. לחיצה בוחרת את האירוע
        type: "scatter" as const, name: "events", symbol: "triangle", symbolSize: 13, symbolOffset: [0, -6], cursor: "pointer",
        data: others.map((e) => ({ value: [monthIndex(e.year, e.month), 0], id: e.id, name: e.label })),
        itemStyle: { color: TEXT_MUTED, borderColor: "#fff", borderWidth: 1 }, emphasis: { scale: 1.4, itemStyle: { color: TEXT } },
        tooltip: { trigger: "item" as const, formatter: (p: unknown) => rtlTooltip(`<b>${(p as { name: string }).name}</b><br/>לחצו כדי לבחור`) },
        z: 5,
      }] : []),
    ],
  } as EChartsOption;
}

// ---------- מפה: איפה השתנה? ----------

export interface Piece { label: string; color: string; min: number; max?: number }

/** מספר העולים מכל ארץ בתקופה שנבחרה, בחמש מדרגות של פי 10 (סולם רציף בגוון אחד, כחול כמו התקופה שנבחרה). */
export const MAP_PIECES: Piece[] = [
  { label: "1-9", color: SEQUENTIAL[1], min: 1, max: 10 },
  { label: "10-99", color: SEQUENTIAL[3], min: 10, max: 100 },
  { label: "100-999", color: SEQUENTIAL[5], min: 100, max: 1000 },
  { label: "1,000-9,999", color: SEQUENTIAL[7], min: 1000, max: 10000 },
  { label: "10,000 ומעלה", color: SEQUENTIAL[9], min: 10000 },
];
export const pieceOf = (n: number) => MAP_PIECES.find((p) => n >= p.min && (p.max === undefined || n < p.max));

export interface MapView { zoom: number; center: number[] }
export const EUROPE: MapView = { zoom: 4.2, center: [22, 52] };

export function worldOption(values: MapValue[], selected: string[], view: MapView | null, hasPrev: boolean): EChartsOption {
  return {
    ...baseOption(),
    animation: false,
    legend: { show: false },
    tooltip: { ...tooltipBase(), trigger: "item", formatter: (p: unknown) => {
      const d = (p as { data?: MapValue }).data;
      if (!d) return rtlTooltip(hasPrev ? "אין עולים בשתי התקופות" : "אין עולים");
      if (!hasPrev) return rtlTooltip(`<b>${d.country}</b><br/>${formatNumber(d.nNow)} עולים<br/>לחצו כדי לבחור`);
      const pct = signedPercent(d.nNow, d.nPrev);
      return rtlTooltip(`<b>${d.country}</b><br/>${formatNumber(d.nNow)} עולים בתקופה שנבחרה<br/>${formatNumber(d.nPrev)} בתקופה שלפני` +
        `<br/>שינוי: ${isolateLtr(signedNumber(d.diff))}${pct ? ` (${isolateLtr(pct)})` : ""}<br/>לחצו כדי לבחור`);
    } },
    series: [{
      type: "map", map: WORLD_MAP, roam: true, scaleLimit: { min: 1, max: 14 }, selectedMode: false, showLegendSymbol: false,
      left: 0, right: 0, top: 0, bottom: 0,
      ...(view ? { zoom: view.zoom, center: view.center } : {}),
      itemStyle: { areaColor: NO_OLIM, borderColor: "#FFFFFF", borderWidth: 0.5 },
      emphasis: { label: { show: false }, itemStyle: { borderColor: TEXT, borderWidth: 1 } },
      label: { show: false },
      data: values.map((v) => ({
        ...v, value: v.nNow,
        itemStyle: { areaColor: pieceOf(v.nNow)?.color ?? NO_OLIM,
          ...(selected.includes(v.country) ? { borderColor: "#000000", borderWidth: 2 } : {}) },
      })),
    }],
  } as EChartsOption;
}
export const countryFromMap = (name: string) => fromMap(name);

// ---------- 3. מי? ----------

export interface Ages { men: number[]; women: number[]; n: number }

const WOMEN = CATEGORICAL[1]; // כתום Okabe-Ito: יותר נשים
const MEN = CATEGORICAL[0]; // כחול Okabe-Ito: יותר גברים

export const womenShare = (g: Ages, i: number) => (g.men[i] + g.women[i] > 0 ? (g.women[i] / (g.men[i] + g.women[i])) * 100 : null);
export const ageLabel = (i: number) => (AGE_BANDS[i] === 80 ? "80+" : `${AGE_BANDS[i]}-${AGE_BANDS[i] + 4}`);

/**
 * 3. מי? "מאזן" נשים וגברים בכל גיל. לכל קבוצת גיל יש מקל שיוצא מקו האמצע (חצי נשים, חצי גברים):
 * למעלה בכתום כשיש בה יותר נשים, ולמטה בכחול כשיש יותר גברים. אורך המקל = גודל הפער, וגודל העיגול בקצה =
 * כמה עולים בגיל הזה מתוך כלל העולים. כך תרשים אחד מראה גם את ההבדל בין המינים בכל גיל וגם אילו גילים גדולים.
 * הציר קבוע (30%-70%) כדי לא להגדיל פערים קטנים. טבעת אפורה = התקופה שלפני. בטלפון התרשים עומד.
 */
export function balanceOption(now: Ages, prev: Ages | null, isPhone: boolean, height: number, minCount: number): EChartsOption {
  const ages = AGE_BANDS.map((_, i) => ageLabel(i));
  const share = (g: Ages, i: number) => g.men[i] + g.women[i];
  const max = Math.max(0.1, ...ages.map((_, i) => share(now, i)), ...(prev ? ages.map((_, i) => share(prev, i)) : []));
  const maxD = isPhone ? Math.min(28, (height - 120) / ages.length) : 44;
  const size = (v: number) => Math.max(6, Math.sqrt(v / max) * maxD);
  const clamp = (v: number) => Math.min(69, Math.max(31, v));
  const pt = (i: number, w: number) => (isPhone ? [clamp(w), i] : [i, clamp(w)]);
  const count = (g: Ages, i: number) => Math.round((share(g, i) / 100) * g.n);
  const w = ages.map((_, i) => womenShare(now, i));
  const colorOf = (v: number | null) => (v === null ? TEXT_MUTED : v >= 50 ? WOMEN : MEN);
  const faded = (g: Ages, i: number) => count(g, i) < minCount;
  // המקלות: עמודה דקה מוערמת, בסיס שקוף מ-30% עד הקצה הקרוב לאמצע, ומעליו הפער מהאמצע
  const stem = (base: boolean) => ({
    type: "bar" as const, stack: "stem", barWidth: isPhone ? 3 : 4, silent: true, z: 2, tooltip: { show: false },
    data: w.map((v, i) => {
      const c = v === null ? 50 : clamp(v);
      return base ? Math.min(c, 50) - 30 : { value: Math.abs(c - 50), itemStyle: { color: colorOf(v), opacity: faded(now, i) ? 0.35 : 0.9 } };
    }),
    itemStyle: base ? { color: "transparent" } : undefined,
  });
  const points = (g: Ages, isNow: boolean) => ages.flatMap((_, i) => {
    const v = womenShare(g, i);
    if (v === null) return [];
    return [{
      value: [...pt(i, v), v, share(g, i), count(g, i)], symbolSize: size(share(g, i)),
      itemStyle: isNow ? { color: colorOf(v), opacity: faded(g, i) ? 0.35 : 1 } : undefined,
      label: isNow ? { position: (isPhone ? (v >= 50 ? "right" : "left") : (v >= 50 ? "top" : "bottom")) as "top" } : undefined,
    }];
  });
  const tip = (period: string) => (p: unknown) => {
    const v = (p as { value: number[] }).value;
    const i = isPhone ? v[1] : v[0];
    return rtlTooltip(`<b>גיל ${embedRtl(ages[i])}, ${period}</b><br/>נשים: ${isolateLtr(`${v[2].toFixed(0)}%`)}, גברים: ${isolateLtr(`${(100 - v[2]).toFixed(0)}%`)}` +
      `<br/>${formatNumber(v[4])} עולים (${isolateLtr(`${v[3].toFixed(1)}%`)} מכלל העולים)${v[4] < minCount ? "<br/>מעט עולים: האחוז לא יציב" : ""}`);
  };
  const valueAxis = {
    type: "value" as const, min: 30, max: 70, interval: 10, name: "נשים מתוך העולים בגיל", nameLocation: "middle" as const,
    nameGap: isPhone ? 30 : 48, nameTextStyle: { color: TEXT, fontSize: 14 },
    axisLabel: { color: TEXT, formatter: (v: number) => `${v}%` }, splitLine: { lineStyle: { color: GRID } },
  };
  const catAxis = {
    type: "category" as const, data: ages, name: "גיל", nameLocation: "middle" as const, nameGap: isPhone ? 50 : 32,
    nameTextStyle: { color: TEXT, fontSize: 14 }, axisTick: { show: false }, axisLine: { show: false },
    axisLabel: { color: TEXT, fontSize: isPhone ? 12 : 13 }, inverse: isPhone,
  };
  const half = isPhone ? "xAxis" : "yAxis";
  const areaLabel = (text: string, color: string, pos: string) => ({ show: true, position: pos, formatter: embedRtl(text), color, fontSize: 14, fontWeight: "bold" as const });
  // ציר הערכים של העמודות מתחיל ב-30, ולכן הבסיס השקוף מחושב מ-30
  const barAxis = isPhone ? { xAxis: { ...valueAxis }, yAxis: catAxis } : { xAxis: catAxis, yAxis: { ...valueAxis } };
  return {
    ...baseOption(),
    animationDuration: 300, animationDurationUpdate: 300,
    legend: { show: false },
    tooltip: { ...tooltipBase(), trigger: "item" },
    grid: isPhone ? { left: 56, right: 14, top: 34, bottom: 52 } : { left: 70, right: 20, top: 22, bottom: 52 },
    xAxis: [barAxis.xAxis, { ...barAxis.xAxis, show: false, ...(isPhone ? { min: 0, max: 40 } : {}) }],
    yAxis: [barAxis.yAxis, { ...barAxis.yAxis, show: false, ...(isPhone ? {} : { min: 0, max: 40 }) }],
    series: [
      { ...stem(true), xAxisIndex: 1, yAxisIndex: 1 },
      { ...stem(false), xAxisIndex: 1, yAxisIndex: 1 },
      ...(prev ? [{
        type: "scatter" as const, name: "התקופה שלפני", data: points(prev, false), z: 4,
        itemStyle: { color: "transparent", borderColor: PREV, borderWidth: 1.5, borderType: "dashed" as const }, tooltip: { formatter: tip("התקופה שלפני") },
      }] : []),
      {
        type: "scatter" as const, name: "התקופה שנבחרה", data: points(now, true), z: 3,
        itemStyle: { borderColor: "#FFFFFF", borderWidth: 1.5 }, tooltip: { formatter: tip("התקופה שנבחרה") },
        label: { show: true, distance: 4, fontSize: isPhone ? 11 : 12, fontWeight: "bold" as const, color: TEXT,
          formatter: (p: { value: number[] }) => `${p.value[2].toFixed(0)}%` },
        labelLayout: { hideOverlap: true },
        markLine: { symbol: "none", silent: true, animation: false, data: [{ [half]: 50, lineStyle: { color: TEXT, width: 1.5, type: "solid" as const },
          label: { show: !isPhone, position: "insideEndTop", formatter: "חצי-חצי", color: TEXT, fontSize: 12 } }] },
        markArea: { silent: true, data: [
          [{ [half]: 50, itemStyle: { color: "rgba(230,159,0,0.08)" }, label: areaLabel("יותר נשים", "#8A5F00", isPhone ? "insideTopRight" : "insideTopLeft") }, { [half]: 70 }],
          [{ [half]: 30, itemStyle: { color: "rgba(0,114,178,0.06)" }, label: areaLabel("יותר גברים", MEN, isPhone ? "insideTopLeft" : "insideBottomLeft") }, { [half]: 50 }],
        ] },
      },
    ],
  } as EChartsOption;
}

// ---------- 4. מה הם עושים? ----------

const JOB_MISSING = new Set(["אחר"]); // "לא צוין" לא נכנס לתרשים בכלל

/**
 * מקצוע במפת ריבועים (treemap): כל ריבוע הוא קבוצת מקצוע, והשטח שלו = אחוז העולים בקבוצה. כחול כהה יותר = קבוצה
 * גדולה יותר; "לא צוין" ו"אחר" באפור. בכל ריבוע כתוב האחוז, ואם יש תקופה קודמת גם השינוי בנקודות אחוז.
 */
export function jobsOption(now: { groups: string[]; counts: number[]; n: number }, prev: { counts: number[]; n: number } | null, isPhone: boolean): EChartsOption {
  // האחוזים מתוך העולים שהמקצוע שלהם ידוע
  const skip = now.groups.indexOf("לא צוין");
  const known = (g: { counts: number[]; n: number }) => g.n - (skip >= 0 ? g.counts[skip] : 0);
  const pct = (c: number, n: number) => (n ? (c / n) * 100 : 0);
  const items = now.groups.map((g, i) => ({ g, i, p: pct(now.counts[i], known(now)), q: prev ? pct(prev.counts[i], known(prev)) : null }))
    .filter((x) => x.i !== skip && now.counts[x.i] > 0).sort((a, b) => b.p - a.p);
  const ranked = items.filter((x) => !JOB_MISSING.has(x.g));
  const shade = (k: number) => SEQUENTIAL[Math.max(3, 9 - Math.round((k / Math.max(1, ranked.length - 1)) * 6))];
  const pp = (d: number) => `${d >= 0 ? "+" : "−"}${Math.abs(d).toFixed(1)}`;
  return {
    ...baseOption(),
    legend: { show: false },
    tooltip: { ...tooltipBase(), trigger: "item", formatter: (p: unknown) => {
      const d = (p as { data: { name: string; value: number; p: number; q: number | null } }).data;
      return rtlTooltip(`<b>${d.name}</b><br/>${formatNumber(d.value)} עולים, ${isolateLtr(`${d.p.toFixed(1)}%`)} מהעולים שהמקצוע שלהם ידוע` +
        (d.q !== null ? `<br/>בתקופה שלפני: ${isolateLtr(`${d.q.toFixed(1)}%`)}<br/>שינוי: ${isolateLtr(pp(d.p - d.q))} נקודות אחוז` : ""));
    } },
    series: [{
      type: "treemap", roam: false, nodeClick: false, breadcrumb: { show: false }, left: 0, right: 0, top: 0, bottom: 0,
      itemStyle: { borderColor: "#FFFFFF", borderWidth: 2, gapWidth: 2 },
      label: { show: true, overflow: isPhone ? "break" : "truncate", fontSize: isPhone ? 11 : 13, lineHeight: isPhone ? 14 : 17 },
      upperLabel: { show: false },
      data: items.map((x) => {
        const k = ranked.indexOf(x);
        const color = k === -1 ? NO_OLIM : shade(k);
        const dark = k !== -1 && SEQUENTIAL.indexOf(color) >= 6;
        return {
          name: x.g, value: now.counts[x.i], p: x.p, q: x.q,
          itemStyle: { color },
          label: { color: dark ? "#FFFFFF" : TEXT,
            formatter: embedRtl(`${x.g}\n${x.p.toFixed(0)}%${x.q !== null && Math.abs(x.p - x.q) >= 0.5 ? `  (${pp(x.p - x.q)})` : ""}`) },
        };
      }),
    }],
  } as EChartsOption;
}
