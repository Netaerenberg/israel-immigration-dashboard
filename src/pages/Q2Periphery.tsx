// שאלת משנה 2: מיקום יישובי הקליטה על הציר שבין המרכז לפריפריה לפי ארץ מוצא.
// אחראית: מאי. העבודה בקובץ הזה בלבד.
//
// החלטות העיצוב (פירוט ונימוקים בדו"ח, פרק 3):
// 1. מפת חום: ארץ מוצא מול אשכול. הצבע הוא היחס בין שיעור העולים מהארץ באשכול
//    לשיעור כלל האוכלוסייה באשכול, בסולם מתפצל סביב 1 (log2, סימטרי).
// 2. בורר תקופה לפי מדד הלמ"ס: 2015-2019 לפי מדד 2015, ו-2020-2025 לפי מדד 2020.
//    כל עולה מקבל את אשכול היישוב כפי שהיה בעת עלייתו, ומושווה לאוכלוסייה לפי אותו מדד.
// 3. תא מסומן בקווים אלכסוניים (לא יציב) רק כשגם מספר העולים בפועל וגם המספר הצפוי לפי
//    האוכלוסייה נמוכים מ-30. כשאחד מהם גבוה, היחס או הפער מהצפוי מבוססים דיים.
// 4. לחיצה על תא מציגה את כל יישובי הקליטה של הארץ לאורך ערך המדד, ויישובי האשכול שנבחר
//    מודגשים בצבע כהה (Popout), אותו צבע כמו מסגרת התא הנבחר. כתום וכחול שמורים למפת החום.
import { useEffect, useMemo, useState } from "react";
import type { EChartsOption } from "echarts";
import { ToggleButton, ToggleButtonGroup } from "@mui/material";
import QuestionPage from "../components/QuestionPage";
import { FilterSection } from "../components/Filters";
import Chart from "../components/Chart";
import { baseOption, xAxisBase, yAxisBase, DIVERGING, MUTED, CATEGORICAL, GRID } from "../lib/theme";
import { CLUSTERS, LABELS } from "../lib/constants";
import type { Oleh } from "../lib/types";

const QUESTION =
  "לאילו אשכולות פריפריאליות שייכים יישובי הקליטה של עולים מארצות מוצא שונות, ביחס להתפלגות כלל האוכלוסייה?";

const PERIODS = [
  { index: 2015, years: [2015, 2019] as const, label: "2015-2019 (מדד 2015)" },
  { index: 2020, years: [2020, 2025] as const, label: "2020-2025 (מדד 2020)" },
];
const MIN_N = 30; // מתחת לזה (גם בפועל וגם בצפוי) היחס לא יציב (טעות יחסית של כ-1/שורש n)
const SELECT = "#1F2933"; // צבע הבחירה: מסגרת התא הנבחר והיישובים המודגשים
const TOP_COUNTRIES = 15;
const ALL = "כלל העולים";
const LOG_MAX = 3; // קצה הסולם: פי 8 יותר או פחות

type PopShares = Record<string, number[]>; // שנת מדד -> שיעור האוכלוסייה באשכולות 1-10

function usePopShares() {
  const [data, setData] = useState<PopShares | null>(null);
  useEffect(() => {
    fetch(`${import.meta.env.BASE_URL}data/peri_population.json`)
      .then((r) => r.json())
      .then(setData)
      .catch(() => setData(null));
  }, []);
  return data;
}

