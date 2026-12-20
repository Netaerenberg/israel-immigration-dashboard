// שאלת משנה 2: מיקום יישובי הקליטה על הציר שבין המרכז לפריפריה לפי ארץ מוצא.
// אחראית: מאי. הממשק בקובץ הזה, הנתונים והתרשימים ב-src/pages/q2/.
//
// החלטות העיצוב (פירוט ונימוקים בדו"ח, פרק 3):
// 1. מפת חום: ארץ מוצא מול אשכול. הצבע הוא היחס בין שיעור העולים מהארץ באשכול
//    לשיעור כלל האוכלוסייה באשכול, בסולם מתפצל סביב 1 (log2, סימטרי).
// 2. בחירת שנים (כמו בכל העמודים). כל עולה מקבל את אשכול היישוב לפי המדד של שנת עלייתו: מדד 2015 לעולי
//    2015-2019 ומדד 2020 לעולי 2020-2025. הוא מושווה לאוכלוסייה לפי אותו מדד, וכשנבחרו שנים משני המדדים
//    האוכלוסייה היא ממוצע שלהם, משוקלל לפי שנות העלייה מהארץ.
//    השורה העליונה במפה מציגה את האוכלוסייה עצמה באחוזים (אפור), כי אותו יחס באשכול קטן ובאשכול גדול
//    הוא מספר עולים שונה מאוד. אחוזי העולים כתובים רק בשורת כלל העולים ובארץ שנבחרה, כדי לא להעמיס. היא מופרדת ברווח כי הסולם שלה שונה.
// 3. תא מסומן בקווים אלכסוניים (לא יציב) רק כשגם מספר העולים בפועל וגם המספר הצפוי לפי
//    האוכלוסייה נמוכים מ-30. כשאחד מהם גבוה, היחס או הפער מהצפוי מבוססים דיים.
// 4. לחיצה על תא מציגה את כל יישובי הקליטה של הארץ לאורך ערך המדד, ויישובי האשכול שנבחר
//    מודגשים בצבע כהה (Popout), אותו צבע כמו מסגרת התא הנבחר. כתום וכחול שמורים למפת החום.
import { useMemo, useState } from "react";
import Chart from "../components/Chart";
import PageGuide from "../components/PageGuide";
import { ContentSkeleton } from "../components/PageSkeleton";
import QuestionPage from "../components/QuestionPage";
import Section from "../components/Section";
import StatusMessage from "../components/StatusMessage";
import { useIsPhone } from "../hooks/useIsPhone";
import { indexYears, usePopulationShares } from "../lib/data";
import { formatNumber, formatYears } from "../lib/format";
import type { Oleh, PopulationShares } from "../lib/types";
import { ALL, MIN_N, buildCells, type Cell, type Selection } from "./q2/data";
import { heatmapHeight, heatmapOption, stripOption } from "./q2/options";

const QUESTION =
  "לאילו אשכולות פריפריאליות שייכים יישובי הקליטה של עולים מארצות מוצא שונות, ביחס להתפלגות כלל האוכלוסייה?";

