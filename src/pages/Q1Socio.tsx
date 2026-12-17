// שאלת משנה 1: רמה חברתית-כלכלית של יישובי הקליטה לפי ארץ מוצא.
// אחראית: לינוי. העבודה בקובץ הזה בלבד.
//
// החלטות העיצוב (פירוט ונימוקים בדו"ח, פרק 3):
// 1. Small multiples: גרף קטן לכל אחת מ-10 ארצות המוצא הגדולות בסינון, ממוינות לפי מספר העולים.
//    ציר X: 10 האשכולות לפי הסדר (נתון סדור, מיקום). אותו טווח ציר Y בכל הגרפים (סולם משותף).
// 2. בכל אשכול שתי עמודות מאותו בסיס: עמודה רחבה ובהירה (צל) = שיעור כלל האוכלוסייה באשכול,
//    ועמודה צרה כחולה = שיעור עולי הארץ שנקלטו באשכול. אורך על בסיס משותף (הערוץ המדויק).
// 3. גרף ייחוס של כלל האוכלוסייה מעל הרשת, עם המספרים, כדי שאת ערכי הצל קוראים פעם אחת.
// 4. בורר תקופה לפי מדד הלמ"ס (כמו בשאלה 2): כל תקופה מושווית למדד אחד, ולכן הצל זהה בכל הגרפים.
// 5. לחיצה על עמודה: האשכול מודגש בכל הגרפים (brushing), ומתחת מוצגים יישובי הקליטה של הארץ
//    באותו אשכול (linking). לחיצה נוספת מבטלת.
import { useEffect, useMemo, useState } from "react";
import type { EChartsOption } from "echarts";
import { ToggleButton, ToggleButtonGroup } from "@mui/material";
import QuestionPage from "../components/QuestionPage";
import { FilterSection } from "../components/Filters";
import Chart from "../components/Chart";
import { baseOption, xAxisBase, yAxisBase, CATEGORICAL, TEXT, GRID, AXIS } from "../lib/theme";
import { CLUSTERS, LABELS } from "../lib/constants";
import type { Oleh } from "../lib/types";

const QUESTION =
  "לאילו אשכולות חברתיים-כלכליים שייכים יישובי הקליטה של עולים מארצות מוצא שונות, ביחס להתפלגות כלל האוכלוסייה בין האשכולות?";

// כל עולה מקבל את אשכול היישוב לפי המדד העדכני לשנת עלייתו (2015-16 -> 2015 וכו').
const PERIODS = [
  { index: 2021, years: [2021, 2025] as const, label: "2021-2025 (מדד 2021)" },
  { index: 2019, years: [2019, 2020] as const, label: "2019-2020 (מדד 2019)" },
  { index: 2017, years: [2017, 2018] as const, label: "2017-2018 (מדד 2017)" },
  { index: 2015, years: [2015, 2016] as const, label: "2015-2016 (מדד 2015)" },
];
const TOP_COUNTRIES = 10; // אחיד עם שאלה 3
const MIN_N = 30; // אחיד עם שאלה 2: מתחת לזה השיעורים לא יציבים
const LABEL_MIN = 0.1; // מספר מעל עמודה כחולה רק מ-10% ומעלה, כדי לא להעמיס
const TOP_TOWNS = 12;
const OLIM = CATEGORICAL[0]; // כחול האתר
const POP = "#D5DADF"; // צל בהיר לכלל האוכלוסייה
const FADED = "#B9D4E8";

type PopShares = Record<string, number[]>; // שנת מדד -> שיעור האוכלוסייה באשכולות 1-10

function usePopShares() {
  const [data, setData] = useState<PopShares | null>(null);
  useEffect(() => {
    fetch(`${import.meta.env.BASE_URL}data/socio_population.json`)
      .then((r) => r.json())
      .then(setData)
      .catch(() => setData(null));
  }, []);
  return data;
}

type Selection = { country: string; cluster: number } | null;

