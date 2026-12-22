// שאלת משנה 4: מחשבון "לאן הגיעו עולים כמוך".
// אחראית: תהל ולינוי. הממשק בקובץ הזה, הנתונים והתרשימים ב-src/pages/q4/.
// המודל רץ מראש בפייתון (scripts/q4_model.py), והתוצאות נטענות מ-public/data/q4.json.
//
// החלטות העיצוב (פירוט ונימוקים בדו"ח, פרק 3):
// 1. מחשבון ולא תחזית אחת: בדקנו בנתונים שאפילו עולים עם מאפיינים זהים מתפזרים ליישובים שונים
//    (המודל מדויק רק מעט יותר מניחוש), ולכן מוצגות הסתברויות ולא תשובה אחת.
// 2. בחירת הפרופיל בפס רוחב מתחת להסבר על העמוד, ברקע ורוד-שזיף בהיר, ולא בפאנל הסינון שבצד: זה קלט למחשבון
//    (עולה אחד), ולא סינון של קבוצה, ולכן הוא שונה מהמסננים של שאר העמודים (בעקבות הפגישה עם המתרגל).
// 3. בצירוף עם 30 עולים לפחות מוצג מה שקרה בפועל. בצירוף עם פחות מוצגת הערכת המודל,
//    והמפה והיישובים מוצגים לקבוצה הרחבה יותר (אותה ארץ, גיל ומין, כל המקצועות).
// 4. השוואה לכלל העולים בעמודות הפרש: לכל תשובה עמודה שיוצאת מקו האפס, באורך הפער בנקודות אחוז.
//    ימינה בשזיף = יותר מכלל העולים, שמאלה באפור = פחות. אורך מבסיס משותף, ושונה מעמודה-על-צל של עמוד 1.
//    הצבע המוביל בעמוד שזיף, ולא הכחול של עמוד 1 או הירוק של עמוד 2.
// 5. מפה: נקודה לכל יישוב במיקומו. הצבע הוא אחוז העולים כמוך (בהירות של שזיף), או היחס לכלל העולים
//    (סולם מתפצל סביב 1). עשרת היישובים שבתרשים לצד המפה מסומנים במסגרת שחורה.
// 6. סעיף אמינות: המודל מול ניחוש נאיבי ומול ניחוש לפי ארץ בלבד, מה משפיע על התחזית, ומה מגביל אותה.
import { useMemo, useRef, useState } from "react";
import { Box, MenuItem, Stack, TextField, ToggleButton, ToggleButtonGroup, Typography } from "@mui/material";
import CardGrid from "../components/CardGrid";
import Chart from "../components/Chart";
import { FilterSection } from "../components/Filters";
import LegendSwatch from "../components/LegendSwatch";
import PageGuide from "../components/PageGuide";
import PageHeader from "../components/PageHeader";
import { ContentSkeleton } from "../components/PageSkeleton";
import Section from "../components/Section";
import StatCard from "../components/StatCard";
import StatusMessage from "../components/StatusMessage";
import { useIsPhone } from "../hooks/useIsPhone";
import { formatNumber, formatPercent } from "../lib/format";
import {
  MIN_N, MIN_TOWN_N, TARGET_KEYS, TOP_TOWNS, argmax, choiceKey, defaultChoice, displayGroup, profileIndex, toShares,
  useIsraelMap, useQ4, type Choice, type FeatureKey, type Q4Data, type TargetKey,
} from "./q4/data";
import {
  ACCENT, BAR_BG, BAR_BORDER, LESS, PLUMS, RATIO_PIECES, accuracyOption, inPiece, shareMax, diffOption, importanceOption, mapOption, shortClass, townsOption,
  type MapMode, type MapPoint, type MapView,
} from "./q4/options";

const QUESTION =
  "בהינתן ארץ המוצא, הגיל, המין והמקצוע של עולה, לאילו יישובים ואזורים הגיעו בעבר עולים עם מאפיינים דומים, ועד כמה אפשר לנבא זאת?";
// ביטויים שקשורים זה לזה (כמו "ימינה = יותר מהרגיל") כתובים עם רווח קשיח, כדי שלא ייחתכו בין שתי שורות
const NB = "\u00A0"; // רווח קשיח

