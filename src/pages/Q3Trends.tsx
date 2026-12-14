// שאלת משנה 3: שינויים בהיקף העלייה ובהרכב העולים לאורך זמן, סביב אירועים עולמיים.
// אחראית: נטע. העבודה בקובץ הזה בלבד.
//
// החלטות העיצוב (פירוט ונימוקים בדו"ח, פרק 3):
// 1. סקירה (Overview): עמודות של מספר העולים בכל חודש, 2015-2025, עם קווי אירוע.
//    כשנבחרת ארץ, החלק שלה צבוע ויושב על קו הבסיס (אורך מיושר), ושאר העולים באפור מעליו.
// 2. בחירת תקופה (Brushing): גרירה על ציר הזמן בוחרת תקופה, ומושווית לתקופה שלפניה באותו אורך.
//    כפתורי אירוע בוחרים 12 חודשים מהאירוע מול 12 החודשים שלפניו.
// 3. תרשים משקולות (Dumbbell): שיעור כל ארץ מכלל העולים בשתי התקופות, על ציר משותף.
//    לחיצה על ארץ מדגישה אותה בציר הזמן ומציגה את פירמידת הגיל שלה (Linking).
// 4. פירמידת גיל ומין: עמודות מלאות לתקופה שנבחרה, ומסגרת כהה לתקופה שלפניה.
import { useMemo, useRef, useState } from "react";
import type { EChartsOption } from "echarts";
import { Button, ToggleButton, ToggleButtonGroup } from "@mui/material";
import QuestionPage from "../components/QuestionPage";
import { FilterSection } from "../components/Filters";
import Chart from "../components/Chart";
import { baseOption, xAxisBase, yAxisBase, CATEGORICAL, MUTED, GRID, OTHER_LABEL } from "../lib/theme";
import { EVENTS, LABELS } from "../lib/constants";
import type { Oleh } from "../lib/types";

const QUESTION =
  "כיצד השתנה היקף העלייה מכל ארץ מוצא בשנים 2015-2025, ומה השתנה בהרכב העולים ובדפוסי הקליטה סביב אירועים עולמיים מרכזיים?";

const FIRST_YEAR = 2015;
const N_MONTHS = 11 * 12; // ינואר 2015 עד דצמבר 2025
const TOP = 10; // מספר הארצות (או האזורים) בתרשים המשקולות
const ALL = "כלל העולים";
const SELECTED = CATEGORICAL[0]; // התקופה שנבחרה והארץ שנבחרה: כחול
const BEFORE = "#52606D"; // התקופה שלפני: אפור כהה
const PERIOD_FILL = "rgba(0,114,178,0.10)";
const BEFORE_FILL = "rgba(82,96,109,0.10)";

/** אינדקס חודש: 0 = ינואר 2015. */
const monthIndex = (year: number, month: number) => (year - FIRST_YEAR) * 12 + (month - 1);
const MONTHS_HE = ["ינו׳", "פבר׳", "מרץ", "אפר׳", "מאי", "יוני", "יולי", "אוג׳", "ספט׳", "אוק׳", "נוב׳", "דצמ׳"];
const monthLabel = (i: number) => `${MONTHS_HE[i % 12]} ${FIRST_YEAR + Math.floor(i / 12)}`;
const axisLabels = Array.from({ length: N_MONTHS }, (_, i) => `${FIRST_YEAR + Math.floor(i / 12)}-${String((i % 12) + 1).padStart(2, "0")}`);

type Range = [number, number]; // אינדקסי חודש, כולל שני הקצוות
type Unit = "country" | "subcont";

/** התקופה שלפני: אותו אורך, צמודה לתחילת התקופה שנבחרה. */
function before(r: Range): Range | null {
  const len = r[1] - r[0] + 1;
  return r[0] - len < 0 ? null : [r[0] - len, r[0] - 1];
}

/** 12 חודשים מחודש האירוע ואילך (או עד סוף הנתונים). */
function eventRange(e: (typeof EVENTS)[number]): Range {
  const s = monthIndex(e.year, e.month);
  return [s, Math.min(s + 11, N_MONTHS - 1)];
}

