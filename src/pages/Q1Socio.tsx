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
import { useEffect, useMemo, useState, type ReactNode } from "react";
import type { EChartsOption } from "echarts";
import { ToggleButton, ToggleButtonGroup } from "@mui/material";
import QuestionPage from "../components/QuestionPage";
import { FilterSection } from "../components/Filters";
import Chart from "../components/Chart";
import { baseOption, xAxisBase, yAxisBase, CATEGORICAL, HIGHLIGHT, TEXT, GRID, AXIS } from "../lib/theme";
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

  const userSel = selected && profiles.some((p) => p.country === selected.country) ? selected : null;
  // ברירת מחדל: הפער הבולט ביותר (כדי שסעיף 3 יציג תשובה גם בלי לחיצה). בחירה של המשתמשת גוברת עליה.
  const pick = useMemo(() => bestPick(profiles, shares), [profiles, shares]);
  const sel = userSel ?? (pick ? { country: pick.country, cluster: pick.cluster } : null);
  const isDefault = userSel === null && sel !== null;
  const selKey = sel ? `${sel.country}|${sel.cluster}|${isDefault}` : "";
  const yMax = useMemo(
    () => Math.max(0.4, Math.ceil(Math.max(...profiles.flatMap((p) => p.shares), ...shares) * 10) / 10),
    [profiles, shares],
  );
  const examples = useMemo(() => exampleTowns(known), [known]);
  // אובייקטים קבועים: כך הרכיב של ECharts לא בונה את התרשים מאפס בכל ציור
  const refOpt = useMemo(() => referenceOption(shares, periodLabel, examples), [shares, periodLabel, examples]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const gridOpt = useMemo(() => gridOption(profiles, shares, yMax, periodLabel, sel, !isDefault), [profiles, shares, yMax, periodLabel, selKey]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const townsOpt = useMemo(() => (sel ? townsOption(known, sel) : null), [known, selKey]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const nTowns = useMemo(() => (sel ? townCount(known, sel) : 0), [known, selKey]);
  const onEvents = useMemo(() => ({
    click: (p: unknown) => {
      const d = (p as { data?: { country?: string; cluster?: number } }).data;
      if (!d?.country || !d.cluster) return;
      const same = userSel && userSel.country === d.country && userSel.cluster === d.cluster;
      onSelect(same ? null : { country: d.country, cluster: d.cluster });
    },
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [selKey, onSelect]);

  if (profiles.length === 0) return <div className="alert">אין עולים עם אשכול ידוע בסינון הנוכחי.</div>;

  return (
    <>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "0.75rem", margin: "0.5rem 0 0.5rem" }}>
        <InfoCard title="מה מוצג">
          העולים בתקופה <strong>{periodLabel}</strong>, לפי הרמה החברתית-כלכלית של היישוב שבו נקלטו, בהשוואה לכלל תושבי ישראל.
        </InfoCard>
        <InfoCard title="מהו אשכול">
          הלמ״ס מחלקת את היישובים ל-10 אשכולות לפי השכלה, תעסוקה, הכנסה ורמת חיים. <strong>1 = נמוך, 10 = גבוה.</strong> האשכול מתאר את היישוב, לא את העולה.
        </InfoCard>
        <InfoCard title="שימו לב">
          אשכול נמוך אינו בהכרח פריפריה. ירושלים ובית שמש, למשל, נמצאות באשכול 2.
        </InfoCard>
      </div>

      <HowTo />

      <Section title="איך מתחלקים כלל תושבי ישראל בין האשכולות?"
        sub="זהו בסיס ההשוואה לכל העמוד. מתחת לכל אשכול: היישוב באותו אשכול שקלט הכי הרבה עולים בתקופה. באשכול 10 יש רק יישובים קטנים מאוד (כמו סביון וכפר שמריהו), ולכן העמודות שלו נמוכות מאוד בכל הגרפים.">
        <Chart option={refOpt} height={210} caption="שיעור תושבי ישראל שגרים ביישובי כל אשכול (לפי הלמ״ס)." />
      </Section>

      <Section title="באילו אשכולות נקלטו העולים מכל ארץ?"
        sub={`${TOP_COUNTRIES} הארצות שמהן הגיעו הכי הרבה עולים בתקופה, מהגדולה לקטנה.`}>
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "0.5rem 1.25rem", margin: "0.5rem 0 0" }}>
          <Swatch color={POP} wide>כלל האוכלוסייה</Swatch>
          <Swatch color={OLIM}>עולי הארץ (המספר מעל העמודה: אחוז מעולי הארץ)</Swatch>
          <Swatch color={HIGHLIGHT}>העמודה שנבחרה (היישובים שלה מוצגים למטה)</Swatch>
        </div>
        <Chart
          option={gridOpt}
          height={70 + Math.ceil(profiles.length / 2) * 150}
          onEvents={onEvents}
          caption={missing ? `${missing.toLocaleString("he-IL")} עולים ביישובים שלא הותאמו למדד אינם נכללים.` : "כל העולים בתקופה הותאמו למדד."}
        />
      </Section>

      <Section title="באילו יישובים בדיוק?"
        sub={!sel ? "לחצו על עמודה כחולה בגרפי הארצות כדי לראות את יישובי הקליטה."
          : `עולי ${sel.country} שנקלטו ביישובי אשכול ${sel.cluster}, לפי מספר העולים. לחצו על עמודה כחולה אחרת למעלה כדי להחליף.`}>
        {sel && townsOpt ? (
          <Chart
            option={townsOpt}
            height={90 + Math.max(3, Math.min(TOP_TOWNS, nTowns)) * 28}
            caption="היישובים של העמודה הכתומה בגרפי הארצות."
          />
        ) : (
          <div style={{ border: "2px dashed #E4E7EB", borderRadius: 10, padding: "1.5rem", textAlign: "center", color: "#52606D", marginTop: "0.75rem" }}>
            עוד לא נבחר אשכול
          </div>
        )}
      </Section>
    </>
  );
}


