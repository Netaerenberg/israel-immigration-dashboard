// שאלת משנה 4: מחשבון "לאן הגיעו עולים כמוך".
// אחראית: תהל ולינוי. הממשק בקובץ הזה, הנתונים והתרשימים ב-src/pages/q4/.
// המודל רץ מראש בפייתון (scripts/q4_model.py), והתוצאות נטענות מ-public/data/q4.json.
//
// החלטות העיצוב (פירוט ונימוקים בדו"ח, פרק 3):
// 1. מחשבון ולא תחזית אחת: בדקנו בנתונים שאפילו עולים עם מאפיינים זהים מתפזרים ליישובים שונים
//    (המודל מדויק רק מעט יותר מניחוש), ולכן מוצגות הסתברויות ולא תשובה אחת.
// 2. בצירוף עם 30 עולים לפחות מוצג מה שקרה בפועל. בצירוף עם פחות מוצגת הערכת המודל (בצבע אחר),
//    והמפה והיישובים מוצגים לקבוצה הרחבה יותר (אותה ארץ, גיל ומין, כל המקצועות).
// 3. השוואה לכלל העולים: עמודה צרה (עולים כמוך) על צל רחב (כלל העולים), אורך על בסיס משותף, כמו בשאלה 1.
// 4. מפה: נקודה לכל יישוב במיקומו, והצבע הוא אחוז העולים כמוך שנקלטו בו (בהירות של גוון אחד),
//    או היחס לכלל העולים (סולם מתפצל סביב 1). לא מפת חום מטושטשת, שהייתה צובעת גם שטחים בלי יישובים.
// 5. סעיף אמינות: המודל מול ניחוש נאיבי ומול ניחוש לפי ארץ בלבד, ומה משפיע על התחזית.
import { useMemo, useState, type ReactNode } from "react";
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
  MODEL, OLIM, POP, RATIO_PIECES, accuracyOption, compareOption, importanceOption, mapOption, shortClass, townsOption, type MapMode, type MapPoint,
} from "./q4/options";

const QUESTION =
  "בהינתן ארץ המוצא, הגיל, המין והמקצוע של עולה, לאילו יישובים ואזורים הגיעו בעבר עולים עם מאפיינים דומים, ועד כמה אפשר לנבא זאת?";

const PANEL_WIDTH = { md: 248, lg: 272 }; // כמו פאנל הסינון בשאר העמודים

export default function Q4Prediction() {
  const q4 = useQ4();
  const [choice, setChoice] = useState<Choice | null>(null);
  const data = q4.data;
  const current = choice ?? (data ? defaultChoice(data) : null);

  const guide = (
    <PageGuide
      steps={[
        <><strong>בוחרים פרופיל</strong> בפאנל: ארץ מוצא, גיל, מין ומקצוע. העמוד נפתח עם הפרופיל הנפוץ ביותר.</>,
        <><strong>משווים</strong> בכל תרשים את העמודה הצרה (עולים כמוך) לצל האפור (כלל העולים).</>,
        <><strong>מסתכלים על המפה</strong> כדי לראות איפה בארץ נקלטו עולים כמוך, ומחליפים מצב כדי לראות איפה יותר מהצפוי.</>,
      ]}
      notes={[
        { title: "מה מוצג", text: <>כל העולים בשנים 2015-2025. כשיש לפחות {MIN_N} עולים עם הפרופיל, מוצג מה שקרה להם בפועל. כשיש פחות, מוצגת <strong>הערכת המודל</strong>, שלומד מעולים דומים.</> },
        { title: "מה זה לא", text: "זו לא המלצה ולא הבטחה. הכלי מתאר לאן הגיעו עולים דומים בעבר. דברים שאינם בנתונים, כמו משפחה או עבודה, משפיעים הרבה." },
        { title: "הממצא", text: "ארץ המוצא קובעת כמעט את כל מה שאפשר לנבא. גיל, מין ומקצוע מוסיפים מעט." },
      ]}
    />
  );

  return (
    // row-reverse: הפאנל ראשון בסדר הקריאה, ומוצג בצד שמאל ליד התרשימים, כמו פאנל הסינון בשאר העמודים
    <Box sx={{ display: { md: "flex" }, flexDirection: "row-reverse", alignItems: "flex-start", gap: { md: 3, lg: 5 } }}>
      {data && current && <ProfilePanel data={data} value={current} onChange={setChoice} />}
      <Stack spacing={{ xs: 5, md: 7 }} sx={{ flex: 1, minWidth: 0, mt: { xs: 4, md: 0 } }}>
        <Stack spacing={1.5}>
          <PageHeader title="לאן הגיעו עולים כמוך?" question={QUESTION} />
          {guide}
        </Stack>
        {q4.error && <StatusMessage severity="error">{q4.error}</StatusMessage>}
        {!q4.error && !data && <ContentSkeleton />}
        {data && current && <Q4Charts data={data} choice={current} />}
      </Stack>
    </Box>
  );
}

