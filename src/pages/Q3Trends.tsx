// שאלת משנה 3: היקף העלייה מכל ארץ והרכב הגיל והמין של העולים לאורך זמן, סביב אירועים עולמיים.
// אחראית: נטע. הממשק בקובץ הזה, הנתונים והתרשימים ב-src/pages/q3/.
//
// מבנה העמוד (פירוט ונימוקים בדו"ח, פרק 3), לפי "סקירה קודם, אחר כך סינון ופרטים לפי דרישה":
// סרגל אירוע: בוחרים אירוע (או גוררים על תרשים 1). התקופה שלו (12 חודשים) מושווית ל-12 החודשים שלפניה.
// 1. מתי?  מספר העולים בכל חודש, ועליו הממוצע החודשי בתקופה שנבחרה ובתקופה שלפני, עם השינוי באחוזים.
// 2. מאיפה? מפת עולם: מספר העולים מכל ארץ בתקופה שנבחרה. לחיצה על ארץ פותחת מתחת למפה את הפרטים שלה
//           (לפני ואחרי, חלק מכלל העולים, וגרף לאורך זמן). ריחוף מראה את השינוי.
// 3. מי?   עיגולים לפי גיל ומין: שורה לנשים ושורה לגברים, עיגול לכל קבוצת גיל, מלא (עכשיו) מול טבעת (לפני).
// הארץ שנבחרה במפה משפיעה גם על תרשים 3. העמוד הקודם (עמודות חודשיות, משקולות ופירמידה) הוא חלופה ב' בדו"ח.
//
// צבע: כחול = התקופה שנבחרה, אפור = התקופה שלפני וכל ההקשר. במפה: גוונים של אותו כחול לפי מספר העולים.
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Alert, Box, Button, Chip, IconButton, MenuItem, Stack, TextField, Typography } from "@mui/material";
import ChevronLeftRounded from "@mui/icons-material/ChevronLeftRounded";
import ChevronRightRounded from "@mui/icons-material/ChevronRightRounded";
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
import { MIN_STABLE, buildAges, buildChanges, buildMap, buildMonthly, seriesOf, type Change } from "./q3/data";
import { loadWorld } from "./q3/geo";
import {
  EUROPE, MAP_PIECES, NO_OLIM, bubbleOption, countryFromMap, signedNumber, signedPercent, trendOption, worldOption, type MapView,
} from "./q3/options";
import {
  Q3_EVENTS, before, defaultRange, eventRange, eventsIn, monthIndex, monthLabel, rangeAfterChange, rangeLabel, windowOf, type Range,
} from "./q3/periods";

const QUESTION =
  "כיצד השתנו היקף העלייה מכל ארץ מוצא והרכב הגיל והמין של העולים בשנים 2015-2025, סביב אירועים עולמיים מרכזיים?";

const inR = (i: number, r: Range | null) => r !== null && i >= r[0] && i <= r[1];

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
        <><strong>בוחרים אירוע</strong> בסרגל הכחול, עם החיצים או מהרשימה, או לוחצים על משולש בתרשים 1. אפשר גם לגרור על תרשים 1 כדי לבחור תקופה.</>,
        <><strong>לוחצים על ארץ</strong> במפה כדי לראות את הפרטים שלה מתחת למפה, ואת הגיל והמין של העולים ממנה. לחיצה נוספת מבטלת.</>,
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
      <EventBar win={win} range={range} prev={ref} eventId={eventId} onEvent={chooseEvent} onReset={onReset} />
      {changes ? <Stats changes={changes.list} totNow={changes.totNow} totPrev={changes.totPrev} />
        : <StatusMessage>לתקופה הזו אין תקופה קודמת באותו אורך, כי הנתונים מתחילים בינואר 2015. בחרו אירוע מאוחר יותר או גררו על תרשים 1.</StatusMessage>}
      <TrendSection values={monthly.all} view={view} range={range} prev={ref} eventId={eventId} win={win} isPhone={isPhone}
        onRange={onRange} onEvent={chooseEvent} />
      <MapSection changes={changes?.list ?? null} monthly={monthly} view={view} range={range} prev={ref} eventId={eventId}
        totNow={changes?.totNow ?? 0} totPrev={changes?.totPrev ?? 0} country={known} isPhone={isPhone} onCountry={toggle} />
      <AgeSection rows={rows} range={range} prev={ref} country={known} who={who} isPhone={isPhone} onClear={() => onCountry(null)} />
    </>
  );
}

