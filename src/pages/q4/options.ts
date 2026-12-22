// תרשימי שאלה 4 (ECharts): השוואה לכלל העולים, מפת יישובים, רשימת יישובים, ואמינות המודל.
// הצבע המוביל בעמוד הוא שזיף (סגול-ורוד כהה), ולא הכחול של עמוד 1 או הירוק של עמוד 2,
// כדי שהמחשבון ייראה כחלק נפרד (בעקבות הפגישה עם המתרגל).
import type { EChartsOption } from "echarts";
import { formatNumber, formatPercent, rtlTooltip } from "../../lib/format";
import { AXIS, DIVERGING, GRID, MUTED, TEXT, TEXT_MUTED, baseOption, xAxisBase, yAxisBase } from "../../lib/theme";
import { MAP_NAME, MIN_TOWN_N, type Evaluation, type FeatureKey, type TargetKey } from "./data";

/** השזיף של עמוד 4: העולים כמוך. */
export const ACCENT = "#A3397A";
/** סולם שזיף מבהיר לכהה, לנתון כמותי (אחוז העולים ביישוב, במפה). */
export const PLUMS = ["#F7E8F0", "#EFCFE0", "#E2AAC9", "#D283AF", "#BE5C94", "#A3397A", "#832462", "#5E1446"];
/** פחות מכלל העולים: אפור. */
export const LESS = "#AEB6BF";
/** רקע ומסגרת לפס בחירת הפרופיל. */
export const BAR_BG = "#FBF1F6";
export const BAR_BORDER = "#EBC6DA";

/** "נמוכה (אשכולות 1-4)" -> "נמוכה (1-4)", ו"מחוז חיפה והצפון" -> "חיפה והצפון": תוויות קצרות לציר. */
export const shortClass = (c: string) => c.replace(/^מחוז /, "").replace("(אשכולות ", "(");

/**
 * עמודות הפרש (diverging bars): לכל תשובה עמודה אופקית אחת שיוצאת מקו האפס,
 * באורך הפער בנקודות אחוז בין העולים כמוך לכלל העולים. ימינה בשזיף = יותר מכלל העולים, שמאלה באפור = פחות.
 * אורך מקו בסיס משותף, הערוץ המדויק ביותר, והפער (מה שהמטלה שואלת) מקבל ערוץ משלו.
 * ליד העמודה כתוב הפער עצמו (למשל +9), והאחוזים של שתי הקבוצות מוצגים בריחוף. הערכת המודל (כשיש מעט עולים) מוצגת בעמודה מקווקוות ובהירה יותר.
 * max: אותו טווח בשלושת התרשימים, סימטרי סביב אפס.
 */
