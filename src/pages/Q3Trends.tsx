// שאלת משנה 3: היקף העלייה מכל ארץ והרכב הגיל, המין והמקצועות של העולים לאורך זמן, סביב אירועים עולמיים.
// אחראית: נטע. הממשק בקובץ הזה, הנתונים והתרשימים ב-src/pages/q3/.
//
// מבנה העמוד (פירוט ונימוקים בדו"ח, פרק 3), לפי "סקירה קודם, אחר כך סינון ופרטים לפי דרישה":
// סרגל אירוע: בוחרים אירוע (או גוררים על תרשים 1). התקופה שלו (12 חודשים) מושווית ל-12 החודשים שלפניה.
// 1. מתי?  מספר העולים בכל חודש, ועליו הממוצע החודשי בתקופה שנבחרה ובתקופה שלפני, עם השינוי באחוזים.
// 2. מאיפה? מפת עולם: מספר העולים מכל ארץ בתקופה שנבחרה. לחיצה על ארץ (אפשר כמה) פותחת מתחת למפה את הפרטים
//           (לפני ואחרי, חלק מכלל העולים, וגרף לאורך זמן). ריחוף מראה את השינוי.
// 3. גיל:  היסטוגרמה של הגיל בעת העלייה. נשים מול גברים (זו לצד זו) או קבוצה אחת, ברוחב שנה, 5 או 10 שנים.
//           תיבה קבועה מעל התרשים מציגה את קבוצת הגיל שבריחוף או שננעלה בלחיצה; קו אפור = התקופה הקודמת.
// 4. מקצוע: עשרת המקצועות הנפוצים (lollipop), בלי תלמידים, סטודנטים, פנסיונרים, עקרות בית ומקצוע חסר.
// הארצות שנבחרו במפה מסננות את תרשימים 3 ו-4; בלי בחירה הם מראים את כל העולים.
// אפשר גם לבחור "כל השנים, בלי אירוע": אז אין השוואה, והעמוד מתאר את כל העולים בשנים שבסינון.
// העמוד הקודם (עמודות חודשיות, משקולות ופירמידה) הוא חלופה ב' בדו"ח.
//
// צבע: כחול = התקופה שנבחרה, אפור = התקופה שלפני וכל ההקשר. במפה: גוונים של אותו כחול לפי מספר העולים.
import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Alert, Box, Button, Chip, IconButton, MenuItem, Stack, TextField, Typography } from "@mui/material";
import ChevronLeftRounded from "@mui/icons-material/ChevronLeftRounded";
import ChevronRightRounded from "@mui/icons-material/ChevronRightRounded";
import RestartAltRounded from "@mui/icons-material/RestartAltRounded";
import ZoomInMapRounded from "@mui/icons-material/ZoomInMapRounded";
import AddRounded from "@mui/icons-material/AddRounded";
import RemoveRounded from "@mui/icons-material/RemoveRounded";
import CardGrid from "../components/CardGrid";
import Chart from "../components/Chart";
import LegendSwatch from "../components/LegendSwatch";
import PageGuide from "../components/PageGuide";
import QuestionPage from "../components/QuestionPage";
import Section from "../components/Section";
import StatCard from "../components/StatCard";
import StatusMessage from "../components/StatusMessage";
import { useYears } from "../hooks/useFilters";
import { useIsPhone } from "../hooks/useIsPhone";
import { formatNumber, formatYears, isolateLtr } from "../lib/format";
import { OTHER_LABEL } from "../lib/theme";
import type { Oleh } from "../lib/types";
import { MIN_STABLE, buildAgeHist, buildChanges, buildJobCounts, buildJobShares, buildMap, buildMonthly, seriesOfMany, type AgeHist, type AgeWidth, type Change } from "./q3/data";
import { loadWorld } from "./q3/geo";
import { REGIONS, regionOf } from "./q3/regions";
import {
  EUROPE, MAP_PIECES, NO_OLIM, NOT_A_JOB, NOT_WORKING, chooseLabels, type MapChart, JOB_UNKNOWN, jobSharesOption, SEX_COLOR, SEX_NAME, ageHistOption, agePercents, countryFromMap, jobsOption, type JobRow, type SexMode, signedNumber, signedPercent, trendOption, worldOption, type MapView,
} from "./q3/options";
import {
  Q3_EVENTS, before, defaultRange, eventRange, eventsIn, monthIndex, monthLabel, rangeAfterChange, rangeLabel, windowOf, type Range,
} from "./q3/periods";

const QUESTION =
  "כיצד השתנו היקף העלייה מכל ארץ מוצא והרכב הגיל, המין והמקצועות של העולים בשנים 2015-2025, סביב אירועים עולמיים מרכזיים?";

const inR = (i: number, r: Range | null) => r !== null && i >= r[0] && i <= r[1];

