// תרשימי שאלה 3 (ECharts). כלל הצבע בכל התרשימים: כחול = התקופה שנבחרה, אפור = התקופה שלפני וכל ההקשר.
// במפה: גוונים של אותו כחול לפי מספר העולים בתקופה שנבחרה (כהה = יותר עולים).
import type { EChartsOption } from "echarts";
import { embedRtl, formatNumber, isolateLtr, rtlTooltip } from "../../lib/format";
import { AXIS, CATEGORICAL, FONT, GRID, SEQUENTIAL, TEXT, TEXT_MUTED, baseOption, xAxisBase, yAxisBase } from "../../lib/theme";
import { type AgeHist, type AgeWidth, type JobShares, type MapValue } from "./data";
import { MAP_CENTERS, WORLD_MAP, fromMap } from "./geo";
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

export interface MapView { zoom: number; center?: number[] }
export const EUROPE: MapView = { zoom: 4.2, center: [22, 52] };

/** שמות ארצות מוצגים על המפה רק מ-250 עולים בתקופה (אחרת אלפי שמות קטנים היו מכסים את המפה). */
export const MAP_LABEL_MIN = 250;
const labelFont = (isPhone: boolean) => ({ size: isPhone ? 10 : 12, line: isPhone ? 13 : 15 });

/** החלק מהמפה ש-chooseLabels צריך: המרה מקו אורך ורוחב לפיקסלים, וגודל התרשים. */
export interface MapChart { convertToPixel: (finder: object, value: number[]) => number[] | undefined; getWidth: () => number; getHeight: () => number }

let measureCtx: CanvasRenderingContext2D | null = null;
/**
 * אילו שמות להציג: עוברים על הארצות מהכי הרבה עולים להכי מעט, ומציגים שם רק אם אינו נחתך בשם שכבר הוצג.
 * כך כשיש חפיפה נשאר השם של הארץ עם יותר עולים. מחושב מחדש אחרי כל זום, הזזה או שינוי תקופה.
 */
export function chooseLabels(values: MapValue[], chart: MapChart, isPhone: boolean): Set<string> {
  measureCtx ??= document.createElement("canvas").getContext("2d");
  const { size, line } = labelFont(isPhone);
  if (measureCtx) measureCtx.font = `600 ${size}px ${FONT}`;
  const w = chart.getWidth(), h = chart.getHeight();
  const placed: number[][] = [];
  const out = new Set<string>();
  for (const v of [...values].filter((x) => x.nNow >= MAP_LABEL_MIN).sort((a, b) => b.nNow - a.nNow)) {
    const c = MAP_CENTERS.get(v.name);
    const p = c && chart.convertToPixel({ seriesIndex: 0 }, c);
    if (!p) continue;
    const tw = (measureCtx ? measureCtx.measureText(v.country).width : v.country.length * size * 0.6) + 5; // + ההילה הלבנה
    const r = [p[0] - tw / 2, p[1] - line / 2, p[0] + tw / 2, p[1] + line / 2];
    if (r[0] < 0 || r[2] > w || r[1] < 0 || r[3] > h) continue; // שם שנחתך בקצה המפה
    if (placed.some((q) => r[0] < q[2] && r[2] > q[0] && r[1] < q[3] && r[3] > q[1])) continue;
    placed.push(r);
    out.add(v.country);
  }
  return out;
}

