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
// 4. מתחת למפה: איזה אחוז מהעולים מכל ארץ נקלט בפריפריה. עמודות מוערמות של 10 האשכולות, מיושרות
//    על הגבול בין פריפריה למרכז (Change alignment): הפריפריה שמאלה מהקו והמרכז ימינה, ממוינות לפי אחוז הפריפריה.
//    הגבול נבחר בכפתורים (1-2 עד 1-5) והעמודות מתיישרות מחדש. לחיצה על עמודה בוחרת את הארץ גם במפת החום.
//    הגרף החליף תרשים פיזור לפי ערך המדד, בעקבות הערת המרצה (בלי נקודות על ציר מספרי).
import { useMemo, useState } from "react";
import { ToggleButton, ToggleButtonGroup } from "@mui/material";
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
import { heatmapHeight, heatmapOption, peripheryHeight, peripheryOption, type PeriRow } from "./q2/options";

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
        <><strong>למטה:</strong> איזה אחוז מהעולים נקלט בפריפריה. אפשר לשנות אילו אשכולות נחשבים פריפריה.</>,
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
  const [boundary, setBoundary] = useState(4); // הפריפריה = אשכולות 1 עד boundary
  const periRows = useMemo(() => {
    const byCountry = new Map<string, PeriRow>();
    for (const c of cells) {
      let r = byCountry.get(c.country);
      if (!r) byCountry.set(c.country, (r = { name: c.country, shares: [], total: 0, reference: c.country === ALL }));
      r.shares[c.cluster - 1] = c.share;
      r.total! += c.n;
    }
    const popRow: PeriRow = { name: "תושבי ישראל", shares: cells.filter((c) => c.country === ALL).map((c) => c.pop), reference: true };
    const peri = (r: PeriRow) => r.shares.slice(0, boundary).reduce((a, b) => a + b, 0);
    const countryRows = countries.slice(1).map((c) => byCountry.get(c)!).sort((a, b) => peri(b) - peri(a));
    return [popRow, byCountry.get(ALL)!, ...countryRows];
  }, [cells, countries, boundary]);
  const periphery = useMemo(() => peripheryOption(periRows, boundary, country, isPhone), [periRows, boundary, country, isPhone]);

  const onCellClick = (p: unknown) => {
    const cell = (p as { data?: { cell?: Cell } }).data?.cell; // אין cell בשורת האוכלוסייה, והיא לא ניתנת לבחירה
    if (cell) onSelect({ country: cell.country, cluster: cell.cluster });
  };
  const onBarClick = (p: unknown) => {
    const row = periRows[(p as { dataIndex: number }).dataIndex];
    if (row && row.name !== "תושבי ישראל") onSelect({ country: row.name, cluster: null });
  };

  const boundaryPicker = (
    <ToggleButtonGroup
      exclusive size="small" color="primary" aria-label="אילו אשכולות הם פריפריה" value={boundary}
      onChange={(_, v: number | null) => v && setBoundary(v)}
    >
      {[2, 3, 4, 5].map((b) => <ToggleButton key={b} value={b}>אשכולות 1-{b}</ToggleButton>)}
    </ToggleButtonGroup>
  );

  if (known.length === 0) return <StatusMessage>אין עולים עם אשכול ידוע בסינון הנוכחי.</StatusMessage>;

  return (
    <>
      <Section title={`ייצוג ארצות המוצא באשכולות הפריפריאליות ביחס לאוכלוסייה (${yearsLabel})`}>
        <Chart
          option={heatmap}
          height={heatmapHeight(countries.length)}
          onEvents={{ click: onCellClick }}
          caption={`כחול: יותר עולים מהצפוי. כתום: פחות.${missing ? ` ${formatNumber(missing)} עולים ביישובים בלי מדד אינם נכללים.` : ""}`}
        />
      </Section>
      <Section title={`איזה אחוז מהעולים נקלט בפריפריה (${yearsLabel})`} action={boundaryPicker}>
        <Chart
          option={periphery} height={peripheryHeight(periRows.length)} onEvents={{ click: onBarClick }}
          caption="סגול: פריפריה, אפור: מרכז. גוון כהה = רחוק יותר מהגבול. לחיצה על ארץ בוחרת אותה במפה."
        />
      </Section>
    </>
  );
}
