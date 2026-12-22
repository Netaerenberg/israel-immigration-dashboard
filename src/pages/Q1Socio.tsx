// שאלת משנה 1: רמה חברתית-כלכלית של יישובי הקליטה לפי ארץ מוצא.
// אחראית: לינוי. הממשק בקובץ הזה, הנתונים והתרשימים ב-src/pages/q1/.
//
// החלטות העיצוב (פירוט ונימוקים בדו"ח, פרק 3):
// 1. Small multiples: גרף קטן לכל אחת מ-10 ארצות המוצא הגדולות בסינון, ממוינות לפי מספר העולים.
//    ציר X: 10 האשכולות לפי הסדר (נתון סדור, מיקום). אותו טווח ציר Y בכל הגרפים (סולם משותף).
// 2. בכל אשכול שתי עמודות מאותו בסיס: עמודה רחבה ובהירה (צל) = שיעור כלל האוכלוסייה באשכול,
//    ועמודה צרה כחולה = שיעור עולי הארץ שנקלטו באשכול. אורך על בסיס משותף (הערוץ המדויק).
// 3. גרף ייחוס של כלל האוכלוסייה מעל הרשת, עם המספרים, כדי שאת ערכי הצל קוראים פעם אחת.
// 4. בחירת שנים (כמו בכל העמודים). כל עולה משויך למדד של שנת עלייתו. כשהשנים שייכות לכמה מדדים, הצל הוא
//    ממוצע של המדדים משוקלל לפי שנות העלייה מהארץ, ולכן הוא יכול להיות שונה מעט בין הארצות.
// 5. לחיצה על עמודה: האשכול מודגש בכל הגרפים (brushing), ומתחת מוצגים יישובי הקליטה של הארץ
//    באותו אשכול (linking). לחיצה נוספת מבטלת.
import { useMemo, useState, type ReactNode } from "react";
import { Box, Stack, ToggleButton, ToggleButtonGroup, Typography } from "@mui/material";
import Chart from "../components/Chart";
import LegendSwatch from "../components/LegendSwatch";
import PageGuide from "../components/PageGuide";
import { ContentSkeleton } from "../components/PageSkeleton";
import QuestionPage from "../components/QuestionPage";
import { useYears } from "../hooks/useFilters";
import Section from "../components/Section";
import StatusMessage from "../components/StatusMessage";
import { useIsPhone } from "../hooks/useIsPhone";
import { indexYears, populationBaseline, usePopulationShares } from "../lib/data";
import { formatNumber, formatYears } from "../lib/format";
import { HIGHLIGHT } from "../lib/theme";
import type { Oleh, PopulationShares } from "../lib/types";
import { TOP_COUNTRIES, TOP_TOWNS, bestPick, buildProfiles, exampleTowns, townCounts, type Selection } from "./q1/data";
import { OLIM, POP, gridHeight, gridOption, referenceOption, townsOption } from "./q1/options";

const QUESTION =
  "לאילו אשכולות חברתיים-כלכליים שייכים יישובי הקליטה של עולים מארצות מוצא שונות, ביחס להתפלגות כלל האוכלוסייה בין האשכולות?";