export function worldOption(values: MapValue[], selected: string[], view: MapView | null, hasPrev: boolean, isPhone: boolean, labeled: Set<string> | null): EChartsOption {
  const { size, line } = labelFont(isPhone);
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
      type: "map", map: WORLD_MAP, roam: "move", scaleLimit: { min: 1, max: 14 }, selectedMode: false, showLegendSymbol: false,
      left: 0, right: 0, top: 0, bottom: 0,
      ...(view ? { zoom: view.zoom, ...(view.center ? { center: view.center } : {}) } : {}),
      itemStyle: { areaColor: NO_OLIM, borderColor: "#FFFFFF", borderWidth: 0.5 },
      emphasis: { label: { show: false }, itemStyle: { borderColor: TEXT, borderWidth: 1 } },
      // השם בעברית, בכתב כהה עם הילה לבנה כדי שייקרא גם על הכחול הכהה. אילו שמות מוצגים: chooseLabels.
      // עד שהיא רצה בפעם הראשונה, ECharts מסתיר שמות חופפים בעצמו (hideOverlap).
      label: { show: false, formatter: (p: unknown) => (p as { data?: MapValue }).data?.country ?? "",
        color: TEXT, fontFamily: FONT, fontSize: size, fontWeight: 600, textBorderColor: "#FFFFFF", textBorderWidth: 2.5,
        lineHeight: line },
      labelLayout: labeled ? {} : { hideOverlap: true },
      data: values.map((v) => ({
        ...v, value: v.nNow, label: { show: labeled ? labeled.has(v.country) : v.nNow >= MAP_LABEL_MIN },
        itemStyle: { areaColor: pieceOf(v.nNow)?.color ?? NO_OLIM,
          ...(selected.includes(v.country) ? { borderColor: "#000000", borderWidth: 2 } : {}) },
      })),
    }],
  } as EChartsOption;
}
export const countryFromMap = (name: string) => fromMap(name);

// ---------- 3. מי? ----------

// ---------- 3. גיל ----------

export const WOMEN = "#D6336C"; // ורוד-אדום: נשים (בכל מקום בעמוד שבו מוצג מין)
export const MEN = "#0072B2"; // כחול: גברים
export const EVERYONE = "#6B7785"; // אפור: כולם
const PREV_MARK = "#8A96A3"; // אפור: סימן התקופה הקודמת על העמודות
export type SexMode = "both" | "women" | "men" | "all";

/** האחוזים שהתרשים מציג. נשים מול גברים: מתוך אותו מין. קבוצה אחת: מתוך הקבוצה. */
export function agePercents(h: AgeHist, mode: SexMode): { key: "women" | "men" | "all"; values: number[]; counts: number[]; n: number }[] {
  const pct = (a: number[], n: number) => a.map((v) => (n ? (v / n) * 100 : 0));
  const women = { key: "women" as const, values: pct(h.women, h.nW), counts: h.women, n: h.nW };
  const men = { key: "men" as const, values: pct(h.men, h.nM), counts: h.men, n: h.nM };
  const allC = h.women.map((v, i) => v + h.men[i]);
  if (mode === "both") return [women, men];
  if (mode === "women") return [women];
  if (mode === "men") return [men];
  return [{ key: "all", values: pct(allC, h.nW + h.nM), counts: allC, n: h.nW + h.nM }];
}

export const SEX_COLOR = { women: WOMEN, men: MEN, all: EVERYONE } as const;
export const SEX_NAME = { women: "נשים", men: "גברים", all: "כולם" } as const;

const CAT_GAP = 0.25; // barCategoryGap
const BAR_GAP = 0.1; // barGap, כחלק מרוחב עמודה

/**
 * 3. גיל העולים בעת העלייה: היסטוגרמה. בנשים מול גברים העמודות זו לצד זו. על כל עמודה קו אפור דק בגובה הערך של
 * התקופה הקודמת. קבוצת הגיל הפעילה (ריחוף, לחיצה או מקלדת) מודגשת והשאר מעומעמות.
 */