export default function Q3Trends() {
  // פאנל הסינון זהה לשאר העמודים. השנים שנבחרו קובעות את חלון הזמן ואת האירועים שאפשר לבחור.
  const [years, setYears] = useYears(); // משותף לכל העמודים. ריק = כל השנים
  const win = useMemo(() => windowOf(years), [years]);
  const [range, setRange] = useState<Range>(() => defaultRange(windowOf(years)));
  const [countries, setCountries] = useState<string[]>([]);

  const chooseYears = (next: number[]) => {
    setYears(next);
    setRange(rangeAfterChange(range, win, windowOf(next)));
  };

  // השורות שהעמוד צריך: חלון השנים, וגם התקופה שלפני התקופה שנבחרה (גם אם היא מתחילה לפני החלון)
  // "כל השנים": התקופה היא כל חלון השנים, ואין תקופה קודמת להשוואה
  const ref = useMemo(() => (range[0] === win[0] && range[1] === win[1] ? null : before(range)), [range, win]);
  const keepRow = useCallback((r: Oleh) => {
    const i = monthIndex(r.year, r.month);
    return inR(i, win) || inR(i, ref);
  }, [win, ref]);

  const guide = (
    <PageGuide
      steps={[
        <><strong>בוחרים אירוע</strong> בסרגל הכחול, עם החיצים או מהרשימה, או לוחצים על משולש בתרשים 1. אפשר גם לבחור "כל השנים, בלי אירוע".</>,
        <><strong>לוחצים על ארצות</strong> במפה (אפשר כמה), או בוחרים אזור מוצא מעל המפה, כדי לראות את הפרטים מתחת למפה, ואת הגיל, המין והמקצוע של העולים מהן. "ניקוי הבחירה" מחזיר לכל הארצות.</>,
        <><strong>מסננים</strong> שנים, מין וגיל בפאנל הסינון. השנים שבחרתם: {formatYears(years)}.</>,
      ]}
      notes={[
        { title: "המפה", text: "גוררים כדי להזיז את המפה, ומגדילים או מקטינים בכפתורי הפלוס והמינוס שמעל המפה. גלגלת העכבר גוללת את העמוד ולא את המפה." },
        { title: "תקופות", text: "תקופת אירוע היא 12 חודשים מחודש האירוע. היא מושווית תמיד לתקופה באותו אורך שלפניה, גם אם זו מתחילה לפני השנים שבסינון." },
        { title: "צבעים", text: "בתרשים 1 כחול הוא התקופה שנבחרה ואפור התקופה שלפני. במפה: כחול כהה יותר = יותר עולים. בתרשים הגיל: ורוד-אדום = נשים, כחול = גברים, אפור = כולם." },
        { title: "סביב, לא בגלל", text: "התרשימים מראים מה קרה סביב כל אירוע. הם לא מוכיחים שהאירוע גרם לשינוי." },
      ]}
    />
  );

  return (
    <QuestionPage
      title="שינויים לאורך זמן: היקף העלייה והרכב העולים" question={QUESTION}
      years={years} onYears={chooseYears} filterRow={keepRow} guide={guide}
    >
      {(rows) => (
        <Q3Body
          rows={rows} win={win} range={range} prevRange={ref} onRange={setRange} countries={countries} onCountries={setCountries}
          onReset={() => { setRange(win); setCountries([]); }}
        />
      )}
    </QuestionPage>
  );
}

interface BodyProps {
  rows: Oleh[];
  win: Range;
  range: Range;
  prevRange: Range | null;
  onRange: (r: Range) => void;
  countries: string[];
  onCountries: (c: string[]) => void;
  onReset: () => void;
}

function Q3Body({ rows, win, range, prevRange: ref, onRange, countries, onCountries, onReset }: BodyProps) {
  const isPhone = useIsPhone();
  const all = range[0] === win[0] && range[1] === win[1];
  // הציר מציג את חלון השנים, ומתחיל מוקדם יותר אם התקופה שלפני מתחילה לפניו
  const view = useMemo<Range>(() => [Math.min(win[0], ref ? ref[0] : win[0]), win[1]], [win, ref]);
  const event = eventsIn(win).find((e) => { const r = eventRange(e, win); return r[0] === range[0] && r[1] === range[1]; }) ?? null;
  const eventId = event?.id ?? null;

  const monthly = useMemo(() => buildMonthly(rows, (i) => inR(i, win) || inR(i, ref)), [rows, win, ref]);
  const changes = useMemo(() => (ref ? buildChanges(monthly, range, ref) : null), [monthly, range, ref]);
  // ארץ שנבחרה ואין ממנה עולים בסינון הנוכחי יוצאת מהבחירה
  const known = useMemo(() => countries.filter((c) => monthly.byCountry.has(c)), [countries, monthly]);
  useEffect(() => { if (known.length !== countries.length) onCountries(known); }, [known, countries, onCountries]);
  const picked = useMemo(() => (known.length ? new Set(known) : null), [known]);
  // אזור המוצא של כל ארץ, והארצות של כל אזור (רק ארצות שיש מהן עולים בסינון הנוכחי)
  const byRegion = useMemo(() => {
    const sub = new Map<string, string>();
    for (const r of rows) if (!sub.has(r.country)) sub.set(r.country, r.subcont);
    const out = new Map<string, string[]>();
    for (const c of monthly.byCountry.keys()) {
      const id = regionOf(c, sub.get(c) ?? "");
      if (id) out.set(id, [...(out.get(id) ?? []), c]);
    }
    return out;
  }, [rows, monthly]);
  // האזור שנבחר: כשהבחירה היא בדיוק הארצות של אזור אחד
  const region = REGIONS.find((g) => {
    const cs = byRegion.get(g.id);
    return cs && cs.length === known.length && cs.every((c) => known.includes(c));
  }) ?? null;
  const who = region ? region.name : known.length > 3 ? `${known.slice(0, 3).join(", ")} ועוד ${known.length - 3}` : known.length ? known.join(", ") : "כלל העולים";
  const chooseRegion = useCallback((id: string) => {
    const cs = byRegion.get(id) ?? [];
    onCountries(region?.id === id ? [] : cs);
  }, [byRegion, region, onCountries]);
  const toggle = useCallback((c: string | undefined) => {
    if (!c || c === OTHER_LABEL) return;
    onCountries(known.includes(c) ? known.filter((x) => x !== c) : [...known, c]);
  }, [known, onCountries]);
  const clear = useCallback(() => onCountries([]), [onCountries]);

  const chooseEvent = (id: string) => {
    const e = Q3_EVENTS.find((x) => x.id === id);
    if (e) onRange(eventRange(e, win));
  };

  return (
    <>
      <EventBar win={win} range={range} prev={ref} eventId={eventId} all={all} onEvent={chooseEvent} onAll={() => onRange(win)} onReset={onReset} />
      {changes ? <Stats changes={changes.list} totNow={changes.totNow} totPrev={changes.totPrev} />
        : all ? <AllStats monthly={monthly} range={range} />
        : <StatusMessage>לתקופה הזו אין תקופה קודמת באותו אורך, כי הנתונים מתחילים בינואר 2015. בחרו אירוע מאוחר יותר או גררו על תרשים 1.</StatusMessage>}
      <TrendSection all={all} values={monthly.all} view={view} range={range} prev={ref} eventId={eventId} win={win} isPhone={isPhone}
        onRange={onRange} onEvent={chooseEvent} />
      <MapSection changes={changes?.list ?? null} monthly={monthly} view={view} range={range} prev={ref} eventId={eventId}
        totNow={changes?.totNow ?? 0} totPrev={changes?.totPrev ?? 0} countries={known} isPhone={isPhone} onCountry={toggle} onClear={clear}
        who={who} region={region?.id ?? null} regions={byRegion} onRegion={chooseRegion} />
      <AgeSection rows={rows} range={range} prev={ref} countries={picked} label={region?.name} who={who} isPhone={isPhone} onClear={clear} />
      <JobsSection rows={rows} range={range} prev={ref} countries={picked} label={region?.name} who={who} isPhone={isPhone} onClear={clear} />
    </>
  );
}

