// תרשימי שאלה 3 (ECharts). כלל הצבע בכל התרשימים: כחול אחד = התקופה שנבחרה, אפור = התקופה שלפני וכל ההקשר.
// החריג היחיד הוא המפה, שבה הצבע הוא עלייה או ירידה (סולם מתפצל), כמוסבר במקרא שלה.
import type { EChartsOption } from "echarts";
import { embedRtl, formatNumber, formatPercent, isolateLtr, rtlTooltip } from "../../lib/format";
import { AXIS, CATEGORICAL, DIVERGING, GRID, OTHER_LABEL, TEXT, TEXT_MUTED, baseOption, xAxisBase, yAxisBase } from "../../lib/theme";
import { AGE_BANDS, AROUND, type AroundLine, type Change, type MapValue, type Panel } from "./data";
import { WORLD_MAP, fromMap } from "./geo";
import { Q3_EVENTS, monthIndex, monthLabel, type Range } from "./periods";

// ---------- צבעים ----------

export const ACCENT = CATEGORICAL[0]; // כחול Okabe-Ito: התקופה שנבחרה. ניגודיות 5:1 על לבן
export const PREV = "#3E4C59"; // אפור כהה: קו המתאר של התקופה שלפני
export const CONTEXT = "#9AA5B1"; // אפור: קווי הקשר (שאר הזמן, שאר האירועים)
const ACCENT_BAND = "rgba(0,114,178,0.13)";
const PREV_BAND = "rgba(62,76,89,0.10)";
export const NO_OLIM = "#D3D8DE"; // מפה: אין עולים בשתי התקופות
const DIM = 0.3;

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

export function trendOption(values: number[], view: Range, range: Range, ref: Range | null, eventId: string | null,
  isPhone: boolean, who: string): EChartsOption {
  const data = values.map((v, i) => [i, v]).filter(([i]) => i >= view[0] && i <= view[1]);
  const visible = Q3_EVENTS.filter((e) => { const i = monthIndex(e.year, e.month); return i >= view[0] && i <= view[1]; });
  const chosen = visible.find((e) => e.id === eventId);
  const others = visible.filter((e) => e.id !== eventId);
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
    brush: { xAxisIndex: 0, brushType: "lineX", brushMode: "single", throttleType: "debounce", throttleDelay: 300,
      brushStyle: { color: "rgba(31,41,51,0.10)", borderColor: TEXT }, outOfBrush: { colorAlpha: 1 } },
    toolbox: { show: false },
    visualMap: periodVisual(range, 0),
    xAxis: timeAxis(view, isPhone ? 2 : 1, "חודש העלייה"),
    yAxis: { ...yAxisBase("עולים בחודש"), type: "value", min: 0, nameGap: 56,
      axisLabel: { color: TEXT, formatter: (v: number) => formatNumber(v) } },
    series: [
      {
        type: "line", data, showSymbol: false, lineStyle: { width: 2 }, areaStyle: { opacity: 0.22 },
        markArea: bands(range, ref, !isPhone),
        // רק האירוע שנבחר מקבל קו מלא ושם
        markLine: chosen ? { symbol: "none", silent: true, animation: false,
          lineStyle: { type: "solid", color: TEXT, width: 1.5 },
          label: { formatter: embedRtl(chosen.short), position: "end", color: TEXT, fontSize: 13, fontWeight: "bold" },
          data: [{ xAxis: monthIndex(chosen.year, chosen.month) }] } : undefined,
        z: 2,
      },
      {
        // שאר האירועים: סימנים קטנים על הציר. לחיצה בוחרת את האירוע
        type: "scatter", name: "events", symbol: "triangle", symbolSize: 12, symbolOffset: [0, -6], cursor: "pointer",
        data: others.map((e) => ({ value: [monthIndex(e.year, e.month), 0], id: e.id, name: e.label })),
        itemStyle: { color: TEXT_MUTED, borderColor: "#fff", borderWidth: 1 },
        emphasis: { scale: 1.4, itemStyle: { color: TEXT } },
        tooltip: { trigger: "item", formatter: (p: unknown) => rtlTooltip(`<b>${(p as { name: string }).name}</b><br/>לחצו כדי לבחור`) },
        z: 5,
      },
    ],
  } as EChartsOption;
}

