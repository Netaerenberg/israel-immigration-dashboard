// עמוד הפתיחה: השאלה המרכזית, שאלות המשנה, תיאור קצר של הנתונים ותהליך העבודה.
import { useMemo } from "react";
import type { EChartsOption } from "echarts";
import { Avatar, Box, Button, ButtonBase, Skeleton, Stack, Typography } from "@mui/material";
import ArrowBackRounded from "@mui/icons-material/ArrowBackRounded";
import { Link } from "react-router-dom";
import Chart from "../components/Chart";
import Section from "../components/Section";
import StatusMessage from "../components/StatusMessage";
import { LABELS, SITE } from "../lib/constants";
import { countBy, useMeta, useOlim } from "../lib/data";
import { formatNumber } from "../lib/format";
import { PAGES, type Page } from "../lib/pages";
import { CATEGORICAL, SEQUENTIAL, baseOption, xAxisBase, yAxisBase } from "../lib/theme";
import type { Meta, Oleh } from "../lib/types";
import ProcessTimeline from "./home/ProcessTimeline";

const YEAR_CHART_HEIGHT = 340;

export default function Home() {
  const meta = useMeta();
  const olim = useOlim();
  const option = useMemo(() => (olim.data ? byYearOption(olim.data) : null), [olim.data]);
  const error = meta.error ?? olim.error;

  return (
    <Stack spacing={{ xs: 6, md: 9 }}>
      <Hero meta={meta.data} />
      {error && <StatusMessage severity="error">{error}</StatusMessage>}
      <MainQuestion />

      <Section title="שאלות המשנה">
        {/* השוליים השליליים מיישרים את התוכן עם הכותרת, והריפוד משאיר מקום לרקע בזמן מעבר עכבר */}
        <Box sx={{ display: "grid", gridTemplateColumns: { md: "1fr 1fr" }, columnGap: 4, rowGap: 1, mx: { xs: -1, md: -2 } }}>
          {PAGES.filter((p) => p.question).map((p) => <QuestionLink key={p.path} page={p} />)}
        </Box>
      </Section>

      <Section title="עולים לפי שנת עלייה">
        {option ? (
          <Chart
            option={option} height={YEAR_CHART_HEIGHT}
            caption="מספר העולים שהגיעו בכל שנה. השיא ב-2022 משקף את גל העלייה מרוסיה ומאוקראינה."
          />
        ) : (
          <Skeleton variant="rounded" height={YEAR_CHART_HEIGHT} />
        )}
      </Section>

      <Section title="תהליך המחקר והפיתוח" sub="כך הגענו מהשאלה הראשונה ועד לאתר הזה, בשישה צעדים.">
        <ProcessTimeline />
      </Section>

      <Typography variant="body2" color="textSecondary">
        מקורות: מאגר "עולים חדשים לפי שנים" של משרד העלייה והקליטה, המדד החברתי-כלכלי ומדד
        הפריפריאליות של הלשכה המרכזית לסטטיסטיקה. לניווט בין השאלות השתמשו בתפריט.
      </Typography>
    </Stack>
  );
}

/** פתיח: שם האתר, על מה הוא, והנתונים במספרים. */
function Hero({ meta }: { meta: Meta | null }) {
  const facts = [
    { label: "עולים", value: meta && formatNumber(meta.totalOlim) },
    { label: "ארצות מוצא", value: meta && formatNumber(meta.nCountries) },
    { label: "יישובי קליטה", value: meta && formatNumber(meta.nTowns) },
    { label: "שנים", value: meta && `${meta.years[0]}-${meta.years[1]}` },
  ];
  return (
    <Box component="header" sx={{ pt: { xs: 1, md: 4 } }}>
      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 4 }}>
        <Box>
          <Typography color="primary" sx={{ fontWeight: 700 }}>{SITE.topic}</Typography>
          <Typography variant="h1" sx={{ fontSize: { xs: "3.2rem", md: "5rem" }, lineHeight: 1.05, color: SEQUENTIAL[9] }}>{SITE.name}</Typography>
          <Typography sx={{ mt: 2, fontSize: { xs: "1.2rem", md: "1.5rem" }, fontWeight: 500, lineHeight: 1.45, maxWidth: "36ch" }}>
            כל עלייה מתחילה בארץ אחת ונמשכת ביישוב אחד. מה מחבר בין השניים?
          </Typography>
          <Typography color="textSecondary" sx={{ mt: 1.5, maxWidth: "62ch" }}>
            ניתוח הקשר בין ארץ המוצא ומאפייני העולים לבין יישוב הקליטה, רמתו החברתית-כלכלית ומיקומו
            הפריפריאלי, וכיצד השתנו דפוסי העלייה והקליטה לאורך התקופה.
          </Typography>
        </Box>
        <RoutesIllustration />
      </Box>

      <Box
        component="dl" aria-label="הנתונים"
        sx={{ display: "flex", flexWrap: "wrap", columnGap: { xs: 4, md: 8 }, rowGap: 2, m: 0, mt: { xs: 4, md: 5 } }}
      >
        {facts.map(({ label, value }) => (
          <Box key={label} sx={{ display: "flex", flexDirection: "column-reverse" }}>
            <Typography component="dt" variant="body2" color="textSecondary">{label}</Typography>
            <Typography component="dd" color="primary" sx={{ m: 0, fontSize: { xs: "1.6rem", md: "2.2rem" }, fontWeight: 800, lineHeight: 1.25 }}>
              {value ? <bdi>{value}</bdi> : <Skeleton width="4ch" />}
            </Typography>
          </Box>
        ))}
      </Box>
    </Box>
  );
}