export default function Q3Trends() {
  const [range, setRange] = useState<Range>(eventRange(EVENTS[1])); // ברירת מחדל: המלחמה בין רוסיה לאוקראינה
  const [unit, setUnit] = useState<Unit>("country");
  const [selected, setSelected] = useState<string>(ALL);

  const chooseUnit = (u: Unit) => {
    setUnit(u);
    setSelected(ALL); // ארץ ואזור הם רשימות שונות
  };

  const extra = (
    <>
      <FilterSection title="תקופה להשוואה">
        {EVENTS.map((e) => {
          const r = eventRange(e);
          const active = r[0] === range[0] && r[1] === range[1];
          return (
            <Button key={e.label} fullWidth size="small" variant={active ? "contained" : "outlined"}
              onClick={() => setRange(r)} sx={{ mb: 0.75, justifyContent: "flex-start" }}>
              {e.label}
            </Button>
          );
        })}
        <div style={{ fontSize: "0.8rem", color: "#52606D" }}>
          או גררו על ציר הזמן כדי לבחור תקופה אחרת.
        </div>
      </FilterSection>
      <FilterSection title="השוואה לפי">
        <ToggleButtonGroup exclusive fullWidth size="small" color="primary" value={unit}
          onChange={(_, v: Unit | null) => v && chooseUnit(v)}>
          <ToggleButton value="country">{LABELS.country}</ToggleButton>
          <ToggleButton value="subcont">{LABELS.subcont}</ToggleButton>
        </ToggleButtonGroup>
      </FilterSection>
    </>
  );

  return (
    <QuestionPage title="שינויים לאורך זמן: היקף העלייה והרכב העולים" question={QUESTION} hideYears extraFilters={extra}>
      {(rows) => (
        <Q3Charts rows={rows} range={range} onRange={setRange} unit={unit} selected={selected} onSelect={setSelected} />
      )}
    </QuestionPage>
  );
}

