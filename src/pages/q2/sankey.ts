// תרשים זרימה של שאלה 2: מהארץ שנבחרה, דרך 10 האשכולות, אל יישובי הקליטה. עובי הפס = מספר העולים.
// בעברית קוראים מימין לשמאל, ולכן הארץ בצד ימין והיישובים בצד שמאל. ECharts מצייר זרימה משמאל לימין,
// אז הקשרים מוגדרים הפוך (מהיישוב אל האשכול ומהאשכול אל הארץ): הפסים נראים אותו דבר, והסדר מתהפך.
import type { EChartsOption } from "echarts";
import { formatNumber, formatPercent, rtlTooltip } from "../../lib/format";
import { TEXT, TEXT_MUTED, baseOption } from "../../lib/theme";
import type { Oleh } from "../../lib/types";
import { ALL, COMPARE_COLORS, SELECT_COLOR } from "./data";

const TOP_TOWNS = 10; // יישובים בעמודה השמאלית בלי אשכול נבחר. השאר מקובצים ל"יישובים אחרים"
const TOP_TOWNS_SELECTED = 12; // עם אשכול נבחר
const OTHERS = "יישובים אחרים";
const CONTEXT = "#D5DAE0"; // זרימה שלא שייכת לאשכול שנבחר
const NODE = "#7B8794";
const FLOW = "#9AA5B1";

export const clusterName = (k: number) => `אשכול ${k}`;

/** גובה התרשים: מספיק מקום ל-10 אשכולות ולשמות היישובים. */
export const sankeyHeight = 620;

/**
 * בלי אשכול נבחר: 10 היישובים שקלטו הכי הרבה עולים מהארץ, כל אחד מחובר לאשכול שלו, והשאר מקובצים.
 * עם אשכול נבחר (לחיצה על תא במפת החום): רק הזרימה של האשכול הזה, בירוק כמו מסגרת התא, בסולם משלו.
 * אשכול פריפריאלי קטן (1% מהעולים) היה נראה אחרת כחוט דק ליד האשכולות הגדולים, ושמות היישובים שלו נדחסים.
 */
/** צבע לכל ארץ שנבחרה, לפי סדר הבחירה. משותף לתרשים ולכותרת שלו. */
export const countryColor = (i: number) => COMPARE_COLORS[i % COMPARE_COLORS.length];