/** כרטיס הסבר קצר בראש העמוד. */
function InfoCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div style={{ background: "#F3F7FB", borderRadius: 10, padding: "0.75rem 1rem", borderTop: `3px solid ${OLIM}` }}>
      <div style={{ fontWeight: 700, color: OLIM, marginBottom: "0.25rem" }}>{title}</div>
      <div style={{ fontSize: "0.92rem", lineHeight: 1.55, color: TEXT }}>{children}</div>
    </div>
  );
}

/** כותרת של סעיף: פס כחול, השאלה שהגרף עונה עליה, ומשפט הסבר אחד. */
function Section({ title, sub, children }: { title: string; sub: string; children: ReactNode }) {
  return (
    <section style={{ marginTop: "2rem", paddingTop: "1.25rem", borderTop: "1px solid #E4E7EB" }}>
      <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
        <span style={{ width: 5, height: 26, borderRadius: 3, background: OLIM, flexShrink: 0 }} />
        <h2 style={{ margin: 0, fontSize: "1.3rem" }}>{title}</h2>
      </div>
      <p style={{ margin: "0.35rem 0 0", paddingInlineStart: "1rem", color: "#52606D" }}>{sub}</p>
      {children}
    </section>
  );
}

/** פריט מקרא: ריבוע צבע ותווית. */
function Swatch({ color, wide = false, children }: { color: string; wide?: boolean; children: ReactNode }) {
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: "0.4rem", fontSize: "0.92rem" }}>
      <span style={{ width: wide ? 22 : 9, height: 14, background: color, borderRadius: 2, display: "inline-block" }} />
      {children}
    </span>
  );
}