export default function Q2Periphery() {
  const population = usePopulationShares("peri_population.json");
  const [years, setYears] = useState<number[]>([]); // ריק = כל השנים
  const [selected, setSelected] = useState<Selection | null>(null);

  const guide = (
    <PageGuide
      steps={[
        <><strong>בוחרים שנים</strong> בפאנל הסינון: שנה אחת, כמה שנים או הכול. אפשר לסנן גם לפי מין וגיל.</>,
        <><strong>מתחילים בשורה העליונה</strong>, שמראה כמה מתושבי ישראל גרים בכל אשכול, <strong>וקוראים את הצבע</strong> בכל תא: כחול = יותר עולים מהצפוי לפי כלל האוכלוסייה, כתום = פחות.</>,
        <><strong>לוחצים</strong> על תא כדי לראות את האחוזים של הארץ, ולמטה את יישובי הקליטה של הארץ, ואת יישובי האשכול מודגשים.</>,
      ]}
      notes={[
        { title: "מה מוצג", text: <>העולים בשנים <strong>{formatYears(years)}</strong>, לפי מיקום היישוב שבו נקלטו. למשל, "פי 2 מהצפוי": חלקם של עולי הארץ באשכול כפול מחלקו באוכלוסייה.</> },
        { title: "מהו אשכול", text: <>הלמ״ס מחלקת את היישובים ל-10 אשכולות לפי הקרבה לריכוזי אוכלוסייה ולמחוז תל אביב. <strong>1 = פריפריה, 10 = מרכז.</strong> עולי 2015-2019 מושווים למדד 2015, ועולי 2020-2025 למדד 2020. בבחירה של שנים משניהם מוצג ממוצע משוקלל.</> },
        { title: "שימו לב", text: `תא עם קווים אלכסוניים מבוסס על מעט עולים (פחות מ-${MIN_N} בפועל וגם לפי הצפוי), ולכן היחס בו לא יציב.` },
      ]}
    />
  );

  return (
    <QuestionPage
      title="מרכז ופריפריה גאוגרפית: היכן נקלטים העולים" question={QUESTION}
      years={years} onYears={setYears} guide={guide}
    >
      {(rows) => {
        if (population.error) return <StatusMessage severity="error">{population.error}</StatusMessage>;
        if (!population.data) return <ContentSkeleton />;
        return (
          <Q2Charts
            rows={rows}
            population={population.data}
            yearsLabel={formatYears(years)}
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
  population: PopulationShares;
  yearsLabel: string;
  selected: Selection | null;
  onSelect: (s: Selection) => void;
}

function Q2Charts({ rows, population, yearsLabel, selected, onSelect }: Q2ChartsProps) {
  const isPhone = useIsPhone();
  const known = useMemo(() => rows.filter((r) => r.peri !== null), [rows]);
  const missing = rows.length - known.length;

  const { countries, cells } = useMemo(() => buildCells(known, population), [known, population]);
  // ברירת המחדל: הארץ הגדולה ביותר (האיבר הראשון ברשימה הוא "כלל העולים")
  const country = selected && countries.includes(selected.country) ? selected.country : countries[1] ?? ALL;
  const picked = selected?.country === country ? selected.cluster : null;
  // אשכול שנבחר אבל אין בו יישובים של הארץ בסינון הנוכחי (למשל אחרי בחירת שנה): לא מדגישים כלום
  const emptyPick =
    picked !== null && !known.some((r) => (country === ALL || r.country === country) && r.peri === picked);
  const cluster = emptyPick ? null : picked;

  const heatmap = useMemo(() => heatmapOption(countries, cells, country, cluster, isPhone), [countries, cells, country, cluster, isPhone]);
  const strip = useMemo(() => stripOption(known, country, cluster), [known, country, cluster]);

  const nCountry = useMemo(() => (country === ALL ? known.length : known.filter((r) => r.country === country).length), [known, country]);
  const twoIndices = useMemo(() => indexYears(known, (r) => r.periIndex).length > 1, [known]);

  const onCellClick = (p: unknown) => {
    const cell = (p as { data?: { cell?: Cell } }).data?.cell; // אין cell בשורת האוכלוסייה, והיא לא ניתנת לבחירה
    if (cell) onSelect({ country: cell.country, cluster: cell.cluster });
  };

  const stripBase = `כל יישובי הקליטה של עולי ${country} לפי ערך מדד הפריפריאליות.`;
  const stripNote = twoIndices ? " יישוב שעבר אשכול בין מדד 2015 למדד 2020 מופיע פעמיים." : "";
  const stripCaption = emptyPick
    ? `בסינון הנוכחי אין לעולי ${country} יישובי קליטה באשכול ${picked}. מוצגים כל יישובי הקליטה שלהם לפי ערך מדד הפריפריאליות.`
    : cluster
      ? `${stripBase} מודגשים: יישובי אשכול ${cluster}.`
      : `${stripBase} לחצו על תא במפת החום כדי להדגיש אשכול.`;

  if (known.length === 0) return <StatusMessage>אין עולים עם אשכול ידוע בסינון הנוכחי.</StatusMessage>;

  return (
    <>
      <Section title={`ייצוג ארצות המוצא באשכולות הפריפריאליות ביחס לאוכלוסייה (${yearsLabel})`}>
        <Chart
          option={heatmap}
          height={heatmapHeight(countries.length)}
          onEvents={{ click: onCellClick }}
          caption={
            `השורה העליונה: אחוז תושבי ישראל בכל אשכול${twoIndices ? " (ממוצע של מדד 2015 ומדד 2020, לפי שנות העלייה)" : ""}. ` +
            `מתחתיה: אחוז העולים שנקלטו בכל אשכול, מכלל העולים ומעולי הארץ שנבחרה (${country}, ${formatNumber(nCountry)} עולים). ` +
            `כחול: הארץ מיוצגת באשכול יותר מחלקו בכלל האוכלוסייה; כתום: פחות. ` +
            `קווים אלכסוניים: גם בפועל וגם לפי הצפוי פחות מ-${MIN_N} עולים, היחס לא יציב. לחצו על תא כדי לראות את האחוזים והיישובים של הארץ. ` +
            (missing ? `${formatNumber(missing)} עולים ביישובים שלא הותאמו למדד אינם נכללים.` : "")
          }
        />
      </Section>
      <Section title={`יישובי הקליטה של עולי ${country} לאורך מדד הפריפריאליות (${yearsLabel})`}>
        <Chart option={strip} height={400} caption={stripCaption + stripNote} />
      </Section>
    </>
  );
}
