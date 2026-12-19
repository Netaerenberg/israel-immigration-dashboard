// שאלת משנה 3: שינויים בהיקף העלייה ובהרכב העולים לאורך זמן, סביב אירועים עולמיים.
// אחראית: נטע. הממשק בקובץ הזה, הנתונים והתרשימים ב-src/pages/q3/.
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
import { useCallback, useMemo, useState } from "react";
import { Box, Chip, List, ListItemButton, ListSubheader, Stack, ToggleButton, ToggleButtonGroup, Typography } from "@mui/material";
import CardGrid from "../components/CardGrid";
import Chart from "../components/Chart";
import { FilterSection } from "../components/Filters";
import LegendSwatch from "../components/LegendSwatch";
import PageGuide from "../components/PageGuide";
import QuestionPage from "../components/QuestionPage";
import Section from "../components/Section";
import StatCard from "../components/StatCard";
import StatusMessage from "../components/StatusMessage";
import { useIsPhone } from "../hooks/useIsPhone";
import { LABELS } from "../lib/constants";
import { formatNumber, formatSigned, isolateLtr } from "../lib/format";
import { OTHER_LABEL } from "../lib/theme";
import type { Oleh } from "../lib/types";
import { ALL, TOP, buildDumbbell, type Bell } from "./q3/data";
import { dumbbellOption, pyramidOption, timelineOption } from "./q3/options";
import { NEUTRAL, REGIONS, SHADES, buildPalette, regionOf, tint, type Palette, type Region } from "./q3/palette";
import {
  EVENT_GROUPS, N_MONTHS, Q3_EVENTS, before, eventRange, monthIndex, monthLabel, rangeLabel, type Range, type Unit,
} from "./q3/periods";

const QUESTION =
  "כיצד השתנה היקף העלייה מכל ארץ מוצא בשנים 2015-2025, ומה השתנה בהרכב העולים ובדפוסי הקליטה סביב אירועים עולמיים מרכזיים?";

// ברירת מחדל: המלחמה בין רוסיה לאוקראינה
const DEFAULT_RANGE = eventRange(Q3_EVENTS.find((e) => e.id === "ukraine_invasion")!);

const UNIT_NAME: Record<Unit, string> = { country: "ארץ", subcont: "אזור" };

const inRange = (r: Oleh, [first, last]: Range) => {
  const i = monthIndex(r.year, r.month);
  return i >= first && i <= last;
};

export default function Q3Trends() {
  const [range, setRange] = useState<Range>(DEFAULT_RANGE);
  const [unit, setUnit] = useState<Unit>("country");
  const [selected, setSelected] = useState<string>(ALL);

  const chooseUnit = (u: Unit) => {
    setUnit(u);
    setSelected(ALL); // ארץ ואזור הם רשימות שונות
  };

  const extra = (
    <>
      <FilterSection title="תקופה להשוואה">
        <Typography sx={{ fontWeight: 700 }}>{rangeLabel(range)}</Typography>
        <EventPicker range={range} onRange={setRange} />
        <Typography variant="body2" color="textSecondary" sx={{ mt: 0.5 }}>או גררו על ציר הזמן כדי לבחור תקופה אחרת.</Typography>
      </FilterSection>
      <FilterSection title="השוואה לפי">
        <ToggleButtonGroup
          exclusive fullWidth size="small" color="primary" aria-label="השוואה לפי" value={unit}
          onChange={(_, v: Unit | null) => v && chooseUnit(v)}
        >
          <ToggleButton value="country">{LABELS.country}</ToggleButton>
          <ToggleButton value="subcont">{LABELS.subcont}</ToggleButton>
        </ToggleButtonGroup>
      </FilterSection>
    </>
  );

  const guide = (
    <PageGuide
      steps={[
        "בוחרים תקופה: אירוע בפאנל הסינון, או גרירה על ציר הזמן עצמו.",
        `משווים: מה השתנה בחלקה של כל ${UNIT_NAME[unit]} לעומת התקופה שלפני.`,
        `לוחצים על ${UNIT_NAME[unit]} כדי לראות אותה לאורך זמן ואת הגיל והמין של העולים ממנה.`,
      ]}
      notes={[{
        title: "צבעים",
        text: "ארצות מאותו אזור מקבלות גוונים של אותו צבע: הכהה ביותר לארץ הגדולה באזור. בכל התרשימים, צבע מלא הוא התקופה שנבחרה וצבע בהיר הוא התקופה שלפניה.",
      }]}
    />
  );

  return (
    <QuestionPage title="שינויים לאורך זמן: היקף העלייה והרכב העולים" question={QUESTION} hideYears guide={guide} extraFilters={extra}>
      {(rows) => (
        <Q3Charts rows={rows} range={range} onRange={setRange} unit={unit} selected={selected} onSelect={setSelected} />
      )}
    </QuestionPage>
  );
}