/** פאנל הבחירה: ארבעת המאפיינים של העולה. */
function ProfilePanel({ data, value, onChange }: { data: Q4Data; value: Choice; onChange: (c: Choice) => void }) {
  const set = (f: FeatureKey, i: number) => onChange({ ...value, [f]: i });
  const select = (f: FeatureKey) => (
    <TextField
      select fullWidth size="small" value={value[f]} onChange={(e) => set(f, Number(e.target.value))}
      slotProps={{ htmlInput: { "aria-label": data.featureLabels[f] } }} sx={{ bgcolor: "background.paper" }}
    >
      {data.options[f].map((o, i) => <MenuItem key={o} value={i}>{o}</MenuItem>)}
    </TextField>
  );
  const toggle = (f: FeatureKey) => (
    <ToggleButtonGroup
      exclusive fullWidth size="small" color="primary" aria-label={data.featureLabels[f]} value={value[f]}
      onChange={(_, i: number | null) => i !== null && set(f, i)}
    >
      {data.options[f].map((o, i) => <ToggleButton key={o} value={i} sx={{ px: 0.5 }}>{o}</ToggleButton>)}
    </ToggleButtonGroup>
  );
  return (
    <Stack
      component="aside" aria-label="בחירת פרופיל" spacing={2.5}
      sx={{
        width: { md: PANEL_WIDTH.md, lg: PANEL_WIDTH.lg }, flexShrink: 0, p: 2.5, borderRadius: 2, bgcolor: "grey.50",
        position: { md: "sticky" }, top: 16,
      }}
    >
      <div>
        <Typography sx={{ fontWeight: 700, fontSize: "1.1rem" }}>הפרופיל שלך</Typography>
        <Typography variant="body2" color="textSecondary">בחרו את המאפיינים של העולה</Typography>
      </div>
      <FilterSection title={data.featureLabels.country}>{select("country")}</FilterSection>
      <FilterSection title="גיל בעת העלייה">{toggle("age_group")}</FilterSection>
      <FilterSection title={data.featureLabels.gender}>{toggle("gender")}</FilterSection>
      <FilterSection title={data.featureLabels.job}>{select("job")}</FilterSection>
    </Stack>
  );
}