// ---------- 2. מאיפה? ----------

/** מעגל כלפי מעלה למספר עגול (1, 2, 2.5, 5 כפול חזקה של 10), כדי שהתווית העליונה בציר תהיה עגולה. */
const niceCeil = (x: number) => {
  const p = 10 ** Math.floor(Math.log10(x));
  return ([1, 2, 2.5, 5, 10].find((m) => m * p >= x) ?? 10) * p;
};

export function panelsOption(panels: Panel[], view: Range, range: Range, ref: Range | null, shared: boolean,
  selected: string | null, cols: number, height: number): EChartsOption {
  const rows = Math.ceil(panels.length / cols);
  const max = niceCeil(Math.max(1, ...panels.map((p) => Math.max(...p.values.slice(view[0], view[1] + 1)))));
  const cellW = 100 / cols;
  const cellH = height / rows; // בפיקסלים
  // סדר קריאה מימין לשמאל: הלוח הראשון בפינה הימנית העליונה
  const pos = (k: number) => ({ col: cols - 1 - (k % cols), row: Math.floor(k / cols) });
  const dim = (p: Panel) => selected !== null && p.name !== selected;
  const change = (p: Panel) => (ref ? signedPercent(p.now, p.prev) : null);

  return {
    ...baseOption(),
    animationDuration: 250, animationDurationUpdate: 250,
    legend: { show: false },
    tooltip: { ...tooltipBase(), trigger: "axis", axisPointer: { type: "line", lineStyle: { color: AXIS } },
      formatter: (p: unknown) => {
        const arr = p as { seriesIndex: number; value: number[] }[];
        if (!arr.length) return "";
        const panel = panels[arr[0].seriesIndex];
        const [i, v] = arr[0].value;
        return rtlTooltip(`<b>${panel.name}</b><br/>${monthLabel(i)}: ${formatNumber(v)} עולים`);
      } },
    title: panels.map((p, k) => {
      const { col, row } = pos(k);
      const c = change(p);
      return {
        text: p.name, subtext: c ?? "", triggerEvent: p.name !== OTHER_LABEL,
        right: `${(cols - 1 - col) * cellW + 1}%`, top: row * cellH + 4, textAlign: "right" as const, itemGap: 2,
        textStyle: { fontSize: 14, fontWeight: p.name === selected ? 800 : 600, color: dim(p) ? AXIS : TEXT },
        subtextStyle: { fontSize: 12, color: dim(p) ? AXIS : TEXT_MUTED },
      };
    }),
    visualMap: periodVisual(range, panels.map((_, k) => k)),
    grid: panels.map((_, k) => {
      const { col, row } = pos(k);
      return { left: `${col * cellW + 3.5}%`, width: `${cellW - 5}%`, top: row * cellH + 52, height: cellH - 52 - 30, containLabel: false };
    }),
    // בטלפון התוויות לא בקצוות, כדי שלא ייגעו בתוויות של הלוח הסמוך
    xAxis: panels.map((_, k) => ({ ...timeAxis(view, cols > 2 ? 3 : 4, "", 12, cols > 2 ? 0 : 1), gridIndex: k })),
    yAxis: panels.map((p, k) => ({
      type: "value" as const, gridIndex: k, min: 0, max: shared ? max : undefined, splitNumber: 2,
      axisLabel: { color: TEXT_MUTED, fontSize: 11, formatter: (v: number) => formatNumber(v) },
      splitLine: { lineStyle: { color: GRID } }, axisLine: { show: false },
      ...(dim(p) ? { axisLabel: { color: AXIS, fontSize: 11, formatter: (v: number) => formatNumber(v) } } : {}),
    })),
    series: panels.map((p, k) => ({
      type: "line" as const, xAxisIndex: k, yAxisIndex: k, name: p.name, showSymbol: false, triggerLineEvent: true,
      cursor: p.name === OTHER_LABEL ? "default" : "pointer",
      data: p.values.map((v, i) => [i, v]).filter(([i]) => i >= view[0] && i <= view[1]),
      lineStyle: { width: p.name === selected ? 2.5 : 1.5, opacity: dim(p) ? DIM : 1 },
      areaStyle: { opacity: dim(p) ? 0.08 : 0.22 },
      markArea: bands(range, ref, false),
    })),
  } as EChartsOption;
}

