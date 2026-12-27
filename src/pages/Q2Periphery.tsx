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
// 3. תא נצבע באפור ("אין מספיק עולים") רק כשגם מספר העולים בפועל וגם המספר הצפוי לפי
//    האוכלוסייה נמוכים מ-30. כשאחד מהם גבוה, היחס או הפער מהצפוי מבוססים דיים.
// 4. מתחת למפת החום: תרשים זרימה מהארץ שנבחרה (מימין), דרך האשכולות, אל יישובי הקליטה (משמאל).
//    עובי הפס הוא מספר העולים, ולכן הוא מוסיף את מה שאין במפת החום: לאילו יישובים בדיוק הגיעו העולים.
//    לחיצה על תא במפת החום מציגה רק את הזרימה של האשכול שלו, בירוק כמו מסגרת התא, בסולם משלו
//    (אשכול פריפריאלי קטן היה אחרת חוט דק). לחיצה על אשכול או יישוב בתרשים בוחרת את התא במפת החום.
//    התרשים החליף תרשים פיזור לפי ערך המדד, בעקבות הערת המרצה (נקודות על ציר מספרי).
import { useMemo, useState } from "react";
import { Button } from "@mui/material";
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
        <><strong>לוחצים על שמות ארצות</strong> כדי לבחור אחת או כמה במקביל, <strong>ועל תא</strong> כדי לראות אשכול אחד.</>,
      ]}
      notes={[
        { title: "פי 2 מהצפוי", text: "חלקם של עולי הארץ באשכול כפול מחלקו באוכלוסייה." },
        { title: "אשכול", text: <>מדד הלמ״ס: <strong>1 = פריפריה, 10 = מרכז.</strong> עד 2019 מדד 2015, מ-2020 מדד 2020.</> },
        { title: "תא אפור", text: `פחות מ-${MIN_N} עולים: אין מספיק עולים כדי לחשב יחס.` },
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
  // הארצות שנבחרו (רק כאלה שמוצגות). ברירת המחדל: הארץ הגדולה ביותר (האיבר הראשון ברשימה הוא "כלל העולים")
  const inView = (selected?.countries ?? []).filter((c) => countries.includes(c));
  const sel = inView.length ? inView : [countries[1] ?? ALL];
  const picked = inView.length ? selected!.cluster : null;
  // אשכול שנבחר אבל אין בו יישובים של אף ארץ שנבחרה בסינון הנוכחי (למשל אחרי בחירת שנה): לא מדגישים כלום
  const emptyPick =
    picked !== null && !known.some((r) => (sel.includes(ALL) || sel.includes(r.country)) && r.peri === picked);
  const cluster = emptyPick ? null : picked;
  const names = sel.join(", ");
  const who = sel.includes(ALL) ? "כלל העולים" : `עולי ${names}`;

  const [shown, setShown] = useState<Record<number, boolean>>({}); // קטעי המקרא שמוצגים
  const heatmap = useMemo(
    () => heatmapOption(countries, cells, sel, cluster, isPhone, shown),
    [countries, cells, sel.join("|"), cluster, isPhone, shown],
  );
  const sankey = useMemo(() => sankeyOption(known, sel, cluster), [known, sel.join("|"), cluster]);
  // הקישור עובד בשני הכיוונים: לחיצה על אשכול או על יישוב בתרשים הזרימה בוחרת את התא המתאים במפת החום
  const onSankeyClick = (p: unknown) => {
    const d = (p as { dataType?: string; data?: { k?: number; name?: string } });
    if (d.dataType !== "node") return;
    if (d.data?.k) onSelect({ countries: sel, cluster: d.data.k });
  };

  const onCellClick = (p: unknown) => {
    const e = p as { componentType?: string; value?: string; data?: { cell?: Cell } };
    // לחיצה על שם ארץ בציר מוסיפה אותה לבחירה או מסירה אותה, כדי להשוות כמה ארצות במקביל.
    // "כלל העולים" נבחר לבד, כי הוא כולל את כל הארצות
    if (e.componentType === "yAxis") {
      const c = e.value;
      if (!c || !countries.includes(c)) return;
      let next: string[];
      if (c === ALL || inView.length === 0) next = [c]; // הלחיצה הראשונה מחליפה את ברירת המחדל
      else if (sel.includes(c)) next = sel.filter((x) => x !== c);
      else next = [...sel.filter((x) => x !== ALL), c];
      if (next.length === 0) return; // תמיד נשארת לפחות ארץ אחת
      onSelect({ countries: next, cluster });
      return;
    }
    // לחיצה על תא: האשכול שלו. אם הארץ כבר בבחירה, הבחירה נשמרת; אחרת עוברים לארץ הזו בלבד
    const cell = e.data?.cell; // אין cell בשורת האוכלוסייה, והיא לא ניתנת לבחירה
    if (cell) onSelect({ countries: sel.includes(cell.country) ? sel : [cell.country], cluster: cell.cluster });
  };

  const sankeyTitle = cluster !== null ? `מאין ולאן: ${who} באשכול ${cluster}` : `מאין ולאן: ${who} לפי אשכול ויישוב`;
  const sankeyCaption = emptyPick
    ? `אין ל${who} יישובים באשכול ${picked} בסינון הזה.`
    : cluster !== null ? "עובי הפס = מספר העולים. ירוק: התא שנבחר במפת החום." : sel.length > 1 ? "עובי הפס = מספר העולים, וכל ארץ בצבע משלה. לחיצה על שם ארץ נוספת במפת החום מוסיפה אותה." : "עובי הפס = מספר העולים. לחיצה על שם ארץ נוספת במפת החום מוסיפה אותה להשוואה.";

  // כותרת משנה: למה דווקא הארצות האלה. הארצות ממוינות מהגדולה לקטנה, אז האחרונה היא הקטנה שבהן
  const shownTotals = countries.slice(1).map((c) => cells.filter((x) => x.country === c).reduce((a, x) => a + x.n, 0));
  const minShown = shownTotals.length ? Math.min(...shownTotals) : 0;
  const atLeast = minShown >= 1000 ? Math.floor(minShown / 100) * 100 : minShown;
  const heatmapSub = shownTotals.length
    ? `${shownTotals.length} ארצות המוצא שמהן עלו הכי הרבה עולים ${/[-,]/.test(yearsLabel) ? "בשנים" : "בשנת"} ${yearsLabel}: מכל אחת לפחות ${formatNumber(atLeast)} עולים.`
    : undefined;

  if (known.length === 0) return <StatusMessage>אין עולים עם אשכול ידוע בסינון הנוכחי.</StatusMessage>;

  return (
    <>
      <Section title={`ייצוג ארצות המוצא באשכולות הפריפריאליות ביחס לאוכלוסייה (${yearsLabel})`} sub={heatmapSub}>
        <Chart
          option={heatmap}
          height={heatmapHeight(countries.length)}
          onEvents={{ click: onCellClick, datarangeselected: (p: unknown) => setShown({ ...(p as { selected: Record<number, boolean> }).selected }) }}
          caption={`כחול: יותר עולים מהצפוי. כתום: פחות. אפור: פחות מ-${MIN_N} עולים בפועל וגם בצפוי, ולכן אין בו יחס יציב. לחיצה על צבע במקרא מסתירה אותו; לחיצה על שם ארץ מוסיפה אותה לבחירה, ועל תא בוחרת אשכול.${missing ? ` ${formatNumber(missing)} עולים ביישובים בלי מדד אינם נכללים.` : ""}`}
        />
      </Section>
      <Section
        title={`${sankeyTitle} (${yearsLabel})`}
        // תמיד באותו מקום, ומושבת כשלא נבחר אשכול, כדי שהכותרת לא תזוז
        action={<Button size="small" disabled={cluster === null} onClick={() => onSelect({ countries: sel, cluster: null })}>כל האשכולות</Button>}
      >
        {/* key: תרשים חדש בכל בחירה. בציור מחדש של אותו תרשים זרימה, ECharts נכשל כשהעכבר יוצא מפס שכבר לא קיים */}
        <Chart key={`${names}|${cluster}`} option={sankey} height={sankeyHeight} caption={sankeyCaption} onEvents={{ click: onSankeyClick }} />
      </Section>
    </>
  );
}