export default function Q2Periphery() {
  const pop = usePopShares();
  const [period, setPeriod] = useState(PERIODS[1]);
  const [year, setYear] = useState<number | null>(null); // null = כל שנות התקופה
  const [selected, setSelected] = useState<{ country: string; cluster: number | null } | null>(null);

  const choosePeriod = (p: (typeof PERIODS)[number]) => {
    setPeriod(p);
    setYear(null);
    // האשכולות של שני המדדים שונים, ולכן במעבר תקופה שומרים את הארץ שנבחרה ומבטלים את האשכול
    setSelected((s) => s && { country: s.country, cluster: null });
  };
  const years = Array.from({ length: period.years[1] - period.years[0] + 1 }, (_, i) => period.years[0] + i);

  const periodFilters = (
    <>
      <FilterSection title="תקופה (לפי מדד הלמ״ס)">
        <ToggleButtonGroup
          exclusive fullWidth orientation="vertical" size="small" color="primary"
          value={period.index}
          onChange={(_, v: number | null) => v && choosePeriod(PERIODS.find((p) => p.index === v)!)}
        >
          {PERIODS.map((p) => <ToggleButton key={p.index} value={p.index}>{p.label}</ToggleButton>)}
        </ToggleButtonGroup>
      </FilterSection>
      <FilterSection title="שנת עלייה">
        <ToggleButtonGroup
          exclusive size="small" color="primary"
          value={year ?? "all"}
          onChange={(_, v: number | "all" | null) => v !== null && setYear(v === "all" ? null : v)}
          sx={{ flexWrap: "wrap", "& .MuiToggleButton-root": { flex: "1 0 30%" } }}
        >
          <ToggleButton value="all">הכול</ToggleButton>
          {years.map((y) => <ToggleButton key={y} value={y}>{y}</ToggleButton>)}
        </ToggleButtonGroup>
      </FilterSection>
    </>
  );

  return (
    <QuestionPage title="מרכז ופריפריה: היכן נקלטים העולים" question={QUESTION} hideYears extraFilters={periodFilters}>
      {(rows) =>
        pop ? (
          <Q2Charts
            rows={rows.filter((r) =>
              year === null ? r.year >= period.years[0] && r.year <= period.years[1] : r.year === year)}
            shares={pop[String(period.index)]}
            periodLabel={year === null ? period.label : `${year} (מדד ${period.index})`}
            selected={selected}
            onSelect={setSelected}
          />
        ) : (
          <div className="alert">טוען את התפלגות האוכלוסייה...</div>
        )
      }
    </QuestionPage>
  );
}

interface Cell {
  country: string;
  cluster: number;
  n: number; // עולים מהארץ באשכול
  share: number; // שיעור מעולי הארץ
  pop: number; // שיעור מכלל האוכלוסייה
  ratio: number;
  expected: number; // מספר העולים הצפוי לפי התפלגות האוכלוסייה
}
const isUnstable = (c: Cell) => c.n < MIN_N && c.expected < MIN_N;

function Q2Charts({ rows, shares, periodLabel, selected, onSelect }: {
  rows: Oleh[];
  shares: number[];
  periodLabel: string;
  selected: { country: string; cluster: number | null } | null;
  onSelect: (s: { country: string; cluster: number | null }) => void;
}) {
  const known = useMemo(() => rows.filter((r) => r.peri !== null), [rows]);
  const missing = rows.length - known.length;

  const { countries, cells } = useMemo(() => buildCells(known, shares), [known, shares]);
  const country = selected && countries.includes(selected.country) ? selected.country : countries[1];
  const picked = selected && selected.country === country ? selected.cluster : null;
  // אשכול שנבחר אבל אין בו יישובים של הארץ בסינון הנוכחי (למשל אחרי בחירת שנה): לא מדגישים כלום
  const emptyPick =
    picked !== null && !known.some((r) => (country === ALL || r.country === country) && r.peri === picked);
  const cluster = emptyPick ? null : picked;

  const heatmap = heatmapOption(countries, cells, periodLabel, country, cluster);
  const strip = stripOption(known, country, cluster, periodLabel);

  const onClick = (p: unknown) => {
    const d = (p as { data?: { value?: [number, number] } }).data?.value;
    if (!d) return;
    onSelect({ country: countries[d[1]], cluster: CLUSTERS[d[0]] });
  };

  return (
    <>
      <Chart
        option={heatmap}
        height={140 + countries.length * 30}
        onEvents={{ click: onClick }}
        caption={
          `כחול: הארץ מיוצגת באשכול יותר מחלקו בכלל האוכלוסייה; כתום: פחות. ` +
          `קווים אלכסוניים: גם בפועל וגם לפי הצפוי פחות מ-${MIN_N} עולים, היחס לא יציב. לחצו על תא כדי לראות את היישובים. ` +
          (missing ? `${missing.toLocaleString("he-IL")} עולים ביישובים שלא הותאמו למדד אינם נכללים.` : "")
        }
      />
      <Chart
        option={strip}
        height={420}
        caption={
          emptyPick
            ? `בסינון הנוכחי אין לעולי ${country} יישובי קליטה באשכול ${picked}. מוצגים כל יישובי הקליטה שלהם לפי ערך מדד הפריפריאליות.`
            : cluster
              ? `כל יישובי הקליטה של עולי ${country} לפי ערך מדד הפריפריאליות. מודגשים: יישובי אשכול ${cluster}.`
              : `כל יישובי הקליטה של עולי ${country} לפי ערך מדד הפריפריאליות. לחצו על תא במפת החום כדי להדגיש אשכול.`
        }
      />
    </>
  );
}