// ---------- מפה: איפה השתנה? ----------

export interface Piece { label: string; color: string; min?: number; max?: number }

/** מעגל למספר "יפה" (1, 2 או 5 כפול חזקה של 10). */
const nice = (x: number) => {
  const p = 10 ** Math.floor(Math.log10(Math.max(x, 1)));
  const m = x / p;
  return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p;
};

/** חמש מדרגות סביב אפס (ירידה חזקה, ירידה, כמעט ללא שינוי, עלייה, עלייה חזקה), לפי השינוי הגדול ביותר. */
export function mapPieces(values: MapValue[]): Piece[] {
  const m = Math.max(1, ...values.map((v) => Math.abs(v.diff)));
  const t = Math.max(5, nice(m / 200));
  const T = Math.max(2 * t, nice(m / 10));
  const f = formatNumber;
  return [
    { label: `ירידה של ${f(T)} ומעלה`, color: DIVERGING[0], max: -T },
    { label: `ירידה של ${f(t)} עד ${f(T)}`, color: DIVERGING[2], min: -T, max: -t },
    { label: `שינוי קטן (עד ${f(t)})`, color: DIVERGING[3], min: -t, max: t },
    { label: `עלייה של ${f(t)} עד ${f(T)}`, color: DIVERGING[4], min: t, max: T },
    { label: `עלייה של ${f(T)} ומעלה`, color: DIVERGING[6], min: T },
  ];
}
export const pieceOf = (pieces: Piece[], d: number) =>
  pieces.find((p) => (p.min === undefined || d > p.min || (p.min < 0 && d === p.min)) && (p.max === undefined || d < p.max || (p.max < 0 && d <= p.max)))
  ?? pieces[2];

export interface MapView { zoom: number; center: number[] }
export const EUROPE: MapView = { zoom: 4.2, center: [22, 52] };

export function worldOption(values: MapValue[], pieces: Piece[], selected: string | null, view: MapView | null): EChartsOption {
  return {
    ...baseOption(),
    animation: false,
    legend: { show: false },
    tooltip: { ...tooltipBase(), trigger: "item", formatter: (p: unknown) => {
      const d = (p as { data?: MapValue }).data;
      if (!d) return rtlTooltip("אין עולים בשתי התקופות");
      return rtlTooltip(`<b>${d.country}</b><br/>התקופה שנבחרה: ${formatNumber(d.nNow)} עולים<br/>התקופה שלפני: ${formatNumber(d.nPrev)} עולים<br/>` +
        `<b>שינוי: ${isolateLtr(signedNumber(d.diff))}</b>`);
    } },
    series: [{
      type: "map", map: WORLD_MAP, roam: true, scaleLimit: { min: 1, max: 14 }, selectedMode: false, showLegendSymbol: false,
      left: 0, right: 0, top: 0, bottom: 0,
      ...(view ? { zoom: view.zoom, center: view.center } : {}),
      itemStyle: { areaColor: NO_OLIM, borderColor: "#FFFFFF", borderWidth: 0.5 },
      emphasis: { label: { show: false }, itemStyle: { borderColor: TEXT, borderWidth: 1 } },
      label: { show: false },
      data: values.map((v) => ({
        ...v, value: v.diff,
        itemStyle: { areaColor: pieceOf(pieces, v.diff).color,
          ...(v.country === selected ? { borderColor: "#000000", borderWidth: 2 } : {}) },
      })),
    }],
  } as EChartsOption;
}
export const countryFromMap = (name: string) => fromMap(name);