function Q3Charts({ rows, range, onRange, unit, selected, onSelect }: {
  rows: Oleh[];
  range: Range;
  onRange: (r: Range) => void;
  unit: Unit;
  selected: string;
  onSelect: (s: string) => void;
}) {
  const key = (r: Oleh) => (unit === "country" ? r.country : r.subcont);
  const ref = before(range);

  // מספר העולים בכל חודש: כולם, ומתוכם הקבוצה שנבחרה
  const monthly = useMemo(() => {
    const all = new Array(N_MONTHS).fill(0);
    const sel = new Array(N_MONTHS).fill(0);
    for (const r of rows) {
      const i = monthIndex(r.year, r.month);
      all[i]++;
      if (selected !== ALL && key(r) === selected) sel[i]++;
    }
    return { all, sel };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows, selected, unit]);

  const inRange = (r: Oleh, g: Range | null) => {
    if (!g) return false;
    const i = monthIndex(r.year, r.month);
    return i >= g[0] && i <= g[1];
  };
  const now = useMemo(() => rows.filter((r) => inRange(r, range)), [rows, range]);
  const prev = useMemo(() => rows.filter((r) => inRange(r, ref)), [rows, ref?.[0], ref?.[1]]);

  const dumbbell = useMemo(() => buildDumbbell(now, prev, key), [now, prev, unit]);
  const groups = dumbbell.map((d) => d.name);
  // ארץ שנבחרה ונשרה מהרשימה (למשל אחרי מעבר תקופה) עדיין מודגשת בציר הזמן, אבל לא בתרשים המשקולות
  const pyramidRows = (rs: Oleh[]) => (selected === ALL ? rs : rs.filter((r) => key(r) === selected));

  const label = (g: Range) => `${monthLabel(g[0])} עד ${monthLabel(g[1])}`;
  const nowLabel = label(range);
  const prevLabel = ref ? label(ref) : "";

  const onBrush = (p: unknown) => {
    const areas = (p as { areas?: { coordRange?: [number, number] }[] }).areas;
    const c = areas?.[0]?.coordRange;
    if (!c) return;
    const a = Math.max(0, Math.round(Math.min(c[0], c[1])));
    const b = Math.min(N_MONTHS - 1, Math.round(Math.max(c[0], c[1])));
    if (b >= a) onRange([a, b]);
  };
  // אחרי כל ציור מחדש (notMerge) מצב הגרירה מתאפס. לכן אחרי כל שינוי בתרשים מפעילים אותו שוב, פעם אחת,
  // כשהציור מסתיים, כדי שאפשר יהיה לגרור בלי ללחוץ על כפתור. (echarts-for-react מעביר את מופע התרשים כפרמטר שני.)
  // מסמנים כבר בזמן הרינדור (ולא ב-useEffect), כי אירוע הסיום של התרשים יכול להגיע לפני ה-useEffect
  const brushPending = useRef(true);
  const lastDraw = useRef<unknown[]>([]);
  const draw = [range[0], range[1], selected, unit, rows];
  if (draw.some((v, i) => v !== lastDraw.current[i])) {
    lastDraw.current = draw;
    brushPending.current = true;
  }
  const onFinished = (_: unknown, chart?: unknown) => {
    if (!brushPending.current || !chart) return;
    brushPending.current = false;
    (chart as { dispatchAction: (a: object) => void }).dispatchAction({
      type: "takeGlobalCursor", key: "brush", brushOption: { brushType: "lineX", brushMode: "single" },
    });
  };

  const onDumbbellClick = (p: unknown) => {
    const name = (p as { name?: string }).name;
    if (!name || name === OTHER_LABEL) return;
    onSelect(name === selected ? ALL : name);
  };

  const unitName = unit === "country" ? "ארץ" : "אזור";
  const selName = selected === ALL ? ALL : `עולי ${selected}`;

  return (
    <>
      <Chart
        option={timelineOption(monthly.all, monthly.sel, selected, range, ref)}
        height={420}
        onEvents={{ brushEnd: onBrush, finished: onFinished }}
        caption={
          `מספר העולים בכל חודש. רקע כחול: התקופה שנבחרה (${nowLabel}), רקע אפור: התקופה שלפניה באותו אורך` +
          (ref ? ` (${prevLabel})` : ", שאין לה נתונים כי התקופה מתחילה ב-2015") +
          `. גררו על התרשים כדי לבחור תקופה. ` +
          (selected === ALL
            ? `לחצו על ${unitName} בתרשים שמתחת כדי לראות את העולים ממנה לאורך זמן.`
            : `בכחול: ${selName}, על קו הבסיס. באפור: שאר העולים.`)
        }
      />
      {ref ? (
        <>
          <Chart
            option={dumbbellOption(dumbbell, selected, unit, nowLabel, prevLabel)}
            height={110 + groups.length * 34}
            onEvents={{ click: onDumbbellClick }}
            caption={
              `חלקה של כל ${unitName} מכלל העולים: עיגול כחול לתקופה שנבחרה, עיגול אפור חלול לתקופה שלפניה. ` +
              `הקו מראה את גודל השינוי ואת כיוונו. מוצגות ${TOP} ה${unit === "country" ? "ארצות" : "אזורים"} הגדולים בשתי התקופות יחד. ` +
              `לחצו על ${unitName} כדי להדגיש אותה בציר הזמן ולראות את הרכב הגיל והמין שלה.`
            }
          />
          <Chart
            option={pyramidOption(pyramidRows(now), pyramidRows(prev), selName, nowLabel, prevLabel)}
            height={520}
            caption={
              `התפלגות הגיל והמין של ${selName}, באחוזים מכלל העולים בכל תקופה. ` +
              `עמודות כחולות: התקופה שנבחרה (${pyramidRows(now).length.toLocaleString("he-IL")} עולים). ` +
              `מסגרת אפורה: התקופה שלפניה (${pyramidRows(prev).length.toLocaleString("he-IL")} עולים). ` +
              `שימו לב: תקופה עם מעט עולים מראה התפלגות פחות יציבה.`
            }
          />
        </>
      ) : (
        <div className="alert">התקופה שנבחרה מתחילה בתחילת הנתונים, ולכן אין תקופה קודמת להשוואה. בחרו תקופה מאוחרת יותר.</div>
      )}
    </>
  );
}

// ---------- ציר הזמן ----------