export default function Q4Prediction() {
  const q4 = useQ4();
  const [choice, setChoice] = useState<Choice | null>(null);
  const data = q4.data;
  const current = choice ?? (data ? defaultChoice(data) : null);
  const years = data?.years ?? [2015, 2025];

  const guide = (
    <PageGuide
      steps={[
        <><strong>בוחרים פרופיל</strong> בפס הוורוד: ארץ מוצא, גיל, מין ומקצוע. העמוד נפתח עם הפרופיל הנפוץ ביותר.</>,
        <><strong>משווים לכלל העולים:</strong> עמודה ימינה בשזיף = עולים כמוך מגיעים לשם יותר מהרגיל, שמאלה באפור = פחות.</>,
        <><strong>מסתכלים על המפה</strong> כדי לראות איפה בארץ נקלטו עולים כמוך. עשרת היישובים השכיחים מסומנים במסגרת שחורה.</>,
      ]}
      notes={[
        { title: "מה מוצג", text: <>כל העולים בשנים {years[0]}-{years[1]}. כשיש לפחות {MIN_N} עולים עם הפרופיל, מוצג מה שקרה להם בפועל. כשיש פחות, מוצגת <strong>הערכת המודל</strong>, שלומד מעולים דומים.</> },
        { title: "מה זה לא", text: "זו לא המלצה ולא הבטחה. הכלי מתאר לאן הגיעו עולים דומים בעבר. דברים שאינם בנתונים, כמו משפחה או עבודה, משפיעים הרבה." },
        { title: "הממצא", text: "ארץ המוצא קובעת כמעט את כל מה שאפשר לנבא. גיל, מין ומקצוע מוסיפים מעט." },
      ]}
    />
  );

  return (
    <Stack spacing={{ xs: 5, md: 7 }}>
      <Stack spacing={2}>
        <PageHeader title="לאן הגיעו עולים כמוך?" question={QUESTION} />
        {guide}
        {data && current && <ProfileBar data={data} value={current} onChange={setChoice} />}
      </Stack>
      {q4.error && <StatusMessage severity="error">{q4.error}</StatusMessage>}
      {!q4.error && !data && <ContentSkeleton />}
      {data && current && <Q4Charts data={data} choice={current} />}
    </Stack>
  );
}

/** כפתור בחירה בשזיף (במקום הכחול של האתר), בפס הפרופיל ובמתג המפה. */
const PLUM_TOGGLE = {
  "&.Mui-selected": { bgcolor: ACCENT, color: "#FFFFFF", borderColor: ACCENT },
  "&.Mui-selected:hover": { bgcolor: PLUMS[6] },
} as const;
/** תיבת בחירה שמסגרתה בשזיף כשהיא בפוקוס. */
const PLUM_SELECT = {
  bgcolor: "background.paper",
  "& .MuiOutlinedInput-root.Mui-focused .MuiOutlinedInput-notchedOutline": { borderColor: ACCENT },
} as const;