export function diffOption(classes: string[], mine: number[], all: number[], isModel: boolean, mineLabel: string, max: number): EChartsOption {
  const names = classes.map(shortClass);
  const diff = mine.map((m, i) => m - all[i]);
  const pp = (v: number) => `${v > 0 ? "+" : v < 0 ? "−" : ""}${Math.abs(v * 100).toFixed(0)}`;
  return {
    ...baseOption(),
    legend: { show: false }, // המקרא מוצג מעל התרשימים, בעמוד
    tooltip: { ...baseOption().tooltip, trigger: "axis", axisPointer: { type: "shadow" }, formatter: (p: unknown) => {
      const i = (p as { dataIndex: number }[])[0].dataIndex;
      const d = diff[i];
      const word = Math.abs(d) < 0.005 ? "כמו כלל העולים" : `${Math.abs(d * 100).toFixed(1)} נקודות אחוז ${d > 0 ? "יותר" : "פחות"} מכלל העולים`;
      return rtlTooltip(`<b>${classes[i]}</b><br/>${mineLabel}: ${formatPercent(mine[i])}<br/>כלל העולים: ${formatPercent(all[i])}<br/>${word}`);
    } },
    grid: { left: 12, right: 12, top: 8, bottom: 44, containLabel: true },
    // ערך חיובי (יותר) נמשך ימינה, לכיוון שמות השורות
    xAxis: { type: "value", min: -max, max, splitNumber: 4, name: "פער מכלל העולים (נקודות אחוז)", nameLocation: "middle", nameGap: 28,
      nameTextStyle: { color: TEXT_MUTED, fontSize: 12 },
      axisLabel: { color: TEXT_MUTED, fontSize: 12, formatter: (v: number) => pp(v) },
      splitLine: { show: true, lineStyle: { color: GRID } }, axisLine: { show: false } },
    yAxis: { type: "category", inverse: true, position: "right", data: names, axisTick: { show: false },
      axisLine: { show: true, onZero: true, lineStyle: { color: TEXT, width: 1.5 } }, // קו האפס = כמו כלל העולים
      axisLabel: { color: TEXT, fontSize: 13, margin: 10 } },
    series: [{
      type: "bar", barWidth: "55%",
      data: diff.map((d) => ({
        value: d,
        itemStyle: d >= 0
          ? { color: isModel ? PLUMS[3] : ACCENT, ...(isModel ? { borderColor: ACCENT, borderType: "dashed", borderWidth: 1.5 } : {}) }
          : { color: isModel ? "#E4E7EB" : "#AEB6BF", ...(isModel ? { borderColor: "#7B8794", borderType: "dashed", borderWidth: 1.5 } : {}) },
      })),
      label: { show: true, position: "outside", fontSize: 12, fontWeight: 600, color: TEXT,
        // התווית היא אותו מספר שהעמודה מציגה: הפער בנקודות אחוז. האחוזים עצמם (עולים כמוך / כלל העולים) מוצגים בריחוף
        formatter: (q: unknown) => pp(diff[(q as { dataIndex: number }).dataIndex]) },
    }],
  } as EChartsOption;
}

/** מצב המפה: איפה נקלטו העולים כמוך, או איפה יותר או פחות מכלל העולים. */
export type MapMode = "share" | "ratio";

export interface MapPoint {
  name: string;
  lonlat: [number, number];
  n: number; // עולים כמוך ביישוב
  share: number; // שיעור מהעולים כמוך
  ratio: number; // השיעור אצל העולים כמוך חלקי השיעור אצל כלל העולים
  top: boolean; // אחד מעשרת היישובים שבתרשים לצד המפה: מקבל מסגרת שחורה
}

// גבולות היחס במצב "ratio": סימטריים סביב 1 בסולם כפלי (פי 3 פחות ... פי 3 יותר), 7 צבעים מ-DIVERGING
export const RATIO_PIECES = [
  { lt: 1 / 3, label: "פי 3 פחות ומטה" },
  { gte: 1 / 3, lt: 1 / 2, label: "פי 2-3 פחות" },
  { gte: 1 / 2, lt: 0.8, label: "קצת פחות" },
  { gte: 0.8, lt: 1.25, label: "כמו כלל העולים" },
  { gte: 1.25, lt: 2, label: "קצת יותר" },
  { gte: 2, lt: 3, label: "פי 2-3 יותר" },
  { gte: 3, label: "פי 3 ומעלה" },
].map((p, i) => ({ ...p, color: DIVERGING[i] }));

export type Piece = { gte?: number; lt?: number; label: string; color: string };
export const inPiece = (v: number, p: Piece) => (p.gte === undefined || v >= p.gte) && (p.lt === undefined || v < p.lt);

/** מצב התצוגה של המפה (זום ומרכז), כדי שלא יתאפס כשהמפה מצוירת מחדש */
export type MapView = { zoom: number; center: number[] } | null;

/** הערך העליון של סרגל הצבע במצב "share" */
export const shareMax = (points: MapPoint[]) => Math.max(0.01, ...points.map((p) => p.share));

/**
 * keep: אילו יישובים להציג (סינון לפי גוון בסרגל הצבע או במקרא). null = כל היישובים.
 * view: הזום והמרכז שהמשתמש בחר (null = כל המפה).
 * lift: יישובים להבלטה בריחוף על סרגל הצבע: הם מוגדלים ומצוירים מעל, ושאר הנקודות מעומעמות.
 */
