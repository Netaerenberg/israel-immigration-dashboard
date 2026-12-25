// שאלת משנה 3: היקף העלייה מכל ארץ והרכב הגיל והמין של העולים לאורך זמן, סביב אירועים עולמיים.
// אחראית: נטע. הממשק בקובץ הזה, הנתונים והתרשימים ב-src/pages/q3/.
//
// מבנה העמוד (פירוט ונימוקים בדו"ח, פרק 3). ארבעה תרשימים, לפי "סקירה קודם, אחר כך סינון ופרטים לפי דרישה":
// סרגל דביק: האירוע (או התקופה שנבחרה בגרירה) והתקופה שלפניה, באותו אורך. משותף לכל התרשימים.
// 1. מתי ומאיפה? סקירה ופירוט: כלל העולים בכל חודש (גרירה בוחרת תקופה, משולש בוחר אירוע), ומתחתיו לוחות
//                מקושרים לכל ארץ גדולה על אותו ציר זמן, עם מספר העולים והחלק מכלל העולים עכשיו ולפני.
// 2. על המפה:    מספר העולים מכל ארץ בתקופה שנבחרה. השינוי בריחוף ובלחיצה.
// 3. מה השתנה?  טבלה ממוינת לפי השינוי, עם קו מגמה קטן בכל שורה.
// 4. מי?          עקומות גיל לגברים ולנשים: התקופה שנבחרה מול התקופה שלפני, על אותו ציר.
// לחיצה על ארץ (בלוחות, במפה או בטבלה) בוחרת אותה בכל העמוד.
// העמוד הקודם (עמודות חודשיות, משקולות ופירמידה) הוא חלופה ב' בדו"ח.
//
// צבע: כחול = התקופה שנבחרה, אפור = התקופה שלפני וכל ההקשר. ארצות מזוהות לפי מיקום ושם, לא לפי צבע.
// במפה: גוונים של אותו כחול לפי מספר העולים בתקופה שנבחרה.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Alert, Box, Button, Chip, FormControlLabel, MenuItem, Stack, Switch, TextField, Typography,
} from "@mui/material";
import RestartAltRounded from "@mui/icons-material/RestartAltRounded";
import ZoomInMapRounded from "@mui/icons-material/ZoomInMapRounded";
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
import {
  MIN_STABLE, buildAges, buildChanges, buildMap, buildMonthly, buildPanels, seriesOf, topMovers, type Change,
} from "./q3/data";
import { loadWorld } from "./q3/geo";
import {
  ACCENT, EUROPE, MAP_PIECES, NO_OLIM, PREV, ageOption, countryFromMap, signedNumber, signedPercent, tableHeight, tableOption,
  timeLayout, timeOption, worldOption, type MapView,
} from "./q3/options";
import {
  Q3_EVENTS, before, defaultRange, eventRange, eventsIn, monthIndex, rangeAfterChange, rangeLabel, windowOf, type Range,
} from "./q3/periods";

const QUESTION =
  "כיצד השתנו היקף העלייה מכל ארץ מוצא והרכב הגיל והמין של העולים בשנים 2015-2025, סביב אירועים עולמיים מרכזיים?";

const inR = (i: number, r: Range | null) => r !== null && i >= r[0] && i <= r[1];
const sumAll = (a: number[], r: Range) => a.slice(r[0], r[1] + 1).reduce((t, v) => t + v, 0);

export default function Q3Trends() {
  // פאנל הסינון זהה לשאר העמודים. השנים שנבחרו קובעות את חלון הזמן ואת האירועים שאפשר לבחור.
  const [years, setYears] = useYears(); // משותף לכל העמודים. ריק = כל השנים
  const win = useMemo(() => windowOf(years), [years]);
  const [range, setRange] = useState<Range>(() => defaultRange(windowOf(years)));
  const [country, setCountry] = useState<string | null>(null);

  const chooseYears = (next: number[]) => {
    setYears(next);
    setRange(rangeAfterChange(range, win, windowOf(next)));
  };

  // השורות שהעמוד צריך: חלון השנים, וגם התקופה שלפני התקופה שנבחרה (גם אם היא מתחילה לפני החלון)
  const ref = useMemo(() => before(range), [range]);
  const keepRow = useCallback((r: Oleh) => {
    const i = monthIndex(r.year, r.month);
    return inR(i, win) || inR(i, ref);
  }, [win, ref]);

  const guide = (
    <PageGuide
      steps={[
        <><strong>בוחרים אירוע</strong> בסרגל שמעל התרשימים, או לוחצים על משולש בלוח העליון של תרשים 1. אפשר גם לגרור עליו כדי לבחור תקופה.</>,
        <><strong>לוחצים על ארץ</strong> בלוחות, במפה או בטבלה, כדי לראות אותה בכל העמוד. לחיצה נוספת מבטלת.</>,
        <><strong>מסננים</strong> שנים, מין וגיל בפאנל הסינון. השנים שבחרתם: {formatYears(years)}.</>,
      ]}
      notes={[
        { title: "תקופות", text: "תקופת אירוע היא 12 חודשים מחודש האירוע. היא מושווית תמיד לתקופה באותו אורך שלפניה, גם אם זו מתחילה לפני השנים שבסינון." },
        { title: "צבעים", text: "כחול הוא התקופה שנבחרה, ואפור הוא התקופה שלפני וכל השאר. במפה: כחול כהה יותר = יותר עולים." },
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
          rows={rows} win={win} range={range} onRange={setRange} country={country} onCountry={setCountry}
          onReset={() => { setRange(defaultRange(win)); setCountry(null); }}
        />
      )}
    </QuestionPage>
  );
}