export function ageHistOption(h: AgeHist, prev: AgeHist | null, mode: SexMode, width: AgeWidth, active: number | null, isPhone: boolean): EChartsOption {
  const now = agePercents(h, mode);
  const before = prev ? agePercents(prev, mode) : null;
  const k = now.length;
  const top = Math.max(1, ...now.flatMap((s) => s.values), ...(before ? before.flatMap((s) => s.values) : []));
  // מיקום העמודה ה-j בתוך הקטגוריה, כדי לצייר עליה את הסימן של התקופה הקודמת
  const offset = (band: number, j: number) => {
    const usable = band * (1 - CAT_GAP);
    const bw = usable / (k + BAR_GAP * (k - 1));
    return { center: -usable / 2 + bw / 2 + j * bw * (1 + BAR_GAP), bw };
  };
  return {
    ...baseOption(),
    animationDuration: 200, animationDurationUpdate: 200,
    legend: { show: false },
    // בלי תיבת ריחוף: הפרטים מוצגים בתיבה הקבועה מעל התרשים. הציר רק מדווח על קבוצת הגיל שמתחת לעכבר
    tooltip: { trigger: "axis", showContent: false, axisPointer: { type: "shadow", shadowStyle: { color: "rgba(31,41,51,0.05)" } } },
    grid: { left: isPhone ? 52 : 64, right: isPhone ? 10 : 20, top: width === 10 ? (isPhone ? 44 : 30) : 16, bottom: 56, containLabel: true },
    xAxis: { ...xAxisBase("גיל בעת העלייה (שנים)"), type: "category", data: h.labels, nameGap: 34,
      axisTick: { alignWithLabel: true }, axisLabel: { color: TEXT, fontSize: isPhone ? 11 : 13, hideOverlap: true } },
    yAxis: { ...yAxisBase(mode === "both" ? "אחוז מאותו מין (%)" : "אחוז מהעולים (%)"), type: "value", min: 0, nameGap: isPhone ? 40 : 50,
      max: Math.ceil((top * 1.15) / 5) * 5, axisLabel: { color: TEXT, formatter: (v: number) => `${v}%` } },
    series: [
      ...now.map((s) => ({
        type: "bar" as const, name: SEX_NAME[s.key], barCategoryGap: `${CAT_GAP * 100}%`, barGap: `${BAR_GAP * 100}%`, z: 2,
        data: s.values.map((v, i) => ({ value: v, itemStyle: { color: SEX_COLOR[s.key], opacity: active === null || active === i ? 1 : 0.25 } })),
        // הערך מעל העמודה (ברוחב 10 שנים) מצויר בסדרה הנפרדת למטה, מעל העמודה וגם מעל הקו של התקופה הקודמת
        label: { show: false },
        emphasis: { disabled: true },
      })),
      ...(before || width === 10 ? [{
        // התקופה הקודמת: קו כהה דק לרוחב כל עמודה, בגובה הערך שלה אז. וברוחב 10 שנים: הערך כתוב מעל שניהם
        type: "custom" as const, name: "prev", silent: true, z: 5, animation: false,
        data: h.labels.map((_, i) => [i, ...now.map((s) => s.values[i]), ...(before ? before.map((s) => s.values[i]) : now.map(() => 0))]),
        renderItem: (_: unknown, api: { value: (d: number) => number; coord: (v: number[]) => number[]; size: (v: number[]) => number[] }) => {
          const i = api.value(0);
          const band = api.size([1, 0])[0];
          const dim = active === null || active === i ? 1 : 0.3;
          return { type: "group", children: now.flatMap((_s, j) => {
            const vNow = api.value(1 + j);
            const vPrev = api.value(1 + k + j);
            const { center, bw } = offset(band, j);
            const [x, yNow] = api.coord([i, vNow]);
            const yPrev = api.coord([i, vPrev])[1];
            const out: unknown[] = [];
            // תמיד מציירים את הקו (שקוף כשהעמודה לא מודגשת), כדי שמבנה הציור לא ישתנה בין ריחוף לריחוף
            if (before) out.push({ type: "line", shape: { x1: x + center - bw / 2, y1: yPrev, x2: x + center + bw / 2, y2: yPrev },
              style: { stroke: PREV_MARK, lineWidth: 2.5, opacity: active === i ? 1 : 0 } });
            if (width === 10) {
              // הערך שייך לעמודה שלו: מעליה, ואם הסימן של התקופה הקודמת נמצא בדיוק שם, בתוך ראש העמודה בלבן.
              // בטלפון, כשיש שתי עמודות צרות, הערך מסובב לאורך העמודה ובתוכה, כדי שלא יגע בשכנה
              const vertical = isPhone && k > 1;
              const text = `${vNow.toFixed(1)}%`;
              const fs = isPhone ? 10 : 12;
              const len = vertical ? text.length * fs * 0.6 + 4 : fs + 2;
              const yBase = api.coord([i, 0])[1];
              const room = yBase - yNow;
              const hits = before !== null && active === i && yPrev >= yNow - 6 - len && yPrev <= yNow + 3;
              const inside = room >= len + 6 && (vertical || hits);
              // מסובב בתוך העמודה: נצמד לתחתית, רחוק מהסימנים של התקופה הקודמת (שנמצאים בדרך כלל גבוה יותר)
              const y = inside ? (vertical ? yBase - 4 : yNow + 4) : (hits ? Math.min(yPrev, yNow) : yNow) - 4;
              out.push({ type: "text", x: x + center, y, rotation: vertical ? Math.PI / 2 : 0,
                style: { text, fill: inside ? "#FFFFFF" : TEXT, font: `bold ${fs}px ${FONT}`, opacity: dim,
                  align: vertical ? "left" : "center",
                  verticalAlign: vertical ? "middle" : inside ? "top" : "bottom" } });
            }
            return out;
          }) };
        },
      }] : []),
    ],
  } as EChartsOption;
}

