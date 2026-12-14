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
// 4. פירמידת גיל ומין: עמודה כהה לתקופה שנבחרה ועמודה בהירה לתקופה שלפניה, זו לצד זו.
//
// שפת הצבעים של העמוד (שני כללים בלבד):
// א. גוון = אזור מוצא (6 גוונים מפלטת Okabe-Ito, בטוחה לעיוורון צבעים). ארצות באותו אזור מקבלות
//    גוונים של אותו צבע, מהכהה (הארץ הגדולה באזור) לבהיר. כך הקבוצה נראית כמשפחה אחת (Similarity).
// ב. בהירות = תקופה: צבע מלא לתקופה שנבחרה, אותו צבע בגוון בהיר לתקופה שלפניה, בכל התרשימים.
import { useMemo, useRef, useState } from "react";
import type { EChartsOption } from "echarts";
import { Button, ToggleButton, ToggleButtonGroup } from "@mui/material";
import QuestionPage from "../components/QuestionPage";
import { FilterSection } from "../components/Filters";
import Chart from "../components/Chart";
import { baseOption, xAxisBase, yAxisBase, MUTED, GRID, OTHER_LABEL, OTHER_COLOR, TEXT } from "../lib/theme";
import { LABELS } from "../lib/constants";
import type { Oleh } from "../lib/types";

const QUESTION =
  "כיצד השתנה היקף העלייה מכל ארץ מוצא בשנים 2015-2025, ומה השתנה בהרכב העולים ובדפוסי הקליטה סביב אירועים עולמיים מרכזיים?";

const FIRST_YEAR = 2015;
const N_MONTHS = 11 * 12; // ינואר 2015 עד דצמבר 2025
const TOP = 10; // מספר הארצות (או האזורים) בתרשים המשקולות
const ALL = "כלל העולים";
const NEUTRAL = "#5B4B9E"; // כלל העולים (בלי ארץ נבחרת): סגול-כחול, צבע שאינו שייך לאף אזור
const PERIOD_FILL = "rgba(31,41,51,0.11)"; // רקע התקופה שנבחרה: כהה יותר
const BEFORE_FILL = "rgba(31,41,51,0.04)"; // רקע התקופה שלפני: בהיר יותר
const LIGHT = 0.62; // כמה להבהיר את הצבע עבור התקופה שלפני

// ---------- שפת הצבעים ----------

interface Region { name: string; hue: string; subs: string[] }
const REGIONS: Region[] = [
  { name: "מזרח אירופה", hue: "#0072B2", subs: ["מזרח אירופה"] },
  { name: "מערב אירופה", hue: "#E69F00", subs: ["מערב אירופה"] },
  { name: "צפון אמריקה", hue: "#009E73", subs: ["צפון אמריקה"] },
  { name: "דרום אמריקה", hue: "#CC79A7", subs: ["דרום אמריקה"] },
  { name: "אפריקה", hue: "#D55E00", subs: ["שאר אפריקה", "ארצות ערב אפריקה"] },
  { name: "אסיה, אוקיאניה ואחרות", hue: "#7B8794", subs: [] }, // כל השאר
];
const regionOf = (subcont: string) => REGIONS.find((g) => g.subs.includes(subcont)) ?? REGIONS[REGIONS.length - 1];

/** מערבב צבע עם לבן: t=0 הצבע עצמו, t=1 לבן. */
function tint(hex: string, t: number): string {
  const n = parseInt(hex.slice(1), 16);
  const c = [n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.round(v + (255 - v) * t));
  return `#${c.map((v) => v.toString(16).padStart(2, "0")).join("")}`;
}
// גוונים בתוך אזור: הארץ הגדולה בצבע המלא, והבאות בהירות יותר (עד 4 רמות שאפשר להבחין ביניהן)
const SHADES = [0, 0.28, 0.48, 0.64];

interface Palette {
  color: (name: string) => string; // גוון הארץ או האזור
  region: (name: string) => Region; // האזור שאליו שייכים
}