/** שלושה צעדים: איך משתמשים בעמוד (באותו סגנון כמו בעמוד של שאלה 3). */
function HowTo() {
  const steps: ReactNode[] = [
    <><strong>בוחרים תקופה</strong> בצד. אפשר לסנן גם לפי מין וגיל.</>,
    <><strong>משווים</strong> בכל ארץ את העמודה הכחולה (העולים) לצל האפור (כלל האוכלוסייה).</>,
    <><strong>לוחצים</strong> על עמודה כחולה כדי לראות באילו יישובים נקלטו העולים.</>,
  ];
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "0.75rem", margin: "0.75rem 0 0" }}>
      {steps.map((t, i) => (
        <div key={i} style={{ display: "flex", gap: "0.6rem", alignItems: "center", background: "#F3F5F7", borderRadius: 8, padding: "0.6rem 0.75rem" }}>
          <span style={{ flex: "0 0 auto", width: 26, height: 26, borderRadius: 13, background: TEXT, color: "#fff",
            display: "inline-flex", alignItems: "center", justifyContent: "center", fontWeight: 700 }}>{i + 1}</span>
          <span style={{ fontSize: "0.92rem", lineHeight: 1.45 }}>{t}</span>
        </div>
      ))}
    </div>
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
/** אחוז שלם, ואחוז עם ספרות אחרי הנקודה כשהערך קטן מ-1% (כדי ש-0.06% לא יוצג כ-0%). */
const small1 = (x: number) => (x >= 0.01 ? `${Math.round(x * 100)}%` : `${Number((x * 100).toPrecision(1))}%`);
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

/** הפער הבולט ביותר: הארץ והאשכול שבהם היחס לאוכלוסייה הגבוה ביותר (רק אשכולות עם 10% מעולי הארץ לפחות). */
function bestPick(profiles: CountryProfile[], shares: number[]) {
  let best: { country: string; cluster: number; share: number; pop: number; ratio: number } | null = null;
  for (const p of profiles) {
    if (p.n < MIN_N) continue;
    for (let k = 0; k < 10; k++) {
      const s = p.shares[k];
      if (s < LABEL_MIN || shares[k] <= 0) continue;
      const ratio = s / shares[k];
      if (best === null || ratio > best.ratio) best = { country: p.country, cluster: k + 1, share: s, pop: shares[k], ratio };
    }
  }
  return best;
}

function referenceOption(shares: number[], _periodLabel: string, examples: string[]): EChartsOption {
  return {
    ...baseOption(""), // הכותרת מעל התרשים, בעמוד (סעיף 2)
    legend: { show: false },
    tooltip: { ...baseOption("").tooltip, formatter: (p: unknown) => {
      const d = p as { dataIndex: number };
      const ex = examples[d.dataIndex];
      return rtl(`<b>אשכול ${d.dataIndex + 1}</b><br/>${pct(shares[d.dataIndex])} מתושבי ישראל גרים ביישובי האשכול` +
        (ex ? `<br/>היישוב שקלט הכי הרבה עולים באשכול: ${ex}` : ""));
    } },
    grid: { left: 60, right: 30, top: 25, bottom: 60, containLabel: true },
    xAxis: { ...xAxisBase("אשכול חברתי-כלכלי (1 נמוך, 10 גבוה) · מתחת: היישוב שקלט הכי הרבה עולים באשכול"), type: "category", nameGap: 44,
      data: CLUSTERS.map((k) => (examples[k - 1] ? `${k}\n{ex|${examples[k - 1]}}` : String(k))),
      axisLabel: { color: TEXT, interval: 0, lineHeight: 16, rich: { ex: { fontSize: 10, color: "#52606D" } } } },
    yAxis: { ...yAxisBase(""), type: "value", show: false },
    series: [{
      type: "bar", barWidth: "60%", barMinHeight: 2, itemStyle: { color: POP },
      data: shares,
      label: { show: true, position: "top", color: TEXT, formatter: (p: unknown) => small1((p as { value: number }).value) },
    }],
  } as EChartsOption;
}