// ---------- 3. מה השתנה? ----------

export type Measure = "n" | "share";

export function dumbbellOption(items: Change[], measure: Measure, selected: string | null, isPhone: boolean): EChartsOption {
  const val = (c: Change, now: boolean) => (measure === "n" ? (now ? c.nNow : c.nPrev) : (now ? c.now : c.prev) * 100);
  const diff = (c: Change) => val(c, true) - val(c, false);
  // ממוינים לפי השינוי: הגדילה הגדולה למעלה, הירידה הגדולה למטה. "אחר" תמיד אחרון
  const sorted = [...items.filter((c) => c.name !== OTHER_LABEL).sort((a, b) => diff(b) - diff(a)),
    ...items.filter((c) => c.name === OTHER_LABEL)];
  const dim = (c: Change) => selected !== null && c.name !== selected;
  const fmtDiff = (c: Change) => (measure === "n" ? signedNumber(diff(c)) : `${diff(c) >= 0 ? "+" : "−"}${Math.abs(diff(c)).toFixed(1)}`);
  const max = Math.max(...sorted.map((c) => Math.max(val(c, true), val(c, false))));
  const tooltip = (p: unknown) => {
    const c = sorted[(p as { dataIndex: number }).dataIndex];
    return rtlTooltip(`<b>${c.name}</b><br/>התקופה שנבחרה: ${formatNumber(c.nNow)} עולים (${formatPercent(c.now)})<br/>` +
      `התקופה שלפני: ${formatNumber(c.nPrev)} עולים (${formatPercent(c.prev)})`);
  };
  const point = (now: boolean) => sorted.map((c, i) => {
    const right = val(c, now) >= val(c, !now) && (now || val(c, true) !== val(c, false));
    return {
      name: c.name, value: [val(c, now), i],
      itemStyle: now ? { color: ACCENT, borderColor: "#fff", borderWidth: 1, opacity: dim(c) ? DIM : 1 }
        : { color: "#FFFFFF", borderColor: PREV, borderWidth: 2, opacity: dim(c) ? DIM : 1 },
      // השינוי כתוב מימין לעיגול הימני בשורה
      label: { show: right, position: "right" as const, distance: 8, fontSize: 13, fontWeight: "bold" as const,
        color: diff(c) >= 0 ? TEXT : TEXT_MUTED, opacity: dim(c) ? DIM : 1, formatter: fmtDiff(c) },
    };
  });
  return {
    ...baseOption(),
    animationDuration: 250, animationDurationUpdate: 250,
    legend: { bottom: 0, right: 10, data: ["התקופה שנבחרה", "התקופה שלפני"], textStyle: { color: TEXT } },
    tooltip: { ...tooltipBase(), trigger: "item", formatter: tooltip },
    grid: { left: 16, right: isPhone ? 64 : 84, top: 12, bottom: 76, containLabel: true },
    xAxis: { ...xAxisBase(measure === "n" ? "מספר עולים בתקופה" : "אחוז מכלל העולים בתקופה"), type: "value", min: 0, max: measure === "share" ? Math.ceil(max / 10) * 10 : undefined,
      axisLabel: { color: TEXT, fontSize: 13, formatter: (v: number) => (measure === "n" ? formatNumber(v) : `${v}%`), hideOverlap: true },
      splitLine: { show: true, lineStyle: { color: GRID } } },
    yAxis: { ...yAxisBase(""), name: undefined, type: "category", data: sorted.map((c) => c.name), inverse: true, splitLine: { show: false },
      axisTick: { show: false },
      axisLabel: { fontSize: 14, color: ((v: string) => (selected !== null && v !== selected ? AXIS : TEXT)) as never,
        fontWeight: ((v: string) => (v === selected ? "bold" : "normal")) as never } },
    series: [
      {
        type: "custom", name: "line", silent: true, z: 1,
        renderItem: ((_: unknown, api: { value: (i: number) => number; coord: (v: number[]) => number[] }) => {
          const i = api.value(2);
          const a = api.coord([api.value(0), i]);
          const b = api.coord([api.value(1), i]);
          return { type: "line", shape: { x1: a[0], y1: a[1], x2: b[0], y2: b[1] },
            style: { stroke: CONTEXT, lineWidth: 3, opacity: dim(sorted[i]) ? DIM : 1 } };
        }) as never,
        data: sorted.map((c, i) => [val(c, false), val(c, true), i]),
        encode: { x: [0, 1], y: 2 },
      },
      { type: "scatter", name: "התקופה שלפני", symbolSize: 12, z: 2, data: point(false),
        itemStyle: { color: "#FFFFFF", borderColor: PREV, borderWidth: 2 } },
      { type: "scatter", name: "התקופה שנבחרה", symbolSize: 14, z: 3, data: point(true), itemStyle: { color: ACCENT } },
    ],
  } as EChartsOption;
}