/** בונה את מפת הצבעים: לכל אזור גוון, ולארצות שבו גוונים לפי הגודל. */
function buildPalette(rows: Oleh[], unit: Unit): Palette {
  const count = new Map<string, number>();
  const subOf = new Map<string, string>();
  for (const r of rows) {
    const k = unit === "country" ? r.country : r.subcont;
    count.set(k, (count.get(k) ?? 0) + 1);
    subOf.set(k, r.subcont);
  }
  const region = (k: string) => regionOf(subOf.get(k) ?? "");
  const rank = new Map<Region, number>();
  const colors = new Map<string, string>();
  for (const k of [...count.keys()].sort((a, b) => count.get(b)! - count.get(a)!)) {
    const g = region(k);
    const i = rank.get(g) ?? 0;
    rank.set(g, i + 1);
    colors.set(k, tint(g.hue, SHADES[Math.min(i, SHADES.length - 1)]));
  }
  return {
    color: (k) => (k === OTHER_LABEL ? OTHER_COLOR : colors.get(k) ?? REGIONS[REGIONS.length - 1].hue),
    region,
  };
}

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

// אירועים משמעותיים לעמוד הזה, מתוך data/events.csv (העמודה id). נבחרו אירועים חד-פעמיים שיכולים להשפיע
// על העלייה (מלחמות, מגפה, מבצעי עלייה), בלי האירועים החוזרים (חגים וחופשות). הרשימה המשותפת EVENTS לא שונתה.
interface Q3Event { id: string; label: string; short: string; group: string; year: number; month: number }
const Q3_EVENTS: Q3Event[] = [
  { id: "paris_attacks", label: "פיגועי נובמבר 2015 בפריז", short: "פיגועי פריז", group: "אירועים בעולם", year: 2015, month: 11 },
  { id: "covid_2020", label: "מגפת הקורונה", short: "קורונה", group: "אירועים בעולם", year: 2020, month: 3 },
  { id: "ukraine_invasion", label: "המלחמה בין רוסיה לאוקראינה", short: "רוסיה-אוקראינה", group: "אירועים בעולם", year: 2022, month: 2 },
  { id: "russia_mobilization", label: "גיוס חלקי ברוסיה", short: "גיוס ברוסיה", group: "אירועים בעולם", year: 2022, month: 9 },
  { id: "guardian_of_walls", label: "מבצע שומר החומות", short: "שומר החומות", group: "מלחמות בישראל", year: 2021, month: 5 },
  { id: "swords_of_iron", label: 'מלחמת "חרבות ברזל"', short: "חרבות ברזל", group: "מלחמות בישראל", year: 2023, month: 10 },
  { id: "twelve_day_war", label: "מלחמת 12 הימים עם איראן", short: "12 הימים", group: "מלחמות בישראל", year: 2025, month: 6 },
  { id: "tzur_israel_1", label: "מבצע צור ישראל (עליית יהודי אתיופיה)", short: "צור ישראל", group: "מבצעי עלייה", year: 2020, month: 12 },
];
const EVENT_GROUPS = ["אירועים בעולם", "מלחמות בישראל", "מבצעי עלייה"];

/** 12 חודשים מחודש האירוע ואילך (או עד סוף הנתונים). */
function eventRange(e: { year: number; month: number }): Range {
  const s = monthIndex(e.year, e.month);
  return [s, Math.min(s + 11, N_MONTHS - 1)];
}