interface Q3ChartsProps {
  rows: Oleh[];
  range: Range;
  onRange: (r: Range) => void;
  unit: Unit;
  selected: string;
  onSelect: (s: string) => void;
}

function Q3Charts({ rows, range, onRange, unit, selected, onSelect }: Q3ChartsProps) {
  const isPhone = useIsPhone();
  const key = useCallback((r: Oleh) => (unit === "country" ? r.country : r.subcont), [unit]);
  const ref = useMemo(() => before(range), [range]);
  const pal = useMemo(() => buildPalette(rows, unit), [rows, unit]);

  // מספר העולים בכל חודש: לפי אזור (לתצוגת כלל העולים), ומתוכם הקבוצה שנבחרה
  const monthly = useMemo(() => {
    const all = new Array<number>(N_MONTHS).fill(0);
    const sel = new Array<number>(N_MONTHS).fill(0);
    const byRegion = new Map<Region, number[]>(REGIONS.map((g) => [g, new Array<number>(N_MONTHS).fill(0)]));
    for (const r of rows) {
      const i = monthIndex(r.year, r.month);
      all[i]++;
      byRegion.get(regionOf(r.subcont))![i]++;
      if (selected !== ALL && key(r) === selected) sel[i]++;
    }
    return { all, sel, byRegion };
  }, [rows, selected, key]);

  const now = useMemo(() => rows.filter((r) => inRange(r, range)), [rows, range]);
  const prev = useMemo(() => (ref ? rows.filter((r) => inRange(r, ref)) : []), [rows, ref]);
  const bells = useMemo(() => buildDumbbell(now, prev, key), [now, prev, key]);

  // ארץ שנבחרה ונשרה מהרשימה (למשל אחרי מעבר תקופה) עדיין מודגשת בציר הזמן, אבל לא בתרשים המשקולות
  const selectedNow = useMemo(() => (selected === ALL ? now : now.filter((r) => key(r) === selected)), [now, selected, key]);
  const selectedPrev = useMemo(() => (selected === ALL ? prev : prev.filter((r) => key(r) === selected)), [prev, selected, key]);

  const nowLabel = rangeLabel(range);
  const prevLabel = ref ? rangeLabel(ref) : "";
  const unitName = UNIT_NAME[unit];
  const selName = selected === ALL ? ALL : `עולי ${selected}`;

  const timeline = useMemo(
    () => timelineOption(monthly.all, monthly.sel, monthly.byRegion, selected, pal.color(selected), unit, range, ref, !isPhone),
    [monthly, selected, pal, unit, range, ref, isPhone],
  );
  const dumbbell = useMemo(
    () => dumbbellOption(bells, selected, nowLabel, prevLabel, pal),
    [bells, selected, nowLabel, prevLabel, pal],
  );
  const pyramid = useMemo(
    () => pyramidOption(selectedNow, selectedPrev, nowLabel, prevLabel, selected === ALL ? NEUTRAL : pal.color(selected)),
    [selectedNow, selectedPrev, nowLabel, prevLabel, selected, pal],
  );

  const onBrush = (p: unknown) => {
    const c = (p as { areas?: { coordRange?: [number, number] }[] }).areas?.[0]?.coordRange;
    if (!c) return;
    const a = Math.max(0, Math.round(Math.min(c[0], c[1])));
    const b = Math.min(N_MONTHS - 1, Math.round(Math.max(c[0], c[1])));
    if (b >= a) onRange([a, b]);
  };
  const onDumbbellClick = (p: unknown) => {
    const name = (p as { name?: string }).name;
    if (!name || name === OTHER_LABEL) return;
    onSelect(name === selected ? ALL : name);
  };

  const selectionChip = selected !== ALL && (
    <Chip label={selected} color="primary" variant="outlined" onDelete={() => onSelect(ALL)} aria-label={`ביטול הבחירה: ${selected}`} />
  );
  const timelineTitle = selected !== ALL
    ? `מספר העולים בכל חודש, ומתוכם ${selected}`
    : unit === "subcont" ? "מספר העולים בכל חודש לפי אזור מוצא, 2015-2025" : "מספר העולים בכל חודש, 2015-2025";

  return (
    <>
      <Section title="1. מתי עלו?" action={selectionChip}>
        <Chart
          title={timelineTitle}
          option={timeline}
          height={400}
          brushX
          onEvents={{ brushEnd: onBrush }}
          caption={
            (selected === ALL
              ? (unit === "subcont" ? "כל עמודה היא חודש, והיא מחולקת לפי אזור המוצא של העולים. " : "כל עמודה היא מספר העולים בחודש אחד. ")
              : `בצבע: ${selName}, על קו הבסיס כדי שיהיה קל להשוות את הגובה. באפור: שאר העולים. `) +
            `הרקע הכהה הוא התקופה שנבחרה (${nowLabel}), והרקע הבהיר הוא התקופה שלפניה באותו אורך` +
            (ref ? ` (${prevLabel})` : ", שאין לה נתונים כי התקופה מתחילה ב-2015") +
            ". גררו על התרשים כדי לבחור תקופה אחרת. הקווים המקווקווים מסמנים אירועים."
          }
        />
      </Section>

      {ref ? (
        <>
          <Summary now={now.length} prev={prev.length} bells={bells} pal={pal} />

          <Section title="2. מאיפה עלו?" action={selectionChip}>
            <Stack spacing={2}>
              <ColorKey />
              <Chart
                title={`חלקה של כל ${unitName} מוצא מכלל העולים: לפני ואחרי`}
                option={dumbbell}
                height={76 + bells.length * 36}
                onEvents={{ click: onDumbbellClick }}
                caption={
                  `כל שורה היא ${unitName}, בצבע של אזור המוצא שלה. העיגול הבהיר הוא התקופה שלפני, העיגול המלא הוא התקופה שנבחרה, ` +
                  `והקו ביניהם מראה כמה החלק השתנה ולאיזה כיוון. המספר בקצה השורה הוא השינוי בנקודות אחוז. מוצגות ${TOP} ה${unit === "country" ? "ארצות" : "אזורים"} הגדולים בשתי התקופות יחד. ` +
                  `לחצו על ${unitName} כדי להדגיש אותה בציר הזמן ולראות את הגיל והמין של העולים ממנה. לחיצה נוספת מבטלת את הבחירה.`
                }
              />
            </Stack>
          </Section>

          <Section title="3. מי עלה?" action={selectionChip}>
            <Chart
              title={`גיל ומין בעת העלייה, ${selName}`}
              option={pyramid}
              height={506}
              caption={
                `התפלגות הגיל והמין של ${selName}, באחוזים מכלל העולים בכל תקופה. גברים משמאל ונשים מימין. ` +
                `בכל קבוצת גיל, העמודה הכהה היא התקופה שנבחרה (${formatNumber(selectedNow.length)} עולים) ` +
                `והעמודה הבהירה היא התקופה שלפניה (${formatNumber(selectedPrev.length)} עולים). ` +
                `שימו לב: בתקופה עם מעט עולים ההתפלגות פחות יציבה.`
              }
            />
          </Section>
        </>
      ) : (
        <StatusMessage>התקופה שנבחרה מתחילה בתחילת הנתונים, ולכן אין תקופה קודמת להשוואה. בחרו תקופה מאוחרת יותר.</StatusMessage>
      )}
    </>
  );
}