/** מספר עם סימן (+80, ‎+181%) בתוך משפט בעברית: תיבה משמאל לימין, כדי שהסימן לא יקפוץ לצד השני. */
const Ltr = ({ children }: { children: ReactNode }) => <Box component="span" dir="ltr" sx={{ display: "inline-block" }}>{children}</Box>;

// ---------- סרגל האירוע ----------

interface EventBarProps {
  win: Range; range: Range; prev: Range | null; eventId: string | null; all: boolean;
  onEvent: (id: string) => void; onAll: () => void; onReset: () => void;
}

/** בחירת האירוע: בולטת, בראש העמוד ודביקה. שם האירוע בגדול, חיצים לאירוע הקודם והבא, והתקופות במילים. */
function EventBar({ win, range, prev, eventId, all, onEvent, onAll, onReset }: EventBarProps) {
  const events = eventsIn(win).sort((a, b) => monthIndex(a.year, a.month) - monthIndex(b.year, b.month));
  const k = events.findIndex((e) => e.id === eventId);
  // "כל השנים" עומד לפני האירוע הראשון ברשימה
  const step = (d: number) => {
    if (k === 0 && d < 0) return onAll();
    const next = events[k === -1 ? (d > 0 ? 0 : events.length - 1) : k + d];
    if (next) onEvent(next.id);
  };
  return (
    <Box
      role="region" aria-label="האירוע שנבחר"
      sx={{
        // דביק מתחת לסרגל העליון. בטלפון לא, כדי שלא יכסה את התרשימים
        position: { xs: "static", sm: "sticky" }, top: { sm: 64, md: 85 }, zIndex: 5,
        bgcolor: "primary.main", color: "primary.contrastText", borderRadius: 2, px: { xs: 1.5, md: 2.5 }, py: { xs: 1.25, md: 1.5 },
        display: "flex", flexWrap: "wrap", alignItems: "center", columnGap: 2, rowGap: 1,
      }}
    >
      <Stack direction="row" spacing={0.5} sx={{ alignItems: "center", flex: { xs: "1 1 100%", md: "0 1 auto" }, minWidth: 0 }}>
        <IconButton aria-label="האירוע הקודם" onClick={() => step(-1)} disabled={all || events.length === 0} sx={{ color: "inherit" }}>
          <ChevronRightRounded />
        </IconButton>
        <TextField
          select size="small" value={all ? "all" : eventId ?? "custom"}
          onChange={(e) => { const v = e.target.value; if (v === "all") onAll(); else if (v !== "custom") onEvent(v); }}
          slotProps={{ htmlInput: { "aria-label": "בחירת אירוע" } }}
          sx={{ flex: 1, minWidth: { xs: 0, md: 300 }, bgcolor: "background.paper", borderRadius: 1, "& .MuiSelect-select": { fontSize: { xs: "1rem", md: "1.15rem" }, fontWeight: 800, py: 1, overflow: "hidden", textOverflow: "ellipsis" } }}
        >
          <MenuItem value="all">כל השנים, בלי אירוע</MenuItem>
          {events.map((e) => <MenuItem key={e.id} value={e.id}>{e.label} · {monthLabel(monthIndex(e.year, e.month))}</MenuItem>)}
          {eventId === null && !all && <MenuItem value="custom">{events.length ? "תקופה שבחרתם בגרירה" : "אין אירוע בשנים שבחרתם"}</MenuItem>}
        </TextField>
        <IconButton aria-label="האירוע הבא" onClick={() => step(1)} disabled={events.length === 0 || k === events.length - 1} sx={{ color: "inherit" }}>
          <ChevronLeftRounded />
        </IconButton>
      </Stack>
      <Box sx={{ display: "flex", flexWrap: "wrap", columnGap: 2.5, rowGap: 0.25, fontSize: "0.95rem" }}>
        <span><strong>{all ? "כל העולים:" : "התקופה שנבחרה:"}</strong> {rangeLabel(range)}</span>
        {!all && <span><strong>לעומת:</strong> {prev ? rangeLabel(prev) : "אין נתונים"}</span>}
      </Box>
      <Button size="small" variant="outlined" color="inherit" startIcon={<RestartAltRounded />} onClick={onReset} disabled={all}
        sx={{ ms: "auto", "&.Mui-disabled": { color: "inherit", opacity: 0.5 } }}>איפוס</Button>
    </Box>
  );
}

// ---------- מספרים מרכזיים ----------

