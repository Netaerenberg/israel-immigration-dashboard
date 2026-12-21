// מפת שטחים (treemap) של שאלה 2: יישובי הקליטה של הארץ שנבחרה, מקובצים לפי אשכול.
// כל מלבן הוא יישוב ושטחו הוא מספר העולים. המלבנים מקובצים ל-10 בלוקים, בלוק לכל אשכול.
// כך רואים גם כמה עולים הגיעו לכל אשכול (שטח הבלוק) וגם לאילו יישובים בתוכו (המלבנים).
import type { EChartsOption } from "echarts";
import { formatNumber, formatPercent, rtlTooltip } from "../../lib/format";
import { TEXT } from "../../lib/theme";
import type { Oleh } from "../../lib/types";
import { ALL, SELECT_COLOR } from "./data";

const TOWNS_PER_CLUSTER = 12; // השאר מקובצים ל"יישובים אחרים" בתוך האשכול
const BLOCK = "#9AA5B1"; // בלוק של אשכול שלא נבחר
const BLOCK_LIGHT = "#E4E7EB";

export const treemapHeight = 560;

interface Leaf { name: string; value: number; k: number }

/**
 * בלי אשכול נבחר: כל הבלוקים באפור, ושמות היישובים הגדולים כתובים.
 * עם אשכול נבחר (לחיצה על תא במפת החום): הבלוק שלו בירוק, אותו ירוק כמו מסגרת התא, ושאר הבלוקים בהירים.
 */
export function treemapOption(rows: Oleh[], country: string, cluster: number | null): EChartsOption {
  const mine = rows.filter((r) => country === ALL || r.country === country);
  const total = mine.length;
  const byTown = new Map<string, Leaf>();
  for (const r of mine) {
    const id = `${r.town}|${r.peri}`;
    const t = byTown.get(id);
    if (t) t.value++;
    else byTown.set(id, { name: r.town, value: 1, k: r.peri! });
  }
  const color = (k: number) => (cluster === null ? BLOCK : k === cluster ? SELECT_COLOR : BLOCK_LIGHT);
  const textColor = (k: number) => (cluster === null || k === cluster ? "#FFFFFF" : "#52606D");

  const data = Array.from({ length: 10 }, (_, i) => i + 1).map((k) => {
    const towns = [...byTown.values()].filter((t) => t.k === k).sort((a, b) => b.value - a.value);
    const top = towns.slice(0, TOWNS_PER_CLUSTER);
    const restN = towns.slice(TOWNS_PER_CLUSTER).reduce((a, t) => a + t.value, 0);
    const children = [
      ...top.map((t) => ({ name: t.name, value: t.value, k, itemStyle: { color: color(k) }, label: { color: textColor(k) } })),
      ...(restN > 0 ? [{ name: `${towns.length - top.length} יישובים נוספים`, value: restN, k, itemStyle: { color: color(k), opacity: 0.75 }, label: { color: textColor(k) } }] : []),
    ];
    return {
      name: `אשכול ${k}`, k, value: children.reduce((a, c) => a + c.value, 0), children,
      itemStyle: { color: color(k), borderColor: "#FFFFFF", borderWidth: k === cluster ? 4 : 2, gapWidth: 1 },
      upperLabel: { show: true, height: 26, color: k === cluster ? "#FFFFFF" : TEXT, fontWeight: "bold" as const, fontSize: 14,
        backgroundColor: k === cluster ? SELECT_COLOR : "transparent" },
      label: { color: textColor(k) },
    };
  }).filter((d) => d.value > 0);

  return {
    tooltip: { confine: true, textStyle: { fontSize: 15 }, formatter: (p: unknown) => {
      const { name, value, treePathInfo } = p as { name: string; value: number; treePathInfo: { name: string }[] };
      const where = treePathInfo.length > 2 ? `${treePathInfo[1].name}<br/>` : "";
      return rtlTooltip(`<b>${name}</b><br/>${where}${formatNumber(value)} עולים (${formatPercent(value / total)} מעולי ${country === ALL ? "כל הארצות" : country})`);
    } },
    series: [{
      type: "treemap", data, left: 0, right: 0, top: 0, bottom: 0,
      roam: false, nodeClick: false, breadcrumb: { show: false },
      // הבלוקים מסודרים לפי מספר האשכול (1 עד 10), ולא לפי גודל, כדי שיתאימו לעמודות של מפת החום
      sort: false, squareRatio: 1.4, leafDepth: 2, visibleMin: 30,
      label: { show: true, fontSize: 14, overflow: "truncate", formatter: (p: { name: string; value: number }) => `${p.name}\n${formatNumber(p.value)}` },
      levels: [
        { itemStyle: { gapWidth: 3, borderColor: "#FFFFFF" } },
        { itemStyle: { gapWidth: 1 } },
        { itemStyle: { borderWidth: 1, borderColor: "rgba(255,255,255,0.7)" } },
      ],
    }],
  } as EChartsOption;
}
