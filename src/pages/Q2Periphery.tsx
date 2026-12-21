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
// 4. מתחת למפת החום: מפה של ישראל עם יישובי הקליטה של הארץ שנבחרה. כל יישוב במיקומו האמיתי, ושטח הסימון
//    הוא מספר העולים. לחיצה על תא במפת החום מדגישה את יישובי האשכול שלו בירוק, אותו ירוק כמו מסגרת התא,
//    ושאר היישובים באפור בהיר. המפה החליפה תרשים פיזור לפי ערך המדד, בעקבות הערת המרצה (נקודות על ציר מספרי),
//    ומוסיפה את מה שאין במפת החום: אילו יישובים, כמה עולים בכל אחד, ואיפה בארץ (פריפריה בצפון או בדרום).
import { useMemo, useState } from "react";
import { Box, Button } from "@mui/material";
import type { EChartsType } from "echarts";
import Chart from "../components/Chart";
import PageGuide from "../components/PageGuide";
import { ContentSkeleton } from "../components/PageSkeleton";
import QuestionPage from "../components/QuestionPage";
import { useYears } from "../hooks/useFilters";
import Section from "../components/Section";
import StatusMessage from "../components/StatusMessage";
import { useIsPhone } from "../hooks/useIsPhone";
import { usePopulationShares } from "../lib/data";
import { formatNumber, formatYears } from "../lib/format";
import type { Oleh, PopulationShares } from "../lib/types";
import { ALL, MIN_N, buildCells, type Cell, type Selection } from "./q2/data";
import { mapOption, useRegionMap, type MapView } from "./q2/map";
import { heatmapHeight, heatmapOption } from "./q2/options";

const QUESTION =
  "לאילו אשכולות פריפריאליות שייכים יישובי הקליטה של עולים מארצות מוצא שונות, ביחס להתפלגות כלל האוכלוסייה?";

export default function Q2Periphery() {
  const population = usePopulationShares("peri_population.json");
  const [years, setYears] = useYears(); // משותף לכל העמודים. ריק = כל השנים
  const [selected, setSelected] = useState<Selection | null>(null);

  const guide = (
    <PageGuide
      steps={[
        <><strong>בוחרים שנים</strong>, מין וגיל בפאנל הסינון.</>,
        <><strong>קוראים את הצבע:</strong> כחול = יותר עולים מהצפוי, כתום = פחות.</>,
        <><strong>לוחצים על תא</strong> כדי לראות במפה את יישובי האשכול.</>,
      ]}
      notes={[
        { title: "פי 2 מהצפוי", text: "חלקם של עולי הארץ באשכול כפול מחלקו באוכלוסייה." },
        { title: "אשכול", text: <>מדד הלמ״ס: <strong>1 = פריפריה, 10 = מרכז.</strong> עד 2019 מדד 2015, מ-2020 מדד 2020.</> },
        { title: "קווים אלכסוניים", text: `פחות מ-${MIN_N} עולים: היחס לא יציב.` },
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
  const mapReady = useRegionMap();
  const [view, setView] = useState<MapView | null>(null); // null = כל הארץ
  const map = useMemo(() => mapOption(known, country, cluster, view), [known, country, cluster, view]);
  // אחרי זום או גרירה שומרים את המצב, כדי שהציור הבא (למשל אחרי לחיצה על תא) ימשיך מאותה תצוגה
  const onRoam = (_: unknown, chart?: EChartsType) => {
    const geo = (chart?.getOption() as { geo?: { zoom: number; center: number[] }[] } | undefined)?.geo?.[0];
    if (geo?.center) setView({ zoom: geo.zoom, center: geo.center });
  };
  const resetView = (
    <Button size="small" onClick={() => setView(null)} disabled={view === null}>הצגת כל הארץ</Button>
  );

  const onCellClick = (p: unknown) => {
    const cell = (p as { data?: { cell?: Cell } }).data?.cell; // אין cell בשורת האוכלוסייה, והיא לא ניתנת לבחירה
    if (cell) onSelect({ country: cell.country, cluster: cell.cluster });
  };

  const mapTitle = cluster !== null ? `יישובי הקליטה של עולי ${country}: אשכול ${cluster} מודגש` : `יישובי הקליטה של עולי ${country}`;
  const mapCaption = emptyPick
    ? `אין לעולי ${country} יישובים באשכול ${picked} בסינון הזה.`
    : cluster !== null ? "ירוק: יישובי התא שנבחר במפת החום. גודל העיגול: מספר העולים. אפשר להתקרב בגלגלת ולגרור." : "גודל העיגול: מספר העולים. לחצו על תא במפת החום כדי להדגיש אשכול. אפשר להתקרב בגלגלת ולגרור.";

  if (known.length === 0) return <StatusMessage>אין עולים עם אשכול ידוע בסינון הנוכחי.</StatusMessage>;

  return (
    <>
      <Section title={`ייצוג ארצות המוצא באשכולות הפריפריאליות ביחס לאוכלוסייה (${yearsLabel})`}>
        <Chart
          option={heatmap}
          height={heatmapHeight(countries.length)}
          onEvents={{ click: onCellClick }}
          caption={`כחול: יותר עולים מהצפוי. כתום: פחות. לחיצה על תא מסמנת אותו בירוק, ואת היישובים שלו במפה.${missing ? ` ${formatNumber(missing)} עולים ביישובים בלי מדד אינם נכללים.` : ""}`}
        />
      </Section>
      <Section title={`${mapTitle} (${yearsLabel})`} action={resetView}>
        {/* רוחב צר: ישראל ארוכה וצרה, ובמסגרת רחבה המפה הייתה נמתחת */}
        <Box sx={{ maxWidth: 560, mx: "auto" }}>
          {mapReady ? <Chart option={map} height={720} caption={mapCaption} onEvents={{ georoam: onRoam }} /> : <ContentSkeleton />}
        </Box>
      </Section>
    </>
  );
}