export function mapOption(points: MapPoint[], mode: MapMode, _isPhone: boolean, selected: string | null = null,
  keep: ((p: MapPoint) => boolean) | null = null, view: MapView = null, lift: ((p: MapPoint) => boolean) | null = null): EChartsOption {
  const value = (p: MapPoint) => (mode === "ratio" ? p.ratio : p.share);
  const shown = (mode === "ratio" ? points.filter((p) => p.n >= MIN_TOWN_N) : points).filter((p) => !keep || keep(p));
  const maxShare = shareMax(points);
  // הנקודות הבולטות מצוירות אחרונות, ועשרת היישובים שבתרשים אחרונים מכולם, כדי שהמסגרת השחורה תיראה
  const strength = (p: MapPoint) => (mode === "ratio" ? Math.abs(Math.log(p.ratio)) : p.share);
  // הסדר לא תלוי ביישוב שנבחר, כדי שהנקודות לא יזוזו כשבוחרים יישוב. היישוב שנבחר מצויר בסדרה נפרדת, מעל כולם
  const sorted = [...shown].sort((a, b) => Number(a.top) - Number(b.top) || strength(a) - strength(b));
  const chosen = sorted.filter((p) => p.name === selected);
  const lifted = lift ? sorted.filter(lift) : [];
  // במצב היחס, נקודה "כמו כלל העולים" כמעט לבנה, ולכן מקבלת מסגרת אפורה כדי שתיראה על רקע היבשה
  const thin = mode === "ratio" ? { borderColor: "#7B8794", borderWidth: 0.7 } : { borderColor: "#FFFFFF", borderWidth: 0.8 };

  return {
    ...baseOption(),
    legend: { show: false },
    tooltip: { ...baseOption().tooltip, trigger: "item", formatter: (q: unknown) => {
      const p = (q as { data: { p: MapPoint } }).data.p;
      const vs = p.ratio >= 1 ? `פי ${p.ratio.toFixed(1)} מכלל העולים` : `פי ${(1 / p.ratio).toFixed(1)} פחות מכלל העולים`;
      return rtlTooltip(`<b>${p.name}</b>${p.top ? " (בין עשרת השכיחים)" : ""}<br/>${formatNumber(p.n)} עולים כמוך (${formatPercent(p.share)} מהם)<br/>${vs}`);
    } },
    geo: {
      map: MAP_NAME, roam: true, scaleLimit: { min: 1, max: 8 },
      top: 10, bottom: 10, left: 10, right: 10,
      ...(view ? { zoom: view.zoom, center: view.center } : {}),
      // התצוגה ממוסגרת לאזור היישובים. ישראל והגדה המערבית ורצועת עזה באפור (שם נמצאים יישובי הקליטה),
      // והמדינות השכנות בהירות יותר, כדי שהעין תתמקד בנקודות. קווי הגבול דקים ובאפור, כרקע ולא כנתון.
      boundingCoords: [[34.2, 33.35], [35.95, 29.45]],
      itemStyle: { areaColor: "#F7F8FA", borderColor: "#AEB6BF", borderWidth: 0.8 },
      regions: ["ישראל", "הגדה המערבית ורצועת עזה"].map((name) => ({ name, itemStyle: { areaColor: "#E6EAEF" } })),
      emphasis: { disabled: true },
      silent: true,
    },
    // המקרא מוצג מחוץ לתרשים (בעמוד), כי תוויות עבריות בתוך המקרא של ECharts לא מוצגות נכון, וכדי שאפשר יהיה ללחוץ עליו
    // סרגל הצבע והמקרא מוצגים מחוץ לתרשים (בעמוד), כדי שאפשר יהיה ללחוץ עליהם ולסנן לפי גוון,
    // וכי תוויות עבריות בתוך המקרא של ECharts לא מוצגות נכון
    visualMap: mode === "ratio"
      ? { type: "piecewise", pieces: RATIO_PIECES, dimension: 2, show: false, seriesIndex: [0, 1, 2] }
      : { type: "continuous", min: 0, max: maxShare, dimension: 2, inRange: { color: PLUMS.slice(1) }, show: false, seriesIndex: [0, 1, 2] },
    // בלי אנימציה: כך בחירת יישוב רק מגדילה את הנקודה שלו, ושאר הנקודות לא "קופצות" מחדש
    animation: false,
    series: [{
      type: "scatter", coordinateSystem: "geo", symbolSize: 9, itemStyle: thin,
      data: sorted.map((p) => ({
        value: [p.lonlat[0], p.lonlat[1], value(p)], p,
        // עשרת היישובים שבתרשים: אותו צבע מילוי, מסגרת שחורה ונקודה מעט גדולה יותר
        ...(p.top ? { symbolSize: 12, itemStyle: { borderColor: "#000000", borderWidth: 2, ...(lift ? { opacity: 0.15 } : {}) } }
          : lift ? { itemStyle: { ...thin, opacity: 0.15 } } : {}),
      })),
    }, {
      // ריחוף על גוון: היישובים בגוון הזה מוגדלים, עם מסגרת כהה, מעל שאר הנקודות המעומעמות
      type: "scatter", coordinateSystem: "geo", symbolSize: 15, z: 3,
      itemStyle: { borderColor: "#1F2933", borderWidth: 2, shadowBlur: 6, shadowColor: "rgba(0,0,0,0.35)" },
      data: lifted.map((p) => ({ value: [p.lonlat[0], p.lonlat[1], value(p)], p })),
    }, {
      // היישוב שנלחץ בתרשים היישובים: נקודה גדולה מעל הנקודה הרגילה, עם שם היישוב לידה (קישור בין התרשימים)
      type: "scatter", coordinateSystem: "geo", symbolSize: 26, z: 4,
      itemStyle: { borderColor: "#000000", borderWidth: 3 },
      label: { show: true, position: "left", color: TEXT, fontWeight: 700, fontSize: 14,
        backgroundColor: "#FFFFFF", padding: [2, 6], borderRadius: 4, formatter: (q: unknown) => (q as { data: { p: MapPoint } }).data.p.name },
      data: chosen.map((p) => ({ value: [p.lonlat[0], p.lonlat[1], value(p)], p })),
    }],
  } as EChartsOption;
}