function Q4Charts({ data, choice }: { data: Q4Data; choice: Choice }) {
  const isPhone = useIsPhone();
  const mapReady = useIsraelMap();
  const [mapMode, setMapMode] = useState<MapMode>("share");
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

  // המפה ורשימת היישובים: הקבוצה המוצגת מול כלל העולים
  const points = useMemo<MapPoint[]>(() => group.towns.flatMap(([t, m]) => {
    const town = data.towns[t];
    if (!town.lonlat) return [];
    const share = m / group.n;
    return [{ name: town.name, lonlat: town.lonlat, n: m, share, ratio: share / (data.overall.towns[t] / data.overall.n) }];
  }), [data, group]);
  const top = useMemo(
    () => group.towns.slice(0, TOP_TOWNS).map(([t, m]) => ({ name: data.towns[t].name, n: m, share: m / group.n })),
    [data, group],
  );

  const mapOpt = useMemo(() => (mapReady ? mapOption(points, mapMode, isPhone) : null), [mapReady, points, mapMode, isPhone]);
  const townsOpt = useMemo(() => townsOption(top), [top]);
  const accOpt = useMemo(() => {
    const labels = Object.fromEntries(TARGET_KEYS.map((t) => [t, data.targets[t].label])) as Record<TargetKey, string>;
    return accuracyOption(labels, data.evaluation, TARGET_KEYS);
  }, [data]);
  const impOpt = useMemo(() => importanceOption(data.features
    .map((f) => ({ feature: f, label: data.featureLabels[f], value: TARGET_KEYS.reduce((s, t) => s + data.evaluation[t].importance[f], 0) / TARGET_KEYS.length }))
    .sort((a, b) => b.value - a.value)), [data]);

  // סולם משותף לשלושת תרשימי ההשוואה, מעוגל למעלה לעשרות אחוזים, כדי שאפשר יהיה להשוות גם ביניהם
  const yMax = Math.ceil(Math.max(...compare.flatMap((c) => [...c.mine, ...c.all])) * 10 + 0.5) / 10;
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
            <StatCard label={data.targets.socio.label} value={shortClass(data.targets.socio.classes[socioBest]).split("\n")[0]}
              sub={`${formatPercent(compare[0].mine[socioBest])} ${useActual ? "מהעולים כמוך" : "לפי המודל"}`} />
            <StatCard label="היישוב הנפוץ ביותר" value={top[0]?.name ?? "אין"}
              sub={top[0] ? `${formatPercent(top[0].share)} ${group.broad ? "מהקבוצה הרחבה" : "מהעולים כמוך"}` : ""} />
          </CardGrid>
          {n === 0 && <StatusMessage>אין בנתונים אף עולה עם הצירוף הזה, ולכן ההערכה למטה נשענת רק על עולים דומים. כדאי לבדוק אם הצירוף הגיוני.</StatusMessage>}
          {n > 0 && n < MIN_N && <StatusMessage>יש רק {formatNumber(n)} עולים עם הצירוף הזה, מעט מדי כדי לסמוך על האחוזים. לכן בתרשימים מוצגת הערכת המודל (בתכלת), והמפה מציגה קבוצה רחבה יותר.</StatusMessage>}
        </Stack>
      </Section>

      <Section
        title="לאן הגיעו עולים כמוך, לעומת כלל העולים?"
        sub="שלוש דרכים לתאר את יישוב הקליטה. העמודה הצרה היא העולים כמוך, והצל האפור הוא כלל העולים. עמודה גבוהה מהצל = יותר מהרגיל."
      >
        <Stack spacing={1.5}>
          <Box sx={{ display: "flex", flexWrap: "wrap", columnGap: 2.5, rowGap: 1 }}>
            <LegendSwatch colors={[POP]} width={22}>כלל העולים 2015-2025</LegendSwatch>
            <LegendSwatch colors={[useActual ? OLIM : MODEL]} width={9}>{useActual ? "עולים כמוך, בפועל" : "הערכת המודל לפרופיל שלך"}</LegendSwatch>
          </Box>
          <CardGrid columns={3}>
            {compare.map((c) => (
              <Chart
                key={c.key} title={data.targets[c.key].label} height={200}
                option={compareOption(data.targets[c.key].classes, c.mine, c.all, !useActual, mineLabel, yMax)}
                caption={useActual ? `לפי ${formatNumber(n)} העולים עם הפרופיל.` : "לפי הערכת המודל, שלומד מעולים דומים."}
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
            onChange={(_, m: MapMode | null) => m && setMapMode(m)}>
            <ToggleButton value="share">איפה עולים כמוך</ToggleButton>
            <ToggleButton value="ratio">איפה יותר מהצפוי</ToggleButton>
          </ToggleButtonGroup>
        }
      >
        {group.n === 0 ? (
          <StatusMessage>אין בנתונים עולים עם הצירוף הזה, גם לא בקבוצה הרחבה.</StatusMessage>
        ) : (
          <Box sx={{ display: "grid", gap: 3, gridTemplateColumns: { lg: "minmax(0, 1.1fr) minmax(0, 1fr)" }, alignItems: "start" }}>
            {mapOpt ? (
              <Stack spacing={1}>
              {mapMode === "ratio" && (
                <Box sx={{ display: "flex", flexWrap: "wrap", columnGap: 2, rowGap: 0.5 }} aria-label="מקרא: ביחס לכלל העולים">
                  {[...RATIO_PIECES].reverse().map((p) => <LegendSwatch key={p.label} colors={[p.color]}>{p.label}</LegendSwatch>)}
                </Box>
              )}
              <Chart
                option={mapOpt} height={isPhone ? 520 : 620}
                caption={mapMode === "share"
                  ? "צבע כהה = אחוז גבוה מהעולים כמוך נקלטו ביישוב. הערים הגדולות כהות כמעט תמיד, כי הן קולטות הרבה עולים מכל הסוגים."
                  : `כחול = היישוב קלט עולים כמוך יותר מכלל העולים, כתום = פחות. מוצגים רק יישובים עם ${MIN_TOWN_N} עולים כמוך לפחות.`}
              />
              </Stack>
            ) : <ContentSkeleton />}
            <Chart
              option={townsOpt} title={`${Math.min(TOP_TOWNS, top.length)} היישובים הנפוצים`} height={60 + Math.max(3, top.length) * 30}
              caption={`מתוך ${formatNumber(group.towns.length)} יישובים שבהם נקלטו ${group.broad ? "עולי הקבוצה" : "עולים כמוך"}.`}
            />
          </Box>
        )}
      </Section>

      <Section
        title="עד כמה אפשר לסמוך על זה?"
        sub="בדקנו את המודל על 20% מהעולים שהוא לא ראה באימון. הוא צודק רק מעט יותר מניחוש, ורוב מה שהוא יודע מגיע מארץ המוצא."
      >
        <Box sx={{ display: "grid", gap: 3, gridTemplateColumns: { lg: "minmax(0, 1.3fr) minmax(0, 1fr)" }, alignItems: "start" }}>
          <Chart
            option={accOpt} title="אחוז הניחושים הנכונים" height={320}
            caption="ניחוש נאיבי עונה תמיד את התשובה השכיחה. הפער הקטן בין המודל לניחוש לפי ארץ בלבד מראה שגיל, מין ומקצוע מוסיפים מעט."
          />
          <Chart
            option={impOpt} title="מה משפיע על התחזית?" height={220}
            caption="בכמה יורד הדיוק כשמסתירים מהמודל מאפיין אחד (ממוצע על שלוש השאלות). ככל שהירידה גדולה יותר, המאפיין חשוב יותר."
          />
        </Box>
        <Note>
          למה המודל לא מדויק יותר? גם עולים עם מאפיינים זהים לגמרי מתפזרים ליישובים שונים, כי מה שקובע לאן עוברים (משפחה, עבודה, קהילה) לא נמצא בנתונים.
          לכן מוצגות הסתברויות ולא תשובה אחת.
        </Note>
      </Section>
    </>
  );
}

const Note = ({ children }: { children: ReactNode }) => (
  <Typography variant="body2" color="textSecondary" sx={{ mt: 2, maxWidth: "85ch" }}>{children}</Typography>
);
