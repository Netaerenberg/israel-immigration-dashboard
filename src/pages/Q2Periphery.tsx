// שאלת משנה 2: מיקום יישובי הקליטה על הציר שבין המרכז לפריפריה לפי ארץ מוצא.
// אחראית: מאי. הממשק בקובץ הזה, הנתונים והתרשימים ב-src/pages/q2/.
//
// החלטות העיצוב (פירוט ונימוקים בדו"ח, פרק 3):
// 1. מפת חום: ארץ מוצא מול אשכול. הצבע הוא היחס בין שיעור העולים מהארץ באשכול
//    לשיעור כלל האוכלוסייה באשכול, בסולם מתפצל סביב 1 (log2, סימטרי).
// 2. בורר תקופה לפי מדד הלמ"ס: 2015-2019 לפי מדד 2015, ו-2020-2025 לפי מדד 2020.
//    כל עולה מקבל את אשכול היישוב כפי שהיה בעת עלייתו, ומושווה לאוכלוסייה לפי אותו מדד.
// 3. תא מסומן בקווים אלכסוניים (לא יציב) רק כשגם מספר העולים בפועל וגם המספר הצפוי לפי
//    האוכלוסייה נמוכים מ-30. כשאחד מהם גבוה, היחס או הפער מהצפוי מבוססים דיים.
// 4. לחיצה על תא מציגה את כל יישובי הקליטה של הארץ לאורך ערך המדד, ויישובי האשכול שנבחר
//    מודגשים בצבע כהה (Popout), אותו צבע כמו מסגרת התא הנבחר. כתום וכחול שמורים למפת החום.
import { useMemo, useState } from "react";
import Chart from "../components/Chart";
import PageGuide from "../components/PageGuide";
import { ContentSkeleton } from "../components/PageSkeleton";
import PeriodFilters from "../components/PeriodFilters";
import QuestionPage from "../components/QuestionPage";
import Section from "../components/Section";
import StatusMessage from "../components/StatusMessage";
import { usePeriodFilter } from "../hooks/usePeriodFilter";
import { CLUSTERS } from "../lib/constants";
import { usePopulationShares } from "../lib/data";
import { formatNumber } from "../lib/format";
import type { Oleh } from "../lib/types";
import { ALL, LATEST_PERIOD, MIN_N, PERIODS, buildCells, type Selection } from "./q2/data";
import { heatmapOption, stripOption } from "./q2/options";

const QUESTION =
  "לאילו אשכולות פריפריאליות שייכים יישובי הקליטה של עולים מארצות מוצא שונות, ביחס להתפלגות כלל האוכלוסייה?";

export default function Q2Periphery() {
  const population = usePopulationShares("peri_population.json");
  const { period, year, choosePeriod, setYear, inPeriod, label } = usePeriodFilter(LATEST_PERIOD);
  const [selected, setSelected] = useState<Selection | null>(null);

  const periodFilters = (
    <PeriodFilters
      periods={PERIODS} period={period} year={year} onYear={setYear}
      onPeriod={(p) => {
        choosePeriod(p);
        // האשכולות של שני המדדים שונים, ולכן במעבר תקופה שומרים את הארץ שנבחרה ומבטלים את האשכול
        setSelected((s) => s && { country: s.country, cluster: null });
      }}
    />
  );

  const guide = (
    <PageGuide
      steps={[
        <><strong>בוחרים תקופה</strong> בפאנל הסינון, ואפשר גם שנה אחת מתוכה. אפשר לסנן גם לפי מין וגיל.</>,
        <><strong>קוראים את הצבע</strong> בכל תא: כחול = יותר עולים מהצפוי לפי כלל האוכלוסייה, כתום = פחות.</>,
        <><strong>לוחצים</strong> על תא כדי לראות למטה את יישובי הקליטה של הארץ, ואת יישובי האשכול מודגשים.</>,
      ]}
      notes={[
        { title: "מה מוצג", text: <>העולים בתקופה <strong>{label}</strong>, לפי מיקום היישוב שבו נקלטו. למשל, "פי 2 מהצפוי": חלקם של עולי הארץ באשכול כפול מחלקו באוכלוסייה.</> },
        { title: "מהו אשכול", text: <>הלמ״ס מחלקת את היישובים ל-10 אשכולות לפי הקרבה לריכוזי אוכלוסייה ולמחוז תל אביב. <strong>1 = פריפריה, 10 = מרכז.</strong></> },
        { title: "שימו לב", text: `תא עם קווים אלכסוניים מבוסס על מעט עולים (פחות מ-${MIN_N} בפועל וגם לפי הצפוי), ולכן היחס בו לא יציב.` },
      ]}
    />
  );

  return (
    <QuestionPage
      title="מרכז ופריפריה: היכן נקלטים העולים" question={QUESTION}
      hideYears filterRow={inPeriod} guide={guide} extraFilters={periodFilters}
    >
      {(rows) => {
        if (population.error) return <StatusMessage severity="error">{population.error}</StatusMessage>;
        if (!population.data) return <ContentSkeleton />;
        return (
          <Q2Charts
            rows={rows}
            shares={population.data[String(period.index)]}
            periodLabel={label}
            selected={selected}
            onSelect={setSelected}
          />
        );
      }}
    </QuestionPage>
  );
}