/** היישובים הגדולים של הקבוצה: עמודות אופקיות, עם האחוז מהעולים כמוך. לחיצה על עמודה מגדילה את היישוב במפה. */
export function townsOption(top: { name: string; n: number; share: number }[], selected: string | null = null): EChartsOption {
  return {
    ...baseOption(),
    legend: { show: false },
    tooltip: { ...baseOption().tooltip, formatter: (q: unknown) => {
      const i = (q as { dataIndex: number }).dataIndex;
      return rtlTooltip(`<b>${top[i].name}</b><br/>${formatNumber(top[i].n)} עולים כמוך (${formatPercent(top[i].share)})`);
    } },
    grid: { left: 10, right: 50, top: 5, bottom: 30, containLabel: true },
    xAxis: { ...xAxisBase("אחוז מהעולים כמוך"), type: "value", nameGap: 26, axisLabel: { color: TEXT, formatter: (v: number) => `${Math.round(v * 100)}%` },
      splitLine: { show: true, lineStyle: { color: GRID } } },
    yAxis: { type: "category", inverse: true, data: top.map((t) => t.name), axisLabel: { color: TEXT }, axisLine: { lineStyle: { color: AXIS } }, axisTick: { show: false } },
    series: [{
      type: "bar", barWidth: "60%", barMaxWidth: 20, cursor: "pointer",
      // כשנבחר יישוב, שאר העמודות בהירות יותר, כדי שיהיה ברור איזה יישוב מסומן במפה
      data: top.map((t) => ({ value: t.share, itemStyle: { color: !selected || t.name === selected ? ACCENT : PLUMS[2] } })),
      label: { show: true, position: "right", color: TEXT, formatter: (q: unknown) => formatPercent((q as { value: number }).value) },
    }],
  } as EChartsOption;
}

