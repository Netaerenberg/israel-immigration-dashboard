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
// 4. מתחת למפת החום: תרשים זרימה מהארץ שנבחרה (מימין), דרך האשכולות, אל יישובי הקליטה (משמאל).
//    עובי הפס הוא מספר העולים, ולכן הוא מוסיף את מה שאין במפת החום: לאילו יישובים בדיוק הגיעו העולים.
//    לחיצה על תא במפת החום מציגה רק את הזרימה של האשכול שלו, בירוק כמו מסגרת התא, בסולם משלו
//    (אשכול פריפריאלי קטן היה אחרת חוט דק). לחיצה על אשכול או יישוב בתרשים בוחרת את התא במפת החום.
//    התרשים החליף תרשים פיזור לפי ערך המדד, בעקבות הערת המרצה (נקודות על ציר מספרי).
import { useMemo, useState } from "react";
import { Button, ToggleButton, ToggleButtonGroup } from "@mui/material";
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
import { ALL, COUNTRY_COUNTS, DEFAULT_COUNTRIES, MIN_N, buildCells, type Cell, type Selection } from "./q2/data";
import { sankeyHeight, sankeyOption } from "./q2/sankey";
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
        <><strong>קוראים את הצבע:</strong> כחול = יותר עולים מהצפוי, כתום = פחות. לחיצה על צבע במקרא מסתירה אותו, ולחיצה נוספת מחזירה.</>,
        <><strong>לוחצים על שם ארץ</strong> כדי לראות את כל הארץ, <strong>או על תא</strong> כדי לראות אשכול אחד.</>,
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

  const [topN, setTopN] = useState<number>(DEFAULT_COUNTRIES); // כמה ארצות להציג במפת החום
  const { countries, cells } = useMemo(() => buildCells(known, population, topN), [known, population, topN]);
  const countPicker = (
    <ToggleButtonGroup
      exclusive size="small" color="primary" aria-label="כמה ארצות להציג" value={topN}
      onChange={(_, v: number | null) => v && setTopN(v)}
    >
      {COUNTRY_COUNTS.map((n) => <ToggleButton key={n} value={n}>{n} ארצות</ToggleButton>)}
    </ToggleButtonGroup>
  );
  // ברירת המחדל: הארץ הגדולה ביותר (האיבר הראשון ברשימה הוא "כלל העולים")
  const country = selected && countries.includes(selected.country) ? selected.country : countries[1] ?? ALL;
  const picked = selected?.country === country ? selected.cluster : null;
  // אשכול שנבחר אבל אין בו יישובים של הארץ בסינון הנוכחי (למשל אחרי בחירת שנה): לא מדגישים כלום
  const emptyPick =
    picked !== null && !known.some((r) => (country === ALL || r.country === country) && r.peri === picked);
  const cluster = emptyPick ? null : picked;

  const [shown, setShown] = useState<Record<number, boolean>>({}); // קטעי המקרא שמוצגים
  const heatmap = useMemo(
    () => heatmapOption(countries, cells, country, cluster, isPhone, shown),
    [countries, cells, country, cluster, isPhone, shown],
  );
  const sankey = useMemo(() => sankeyOption(known, country, cluster), [known, country, cluster]);
  // הקישור עובד בשני הכיוונים: לחיצה על אשכול או על יישוב בתרשים הזרימה בוחרת את התא המתאים במפת החום
  const onSankeyClick = (p: unknown) => {
    const d = (p as { dataType?: string; data?: { k?: number; name?: string } });
    if (d.dataType !== "node") return;
    if (d.data?.k) onSelect({ country, cluster: d.data.k });
  };

  const onCellClick = (p: unknown) => {
    const e = p as { componentType?: string; value?: string; data?: { cell?: Cell } };
    // לחיצה על שם ארץ (או על "כלל העולים") בציר: כל הארץ, בלי אשכול
    if (e.componentType === "yAxis") {
      if (e.value && countries.includes(e.value)) onSelect({ country: e.value, cluster: null });
      return;
    }
    const cell = e.data?.cell; // אין cell בשורת האוכלוסייה, והיא לא ניתנת לבחירה
    if (cell) onSelect({ country: cell.country, cluster: cell.cluster });
  };

  const sankeyTitle = cluster !== null ? `מאין ולאן: עולי ${country} באשכול ${cluster}` : `מאין ולאן: עולי ${country} לפי אשכול ויישוב`;
  const sankeyCaption = emptyPick
    ? `אין לעולי ${country} יישובים באשכול ${picked} בסינון הזה.`
    : cluster !== null ? "עובי הפס = מספר העולים. ירוק: התא שנבחר במפת החום." : "עובי הפס = מספר העולים. ירוק במפת החום: הארץ שנבחרה. לחיצה על אשכול כאן או על תא מציגה אשכול אחד.";

  if (known.length === 0) return <StatusMessage>אין עולים עם אשכול ידוע בסינון הנוכחי.</StatusMessage>;

  return (
    <>
      <Section title={`ייצוג ארצות המוצא באשכולות הפריפריאליות ביחס לאוכלוסייה (${yearsLabel})`} action={countPicker}>
        <Chart
          option={heatmap}
          height={heatmapHeight(countries.length)}
          onEvents={{ click: onCellClick, datarangeselected: (p: unknown) => setShown({ ...(p as { selected: Record<number, boolean> }).selected }) }}
          caption={`כחול: יותר עולים מהצפוי. כתום: פחות. לחיצה על צבע במקרא מסתירה או מחזירה אותו. לחיצה על שם ארץ בוחרת את כל הארץ, ועל תא אשכול אחד.${missing ? ` ${formatNumber(missing)} עולים ביישובים בלי מדד אינם נכללים.` : ""}`}
        />
      </Section>
      <Section
        title={`${sankeyTitle} (${yearsLabel})`}
        // תמיד באותו מקום, ומושבת כשלא נבחר אשכול, כדי שהכותרת לא תזוז
        action={<Button size="small" disabled={cluster === null} onClick={() => onSelect({ country, cluster: null })}>כל הארץ</Button>}
      >
        {/* key: תרשים חדש בכל בחירה. בציור מחדש של אותו תרשים זרימה, ECharts נכשל כשהעכבר יוצא מפס שכבר לא קיים */}
        <Chart key={`${country}|${cluster}`} option={sankey} height={sankeyHeight} caption={sankeyCaption} onEvents={{ click: onSankeyClick }} />
      </Section>
    </>
  );
}
