// תרשימי שאלה 4 (ECharts): השוואה לכלל העולים, מפת יישובים, רשימת יישובים, ואמינות המודל.
import type { EChartsOption } from "echarts";
import { formatNumber, formatPercent, rtlTooltip } from "../../lib/format";
import { AXIS, CATEGORICAL, DIVERGING, GRID, MUTED, SEQUENTIAL, TEXT, TEXT_MUTED, baseOption, xAxisBase, yAxisBase } from "../../lib/theme";
import { MAP_NAME, MIN_TOWN_N, type Evaluation, type FeatureKey, type TargetKey } from "./data";

export const OLIM = CATEGORICAL[0]; // כחול האתר: העולים כמוך
export const POP = "#D5DADF"; // צל בהיר: כלל העולים (אותו צבע כמו "כלל האוכלוסייה" בשאלה 1)
export const MODEL = "#56B4E9"; // תכלת: הערכת המודל (כשאין מספיק עולים)

/** "נמוכה (אשכולות 1-4)" -> "נמוכה\n(אשכולות 1-4)", ו"מחוז חיפה והצפון" -> "חיפה והצפון": תוויות קצרות לציר. */
export const shortClass = (c: string) => c.replace(/^מחוז /, "").replace(" (", "\n(");

/**
 * תרשים אחד מתוך השלושה: לכל תשובה, עמודה רחבה ובהירה (כלל העולים) ועליה עמודה צרה (העולים כמוך).
 * אורך על בסיס משותף, כמו בשאלה 1, כך שההשוואה היא בין גובה העמודה לגובה הצל.
 */
export function compareOption(classes: string[], mine: number[], all: number[], isModel: boolean, label: string, yMax: number): EChartsOption {
  const color = isModel ? MODEL : OLIM;
  const xa = { type: "category", data: classes.map(shortClass), axisTick: { show: false }, axisLine: { lineStyle: { color: AXIS } },
    axisLabel: { color: TEXT, interval: 0, lineHeight: 15, fontSize: 14 } };
  return {
    ...baseOption(),
    legend: { show: false },
    tooltip: { ...baseOption().tooltip, trigger: "axis", formatter: (p: unknown) => {
      const i = (p as { dataIndex: number }[])[0].dataIndex;
      return rtlTooltip(`<b>${classes[i]}</b><br/>${label}: ${formatPercent(mine[i])}<br/>כלל העולים: ${formatPercent(all[i])}`);
    } },
    grid: { left: 10, right: 10, top: 28, bottom: 10, containLabel: true },
    xAxis: [xa, { ...xa, show: false }], // שני צירים זהים: אחד לצל ואחד לעמודה, כדי ששתיהן ימורכזו
    yAxis: { type: "value", min: 0, max: yMax, show: false }, // אותו גובה בשלושת התרשימים (סולם משותף)
    series: [
      { type: "bar", xAxisIndex: 0, barWidth: "62%", silent: true, itemStyle: { color: POP }, data: all },
      {
        type: "bar", xAxisIndex: 1, barWidth: "26%", itemStyle: { color }, data: mine,
        label: { show: true, position: "top", color, fontWeight: 700, formatter: (q: unknown) => `${Math.round((q as { value: number }).value * 100)}%` },
      },
    ],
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

export function mapOption(points: MapPoint[], mode: MapMode, isPhone: boolean): EChartsOption {
  const shown = mode === "ratio" ? points.filter((p) => p.n >= MIN_TOWN_N) : points;
  const value = (p: MapPoint) => (mode === "ratio" ? p.ratio : p.share);
  // הנקודות הבולטות מצוירות אחרונות, כדי שלא יוסתרו מתחת לנקודות בהירות
  const sorted = [...shown].sort((a, b) => (mode === "ratio" ? Math.abs(Math.log(a.ratio)) - Math.abs(Math.log(b.ratio)) : a.share - b.share));
  const maxShare = Math.max(0.01, ...points.map((p) => p.share));

  return {
    ...baseOption(),
    legend: { show: false },
    tooltip: { ...baseOption().tooltip, trigger: "item", formatter: (q: unknown) => {
      const p = (q as { data: { p: MapPoint } }).data.p;
      const vs = p.ratio >= 1 ? `פי ${p.ratio.toFixed(1)} מכלל העולים` : `פי ${(1 / p.ratio).toFixed(1)} פחות מכלל העולים`;
      return rtlTooltip(`<b>${p.name}</b><br/>${formatNumber(p.n)} עולים כמוך (${formatPercent(p.share)} מהם)<br/>${vs}`);
    } },
    geo: {
      map: MAP_NAME, roam: true, scaleLimit: { min: 1, max: 8 },
      // המפה ממלאת את רוב הגובה, והמקרא בצד
      top: 10, bottom: 10, left: isPhone ? 10 : 150, right: 10,
      // התצוגה ממוסגרת לאזור היישובים. ישראל והגדה המערבית ורצועת עזה באפור (שם נמצאים יישובי הקליטה),
      // והמדינות השכנות בהירות יותר, כדי שהעין תתמקד בנקודות. קווי הגבול דקים ובאפור, כרקע ולא כנתון.
      boundingCoords: [[34.2, 33.35], [35.95, 29.45]],
      itemStyle: { areaColor: "#F7F8FA", borderColor: "#AEB6BF", borderWidth: 0.8 },
      regions: ["ישראל", "הגדה המערבית ורצועת עזה"].map((name) => ({ name, itemStyle: { areaColor: "#E6EAEF" } })),
      emphasis: { disabled: true },
      silent: true,
    },
    visualMap: mode === "ratio"
      // המקרא של מצב היחס מוצג מחוץ לתרשים (LegendSwatch בעמוד), כי תוויות עבריות בתוך המקרא של ECharts לא מוצגות נכון
      ? { type: "piecewise", pieces: RATIO_PIECES, dimension: 2, show: false }
      : { type: "continuous", min: 0, max: maxShare, dimension: 2, inRange: { color: SEQUENTIAL.slice(2) },
          left: 0, bottom: 20, orient: "vertical", itemHeight: 160, calculable: false,
          text: [formatPercent(maxShare), "0%"], textStyle: { color: TEXT, fontSize: 14 }, show: !isPhone },
    series: [{
      type: "scatter", coordinateSystem: "geo", symbolSize: 9,
      // במצב היחס, נקודה "כמו כלל העולים" כמעט לבנה, ולכן מקבלת מסגרת כהה כדי שתיראה על רקע היבשה
      itemStyle: mode === "ratio" ? { borderColor: "#7B8794", borderWidth: 0.7 } : { borderColor: "#FFFFFF", borderWidth: 0.8 },
      data: sorted.map((p) => ({ value: [p.lonlat[0], p.lonlat[1], value(p)], p })),
    }],
  } as EChartsOption;
}

/** היישובים הגדולים של הקבוצה: עמודות אופקיות, עם האחוז מהעולים כמוך. */
export function townsOption(top: { name: string; n: number; share: number }[]): EChartsOption {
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
      type: "bar", barWidth: "60%", barMaxWidth: 20, itemStyle: { color: OLIM }, data: top.map((t) => t.share),
      label: { show: true, position: "right", color: TEXT, formatter: (q: unknown) => formatPercent((q as { value: number }).value) },
    }],
  } as EChartsOption;
}