function Stats({ changes, totNow, totPrev }: { changes: Change[]; totNow: number; totPrev: number }) {
  const diff = (c: Change) => c.nNow - c.nPrev;
  const ranked = [...changes].sort((a, b) => diff(b) - diff(a));
  const up = ranked[0];
  const down = ranked[ranked.length - 1];
  const pct = signedPercent(totNow, totPrev);
  return (
    <CardGrid columns={4} mobileColumns={2}>
      <StatCard label="עולים בתקופה שנבחרה" value={formatNumber(totNow)} sub={`לעומת ${formatNumber(totPrev)} בתקופה שלפני`} />
      <StatCard label="שינוי במספר העולים" value={pct ?? "אין השוואה"} sub={totNow >= totPrev ? "יותר עולים מבתקופה שלפני" : "פחות עולים מבתקופה שלפני"} />
      {up && diff(up) > 0 && <StatCard label="הארץ שגדלה הכי הרבה" value={up.name} sub={`${isolateLtr(signedNumber(diff(up)))} עולים`} />}
      {down && diff(down) < 0 && <StatCard label="הארץ שקטנה הכי הרבה" value={down.name} sub={`${isolateLtr(signedNumber(diff(down)))} עולים`} />}
    </CardGrid>
  );
}

/** "כל השנים": בלי השוואה. כמה עולים, מאיזו ארץ הכי הרבה, ובאיזה חודש הגיעו הכי הרבה. */
function AllStats({ monthly, range }: { monthly: ReturnType<typeof buildMonthly>; range: Range }) {
  const sum = (a: number[]) => a.slice(range[0], range[1] + 1).reduce((t, v) => t + v, 0);
  const total = sum(monthly.all);
  const top = [...monthly.byCountry.entries()].map(([name, a]) => ({ name, n: sum(a) })).sort((a, b) => b.n - a.n)[0];
  let peak = range[0];
  for (let i = range[0]; i <= range[1]; i++) if (monthly.all[i] > monthly.all[peak]) peak = i;
  const months = range[1] - range[0] + 1;
  return (
    <CardGrid columns={4} mobileColumns={2}>
      <StatCard label="עולים בשנים שנבחרו" value={formatNumber(total)} sub={rangeLabel(range)} />
      <StatCard label="ממוצע בחודש" value={formatNumber(Math.round(total / months))} sub={`לאורך ${formatNumber(months)} חודשים`} />
      {top && <StatCard label="ארץ המוצא המובילה" value={top.name} sub={`${formatNumber(top.n)} עולים (${((top.n / Math.max(1, total)) * 100).toFixed(0)}%)`} />}
      <StatCard label="החודש עם הכי הרבה עולים" value={monthLabel(peak)} sub={`${formatNumber(monthly.all[peak])} עולים`} />
    </CardGrid>
  );
}

// ---------- 1. מתי? ----------

interface TrendProps {
  all: boolean; values: number[]; view: Range; range: Range; prev: Range | null; eventId: string | null; win: Range; isPhone: boolean;
  onRange: (r: Range) => void; onEvent: (id: string) => void;
}

function TrendSection({ all, values, view, range, prev, eventId, win, isPhone, onRange, onEvent }: TrendProps) {
  const option = useMemo(() => trendOption(values, view, range, prev, eventId, isPhone, "כלל העולים", true, !all), [values, view, range, prev, eventId, isPhone, all]);
  const onBrush = (p: unknown) => {
    const c = (p as { areas?: { coordRange?: [number, number] }[] }).areas?.[0]?.coordRange;
    if (!c) return;
    // הבחירה בגרירה נשארת בתוך חלון השנים שבסינון
    const a = Math.max(win[0], Math.round(Math.min(c[0], c[1])));
    const b = Math.min(win[1], Math.round(Math.max(c[0], c[1])));
    if (b >= a) onRange([a, b]);
  };
  const onClick = (p: unknown) => {
    const d = p as { seriesName?: string; data?: { id?: string } };
    if (d.seriesName === "events" && d.data?.id) onEvent(d.data.id);
  };
  return (
    <Section title="1. מתי?">
      <Chart
        title={all ? "מספר העולים בכל חודש, והממוצע החודשי" : "מספר העולים בכל חודש, והממוצע החודשי לפני ואחרי"} option={option} height={isPhone ? 320 : 380} brushX
        onEvents={{ brushEnd: onBrush, click: onClick }}
        caption={all ? "הקו הישר הוא הממוצע החודשי בכל השנים שנבחרו. משולש על הציר בוחר אירוע." : "הקו הכחול הוא הממוצע החודשי בתקופה שנבחרה, והמקווקו האפור בתקופה שלפני. משולש על הציר בוחר אירוע, וגרירה בוחרת תקופה."}
      />
    </Section>
  );
}

// ---------- 2. מאיפה? ----------

interface MapProps {
  changes: Change[] | null; monthly: ReturnType<typeof buildMonthly>; view: Range; range: Range; prev: Range | null; eventId: string | null;
  totNow: number; totPrev: number; countries: string[]; isPhone: boolean; onCountry: (c: string | undefined) => void; onClear: () => void;
  who: string; region: string | null; regions: Map<string, string[]>; onRegion: (id: string) => void;
}