// ---------- סרגל האירוע ----------

interface EventBarProps {
  win: Range; range: Range; prev: Range | null; eventId: string | null; onEvent: (id: string) => void; onReset: () => void;
}

/** בחירת האירוע: בולטת, בראש העמוד ודביקה. שם האירוע בגדול, חיצים לאירוע הקודם והבא, והתקופות במילים. */
function EventBar({ win, range, prev, eventId, onEvent, onReset }: EventBarProps) {
  const events = eventsIn(win).sort((a, b) => monthIndex(a.year, a.month) - monthIndex(b.year, b.month));
  const k = events.findIndex((e) => e.id === eventId);
  const isDefault = range[0] === defaultRange(win)[0] && range[1] === defaultRange(win)[1];
  const step = (d: number) => {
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
        <IconButton aria-label="האירוע הקודם" onClick={() => step(-1)} disabled={events.length === 0 || k === 0} sx={{ color: "inherit" }}>
          <ChevronRightRounded />
        </IconButton>
        <TextField
          select size="small" value={eventId ?? "custom"} onChange={(e) => e.target.value !== "custom" && onEvent(e.target.value)}
          slotProps={{ htmlInput: { "aria-label": "בחירת אירוע" } }}
          sx={{ flex: 1, minWidth: { xs: 0, md: 300 }, bgcolor: "background.paper", borderRadius: 1, "& .MuiSelect-select": { fontSize: { xs: "1rem", md: "1.15rem" }, fontWeight: 800, py: 1, overflow: "hidden", textOverflow: "ellipsis" } }}
        >
          {events.map((e) => <MenuItem key={e.id} value={e.id}>{e.label} · {monthLabel(monthIndex(e.year, e.month))}</MenuItem>)}
          {eventId === null && <MenuItem value="custom">{events.length ? "תקופה שבחרתם בגרירה" : "אין אירוע בשנים שבחרתם"}</MenuItem>}
        </TextField>
        <IconButton aria-label="האירוע הבא" onClick={() => step(1)} disabled={events.length === 0 || k === events.length - 1} sx={{ color: "inherit" }}>
          <ChevronLeftRounded />
        </IconButton>
      </Stack>
      <Box sx={{ display: "flex", flexWrap: "wrap", columnGap: 2.5, rowGap: 0.25, fontSize: "0.95rem" }}>
        <span><strong>התקופה שנבחרה:</strong> {rangeLabel(range)}</span>
        <span><strong>לעומת:</strong> {prev ? rangeLabel(prev) : "אין נתונים"}</span>
      </Box>
      <Button size="small" variant="outlined" color="inherit" startIcon={<RestartAltRounded />} onClick={onReset} disabled={isDefault}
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

// ---------- 1. מתי? ----------

interface TrendProps {
  values: number[]; view: Range; range: Range; prev: Range | null; eventId: string | null; win: Range; isPhone: boolean;
  onRange: (r: Range) => void; onEvent: (id: string) => void;
}

function TrendSection({ values, view, range, prev, eventId, win, isPhone, onRange, onEvent }: TrendProps) {
  const option = useMemo(() => trendOption(values, view, range, prev, eventId, isPhone, "כלל העולים"), [values, view, range, prev, eventId, isPhone]);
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
        title="מספר העולים בכל חודש, והממוצע החודשי לפני ואחרי" option={option} height={isPhone ? 320 : 380} brushX
        onEvents={{ brushEnd: onBrush, click: onClick }}
        caption="הקו הכחול הוא הממוצע החודשי בתקופה שנבחרה, והמקווקו האפור בתקופה שלפני. משולש על הציר בוחר אירוע, וגרירה בוחרת תקופה."
      />
    </Section>
  );
}

// ---------- 2. מאיפה? ----------

interface MapProps {
  changes: Change[] | null; monthly: ReturnType<typeof buildMonthly>; view: Range; range: Range; prev: Range | null; eventId: string | null;
  totNow: number; totPrev: number; country: string | null; isPhone: boolean; onCountry: (c: string | undefined) => void;
}

function MapSection({ changes, monthly, view, range, prev, eventId, totNow, totPrev, country, isPhone, onCountry }: MapProps) {
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [mapView, setMapView] = useState<MapView | null>(null);
  const viewRef = useRef<MapView | null>(null);
  useEffect(() => { loadWorld().then(() => setReady(true), () => setFailed(true)); }, []);
  // בלי תקופה קודמת: רק מספר העולים בתקופה שנבחרה
  const list = useMemo<Change[]>(() => changes ?? [...monthly.byCountry.entries()].map(([name, v]) => {
    const nNow = v.slice(range[0], range[1] + 1).reduce((t, x) => t + x, 0);
    return { name, nNow, nPrev: 0, now: 0, prev: 0 };
  }).filter((c) => c.nNow > 0), [changes, monthly, range]);
  const { values, missing } = useMemo(() => buildMap(list), [list]);
  // מצב הזום נשמר בין ציורים (בחירת ארץ לא מחזירה את המפה לתצוגה המלאה)
  const option = useMemo(() => (ready ? worldOption(values, country, mapView ?? viewRef.current) : null), [ready, values, country, mapView]);
  const setBoth = (v: MapView | null) => { viewRef.current = v; setMapView(v); };
  const events = {
    click: (p: unknown) => onCountry(countryFromMap((p as { name?: string }).name ?? "")),
    georoam: (_: unknown, chart?: { getOption: () => unknown }) => {
      const s = (chart?.getOption() as { series?: { zoom?: number; center?: number[] }[] } | undefined)?.series?.[0];
      if (s?.zoom !== undefined && s.center) viewRef.current = { zoom: s.zoom, center: s.center };
    },
  };
  const lost = missing.filter((c) => c.nNow > 0);
  const sel = list.find((c) => c.name === country) ?? null;
  // בלי ארץ נבחרת: הארצות שהשתנו הכי הרבה, כקיצור דרך ללחיצה
  const movers = useMemo(() => [...list].sort((a, b) => Math.abs(b.nNow - b.nPrev) - Math.abs(a.nNow - a.nPrev)).slice(0, 6), [list]);
  return (
    <Section
      title="2. מאיפה?"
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
            title="מספר העולים מכל ארץ בתקופה שנבחרה" option={option} height={isPhone ? 230 : 420} onEvents={events}
            caption="ככל שהכחול כהה יותר, הגיעו יותר עולים. לחצו על ארץ כדי לראות את הפרטים שלה מתחת למפה."
          />
        )}
        <Box role="list" aria-label="מקרא המפה: מספר עולים" sx={{ display: "flex", flexWrap: "wrap", columnGap: 2.5, rowGap: 0.75 }}>
          {MAP_PIECES.map((p) => <Box role="listitem" key={p.label}><LegendSwatch colors={[p.color]} width={18}>{p.label}</LegendSwatch></Box>)}
          <Box role="listitem"><LegendSwatch colors={[NO_OLIM]} width={18}>אין עולים</LegendSwatch></Box>
        </Box>
        {sel ? (
          <CountryDetail c={sel} values={seriesOf(monthly, sel.name)} view={view} range={range} prev={prev} eventId={eventId}
            totNow={totNow} totPrev={totPrev} isPhone={isPhone} onClose={() => onCountry(sel.name)} />
        ) : (
          <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 1 }}>
            <Typography variant="body2" sx={{ fontWeight: 700 }}>{prev ? "השתנו הכי הרבה:" : "הכי הרבה עולים:"}</Typography>
            {movers.map((c) => (
              <Chip key={c.name} size="small" variant="outlined" clickable onClick={() => onCountry(c.name)}
                label={prev ? <>{c.name} <bdi>{signedNumber(c.nNow - c.nPrev)}</bdi></> : `${c.name} ${formatNumber(c.nNow)}`} />
            ))}
          </Box>
        )}
        {lost.length > 0 && (
          <Typography variant="body2" color="textSecondary">
            לא מוצגים במפה (אין להם גבול נפרד, או שהם כבר לא קיימים): {lost.map((c) => `${c.name} (${formatNumber(c.nNow)})`).join(", ")}.
          </Typography>
        )}
      </Stack>
    </Section>
  );
}