// ---------- 4. מקצוע ----------

/** לא נכנסים לדירוג המקצועות: חסר, לא מוגדר, "עובד במקצועות חופשיים" ו"עצמאי" (לא מקצוע מסוים), תלמידים, סטודנטים, פנסיונרים ועקרות בית. */
/** פס המקצועות: מי שלא עובד מסיבה ידועה, ומי שהמקצוע שלו לא ידוע. כל השאר הם בעלי מקצוע. */
export const NOT_WORKING = new Set(['תלמיד בי"ס יסודי ותכון', "תלמיד ישיבה", "סטודנט", "פנסיונר / רנטייר", "עקרת בית"]);
export const JOB_UNKNOWN = new Set(["לא צויין", "מקצוע לא מוגדר"]);
const SHARE_PARTS = [
  { key: "job", name: "עם מקצוע", color: ACCENT, text: "#FFFFFF" },
  { key: "notWorking", name: "לא עובדים (תלמידים, סטודנטים, פנסיונרים ועקרות בית)", color: EVERYONE, text: "#FFFFFF" },
  { key: "unknown", name: "מקצוע לא ידוע (לא צוין או לא מוגדר)", color: NO_OLIM, text: TEXT },
] as const;

/** פס אחד של 100%: איך מתחלקים כל העולים בין בעלי מקצוע, לא עובדים ומקצוע לא ידוע. */
export function jobSharesOption(s: JobShares, isPhone: boolean): EChartsOption {
  const total = s.job + s.notWorking + s.unknown || 1;
  const pct = (n: number) => (n / total) * 100;
  return {
    ...baseOption(),
    animationDuration: 250, animationDurationUpdate: 250,
    // מקרא מעל הפס, מימין לשמאל: הסמל מימין לטקסט, והפריט הראשון בקצה הימני
    legend: { show: true, top: 0, right: 0, align: "right", itemGap: 28, itemWidth: 14, itemHeight: 14, icon: "rect",
      textStyle: { color: TEXT, fontSize: isPhone ? 12 : 14 }, data: SHARE_PARTS.map((p) => p.name).reverse(), selectedMode: false },
    tooltip: { ...tooltipBase(), trigger: "item", formatter: (p: unknown) => {
      const { seriesIndex } = p as { seriesIndex: number };
      const part = SHARE_PARTS[seriesIndex];
      const n = s[part.key];
      return rtlTooltip(`<b>${part.name}</b><br/>${formatNumber(n)} עולים (${isolateLtr(`${pct(n).toFixed(1)}%`)})`);
    } },
    grid: { left: 0, right: 0, top: isPhone ? 52 : 30, bottom: 2 },
    xAxis: { type: "value", min: 0, max: 100, inverse: true, show: false },
    yAxis: { type: "category", data: [""], show: false },
    series: SHARE_PARTS.map((part) => ({
      type: "bar", stack: "all", name: part.name, data: [pct(s[part.key])], barWidth: 34,
      itemStyle: { color: part.color, borderColor: "#FFFFFF", borderWidth: 1 },
      label: { show: pct(s[part.key]) >= 8, position: "inside", color: part.text, fontFamily: FONT, fontSize: isPhone ? 12 : 14, fontWeight: "bold",
        formatter: () => embedRtl(`${formatNumber(s[part.key])} · ${Math.round(pct(s[part.key]))}%`) },
    })),
  } as EChartsOption;
}

