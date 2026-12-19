// שאלת משנה 1: רמה חברתית-כלכלית של יישובי הקליטה לפי ארץ מוצא.
// אחראית: לינוי. הממשק בקובץ הזה, הנתונים והתרשימים ב-src/pages/q1/.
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
import { useMemo, useState } from "react";
import { Box, Stack } from "@mui/material";
import Chart from "../components/Chart";
import LegendSwatch from "../components/LegendSwatch";
import PageGuide from "../components/PageGuide";
import { ContentSkeleton } from "../components/PageSkeleton";
import PeriodFilters from "../components/PeriodFilters";
import QuestionPage from "../components/QuestionPage";
import Section from "../components/Section";
import StatusMessage from "../components/StatusMessage";
import { useIsPhone } from "../hooks/useIsPhone";
import { usePeriodFilter } from "../hooks/usePeriodFilter";
import { usePopulationShares } from "../lib/data";
import { formatNumber } from "../lib/format";
import { HIGHLIGHT } from "../lib/theme";
import type { Oleh } from "../lib/types";
import {
  LATEST_PERIOD, PERIODS, TOP_COUNTRIES, TOP_TOWNS, bestPick, buildProfiles, exampleTowns, townCounts, type Selection,
} from "./q1/data";
import { OLIM, POP, gridHeight, gridOption, referenceOption, townsOption } from "./q1/options";

const QUESTION =
  "לאילו אשכולות חברתיים-כלכליים שייכים יישובי הקליטה של עולים מארצות מוצא שונות, ביחס להתפלגות כלל האוכלוסייה בין האשכולות?";

export default function Q1Socio() {
  const population = usePopulationShares("socio_population.json");
  const { period, year, choosePeriod, setYear, inPeriod, label } = usePeriodFilter(LATEST_PERIOD);
  const [selected, setSelected] = useState<Selection | null>(null);

  const periodFilters = (
    <PeriodFilters
      periods={PERIODS} period={period} year={year} onYear={setYear}
      onPeriod={(p) => {
        choosePeriod(p);
        setSelected(null); // האשכולות של כל מדד שונים, ולכן מבטלים את הבחירה
      }}
    />
  );

  const guide = (
    <PageGuide
      steps={[
        <><strong>בוחרים תקופה</strong> בפאנל הסינון, ואפשר גם שנה אחת מתוכה. אפשר לסנן גם לפי מין וגיל.</>,
        <><strong>משווים</strong> בכל ארץ את העמודה הכחולה (העולים) לצל האפור (כלל האוכלוסייה).</>,
        <><strong>לוחצים</strong> על עמודה כחולה כדי לראות באילו יישובים נקלטו העולים.</>,
      ]}
      notes={[
        { title: "מה מוצג", text: <>העולים בתקופה <strong>{label}</strong>, לפי הרמה החברתית-כלכלית של היישוב שבו נקלטו, בהשוואה לכלל תושבי ישראל.</> },
        { title: "מהו אשכול", text: <>הלמ״ס מחלקת את היישובים ל-10 אשכולות לפי השכלה, תעסוקה, הכנסה ורמת חיים. <strong>1 = נמוך, 10 = גבוה.</strong> האשכול מתאר את היישוב, לא את העולה.</> },
        { title: "שימו לב", text: "אשכול נמוך אינו בהכרח פריפריה. ירושלים ובית שמש, למשל, נמצאות באשכול 2." },
      ]}
    />
  );

  return (
    <QuestionPage
      title="רמה חברתית-כלכלית של יישובי הקליטה" question={QUESTION}
      hideYears filterRow={inPeriod} guide={guide} extraFilters={periodFilters}
    >
      {(rows) => {
        if (population.error) return <StatusMessage severity="error">{population.error}</StatusMessage>;
        if (!population.data) return <ContentSkeleton />;
        return (
          <Q1Charts
            rows={rows} shares={population.data[String(period.index)]}
            selected={selected} onSelect={setSelected}
          />
        );
      }}
    </QuestionPage>
  );
}

interface Q1ChartsProps {
  rows: Oleh[];
  shares: number[];
  selected: Selection | null;
  onSelect: (s: Selection | null) => void;
}