// נקודות המוצא באיור (x, y), לכל אחת צבע מהפלטה. כל המסלולים נפגשים ב-HOME_POINT
const ORIGINS = [[40, 70], [120, 22], [215, 40], [300, 18], [372, 82], [392, 178]];
const HOME_POINT = [205, 270];

/** איור לפתיח: מסלולים מארצות שונות שנפגשים בכתובת אחת. קישוט בלבד, לא מציג נתונים. */
function RoutesIllustration() {
  const [hx, hy] = HOME_POINT;
  return (
    <Box component="svg" viewBox="0 0 420 310" aria-hidden sx={{ display: { xs: "none", lg: "block" }, width: 400, flexShrink: 0 }}>
      <circle cx={hx} cy={hy} r={34} fill={SEQUENTIAL[0]} />
      {ORIGINS.map(([x, y], i) => (
        <g key={x} stroke={CATEGORICAL[i]} fill="none" strokeWidth={3} strokeLinecap="round">
          <path d={`M ${x} ${y} Q ${x} ${hy - 60} ${hx} ${hy}`} opacity={0.55} />
          <circle cx={x} cy={y} r={8} fill={CATEGORICAL[i]} stroke="none" />
        </g>
      ))}
      <circle cx={hx} cy={hy} r={20} fill={CATEGORICAL[0]} />
      <path
        d={`M ${hx - 9} ${hy + 1} L ${hx} ${hy - 8} L ${hx + 9} ${hy + 1} M ${hx - 6} ${hy} V ${hy + 8} H ${hx + 6} V ${hy}`}
        fill="none" stroke="white" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round"
      />
    </Box>
  );
}

/** השאלה המרכזית של הפרויקט, עם מעבר לשאלה הראשונה. */
function MainQuestion() {
  return (
    <Box component="section" sx={{ maxWidth: 900 }}>
      <Typography variant="h2" color="primary">השאלה המרכזית</Typography>
      <Typography sx={{ mt: 1, fontSize: { xs: "1.1rem", md: "1.3rem" }, fontWeight: 500, lineHeight: 1.6 }}>
        האם עולים מארצות מוצא שונות נקלטים ביישובים ברמות חברתיות-כלכליות שונות ובמיקומים שונים על
        פני הציר שבין המרכז לפריפריה, וכיצד השתנו דפוסים אלה לאורך התקופה?
      </Typography>
      <Button component={Link} to="/q1" variant="contained" size="large" endIcon={<ArrowBackRounded />} sx={{ mt: 2.5 }}>
        לשאלה הראשונה
      </Button>
    </Box>
  );
}

/** קישור לעמוד של שאלת משנה: נושא וניסוח השאלה. */
function QuestionLink({ page: { path, label, Icon, question } }: { page: Page }) {
  return (
    <ButtonBase
      component={Link} to={path}
      sx={{
        display: "flex", alignItems: "flex-start", justifyContent: "flex-start", gap: 2, p: { xs: 1, md: 2 }, borderRadius: 2,
        textAlign: "start", transition: "background-color 0.2s", "&:hover": { bgcolor: "grey.50" },
      }}
    >
      <Avatar aria-hidden sx={{ width: 48, height: 48, bgcolor: SEQUENTIAL[0], color: "primary.main" }}><Icon /></Avatar>
      <Box>
        <Typography variant="h3" sx={{ fontWeight: 700, display: "flex", alignItems: "center", gap: 1 }}>
          {question?.num}. {label} <ArrowBackRounded color="primary" sx={{ fontSize: "1.1rem" }} />
        </Typography>
        <Typography variant="body2" color="textSecondary" sx={{ mt: 0.25 }}>{question?.text}</Typography>
      </Box>
    </ButtonBase>
  );
}

function byYearOption(rows: Oleh[]): EChartsOption {
  const byYear = [...countBy(rows, (r) => r.year).entries()].sort((a, b) => a[0] - b[0]);
  return {
    ...baseOption(),
    legend: { show: false },
    tooltip: { trigger: "axis" },
    grid: { left: 70, right: 30, top: 15, bottom: 50, containLabel: true },
    xAxis: { ...xAxisBase(LABELS.year), type: "category", data: byYear.map(([y]) => String(y)) },
    yAxis: { ...yAxisBase(LABELS.n), type: "value" },
    series: [{ type: "bar", data: byYear.map(([, n]) => n), itemStyle: { color: CATEGORICAL[0] } }],
  };
}