/** רשימת האירועים, לפי קבוצות. כל אירוע בוחר 12 חודשים מתחילתו. */
function EventPicker({ range, onRange }: { range: Range; onRange: (r: Range) => void }) {
  return (
    <Box sx={{ mx: -1 }}>
      {EVENT_GROUPS.map((group) => (
        <List
          key={group} component="div" dense disablePadding aria-label={group}
          subheader={
            <ListSubheader component="div" disableSticky sx={{ px: 1, lineHeight: 2.2, fontSize: "0.75rem", bgcolor: "transparent" }}>
              {group}
            </ListSubheader>
          }
        >
          {Q3_EVENTS.filter((e) => e.group === group)
            .sort((a, b) => monthIndex(a.year, a.month) - monthIndex(b.year, b.month))
            .map((e) => {
              const r = eventRange(e);
              const active = r[0] === range[0] && r[1] === range[1];
              return (
                <ListItemButton
                  key={e.id} selected={active} aria-pressed={active} onClick={() => onRange(r)}
                  sx={{
                    px: 1, py: 0.5, gap: 1, borderRadius: 1, justifyContent: "space-between", fontSize: "0.85rem", lineHeight: 1.35,
                    "&.Mui-selected": { color: "primary.main", fontWeight: 700 },
                  }}
                >
                  {e.label}
                  <Box component="span" sx={{ fontSize: "0.75rem", fontWeight: 400, whiteSpace: "nowrap", color: "text.secondary" }}>
                    {monthLabel(monthIndex(e.year, e.month))}
                  </Box>
                </ListItemButton>
              );
            })}
        </List>
      ))}
    </Box>
  );
}