interface DetailProps {
  c: Change; values: number[]; view: Range; range: Range; prev: Range | null; eventId: string | null; totNow: number; totPrev: number;
  isPhone: boolean; onClose: () => void;
}

/** הפרטים של הארץ שנבחרה במפה: מספרים לפני ואחרי, החלק מכלל העולים, וגרף לאורך זמן. */
function CountryDetail({ c, values, view, range, prev, eventId, totNow, totPrev, isPhone, onClose }: DetailProps) {
  const option = useMemo(() => trendOption(values, view, range, prev, eventId, isPhone, c.name, false), [values, view, range, prev, eventId, isPhone, c.name]);
  const share = (n: number, t: number) => `${t ? ((n / t) * 100).toFixed(1) : "0.0"}%`;
  return (
    <Box sx={{ border: 2, borderColor: "primary.main", borderRadius: 2, p: { xs: 1.5, md: 2.5 } }} aria-live="polite">
      <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 1.5 }}>
        <Typography variant="h3">{c.name}</Typography>
        <Button size="small" onClick={onClose} sx={{ ms: "auto" }}>סגירה</Button>
      </Box>
      <CardGrid columns={3} mobileColumns={2}>
        <StatCard label="עולים בתקופה שנבחרה" value={formatNumber(c.nNow)} sub={prev ? `לעומת ${formatNumber(c.nPrev)} בתקופה שלפני` : undefined} />
        {prev && <StatCard label="שינוי" value={signedPercent(c.nNow, c.nPrev) ?? signedNumber(c.nNow - c.nPrev)} sub={`${isolateLtr(signedNumber(c.nNow - c.nPrev))} עולים`} />}
        {prev && <StatCard label="חלק מכלל העולים" value={share(c.nNow, totNow)} sub={`היה ${share(c.nPrev, totPrev)} בתקופה שלפני`} />}
      </CardGrid>
      <Box sx={{ mt: 2 }}>
        <Chart title={`מספר העולים בכל חודש: ${c.name}`} option={option} height={isPhone ? 260 : 300}
          caption="כחול: התקופה שנבחרה. הקווים האופקיים הם הממוצע החודשי בכל תקופה." />
      </Box>
    </Box>
  );
}