interface BodyProps {
  rows: Oleh[];
  win: Range;
  range: Range;
  onRange: (r: Range) => void;
  country: string | null;
  onCountry: (c: string | null) => void;
  onReset: () => void;
}

function Q3Body({ rows, win, range, onRange, country, onCountry, onReset }: BodyProps) {
  const isPhone = useIsPhone();
  const ref = useMemo(() => before(range), [range]);
  // הציר מציג את חלון השנים, ומתחיל מוקדם יותר אם התקופה שלפני מתחילה לפניו
  const view = useMemo<Range>(() => [Math.min(win[0], ref ? ref[0] : win[0]), win[1]], [win, ref]);
  const event = eventsIn(win).find((e) => { const r = eventRange(e, win); return r[0] === range[0] && r[1] === range[1]; }) ?? null;
  const eventId = event?.id ?? null;

  const monthly = useMemo(() => buildMonthly(rows, (i) => inR(i, win) || inR(i, ref)), [rows, win, ref]);
  const changes = useMemo(() => (ref ? buildChanges(monthly, range, ref) : null), [monthly, range, ref]);
  // ארץ שנבחרה ואין ממנה עולים בסינון הנוכחי: הבחירה מתבטלת
  const known = country !== null && monthly.byCountry.has(country) ? country : null;
  useEffect(() => { if (country !== null && known === null) onCountry(null); }, [country, known, onCountry]);
  const who = known ?? "כלל העולים";
  const toggle = useCallback((c: string | undefined) => {
    if (!c || c === OTHER_LABEL) return;
    onCountry(c === known ? null : c);
  }, [known, onCountry]);

  const chooseEvent = (id: string) => {
    const e = Q3_EVENTS.find((x) => x.id === id);
    if (e) onRange(eventRange(e, win));
  };

  return (
    <>
      <EventBar win={win} range={range} prev={ref} eventId={eventId} onEvent={chooseEvent} country={known}
        onClearCountry={() => onCountry(null)} onReset={onReset} />
      {changes ? <Stats changes={changes.list} totNow={changes.totNow} totPrev={changes.totPrev} />
        : <StatusMessage>לתקופה הזו אין תקופה קודמת באותו אורך, כי הנתונים מתחילים בינואר 2015. בחרו אירוע מאוחר יותר או גררו על הלוח העליון.</StatusMessage>}

      <TimeSection monthly={monthly} view={view} range={range} prev={ref} eventId={eventId} win={win} country={known} isPhone={isPhone}
        totNow={changes?.totNow ?? sumAll(monthly.all, range)} totPrev={changes?.totPrev ?? 0} onRange={onRange} onEvent={chooseEvent} onCountry={toggle} />
      <MapSection changes={changes?.list ?? buildChanges(monthly, range, range).list.map((c) => ({ ...c, nPrev: 0, prev: 0 }))}
        hasPrev={changes !== null} country={known} isPhone={isPhone} onCountry={toggle} />
      {changes ? <TableSection changes={changes.list} monthly={monthly} view={view} range={range} prev={ref} country={known} isPhone={isPhone} onCountry={toggle} />
        : <Section title="3. מה השתנה?"><StatusMessage>אין תקופה קודמת להשוואה.</StatusMessage></Section>}
      <AgeSection rows={rows} range={range} prev={ref} country={known} who={who} isPhone={isPhone} />
    </>
  );
}

// ---------- הסרגל הדביק ----------

interface EventBarProps {
  win: Range;
  range: Range;
  prev: Range | null;
  eventId: string | null;
  onEvent: (id: string) => void;
  country: string | null;
  onClearCountry: () => void;
  onReset: () => void;
}