export default function Q3Trends() {
  const [range, setRange] = useState<Range>(eventRange(Q3_EVENTS.find((e) => e.id === "ukraine_invasion")!)); // ברירת מחדל: המלחמה בין רוסיה לאוקראינה
  const [unit, setUnit] = useState<Unit>("country");
  const [selected, setSelected] = useState<string>(ALL);

  const chooseUnit = (u: Unit) => {
    setUnit(u);
    setSelected(ALL); // ארץ ואזור הם רשימות שונות
  };

  const extra = (
    <>
      <FilterSection title="תקופה להשוואה">
        {EVENT_GROUPS.map((g) => (
          <div key={g} style={{ marginBottom: "0.4rem" }}>
            <div style={{ fontSize: "0.78rem", color: "#52606D", margin: "0.2rem 0" }}>{g}</div>
            {Q3_EVENTS.filter((e) => e.group === g).sort((a, b) => a.year - b.year || a.month - b.month).map((e) => {
              const r = eventRange(e);
              const active = r[0] === range[0] && r[1] === range[1];
              return (
                <Button key={e.id} fullWidth size="small" variant={active ? "contained" : "outlined"}
                  onClick={() => setRange(r)} sx={{ mb: 0.5, justifyContent: "space-between", textAlign: "right" }}>
                  <span>{e.label}</span>
                  <span style={{ opacity: 0.75, fontSize: "0.75rem", marginInlineStart: 6, whiteSpace: "nowrap" }}>
                    {monthLabel(monthIndex(e.year, e.month))}
                  </span>
                </Button>
              );
            })}
          </div>
        ))}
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
  const pal = useMemo(() => buildPalette(rows, unit), [rows, unit]);

  // מספר העולים בכל חודש: לפי אזור (לתצוגת כלל העולים), ומתוכם הקבוצה שנבחרה
  const monthly = useMemo(() => {
    const all = new Array(N_MONTHS).fill(0);
    const sel = new Array(N_MONTHS).fill(0);
    const byRegion = new Map<Region, number[]>(REGIONS.map((g) => [g, new Array(N_MONTHS).fill(0)]));
    for (const r of rows) {
      const i = monthIndex(r.year, r.month);
      all[i]++;
      byRegion.get(regionOf(r.subcont))![i]++;
      if (selected !== ALL && key(r) === selected) sel[i]++;
    }
    return { all, sel, byRegion };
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
  const selColor = selected === ALL ? NEUTRAL : pal.color(selected);
  const nNow = pyramidRows(now).length;
  const nPrev = pyramidRows(prev).length;

  return (
    <>
      <HowTo unitName={unitName} />
      <ColorKey />

      <h2 style={h2Style}>1. מתי עלו? היקף העלייה בכל חודש</h2>
      <Chart
        option={timelineOption(monthly.all, monthly.sel, monthly.byRegion, selected, pal.color(selected), unit, range, ref)}
        height={440}
        onEvents={{ brushEnd: onBrush, finished: onFinished }}
        caption={
          (selected === ALL
            ? (unit === "subcont" ? "כל עמודה היא חודש, והיא מחולקת לפי אזור המוצא של העולים. " : "כל עמודה היא מספר העולים בחודש אחד. ")
            : `בצבע: ${selName}, על קו הבסיס כדי שיהיה קל להשוות את הגובה. באפור: שאר העולים. `) +
          `הרקע הכהה הוא התקופה שנבחרה (${nowLabel}), והרקע הבהיר הוא התקופה שלפניה באותו אורך` +
          (ref ? ` (${prevLabel})` : ", שאין לה נתונים כי התקופה מתחילה ב-2015") +
          ". גררו על התרשים כדי לבחור תקופה אחרת. הקווים המקווקווים מסמנים אירועים."
        }
      />
      {ref ? (
        <>
          <Summary now={now.length} prev={prev.length} bells={dumbbell} pal={pal} />

          <h2 style={h2Style}>2. מאיפה עלו? חלקה של כל {unitName} לפני ואחרי</h2>
          <Chart
            option={dumbbellOption(dumbbell, selected, unit, nowLabel, prevLabel, pal)}
            height={120 + groups.length * 36}
            onEvents={{ click: onDumbbellClick }}
            caption={
              `כל שורה היא ${unitName}, בצבע של אזור המוצא שלה. העיגול הבהיר הוא התקופה שלפני, העיגול המלא הוא התקופה שנבחרה, ` +
              `והקו ביניהם מראה כמה החלק השתנה ולאיזה כיוון. המספר בקצה השורה הוא השינוי בנקודות אחוז. מוצגות ${TOP} ה${unit === "country" ? "ארצות" : "אזורים"} הגדולים בשתי התקופות יחד. ` +
              `לחצו על ${unitName} כדי להדגיש אותה בציר הזמן ולראות את הגיל והמין של העולים ממנה. לחיצה נוספת מבטלת את הבחירה.`
            }
          />

          <h2 style={h2Style}>3. מי עלה? גיל ומין, {selName}</h2>
          <Chart
            option={pyramidOption(pyramidRows(now), pyramidRows(prev), selName, nowLabel, prevLabel, selColor)}
            height={540}
            caption={
              `התפלגות הגיל והמין של ${selName}, באחוזים מכלל העולים בכל תקופה. גברים משמאל ונשים מימין. ` +
              `בכל קבוצת גיל, העמודה הכהה היא התקופה שנבחרה (${nNow.toLocaleString("he-IL")} עולים) ` +
              `והעמודה הבהירה היא התקופה שלפניה (${nPrev.toLocaleString("he-IL")} עולים). ` +
              `שימו לב: בתקופה עם מעט עולים ההתפלגות פחות יציבה.`
            }
          />
        </>
      ) : (
        <div className="alert">התקופה שנבחרה מתחילה בתחילת הנתונים, ולכן אין תקופה קודמת להשוואה. בחרו תקופה מאוחרת יותר.</div>
      )}
    </>
  );
}

// ---------- הסברים מעל התרשימים ----------

const h2Style = { fontSize: "1.2rem", marginTop: "1.75rem" };

/** שלושה צעדים: איך משתמשים בעמוד. */
function HowTo({ unitName }: { unitName: string }) {
  const steps = [
    "בוחרים תקופה: כפתור אירוע בצד, או גרירה על ציר הזמן.",
    "משווים: מה השתנה בחלקה של כל " + unitName + " לעומת התקופה שלפני.",
    "לוחצים על " + unitName + " כדי לראות אותה לאורך זמן ואת הגיל והמין של העולים ממנה.",
  ];
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "0.75rem", margin: "0.75rem 0 1rem" }}>
      {steps.map((t, i) => (
        <div key={i} style={{ display: "flex", gap: "0.6rem", alignItems: "flex-start", background: "#F3F5F7", borderRadius: 8, padding: "0.6rem 0.75rem" }}>
          <span style={{ flex: "0 0 auto", width: 26, height: 26, borderRadius: 13, background: TEXT, color: "#fff",
            display: "inline-flex", alignItems: "center", justifyContent: "center", fontWeight: 700 }}>{i + 1}</span>
          <span style={{ fontSize: "0.92rem", lineHeight: 1.45 }}>{t}</span>
        </div>
      ))}
    </div>
  );
}