function MapSection({ changes, monthly, view, range, prev, eventId, totNow, totPrev, countries, isPhone, onCountry, onClear, who, region, regions, onRegion }: MapProps) {
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [mapView, setMapView] = useState<MapView | null>(null);
  const [labeled, setLabeled] = useState<Set<string> | null>(null);
  const viewRef = useRef<MapView | null>(null);
  useEffect(() => { loadWorld().then(() => setReady(true), () => setFailed(true)); }, []);
  // בלי תקופה קודמת: רק מספר העולים בתקופה שנבחרה
  const list = useMemo<Change[]>(() => changes ?? [...monthly.byCountry.entries()].map(([name, v]) => {
    const nNow = v.slice(range[0], range[1] + 1).reduce((t, x) => t + x, 0);
    return { name, nNow, nPrev: 0, now: 0, prev: 0 };
  }).filter((c) => c.nNow > 0), [changes, monthly, range]);
  const { values } = useMemo(() => buildMap(list), [list]);
  // ECharts מפעיל את finished בתוך הציור, לפני שהאירועים מתעדכנים, ולכן הנתונים העדכניים נשמרים ב-ref
  const valuesRef = useRef(values);
  valuesRef.current = values;
  // מצב הזום נשמר בין ציורים (בחירת ארץ לא מחזירה את המפה לתצוגה המלאה)
  const option = useMemo(() => (ready ? worldOption(values, countries, mapView ?? viewRef.current, prev !== null, isPhone, labeled) : null), [ready, values, countries, mapView, prev, isPhone, labeled]);
  const setBoth = (v: MapView | null) => { viewRef.current = v; setMapView(v); };
  // זום רק בכפתורים: גלגלת העכבר תמיד גוללת את העמוד. גרירה מזיזה את המפה.
  const zoomBy = (f: number) => {
    const cur = viewRef.current;
    const zoom = Math.min(14, Math.max(1, (cur?.zoom ?? 1) * f));
    setBoth(zoom === 1 ? null : { zoom, center: cur?.center });
  };
  const events = {
    click: (p: unknown) => onCountry(countryFromMap((p as { name?: string }).name ?? "")),
    georoam: (_: unknown, chart?: { getOption: () => unknown }) => {
      const s = (chart?.getOption() as { series?: { zoom?: number; center?: number[] }[] } | undefined)?.series?.[0];
      if (s?.zoom !== undefined && s.center) viewRef.current = { zoom: s.zoom, center: s.center };
    },
    // אחרי כל ציור (זום, הזזה, תקופה אחרת): בוחרים מחדש אילו שמות להציג, ומעדכנים רק אם הבחירה השתנתה
    finished: (_: unknown, chart?: MapChart) => {
      if (!chart) return;
      const next = chooseLabels(valuesRef.current, chart, isPhone);
      setLabeled((cur) => (cur && cur.size === next.size && [...next].every((c) => cur.has(c)) ? cur : next));
    },
  };
  // הארצות שנבחרו, יחד: סכום העולים לפני ואחרי
  const sel = useMemo<Change | null>(() => {
    const chosen = list.filter((c) => countries.includes(c.name));
    if (!chosen.length) return null;
    return { name: who, nNow: chosen.reduce((t, c) => t + c.nNow, 0), nPrev: chosen.reduce((t, c) => t + c.nPrev, 0), now: 0, prev: 0 };
  }, [list, countries, who]);
  // בלי ארץ נבחרת: הארצות שהשתנו הכי הרבה, כקיצור דרך ללחיצה
  const movers = useMemo(() => [...list].sort((a, b) => Math.abs(b.nNow - b.nPrev) - Math.abs(a.nNow - a.nPrev)).slice(0, 6), [list]);
  return (
    <Section
      title="2. מאיפה?"
      action={
        <Stack direction="row" spacing={1} sx={{ ms: "auto" }}>
          <IconButton size="small" aria-label="הגדלה" onClick={() => zoomBy(1.6)} sx={{ border: 1, borderColor: "divider" }}><AddRounded fontSize="small" /></IconButton>
          <IconButton size="small" aria-label="הקטנה" onClick={() => zoomBy(1 / 1.6)} sx={{ border: 1, borderColor: "divider" }}><RemoveRounded fontSize="small" /></IconButton>
          <Button size="small" variant="outlined" startIcon={<ZoomInMapRounded />} onClick={() => setBoth(EUROPE)}>זום לאירופה</Button>
          <Button size="small" startIcon={<RestartAltRounded />} onClick={() => setBoth(null)}>כל העולם</Button>
        </Stack>
      }
    >
      <Stack spacing={1.5}>
        <Box role="group" aria-label="בחירת אזור מוצא" sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 1 }}>
          <Typography variant="body2" sx={{ fontWeight: 700 }}>אזור מוצא:</Typography>
          {REGIONS.filter((g) => regions.has(g.id)).map((g) => {
            const on = region === g.id;
            return <Chip key={g.id} size="small" label={g.name} clickable onClick={() => onRegion(g.id)} aria-pressed={on}
              variant={on ? "filled" : "outlined"} color={on ? "primary" : "default"} />;
          })}
        </Box>
        {failed && <StatusMessage severity="error">לא הצלחנו לטעון את גבולות המדינות.</StatusMessage>}
        {option && (
          <Chart
            title="מספר העולים מכל ארץ בתקופה שנבחרה" option={option} height={isPhone ? 230 : 420} onEvents={events}
            caption="ככל שהכחול כהה יותר, הגיעו יותר עולים. שמות מוצגים לארצות עם 250 עולים ומעלה. לחצו על ארץ אחת או יותר כדי לראות את הפרטים מתחת למפה."
          />
        )}
        <Box role="list" aria-label="מקרא המפה: מספר עולים" sx={{ display: "flex", flexWrap: "wrap", columnGap: 2.5, rowGap: 0.75 }}>
          {MAP_PIECES.map((p) => <Box role="listitem" key={p.label}><LegendSwatch colors={[p.color]} width={18}>{p.label}</LegendSwatch></Box>)}
          <Box role="listitem"><LegendSwatch colors={[NO_OLIM]} width={18}>אין עולים</LegendSwatch></Box>
        </Box>
        <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 1 }}>
          <Typography variant="body2" sx={{ fontWeight: 700 }}>{prev ? "השתנו הכי הרבה:" : "הכי הרבה עולים:"}</Typography>
          {movers.map((c) => {
            const on = countries.includes(c.name);
            return (
              <Chip key={c.name} size="small" variant={on ? "filled" : "outlined"} color={on ? "primary" : "default"} clickable
                onClick={() => onCountry(c.name)} aria-pressed={on}
                label={prev ? <>{c.name} <Ltr>{signedNumber(c.nNow - c.nPrev)}</Ltr></> : `${c.name} ${formatNumber(c.nNow)}`} />
            );
          })}
          {!sel && <Typography variant="body2" color="textSecondary">או לחצו על ארצות במפה.</Typography>}
        </Box>
        {sel && (
          <CountryDetail c={sel} count={countries.length} values={seriesOfMany(monthly, countries)} view={view} range={range} prev={prev} eventId={eventId}
            totNow={changes ? totNow : list.reduce((t, c) => t + c.nNow, 0)} totPrev={totPrev} isPhone={isPhone} onClose={onClear} />
        )}
      </Stack>
    </Section>
  );
}