export default function Q1Socio() {
  const population = usePopulationShares("socio_population.json");
  // שנות המדד שיש לנו (2015, 2017, ...), מתוך קובץ האוכלוסייה. כשנוסף מדד חדש, הטקסט מתעדכן לבד
  const indexList = population.data ? orList(Object.keys(population.data).sort()) : "";
  const [years, setYears] = useYears(); // משותף לכל העמודים. ריק = כל השנים
  const [selected, setSelected] = useState<Selection | null>(null);

  const guide = (
    <PageGuide
      steps={[
        <><strong>בוחרים שנים</strong> בפאנל הסינון: שנה אחת, כמה שנים או הכול. אפשר לסנן גם לפי מין וגיל.</>,
        <><strong>משווים</strong> בכל ארץ את העמודה הכחולה (העולים) לצל האפור (כלל האוכלוסייה).</>,
        <><strong>לוחצים</strong> על עמודה כחולה כדי לראות באילו יישובים נקלטו העולים.</>,
      ]}
      notes={[
        { title: "מה מוצג", text: <Lines lines={[
          <>העולים בשנים <strong>{formatYears(years)}</strong>, לפי הרמה החברתית-כלכלית של היישוב שבו נקלטו, בהשוואה לכלל תושבי ישראל.</>,
          `כל שנת עלייה מושווית למדד הלמ״ס שמתאים לה${indexList ? ` (${indexList})` : ""}.`,
          "כשבוחרים כמה שנים, מוצג ממוצע משוקלל של המדדים.",
        ]} /> },
        { title: "מהו אשכול", text: <Lines lines={[
          "הלמ״ס מחלקת את היישובים ל-10 אשכולות לפי השכלה, תעסוקה, הכנסה ורמת חיים.",
          <strong>1 = נמוך, 10 = גבוה.</strong>,
          "האשכול מתאר את היישוב, לא את העולה.",
        ]} /> },
        { title: "שימו לב", text: <Lines lines={[
          "אשכול נמוך אינו בהכרח פריפריה.",
          "ירושלים ובית שמש, למשל, נמצאות באשכולות 2-3.",
        ]} /> },
      ]}
    />
  );

  return (
    <QuestionPage
      title="רמה חברתית-כלכלית של יישובי הקליטה" question={QUESTION}
      years={years} onYears={setYears} guide={guide}
    >
      {(rows) => {
        if (population.error) return <StatusMessage severity="error">{population.error}</StatusMessage>;
        if (!population.data) return <ContentSkeleton />;
        return <Q1Charts rows={rows} population={population.data} selected={selected} onSelect={setSelected} />;
      }}
    </QuestionPage>
  );
}

interface Q1ChartsProps {
  rows: Oleh[];
  population: PopulationShares;
  selected: Selection | null;
  onSelect: (s: Selection | null) => void;
}

// אפשרויות להצגת האחוזים מעל העמודות הכחולות (לבחירת המשתמש, מעל הגרפים ולא בפאנל הסינון המשותף)
const LABEL_MODES = [
  { key: "none", label: "ללא", min: null },
  { key: "10", label: "מעל 10%", min: 0.1 },
  { key: "5", label: "מעל 5%", min: 0.05 },
  { key: "all", label: "הכל", min: 0 },
] as const;
type LabelMode = (typeof LABEL_MODES)[number]["key"];