// ---------- 4. סביב האירוע ----------


export function aroundOption(lines: AroundLine[], eventId: string | null, isPhone: boolean, who: string): EChartsOption {
  const order = [...lines.filter((l) => l.id !== eventId), ...lines.filter((l) => l.id === eventId)]; // הנבחר מצויר אחרון, מעל
  const xs = Array.from({ length: 2 * AROUND + 1 }, (_, k) => k - AROUND);
  const signed = (k: number) => (k === 0 ? "0" : `${k > 0 ? "+" : "−"}${Math.abs(k)}`);
  return {
    ...baseOption(),
    animationDuration: 250, animationDurationUpdate: 250,
    legend: { show: false },
    tooltip: { ...tooltipBase(), trigger: "axis", axisPointer: { type: "line", lineStyle: { color: AXIS } },
      formatter: (p: unknown) => {
        const arr = p as { seriesIndex: number; value: [number, number | null] }[];
        if (!arr.length) return "";
        const k = arr[0].value[0];
        const rowsHtml = arr.filter((x) => x.value[1] !== null)
          .sort((a, b) => (b.value[1] ?? 0) - (a.value[1] ?? 0))
          .map((x) => {
            const l = order[x.seriesIndex];
            const strong = l.id === eventId;
            return `${strong ? "<b>" : ""}${l.short}: ${formatNumber(x.value[1] ?? 0)}${strong ? "</b>" : ""}`;
          }).join("<br/>");
        return rtlTooltip(`<b>${k === 0 ? "חודש האירוע" : `${isolateLtr(signed(k))} חודשים מהאירוע`}</b> (${who})<br/>${rowsHtml}`);
      } },
    grid: { left: 64, right: isPhone ? 100 : 118, top: 32, bottom: 52, containLabel: true },
    xAxis: { ...xAxisBase("חודשים מהאירוע"), type: "value", min: -AROUND, max: AROUND, interval: isPhone ? 6 : 3,
      axisLabel: { color: TEXT, fontSize: 13, formatter: (v: number) => signed(v) } },
    yAxis: { ...yAxisBase("עולים בחודש"), type: "value", min: 0, nameGap: 56,
      axisLabel: { color: TEXT, formatter: (v: number) => formatNumber(v) } },
    series: order.map((l, k) => {
      const on = l.id === eventId;
      return {
        // רק חודשים שיש להם ערך (החודשים המכוסים רציפים), כדי שתווית הקו תעמוד בסופו
        type: "line" as const, name: l.short, data: xs.map((x, j) => [x, l.values[j]]).filter(([, v]) => v !== null),
        showSymbol: false, connectNulls: false,
        triggerLineEvent: true, cursor: "pointer",
        lineStyle: { width: on ? 3 : 1.5, color: on ? ACCENT : CONTEXT },
        itemStyle: { color: on ? ACCENT : CONTEXT },
        emphasis: { focus: "none" as const, lineStyle: { width: on ? 3 : 2.5 } },
        endLabel: { show: true, formatter: embedRtl(l.short), color: on ? ACCENT : TEXT_MUTED, fontSize: isPhone ? (on ? 12 : 11) : (on ? 14 : 12),
          fontWeight: on ? ("bold" as const) : ("normal" as const), distance: 6 },
        labelLayout: { moveOverlap: "shiftY" as const },
        z: on ? 10 : 2,
        ...(k === 0 ? { markLine: { symbol: "none", silent: true, animation: false,
          lineStyle: { type: "solid" as const, color: TEXT, width: 1 },
          label: { formatter: "חודש האירוע", position: "end" as const, color: TEXT, fontSize: 13 },
          data: [{ xAxis: 0 }] } } : {}),
      };
    }),
  } as EChartsOption;
}