function EventBar({ win, range, prev, eventId, onEvent, country, onClearCountry, onReset }: EventBarProps) {
  const events = eventsIn(win).sort((a, b) => monthIndex(a.year, a.month) - monthIndex(b.year, b.month));
  const isDefault = range[0] === defaultRange(win)[0] && range[1] === defaultRange(win)[1] && country === null;
  return (
    <Box
      role="region" aria-label="התקופה שנבחרה"
      sx={{
        // דביק מתחת לסרגל העליון. בטלפון לא, כי הוא תופס שם שלוש שורות
        position: { xs: "static", sm: "sticky" }, top: { sm: 64, md: 85 }, zIndex: 5, bgcolor: "background.paper",
        border: 1, borderColor: "divider", borderRadius: 2, px: { xs: 1.5, md: 2 }, py: 1,
        display: "flex", flexWrap: "wrap", alignItems: "center", columnGap: 2, rowGap: 1,
      }}
    >
      <TextField
        select size="small" label="אירוע" value={eventId ?? "custom"} onChange={(e) => e.target.value !== "custom" && onEvent(e.target.value)}
        sx={{ minWidth: { xs: "100%", sm: 230 } }}
      >
        {events.map((e) => <MenuItem key={e.id} value={e.id}>{e.label}</MenuItem>)}
        {eventId === null && <MenuItem value="custom">{events.length ? "תקופה שנבחרה בגרירה" : "אין אירוע בשנים שבחרתם"}</MenuItem>}
      </TextField>
      <Box sx={{ display: "flex", flexWrap: "wrap", columnGap: 2, rowGap: 0.25, fontSize: "0.9rem" }}>
        <LegendSwatch colors={[ACCENT]}><span><strong>נבחרה:</strong> {rangeLabel(range)}</span></LegendSwatch>
        <LegendSwatch colors={[PREV]}><span><strong>לפני:</strong> {prev ? rangeLabel(prev) : "אין נתונים"}</span></LegendSwatch>
      </Box>
      {country && <Chip size="small" color="primary" variant="outlined" label={country} onDelete={onClearCountry} aria-label={`ביטול הבחירה: ${country}`} />}
      <Button size="small" startIcon={<RestartAltRounded />} onClick={onReset} disabled={isDefault} sx={{ ms: "auto" }}>איפוס</Button>
    </Box>
  );
}

// ---------- מספרים מרכזיים ----------

function Stats({ changes, totNow, totPrev }: { changes: Change[]; totNow: number; totPrev: number }) {
  const diff = (c: Change) => c.nNow - c.nPrev;
  const ranked = [...changes].sort((a, b) => diff(b) - diff(a));
  const up = ranked[0];
  const down = ranked[ranked.length - 1];
  const share = (c: Change) => {
    const pp = (c.now - c.prev) * 100;
    return `חלקה מכלל העולים: ${isolateLtr(`${pp >= 0 ? "+" : "−"}${Math.abs(pp).toFixed(1)}`)} נק׳ אחוז`;
  };
  const pct = signedPercent(totNow, totPrev);
  return (
    <CardGrid columns={4} mobileColumns={2}>
      <StatCard label="עולים בתקופה שנבחרה" value={formatNumber(totNow)} sub={`לעומת ${formatNumber(totPrev)} בתקופה שלפני`} />
      <StatCard label="שינוי במספר העולים" value={pct ?? "אין השוואה"} sub={totNow >= totPrev ? "יותר עולים מבתקופה שלפני" : "פחות עולים מבתקופה שלפני"} />
      {up && diff(up) > 0 && <StatCard label="הארץ שגדלה הכי הרבה" value={up.name} sub={`${isolateLtr(signedNumber(diff(up)))} עולים. ${share(up)}`} />}
      {down && diff(down) < 0 && <StatCard label="הארץ שקטנה הכי הרבה" value={down.name} sub={`${isolateLtr(signedNumber(diff(down)))} עולים. ${share(down)}`} />}
    </CardGrid>
  );
}

// ---------- 1. מתי ומאיפה? ----------

interface TimeProps {
  monthly: ReturnType<typeof buildMonthly>; view: Range; range: Range; prev: Range | null; eventId: string | null; win: Range;
  country: string | null; isPhone: boolean; totNow: number; totPrev: number;
  onRange: (r: Range) => void; onEvent: (id: string) => void; onCountry: (c: string | undefined) => void;
}