interface DetailProps {
  c: Change; count: number; values: number[]; view: Range; range: Range; prev: Range | null; eventId: string | null; totNow: number; totPrev: number;
  isPhone: boolean; onClose: () => void;
}

/** הפרטים של הארץ שנבחרה במפה: מספרים לפני ואחרי, החלק מכלל העולים, וגרף לאורך זמן. */
function CountryDetail({ c, count, values, view, range, prev, eventId, totNow, totPrev, isPhone, onClose }: DetailProps) {
  const option = useMemo(() => trendOption(values, view, range, prev, eventId, isPhone, c.name, false), [values, view, range, prev, eventId, isPhone, c.name]);
  const share = (n: number, t: number) => `${t ? ((n / t) * 100).toFixed(1) : "0.0"}%`;
  return (
    <Box sx={{ border: 2, borderColor: "primary.main", borderRadius: 2, p: { xs: 1.5, md: 2.5 } }} aria-live="polite">
      <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 1.5 }}>
        <Typography variant="h3">{c.name}</Typography>
        <Button size="small" variant="outlined" startIcon={<RestartAltRounded />} onClick={onClose} sx={{ ms: "auto", flexShrink: 0 }}>
          ניקוי הבחירה{count > 1 ? ` (${count})` : ""}
        </Button>
      </Box>
      <CardGrid columns={3} mobileColumns={2}>
        <StatCard label="עולים בתקופה שנבחרה" value={formatNumber(c.nNow)} sub={prev ? `לעומת ${formatNumber(c.nPrev)} בתקופה שלפני` : undefined} />
        {prev && <StatCard label="שינוי" value={signedPercent(c.nNow, c.nPrev) ?? signedNumber(c.nNow - c.nPrev)} sub={`${isolateLtr(signedNumber(c.nNow - c.nPrev))} עולים`} />}
        <StatCard label="חלק מכלל העולים" value={share(c.nNow, totNow)} sub={prev ? `היה ${share(c.nPrev, totPrev)} בתקופה שלפני` : undefined} />
      </CardGrid>
      <Box sx={{ mt: 2 }}>
        <Chart title={`מספר העולים בכל חודש: ${c.name}`} option={option} height={isPhone ? 260 : 300}
          caption="כחול: התקופה שנבחרה. הקווים האופקיים הם הממוצע החודשי בכל תקופה." />
      </Box>
    </Box>
  );
}

// ---------- 3. מי? ----------

interface SliceProps { rows: Oleh[]; range: Range; prev: Range | null; countries: Set<string> | null; label?: string; who: string; isPhone: boolean; onClear: () => void }

/** כותרת המשנה של תרשימים 3 ו-4: למי התרשים מתייחס, וכפתור לניקוי הבחירה. */
function WhoChip({ countries, label, onClear }: { countries: Set<string> | null; label?: string; onClear: () => void }) {
  if (!countries) return <Chip size="small" variant="outlined" label="כל הארצות" />;
  return <Chip size="small" color="primary" variant="outlined" label={`${label ?? (countries.size === 1 ? [...countries][0] : `${countries.size} ארצות`)} · ניקוי`}
    onDelete={onClear} onClick={onClear} aria-label="ניקוי הבחירה: כל הארצות" />;
}

function SmallWarning({ now, prev }: { now: number; prev: number | null }) {
  if (now >= MIN_STABLE && (prev === null || prev >= MIN_STABLE)) return null;
  return (
    <Alert severity="warning">
      יש רק {formatNumber(now)} עולים בתקופה שנבחרה{prev !== null ? ` ו-${formatNumber(prev)} בתקופה שלפני` : ""}. עם פחות מ-{MIN_STABLE} עולים ההתפלגות לא יציבה.
    </Alert>
  );
}

const MODES: { id: SexMode; label: string }[] = [
  { id: "both", label: "נשים מול גברים" }, { id: "women", label: "נשים" }, { id: "men", label: "גברים" }, { id: "all", label: "כולם" },
];
const WIDTHS: { id: AgeWidth; label: string }[] = [{ id: 1, label: "שנה" }, { id: 5, label: "5 שנים" }, { id: 10, label: "10 שנים" }];