export default function Q1Socio() {
  const pop = usePopShares();
  const [period, setPeriod] = useState(PERIODS[0]);
  const [selected, setSelected] = useState<Selection>(null);

  const periodFilter = (
    <FilterSection title="תקופה (לפי מדד הלמ״ס)">
      <ToggleButtonGroup
        exclusive fullWidth orientation="vertical" size="small" color="primary"
        value={period.index}
        onChange={(_, v: number | null) => {
          if (!v) return;
          setPeriod(PERIODS.find((p) => p.index === v)!);
          setSelected(null); // האשכולות של כל מדד שונים, ולכן מבטלים את הבחירה
        }}
      >
        {PERIODS.map((p) => <ToggleButton key={p.index} value={p.index}>{p.label}</ToggleButton>)}
      </ToggleButtonGroup>
    </FilterSection>
  );

  return (
    <QuestionPage title="רמה חברתית-כלכלית של יישובי הקליטה" question={QUESTION} hideYears extraFilters={periodFilter}>
      {(rows) =>
        pop ? (
          <Q1Charts
            rows={rows.filter((r) => r.year >= period.years[0] && r.year <= period.years[1])}
            shares={pop[String(period.index)]}
            periodLabel={period.label}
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

interface CountryProfile {
  country: string;
  n: number; // עולים מהארץ (עם אשכול ידוע)
  counts: number[]; // עולים בכל אשכול
  shares: number[]; // שיעור מעולי הארץ בכל אשכול
}

function Q1Charts({ rows, shares, periodLabel, selected, onSelect }: {
  rows: Oleh[];
  shares: number[];
  periodLabel: string;
  selected: Selection;
  onSelect: (s: Selection) => void;
}) {
  // בזמן גרירת סליידר המסננים מתעדכנים עשרות פעמים בשנייה. מחשבים ומציירים מחדש רק כשהגרירה נעצרת,
  // כדי שהדפדפן לא ייתקע. אם הנתונים לא השתנו בפועל (למשל אחרי לחיצה על עמודה), לא מחשבים מחדש.
  const stable = useStableRows(rows, 250);
  const known = useMemo(() => stable.filter((r) => r.socio !== null), [stable]);
  const missing = stable.length - known.length;
  const profiles = useMemo(() => buildProfiles(known), [known]);

  const sel = selected && profiles.some((p) => p.country === selected.country) ? selected : null;
  const selKey = sel ? `${sel.country}|${sel.cluster}` : "";
  const yMax = useMemo(
    () => Math.max(0.4, Math.ceil(Math.max(...profiles.flatMap((p) => p.shares), ...shares) * 10) / 10),
    [profiles, shares],
  );
  const examples = useMemo(() => exampleTowns(known), [known]);
  const insights = useMemo(() => findInsights(profiles, shares), [profiles, shares]);
  // אובייקטים קבועים: כך הרכיב של ECharts לא בונה את התרשים מאפס בכל ציור
  const refOpt = useMemo(() => referenceOption(shares, periodLabel, examples), [shares, periodLabel, examples]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const gridOpt = useMemo(() => gridOption(profiles, shares, yMax, periodLabel, sel), [profiles, shares, yMax, periodLabel, selKey]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const townsOpt = useMemo(() => (sel ? townsOption(known, sel) : null), [known, selKey]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const nTowns = useMemo(() => (sel ? townCount(known, sel) : 0), [known, selKey]);
  const onEvents = useMemo(() => ({
    click: (p: unknown) => {
      const d = (p as { data?: { country?: string; cluster?: number } }).data;
      if (!d?.country || !d.cluster) return;
      const same = sel && sel.country === d.country && sel.cluster === d.cluster;
      onSelect(same ? null : { country: d.country, cluster: d.cluster });
    },
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [selKey, onSelect]);

  if (profiles.length === 0) return <div className="alert">אין עולים עם אשכול ידוע בסינון הנוכחי.</div>;

  return (
    <>
      <div className="alert" style={{ marginTop: 0 }}>
        <strong>מהו האשכול החברתי-כלכלי?</strong> הלמ״ס מדרגת כל רשות מקומית לפי משתנים של הרכב דמוגרפי,
        השכלה, תעסוקה, הכנסה ורמת חיים, ומחלקת את הרשויות ל-10 אשכולות: 1 = הרמה הנמוכה ביותר, 10 = הגבוהה ביותר.
        האשכול מתאר את <strong>היישוב</strong>, ולא את העולה עצמו. ערים גדולות עם משפחות מרובות ילדים, כמו ירושלים
        ובית שמש, נמצאות באשכולות נמוכים גם כשאינן בפריפריה.
      </div>

      {insights.length > 0 && (
        <>
          <h3 style={{ marginTop: "1.25rem" }}>הממצאים הבולטים ({periodLabel})</h3>
          <div style={{ display: "grid", gridTemplateColumns: `repeat(${insights.length}, 1fr)`, gap: "0.75rem" }}>
            {insights.map((s) => {
              const on = sel?.country === s.country && sel?.cluster === s.cluster;
              return (
                <button
                  key={s.country}
                  type="button"
                  onClick={() => onSelect(on ? null : { country: s.country, cluster: s.cluster })}
                  style={{
                    textAlign: "right", cursor: "pointer", fontFamily: "inherit", color: TEXT,
                    background: on ? "#EAF2FA" : "#FFFFFF", borderRadius: 10, padding: "0.75rem 1rem",
                    border: `1.5px solid ${on ? OLIM : "#E4E7EB"}`,
                  }}
                >
                  <div style={{ fontSize: "1.9rem", fontWeight: 700, color: OLIM, lineHeight: 1.1 }}>פי {s.ratio.toFixed(1)}</div>
                  <div style={{ fontWeight: 700, margin: "0.25rem 0" }}>{s.country} · אשכול {s.cluster}</div>
                  <div style={{ fontSize: "0.9rem", color: "#52606D" }}>
                    {Math.round(s.share * 100)}% מהעולים נקלטו באשכול הזה, לעומת {Math.round(s.pop * 100)}% מכלל האוכלוסייה
                    {examples[s.cluster - 1] ? ` (למשל ${examples[s.cluster - 1]})` : ""}.
                  </div>
                  <div style={{ fontSize: "0.8rem", color: OLIM, marginTop: "0.35rem" }}>{on ? "לחצו לביטול" : "לחצו לפירוט היישובים ↓"}</div>
                </button>
              );
            })}
          </div>
        </>
      )}

      <Chart
        option={refOpt}
        height={250}
        caption="שיעור תושבי ישראל שגרים ביישובים של כל אשכול (הצל האפור בכל הגרפים שמתחת). מתחת לכל מספר אשכול: היישוב שקלט הכי הרבה עולים באשכול בתקופה."
      />
      <p className="chart-note" style={{ fontWeight: 700, color: TEXT, marginBottom: 0 }}>
        לחצו על עמודה כחולה כדי להדגיש את האשכול בכל הארצות ולראות את יישובי הקליטה.
      </p>
      <Chart
        option={gridOpt}
        height={70 + Math.ceil(profiles.length / 2) * 150}
        onEvents={onEvents}
        caption={
          `לכל ארץ מוצא (${TOP_COUNTRIES} הגדולות בסינון, מהגדולה לקטנה): עמודה כחולה = שיעור העולים מהארץ שנקלטו ביישובי האשכול, ` +
          `צל אפור = שיעור כלל האוכלוסייה באשכול. כחול מעל הצל: יותר עולים מהצפוי. המספרים: שיעורים מ-10% ומעלה. ` +
          (missing ? `${missing.toLocaleString("he-IL")} עולים ביישובים שלא הותאמו למדד אינם נכללים.` : "")
        }
      />
      {sel && townsOpt ? (
        <Chart
          option={townsOpt}
          height={110 + Math.min(TOP_TOWNS, nTowns) * 26}
          caption={`יישובי הקליטה של עולי ${sel.country} באשכול ${sel.cluster}, לפי מספר העולים (עד ${TOP_TOWNS} יישובים). לחיצה נוספת על העמודה מבטלת את הבחירה.`}
        />
      ) : null}
    </>
  );
}

/**
 * מחזיר את השורות רק אחרי שהן הפסיקו להשתנות למשך ms מילישניות (debounce).
 * שורות עם אותו תוכן (אותה כמות ואותם עולים בקצוות) נחשבות זהות, כדי לא לחשב מחדש סתם.
 */
function useStableRows(rows: Oleh[], ms: number): Oleh[] {
  const [stable, setStable] = useState(rows);
  const key = (r: Oleh[]) => `${r.length}|${r[0]?.town}|${r[0]?.year}|${r[r.length - 1]?.town}|${r[r.length - 1]?.year}`;
  const k = key(rows);
  useEffect(() => {
    if (k === key(stable)) return;
    const t = setTimeout(() => setStable(rows), ms);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [k, ms]);
  return stable;
}

/** 10 הארצות הגדולות בסינון, ולכל אחת מספר ושיעור העולים בכל אשכול. */
function buildProfiles(rows: Oleh[]): CountryProfile[] {
  const by = new Map<string, number[]>();
  for (const r of rows) {
    let a = by.get(r.country);
    if (!a) by.set(r.country, (a = new Array(10).fill(0)));
    a[r.socio! - 1]++;
  }
  return [...by.entries()]
    .map(([country, counts]) => {
      const n = counts.reduce((s, x) => s + x, 0);
      return { country, n, counts, shares: counts.map((c) => c / n) };
    })
    .sort((a, b) => b.n - a.n)
    .slice(0, TOP_COUNTRIES);
}

const pct = (x: number) => `${(x * 100).toFixed(1)}%`;
/** תיבת מידע מימין לשמאל, כדי שמספרים ומילים יופיעו בסדר הנכון. */
const rtl = (html: string) => `<div dir="rtl" style="text-align:right">${html}</div>`;
const times = (share: number, popShare: number) => {
  if (share === 0) return "אין עולים באשכול הזה";
  const r = share / popShare;
  if (r >= 0.9 && r <= 1.1) return "בערך כמו בכלל האוכלוסייה";
  return r > 1 ? `יותר עולים מהצפוי: פי ${r.toFixed(1)}` : `פחות עולים מהצפוי: פי ${(1 / r).toFixed(1)} פחות`;
};

/** לכל אשכול: היישוב שקלט הכי הרבה עולים באשכול (מכל הארצות), כדוגמה מוכרת לקורא. */
function exampleTowns(rows: Oleh[]): string[] {
  const by: Map<string, number>[] = CLUSTERS.map(() => new Map());
  for (const r of rows) {
    if (r.town === "לא ידוע") continue;
    const m = by[r.socio! - 1];
    m.set(r.town, (m.get(r.town) ?? 0) + 1);
  }
  return by.map((m) => [...m.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? "");
}

interface Insight { country: string; cluster: number; share: number; pop: number; ratio: number }

/** שלושת הייצוגים-היתר החזקים: לכל ארץ האשכול שבו היחס לאוכלוסייה הגבוה ביותר (רק אשכולות עם 10% מעולי הארץ לפחות). */
function findInsights(profiles: CountryProfile[], shares: number[]): Insight[] {
  const best: Insight[] = [];
  for (const p of profiles) {
    if (p.n < MIN_N) continue;
    let top: Insight | null = null;
    for (let k = 0; k < 10; k++) {
      const s = p.shares[k];
      if (s < LABEL_MIN || shares[k] <= 0) continue;
      const ratio = s / shares[k];
      if (top === null || ratio > top.ratio) top = { country: p.country, cluster: k + 1, share: s, pop: shares[k], ratio };
    }
    if (top !== null) best.push(top);
  }
  return best.sort((a, b) => b.ratio - a.ratio).slice(0, 3);
}

function referenceOption(shares: number[], periodLabel: string, examples: string[]): EChartsOption {
  return {
    ...baseOption(`כלל האוכלוסייה לפי אשכול, ${periodLabel}`),
    legend: { show: false },
    tooltip: { ...baseOption("").tooltip, formatter: (p: unknown) => {
      const d = p as { dataIndex: number };
      const ex = examples[d.dataIndex];
      return rtl(`<b>אשכול ${d.dataIndex + 1}</b><br/>${pct(shares[d.dataIndex])} מתושבי ישראל גרים ביישובי האשכול` +
        (ex ? `<br/>היישוב שקלט הכי הרבה עולים באשכול: ${ex}` : ""));
    } },
    grid: { left: 60, right: 30, top: 50, bottom: 60, containLabel: true },
    xAxis: { ...xAxisBase(LABELS.socio), type: "category", nameGap: 44,
      data: CLUSTERS.map((k) => (examples[k - 1] ? `${k}\n{ex|${examples[k - 1]}}` : String(k))),
      axisLabel: { color: TEXT, interval: 0, lineHeight: 16, rich: { ex: { fontSize: 10, color: "#52606D" } } } },
    yAxis: { ...yAxisBase(""), type: "value", show: false },
    series: [{
      type: "bar", barWidth: "60%", itemStyle: { color: POP },
      data: shares,
      label: { show: true, position: "top", color: TEXT, formatter: (p: unknown) => `${Math.round((p as { value: number }).value * 100)}%` },
    }],
  } as EChartsOption;
}

function gridOption(profiles: CountryProfile[], shares: number[], yMax: number, periodLabel: string, sel: Selection): EChartsOption {
  const rowH = 150, top0 = 70;
  const nRows = Math.ceil(profiles.length / 2);
  // הגרף מצויר משמאל לימין, ולכן העמודה הימנית (הראשונה בקריאה) היא col 0
  const box = (i: number) => {
    const col = i % 2, row = Math.floor(i / 2);
    return { left: col === 0 ? "54%" : "4%", right: col === 0 ? "3%" : "53%", top: top0 + row * rowH, height: rowH - 62 };
  };

  const title: object[] = [baseOption(`עולים מול כלל האוכלוסייה בכל אשכול חברתי-כלכלי, ${periodLabel}`).title as object];
  const grid: object[] = [], xAxis: object[] = [], yAxis: object[] = [], series: object[] = [];

  profiles.forEach((p, i) => {
    const b = box(i);
    const small = p.n < MIN_N;
    title.push({
      text: `${p.country}${small ? " (מעט עולים)" : ""}`,
      subtext: `${p.n.toLocaleString("he-IL")} עולים`,
      right: b.right, top: b.top - 30, itemGap: 2,
      textStyle: { fontSize: 14, fontWeight: 600, color: TEXT },
      subtextStyle: { fontSize: 11, color: "#52606D" },
    });
    grid.push({ left: b.left, right: b.right, top: b.top, height: b.height });
    const lastRow = Math.floor(i / 2) === nRows - 1;
    const xa = { type: "category", gridIndex: i, data: CLUSTERS.map(String), axisTick: { show: false },
      axisLine: { lineStyle: { color: AXIS } }, axisLabel: { show: lastRow, color: TEXT, fontSize: 11 } };
    xAxis.push(xa, { ...xa, show: false }); // שני צירים: אחד לצל ואחד לעמודה הכחולה, כדי ששתיהן ימורכזו
    yAxis.push({ type: "value", gridIndex: i, min: 0, max: yMax, show: false });

    series.push({
      type: "bar", name: "כלל האוכלוסייה", xAxisIndex: 2 * i, yAxisIndex: i, barWidth: "72%", silent: true,
      itemStyle: { color: POP }, data: shares,
    });
    series.push({
      type: "bar", name: "עולי הארץ", xAxisIndex: 2 * i + 1, yAxisIndex: i, barWidth: "26%", cursor: "pointer",
      data: p.shares.map((s, k) => {
        const cluster = k + 1;
        const dim = sel !== null && sel.cluster !== cluster;
        const isSel = sel !== null && sel.country === p.country && sel.cluster === cluster;
        return {
          value: s, country: p.country, cluster, n: p.counts[k],
          itemStyle: { color: dim || small ? FADED : OLIM, borderColor: isSel ? TEXT : undefined, borderWidth: isSel ? 2 : 0 },
          label: { show: s >= LABEL_MIN && !dim, position: "top", fontSize: 11, fontWeight: 600, color: OLIM,
            formatter: `${Math.round(s * 100)}` },
        };
      }),
    });
  });

  return {
    ...baseOption(""),
    title,
    legend: { show: false },
    tooltip: { ...baseOption("").tooltip, trigger: "item", formatter: (q: unknown) => {
      const d = (q as { data: { country: string; cluster: number; n: number; value: number } }).data;
      const ps = shares[d.cluster - 1];
      return rtl(`<b>${d.country} · אשכול ${d.cluster}</b><br/>` +
        `${pct(d.value)} מעולי ${d.country} נקלטו ביישובי האשכול (${d.n.toLocaleString("he-IL")} עולים)<br/>` +
        `לעומת ${pct(ps)} מכלל תושבי ישראל<br/><b>${times(d.value, ps)}</b>`);
    } },
    grid, xAxis, yAxis, series,
  } as EChartsOption;
}

function townCounts(rows: Oleh[], sel: { country: string; cluster: number }) {
  const m = new Map<string, number>();
  for (const r of rows) if (r.country === sel.country && r.socio === sel.cluster) m.set(r.town, (m.get(r.town) ?? 0) + 1);
  return [...m.entries()].sort((a, b) => b[1] - a[1]);
}
const townCount = (rows: Oleh[], sel: { country: string; cluster: number }) => townCounts(rows, sel).length;

function townsOption(rows: Oleh[], sel: { country: string; cluster: number }): EChartsOption {
  const all = townCounts(rows, sel);
  const top = all.slice(0, TOP_TOWNS);
  const rest = all.length - top.length;
  return {
    ...baseOption(`יישובי הקליטה של עולי ${sel.country} באשכול ${sel.cluster}${rest > 0 ? ` (ועוד ${rest} יישובים)` : ""}`),
    legend: { show: false },
    tooltip: { ...baseOption("").tooltip, formatter: (p: unknown) => {
      const d = p as { name: string; value: number };
      return rtl(`<b>${d.name}</b><br/>${d.value.toLocaleString("he-IL")} עולים מ${sel.country}`);
    } },
    grid: { left: 30, right: 30, top: 50, bottom: 50, containLabel: true },
    xAxis: { ...xAxisBase(LABELS.n), type: "value", splitLine: { show: true, lineStyle: { color: GRID } } },
    yAxis: { type: "category", inverse: true, data: top.map(([t]) => t), axisLabel: { color: TEXT },
      axisLine: { lineStyle: { color: AXIS } }, axisTick: { show: false } },
    series: [{
      type: "bar", barWidth: "60%", itemStyle: { color: OLIM }, data: top.map(([, n]) => n),
      label: { show: true, position: "right", color: TEXT, formatter: (p: unknown) => (p as { value: number }).value.toLocaleString("he-IL") },
    }],
  } as EChartsOption;
}