/** מקרא הצבעים: גוון לכל אזור, וגוונים שלו לארצות. */
function ColorKey() {
  return (
    <Box sx={{ display: "flex", flexWrap: "wrap", columnGap: 2.5, rowGap: 0.75, alignItems: "center" }}>
      <Typography variant="body2" sx={{ fontWeight: 700 }}>צבע = אזור מוצא:</Typography>
      {REGIONS.map((g) => <LegendSwatch key={g.name} colors={SHADES.map((t) => tint(g.hue, t))}>{g.name}</LegendSwatch>)}
    </Box>
  );
}

/** מספרים מרכזיים על ההשוואה בין שתי התקופות. */
function Summary({ now, prev, bells, pal }: { now: number; prev: number; bells: Bell[]; pal: Palette }) {
  const change = prev ? (now / prev - 1) * 100 : 0;
  const diff = (b: Bell) => b.now - b.prev;
  const ranked = bells.filter((b) => b.name !== OTHER_LABEL).sort((a, b) => diff(b) - diff(a));
  const up = ranked[0];
  const down = ranked[ranked.length - 1];
  const points = (b: Bell) => `${isolateLtr(formatSigned(diff(b) * 100))} נק׳ אחוז`;
  return (
    <CardGrid columns={4} mobileColumns={2}>
      <StatCard label="עולים בתקופה שנבחרה" value={formatNumber(now)} sub={`לעומת ${formatNumber(prev)} בתקופה שלפני`} accent={NEUTRAL} />
      <StatCard
        label="שינוי בהיקף העלייה" value={`${formatSigned(change, 0)}%`} accent={NEUTRAL}
        sub={change >= 0 ? "יותר עולים מבתקופה שלפני" : "פחות עולים מבתקופה שלפני"}
      />
      {up && <StatCard label="החלק שגדל הכי הרבה" value={up.name} sub={points(up)} accent={pal.region(up.name).hue} />}
      {down && <StatCard label="החלק שקטן הכי הרבה" value={down.name} sub={points(down)} accent={pal.region(down.name).hue} />}
    </CardGrid>
  );
}