export function sankeyOption(rows: Oleh[], selCountries: string[], cluster: number | null): EChartsOption {
  // כמה ארצות במקביל: מימין כל ארץ בצבע משלה, ובאמצע האשכולות שהעולים שלהן הגיעו אליהם
  const countries = selCountries.length ? selCountries : [ALL];
  const isAll = countries.includes(ALL);
  const mine = rows.filter((r) => isAll || countries.includes(r.country));
  const label = countries.length > 3 ? `${countries.length} ארצות` : countries.join(", ");
  // צבע לכל ארץ רק כשמשווים בין כמה ארצות (עד 6). באשכול שלם יש יותר ארצות, והפסים בגוון אחד
  const compare = countries.length > 1 && countries.length <= COMPARE_COLORS.length;
  const total = mine.length;

  // לכל אשכול: כמה עולים. לכל יישוב: כמה עולים ובאיזה אשכול (יישוב שעבר אשכול בין המדדים נספר בכל אחד בנפרד)
  const byCluster = new Array<number>(10).fill(0);
  // לכל ארץ: כמה מעוליה הגיעו לכל אשכול ("כלל העולים" = כולם)
  const byCountry = new Map(countries.map((c) => [c, new Array<number>(10).fill(0)]));
  for (const r of mine) for (const c of countries) if (c === ALL || c === r.country) byCountry.get(c)![r.peri! - 1]++;
  const towns = new Map<string, { town: string; k: number; n: number }>();
  for (const r of mine) {
    byCluster[r.peri! - 1]++;
    const id = `${r.town}|${r.peri}`;
    const t = towns.get(id);
    if (t) t.n++;
    else towns.set(id, { town: r.town, k: r.peri!, n: 1 });
  }
  const visible = (k: number) => cluster === null || k === cluster;
  const pool = [...towns.values()].filter((t) => visible(t.k)).sort((a, b) => b.n - a.n);
  const top = pool.slice(0, cluster === null ? TOP_TOWNS : TOP_TOWNS_SELECTED);
  const shown = new Set(top);
  // שם יישוב שמופיע בשני אשכולות מקבל את מספר האשכול, כדי ששני הצמתים לא יתמזגו
  const dup = new Set(top.map((t) => t.town).filter((name, i, a) => a.indexOf(name) !== i));
  const townName = (t: { town: string; k: number }) => (dup.has(t.town) ? `${t.town} (${t.k})` : t.town);

  // "יישובים אחרים": מכל אשכול, העולים ביישובים שלא נכנסו לרשימה
  const rest = new Array<number>(10).fill(0);
  for (const t of towns.values()) if (!shown.has(t) && visible(t.k)) rest[t.k - 1] += t.n;

  const color = cluster === null ? FLOW : SELECT_COLOR;

  const nodes = [
    ...top.map((t) => ({ name: townName(t), k: t.k, depth: 0, itemStyle: { color: cluster === null ? NODE : SELECT_COLOR } })),
    ...(rest.some((v) => v > 0) ? [{ name: OTHERS, depth: 0, itemStyle: { color: CONTEXT } }] : []),
    ...Array.from({ length: 10 }, (_, i) => ({
      name: clusterName(i + 1), k: i + 1, depth: 1, itemStyle: { color: cluster === null ? NODE : SELECT_COLOR },
      label: { fontWeight: "bold" as const },
    })).filter((n) => byCluster[n.k - 1] > 0 && visible(n.k)),
    ...countries.map((c, i) => ({
      name: c, depth: 2, itemStyle: { color: compare ? countryColor(i) : TEXT },
      label: { position: "right" as const, fontWeight: "bold" as const, fontSize: 16 },
    })),
  ];
  const links = [
    ...top.map((t) => ({ source: townName(t), target: clusterName(t.k), value: t.n })),
    ...rest.map((v, i) => ({ source: OTHERS, target: clusterName(i + 1), value: v })).filter((l) => l.value > 0),
    // פס מכל אשכול לכל ארץ, בצבע הארץ (כשיש יותר מארץ אחת), כדי שאפשר יהיה לעקוב אחרי כל ארץ
    ...countries.flatMap((c, ci) => byCountry.get(c)!.map((v, i) => ({
      source: clusterName(i + 1), target: c, value: v,
      ...(compare ? { lineStyle: { color: countryColor(ci), opacity: 0.5 } } : {}),
    })).filter((l, i) => l.value > 0 && visible(i + 1))),
  ];

  return {
    ...baseOption(),
    legend: { show: false },
    tooltip: { ...baseOption().tooltip, trigger: "item", formatter: (p: unknown) => {
      const d = p as { dataType: string; name: string; value: number; data: { source?: string; target?: string } };
      const share = ` (${formatPercent(d.value / total)} מעולי ${isAll ? "כל הארצות" : label})`;
      if (d.dataType === "edge") return rtlTooltip(`<b>${d.data.source}</b>, ${d.data.target}<br/>${formatNumber(d.value)} עולים${share}`);
      return rtlTooltip(`<b>${d.name}</b><br/>${formatNumber(d.value)} עולים${share}`);
    } },
    series: [{
      type: "sankey", left: 150, right: 130, top: 10, bottom: 10,
      nodeWidth: 16, nodeGap: 10, layoutIterations: 0, draggable: false,
      emphasis: { disabled: true }, // הדגשה בריחוף שוברת את התרשים כשהוא מצויר מחדש אחרי לחיצה
      lineStyle: { color, opacity: 0.45, curveness: 0.5 },
      label: { color: TEXT, fontSize: 14 },
      levels: [
        { depth: 0, label: { position: "left", color: TEXT } }, // יישובים: השם משמאל לפס
        { depth: 1, label: { position: "right", color: TEXT_MUTED } },
      ],
      data: nodes,
      links,
    }],
  } as EChartsOption;
}