/** לכל ארץ (15 הגדולות בסינון, ו"כלל העולים" למעלה) ולכל אשכול: מספר, שיעור ויחס. */
function buildCells(rows: Oleh[], shares: number[]) {
  const byCountry = new Map<string, number[]>();
  const all = new Array(10).fill(0);
  for (const r of rows) {
    let arr = byCountry.get(r.country);
    if (!arr) byCountry.set(r.country, (arr = new Array(10).fill(0)));
    arr[r.peri! - 1]++;
    all[r.peri! - 1]++;
  }
  const sum = (a: number[]) => a.reduce((s, x) => s + x, 0);
  const top = [...byCountry.entries()].sort((a, b) => sum(b[1]) - sum(a[1])).slice(0, TOP_COUNTRIES);
  const countries = [ALL, ...top.map(([c]) => c)];
  const counts = [all, ...top.map(([, a]) => a)];
  const cells: Cell[] = [];
  counts.forEach((arr, ci) => {
    const tot = sum(arr);
    arr.forEach((n, k) => {
      const share = tot ? n / tot : 0;
      cells.push({ country: countries[ci], cluster: k + 1, n, share, pop: shares[k], ratio: share / shares[k],
        expected: tot * shares[k] });
    });
  });
  return { countries, cells };
}

const pct = (x: number) => `${(x * 100).toFixed(1)}%`;
const times = (r: number) => (r >= 1 ? `פי ${r.toFixed(1)} מהצפוי` : r > 0 ? `פי ${(1 / r).toFixed(1)} פחות מהצפוי` : "אין עולים");

function heatmapOption(countries: string[], cells: Cell[], periodLabel: string, selCountry: string, selCluster: number | null): EChartsOption {
  const point = (c: Cell) => [c.cluster - 1, countries.indexOf(c.country)];
  const reliable = cells.filter((c) => !isUnstable(c));
  const unstable = cells.filter(isUnstable);
  const tooltip = (p: unknown) => {
    const c = (p as { data: { cell: Cell } }).data.cell;
    return `<b>${c.country}</b>, אשכול ${c.cluster}<br/>` +
      `${c.n.toLocaleString("he-IL")} עולים (${pct(c.share)} מעולי הארץ)<br/>` +
      `באוכלוסייה: ${pct(c.pop)} (צפויים ${Math.round(c.expected).toLocaleString("he-IL")} עולים)<br/><b>${times(c.ratio)}</b>` +
      (isUnstable(c) ? `<br/><i>מעט עולים בפועל ומעט צפויים: היחס לא יציב</i>` : "");
  };
  const isSel = (c: Cell) => c.country === selCountry && c.cluster === selCluster;
  const border = (c: Cell) => (isSel(c) ? { borderColor: SELECT, borderWidth: 3 } : { borderColor: "#FFFFFF", borderWidth: 1 });

  return {
    ...baseOption(`ייצוג ארצות המוצא באשכולות הפריפריאליות ביחס לאוכלוסייה, ${periodLabel}`),
    legend: { show: false },
    tooltip: { ...baseOption("").tooltip, formatter: tooltip },
    grid: { left: 20, right: 30, top: 60, bottom: 90, containLabel: true },
    xAxis: { ...xAxisBase(LABELS.peri), type: "category", data: CLUSTERS.map(String), splitArea: { show: false } },
    yAxis: { ...yAxisBase(""), type: "category", data: countries, inverse: true, splitLine: { show: false },
      axisLabel: { color: "#1F2933", fontWeight: (v: string) => (v === ALL ? "bold" : "normal") } as never },
    visualMap: {
      type: "continuous", seriesIndex: 0, min: -LOG_MAX, max: LOG_MAX, dimension: 2,
      inRange: { color: DIVERGING }, orient: "horizontal", left: "center", bottom: 10,
      text: ["פי 8 יותר", "פי 8 פחות"], calculable: false, itemHeight: 220,
      textStyle: { color: "#1F2933" },
    },
    series: [
      {
        type: "heatmap",
        data: reliable.map((c) => ({
          value: [...point(c), Math.max(-LOG_MAX, Math.min(LOG_MAX, Math.log2(c.ratio)))],
          cell: c, itemStyle: border(c),
        })),
        emphasis: { itemStyle: { borderColor: SELECT, borderWidth: 3 } },
      },
      {
        type: "heatmap",
        name: "לא יציב",
        data: unstable.map((c) => ({
          value: [...point(c), 0], cell: c,
          itemStyle: { color: "#FFFFFF", ...border(c),
            decal: { symbol: "rect", color: "#AEB6BF", dashArrayX: [1, 0], dashArrayY: [1.5, 4], rotation: -Math.PI / 4 } },
        })),
        emphasis: { itemStyle: { borderColor: SELECT, borderWidth: 3 } },
      },
    ],
  } as EChartsOption;
}