function Q1Charts({ rows, population, selected, onSelect }: Q1ChartsProps) {
  const columns = useIsPhone() ? 1 : 2;
  const [labelMode, setLabelMode] = useState<LabelMode>("10"); // ברירת מחדל: מעל 10%, כדי לא להעמיס
  const labelMin = LABEL_MODES.find((m) => m.key === labelMode)!.min;
  const known = useMemo(() => rows.filter((r) => r.socio !== null), [rows]);
  const missing = rows.length - known.length;
  const profiles = useMemo(() => buildProfiles(known, population), [known, population]);
  // גרף הייחוס: כלל האוכלוסייה לפי כל העולים בסינון
  const shares = useMemo(() => populationBaseline(known, (r) => r.socioIndex, population), [known, population]);
  const indices = useMemo(() => indexYears(known, (r) => r.socioIndex), [known]);

  const userSel = selected && profiles.some((p) => p.country === selected.country) ? selected : null;
  // ברירת מחדל: הפער הבולט ביותר (כדי שסעיף היישובים יציג תשובה גם בלי לחיצה). בחירה של המשתמשת גוברת עליה.
  const defaultSel = useMemo(() => bestPick(profiles), [profiles]);
  const sel = userSel ?? defaultSel;
  const yMax = useMemo(
    () => Math.max(0.4, Math.ceil(Math.max(...profiles.flatMap((p) => [...p.shares, ...p.pop]), ...shares) * 10) / 10),
    [profiles, shares],
  );
  const refOpt = useMemo(() => referenceOption(shares, exampleTowns(known)), [shares, known]);
  const gridOpt = useMemo(
    () => gridOption(profiles, yMax, sel, userSel !== null, columns, labelMin),
    [profiles, yMax, sel, userSel, columns, labelMin],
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
      >
        <Lines sub lines={[
          "זהו בסיס ההשוואה לכל העמוד.",
          "השם שמתחת למספר האשכול הוא דוגמה: היישוב באשכול הזה שאליו הגיעו הכי הרבה עולים בשנים שנבחרו.",
          "באשכול 10 יש רק יישובים קטנים מאוד (כמו סביון וכפר שמריהו), ולכן העמודות שלו נמוכות מאוד בכל הגרפים.",
        ]} />
        <Chart
          option={refOpt} height={210} minWidth={600}
          caption={indices.length > 1
            ? `שיעור תושבי ישראל שגרים ביישובי כל אשכול: ממוצע של מדדי הלמ״ס ${orList(indices.map(String), "ו")}, לפי מספר העולים בשנים של כל מדד.`
            : `שיעור תושבי ישראל שגרים ביישובי כל אשכול, לפי מדד הלמ״ס ${indices[0]}.`}
        />
        {indices.length > 1 && (
          <Lines lines={["בגרפי הארצות הממוצע מחושב לפי עולי כל ארץ, ולכן הצל יכול להיות שונה מעט בין הארצות."]} />
        )}
      </Section>

      <Section
        title="באילו אשכולות נקלטו העולים מכל ארץ?"
      >
        <Stack spacing={1.5}>
          <Lines sub lines={[`${TOP_COUNTRIES} הארצות שמהן הגיעו הכי הרבה עולים בשנים שנבחרו, מהגדולה לקטנה.`]} />
          <Box sx={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: 1.25 }}>
            <Typography component="span" sx={{ fontWeight: 700 }}>הצגת אחוזים מעל העמודות:</Typography>
            <ToggleButtonGroup
              exclusive size="small" color="primary" value={labelMode}
              onChange={(_, v: LabelMode | null) => v && setLabelMode(v)}
              aria-label="הצגת אחוזים מעל העמודות"
            >
              {LABEL_MODES.map((m) => <ToggleButton key={m.key} value={m.key}>{m.label}</ToggleButton>)}
            </ToggleButtonGroup>
            {labelMode === "all" && (
              <Typography component="span" sx={{ color: "text.secondary", fontSize: "0.9rem" }}>
                עמודה בלי מספר = 0% (אין עולים מהארץ באשכול). <span dir="ltr">&lt;1</span> = פחות מ-1%.
              </Typography>
            )}
          </Box>
          <Box sx={{ display: "flex", flexWrap: "wrap", columnGap: 2.5, rowGap: 1 }}>
            <LegendSwatch colors={[POP]} width={22}>כלל האוכלוסייה</LegendSwatch>
            <LegendSwatch colors={[OLIM]} width={9}>עולי הארץ (המספר מעל העמודה: אחוז מעולי הארץ)</LegendSwatch>
            <LegendSwatch colors={[HIGHLIGHT]} width={9}>העמודה שנבחרה (היישובים שלה מוצגים למטה)</LegendSwatch>
          </Box>
          <Chart
            option={gridOpt}
            height={gridHeight(profiles.length, columns)}
            onEvents={{ click: onBarClick }}
            caption={missing
              ? `${formatNumber(missing)} עולים לא נכללים בגרפים, כי ליישוב שבו נקלטו אין אשכול במדד הלמ״ס.`
              : "כל העולים בשנים שנבחרו נכללים בגרפים."}
          />
          {missing > 0 && (
            <Lines lines={["רובם נקלטו ביישובים קטנים או חדשים שהלמ״ס לא דירגה במדד, או שיישוב הקליטה שלהם לא ידוע."]} />
          )}
        </Stack>
      </Section>

      <Section
        title="באילו יישובים בדיוק?"
      >
        <Lines sub lines={sel
          ? [`עולי ${sel.country} שנקלטו ביישובי אשכול ${sel.cluster}, לפי מספר העולים.`,
            "לחצו על עמודה כחולה אחרת למעלה כדי להחליף."]
          : ["לחצו על עמודה כחולה בגרפי הארצות כדי לראות את יישובי הקליטה."]} />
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

/** כל משפט בשורה משלו. sub = משפט הסבר מתחת לכותרת של סעיף (צמוד לכותרת). */
function Lines({ lines, sub = false }: { lines: ReactNode[]; sub?: boolean }) {
  return (
    <Box sx={sub ? { mt: -1.5, mb: 2, maxWidth: "80ch" } : { mt: 0.5, maxWidth: "110ch" }}>
      {lines.map((line, i) => (
        <Typography key={i} variant="body2" color="textSecondary" sx={{ display: "block" }}>
          {line}
        </Typography>
      ))}
    </Box>
  );
}

/** "2015, 2017, 2019 או 2021": רשימה עם מילת חיבור לפני האחרון. */
function orList(items: string[], last = "או") {
  if (items.length <= 1) return items.join("");
  const glue = last === "ו" ? " ו-" : ` ${last} `;
  return `${items.slice(0, -1).join(", ")}${glue}${items[items.length - 1]}`;
}