/** מקרא הצבעים של כל העמוד: גוון לכל אזור, גוונים שלו לארצות, ובהירות לתקופה. */
function ColorKey() {
  return (
    <div style={{ border: "1px solid #E4E7EB", borderRadius: 8, padding: "0.6rem 0.9rem", fontSize: "0.88rem" }}>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem 1.2rem", alignItems: "center" }}>
        <strong>צבע = אזור מוצא:</strong>
        {REGIONS.map((g) => (
          <span key={g.name} style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
            <span style={{ display: "inline-flex" }}>
              {SHADES.map((t) => (
                <span key={t} style={{ width: 11, height: 14, background: tint(g.hue, t) }} />
              ))}
            </span>
            {g.name}
          </span>
        ))}
      </div>
      <div style={{ color: "#52606D", marginTop: 4 }}>
        ארצות מאותו אזור מקבלות גוונים של אותו צבע: הכהה ביותר לארץ הגדולה באזור. בכל התרשימים, צבע מלא הוא התקופה שנבחרה
        וצבע בהיר הוא התקופה שלפניה.
      </div>
    </div>
  );
}

/** מספרים מרכזיים על ההשוואה בין שתי התקופות. */
function Summary({ now, prev, bells, pal }: { now: number; prev: number; bells: Bell[]; pal: Palette }) {
  const change = prev ? (now / prev - 1) * 100 : 0;
  const real = bells.filter((b) => b.name !== OTHER_LABEL);
  const up = [...real].sort((a, b) => (b.now - b.prev) - (a.now - a.prev))[0];
  const down = [...real].sort((a, b) => (a.now - a.prev) - (b.now - b.prev))[0];
  const pp = (b: Bell) => {
    const d = (b.now - b.prev) * 100;
    return `${d >= 0 ? "+" : "−"}${Math.abs(d).toFixed(1)} נק׳ אחוז`;
  };
  const card = (title: string, value: string, sub: string, color: string) => (
    <div style={{ borderTop: `4px solid ${color}`, background: "#F8F9FA", borderRadius: 6, padding: "0.55rem 0.75rem" }}>
      <div style={{ color: "#52606D", fontSize: "0.85rem" }}>{title}</div>
      <div style={{ fontSize: "1.45rem", fontWeight: 700, color: TEXT }}>{value}</div>
      <div style={{ color: "#52606D", fontSize: "0.82rem" }}>{sub}</div>
    </div>
  );
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "0.75rem", margin: "0.25rem 0 0.5rem" }}>
      {card("עולים בתקופה שנבחרה", now.toLocaleString("he-IL"), `לעומת ${prev.toLocaleString("he-IL")} בתקופה שלפני`, NEUTRAL)}
      {card("שינוי בהיקף העלייה", `${change >= 0 ? "+" : "−"}${Math.abs(change).toFixed(0)}%`,
        change >= 0 ? "יותר עולים מבתקופה שלפני" : "פחות עולים מבתקופה שלפני", NEUTRAL)}
      {up && card("החלק שגדל הכי הרבה", up.name, pp(up), pal.region(up.name).hue)}
      {down && card("החלק שקטן הכי הרבה", down.name, pp(down), pal.region(down.name).hue)}
    </div>
  );
}