function TimeSection({ monthly, view, range, prev, eventId, win, country, isPhone, totNow, totPrev, onRange, onEvent, onCountry }: TimeProps) {
  const [free, setFree] = useState(false);
  const panels = useMemo(() => buildPanels(monthly, view, range, prev, country), [monthly, view, range, prev, country]);
  const { height } = timeLayout(panels.length, isPhone);
  const option = useMemo(
    () => timeOption(monthly.all, panels, view, range, prev, eventId, !free, country, isPhone, totNow, totPrev),
    [monthly, panels, view, range, prev, eventId, free, country, isPhone, totNow, totPrev],
  );
  const onBrush = (p: unknown) => {
    const c = (p as { areas?: { coordRange?: [number, number] }[] }).areas?.[0]?.coordRange;
    if (!c) return;
    // הבחירה בגרירה נשארת בתוך חלון השנים שבסינון
    const a = Math.max(win[0], Math.round(Math.min(c[0], c[1])));
    const b = Math.min(win[1], Math.round(Math.max(c[0], c[1])));
    if (b >= a) onRange([a, b]);
  };
  const onClick = (p: unknown) => {
    const d = p as { componentType?: string; componentIndex?: number; seriesIndex?: number; seriesName?: string; data?: { id?: string } };
    if (d.seriesName === "events" && d.data?.id) return onEvent(d.data.id);
    // כותרת 0 וסדרה 0 הן לוח כלל העולים
    const k = d.componentType === "title" ? d.componentIndex : d.seriesIndex;
    if (k !== undefined && k > 0) onCountry(panels[k - 1]?.name);
  };
  return (
    <Section
      title="1. מתי ומאיפה?"
      action={<FormControlLabel control={<Switch size="small" checked={free} onChange={(e) => setFree(e.target.checked)} />} label="סולם נפרד לכל ארץ" sx={{ ms: "auto" }} />}
    >
      <Stack spacing={1.5}>
        {free && <Alert severity="warning">לכל ארץ סולם משלה, ולכן אי אפשר להשוות גבהים בין הלוחות של הארצות.</Alert>}
        <Chart
          title="מספר העולים בכל חודש: כלל העולים, ומתחת לכל ארץ גדולה" option={option} height={height} brushX
          onEvents={{ brushEnd: onBrush, click: onClick }}
          caption="גררו על הלוח העליון כדי לבחור תקופה, או לחצו על משולש כדי לבחור אירוע; לחיצה על ארץ בוחרת אותה בכל העמוד."
        />
      </Stack>
    </Section>
  );
}

// ---------- 2. על המפה ----------

interface MapProps { changes: Change[]; hasPrev: boolean; country: string | null; isPhone: boolean; onCountry: (c: string | undefined) => void }

function MapSection({ changes, hasPrev, country, isPhone, onCountry }: MapProps) {
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [view, setView] = useState<MapView | null>(null);
  const viewRef = useRef<MapView | null>(null);
  useEffect(() => { loadWorld().then(() => setReady(true), () => setFailed(true)); }, []);
  const { values, missing } = useMemo(() => buildMap(changes), [changes]);
  // מצב הזום נשמר בין ציורים (בחירת ארץ לא מחזירה את המפה לתצוגה המלאה)
  const option = useMemo(() => (ready ? worldOption(values, country, view ?? viewRef.current) : null), [ready, values, country, view]);
  const setBoth = (v: MapView | null) => { viewRef.current = v; setView(v); };
  const events = {
    click: (p: unknown) => onCountry(countryFromMap((p as { name?: string }).name ?? "")),
    georoam: (_: unknown, chart?: { getOption: () => unknown }) => {
      const s = (chart?.getOption() as { series?: { zoom?: number; center?: number[] }[] } | undefined)?.series?.[0];
      if (s?.zoom !== undefined && s.center) viewRef.current = { zoom: s.zoom, center: s.center };
    },
  };
  const lost = missing.filter((c) => c.nNow > 0);
  // פרטי השינוי של הארץ שנבחרה, מתחת למפה (ולא רק בריחוף)
  const sel = changes.find((c) => c.name === country);
  const pct = sel ? signedPercent(sel.nNow, sel.nPrev) : null;
  return (
    <Section
      title="2. על המפה"
      action={
        <Stack direction="row" spacing={1} sx={{ ms: "auto" }}>
          <Button size="small" variant="outlined" startIcon={<ZoomInMapRounded />} onClick={() => setBoth(EUROPE)}>זום לאירופה</Button>
          <Button size="small" startIcon={<RestartAltRounded />} onClick={() => setBoth(null)}>כל העולם</Button>
        </Stack>
      }
    >
      <Stack spacing={1.5}>
        {failed && <StatusMessage severity="error">לא הצלחנו לטעון את גבולות המדינות.</StatusMessage>}
        {option && (
          <Chart
            title="מספר העולים מכל ארץ בתקופה שנבחרה" option={option} height={isPhone ? 230 : 420}
            onEvents={events}
            caption="ככל שהכחול כהה יותר, הגיעו יותר עולים. ריחוף או לחיצה על ארץ מראים את השינוי לעומת התקופה שלפני."
          />
        )}
        <Box role="list" aria-label="מקרא המפה: מספר עולים" sx={{ display: "flex", flexWrap: "wrap", columnGap: 2.5, rowGap: 0.75 }}>
          {MAP_PIECES.map((p) => <Box role="listitem" key={p.label}><LegendSwatch colors={[p.color]} width={18}>{p.label}</LegendSwatch></Box>)}
          <Box role="listitem"><LegendSwatch colors={[NO_OLIM]} width={18}>אין עולים</LegendSwatch></Box>
        </Box>
        {sel && (
          <Typography variant="body2" aria-live="polite">
            <strong>{sel.name}:</strong> {formatNumber(sel.nNow)} עולים בתקופה שנבחרה
            {hasPrev && <>, לעומת {formatNumber(sel.nPrev)} בתקופה שלפני (<bdi>{signedNumber(sel.nNow - sel.nPrev)}{pct ? `, ${pct}` : ""}</bdi>)</>}.
          </Typography>
        )}
        {lost.length > 0 && (
          <Typography variant="body2" color="textSecondary">
            לא מוצגים במפה (אין להם גבול נפרד, או שהם כבר לא קיימים):{" "}
            {lost.map((c) => `${c.name} (${formatNumber(c.nNow)})`).join(", ")}.
          </Typography>
        )}
      </Stack>
    </Section>
  );
}