function Q1Charts({ rows, shares, selected, onSelect }: Q1ChartsProps) {
  const columns = useIsPhone() ? 1 : 2;
  const known = useMemo(() => rows.filter((r) => r.socio !== null), [rows]);
  const missing = rows.length - known.length;
  const profiles = useMemo(() => buildProfiles(known), [known]);

  const userSel = selected && profiles.some((p) => p.country === selected.country) ? selected : null;
  // ברירת מחדל: הפער הבולט ביותר (כדי שסעיף היישובים יציג תשובה גם בלי לחיצה). בחירה של המשתמשת גוברת עליה.
  const defaultSel = useMemo(() => bestPick(profiles, shares), [profiles, shares]);
  const sel = userSel ?? defaultSel;
  const yMax = useMemo(
    () => Math.max(0.4, Math.ceil(Math.max(...profiles.flatMap((p) => p.shares), ...shares) * 10) / 10),
    [profiles, shares],
  );
  const refOpt = useMemo(() => referenceOption(shares, exampleTowns(known)), [shares, known]);
  const gridOpt = useMemo(
    () => gridOption(profiles, shares, yMax, sel, userSel !== null, columns),
    [profiles, shares, yMax, sel, userSel, columns],
  );
  const towns = useMemo(() => (sel ? townCounts(known, sel) : []), [known, sel]);
  const townsOpt = useMemo(() => (sel ? townsOption(towns.slice(0, TOP_TOWNS), sel.country) : null), [towns, sel]);

  const onBarClick = (p: unknown) => {
    const d = (p as { data?: Partial<Selection> }).data;
    if (!d?.country || !d.cluster) return;
    const same = userSel?.country === d.country && userSel.cluster === d.cluster;
    onSelect(same ? null : { country: d.country, cluster: d.cluster });
  };

  if (profiles.length === 0) return <StatusMessage>אין עולים עם אשכול ידוע בסינון הנוכחי.</StatusMessage>;

  return (
    <>
      <Section
        title="איך מתחלקים כלל תושבי ישראל בין האשכולות?"
        sub="זהו בסיס ההשוואה לכל העמוד. מתחת לכל אשכול: היישוב באותו אשכול שקלט הכי הרבה עולים בתקופה. באשכול 10 יש רק יישובים קטנים מאוד (כמו סביון וכפר שמריהו), ולכן העמודות שלו נמוכות מאוד בכל הגרפים."
      >
        <Chart option={refOpt} height={210} minWidth={600} caption="שיעור תושבי ישראל שגרים ביישובי כל אשכול (לפי הלמ״ס)." />
      </Section>

      <Section
        title="באילו אשכולות נקלטו העולים מכל ארץ?"
        sub={`${TOP_COUNTRIES} הארצות שמהן הגיעו הכי הרבה עולים בתקופה, מהגדולה לקטנה.`}
      >
        <Stack spacing={1.5}>
          <Box sx={{ display: "flex", flexWrap: "wrap", columnGap: 2.5, rowGap: 1 }}>
            <LegendSwatch colors={[POP]} width={22}>כלל האוכלוסייה</LegendSwatch>
            <LegendSwatch colors={[OLIM]} width={9}>עולי הארץ (המספר מעל העמודה: אחוז מעולי הארץ)</LegendSwatch>
            <LegendSwatch colors={[HIGHLIGHT]} width={9}>העמודה שנבחרה (היישובים שלה מוצגים למטה)</LegendSwatch>
          </Box>
          <Chart
            option={gridOpt}
            height={gridHeight(profiles.length, columns)}
            onEvents={{ click: onBarClick }}
            caption={missing ? `${formatNumber(missing)} עולים ביישובים שלא הותאמו למדד אינם נכללים.` : "כל העולים בתקופה הותאמו למדד."}
          />
        </Stack>
      </Section>

      <Section
        title="באילו יישובים בדיוק?"
        sub={sel
          ? `עולי ${sel.country} שנקלטו ביישובי אשכול ${sel.cluster}, לפי מספר העולים. לחצו על עמודה כחולה אחרת למעלה כדי להחליף.`
          : "לחצו על עמודה כחולה בגרפי הארצות כדי לראות את יישובי הקליטה."}
      >
        {sel && towns.length === 0 ? (
          <StatusMessage>בסינון הנוכחי אין לעולי {sel.country} יישובי קליטה באשכול {sel.cluster}. לחצו על עמודה אחרת.</StatusMessage>
        ) : townsOpt ? (
          <Chart
            option={townsOpt}
            title={towns.length > TOP_TOWNS ? `מוצגים ${TOP_TOWNS} היישובים הגדולים מתוך ${towns.length}` : undefined}
            height={65 + Math.max(3, Math.min(TOP_TOWNS, towns.length)) * 28}
            caption="היישובים של העמודה הכתומה בגרפי הארצות."
          />
        ) : (
          <StatusMessage>עוד לא נבחר אשכול</StatusMessage>
        )}
      </Section>
    </>
  );
}
