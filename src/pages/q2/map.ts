// מפת יישובי הקליטה של שאלה 2: היישובים של הארץ שנבחרה במפת החום, לפי מיקומם בארץ.
// המפה מראה מה שמדד הפריפריאליות לא מבחין בו: פריפריה צפונית מול פריפריה דרומית.
// רקע: יבשה בלבד (Natural Earth), בלי קווי גבול ובלי שמות, כדי שהמפה תתמקד ביישובים.
import { useEffect, useState } from "react";
import type { EChartsOption } from "echarts";
import { formatNumber, rtlTooltip } from "../../lib/format";
import { TEXT, TEXT_MUTED, baseOption } from "../../lib/theme";
import type { Oleh } from "../../lib/types";
import { ALL, SELECT_COLOR } from "./data";

const MAP_NAME = "q2-region";
const SELECT = SELECT_COLOR; // אותו ירוק כמו מסגרת התא שנבחר במפת החום
const CONTEXT = "#CBD2D9"; // יישובי הארץ באשכולות האחרים: אפור בהיר, רקע בלבד
const MAX_PX = 44; // קוטר הנקודה של היישוב הגדול ביותר בתצוגה
const MIN_PX = 4;
let registered = false;
// ערים לנקודות ייחוס בלבד (קואורדינטות מקובץ היישובים של הלמ"ס), כדי שיהיה קל להתמצא במפה
// [תווית, שם היישוב בנתונים, קו אורך, קו רוחב]
const LANDMARKS: [string, string, number, number][] = [
  ["חיפה", "חיפה", 35.009, 32.804], ["תל אביב", "תל אביב - יפו", 34.789, 32.076],
  ["באר שבע", "באר שבע", 34.79, 31.25], ["אילת", "אילת", 34.943, 29.553],
];