function stripOption(rows: Oleh[], country: string, cluster: number | null, periodLabel: string): EChartsOption {
  // יישוב -> [ערך מדד, אשכול, מספר עולים מהארץ]
  const towns = new Map<string, { v: number; k: number; n: number }>();
  const all = country === ALL;
  for (const r of rows) {
    if (!all && r.country !== country) continue;
    const t = towns.get(r.town);
    if (t) t.n++;
    else towns.set(r.town, { v: r.periValue!, k: r.peri!, n: 1 });
  }
  const pts = [...towns.entries()].map(([name, t]) => ({ name, ...t }));
  const hi = pts.filter((p) => cluster !== null && p.k === cluster);
  const lo = pts.filter((p) => !(cluster !== null && p.k === cluster));
  const labelTop = new Set([...(cluster !== null ? hi : pts)].sort((a, b) => b.n - a.n).slice(0, 6).map((p) => p.name));
  const series = (data: typeof pts, color: string, name: string) => ({
    type: "scatter" as const, name,
    data: data.map((p) => ({
      name: p.name, value: [p.v, p.n, p.k],
      label: { show: labelTop.has(p.name), formatter: p.name, position: "top" as const, color: "#1F2933", fontSize: 11 },
    })),
    symbolSize: color === SELECT ? 11 : 8,
    labelLayout: { hideOverlap: true },
    itemStyle: { color, opacity: color === MUTED ? 0.7 : 0.95 },
  });

  return {
    ...baseOption(`יישובי הקליטה של עולי ${country} לאורך מדד הפריפריאליות, ${periodLabel}`),
    legend: { show: cluster !== null, bottom: 0, right: 10 },
    tooltip: { ...baseOption("").tooltip, formatter: (p: unknown) => {
      const d = p as { name: string; value: [number, number, number] };
      return `<b>${d.name}</b><br/>אשכול ${d.value[2]} (ערך מדד ${d.value[0].toFixed(2)})<br/>${d.value[1].toLocaleString("he-IL")} עולים`;
    } },
    grid: { left: 70, right: 30, top: 60, bottom: 70, containLabel: true },
    xAxis: { ...xAxisBase("ערך מדד הפריפריאליות (נמוך = פריפריה, גבוה = מרכז)"), type: "value", scale: true,
      splitLine: { show: true, lineStyle: { color: GRID } } },
    yAxis: { ...yAxisBase(`${LABELS.n} מ${country === ALL ? "כל הארצות" : country} ביישוב (סולם לוגריתמי)`), type: "log", min: 1,
      axisLine: { show: true, onZero: false, lineStyle: { color: "#9AA5B1" } } },
    series: cluster !== null
      ? [series(lo, MUTED, "יישובים באשכולות אחרים"), series(hi, SELECT, `יישובים באשכול ${cluster}`)]
      : [series(pts, CATEGORICAL[0], "יישובים")],
  } as EChartsOption;
}