// ---------- 3. מה השתנה? ----------

interface TableProps {
  changes: Change[]; monthly: ReturnType<typeof buildMonthly>; view: Range; range: Range; prev: Range | null; country: string | null;
  isPhone: boolean; onCountry: (c: string | undefined) => void;
}

function TableSection({ changes, monthly, view, range, prev, country, isPhone, onCountry }: TableProps) {
  const items = useMemo(() => topMovers(changes, country), [changes, country]);
  const option = useMemo(
    () => tableOption(items, items.map((c) => seriesOf(monthly, c.name)), view, range, prev, country, isPhone),
    [items, monthly, view, range, prev, country, isPhone],
  );
  const onClick = (p: unknown) => {
    const d = p as { componentType?: string; info?: string; seriesName?: string };
    onCountry(d.componentType === "graphic" ? d.info : d.seriesName);
  };
  return (
    <Section title="3. מה השתנה?">
      <Chart
        title="10 הארצות שהשתנו הכי הרבה, מהעלייה הגדולה לירידה הגדולה" option={option} height={tableHeight(items.length)}
        onEvents={{ click: onClick }}
        caption="המספרים הם עולים בכל תקופה. קו המגמה מראה את הצורה לאורך זמן (לכל שורה סולם משלה), והחלק הכחול הוא התקופה שנבחרה."
      />
    </Section>
  );
}

// ---------- 4. מי? ----------

function AgeSection({ rows, range, prev, country, who, isPhone }: { rows: Oleh[]; range: Range; prev: Range | null; country: string | null; who: string; isPhone: boolean }) {
  const now = useMemo(() => buildAges(rows, range, country), [rows, range, country]);
  const prevAges = useMemo(() => (prev ? buildAges(rows, prev, country) : null), [rows, prev, country]);
  const option = useMemo(() => ageOption(now, prevAges, isPhone), [now, prevAges, isPhone]);
  const small = now.n < MIN_STABLE || (prevAges !== null && prevAges.n < MIN_STABLE);
  return (
    <Section title="4. מי?">
      <Stack spacing={1.5}>
        {small && (
          <Alert severity="warning">
            יש רק {formatNumber(now.n)} עולים בתקופה שנבחרה{prevAges ? ` ו-${formatNumber(prevAges.n)} בתקופה שלפני` : ""}. עם פחות מ-{MIN_STABLE} עולים ההתפלגות לא יציבה.
          </Alert>
        )}
        <Chart
          title={`גיל ומין: ${who}`} option={option} height={isPhone ? 490 : 380}
          caption={prevAges ? "אחוז מכלל העולים בכל תקופה: קו כחול לתקופה שנבחרה, קו אפור מקווקו לתקופה שלפני." : "אחוז מכלל העולים בתקופה שנבחרה."}
        />
      </Stack>
    </Section>
  );
}