interface Q2ChartsProps {
  rows: Oleh[];
  shares: number[];
  periodLabel: string;
  selected: Selection | null;
  onSelect: (s: Selection) => void;
}

function Q2Charts({ rows, shares, periodLabel, selected, onSelect }: Q2ChartsProps) {
  const known = useMemo(() => rows.filter((r) => r.peri !== null), [rows]);
  const missing = rows.length - known.length;

  const { countries, cells } = useMemo(() => buildCells(known, shares), [known, shares]);
  // ברירת המחדל: הארץ הגדולה ביותר (האיבר הראשון ברשימה הוא "כלל העולים")
  const country = selected && countries.includes(selected.country) ? selected.country : countries[1] ?? ALL;
  const picked = selected?.country === country ? selected.cluster : null;
  // אשכול שנבחר אבל אין בו יישובים של הארץ בסינון הנוכחי (למשל אחרי בחירת שנה): לא מדגישים כלום
  const emptyPick =
    picked !== null && !known.some((r) => (country === ALL || r.country === country) && r.peri === picked);
  const cluster = emptyPick ? null : picked;

  const heatmap = useMemo(() => heatmapOption(countries, cells, country, cluster), [countries, cells, country, cluster]);
  const strip = useMemo(() => stripOption(known, country, cluster), [known, country, cluster]);

  const onCellClick = (p: unknown) => {
    const d = (p as { data?: { value?: [number, number] } }).data?.value;
    if (d) onSelect({ country: countries[d[1]], cluster: CLUSTERS[d[0]] });
  };

  const stripBase = `כל יישובי הקליטה של עולי ${country} לפי ערך מדד הפריפריאליות.`;
  const stripCaption = emptyPick
    ? `בסינון הנוכחי אין לעולי ${country} יישובי קליטה באשכול ${picked}. מוצגים כל יישובי הקליטה שלהם לפי ערך מדד הפריפריאליות.`
    : cluster
      ? `${stripBase} מודגשים: יישובי אשכול ${cluster}.`
      : `${stripBase} לחצו על תא במפת החום כדי להדגיש אשכול.`;

  return (
    <>
      <Section title={`ייצוג ארצות המוצא באשכולות הפריפריאליות ביחס לאוכלוסייה, ${periodLabel}`}>
        <Chart
          option={heatmap}
          height={100 + countries.length * 30}
          onEvents={{ click: onCellClick }}
          caption={
            `כחול: הארץ מיוצגת באשכול יותר מחלקו בכלל האוכלוסייה; כתום: פחות. ` +
            `קווים אלכסוניים: גם בפועל וגם לפי הצפוי פחות מ-${MIN_N} עולים, היחס לא יציב. לחצו על תא כדי לראות את היישובים. ` +
            (missing ? `${formatNumber(missing)} עולים ביישובים שלא הותאמו למדד אינם נכללים.` : "")
          }
        />
      </Section>
      <Section title={`יישובי הקליטה של עולי ${country} לאורך מדד הפריפריאליות, ${periodLabel}`}>
        <Chart option={strip} height={400} caption={stripCaption} />
      </Section>
    </>
  );
}