function gridOption(profiles: CountryProfile[], shares: number[], yMax: number, _periodLabel: string, sel: Selection, dimOthers: boolean): EChartsOption {
  const rowH = 150, top0 = 40;
  const nRows = Math.ceil(profiles.length / 2);
  // הגרף מצויר משמאל לימין, ולכן העמודה הימנית (הראשונה בקריאה) היא col 0
  const box = (i: number) => {
    const col = i % 2, row = Math.floor(i / 2);
    return { left: col === 0 ? "54%" : "4%", right: col === 0 ? "3%" : "53%", top: top0 + row * rowH, height: rowH - 62 };
  };

  const title: object[] = []; // הכותרת הראשית מעל התרשים, בעמוד (סעיף 3). כאן רק שמות הארצות
  const grid: object[] = [], xAxis: object[] = [], yAxis: object[] = [], series: object[] = [];

  profiles.forEach((p, i) => {
    const b = box(i);
    const small = p.n < MIN_N;
    title.push({
      text: `${p.country}${small ? " (מעט עולים)" : ""}`,
      // התווים 202B ו-202C = קטע מימין לשמאל, כדי שהמספר יופיע לפני המילה גם בתוך התרשים (שמצויר משמאל לימין)
      subtext: `\u202B${p.n.toLocaleString("he-IL")} עולים\u202C`,
      right: b.right, top: b.top - 30, itemGap: 2,
      textStyle: { fontSize: 14, fontWeight: 600, color: TEXT },
      subtextStyle: { fontSize: 11, color: "#52606D" },
    });
    grid.push({ left: b.left, right: b.right, top: b.top, height: b.height });
    const lastRow = Math.floor(i / 2) === nRows - 1;
    const xa = { type: "category", gridIndex: i, data: CLUSTERS.map(String), axisTick: { show: false },
      axisLine: { lineStyle: { color: AXIS } }, axisLabel: { show: lastRow, color: TEXT, fontSize: 11 },
      // שם הציר רק בשורה התחתונה, כדי לא לחזור עליו בכל גרף
      ...(lastRow ? { name: "אשכול חברתי-כלכלי (1 נמוך, 10 גבוה)", nameLocation: "middle", nameGap: 26,
        nameTextStyle: { color: TEXT, fontSize: 12 } } : {}) };
    xAxis.push(xa, { ...xa, show: false }); // שני צירים: אחד לצל ואחד לעמודה הכחולה, כדי ששתיהן ימורכזו
    yAxis.push({ type: "value", gridIndex: i, min: 0, max: yMax, show: false });

    series.push({
      type: "bar", name: "כלל האוכלוסייה", xAxisIndex: 2 * i, yAxisIndex: i, barWidth: "72%", barMinHeight: 2, silent: true,
      itemStyle: { color: POP }, data: shares,
    });
    series.push({
      type: "bar", name: "עולי הארץ", xAxisIndex: 2 * i + 1, yAxisIndex: i, barWidth: "26%", cursor: "pointer",
      data: p.shares.map((s, k) => {
        const cluster = k + 1;
        const dim = dimOthers && sel !== null && sel.cluster !== cluster;
        const isSel = sel !== null && sel.country === p.country && sel.cluster === cluster;
        return {
          value: s, country: p.country, cluster, n: p.counts[k],
          itemStyle: { color: isSel ? HIGHLIGHT : dim || small ? FADED : OLIM },
          label: { show: (s >= LABEL_MIN && !dim) || isSel, position: "top", fontSize: isSel ? 13 : 11, fontWeight: isSel ? 800 : 600, color: isSel ? HIGHLIGHT : OLIM,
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
    ...baseOption(rest > 0 ? `\u202Bמוצגים ${TOP_TOWNS} היישובים הגדולים מתוך ${all.length}\u202C` : ""),
    legend: { show: false },
    tooltip: { ...baseOption("").tooltip, formatter: (p: unknown) => {
      const d = p as { name: string; value: number };
      return rtl(`<b>${d.name}</b><br/>${d.value.toLocaleString("he-IL")} עולים מ${sel.country}`);
    } },
    grid: { left: 30, right: 30, top: rest > 0 ? 40 : 15, bottom: 50, containLabel: true },
    xAxis: { ...xAxisBase(LABELS.n), type: "value", splitLine: { show: true, lineStyle: { color: GRID } } },
    yAxis: { type: "category", inverse: true, data: top.map(([t]) => t), axisLabel: { color: TEXT },
      axisLine: { lineStyle: { color: AXIS } }, axisTick: { show: false } },
    series: [{
      type: "bar", barWidth: "60%", barMaxWidth: 22, itemStyle: { color: HIGHLIGHT }, data: top.map(([, n]) => n),
      label: { show: true, position: "right", color: TEXT, formatter: (p: unknown) => (p as { value: number }).value.toLocaleString("he-IL") },
    }],
  } as EChartsOption;
}