function AgeSection({ rows, range, prev, countries, label, who, isPhone, onClear }: SliceProps) {
  const [mode, setMode] = useState<SexMode>("both");
  const [width, setWidth] = useState<AgeWidth>(10);
  const [note, setNote] = useState<string | null>(null);
  const [hover, setHover] = useState<number | null>(null);
  const [locked, setLocked] = useState<number | null>(null);
  const h = useMemo(() => buildAgeHist(rows, range, countries, width), [rows, range, countries, width]);
  const hp = useMemo(() => (prev ? buildAgeHist(rows, prev, countries, width) : null), [rows, prev, countries, width]);
  const active = locked ?? hover;
  const option = useMemo(() => ageHistOption(h, hp, mode, width, active, isPhone), [h, hp, mode, width, active, isPhone]);
  const bins = h.labels.length;
  // רוחב של שנה לא זמין בנשים מול גברים (יותר מדי עמודות צמודות)
  const chooseMode = (m: SexMode) => {
    setMode(m);
    if (m === "both" && width === 1) { setWidth(5); setNote("בנשים מול גברים אין רוחב של שנה (שתי עמודות לכל גיל צפופות מדי), ולכן עברנו ל-5 שנים."); }
    else setNote(null);
    setLocked(null);
  };
  const chooseWidth = (w: AgeWidth) => {
    setWidth(w);
    if (w === 1 && mode === "both") { setMode("all"); setNote("רוחב של שנה זמין רק לקבוצה אחת, ולכן עברנו ל\"כולם\". בנשים מול גברים שתי עמודות לכל גיל צפופות מדי."); }
    else setNote(null);
    setLocked(null); setHover(null);
  };
  const events = {
    updateAxisPointer: (p: unknown) => {
      const v = (p as { axesInfo?: { axisDim: string; value: number }[] }).axesInfo?.find((x) => x.axisDim === "x")?.value;
      setHover(typeof v === "number" ? v : null);
    },
    globalout: () => setHover(null),
    click: (p: unknown) => {
      const i = (p as { dataIndex?: number }).dataIndex;
      if (typeof i === "number") setLocked((l) => (l === i ? null : i));
    },
  };
  // מקלדת: חצים מזיזים, Enter/רווח נועלים, Escape משחרר. ציר הגיל משמאל לימין, כמו בתרשים
  const onKey = (e: KeyboardEvent) => {
    const cur = active ?? -1;
    if (e.key === "ArrowRight") { e.preventDefault(); setLocked(Math.min(bins - 1, cur + 1)); }
    else if (e.key === "ArrowLeft") { e.preventDefault(); setLocked(Math.max(0, cur < 0 ? 0 : cur - 1)); }
    else if (e.key === "Escape") setLocked(null);
    else if ((e.key === "Enter" || e.key === " ") && hover !== null) { e.preventDefault(); setLocked((l) => (l === hover ? null : hover)); }
  };
  const series = agePercents(h, mode);
  const before = hp ? agePercents(hp, mode) : null;
  const total = h.nW + h.nM;
  return (
    <Section title="3. גיל העולים בעת העלייה" action={<WhoChip countries={countries} label={label} onClear={onClear} />}>
      <Stack spacing={1.5}>
        <SmallWarning now={total} prev={hp ? hp.nW + hp.nM : null} />
        <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 1 }}>
          <Typography variant="body2" sx={{ fontWeight: 700, minWidth: 64 }}>מציגים:</Typography>
          {MODES.map((m) => (
            <Chip key={m.id} label={m.label} clickable onClick={() => chooseMode(m.id)} aria-pressed={mode === m.id}
              color={mode === m.id ? "primary" : "default"} variant={mode === m.id ? "filled" : "outlined"} />
          ))}
        </Box>
        <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 1 }}>
          <Typography variant="body2" sx={{ fontWeight: 700, minWidth: 64 }}>רוחב קבוצה:</Typography>
          {WIDTHS.map((w) => (
            <Chip key={w.id} label={w.label} clickable onClick={() => chooseWidth(w.id)} aria-pressed={width === w.id}
              color={width === w.id ? "primary" : "default"} variant={width === w.id ? "filled" : "outlined"} />
          ))}
        </Box>
        {note && <Alert severity="info" onClose={() => setNote(null)}>{note}</Alert>}
        <AgeDetail h={h} series={series} before={before} active={active} locked={locked !== null} />
        <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", columnGap: 2.5, rowGap: 0.5 }}>
          {series.map((s) => <LegendSwatch key={s.key} colors={[SEX_COLOR[s.key]]} width={16}>{SEX_NAME[s.key]}</LegendSwatch>)}
          {before && (
            // תמיד במקום, ומוסתר כשאין קבוצת גיל מודגשת, כדי שהתרשים לא יזוז בריחוף
            <Box component="span" sx={{ display: "inline-flex", alignItems: "center", gap: 0.75, fontSize: "0.9rem", visibility: active === null ? "hidden" : "visible" }}>
              <svg width="18" height="10" aria-hidden><line x1="0" y1="5" x2="18" y2="5" stroke="#8A96A3" strokeWidth="2" /></svg>
              קו אפור על העמודה המודגשת: הערך בתקופה הקודמת ({rangeLabel(prev as Range)})
            </Box>
          )}
        </Box>
        <Box tabIndex={0} onKeyDown={onKey} role="group"
          aria-label="היסטוגרמת גיל. חצים ימינה ושמאלה בוחרים קבוצת גיל, Escape מבטל."
          sx={{ borderRadius: 1, "&:focus-visible": { outline: "2px solid", outlineColor: "primary.main", outlineOffset: 2 } }}>
          <Chart
            title={`גיל העולים בעת העלייה: ${who}`} option={option} height={isPhone ? 320 : 380} onEvents={events}
            caption={`${mode === "both" ? "אחוז מכל מין בנפרד: כך משווים את התפלגות הגיל של נשים ושל גברים גם כשמספרם שונה." : "אחוז מכלל העולים בקבוצה."} ריחוף או נגיעה מציגים פרטים וקו אפור של התקופה הקודמת, לחיצה נועלת.`}
          />
        </Box>
      </Stack>
    </Section>
  );
}

interface AgeDetailProps {
  h: AgeHist; series: ReturnType<typeof agePercents>; before: ReturnType<typeof agePercents> | null; active: number | null; locked: boolean;
}

/** קבוצת הגיל שבה נמצא העולה האמצעי (חציון), לפי ההיסטוגרמה. */
function medianAge(counts: number[], labels: string[]): string {
  const total = counts.reduce((t, v) => t + v, 0);
  let acc = 0;
  for (let i = 0; i < counts.length; i++) { acc += counts[i]; if (acc >= total / 2) return labels[i] === "80+" ? "80 ומעלה" : labels[i]; }
  return "-";
}