// ---------- 3. מי? ----------

interface AgeProps { rows: Oleh[]; range: Range; prev: Range | null; country: string | null; who: string; isPhone: boolean; onClear: () => void }

function AgeSection({ rows, range, prev, country, who, isPhone, onClear }: AgeProps) {
  const now = useMemo(() => buildAges(rows, range, country), [rows, range, country]);
  const prevAges = useMemo(() => (prev ? buildAges(rows, prev, country) : null), [rows, prev, country]);
  const height = isPhone ? 620 : 300;
  const option = useMemo(() => bubbleOption(now, prevAges, isPhone, height), [now, prevAges, isPhone, height]);
  const small = now.n < MIN_STABLE || (prevAges !== null && prevAges.n < MIN_STABLE);
  // משפט אחד שמסכם את מה שרואים: אחוז הנשים, והקבוצה הגדולה ביותר
  const women = now.women.reduce((t, v) => t + v, 0);
  const cells = [...now.women.map((v, i) => ({ v, i, sex: "נשים" })), ...now.men.map((v, i) => ({ v, i, sex: "גברים" }))];
  const top = cells.reduce((m, c) => (c.v > m.v ? c : m), cells[0]);
  const ageLabel = (i: number) => (i === 16 ? "80 ומעלה" : `${i * 5}-${i * 5 + 4}`);
  return (
    <Section title="3. מי?" action={country && <Chip size="small" color="primary" variant="outlined" label={country} onDelete={onClear} aria-label={`ביטול הבחירה: ${country}`} />}>
      <Stack spacing={1.5}>
        {small && (
          <Alert severity="warning">
            יש רק {formatNumber(now.n)} עולים בתקופה שנבחרה{prevAges ? ` ו-${formatNumber(prevAges.n)} בתקופה שלפני` : ""}. עם פחות מ-{MIN_STABLE} עולים ההתפלגות לא יציבה.
          </Alert>
        )}
        {now.n > 0 && (
          <Typography variant="body1">
            <bdi>{women.toFixed(0)}%</bdi> מהעולים הן נשים. הקבוצה הגדולה ביותר: {top.sex} בגיל <bdi>{ageLabel(top.i)}</bdi> (<bdi>{top.v.toFixed(1)}%</bdi>).
          </Typography>
        )}
        <Chart
          title={`גיל ומין: ${who}`} option={option} height={height}
          caption={prevAges ? "גודל העיגול = אחוז מכלל העולים. עיגול כחול: התקופה שנבחרה. טבעת אפורה: התקופה שלפני." : "גודל העיגול = אחוז מכלל העולים בתקופה שנבחרה."}
        />
      </Stack>
    </Section>
  );
}