/** עד כמה המודל מדויק: לכל שאלה, ניחוש נאיבי, ניחוש לפי ארץ בלבד, והמודל. */
export function accuracyOption(labels: Record<TargetKey, string>, ev: Record<TargetKey, Evaluation>, keys: readonly TargetKey[]): EChartsOption {
  const series = [
    { name: "ניחוש נאיבי (תמיד התשובה השכיחה)", key: "naive" as const, color: MUTED },
    { name: "ניחוש לפי ארץ המוצא בלבד", key: "countryOnly" as const, color: "#9BBFE0" },
    { name: "המודל (ארץ, גיל, מין ומקצוע)", key: "accuracy" as const, color: OLIM },
  ];
  return {
    ...baseOption(),
    legend: { bottom: 0, right: 10, textStyle: { color: TEXT } },
    tooltip: { ...baseOption().tooltip, trigger: "axis", formatter: (p: unknown) => {
      const items = p as { seriesName: string; value: number; dataIndex: number }[];
      return rtlTooltip(`<b>${labels[keys[items[0].dataIndex]]}</b><br/>` + items.map((it) => `${it.seriesName}: ${formatPercent(it.value)}`).join("<br/>"));
    } },
    grid: { left: 60, right: 20, top: 30, bottom: 60, containLabel: true },
    xAxis: { ...xAxisBase(""), type: "category", inverse: true, data: keys.map((k) => labels[k]), axisTick: { show: false }, // inverse: הראשון מימין, כמו בקריאה
      // interval: 0 = להציג את כל התוויות. תווית ארוכה נשברת לשתי שורות, כדי לא לעלות על השכנה (בטלפון)
      axisLabel: { color: TEXT, interval: 0, lineHeight: 15, formatter: (v: string) => v.replace(" של ", "\nשל ").replace(" או ", "\nאו ") } },
    yAxis: { ...yAxisBase("אחוז הניחושים הנכונים"), type: "value", min: 0, max: 0.6, axisLabel: { color: TEXT, formatter: (v: number) => `${Math.round(v * 100)}%` } },
    series: series.map((s) => ({
      type: "bar", name: s.name, itemStyle: { color: s.color }, barMaxWidth: 34,
      data: keys.map((k) => ev[k][s.key]),
      label: { show: true, position: "top", color: TEXT_MUTED, fontSize: 13, formatter: (q: unknown) => `${Math.round((q as { value: number }).value * 100)}%` },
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
      itemStyle: { color: (q: { dataIndex: number }) => (q.dataIndex === 0 ? OLIM : MUTED) },
      label: { show: true, position: "right", color: TEXT, formatter: (q: unknown) => ((q as { value: number }).value * 100).toFixed(1) },
    }],
  } as EChartsOption;
}