/** פס בחירת הפרופיל: ארבעת המאפיינים של העולה, בשורה אחת ברקע ורוד-שזיף בהיר. */
function ProfileBar({ data, value, onChange }: { data: Q4Data; value: Choice; onChange: (c: Choice) => void }) {
  const set = (f: FeatureKey, i: number) => onChange({ ...value, [f]: i });
  const select = (f: FeatureKey) => (
    <TextField
      select fullWidth size="small" value={value[f]} onChange={(e) => set(f, Number(e.target.value))}
      slotProps={{ htmlInput: { "aria-label": data.featureLabels[f] } }} sx={PLUM_SELECT}
    >
      {data.options[f].map((o, i) => <MenuItem key={o} value={i}>{o}</MenuItem>)}
    </TextField>
  );
  const toggle = (f: FeatureKey) => (
    <ToggleButtonGroup
      exclusive fullWidth size="small" color="primary" aria-label={data.featureLabels[f]} value={value[f]}
      onChange={(_, i: number | null) => i !== null && set(f, i)} sx={{ bgcolor: "background.paper" }}
    >
      {data.options[f].map((o, i) => <ToggleButton key={o} value={i} sx={{ px: 0.5, ...PLUM_TOGGLE }}>{o}</ToggleButton>)}
    </ToggleButtonGroup>
  );
  return (
    <Box
      component="section" aria-label="בחירת פרופיל"
      sx={{ p: { xs: 2, md: 2.5 }, borderRadius: 2, bgcolor: BAR_BG, border: 1, borderColor: BAR_BORDER, borderInlineStart: 5, borderInlineStartColor: ACCENT }}
    >
      <Typography sx={{ fontWeight: 700, fontSize: "1.1rem" }}>הפרופיל שלך</Typography>
      <Typography variant="body2" color="textSecondary" sx={{ mb: 2 }}>
        יש להזין את מאפייני העולה. כל התרשימים בעמוד יוצגו בהתאם לפרופיל שנבחר.
      </Typography>
      <Box sx={{ display: "grid", gap: 2, gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr", lg: "1.1fr 1.6fr 0.8fr 1.1fr" }, alignItems: "end" }}>
        <FilterSection title={data.featureLabels.country}>{select("country")}</FilterSection>
        <FilterSection title="גיל בעת העלייה">{toggle("age_group")}</FilterSection>
        <FilterSection title={data.featureLabels.gender}>{toggle("gender")}</FilterSection>
        <FilterSection title={data.featureLabels.job}>{select("job")}</FilterSection>
      </Box>
    </Box>
  );
}

function Q4Charts({ data, choice }: { data: Q4Data; choice: Choice }) {
  const isPhone = useIsPhone();
  const mapReady = useIsraelMap();
  const [mapMode, setMapMode] = useState<MapMode>("share");
  // יישוב שנלחץ בתרשים היישובים, ומוגדל במפה. מתאפס כשמשנים פרופיל (ראו useEffect למטה)
  const [picked, setPicked] = useState<string | null>(null);
  // סינון לפי גוון. במצב "share": ערך בסרגל הצבע; במצב "ratio": טווח במקרא.
  // לחיצה נועלת, וריחוף מציג זמנית. null = כל היישובים
  const [lockV, setLockV] = useState<number | null>(null);
  const [hoverV, setHoverV] = useState<number | null>(null);
  const [band, setBand] = useState<number | null>(null);
  const [hoverBand, setHoverBand] = useState<number | null>(null);
  const clearShade = () => { setLockV(null); setHoverV(null); setBand(null); setHoverBand(null); };
  // הזום והמרכז של המפה נשמרים, כדי שהמפה לא תחזור למצב ההתחלתי בכל ציור מחדש
  const viewRef = useRef<MapView>(null);
  const index = useMemo(() => profileIndex(data), [data]);
  const profile = index.get(choiceKey(data, choice));
  const n = profile?.n ?? 0;
  const useActual = !!profile?.actual && n >= MIN_N;
  const group = useMemo(() => displayGroup(data, profile, choice), [data, profile, choice]);

  // לכל שאלה: השיעורים אצל העולים כמוך (בפועל או לפי המודל) ואצל כלל העולים
  const compare = useMemo(() => TARGET_KEYS.map((t) => ({
    key: t,
    mine: useActual && profile?.actual ? toShares(profile.actual[t]) : profile?.model[t] ?? [0, 0, 0],
    all: toShares(data.overall[t]),
  })), [data, profile, useActual]);

  // עשרת היישובים השכיחים של הקבוצה המוצגת (לתרשים, ולמסגרת השחורה במפה)
  const top = useMemo(
    () => group.towns.slice(0, TOP_TOWNS).map(([t, m]) => ({ name: data.towns[t].name, n: m, share: m / group.n })),
    [data, group],
  );
  const points = useMemo<MapPoint[]>(() => {
    const topSet = new Set(group.towns.slice(0, TOP_TOWNS).map(([t]) => t));
    return group.towns.flatMap(([t, m]) => {
      const town = data.towns[t];
      if (!town.lonlat) return [];
      const share = m / group.n;
      return [{ name: town.name, lonlat: town.lonlat, n: m, share, ratio: share / (data.overall.towns[t] / data.overall.n), top: topSet.has(t) }];
    });
  }, [data, group]);

  // יישוב שנבחר ואינו בקבוצה החדשה (אחרי שינוי פרופיל) לא מסומן
  const selected = picked && top.some((t) => t.name === picked) ? picked : null;
  const shownBand = hoverBand ?? band;
  const maxShare = shareMax(points);
  // "אותו גוון" בסרגל: יישובים שהאחוז שלהם קרוב לערך שנבחר, עד עשירית מגובה הסרגל לכל צד
  const shadeWin = maxShare * 0.1;
  // לחיצה (על הסרגל או על המקרא) מסננת: רק היישובים בגוון הזה. ריחוף רק מבליט אותם מעל שאר הנקודות
  const keep = useMemo(() => {
    if (mapMode === "share") return lockV === null ? null : (p: MapPoint) => Math.abs(p.share - lockV) <= shadeWin;
    return band === null ? null : (p: MapPoint) => inPiece(p.ratio, RATIO_PIECES[band]);
  }, [mapMode, lockV, band, shadeWin]);
  const lift = useMemo(() => {
    if (mapMode === "share") return hoverV === null ? null : (p: MapPoint) => Math.abs(p.share - hoverV) <= shadeWin;
    return hoverBand === null ? null : (p: MapPoint) => inPiece(p.ratio, RATIO_PIECES[hoverBand]);
  }, [mapMode, hoverV, hoverBand, shadeWin]);
  const shownV = hoverV ?? lockV;
  const mapOpt = useMemo(() => (mapReady ? mapOption(points, mapMode, isPhone, selected, keep, viewRef.current, lift) : null),
    [mapReady, points, mapMode, isPhone, selected, keep, lift]);
  const mapEvents = useMemo(() => ({
    georoam: (_: unknown, chart?: { getOption: () => unknown }) => {
      const g = (chart?.getOption() as { geo?: { zoom?: number; center?: number[] }[] } | undefined)?.geo?.[0];
      if (g?.zoom !== undefined && g.center) viewRef.current = { zoom: g.zoom, center: g.center };
    },
  }), []);
  const townsOpt = useMemo(() => townsOption(top, selected), [top, selected]);
  // לחיצה על עמודה: מסמנת את היישוב במפה. לחיצה נוספת על אותה עמודה מבטלת
  const townEvents = useMemo(() => ({
    click: (params: unknown) => {
      const e = params as { name?: string; dataIndex?: number };
      const name = e.dataIndex !== undefined ? top[e.dataIndex]?.name : e.name;
      // לחיצה על יישוב מציגה שוב את כל המפה ואת כל היישובים, ורק מגדילה את הנקודה של היישוב
      if (name) { setPicked((cur) => (cur === name ? null : name)); clearShade(); viewRef.current = null; }
    },
  }), [top]);
  const accOpt = useMemo(() => {
    const labels = Object.fromEntries(TARGET_KEYS.map((t) => [t, data.targets[t].label])) as Record<TargetKey, string>;
    return accuracyOption(labels, data.evaluation, TARGET_KEYS);
  }, [data]);
  const impItems = useMemo(() => data.features
    .map((f) => ({ feature: f, label: data.featureLabels[f], value: TARGET_KEYS.reduce((s, t) => s + data.evaluation[t].importance[f], 0) / TARGET_KEYS.length }))
    .sort((a, b) => b.value - a.value), [data]);
  const impOpt = useMemo(() => importanceOption(impItems), [impItems]);

  // טווח משותף לשלושת התרשימים, סימטרי סביב אפס, עם מקום לתוויות: כך אפשר להשוות גם בין התרשימים
  const maxGap = Math.max(...compare.flatMap((c) => c.mine.map((m, i) => Math.abs(m - c.all[i]))));
  const xMax = Math.max(0.1, Math.ceil(maxGap * 1.6 * 20) / 20);
  const who = data.features.map((f) => data.options[f][choice[f]]).join(" · ");
  const mineLabel = useActual ? "עולים כמוך" : "הערכת המודל";
  const socioBest = argmax(compare[0].mine);
  const groupText = group.broad
    ? `כל העולים מ${data.options.country[choice.country]}, בגיל ${data.options.age_group[choice.age_group]}, ${data.options.gender[choice.gender]}, בכל המקצועות`
    : "עולים עם הפרופיל שבחרת";

  return (
    <>
      <Section title="הפרופיל שבחרת" sub={who}>
        <Stack spacing={2.5}>
          <CardGrid columns={3}>
            <StatCard label="עולים עם הפרופיל בנתונים" value={formatNumber(n)} sub={n >= MIN_N ? "מספיק כדי להציג מה שקרה בפועל" : "מעט מדי: מוצגת הערכת המודל"} />
            <StatCard label={data.targets.socio.label} value={shortClass(data.targets.socio.classes[socioBest])}
              sub={`${formatPercent(compare[0].mine[socioBest])} ${useActual ? "מהעולים כמוך" : "לפי המודל"}`} />
            <StatCard label="היישוב הנפוץ ביותר" value={top[0]?.name ?? "אין"}
              sub={top[0] ? `${formatPercent(top[0].share)} ${group.broad ? "מהקבוצה הרחבה" : "מהעולים כמוך"}` : ""} />
          </CardGrid>
          {n === 0 && <StatusMessage>אין בנתונים אף עולה עם הצירוף הזה, ולכן ההערכה למטה נשענת רק על עולים דומים. כדאי לבדוק אם הצירוף הגיוני.</StatusMessage>}
          {n > 0 && n < MIN_N && <StatusMessage>יש רק {formatNumber(n)} עולים עם הצירוף הזה, מעט מדי כדי לסמוך על האחוזים. לכן בתרשימים מוצגת הערכת המודל, והמפה מציגה קבוצה רחבה יותר.</StatusMessage>}
        </Stack>
      </Section>

      <Section
        title="לאן הגיעו עולים כמוך, לעומת כלל העולים?"
        sub="שלוש דרכים לתאר את יישוב הקליטה. כל עמודה היא הפער בנקודות אחוז בין העולים כמוך לכלל העולים: ימינה = יותר מהרגיל, שמאלה = פחות. למשל, +9 פירושו שאחוז העולים כמוך גבוה ב-9 נקודות מאחוז כלל העולים. ריחוף על עמודה מציג את שני האחוזים."
      >
        <Stack spacing={1.5}>
          <Box sx={{ display: "flex", flexWrap: "wrap", columnGap: 2.5, rowGap: 1 }} aria-label="מקרא">
            <LegendSwatch colors={[useActual ? ACCENT : PLUMS[3]]}>{useActual ? "יותר מכלל העולים" : "יותר מכלל העולים (הערכת המודל)"}</LegendSwatch>
            <LegendSwatch colors={[useActual ? LESS : "#E4E7EB"]}>{useActual ? "פחות מכלל העולים" : "פחות מכלל העולים (הערכת המודל)"}</LegendSwatch>
            <Typography component="span" variant="body2" color="textSecondary">השוואה לכלל העולים {data.years?.[0] ?? 2015}-{data.years?.[1] ?? 2025}</Typography>
          </Box>
          <CardGrid columns={3}>
            {compare.map((c) => (
              <Chart
                key={c.key} title={data.targets[c.key].label} height={210}
                option={diffOption(data.targets[c.key].classes, c.mine, c.all, !useActual, mineLabel, xMax)}
                caption={useActual ? `לפי ${formatNumber(n)} העולים עם הפרופיל.` : "עמודות מקווקוות: הערכת המודל, שלומד מעולים דומים."}
              />
            ))}
          </CardGrid>
        </Stack>
      </Section>

      <Section
        title="איפה בארץ?"
        sub={`${groupText}: ${formatNumber(group.n)} עולים. כל נקודה היא יישוב קליטה. אפשר להגדיל את המפה בגלילה ולגרור אותה.`}
        action={
          <ToggleButtonGroup exclusive size="small" color="primary" value={mapMode} aria-label="מצב המפה"
            onChange={(_, m: MapMode | null) => { if (m) { setMapMode(m); clearShade(); } }}>
            <ToggleButton value="share" sx={PLUM_TOGGLE}>איפה עולים כמוך</ToggleButton>
            <ToggleButton value="ratio" sx={PLUM_TOGGLE}>איפה יותר מהצפוי</ToggleButton>
          </ToggleButtonGroup>
        }
      >
        {group.n === 0 ? (
          <StatusMessage>אין בנתונים עולים עם הצירוף הזה, גם לא בקבוצה הרחבה.</StatusMessage>
        ) : (
          <Box sx={{ display: "grid", gap: 3, gridTemplateColumns: { lg: "minmax(0, 1.1fr) minmax(0, 1fr)" }, alignItems: "start" }}>
            {mapOpt ? (
              <Stack spacing={1}>
                <Box sx={{ display: "flex", flexWrap: "wrap", columnGap: 2, rowGap: 0.5 }} aria-label="מקרא המפה">
                  {mapMode === "ratio" && RATIO_PIECES.map((p, i) => ({ p, i })).reverse().map(({ p, i }) => (
                    <Box key={p.label} component="button" type="button" aria-pressed={band === i}
                      onClick={() => setBand((cur) => (cur === i ? null : i))}
                      onMouseEnter={() => setHoverBand(i)} onMouseLeave={() => setHoverBand(null)}
                      sx={{ font: "inherit", color: "inherit", cursor: "pointer", bgcolor: band === i ? BAR_BG : "transparent",
                        border: 1, borderColor: band === i ? ACCENT : "transparent", borderRadius: 1, px: 0.5, py: 0.25,
                        opacity: shownBand === null || shownBand === i ? 1 : 0.4 }}>
                      <LegendSwatch colors={[p.color]}>{p.label}</LegendSwatch>
                    </Box>
                  ))}
                  <Box component="span" sx={{ display: "inline-flex", alignItems: "center", gap: 0.75, fontSize: "0.9rem" }}>
                    <Box component="span" aria-hidden sx={{ width: 12, height: 12, borderRadius: "50%", border: "2px solid #000", bgcolor: PLUMS[3] }} />
                    עשרת היישובים שבתרשים
                  </Box>
                </Box>
                {/* סרגל הצבע משמאל למפה, כמו מקרא הצבע של ECharts, אבל אפשר ללחוץ עליו */}
                <Box dir="ltr" sx={{ display: "flex", alignItems: "flex-end", gap: 1.5 }}>
                  {mapMode === "share" && (
                    <ColorBar max={maxShare} win={shadeWin} shown={shownV} locked={lockV}
                      onHover={setHoverV} onPick={(v) => setLockV((cur) => (cur !== null && Math.abs(cur - v) <= shadeWin ? null : v))} />
                  )}
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Chart option={mapOpt} height={isPhone ? 520 : 620} onEvents={mapEvents} caption="" />
                  </Box>
                </Box>
                <Typography variant="body2" color="textSecondary">
                  {mapMode === "share"
                    ? `צבע כהה = אחוז גבוה מהעולים כמוך נקלטו ביישוב. הערים הגדולות כהות כמעט תמיד, כי הן קולטות הרבה עולים מכל הסוגים. ריחוף על סרגל הצבע מבליט את היישובים בגוון הזה, ולחיצה מציגה רק אותם.${lockV !== null ? `${NB}לחיצה נוספת באותו מקום מחזירה את כל היישובים.` : ""}`
                    : `כחול = היישוב קלט עולים כמוך יותר מכלל העולים, כתום = פחות. מוצגים רק יישובים עם${NB}${MIN_TOWN_N} עולים כמוך לפחות. ריחוף על צבע במקרא מבליט את היישובים שלו, ולחיצה מציגה רק אותם.${band !== null ? `${NB}לחיצה נוספת מחזירה את כל היישובים.` : ""}`}
                </Typography>
              </Stack>
            ) : <ContentSkeleton />}
            <Chart
              option={townsOpt} onEvents={townEvents} title={`${Math.min(TOP_TOWNS, top.length)} היישובים הנפוצים`} height={60 + Math.max(3, top.length) * 30}
              caption={`מתוך ${formatNumber(group.towns.length)} יישובים שבהם נקלטו ${group.broad ? "עולי הקבוצה" : "עולים כמוך"}. במפה הם מסומנים במסגרת שחורה.${NB}${selected ? `היישוב ${selected} מוגדל במפה. לחיצה נוספת מבטלת.` : "לחיצה על יישוב מגדילה אותו במפה."}`}
            />
          </Box>
        )}
      </Section>

      <Reliability accOpt={accOpt} impOpt={impOpt} />
    </>
  );
}

/** "עד כמה אפשר לסמוך על זה": המטרה של המחשבון, דיוק המודל, מה משפיע, ומה מגביל. הנוסח סוכם עם תהל. */
function Reliability({ accOpt, impOpt }: { accOpt: ReturnType<typeof accuracyOption>; impOpt: ReturnType<typeof importanceOption> }) {
  return (
    <Section
      title="עד כמה אפשר לסמוך על זה?"
      sub="המחשבון מראה לאן הגיעו אנשים עם פרופיל כמו שלך, על מנת לאפשר למשתמש להבין היכן סביר שייקלט במסגרת עלייתו ארצה."
    >
      <Box sx={{ display: "grid", gap: 3, gridTemplateColumns: { lg: "minmax(0, 1.3fr) minmax(0, 1fr)" }, alignItems: "start" }}>
        <Chart option={accOpt} title="אחוז ביצועי הצלחות המודלים שנבדקו" height={320} caption="אחוז הניחושים הנכונים של המודל, לעומת שני ניחושים פשוטים." />
        <Chart option={impOpt} title="מה משפיע על החיזוי?" height={220} caption="בכמה יורד דיוק המודל כאשר מסתירים ממנו מאפיין אחד." />
      </Box>
      <Stack spacing={1.5} sx={{ mt: 3, maxWidth: "85ch" }}>
        <Typography variant="body2" color="textSecondary">
          בעת בניית המודל התחזקה ההבנה כי משימה זו אינה פשוטה: עולים בעלי נתונים דומים נקלטו ביישובים שונים, מכיוון שכנראה
          ישנם שיקולים נוספים המשפיעים על יישוב הקליטה שאינם חלק מהנתונים.
        </Typography>
        <Typography variant="body2" color="textSecondary">
          כפי שניתן לראות בגרף "מה משפיע על{NB}החיזוי?", ארץ המוצא היא הגורם המשמעותי ביותר מבין הנתונים המשפיעים על יישוב הקליטה.
        </Typography>
        <Typography variant="body2" color="textSecondary">
          מגבלות נוספות בהן נתקלנו הן חוסר אחידות בנתונים ונתונים מוטים. לדוגמה, אצל{NB}כ‑17% מהעולים המקצוע לא נרשם, וכמעט מחצית
          מהעולים הם{NB}מרוסיה, כך שעל ארצות אחרות יש פחות מידע.
        </Typography>
      </Stack>
    </Section>
  );
}

/**
 * סרגל הצבע של המפה במצב "share": מלמטה (0%) למעלה (האחוז הגבוה ביותר), באותם צבעים כמו הנקודות.
 * ריחוף מבליט את היישובים בגוון שמתחת לעכבר, ולחיצה מציגה רק אותם.
 */
function ColorBar({ max, win, shown, locked, onHover, onPick }: {
  max: number; win: number; shown: number | null; locked: number | null;
  onHover: (v: number | null) => void; onPick: (v: number) => void;
}) {
  const H = 220;
  const valueAt = (e: React.MouseEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return Math.min(max, Math.max(0, (1 - (e.clientY - r.top) / r.height) * max));
  };
  const y = (v: number) => (1 - v / max) * H;
  return (
    <Box sx={{ position: "relative", zIndex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 0.5, mb: 1, flexShrink: 0, fontSize: "0.8rem" }}>
      <span>{formatPercent(max)}</span>
      <Box
        role="slider" aria-label="סינון היישובים לפי גוון" aria-valuemin={0} aria-valuemax={max} aria-valuenow={locked ?? undefined}
        onMouseMove={(e) => onHover(valueAt(e))} onMouseLeave={() => onHover(null)} onClick={(e) => onPick(valueAt(e))}
        sx={{ position: "relative", width: 20, height: H, cursor: "pointer", borderRadius: 0.5,
          background: `linear-gradient(to top, ${PLUMS.slice(1).join(", ")})` }}
      >
        {shown !== null && (
          <>
            {/* טווח הגוון שמוצג, ומסמן בערך עצמו */}
            <Box sx={{ position: "absolute", left: -4, right: -4, top: Math.max(0, y(shown + win)), height: Math.min(H, y(Math.max(0, shown - win))) - Math.max(0, y(shown + win)),
              border: "2px solid #000", borderRadius: 0.5, pointerEvents: "none" }} />
            <Box sx={{ position: "absolute", zIndex: 2, right: 28, top: y(shown) - 9, whiteSpace: "nowrap", bgcolor: "#fff", px: 0.5, borderRadius: 0.5,
              boxShadow: 1, pointerEvents: "none" }}>{formatPercent(shown)}</Box>
          </>
        )}
      </Box>
      <span>0%</span>
    </Box>
  );
}