/** טוען את קובץ הרקע ורושם אותו ב-ECharts פעם אחת. מחזיר true כשהמפה מוכנה. */
export function useRegionMap(): boolean {
  const [ready, setReady] = useState(registered);
  useEffect(() => {
    if (registered) return;
    let alive = true;
    Promise.all([
      import("echarts"),
      fetch(`${import.meta.env.BASE_URL}data/region.geo.json`).then((r) => r.json()),
    ])
      .then(([echarts, geo]) => {
        echarts.registerMap(MAP_NAME, geo);
        registered = true;
        if (alive) setReady(true);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);
  return ready;
}

/** ערך "עגול" (1, 2 או 5 כפול חזקה של 10) שאינו גדול מ-x. */
function niceBelow(x: number): number {
  const p = 10 ** Math.floor(Math.log10(Math.max(x, 1)));
  return [5, 2, 1].map((m) => m * p).find((v) => v <= x) ?? p;
}

/** מצב הזום של המפה: נשמר בעמוד, כדי שלחיצה על תא אחר במפת החום לא תחזיר את המפה לגודל המקורי. */
export interface MapView { zoom: number; center: number[] }

export function mapOption(rows: Oleh[], country: string, cluster: number | null, view: MapView | null): EChartsOption {
  // יישוב -> [קו אורך, קו רוחב, מספר עולים מהארץ, אשכול]
  const towns = new Map<string, { lon: number; lat: number; n: number; k: number }>();
  const all = country === ALL;
  for (const r of rows) {
    if ((!all && r.country !== country) || r.lat === null || r.lon === null) continue;
    const t = towns.get(r.town);
    if (t) t.n++;
    else towns.set(r.town, { lon: r.lon, lat: r.lat, n: 1, k: r.peri! });
  }
  // הגדולים קודם, כדי שהנקודות הקטנות יצוירו מעליהם ולא יוסתרו
  const pts = [...towns.entries()].map(([name, t]) => ({ name, ...t })).sort((a, b) => b.n - a.n);
  const maxN = pts[0]?.n ?? 1;
  // שטח הנקודה פרופורציונלי למספר העולים: הקוטר גדל לפי השורש
  const size = (n: number) => Math.max(MIN_PX, (MAX_PX * Math.sqrt(n)) / Math.sqrt(maxN));

  const isHi = (k: number) => cluster !== null && k === cluster;
  const hi = pts.filter((p) => isHi(p.k));
  const lo = pts.filter((p) => !isHi(p.k));
  const labelTop = new Set((cluster !== null ? hi : pts).slice(0, 4).map((p) => p.name));
  const series = (data: typeof pts, color: string, name: string) => ({
    type: "scatter" as const, coordinateSystem: "geo" as const, name,
    data: data.map((p) => ({
      name: p.name, value: [p.lon, p.lat, p.n, p.k],
      // יישוב מודגש לא קטן מ-8 פיקסלים, כדי שגם יישוב קטן באשכול שנבחר ייראה
      symbolSize: color === SELECT ? Math.max(9, size(p.n)) : size(p.n),
      label: { show: labelTop.has(p.name), formatter: p.name, position: "right" as const, color: TEXT, fontSize: 14, fontWeight: "bold" as const,
        backgroundColor: "rgba(255,255,255,0.8)", padding: [1, 3], borderRadius: 3 },
    })),
    labelLayout: { hideOverlap: true },
    // הירוק מלא עם קו לבן סביבו, כדי שכל עיגול ייראה בבירור גם כשהם צפופים
    itemStyle: { color, opacity: color === CONTEXT ? 0.7 : 0.95, borderColor: "#FFFFFF", borderWidth: color === CONTEXT ? 0.5 : 1.5 },
    z: color === CONTEXT ? 2 : 3,
  });

  // מקרא גודל: שלושה עיגולים לדוגמה בפינה השמאלית התחתונה
  const big = niceBelow(maxN);
  const samples = [big, big / 10, big / 100].filter((v) => v >= 1);
  let x = 16;
  const legend = samples.flatMap((v) => {
    const r = size(v) / 2;
    const cx = x + r;
    x = cx + r + 28;
    return [
      { type: "circle", left: cx - r, bottom: 28, shape: { cx: r, cy: r, r }, style: { fill: "none", stroke: TEXT_MUTED, lineWidth: 1 } },
      { type: "text", left: cx - 14, bottom: 6, style: { text: formatNumber(v), fill: TEXT_MUTED, fontSize: 13 } },
    ];
  });

  return {
    ...baseOption(),
    legend: { show: false },
    tooltip: { ...baseOption().tooltip, trigger: "item", formatter: (p: unknown) => {
      const d = p as { name: string; value: [number, number, number, number] };
      return rtlTooltip(`<b>${d.name}</b><br/>אשכול ${d.value[3]}<br/>${formatNumber(d.value[2])} עולים`);
    } },
    geo: {
      // אפשר להתקרב (גלגלת או צביטה) ולגרור. עד פי 10, ולא קטן מהגודל המקורי
      map: MAP_NAME, roam: true, scaleLimit: { min: 1, max: 10 }, silent: true, aspectScale: 0.86,
      ...(view ?? {}),
      boundingCoords: [[34.15, 33.35], [36.0, 29.45]],
      top: 8, bottom: 90, left: 8, right: 8,
      itemStyle: { areaColor: "#F3F5F7", borderColor: "#D5DAE0", borderWidth: 0.6 },
      emphasis: { disabled: true },
    },
    graphic: [
      ...legend,
      { type: "text", left: x - 12, bottom: 34, style: { text: "עולים", fill: TEXT_MUTED, fontSize: 13 } },
    ],
    series: [
      {
        type: "scatter", coordinateSystem: "geo", name: "ערי ייחוס", silent: true, z: 1,
        // עיר שכבר מסומנת בשמה כיישוב קליטה לא מקבלת תווית ייחוס נוספת
        data: LANDMARKS.filter(([, town]) => !labelTop.has(town)).map(([name, , lon, lat]) => ({ name, value: [lon, lat] })),
        symbolSize: 3, itemStyle: { color: TEXT_MUTED },
        label: { show: true, formatter: "{b}", position: "left", color: TEXT_MUTED, fontSize: 13 },
      },
      ...(cluster !== null
        ? [series(lo, CONTEXT, "יישובים באשכולות אחרים"), series(hi, SELECT, `יישובים באשכול ${cluster}`)]
        : [series(pts, SELECT, "יישובים")]),
    ],
  } as EChartsOption;
}