/** עד כמה המודל מדויק: לכל שאלה, ניחוש נאיבי, ניחוש לפי ארץ בלבד, והמודל. */
export function accuracyOption(labels: Record<TargetKey, string>, ev: Record<TargetKey, Evaluation>, keys: readonly TargetKey[]): EChartsOption {
  const series = [
    { name: "ניחוש נאיבי (תמיד התשובה השכיחה)", key: "naive" as const, color: MUTED },
    { name: "ניחוש לפי ארץ המוצא בלבד", key: "countryOnly" as const, color: PLUMS[2] },
    { name: "המודל (ארץ, גיל, מין ומקצוע)", key: "accuracy" as const, color: ACCENT },
  ];
  return {
    ...baseOption(),
    legend: { bottom: 0, right: 10, textStyle: { color: TEXT } },
    tooltip: { ...baseOption().tooltip, trigger: "axis", formatter: (p: unknown) => {
      const items = p as { seriesName: string; value: number; dataIndex: number }[];
      const k = keys[items[0].dataIndex];
      const sd = ev[k].accuracySd ? ` (±${(ev[k].accuracySd * 100).toFixed(1)} בין הבדיקות)` : "";
      return rtlTooltip(`<b>${labels[k]}</b><br/>` + items.map((it) => `${it.seriesName}: ${formatPercent(it.value)}${it.seriesName.startsWith("המודל") ? sd : ""}`).join("<br/>"));
    } },
    grid: { left: 60, right: 20, top: 30, bottom: 60, containLabel: true },
    xAxis: { ...xAxisBase(""), type: "category", inverse: true, data: keys.map((k) => labels[k]), axisTick: { show: false }, // inverse: הראשון מימין, כמו בקריאה
      // interval: 0 = להציג את כל התוויות. תווית ארוכה נשברת לשתי שורות, כדי לא לעלות על השכנה (בטלפון)
      axisLabel: { color: TEXT, interval: 0, lineHeight: 15, formatter: (v: string) => v.replace(" של ", "\nשל ").replace(" או ", "\nאו ") } },
    yAxis: { ...yAxisBase("אחוז הניחושים הנכונים"), type: "value", min: 0, max: 0.6, axisLabel: { color: TEXT, formatter: (v: number) => `${Math.round(v * 100)}%` } },
    series: series.map((s) => ({
      type: "bar", name: s.name, itemStyle: { color: s.color }, barMaxWidth: 34,
      data: keys.map((k) => ev[k][s.key]),
      label: { show: true, position: "top", color: TEXT_MUTED, fontSize: 11, formatter: (q: unknown) => `${Math.round((q as { value: number }).value * 100)}%` },
    })),
  } as EChartsOption;
}

/** מה משפיע על התחזית: בכמה יורד הדיוק כשמערבבים את המאפיין (ממוצע על שלוש השאלות), מהחשוב לפחות חשוב. */
export function importanceOption(items: { feature: FeatureKey; label: string; value: number }[]): EChartsOption {
  return {
    ...baseOption(),
    legend: { show: false },
    tooltip: { ...baseOption().tooltip, formatter: (q: unknown) => {
      const i = (q as { dataIndex: number }).dataIndex;
      return rtlTooltip(`<b>${items[i].label}</b><br/>כשמסתירים אותו, הדיוק יורד ב-${(items[i].value * 100).toFixed(1)} נקודות אחוז`);
    } },
    grid: { left: 10, right: 50, top: 5, bottom: 30, containLabel: true },
    xAxis: { ...xAxisBase("ירידה בדיוק כשהמאפיין מוסתר (נקודות אחוז)"), type: "value", nameGap: 26,
      axisLabel: { color: TEXT, formatter: (v: number) => `${Math.round(v * 100)}` }, splitLine: { show: true, lineStyle: { color: GRID } } },
    yAxis: { type: "category", inverse: true, data: items.map((i) => i.label), axisLabel: { color: TEXT }, axisLine: { lineStyle: { color: AXIS } }, axisTick: { show: false } },
    series: [{
      type: "bar", barWidth: "55%", barMaxWidth: 24, data: items.map((i) => i.value),
      itemStyle: { color: (q: { dataIndex: number }) => (q.dataIndex === 0 ? ACCENT : MUTED) },
      label: { show: true, position: "right", color: TEXT, formatter: (q: unknown) => ((q as { value: number }).value * 100).toFixed(1) },
    }],
  } as EChartsOption;
}