// ---------- ציר הזמן ----------

function timelineOption(all: number[], sel: number[], byRegion: Map<Region, number[]>, selected: string, selColor: string, unit: Unit,
  range: Range, ref: Range | null): EChartsOption {
  const rest = all.map((n, i) => n - sel[i]);
  // על ציר קטגוריות ECharts מקבל כאן את אינדקס החודש. תוויות האירועים מדורגות בגובה כדי שלא יעלו זו על זו.
  // שמות קצרים, ממוינים לפי תאריך ומדורגים בשלוש רמות גובה
  const eventLines = [...Q3_EVENTS].sort((a, b) => monthIndex(a.year, a.month) - monthIndex(b.year, b.month)).map((e, i) => ({
    name: e.short, xAxis: monthIndex(e.year, e.month), label: { distance: 4 + (i % 3) * 15 },
  }));
  // רקע התקופות: עמודה ברוחב מלא על ציר Y נסתר (0-1), מאחורי עמודות הנתונים
  const band = (g: Range | null, color: string) => ({
    type: "bar" as const, yAxisIndex: 1, silent: true, barWidth: "100%", barGap: "-100%", z: 0,
    data: Array.from({ length: N_MONTHS }, (_, i) => (g && i >= g[0] && i <= g[1] ? 1 : 0)),
    itemStyle: { color }, emphasis: { disabled: true }, tooltip: { show: false },
  });

  const regions = [...byRegion.entries()];
  const tooltip = (p: unknown) => {
    const arr = p as { dataIndex: number }[];
    if (!arr.length) return "";
    const i = arr[0].dataIndex;
    let html = `<b>${monthLabel(i)}</b><br/>${all[i].toLocaleString("he-IL")} עולים`;
    if (selected !== ALL) return html + `<br/>מתוכם ${selected}: <b>${sel[i].toLocaleString("he-IL")}</b>`;
    if (unit !== "subcont") return html;
    for (const [g, v] of [...regions].reverse()) {
      if (v[i]) html += `<br/><span style="color:${g.hue}">■</span> ${g.name}: ${v[i].toLocaleString("he-IL")}`;
    }
    return html;
  };

  const eventMark = {
    symbol: "none", silent: true,
    lineStyle: { type: "dashed" as const, color: TEXT, width: 1 },
    label: { formatter: "{b}", color: TEXT, fontSize: 11, position: "end" as const },
    data: eventLines,
  };
  const dataBar = { type: "bar" as const, stack: "n", barWidth: "78%", barGap: "-100%" };
  // בהשוואה לפי ארצות: עמודה אחת בצבע של כלל העולים, בלי מקרא של אזורים. בהשוואה לפי אזורים: חלוקה לפי אזור.
  const byRegionView = selected === ALL && unit === "subcont";
  const dataSeries = selected === ALL && !byRegionView
    ? [{ ...dataBar, name: ALL, data: all, itemStyle: { color: NEUTRAL }, markLine: eventMark }]
    : byRegionView
    ? regions.map(([g, v], k) => ({ ...dataBar, name: g.name, data: v, itemStyle: { color: g.hue },
        ...(k === 0 ? { markLine: eventMark } : {}) }))
    : [
        { ...dataBar, name: selected, data: sel, itemStyle: { color: selColor }, markLine: eventMark },
        { ...dataBar, name: "שאר העולים", data: rest, itemStyle: { color: MUTED } },
      ];

  return {
    ...baseOption(byRegionView ? "מספר העולים בכל חודש לפי אזור מוצא, 2015-2025" : selected === ALL ? "מספר העולים בכל חודש, 2015-2025" : `מספר העולים בכל חודש, ומתוכם ${selected}`),
    legend: { show: selected !== ALL || byRegionView, bottom: 0, right: 10, data: dataSeries.map((s) => s.name), textStyle: { color: TEXT }, itemWidth: 14, itemHeight: 10 },
    tooltip: { ...baseOption("").tooltip, trigger: "axis", formatter: tooltip, axisPointer: { type: "shadow" } },
    grid: { left: 70, right: 30, top: 92, bottom: 70, containLabel: true },
    brush: { xAxisIndex: 0, brushType: "lineX", brushMode: "single", throttleType: "debounce", throttleDelay: 300,
      brushStyle: { color: "rgba(31,41,51,0.12)", borderColor: TEXT }, outOfBrush: { colorAlpha: 1 } },
    toolbox: { show: false },
    xAxis: {
      ...xAxisBase("חודש העלייה"), type: "category", data: axisLabels,
      axisLabel: { color: TEXT, interval: (i: number) => i % 12 === 0, formatter: (v: string) => v.slice(0, 4) },
      axisTick: { alignWithLabel: true, interval: (i: number) => i % 12 === 0 },
    },
    yAxis: [{ ...yAxisBase(LABELS.n), type: "value" }, { type: "value", min: 0, max: 1, show: false }],
    series: [band(range, PERIOD_FILL), band(ref, BEFORE_FILL), ...dataSeries],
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

function dumbbellOption(bells: Bell[], selected: string, unit: Unit, nowLabel: string, prevLabel: string,
  pal: Palette): EChartsOption {
  // ממוינים לפי השיעור בתקופה שנבחרה; "אחר" תמיד אחרון
  const sorted = [...bells.filter((b) => b.name !== OTHER_LABEL).sort((x, y) => y.now - x.now),
    ...bells.filter((b) => b.name === OTHER_LABEL)];
  const names = sorted.map((b) => b.name);
  const dim = (b: Bell) => selected !== ALL && b.name !== selected;
  const hue = (b: Bell) => (b.name === OTHER_LABEL ? "#7B8794" : pal.color(b.name));
  const tooltip = (p: unknown) => {
    const b = sorted[(p as { dataIndex: number }).dataIndex];
    const diff = (b.now - b.prev) * 100;
    return `<b>${b.name}</b><br/>${nowLabel}: ${pct(b.now)} (${b.nNow.toLocaleString("he-IL")} עולים)<br/>` +
      `${prevLabel}: ${pct(b.prev)} (${b.nPrev.toLocaleString("he-IL")} עולים)<br/>` +
      `<b>שינוי: ${diff >= 0 ? "+" : ""}${diff.toFixed(1)} נקודות אחוז</b>`;
  };
  // גודל השינוי (בנקודות אחוז) כתוב מימין לעיגול הימני בכל שורה, כדי שלא יעלה על הקו או על שמות השורות
  const changeLabel = (b: Bell, show: boolean) => {
    const d = (b.now - b.prev) * 100;
    return { show, position: "right" as const, distance: 9, fontSize: 11, fontWeight: "bold" as const,
      color: d >= 0 ? TEXT : "#52606D", opacity: dim(b) ? 0.3 : 1,
      formatter: `${d >= 0 ? "+" : "−"}${Math.abs(d).toFixed(1)}` };
  };
  const point = (v: (b: Bell) => number) => sorted.map((b, i) => ({ name: b.name, value: [v(b) * 100, i] }));

  return {
    ...baseOption(`חלקה של כל ${unit === "country" ? "ארץ מוצא" : "אזור מוצא"} מכלל העולים: לפני ואחרי`),
    legend: { bottom: 0, right: 10, data: ["התקופה שנבחרה", "התקופה שלפני"], textStyle: { color: TEXT } },
    tooltip: { ...baseOption("").tooltip, trigger: "item", formatter: tooltip },
    grid: { left: 20, right: 30, top: 60, bottom: 80, containLabel: true },
    xAxis: { ...xAxisBase("אחוז מכלל העולים בתקופה"), type: "value", min: 0,
      axisLabel: { color: TEXT, formatter: "{value}%" }, splitLine: { show: true, lineStyle: { color: GRID } } },
    yAxis: { ...yAxisBase(""), type: "category", data: names, inverse: true, splitLine: { show: false },
      axisTick: { show: false },
      axisLabel: { color: ((v: string) => (selected !== ALL && v !== selected ? "#9AA5B1" : TEXT)) as never, fontSize: 13,
        fontWeight: ((v: string) => (v === selected ? "bold" : "normal")) as never } },
    series: [
      {
        // הקו בין שתי התקופות, בגוון בהיר של צבע השורה
        type: "custom", name: "שינוי", silent: true,
        renderItem: ((_: unknown, api: { value: (i: number) => number; coord: (v: number[]) => number[] }) => {
          const i = api.value(2);
          const a = api.coord([api.value(0), i]);
          const b = api.coord([api.value(1), i]);
          return { type: "line", shape: { x1: a[0], y1: a[1], x2: b[0], y2: b[1] },
            style: { stroke: tint(hue(sorted[i]), 0.45), lineWidth: 5, opacity: dim(sorted[i]) ? 0.25 : 1, lineCap: "round" } };
        }) as never,
        data: sorted.map((b, i) => [b.prev * 100, b.now * 100, i]),
        encode: { x: [0, 1], y: 2 },
        z: 1,
      },
      {
        type: "scatter", name: "התקופה שלפני", symbolSize: 13, z: 2,
        data: point((b) => b.prev).map((d, i) => ({ ...d,
          itemStyle: { color: tint(hue(sorted[i]), LIGHT), borderColor: hue(sorted[i]), borderWidth: 1.5,
            opacity: dim(sorted[i]) ? 0.25 : 1 },
          label: changeLabel(sorted[i], sorted[i].now < sorted[i].prev) })),
        itemStyle: { color: tint(NEUTRAL, LIGHT), borderColor: NEUTRAL, borderWidth: 1.5 },
      },
      {
        type: "scatter", name: "התקופה שנבחרה", symbolSize: 15, z: 3,
        data: point((b) => b.now).map((d, i) => ({ ...d,
          itemStyle: { color: hue(sorted[i]), borderColor: "#fff", borderWidth: 1, opacity: dim(sorted[i]) ? 0.25 : 1 },
          label: changeLabel(sorted[i], sorted[i].now >= sorted[i].prev) })),
        itemStyle: { color: NEUTRAL },
      },
    ],
  } as EChartsOption;
}

// ---------- פירמידת גיל ומין ----------

function pyramidOption(now: Oleh[], prev: Oleh[], who: string, nowLabel: string, prevLabel: string,
  color: string): EChartsOption {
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
  // שתי ערימות (stack): אחת לכל תקופה. כך הגברים (שליליים) והנשים (חיוביים) של אותה תקופה באותה שורה,
  // והתקופות זו לצד זו, בלי שעמודה אחת תסתיר את השנייה.
  const series = genders.flatMap((g) => [
    {
      type: "bar" as const, name: "התקופה שלפני", stack: "prev", barWidth: "42%", barGap: "8%",
      data: shares(prev, g).map((v) => sign(g) * v),
      itemStyle: { color: tint(color, LIGHT) },
    },
    {
      type: "bar" as const, name: "התקופה שנבחרה", stack: "now", barWidth: "42%",
      data: shares(now, g).map((v) => sign(g) * v),
      itemStyle: { color },
    },
  ]);
  const max = Math.ceil(Math.max(...genders.flatMap((g) => [...shares(now, g), ...shares(prev, g)]), 1));

  return {
    ...baseOption(`גיל ומין בעת העלייה, ${who}`),
    legend: { bottom: 0, right: 10, data: ["התקופה שנבחרה", "התקופה שלפני"], textStyle: { color: TEXT } },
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
          `גברים, ${line(1, nowLabel)}<br/>גברים, ${line(0, prevLabel)}<br/>` +
          `נשים, ${line(3, nowLabel)}<br/>נשים, ${line(2, prevLabel)}`;
      },
    },
    grid: { left: 70, right: 30, top: 74, bottom: 80, containLabel: true },
    xAxis: {
      ...xAxisBase("אחוז מכלל העולים בתקופה"), type: "value", min: -max, max,
      axisLabel: { color: TEXT, formatter: (v: number) => `${Math.abs(v)}%` },
      splitLine: { show: true, lineStyle: { color: GRID } },
    },
    yAxis: { ...yAxisBase(LABELS.ageBand), type: "category", data: bands.map(bandLabel), axisTick: { show: false },
      axisLine: { show: false } },
    graphic: [
      { type: "text", left: "22%", top: 44, style: { text: "גברים", fontSize: 14, fontWeight: "bold", fill: TEXT } },
      { type: "text", right: "12%", top: 44, style: { text: "נשים", fontSize: 14, fontWeight: "bold", fill: TEXT } },
    ],
    series,
  } as EChartsOption;
}