function timelineOption(all: number[], sel: number[], selected: string, range: Range, ref: Range | null): EChartsOption {
  const rest = all.map((n, i) => n - sel[i]);
  // על ציר קטגוריות ECharts מקבל כאן את אינדקס החודש. תוויות האירועים מדורגות בגובה כדי שלא יעלו זו על זו.
  const eventLines = EVENTS.map((e, i) => ({
    // גרשיים עבריים (״) במקום מירכאות, כי ב-SVG המירכאות הרגילות קופצות לצד הלא נכון של הטקסט
    name: e.label.replace(/"/g, "״"), xAxis: monthIndex(e.year, e.month), label: { distance: 4 + (i % 2) * 16 },
  }));
  // רקע התקופות: עמודה ברוחב מלא על ציר Y נסתר (0-1), מאחורי עמודות הנתונים
  const band = (g: Range | null, color: string) => ({
    type: "bar" as const, yAxisIndex: 1, silent: true, barWidth: "100%", barGap: "-100%", z: 0,
    data: Array.from({ length: N_MONTHS }, (_, i) => (g && i >= g[0] && i <= g[1] ? 1 : 0)),
    itemStyle: { color }, emphasis: { disabled: true }, tooltip: { show: false },
  });

  const tooltip = (p: unknown) => {
    const arr = p as { dataIndex: number }[];
    if (!arr.length) return "";
    const i = arr[0].dataIndex;
    return `<b>${monthLabel(i)}</b><br/>${all[i].toLocaleString("he-IL")} עולים` +
      (selected !== ALL ? `<br/>מתוכם ${selected}: ${sel[i].toLocaleString("he-IL")}` : "");
  };

  return {
    ...baseOption(selected === ALL ? "מספר העולים בכל חודש, 2015-2025" : `מספר העולים בכל חודש, ומתוכם ${selected}`),
    legend: { show: selected !== ALL, bottom: 0, right: 10, data: [selected, "שאר העולים"] },
    tooltip: { ...baseOption("").tooltip, trigger: "axis", formatter: tooltip },
    grid: { left: 70, right: 30, top: 70, bottom: 70, containLabel: true },
    brush: { xAxisIndex: 0, brushType: "lineX", brushMode: "single", throttleType: "debounce", throttleDelay: 300,
      brushStyle: { color: "rgba(0,114,178,0.15)", borderColor: SELECTED }, outOfBrush: { colorAlpha: 1 } },
    toolbox: { show: false },
    xAxis: {
      ...xAxisBase("חודש העלייה"), type: "category", data: axisLabels,
      axisLabel: { color: "#1F2933", interval: (i: number) => i % 12 === 0, formatter: (v: string) => v.slice(0, 4) },
      axisTick: { alignWithLabel: true, interval: (i: number) => i % 12 === 0 },
    },
    yAxis: [{ ...yAxisBase(LABELS.n), type: "value" }, { type: "value", min: 0, max: 1, show: false }],
    series: [
      band(range, PERIOD_FILL),
      band(ref, BEFORE_FILL),
      {
        type: "bar", name: selected === ALL ? ALL : selected, stack: "n", barWidth: "75%", barGap: "-100%",
        data: selected === ALL ? all : sel,
        itemStyle: { color: selected === ALL ? "#7B8794" : SELECTED },
        markLine: {
          symbol: "none", silent: true,
          lineStyle: { type: "dashed", color: "#1F2933", width: 1 },
          label: { formatter: "{b}", color: "#1F2933", fontSize: 11, position: "end" },
          data: eventLines,
        },
      },
      ...(selected === ALL ? [] : [{
        type: "bar" as const, name: "שאר העולים", stack: "n", barWidth: "75%", barGap: "-100%", data: rest, itemStyle: { color: MUTED },
      }]),
    ],
  } as EChartsOption;
}

// ---------- תרשים המשקולות ----------

interface Bell {
  name: string;
  now: number; // שיעור בתקופה שנבחרה
  prev: number; // שיעור בתקופה שלפני
  nNow: number;
  nPrev: number;
}

function buildDumbbell(now: Oleh[], prev: Oleh[], key: (r: Oleh) => string): Bell[] {
  const count = (rs: Oleh[]) => {
    const m = new Map<string, number>();
    for (const r of rs) m.set(key(r), (m.get(key(r)) ?? 0) + 1);
    return m;
  };
  const a = count(now);
  const b = count(prev);
  const totA = now.length || 1;
  const totB = prev.length || 1;
  const names = [...new Set([...a.keys(), ...b.keys()])];
  const both = (k: string) => (a.get(k) ?? 0) / totA + (b.get(k) ?? 0) / totB;
  const top = names.sort((x, y) => both(y) - both(x)).slice(0, TOP);
  const bells = top.map((name) => ({
    name, nNow: a.get(name) ?? 0, nPrev: b.get(name) ?? 0,
    now: (a.get(name) ?? 0) / totA, prev: (b.get(name) ?? 0) / totB,
  }));
  if (names.length > TOP) {
    const nNow = now.length - bells.reduce((s, x) => s + x.nNow, 0);
    const nPrev = prev.length - bells.reduce((s, x) => s + x.nPrev, 0);
    bells.push({ name: OTHER_LABEL, nNow, nPrev, now: nNow / totA, prev: nPrev / totB });
  }
  return bells;
}

const pct = (x: number) => `${(x * 100).toFixed(1)}%`;

function dumbbellOption(bells: Bell[], selected: string, unit: Unit, nowLabel: string, prevLabel: string): EChartsOption {
  // ממוינים לפי השיעור בתקופה שנבחרה; "אחר" תמיד אחרון
  const sorted = [...bells.filter((b) => b.name !== OTHER_LABEL).sort((x, y) => y.now - x.now),
    ...bells.filter((b) => b.name === OTHER_LABEL)];
  const names = sorted.map((b) => b.name);
  const dim = (b: Bell) => selected !== ALL && b.name !== selected;
  const tooltip = (p: unknown) => {
    const b = sorted[(p as { dataIndex: number }).dataIndex];
    const diff = (b.now - b.prev) * 100;
    return `<b>${b.name}</b><br/>${nowLabel}: ${pct(b.now)} (${b.nNow.toLocaleString("he-IL")} עולים)<br/>` +
      `${prevLabel}: ${pct(b.prev)} (${b.nPrev.toLocaleString("he-IL")} עולים)<br/>` +
      `<b>שינוי: ${diff >= 0 ? "+" : ""}${diff.toFixed(1)} נקודות אחוז</b>`;
  };
  const point = (v: (b: Bell) => number) => sorted.map((b, i) => ({ name: b.name, value: [v(b) * 100, i] }));

  return {
    ...baseOption(`חלקה של כל ${unit === "country" ? "ארץ מוצא" : "אזור מוצא"} מכלל העולים: התקופה שנבחרה מול התקופה שלפניה`),
    legend: { bottom: 0, right: 10, data: ["התקופה שנבחרה", "התקופה שלפני"] },
    tooltip: { ...baseOption("").tooltip, trigger: "item", formatter: tooltip },
    grid: { left: 20, right: 30, top: 60, bottom: 80, containLabel: true },
    xAxis: { ...xAxisBase("אחוז מכלל העולים בתקופה"), type: "value", min: 0,
      axisLabel: { color: "#1F2933", formatter: "{value}%" }, splitLine: { show: true, lineStyle: { color: GRID } } },
    yAxis: { ...yAxisBase(""), type: "category", data: names, inverse: true, splitLine: { show: false },
      axisLabel: { color: "#1F2933", fontWeight: ((v: string) => (v === selected ? "bold" : "normal")) as never } },
    series: [
      {
        // הקו בין שתי התקופות: מקטע לכל שורה
        type: "custom", name: "שינוי", silent: true,
        renderItem: ((_: unknown, api: { value: (i: number) => number; coord: (v: number[]) => number[] }) => {
          const i = api.value(2);
          const a = api.coord([api.value(0), i]);
          const b = api.coord([api.value(1), i]);
          return { type: "line", shape: { x1: a[0], y1: a[1], x2: b[0], y2: b[1] },
            style: { stroke: dim(sorted[i]) ? GRID : "#9AA5B1", lineWidth: 3 } };
        }) as never,
        data: sorted.map((b, i) => [b.prev * 100, b.now * 100, i]),
        encode: { x: [0, 1], y: 2 },
        z: 1,
      },
      {
        type: "scatter", name: "התקופה שלפני", symbolSize: 12, z: 2,
        data: point((b) => b.prev).map((d, i) => ({ ...d,
          itemStyle: { color: "#FFFFFF", borderColor: BEFORE, borderWidth: 2, opacity: dim(sorted[i]) ? 0.3 : 1 } })),
        itemStyle: { color: "#FFFFFF", borderColor: BEFORE, borderWidth: 2 },
      },
      {
        type: "scatter", name: "התקופה שנבחרה", symbolSize: 13, z: 3,
        data: point((b) => b.now).map((d, i) => ({ ...d,
          itemStyle: { color: SELECTED, opacity: dim(sorted[i]) ? 0.3 : 1 } })),
        itemStyle: { color: SELECTED },
      },
    ],
  } as EChartsOption;
}

// ---------- פירמידת גיל ומין ----------

function pyramidOption(now: Oleh[], prev: Oleh[], who: string, nowLabel: string, prevLabel: string): EChartsOption {
  const bands = Array.from({ length: 17 }, (_, i) => i * 5);
  const bandLabel = (a: number) => (a === 80 ? "80 ומעלה" : `${a}-${a + 4}`);
  const shares = (rs: Oleh[], gender: string) => {
    const tot = rs.length || 1;
    const c = new Array(bands.length).fill(0);
    for (const r of rs) if (r.gender === gender) c[r.ageBand / 5]++;
    return c.map((n) => (n / tot) * 100);
  };
  const genders = ["זכר", "נקבה"];
  const sign = (g: string) => (g === "זכר" ? -1 : 1);
  const series = genders.flatMap((g) => [
    {
      type: "bar" as const, name: "התקופה שנבחרה", stack: undefined, barWidth: "70%",
      data: shares(now, g).map((v) => sign(g) * v),
      itemStyle: { color: SELECTED, opacity: 0.85 },
    },
    {
      type: "bar" as const, name: "התקופה שלפני", barGap: "-100%", barWidth: "70%",
      data: shares(prev, g).map((v) => sign(g) * v),
      itemStyle: { color: "transparent", borderColor: BEFORE, borderWidth: 1.5 },
    },
  ]);
  const max = Math.ceil(Math.max(...genders.flatMap((g) => [...shares(now, g), ...shares(prev, g)]), 1));

  return {
    ...baseOption(`גיל ומין בעת העלייה, ${who}`),
    legend: { bottom: 0, right: 10, data: ["התקופה שנבחרה", "התקופה שלפני"] },
    tooltip: {
      ...baseOption("").tooltip, trigger: "axis", axisPointer: { type: "shadow" },
      formatter: (p: unknown) => {
        const arr = p as { dataIndex: number; seriesIndex: number; value: number }[];
        const i = arr[0].dataIndex;
        const line = (si: number, txt: string) => {
          const v = arr.find((x) => x.seriesIndex === si)?.value ?? 0;
          return `${txt}: ${Math.abs(v).toFixed(1)}%`;
        };
        return `<b>גיל ${bandLabel(bands[i])}</b><br/>` +
          `גברים, ${line(0, nowLabel)}<br/>גברים, ${line(1, prevLabel)}<br/>` +
          `נשים, ${line(2, nowLabel)}<br/>נשים, ${line(3, prevLabel)}`;
      },
    },
    grid: { left: 70, right: 30, top: 70, bottom: 80, containLabel: true },
    xAxis: {
      ...xAxisBase("אחוז מכלל העולים בתקופה (שמאל: גברים, ימין: נשים)"), type: "value", min: -max, max,
      axisLabel: { color: "#1F2933", formatter: (v: number) => `${Math.abs(v)}%` },
      splitLine: { show: true, lineStyle: { color: GRID } },
    },
    yAxis: { ...yAxisBase(LABELS.ageBand), type: "category", data: bands.map(bandLabel), axisTick: { show: false },
      axisLine: { show: false } },
    graphic: [
      { type: "text", left: "18%", top: 40, style: { text: "גברים", fontSize: 13, fontWeight: "bold", fill: "#1F2933" } },
      { type: "text", right: "8%", top: 40, style: { text: "נשים", fontSize: 13, fontWeight: "bold", fill: "#1F2933" } },
    ],
    series,
  } as EChartsOption;
}