export const NOT_A_JOB = new Set(["לא צויין", "מקצוע לא מוגדר", "עובד במקצועות חופשיים", "עצמאי", 'תלמיד בי"ס יסודי ותכון', "תלמיד ישיבה", "סטודנט", "פנסיונר / רנטייר", "עקרת בית"]);

/** שבירת שורות רק בין מילים (לא באמצע מילה), עד max תווים בשורה. */
const wrapWords = (text: string, max: number) => text.split(" ").reduce<string[]>((lines, w) => {
  const last = lines[lines.length - 1];
  if (last !== undefined && (last + " " + w).length <= max) lines[lines.length - 1] = `${last} ${w}`;
  else lines.push(w);
  return lines;
}, []).join("\n");

export interface JobRow { name: string; n: number; pct: number; prevN: number | null; prevPct: number | null }

/**
 * 4. עשרת המקצועות הנפוצים: lollipop. שמות המקצועות בימין, הקו גדל שמאלה מאפס, וצבע אחד.
 * המספרים בעמודה נפרדת בצד שמאל (ציר Y שני), כך שאף מספר לא עולה על קו או על עיגול.
 */
export function jobsOption(rows: JobRow[], isPhone: boolean): EChartsOption {
  const pp = (d: number) => `${d >= 0 ? "+" : "−"}${Math.abs(d).toFixed(1)}`;
  const names = rows.map((r) => r.name);
  return {
    ...baseOption(),
    animationDuration: 250, animationDurationUpdate: 250,
    legend: { show: false },
    tooltip: { ...tooltipBase(), trigger: "item", formatter: (p: unknown) => {
      const r = rows[(p as { dataIndex: number }).dataIndex];
      return rtlTooltip(`<b>${r.name}</b><br/>${formatNumber(r.n)} עולים<br/>${isolateLtr(`${r.pct.toFixed(1)}%`)} מבעלי מקצוע` +
        (r.prevN !== null && r.prevPct !== null ? `<br/>בתקופה הקודמת: ${formatNumber(r.prevN)} (${isolateLtr(`${r.prevPct.toFixed(1)}%`)})` +
          `<br/>שינוי: ${isolateLtr(signedNumber(r.n - r.prevN))} עולים, ${isolateLtr(pp(r.pct - r.prevPct))} נקודות אחוז` : ""));
    } },
    grid: { left: isPhone ? 8 : 16, right: isPhone ? 8 : 16, top: 8, bottom: 44, containLabel: true },
    xAxis: { ...xAxisBase("מספר עולים"), type: "value", min: 0, inverse: true, nameGap: 30,
      axisLabel: { color: TEXT, fontSize: isPhone ? 10 : 12, formatter: (v: number) => formatNumber(v), hideOverlap: true },
      splitLine: { lineStyle: { color: GRID } } },
    yAxis: [
      { type: "category", data: names, inverse: true, position: "right", axisTick: { show: false }, axisLine: { show: false },
        axisLabel: { color: TEXT, fontSize: isPhone ? 13 : 16, fontWeight: "bold", lineHeight: isPhone ? 16 : 20, margin: 8, formatter: (v: string) => wrapWords(v, isPhone ? 10 : 20) } },
      // עמודת המספרים: ציר נפרד בצד שמאל, מחוץ לאזור הקווים
      { type: "category", data: rows.map((r) => formatNumber(r.n)), inverse: true, position: "left", axisTick: { show: false }, axisLine: { show: false },
        axisLabel: { color: TEXT, fontSize: 16, fontWeight: "bold", margin: 12, align: "right" } },
    ],
    series: [
      { type: "bar", data: rows.map((r) => r.n), barWidth: 2, itemStyle: { color: ACCENT }, silent: true, z: 1, tooltip: { show: false } },
      { type: "scatter", data: rows.map((r) => r.n), symbolSize: isPhone ? 12 : 15, itemStyle: { color: ACCENT, borderColor: "#FFFFFF", borderWidth: 1.5 }, z: 3 },
    ],
  } as EChartsOption;
}