// ---------- 5. מי? ----------

export function pyramidOption(now: { men: number[]; women: number[] }, prev: { men: number[]; women: number[] } | null): EChartsOption {
  const label = (a: number) => (a === 80 ? embedRtl("80 ומעלה") : `${a}-${a + 4}`);
  const all = [...now.men, ...now.women, ...(prev ? [...prev.men, ...prev.women] : [])];
  const max = Math.max(1, Math.ceil(Math.max(...all)));
  const bar = { type: "bar" as const, barWidth: "72%", barGap: "-100%" };
  const nowStyle = { color: ACCENT };
  const prevStyle = { color: "rgba(0,0,0,0)", borderColor: PREV, borderWidth: 1.5 };
  return {
    ...baseOption(),
    animationDuration: 250, animationDurationUpdate: 250,
    legend: { bottom: 0, right: 10, data: ["התקופה שנבחרה", ...(prev ? ["התקופה שלפני"] : [])], textStyle: { color: TEXT } },
    tooltip: { ...tooltipBase(), trigger: "axis", axisPointer: { type: "shadow" }, formatter: (p: unknown) => {
      const i = (p as { dataIndex: number }[])[0].dataIndex;
      const f = (v: number) => `${v.toFixed(1)}%`;
      return rtlTooltip(`<b>גיל ${label(AGE_BANDS[i])}</b><br/>גברים: ${f(now.men[i])}${prev ? ` (לפני: ${f(prev.men[i])})` : ""}<br/>` +
        `נשים: ${f(now.women[i])}${prev ? ` (לפני: ${f(prev.women[i])})` : ""}`);
    } },
    grid: { left: 24, right: 24, top: 36, bottom: 76, containLabel: true },
    xAxis: { ...xAxisBase("אחוז מכלל העולים בתקופה"), type: "value", min: -max, max,
      axisLabel: { color: TEXT, fontSize: 13, formatter: (v: number) => `${Math.abs(v)}%` },
      splitLine: { show: true, lineStyle: { color: GRID } } },
    yAxis: { ...yAxisBase("גיל"), type: "category", data: AGE_BANDS.map(label), axisTick: { show: false }, nameGap: 50 },
    graphic: [
      { type: "text", left: "28%", top: 6, style: { text: "גברים", fontSize: 14, fontWeight: "bold", fill: TEXT } },
      { type: "text", right: "20%", top: 6, style: { text: "נשים", fontSize: 14, fontWeight: "bold", fill: TEXT } },
    ],
    series: [
      { ...bar, name: "התקופה שנבחרה", data: now.men.map((v) => -v), itemStyle: nowStyle, z: 1 },
      { ...bar, name: "התקופה שנבחרה", data: now.women, itemStyle: nowStyle, z: 1 },
      ...(prev ? [
        { ...bar, name: "התקופה שלפני", data: prev.men.map((v) => -v), itemStyle: prevStyle, z: 2 },
        { ...bar, name: "התקופה שלפני", data: prev.women, itemStyle: prevStyle, z: 2 },
      ] : []),
    ],
  } as EChartsOption;
}