/** התיבה הגדולה מעל התרשים: גובה קבוע, כדי שהתרשים לא יקפוץ כשהיא מתמלאת. */
function AgeDetail({ h, series, before, active, locked }: AgeDetailProps) {
  return (
    <Box aria-live="polite" sx={{ height: { xs: 212, md: 124 }, overflow: "hidden", border: 1, borderColor: "divider", borderRadius: 2, px: 2, py: 1.25, bgcolor: "#FAFBFC" }}>
      {active === null ? (
        <>
          <Typography variant="body1" sx={{ fontWeight: 800 }}>
            סך הכול: {formatNumber(h.nW + h.nM)} עולים
          </Typography>
          <Box sx={{ display: "flex", flexWrap: "wrap", columnGap: { xs: 3, md: 6 }, rowGap: 1, mt: 0.5 }}>
            {series.map((s) => {
              const all = h.nW + h.nM;
              return (
                <Box key={s.key}>
                  <Typography component="div" sx={{ color: SEX_COLOR[s.key], fontWeight: 800, fontSize: { xs: 28, md: 34 }, lineHeight: 1.15 }}>
                    {s.key === "all" ? formatNumber(s.n) : <Ltr>{`${all ? ((s.n / all) * 100).toFixed(0) : 0}%`}</Ltr>}
                  </Typography>
                  <Typography variant="body2">
                    {SEX_NAME[s.key]}{s.key === "all" ? "" : `: ${formatNumber(s.n)}`} · העולה האמצעי בגיל {medianAge(s.counts, h.labels)}
                  </Typography>
                </Box>
              );
            })}
          </Box>
        </>
      ) : (
        <>
          <Typography variant="body1" sx={{ fontWeight: 800 }}>
            {h.words[active]}{locked ? " · נעול (לחיצה נוספת משחררת)" : ""}
          </Typography>
          <Box sx={{ display: "flex", flexWrap: "wrap", columnGap: { xs: 3, md: 6 }, rowGap: 1, mt: 0.5 }}>
            {series.map((s, j) => {
              const b = before ? before[j] : null;
              const d = b ? s.values[active] - b.values[active] : null;
              return (
                <Box key={s.key}>
                  <Typography component="div" sx={{ color: SEX_COLOR[s.key], fontWeight: 800, fontSize: { xs: 28, md: 34 }, lineHeight: 1.15 }}>
                    <Ltr>{`${s.values[active].toFixed(1)}%`}</Ltr>
                  </Typography>
                  <Typography variant="body2">
                    {SEX_NAME[s.key]}: {formatNumber(s.counts[active])} עולים
                    {b && d !== null && <> · לפני: <Ltr>{`${b.values[active].toFixed(1)}%`}</Ltr> (<Ltr>{`${d >= 0 ? "+" : "−"}${Math.abs(d).toFixed(1)}`}</Ltr> נק׳)</>}
                  </Typography>
                </Box>
              );
            })}
          </Box>
        </>
      )}
    </Box>
  );
}

// ---------- 4. מקצוע ----------

function JobsSection({ rows, range, prev, countries, label, who, isPhone, onClear }: SliceProps) {
  const now = useMemo(() => buildJobCounts(rows, range, countries, NOT_A_JOB), [rows, range, countries]);
  const before = useMemo(() => (prev ? buildJobCounts(rows, prev, countries, NOT_A_JOB) : null), [rows, prev, countries]);
  const top = useMemo<JobRow[]>(() => [...now.counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10).map(([name, n]) => {
    const prevN = before ? before.counts.get(name) ?? 0 : null;
    return { name, n, pct: now.withJob ? (n / now.withJob) * 100 : 0, prevN, prevPct: before && prevN !== null && before.withJob ? (prevN / before.withJob) * 100 : null };
  }), [now, before]);
  const option = useMemo(() => (top.length ? jobsOption(top, isPhone) : null), [top, isPhone]);
  const inTop = top.reduce((t, r) => t + r.n, 0);
  const shares = useMemo(() => buildJobShares(rows, range, countries, NOT_WORKING, JOB_UNKNOWN), [rows, range, countries]);
  const sharesOpt = useMemo(() => jobSharesOption(shares, isPhone), [shares, isPhone]);
  return (
    <Section title="4. עשרת המקצועות הנפוצים" action={<WhoChip countries={countries} label={label} onClear={onClear} />}>
      <Stack spacing={1.5}>
        {now.withJob < MIN_STABLE && (
          <Alert severity="warning">יש רק {formatNumber(now.withJob)} עולים עם מקצוע רשום. עם פחות מ-{MIN_STABLE} עולים הדירוג לא יציב.</Alert>
        )}
        {option && (
          <Chart
            title={`עשרת המקצועות הנפוצים בעת העלייה: ${who}`} option={option} height={isPhone ? 560 : 440}
            caption="מספר העולים בכל מקצוע, מהגדול לקטן. בריחוף: האחוז מבעלי מקצוע והשינוי מהתקופה הקודמת."
          />
        )}
        <Typography variant="body2" color="textSecondary">
          {formatNumber(inTop)} עולים בעשרת המקצועות שבתרשים, ו-{formatNumber(now.withJob - inTop)} בשאר המקצועות. "עובד במקצועות חופשיים" ו"עצמאי" אינם מקצוע מסוים, ולכן אינם בדירוג, אבל הם נספרים בפס למטה עם בעלי המקצוע.
        </Typography>
        <Chart
          title={`כל העולים לפי מקצוע: ${who}`} option={sharesOpt} height={isPhone ? 110 : 84}
          caption="כל העולים בתקופה שנבחרה, בשלוש קבוצות. בריחוף: מספר העולים והאחוז."
        />
      </Stack>
    </Section>
  );
}
