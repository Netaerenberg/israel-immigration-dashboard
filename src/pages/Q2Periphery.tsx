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
import { Box, Button, Typography } from "@mui/material";
import RestartAltRounded from "@mui/icons-material/RestartAltRounded";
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
        <><strong>לוחצים</strong> על שם ארץ (אפשר כמה), על מספר אשכול או על תא, ורואים למטה לאן הגיעו העולים.</>,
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
  onSelect: (s: Selection | null) => void;
}

function Q2Charts({ rows, population, yearsLabel, selected, onSelect }: Q2ChartsProps) {
  const isPhone = useIsPhone();
  const known = useMemo(() => rows.filter((r) => r.peri !== null), [rows]);
  const missing = rows.length - known.length;

  const { countries, cells } = useMemo(() => buildCells(known, population), [known, population]);
  // הארצות שנבחרו (רק כאלה שמוצגות). ברירת המחדל: הארץ הגדולה ביותר (האיבר הראשון ברשימה הוא "כלל העולים")
  // אשכול שלם (לחיצה על מספר אשכול): כל הארצות שבמפת החום, בלי "כלל העולים"
  const wholeCluster = !!selected?.wholeCluster && selected.cluster !== null;
  const inView = wholeCluster ? countries.slice(1) : (selected?.countries ?? []).filter((c) => countries.includes(c));
  const sel = inView.length ? inView : [countries[1] ?? ALL];
  const picked = inView.length ? selected!.cluster : null;
  // אשכול שנבחר אבל אין בו יישובים של אף ארץ שנבחרה בסינון הנוכחי (למשל אחרי בחירת שנה): לא מדגישים כלום
  const emptyPick =
    picked !== null && !known.some((r) => (sel.includes(ALL) || sel.includes(r.country)) && r.peri === picked);
  const cluster = emptyPick ? null : picked;
  const names = sel.join(", ");
  const who = sel.includes(ALL) ? "כלל העולים" : wholeCluster ? `עולי ${sel.length} הארצות` : `עולי ${names}`;

  const [shown, setShown] = useState<Record<number, boolean>>({}); // קטעי המקרא שמוצגים
  const heatmap = useMemo(
    () => heatmapOption(countries, cells, sel, cluster, isPhone, shown, wholeCluster),
    [countries, cells, sel.join("|"), cluster, isPhone, shown, wholeCluster],
  );
  const sankey = useMemo(() => sankeyOption(known, sel, cluster), [known, sel.join("|"), cluster]);
  // הקישור עובד בשני הכיוונים: לחיצה על אשכול או על יישוב בתרשים הזרימה בוחרת את התא המתאים במפת החום
  const onSankeyClick = (p: unknown) => {
    const d = (p as { dataType?: string; data?: { k?: number; name?: string } });
    if (d.dataType !== "node") return;
    if (d.data?.k) onSelect({ countries: sel, cluster: d.data.k, wholeCluster });
  };

  const onCellClick = (p: unknown) => {
    const e = p as { componentType?: string; value?: string; data?: { cell?: Cell } };
    // לחיצה על שם ארץ בציר מוסיפה אותה לבחירה או מסירה אותה, כדי להשוות כמה ארצות במקביל.
    // "כלל העולים" נבחר לבד, כי הוא כולל את כל הארצות
    // לחיצה על מספר אשכול בציר: כל האשכול, בכל הארצות. לחיצה שנייה על אותו מספר מבטלת
    if (e.componentType === "xAxis") {
      const k = Number(e.value);
      if (!k) return;
      if (wholeCluster && cluster === k) onSelect({ countries: [], cluster: null });
      else onSelect({ countries: [], cluster: k, wholeCluster: true });
      return;
    }
    if (e.componentType === "yAxis") {
      const c = e.value;
      if (!c || !countries.includes(c)) return;
      let next: string[];
      // הלחיצה הראשונה (או אחרי בחירת אשכול שלם) מחליפה את הבחירה; אחר כך כל לחיצה מוסיפה או מסירה
      if (c === ALL || inView.length === 0 || wholeCluster) next = [c];
      else if (sel.includes(c)) next = sel.filter((x) => x !== c);
      else next = [...sel.filter((x) => x !== ALL), c];
      if (next.length === 0) return; // תמיד נשארת לפחות ארץ אחת
      onSelect({ countries: next, cluster: wholeCluster ? null : cluster });
      return;
    }
    // לחיצה על תא: האשכול שלו. אם הארץ כבר בבחירה, הבחירה נשמרת; אחרת עוברים לארץ הזו בלבד
    const cell = e.data?.cell; // אין cell בשורת האוכלוסייה, והיא לא ניתנת לבחירה
    if (cell) onSelect({ countries: !wholeCluster && sel.includes(cell.country) ? sel : [cell.country], cluster: cell.cluster });
  };

  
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

  // בחירה לפי אזור מוצא (הסיווג של הלמ"ס): לחיצה על אזור בוחרת יחד את כל הארצות שלו שמוצגות במפת החום
  const regionOf = useMemo(() => new Map(known.map((r) => [r.country, r.subcont])), [known]);
  const regions = useMemo(() => {
    const m = new Map<string, string[]>();
    for (const c of countries.slice(1)) {
      const g = regionOf.get(c);
      if (!g) continue;
      if (!m.has(g)) m.set(g, []);
      m.get(g)!.push(c);
    }
    return [...m.entries()].sort((a, b) => b[1].length - a[1].length);
  }, [countries, regionOf]);
  const sameSet = (a: string[], b: string[]) => a.length === b.length && a.every((x) => b.includes(x));
  const activeRegion = !wholeCluster ? regions.find(([, cs]) => sameSet(cs, inView))?.[0] : undefined;
  const titleWho = activeRegion && inView.length > 1 ? `עולי ${activeRegion} (${inView.length} ארצות)` : who;
  // איפוס: מחזיר את ברירת המחדל (הארץ הגדולה, כל האשכולות) ומחזיר צבעים שהוסתרו במקרא.
  // תמיד באותו מקום, ומושבת כשאין מה לאפס, כדי ששום דבר לא יזוז
  const hiddenColors = Object.values(shown).some((v) => v === false);
  const nothingPicked = !selected && !hiddenColors;
  const resetPick = () => {
    onSelect(null);
    setShown({});
  };
  const resetButton = (
    <Button size="small" startIcon={<RestartAltRounded />} disabled={nothingPicked} onClick={resetPick}
      sx={{ px: 1.25, fontSize: "0.92rem" }} aria-label="איפוס בחירה: חזרה לברירת המחדל">איפוס בחירה</Button>
  );
  const regionPicker = (
    <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 1, mb: 1.5 }}>

      <Typography component="span" sx={{ fontWeight: 600, fontSize: "0.95rem" }}>אזור:</Typography>
      {regions.map(([g, cs]) => (
        <Button
          key={g} size="small" variant={activeRegion === g ? "contained" : "outlined"}
          sx={{ px: 1.25, fontSize: "0.92rem", minWidth: 0 }} // צפוף, כדי שכל האזורים והאיפוס ייכנסו בשורה אחת
          aria-pressed={activeRegion === g}
          onClick={() => onSelect(activeRegion === g ? { countries: [], cluster: null } : { countries: cs, cluster: null })}
        >
          {g} ({cs.length})
        </Button>
      ))}
      {/* בסוף השורה, אחרי האזורים */}
      <Box sx={{ marginInlineStart: "auto" }}>{resetButton}</Box>
    </Box>
  );

  if (known.length === 0) return <StatusMessage>אין עולים עם אשכול ידוע בסינון הנוכחי.</StatusMessage>;

  return (
    <>
      <Section title={`ייצוג ארצות המוצא באשכולות הפריפריאליות ביחס לאוכלוסייה (${yearsLabel})`} sub={heatmapSub}>
        {regionPicker}
        {/* הסבר קצר על הלחיצות, כל אפשרות במסגרת משלה, מעל התרשים */}
        <Box component="ul" aria-label="מה אפשר ללחוץ" sx={{ display: "flex", flexWrap: "wrap", gap: 1, listStyle: "none", p: 0, m: 0, mb: 1.5 }}>
          {[
            ["שם ארץ", "בוחר אותה. לחיצה על עוד שמות מוסיפה ארצות להשוואה"],
            ["מספר אשכול", "בוחר את כל האשכול, בכל הארצות"],
            ["תא", "ארץ אחת באשכול אחד"],
            ["צבע במקרא", "מסתיר אותו, ולחיצה נוספת מחזירה"],
          ].map(([what, does]) => (
            <Box component="li" key={what} sx={{ border: 1, borderColor: "divider", borderRadius: 1, px: 1.25, py: 0.5, fontSize: "0.95rem" }}>
              <strong>{what}:</strong> {does}
            </Box>
          ))}
        </Box>
        <Chart
          option={heatmap}
          height={heatmapHeight(countries.length)}
          onEvents={{ click: onCellClick, datarangeselected: (p: unknown) => setShown({ ...(p as { selected: Record<number, boolean> }).selected }) }}
          caption={`כחול: יותר עולים מהצפוי. כתום: פחות. אפור: פחות מ-${MIN_N} עולים בפועל וגם בצפוי, ולכן אין בו יחס יציב.${missing ? ` ${formatNumber(missing)} עולים ביישובים בלי מדד אינם נכללים.` : ""}`}
        />
      </Section>
      <Section
        title={`${cluster !== null ? `מאין ולאן: ${titleWho} באשכול ${cluster}` : `מאין ולאן: ${titleWho} לפי אשכול ויישוב`} (${yearsLabel})`}
        // תמיד באותו מקום, ומושבת כשלא נבחר אשכול, כדי שהכותרת לא תזוז
        action={<Button size="small" disabled={cluster === null} onClick={() => onSelect({ countries: wholeCluster ? [] : sel, cluster: null })}>כל האשכולות</Button>}
      >
        {/* key: תרשים חדש בכל בחירה. בציור מחדש של אותו תרשים זרימה, ECharts נכשל כשהעכבר יוצא מפס שכבר לא קיים */}
        <Chart key={`${names}|${cluster}`} option={sankey} height={sankeyHeight} caption={sankeyCaption} onEvents={{ click: onSankeyClick }} />
      </Section>
    </>
  );
}
